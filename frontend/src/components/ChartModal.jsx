import { useEffect, useState, useRef, useCallback } from "react";
import API from "../services/api";
import {
  createChart,
  ColorType,
  CrosshairMode,
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  AreaSeries,
  LineStyle,
} from "lightweight-charts";
import { sma, ema, rsi, macd } from "../utils/indicators";

const RANGES = [
  { id: "1d", label: "1D", period: "1d", interval: "5m" },
  { id: "1w", label: "1W", period: "5d", interval: "30m" },
  { id: "1m", label: "1M", period: "1mo", interval: "1d" },
  { id: "3m", label: "3M", period: "3mo", interval: "1d" },
  { id: "1y", label: "1Y", period: "1y", interval: "1d" },
  { id: "5y", label: "5Y", period: "5y", interval: "1wk" },
  { id: "all", label: "All", period: "max", interval: "1mo" },
];

const INDICATORS = [
  { id: "sma20", label: "SMA 20", color: "#fbbf24" },
  { id: "sma50", label: "SMA 50", color: "#a78bfa" },
  { id: "ema20", label: "EMA 20", color: "#38bdf8" },
  { id: "ema50", label: "EMA 50", color: "#f472b6" },
  { id: "rsi", label: "RSI 14", color: "#e879f9" },
  { id: "macd", label: "MACD", color: "#60a5fa" },
];

function formatVolume(n) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(n);
}

const loadDrawings = (symbol) => {
  try { return JSON.parse(localStorage.getItem(`drawings:${symbol}`)) || { levels: [], trends: {} }; }
  catch { return { levels: [], trends: {} }; }
};

export default function ChartModal({ symbol, onClose }) {
  const [rangeId, setRangeId] = useState("1y");
  const [chartType, setChartType] = useState("candle");
  const [showVolume, setShowVolume] = useState(true);
  const [active, setActive] = useState({ sma20: true });
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [legend, setLegend] = useState(null);
  const [quote, setQuote] = useState(null);
  const [drawMode, setDrawMode] = useState(null); // null | 'trend' | 'level'
  const [pending, setPending] = useState(null);   // first point of a trendline
  const [drawings, setDrawings] = useState(() => loadDrawings(symbol));

  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const drawModeRef = useRef(drawMode);
  const pendingRef = useRef(pending);
  useEffect(() => { drawModeRef.current = drawMode; }, [drawMode]);
  useEffect(() => { pendingRef.current = pending; }, [pending]);

  const activeRange = RANGES.find((r) => r.id === rangeId) || RANGES[4];
  const isIndian = symbol.includes(".") || symbol === "^NSEI" || symbol === "^BSESN" || symbol === "^NSEBANK";
  const trends = drawings.trends?.[rangeId] || [];

  const saveDrawings = (next) => {
    setDrawings(next);
    localStorage.setItem(`drawings:${symbol}`, JSON.stringify(next));
  };

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError(false);
    setData([]);
    try {
      const { period, interval } = activeRange;
      const response = await API.get(`/stock/history/${encodeURIComponent(symbol)}?period=${period}&interval=${interval}`);
      if (response.data?.length > 0) setData(response.data);
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [symbol, activeRange.period, activeRange.interval]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);
  useEffect(() => {
    API.get(`/stock/${encodeURIComponent(symbol)}`).then((r) => r.data?.c && setQuote(r.data)).catch(() => {});
  }, [symbol]);

  const lastBar = data.length > 0 ? data[data.length - 1] : null;
  const firstBar = data.length > 0 ? data[0] : null;
  const rangeChange = lastBar && firstBar ? ((lastBar.close - firstBar.close) / firstBar.close) * 100 : 0;

  useEffect(() => {
    if (loading || error || data.length === 0 || !chartContainerRef.current) return;

    const container = chartContainerRef.current;
    const chart = createChart(container, {
      layout: { background: { type: ColorType.Solid, color: "#16171a" }, textColor: "#8f939a", panes: { separatorColor: "#2e3035" } },
      grid: { vertLines: { color: "#1e2024" }, horzLines: { color: "#1e2024" } },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { labelBackgroundColor: "#2e3035" },
        horzLine: { labelBackgroundColor: "#2e3035" },
      },
      rightPriceScale: { borderColor: "#2e3035" },
      timeScale: { borderColor: "#2e3035", timeVisible: true, secondsVisible: false },
      width: container.clientWidth,
      height: container.clientHeight,
    });
    chartRef.current = chart;

    let mainSeries;
    if (chartType === "candle") {
      mainSeries = chart.addSeries(CandlestickSeries, {
        upColor: "#4fb37f", downColor: "#e0665f", borderVisible: false,
        wickUpColor: "#4fb37f", wickDownColor: "#e0665f",
      });
      mainSeries.setData(data);
    } else if (chartType === "area") {
      const up = rangeChange >= 0;
      mainSeries = chart.addSeries(AreaSeries, {
        lineColor: up ? "#4fb37f" : "#e0665f",
        topColor: up ? "rgba(79,179,127,0.35)" : "rgba(224,102,95,0.35)",
        bottomColor: "rgba(22,23,26,0)",
        lineWidth: 2,
      });
      mainSeries.setData(data.map((d) => ({ time: d.time, value: d.close })));
    } else {
      mainSeries = chart.addSeries(LineSeries, { color: "#38bdf8", lineWidth: 2 });
      mainSeries.setData(data.map((d) => ({ time: d.time, value: d.close })));
    }
    mainSeries.priceScale().applyOptions({ scaleMargins: showVolume ? { top: 0.05, bottom: 0.25 } : { top: 0.05, bottom: 0.05 } });

    // ---- overlays ----
    const overlay = (id, points) => {
      const meta = INDICATORS.find((i) => i.id === id);
      const s = chart.addSeries(LineSeries, { color: meta.color, lineWidth: 1, title: meta.label, priceLineVisible: false, lastValueVisible: false });
      s.setData(points);
    };
    if (active.sma20 && data.length >= 20) overlay("sma20", sma(data, 20));
    if (active.sma50 && data.length >= 50) overlay("sma50", sma(data, 50));
    if (active.ema20 && data.length >= 20) overlay("ema20", ema(data, 20));
    if (active.ema50 && data.length >= 50) overlay("ema50", ema(data, 50));

    if (showVolume) {
      const vol = chart.addSeries(HistogramSeries, { priceFormat: { type: "volume" }, priceScaleId: "volume" });
      vol.priceScale().applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
      vol.setData(data.map((d) => ({
        time: d.time, value: d.volume || 0,
        color: d.close >= d.open ? "rgba(79, 179, 127, 0.45)" : "rgba(224, 102, 95, 0.45)",
      })));
    }

    // ---- lower panes ----
    let pane = 1;
    if (active.rsi && data.length > 15) {
      const r = chart.addSeries(LineSeries, { color: "#e879f9", lineWidth: 1, title: "RSI 14" }, pane);
      r.setData(rsi(data));
      r.createPriceLine({ price: 70, color: "#e0665f", lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false });
      r.createPriceLine({ price: 30, color: "#4fb37f", lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false });
      pane++;
    }
    if (active.macd && data.length > 35) {
      const m = macd(data);
      chart.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false }, pane).setData(m.histogram);
      chart.addSeries(LineSeries, { color: "#60a5fa", lineWidth: 1, title: "MACD", priceLineVisible: false }, pane).setData(m.macd);
      chart.addSeries(LineSeries, { color: "#f97316", lineWidth: 1, title: "Signal", priceLineVisible: false }, pane).setData(m.signal);
    }
    const panes = chart.panes();
    for (let i = 1; i < panes.length; i++) panes[i].setHeight(110);

    // ---- drawings ----
    (drawings.levels || []).forEach((lv) => {
      mainSeries.createPriceLine({
        price: lv.price, color: lv.price >= (lastBar?.close || 0) ? "#e0665f" : "#4fb37f",
        lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true,
        title: lv.price >= (lastBar?.close || 0) ? "Resistance" : "Support",
      });
    });
    trends.forEach((t) => {
      const pts = [t.a, t.b].sort((x, y) => (x.time > y.time ? 1 : -1));
      if (pts[0].time === pts[1].time) return;
      chart.addSeries(LineSeries, { color: "#facc15", lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false })
        .setData(pts.map((p) => ({ time: p.time, value: p.price })));
    });

    chart.timeScale().fitContent();

    const onCrosshair = (param) => {
      if (!param.time) { setLegend(null); return; }
      const bar = data.find((d) => d.time === param.time);
      if (bar) setLegend(bar);
    };
    chart.subscribeCrosshairMove(onCrosshair);

    const onClick = (param) => {
      const mode = drawModeRef.current;
      if (!mode || !param.point || param.time == null) return;
      const price = mainSeries.coordinateToPrice(param.point.y);
      if (price == null) return;
      if (mode === "level") {
        const next = { ...drawings, levels: [...(drawings.levels || []), { price: Number(price.toFixed(2)) }] };
        saveDrawings(next);
        setDrawMode(null);
      } else if (mode === "trend") {
        const pt = { time: param.time, price };
        if (!pendingRef.current) {
          setPending(pt);
        } else {
          const all = { ...(drawings.trends || {}) };
          all[rangeId] = [...(all[rangeId] || []), { a: pendingRef.current, b: pt }];
          saveDrawings({ ...drawings, trends: all });
          setPending(null);
          setDrawMode(null);
        }
      }
    };
    chart.subscribeClick(onClick);

    const handleResize = () => chart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.unsubscribeCrosshairMove(onCrosshair);
      chart.unsubscribeClick(onClick);
      chart.remove();
      chartRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, loading, error, chartType, showVolume, active, drawings, rangeId]);

  const display = legend || lastBar;
  const currency = isIndian ? "₹" : "$";
  const fitChart = () => chartRef.current?.timeScale().fitContent();
  const toggle = (id) => setActive((a) => ({ ...a, [id]: !a[id] }));
  const clearDrawings = () => saveDrawings({ levels: [], trends: {} });

  const btn = (on) => `px-3 py-1.5 text-xs font-bold ${on ? "bg-slate-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"}`;

  return (
    <div className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-3 md:p-6">
      <div className="bg-slate-900 border border-slate-700 rounded-lg w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-start gap-3 p-4 border-b border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-white">{symbol}</h2>
            {(quote || lastBar) && (
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-2xl font-bold text-white">{currency}{(quote?.c ?? lastBar.close).toFixed(2)}</span>
                {quote?.dp != null && (
                  <span className={`text-sm font-semibold ${quote.dp >= 0 ? "text-green-400" : "text-red-400"}`}>
                    {quote.dp >= 0 ? "+" : ""}{quote.dp.toFixed(2)}% today
                  </span>
                )}
                <span className={`text-xs ${rangeChange >= 0 ? "text-green-400" : "text-red-400"}`}>
                  ({rangeChange >= 0 ? "+" : ""}{rangeChange.toFixed(2)}% over {activeRange.label})
                </span>
              </div>
            )}
            {quote && (
              <div className="flex flex-wrap gap-x-4 mt-1 text-xs text-slate-300 font-mono">
                <span>Today: Open {quote.o?.toFixed(2) ?? "—"}</span>
                <span>High {quote.h?.toFixed(2) ?? "—"}</span>
                <span>Low {quote.l?.toFixed(2) ?? "—"}</span>
                <span>Prev close {quote.pc?.toFixed(2) ?? "—"}</span>
                {quote.v > 0 && <span>Vol {formatVolume(quote.v)}</span>}
              </div>
            )}
            {display && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs text-slate-500 font-mono">
                <span>Bar: O {display.open?.toFixed(2)}</span>
                <span>H {display.high?.toFixed(2)}</span>
                <span>L {display.low?.toFixed(2)}</span>
                <span>C {display.close?.toFixed(2)}</span>
                {display.volume > 0 && <span>Vol {formatVolume(display.volume)}</span>}
              </div>
            )}
          </div>
          <button onClick={onClose} className="bg-slate-800 hover:bg-slate-700 text-slate-300 w-10 h-10 rounded-full flex items-center justify-center font-bold transition shrink-0">✕</button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 px-4 py-2 border-b border-slate-800 bg-slate-900/80">
          <div className="flex rounded-lg overflow-hidden border border-slate-700">
            {RANGES.map((r) => (
              <button key={r.id} onClick={() => setRangeId(r.id)}
                className={`px-3 py-1.5 text-xs font-bold transition ${rangeId === r.id ? "bg-green-500 text-slate-900" : "bg-slate-800 text-slate-400 hover:text-white"}`}>
                {r.label}
              </button>
            ))}
          </div>

          <div className="flex rounded-lg overflow-hidden border border-slate-700">
            <button onClick={() => setChartType("candle")} className={btn(chartType === "candle")}>Candles</button>
            <button onClick={() => setChartType("line")} className={btn(chartType === "line")}>Line</button>
            <button onClick={() => setChartType("area")} className={btn(chartType === "area")}>Area</button>
          </div>

          <label className="flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer">
            <input type="checkbox" checked={showVolume} onChange={(e) => setShowVolume(e.target.checked)} className="accent-green-500" />
            Volume
          </label>
          {INDICATORS.map((ind) => (
            <label key={ind.id} className="flex items-center gap-1 text-xs cursor-pointer" style={{ color: ind.color }}>
              <input type="checkbox" checked={!!active[ind.id]} onChange={() => toggle(ind.id)} />
              {ind.label}
            </label>
          ))}

          <div className="flex rounded-lg overflow-hidden border border-slate-700 ml-auto">
            <button onClick={() => { setDrawMode(drawMode === "trend" ? null : "trend"); setPending(null); }} className={btn(drawMode === "trend")}>╱ Trendline</button>
            <button onClick={() => { setDrawMode(drawMode === "level" ? null : "level"); setPending(null); }} className={btn(drawMode === "level")}>━ Support/Resistance</button>
            <button onClick={clearDrawings} className={btn(false)}>Clear</button>
          </div>
          <button onClick={fitChart} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg text-xs font-bold">Fit</button>
        </div>
        {drawMode && (
          <div className="px-4 py-1.5 text-xs bg-yellow-500/10 text-yellow-300">
            {drawMode === "level" ? "Click on the chart at the price where you want a support/resistance line." :
              pending ? "Now click the second point of the trendline." : "Click the first point of the trendline."}
          </div>
        )}

        {/* Chart */}
        <div className={`flex-1 relative min-h-0 ${drawMode ? "cursor-crosshair" : ""}`}>
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900 z-10">
              <p className="text-slate-400 animate-pulse">Loading chart...</p>
            </div>
          )}
          {error && !loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900 z-10">
              <p className="text-red-400">Failed to load chart for {symbol}{rangeId === "1d" ? " (no intraday data yet today, try 1W)" : ""}</p>
            </div>
          )}
          <div ref={chartContainerRef} className="w-full h-full" />
        </div>

        <div className="px-4 py-2 border-t border-slate-800 flex flex-wrap gap-4 text-[10px] text-slate-500">
          <span>Scroll to zoom · Drag to pan · Drawings are saved per stock in this browser</span>
          <span>RSI above 70 = overbought, below 30 = oversold · MACD crossing above its signal = bullish momentum</span>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import {
  createChart,
  ColorType,
  CrosshairMode,
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
} from "lightweight-charts";

const RANGES = [
  { id: "1d", label: "1D", period: "5d", interval: "15m" },
  { id: "1w", label: "1W", period: "1mo", interval: "1h" },
  { id: "1m", label: "1M", period: "3mo", interval: "1d" },
  { id: "3m", label: "3M", period: "6mo", interval: "1d" },
  { id: "1y", label: "1Y", period: "1y", interval: "1d" },
  { id: "5y", label: "5Y", period: "5y", interval: "1wk" },
  { id: "all", label: "All", period: "max", interval: "1d" },
];

function calcSMA(candles, period) {
  const out = [];
  for (let i = period - 1; i < candles.length; i++) {
    let sum = 0;
    for (let j = 0; j < period; j++) sum += candles[i - j].close;
    out.push({ time: candles[i].time, value: sum / period });
  }
  return out;
}

function formatVolume(n) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(n);
}

export default function ChartModal({ symbol, onClose }) {
  const [rangeId, setRangeId] = useState("1y");
  const [chartType, setChartType] = useState("candle");
  const [showVolume, setShowVolume] = useState(true);
  const [showSMA20, setShowSMA20] = useState(true);
  const [showSMA50, setShowSMA50] = useState(false);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [legend, setLegend] = useState(null);

  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);

  const activeRange = RANGES.find((r) => r.id === rangeId) || RANGES[4];
  const isIndian = symbol.includes(".");

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError(false);
    setData([]);
    try {
      const { period, interval } = activeRange;
      const response = await axios.get(
        `http://127.0.0.1:5000/stock/history/${symbol}?period=${period}&interval=${interval}`
      );
      if (response.data?.length > 0) {
        setData(response.data);
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [symbol, activeRange.period, activeRange.interval]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const lastBar = data.length > 0 ? data[data.length - 1] : null;
  const firstBar = data.length > 0 ? data[0] : null;
  const rangeChange =
    lastBar && firstBar
      ? ((lastBar.close - firstBar.close) / firstBar.close) * 100
      : 0;

  useEffect(() => {
    if (loading || error || data.length === 0 || !chartContainerRef.current) return;

    const container = chartContainerRef.current;
    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: "#0f172a" },
        textColor: "#94a3b8",
      },
      grid: {
        vertLines: { color: "#1e293b" },
        horzLines: { color: "#1e293b" },
      },
      crosshair: {
        mode: CrosshairMode.MagnetOHLC,
        vertLine: { labelBackgroundColor: "#334155" },
        horzLine: { labelBackgroundColor: "#334155" },
      },
      rightPriceScale: { borderColor: "#334155" },
      timeScale: {
        borderColor: "#334155",
        timeVisible: true,
        secondsVisible: activeRange.interval !== "1d",
      },
      width: container.clientWidth,
      height: container.clientHeight,
    });
    chartRef.current = chart;

    const mainScaleMargins = showVolume
      ? { top: 0.05, bottom: 0.28 }
      : { top: 0.05, bottom: 0.05 };

    let mainSeries;
    if (chartType === "candle") {
      mainSeries = chart.addSeries(CandlestickSeries, {
        upColor: "#22c55e",
        downColor: "#ef4444",
        borderVisible: false,
        wickUpColor: "#22c55e",
        wickDownColor: "#ef4444",
      });
      mainSeries.setData(data);
    } else {
      mainSeries = chart.addSeries(LineSeries, {
        color: "#38bdf8",
        lineWidth: 2,
      });
      mainSeries.setData(data.map((d) => ({ time: d.time, value: d.close })));
    }
    mainSeries.priceScale().applyOptions({ scaleMargins: mainScaleMargins });

    if (showSMA20 && data.length >= 20) {
      const sma20 = chart.addSeries(LineSeries, {
        color: "#fbbf24",
        lineWidth: 1,
        title: "SMA 20",
      });
      sma20.setData(calcSMA(data, 20));
    }

    if (showSMA50 && data.length >= 50) {
      const sma50 = chart.addSeries(LineSeries, {
        color: "#a78bfa",
        lineWidth: 1,
        title: "SMA 50",
      });
      sma50.setData(calcSMA(data, 50));
    }

    let volumeSeries = null;
    if (showVolume) {
      volumeSeries = chart.addSeries(HistogramSeries, {
        priceFormat: { type: "volume" },
        priceScaleId: "volume",
      });
      volumeSeries.priceScale().applyOptions({
        scaleMargins: { top: 0.82, bottom: 0 },
      });
      volumeSeries.setData(
        data.map((d) => ({
          time: d.time,
          value: d.volume || 0,
          color:
            d.close >= d.open
              ? "rgba(34, 197, 94, 0.45)"
              : "rgba(239, 68, 68, 0.45)",
        }))
      );
    }

    chart.timeScale().fitContent();

    const onCrosshair = (param) => {
      if (!param.time) {
        setLegend(null);
        return;
      }
      const bar = data.find((d) => d.time === param.time);
      if (bar) {
        setLegend(bar);
        return;
      }
      const mainPoint = param.seriesData?.get(mainSeries);
      if (mainPoint) {
        setLegend({
          open: mainPoint.open ?? mainPoint.value,
          high: mainPoint.high ?? mainPoint.value,
          low: mainPoint.low ?? mainPoint.value,
          close: mainPoint.close ?? mainPoint.value,
          volume: 0,
        });
      }
    };
    chart.subscribeCrosshairMove(onCrosshair);

    const handleResize = () => {
      chart.applyOptions({
        width: container.clientWidth,
        height: container.clientHeight,
      });
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.unsubscribeCrosshairMove(onCrosshair);
      chart.remove();
      chartRef.current = null;
    };
  }, [data, loading, error, chartType, showVolume, showSMA20, showSMA50, activeRange.interval]);

  const display = legend || lastBar;
  const currency = isIndian ? "₹" : "$";

  const fitChart = () => chartRef.current?.timeScale().fitContent();

  return (
    <div className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-3 md:p-6">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-6xl h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-start gap-3 p-4 border-b border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-white">{symbol}</h2>
            {lastBar && (
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-2xl font-bold text-white">
                  {currency}
                  {lastBar.close.toFixed(2)}
                </span>
                <span
                  className={`text-sm font-semibold ${rangeChange >= 0 ? "text-green-400" : "text-red-400"}`}
                >
                  {rangeChange >= 0 ? "+" : ""}
                  {rangeChange.toFixed(2)}%
                </span>
              </div>
            )}
            {display && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-slate-400 font-mono">
                <span>O {display.open?.toFixed(2)}</span>
                <span>H {display.high?.toFixed(2)}</span>
                <span>L {display.low?.toFixed(2)}</span>
                <span>C {display.close?.toFixed(2)}</span>
                {display.volume > 0 && (
                  <span>Vol {formatVolume(display.volume)}</span>
                )}
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 w-10 h-10 rounded-full flex items-center justify-center font-bold transition shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 px-4 py-2 border-b border-slate-800 bg-slate-900/80">
          <div className="flex rounded-lg overflow-hidden border border-slate-700">
            {RANGES.map((r) => (
              <button
                key={r.id}
                onClick={() => setRangeId(r.id)}
                className={`px-3 py-1.5 text-xs font-bold transition ${
                  rangeId === r.id
                    ? "bg-green-500 text-slate-900"
                    : "bg-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <div className="w-px h-6 bg-slate-700 hidden sm:block" />

          <div className="flex rounded-lg overflow-hidden border border-slate-700">
            <button
              onClick={() => setChartType("candle")}
              className={`px-3 py-1.5 text-xs font-bold ${
                chartType === "candle"
                  ? "bg-slate-600 text-white"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              Candles
            </button>
            <button
              onClick={() => setChartType("line")}
              className={`px-3 py-1.5 text-xs font-bold ${
                chartType === "line"
                  ? "bg-slate-600 text-white"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              Line
            </button>
          </div>

          <div className="w-px h-6 bg-slate-700 hidden sm:block" />

          <label className="flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={showVolume}
              onChange={(e) => setShowVolume(e.target.checked)}
              className="accent-green-500"
            />
            Volume
          </label>
          <label className="flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={showSMA20}
              onChange={(e) => setShowSMA20(e.target.checked)}
              className="accent-yellow-400"
            />
            <span className="text-yellow-400">SMA 20</span>
          </label>
          <label className="flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={showSMA50}
              onChange={(e) => setShowSMA50(e.target.checked)}
              className="accent-purple-400"
            />
            <span className="text-purple-400">SMA 50</span>
          </label>

          <button
            onClick={fitChart}
            className="ml-auto bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg text-xs font-bold"
          >
            Fit
          </button>
        </div>

        {/* Chart */}
        <div className="flex-1 relative min-h-0">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900 z-10">
              <p className="text-slate-400 animate-pulse">Loading chart...</p>
            </div>
          )}
          {error && !loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900 z-10">
              <p className="text-red-400">Failed to load chart for {symbol}</p>
            </div>
          )}
          <div ref={chartContainerRef} className="w-full h-full" />
        </div>

        {/* Legend footer */}
        <div className="px-4 py-2 border-t border-slate-800 flex flex-wrap gap-4 text-[10px] text-slate-500">
          <span>
            <span className="inline-block w-2 h-2 rounded-full bg-yellow-400 mr-1" />
            SMA 20
          </span>
          <span>
            <span className="inline-block w-2 h-2 rounded-full bg-purple-400 mr-1" />
            SMA 50
          </span>
          <span>Scroll to zoom · Drag to pan</span>
        </div>
      </div>
    </div>
  );
}

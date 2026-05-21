import { useEffect, useState, useRef } from "react";
import axios from "axios";
import { createChart, ColorType, CandlestickSeries } from "lightweight-charts";

export default function ChartModal({ symbol, onClose }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const chartContainerRef = useRef();

  const isIndian = symbol.includes('.') || symbol.includes('.NS') || symbol.includes('.BO');

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await axios.get(`http://127.0.0.1:5000/stock/history/${symbol}`);
        setData(response.data);
      } catch (err) {
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [symbol]);

  useEffect(() => {
    if (loading || error || data.length === 0 || !chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#cbd5e1', // slate-300
      },
      grid: {
        vertLines: { color: '#334155' }, // slate-700
        horzLines: { color: '#334155' },
      },
      width: chartContainerRef.current.clientWidth,
      height: chartContainerRef.current.clientHeight,
    });

    // Create Candlestick Series!
    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e', // green-500
      downColor: '#ef4444', // red-500
      borderVisible: false,
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
    });

    candlestickSeries.setData(data);

    chart.timeScale().fitContent();

    const handleResize = () => {
      chart.applyOptions({
        width: chartContainerRef.current.clientWidth,
        height: chartContainerRef.current.clientHeight,
      });
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [data, loading, error]);

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-6">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-6xl h-[80vh] flex flex-col shadow-2xl overflow-hidden">
        {/* HEADER */}
        <div className="flex justify-between items-center p-6 border-b border-slate-800">
          <h2 className="text-3xl font-bold text-white">{symbol} Advanced Chart</h2>
          <button
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold transition"
          >
            ✕
          </button>
        </div>

        {/* CHART CONTAINER */}
        <div className="flex-1 w-full h-full p-6 relative">
          {!isIndian ? (
            <iframe 
              src={`https://s.tradingview.com/widgetembed/?symbol=${symbol}&interval=D&theme=dark&style=1&toolbar_bg=f1f3f6&enable_publishing=false&hide_side_toolbar=false&allow_symbol_change=true&save_image=false`}
              className="w-full h-full rounded-2xl border border-slate-700"
              frameBorder="0"
              allowFullScreen
            />
          ) : (
            <>
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center z-10 bg-slate-900 rounded-2xl">
                  <p className="text-slate-400 text-2xl animate-pulse">Loading chart data...</p>
                </div>
              )}
              {error && (
                <div className="absolute inset-0 flex items-center justify-center z-10 bg-slate-900 rounded-2xl">
                  <p className="text-red-400 text-2xl">Failed to load chart for {symbol}</p>
                </div>
              )}
              
              <div ref={chartContainerRef} className="w-full h-full" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

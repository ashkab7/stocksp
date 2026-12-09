import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import OrderTicket from "../components/OrderTicket";
import SymbolPicker from "../components/SymbolPicker";
import API, { errMsg } from "../services/api";
import { currencyForSymbol } from "../utils/portfolio";

const STATUS_STYLE = {
  PENDING: "bg-yellow-500/20 text-yellow-400",
  FILLED: "bg-green-500/20 text-green-400",
  CANCELLED: "bg-slate-600 text-slate-300",
  REJECTED: "bg-red-500/20 text-red-400",
};

function describe(o) {
  if (o.order_type === "TRAILING") return `Trailing stop ${o.trail_pct}%`;
  if (o.order_type === "STOP_LIMIT") return `Stop-limit (limit ${Number(o.limit_price).toFixed(2)})${o.stop_triggered ? " · stop hit" : ""}`;
  if (o.order_type === "LIMIT") return o.side === "BUY" ? "Limit buy" : "Limit sell / take-profit";
  return o.side === "BUY" ? "Stop buy (breakout)" : "Stop-loss";
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState("open");
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const r = await API.get("/orders");
      setOrders(r.data || []);
    } catch (e) {
      toast.error(errMsg(e, "Failed to load orders"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, []);

  const cancel = async (id) => {
    try {
      await API.post(`/orders/${id}/cancel`);
      toast.success("Order cancelled");
      load();
    } catch (e) {
      toast.error(errMsg(e, "Could not cancel"));
    }
  };

  const open = orders.filter((o) => o.status === "PENDING");
  const done = orders.filter((o) => o.status !== "PENDING");
  const rows = tab === "open" ? open : done;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <div className="max-w-7xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-semibold text-slate-100 mb-1">Orders</h1>
        <p className="text-slate-400 mb-6">Place limit, stop-loss, breakout and trailing-stop orders. Open orders are checked against live prices every minute.</p>

        <div className="bg-slate-800 rounded-lg p-5 border border-slate-700 mb-6">
          <h3 className="font-bold mb-3">New order</h3>
          <SymbolPicker buttonLabel="Open ticket" onPick={(symbol) => setTicket({ symbol, side: "BUY" })} />
          <div className="grid md:grid-cols-5 gap-3 mt-4 text-xs text-slate-400">
            <p><b className="text-white">Limit buy</b>: buy only at your price or lower.</p>
            <p><b className="text-white">Limit sell</b>: sell at your target or higher (take-profit).</p>
            <p><b className="text-white">Stop-loss</b>: sell if price falls to your stop, to cap losses.</p>
            <p><b className="text-white">Stop-limit</b>: once the stop is hit, a limit order is placed so you never fill beyond your limit.</p>
            <p><b className="text-white">Trailing stop</b>: a stop that rises as the price makes new highs.</p>
          </div>
        </div>

        <div className="flex gap-2 mb-4">
          {[["open", `Open (${open.length})`], ["history", `History (${done.length})`]].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-xl font-semibold ${tab === k ? "bg-green-500 text-slate-900" : "bg-slate-800 text-slate-300"}`}>{l}</button>
          ))}
        </div>

        <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-700/60 text-slate-300">
              <tr>
                {["Placed", "Symbol", "Side", "Type", "Qty", "Trigger", tab === "open" ? "" : "Filled at", "Status", "Note", ""].map((h, i) => (
                  <th key={i} className="p-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={10} className="p-6 text-slate-400">Loading...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={10} className="p-6 text-slate-400">{tab === "open" ? "No open orders." : "No past orders."}</td></tr>
              ) : rows.map((o) => {
                const cur = currencyForSymbol(o.symbol);
                return (
                  <tr key={o.id} className="border-t border-slate-700">
                    <td className="p-3 text-slate-400">{o.created_at}</td>
                    <td className="p-3 font-bold">{o.symbol}</td>
                    <td className={`p-3 font-bold ${o.side === "BUY" ? "text-green-400" : "text-red-400"}`}>{o.side}</td>
                    <td className="p-3">{describe(o)}{o.oco_group && <span className="ml-1 text-[10px] px-1 rounded bg-slate-700">OCO</span>}</td>
                    <td className="p-3">{o.quantity}</td>
                    <td className="p-3">{cur}{Number(o.target_price).toFixed(2)}</td>
                    <td className="p-3">{o.filled_price ? `${cur}${Number(o.filled_price).toFixed(2)}` : ""}</td>
                    <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs font-bold ${STATUS_STYLE[o.status]}`}>{o.status === "FILLED" ? "EXECUTED" : o.status}</span></td>
                    <td className="p-3 text-slate-400 text-xs">{o.note}</td>
                    <td className="p-3">{o.status === "PENDING" && <button onClick={() => cancel(o.id)} className="text-red-400 hover:underline text-xs font-bold">Cancel</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {ticket && <OrderTicket {...ticket} onClose={() => setTicket(null)} onDone={load} />}
    </div>
  );
}

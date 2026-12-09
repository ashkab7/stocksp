import { useEffect, useState } from 'react'

import Navbar from '../components/Navbar'
import API from '../services/api'
import { currencyForSymbol, fmtMoney } from '../utils/portfolio'

// Login is enforced by ProtectedRoute in App.jsx.
export default function Transactions() {

  const [transactions, setTransactions] = useState([])
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  useEffect(() => {
    API.get('/stock/transactions')
      .then((response) => setTransactions(response.data || []))
      .catch((error) => console.log(error))
  }, [])

  const rows = transactions.filter((tx) =>
    (filter === 'ALL' || tx.type === filter) &&
    (!search || tx.symbol.toLowerCase().includes(search.toLowerCase()))
  )

  const sells = transactions.filter((t) => t.type === 'SELL' && t.realized_pnl != null)
  const realized = sells.reduce((s, t) => s + t.realized_pnl, 0)
  const wins = sells.filter((t) => t.realized_pnl > 0).length

  const exportCsv = () => {
    const header = 'date_time,symbol,side,order_type,quantity,execution_price,total,realized_pnl\n'
    const body = rows.map((t) =>
      [t.created_at, t.symbol, t.type, t.order_type || 'MARKET', t.quantity, t.price, t.total, t.realized_pnl ?? ''].join(',')
    ).join('\n')
    const blob = new Blob([header + body], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'stocksim-transactions.csv'
    a.click()
  }

  return (

    <div className="min-h-screen bg-slate-950 text-white">

      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-8">

        <h1 className="text-3xl font-semibold text-slate-100 mb-6">
          Transaction History
        </h1>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-slate-800 rounded-lg p-4"><p className="text-slate-400 text-sm">Total trades</p><p className="text-2xl font-bold">{transactions.length}</p></div>
          <div className="bg-slate-800 rounded-lg p-4"><p className="text-slate-400 text-sm">Closed (sells)</p><p className="text-2xl font-bold">{sells.length}</p></div>
          <div className="bg-slate-800 rounded-lg p-4"><p className="text-slate-400 text-sm">Win rate</p><p className="text-2xl font-bold">{sells.length ? `${(wins / sells.length * 100).toFixed(0)}%` : '—'}</p></div>
          <div className="bg-slate-800 rounded-lg p-4"><p className="text-slate-400 text-sm">Realized P/L</p><p className={`text-2xl font-bold ${realized >= 0 ? 'text-green-400' : 'text-red-400'}`}>{fmtMoney(realized)}</p></div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {['ALL', 'BUY', 'SELL'].map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 rounded-xl font-semibold ${filter === f ? 'bg-green-500 text-slate-900' : 'bg-slate-800 text-slate-300'}`}>{f}</button>
          ))}
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter by symbol" className="bg-slate-800 rounded-xl px-3 py-2 outline-none" />
          <button onClick={exportCsv} className="ml-auto px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 font-semibold">Download CSV (Excel)</button>
          <button onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 font-semibold">Print / Save as PDF</button>
        </div>

        <div className="bg-slate-800 rounded-lg overflow-x-auto">

          <table className="w-full">

            <thead className="bg-slate-700">
              <tr>
                {['Symbol', 'Side', 'Order type', 'Quantity', 'Execution price', 'Total', 'Realized P/L', 'Date & time'].map((h) => (
                  <th key={h} className="p-4 text-left">{h}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={8} className="p-6 text-slate-400">No transactions.</td></tr>
              )}
              {rows.map((tx, index) => {
                const cur = currencyForSymbol(tx.symbol)
                return (
                  <tr key={tx.id ?? index} className="border-b border-slate-700">
                    <td className="p-4 font-semibold">{tx.symbol}</td>
                    <td className={`p-4 font-bold ${tx.type === 'BUY' ? 'text-green-400' : 'text-red-400'}`}>{tx.type}</td>
                    <td className="p-4 text-slate-300 text-sm">{(tx.order_type || 'MARKET').replace('_', '-')}</td>
                    <td className="p-4">{tx.quantity}</td>
                    <td className="p-4">{fmtMoney(tx.price, cur)}</td>
                    <td className="p-4">{fmtMoney(tx.total ?? tx.price * tx.quantity, cur)}</td>
                    <td className={`p-4 ${tx.realized_pnl == null ? 'text-slate-500' : tx.realized_pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {tx.realized_pnl == null ? '—' : fmtMoney(tx.realized_pnl, cur)}
                    </td>
                    <td className="p-4 text-slate-400">{tx.created_at}</td>
                  </tr>
                )
              })}
            </tbody>

          </table>

        </div>

      </div>

    </div>
  )
}

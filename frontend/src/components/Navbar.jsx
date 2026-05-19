import { Link } from 'react-router-dom'

export default function Navbar() {

  const username = localStorage.getItem('username')

  const handleLogout = () => {

    localStorage.removeItem('token')
    localStorage.removeItem('username')
    localStorage.removeItem('wallet_balance')

    window.location.href = '/login'
  }

  return (
    <nav className="bg-slate-900 border-b border-slate-800 px-8 py-4 flex justify-between items-center">

      {/* Logo */}
      <div>
        <Link
          to="/"
          className="text-3xl font-bold text-green-400"
        >
          StockSim
        </Link>
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-6">

        <Link
          to="/"
          className="text-slate-300 hover:text-green-400 transition"
        >
          Dashboard
        </Link>

        <Link
          to="/portfolio"
          className="text-slate-300 hover:text-green-400 transition"
        >
          Portfolio
        </Link>

        <Link
          to="/market"
          className="text-slate-300 hover:text-green-400 transition"
        >
          Market
        </Link>
        <Link
  to="/transactions"
  className="text-slate-300 hover:text-green-400 transition"
>
  Transactions
</Link>

        {/* Username */}
        <div className="bg-slate-800 px-4 py-2 rounded-xl">
          <span className="text-green-400 font-semibold">
            {username}
          </span>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="bg-red-500 hover:bg-red-600 transition px-4 py-2 rounded-xl font-semibold"
        >
          Logout
        </button>

      </div>

    </nav>
  )
}
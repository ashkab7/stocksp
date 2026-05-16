import { Link } from 'react-router-dom'

export default function Navbar() {
  return (
    <nav className="bg-slate-900 border-b border-slate-800 px-8 py-4 flex justify-between items-center">
      <h1 className="text-3xl font-bold text-green-400">
        StockSim
      </h1>

      <div className="flex gap-6 text-lg">
        <Link to="/" className="hover:text-green-400">
          Dashboard
        </Link>

        <Link to="/login" className="hover:text-green-400">
          Login
        </Link>

        <Link to="/register" className="hover:text-green-400">
          Register
        </Link>
      </div>
    </nav>
  )
}
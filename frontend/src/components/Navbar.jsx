export default function Navbar() {
  return (
    <nav className="bg-slate-800 p-4 flex justify-between items-center">
      <h1 className="text-2xl font-bold text-green-400">
        StockSim
      </h1>

      <div className="flex gap-6">
        <a href="/" className="hover:text-green-400">
          Dashboard
        </a>

        <a href="/login" className="hover:text-green-400">
          Login
        </a>

        <a href="/register" className="hover:text-green-400">
          Register
        </a>
      </div>
    </nav>
  )
}
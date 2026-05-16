import Navbar from '../components/Navbar'
export default function Dashboard() {
    <Navbar />
    return (
    <div className="bg-slate-900 min-h-screen text-white p-8">
      <h1 className="text-5xl font-bold text-green-400 mb-6">
        Stock Market Simulator
      </h1>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-slate-800 p-6 rounded-2xl">
          <h2 className="text-xl">Wallet</h2>
          <p className="text-3xl mt-2">₹100000</p>
        </div>

        <div className="bg-slate-800 p-6 rounded-2xl">
          <h2 className="text-xl">Portfolio</h2>
          <p className="text-3xl mt-2">₹125000</p>
        </div>

        <div className="bg-slate-800 p-6 rounded-2xl">
          <h2 className="text-xl">Profit</h2>
          <p className="text-3xl text-green-400 mt-2">+25%</p>
        </div>

        <div className="bg-slate-800 p-6 rounded-2xl">
          <h2 className="text-xl">Trades</h2>
          <p className="text-3xl mt-2">48</p>
        </div>
      </div>
    </div>
  )
}
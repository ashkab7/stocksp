import Navbar from '../components/Navbar'

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-8">
        <h1 className="text-5xl font-bold text-green-400 mb-10">
          Market Dashboard
        </h1>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <div className="bg-slate-800 rounded-2xl p-6 shadow-lg">
            <h2 className="text-slate-400 text-lg">
              Wallet Balance
            </h2>

            <p className="text-3xl font-bold mt-3">
              ₹100000
            </p>
          </div>

          <div className="bg-slate-800 rounded-2xl p-6 shadow-lg">
            <h2 className="text-slate-400 text-lg">
              Portfolio Value
            </h2>

            <p className="text-3xl font-bold mt-3">
              ₹124500
            </p>
          </div>

          <div className="bg-slate-800 rounded-2xl p-6 shadow-lg">
            <h2 className="text-slate-400 text-lg">
              Profit/Loss
            </h2>

            <p className="text-3xl font-bold text-green-400 mt-3">
              +24.5%
            </p>
          </div>

          <div className="bg-slate-800 rounded-2xl p-6 shadow-lg">
            <h2 className="text-slate-400 text-lg">
              Trades
            </h2>

            <p className="text-3xl font-bold mt-3">
              42
            </p>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Trending Stocks */}
          <div className="bg-slate-800 rounded-2xl p-6">
            <h2 className="text-2xl font-bold mb-6">
              Trending Stocks
            </h2>

            <div className="space-y-4">
              <div className="bg-slate-700 rounded-xl p-4 flex justify-between">
                <div>
                  <h3 className="font-bold text-lg">AAPL</h3>
                  <p className="text-slate-400">Apple Inc.</p>
                </div>

                <div className="text-right">
                  <p>$210.54</p>
                  <p className="text-green-400">+2.4%</p>
                </div>
              </div>

              <div className="bg-slate-700 rounded-xl p-4 flex justify-between">
                <div>
                  <h3 className="font-bold text-lg">TSLA</h3>
                  <p className="text-slate-400">Tesla</p>
                </div>

                <div className="text-right">
                  <p>$189.31</p>
                  <p className="text-red-400">-1.2%</p>
                </div>
              </div>

              <div className="bg-slate-700 rounded-xl p-4 flex justify-between">
                <div>
                  <h3 className="font-bold text-lg">NVDA</h3>
                  <p className="text-slate-400">NVIDIA</p>
                </div>

                <div className="text-right">
                  <p>$910.10</p>
                  <p className="text-green-400">+5.8%</p>
                </div>
              </div>
            </div>
          </div>

          {/* Portfolio */}
          <div className="bg-slate-800 rounded-2xl p-6">
            <h2 className="text-2xl font-bold mb-6">
              Portfolio Holdings
            </h2>

            <div className="space-y-4">
              <div className="bg-slate-700 rounded-xl p-4">
                <div className="flex justify-between">
                  <h3 className="font-bold">AAPL</h3>
                  <p>10 Shares</p>
                </div>

                <p className="text-green-400 mt-2">
                  Profit: +₹3500
                </p>
              </div>

              <div className="bg-slate-700 rounded-xl p-4">
                <div className="flex justify-between">
                  <h3 className="font-bold">TSLA</h3>
                  <p>5 Shares</p>
                </div>

                <p className="text-red-400 mt-2">
                  Loss: -₹1200
                </p>
              </div>
            </div>
          </div>

          {/* Market News */}
          <div className="bg-slate-800 rounded-2xl p-6">
            <h2 className="text-2xl font-bold mb-6">
              Market News
            </h2>

            <div className="space-y-4">
              <div className="bg-slate-700 rounded-xl p-4">
                <h3 className="font-bold">
                  NVIDIA hits record high
                </h3>

                <p className="text-slate-400 mt-2 text-sm">
                  AI chip demand pushes NVIDIA stock upward.
                </p>
              </div>

              <div className="bg-slate-700 rounded-xl p-4">
                <h3 className="font-bold">
                  Tesla announces new EV
                </h3>

                <p className="text-slate-400 mt-2 text-sm">
                  Investors react positively to Tesla’s new launch.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
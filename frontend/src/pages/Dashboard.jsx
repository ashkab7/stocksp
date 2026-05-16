import Navbar from '../components/Navbar'

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-8">
        <h1 className="text-5xl font-bold text-green-400 mb-10">
          Market Dashboard
        </h1>

        {/* Top Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <div className="bg-slate-800 p-6 rounded-2xl">
            <h2 className="text-slate-400">
              Wallet Balance
            </h2>

            <p className="text-3xl font-bold mt-3">
              ₹100000
            </p>
          </div>

          <div className="bg-slate-800 p-6 rounded-2xl">
            <h2 className="text-slate-400">
              Portfolio Value
            </h2>

            <p className="text-3xl font-bold mt-3">
              ₹124500
            </p>
          </div>

          <div className="bg-slate-800 p-6 rounded-2xl">
            <h2 className="text-slate-400">
              Profit/Loss
            </h2>

            <p className="text-3xl font-bold text-green-400 mt-3">
              +24.5%
            </p>
          </div>

          <div className="bg-slate-800 p-6 rounded-2xl">
            <h2 className="text-slate-400">
              Trades
            </h2>

            <p className="text-3xl font-bold mt-3">
              42
            </p>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Stocks */}
          <div className="bg-slate-800 p-6 rounded-2xl">
            <h2 className="text-2xl font-bold mb-6">
              Trending Stocks
            </h2>

            <div className="space-y-4">
              <div className="bg-slate-700 p-4 rounded-xl flex justify-between">
                <div>
                  <h3 className="font-bold">AAPL</h3>
                  <p className="text-slate-400">
                    Apple Inc.
                  </p>
                </div>

                <div className="text-right">
                  <p>$210.54</p>
                  <p className="text-green-400">
                    +2.4%
                  </p>
                </div>
              </div>

              <div className="bg-slate-700 p-4 rounded-xl flex justify-between">
                <div>
                  <h3 className="font-bold">TSLA</h3>
                  <p className="text-slate-400">
                    Tesla
                  </p>
                </div>

                <div className="text-right">
                  <p>$189.31</p>
                  <p className="text-red-400">
                    -1.2%
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Portfolio */}
          <div className="bg-slate-800 p-6 rounded-2xl">
            <h2 className="text-2xl font-bold mb-6">
              Portfolio
            </h2>

            <div className="space-y-4">
              <div className="bg-slate-700 p-4 rounded-xl">
                <div className="flex justify-between">
                  <h3 className="font-bold">AAPL</h3>
                  <p>10 Shares</p>
                </div>

                <p className="text-green-400 mt-2">
                  +₹3500 Profit
                </p>
              </div>

              <div className="bg-slate-700 p-4 rounded-xl">
                <div className="flex justify-between">
                  <h3 className="font-bold">TSLA</h3>
                  <p>5 Shares</p>
                </div>

                <p className="text-red-400 mt-2">
                  -₹1200 Loss
                </p>
              </div>
            </div>
          </div>

          {/* News */}
          <div className="bg-slate-800 p-6 rounded-2xl">
            <h2 className="text-2xl font-bold mb-6">
              Market News
            </h2>

            <div className="space-y-4">
              <div className="bg-slate-700 p-4 rounded-xl">
                <h3 className="font-bold">
                  NVIDIA reaches all-time high
                </h3>

                <p className="text-slate-400 mt-2 text-sm">
                  AI boom continues pushing chip stocks upward.
                </p>
              </div>

              <div className="bg-slate-700 p-4 rounded-xl">
                <h3 className="font-bold">
                  Tesla launches new EV
                </h3>

                <p className="text-slate-400 mt-2 text-sm">
                  Investors react positively after announcement.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
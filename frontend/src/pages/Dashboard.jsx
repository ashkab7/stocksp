import { Navigate } from 'react-router-dom'
import Navbar from '../components/Navbar'

export default function Dashboard() {

  const token = localStorage.getItem('token')

  if (!token) {
    return <Navigate to="/login" />
  }

  const username = localStorage.getItem('username')

  const wallet =
    localStorage.getItem('wallet_balance')

  return (

    <div className="min-h-screen bg-slate-950 text-white">

      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-8">

        {/* Header */}
        <div className="mb-10">

          <h1 className="text-5xl font-bold text-green-400 mb-3">
            Welcome, {username}
          </h1>

          <p className="text-slate-400 text-lg">
            Manage your virtual trading portfolio
          </p>

        </div>

        {/* Top Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">

          {/* Wallet */}
          <div className="bg-slate-800 p-6 rounded-2xl shadow-lg">

            <h2 className="text-slate-400 text-lg">
              Wallet Balance
            </h2>

            <p className="text-3xl font-bold mt-3">
              ₹{wallet}
            </p>

          </div>

          {/* Portfolio */}
          <div className="bg-slate-800 p-6 rounded-2xl shadow-lg">

            <h2 className="text-slate-400 text-lg">
              Portfolio Value
            </h2>

            <p className="text-3xl font-bold mt-3">
              ₹124500
            </p>

          </div>

          {/* Profit */}
          <div className="bg-slate-800 p-6 rounded-2xl shadow-lg">

            <h2 className="text-slate-400 text-lg">
              Profit / Loss
            </h2>

            <p className="text-3xl font-bold text-green-400 mt-3">
              +24.5%
            </p>

          </div>

          {/* Trades */}
          <div className="bg-slate-800 p-6 rounded-2xl shadow-lg">

            <h2 className="text-slate-400 text-lg">
              Total Trades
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

              {/* Stock Card */}
              <div className="bg-slate-700 rounded-xl p-4 flex justify-between items-center">

                <div>
                  <h3 className="font-bold text-lg">
                    AAPL
                  </h3>

                  <p className="text-slate-400">
                    Apple Inc.
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-semibold">
                    $210.54
                  </p>

                  <p className="text-green-400">
                    +2.4%
                  </p>
                </div>

              </div>

              {/* Stock Card */}
              <div className="bg-slate-700 rounded-xl p-4 flex justify-between items-center">

                <div>
                  <h3 className="font-bold text-lg">
                    TSLA
                  </h3>

                  <p className="text-slate-400">
                    Tesla
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-semibold">
                    $189.31
                  </p>

                  <p className="text-red-400">
                    -1.2%
                  </p>
                </div>

              </div>

              {/* Stock Card */}
              <div className="bg-slate-700 rounded-xl p-4 flex justify-between items-center">

                <div>
                  <h3 className="font-bold text-lg">
                    NVDA
                  </h3>

                  <p className="text-slate-400">
                    NVIDIA
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-semibold">
                    $910.10
                  </p>

                  <p className="text-green-400">
                    +5.8%
                  </p>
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

                  <h3 className="font-bold">
                    AAPL
                  </h3>

                  <p>
                    10 Shares
                  </p>

                </div>

                <p className="text-green-400 mt-2">
                  +₹3500 Profit
                </p>

              </div>

              <div className="bg-slate-700 rounded-xl p-4">

                <div className="flex justify-between">

                  <h3 className="font-bold">
                    TSLA
                  </h3>

                  <p>
                    5 Shares
                  </p>

                </div>

                <p className="text-red-400 mt-2">
                  -₹1200 Loss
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
                  NVIDIA reaches all-time high
                </h3>

                <p className="text-slate-400 mt-2 text-sm">
                  AI demand continues driving chip stocks upward.
                </p>

              </div>

              <div className="bg-slate-700 rounded-xl p-4">

                <h3 className="font-bold">
                  Tesla launches new EV model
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
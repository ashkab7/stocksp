import { Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'

import Navbar from '../components/Navbar'
import API from '../services/api'

export default function Dashboard() {

  // =========================
  // Auth Check
  // =========================

  const token = localStorage.getItem('token')

  if (!token) {
    return <Navigate to="/login" />
  }

  // =========================
  // User Data
  // =========================

  const username =
    localStorage.getItem('username')

  // =========================
  // States
  // =========================

  const [walletBalance, setWalletBalance] =
    useState(0)

  const [portfolio, setPortfolio] =
    useState([])

  const [appleStock, setAppleStock] =
    useState(null)

  const [teslaStock, setTeslaStock] =
    useState(null)

  const [nvidiaStock, setNvidiaStock] =
    useState(null)

  // =========================
  // Load Data
  // =========================

  useEffect(() => {

    fetchData()

  }, [])

  // =========================
  // Fetch APIs
  // =========================

  const fetchData = async () => {

    try {

      // =========================
      // Stock APIs
      // =========================

      const appleResponse =
        await API.get('/stock/AAPL')

      const teslaResponse =
        await API.get('/stock/TSLA')

      const nvidiaResponse =
        await API.get('/stock/NVDA')

      setAppleStock(
        appleResponse.data
      )

      setTeslaStock(
        teslaResponse.data
      )

      setNvidiaStock(
        nvidiaResponse.data
      )

      // =========================
      // Portfolio API
      // =========================

      const portfolioResponse =
        await API.get('/portfolio', {

          headers: {
            Authorization: `Bearer ${token}`
          }

        })

      setPortfolio(
        portfolioResponse.data.holdings
      )

      setWalletBalance(
        portfolioResponse.data.wallet_balance
      )

    } catch (error) {

      console.log(error)

    }
  }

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
              ₹{walletBalance.toFixed(2)}
            </p>

          </div>

          {/* Portfolio */}
          <div className="bg-slate-800 p-6 rounded-2xl shadow-lg">

            <h2 className="text-slate-400 text-lg">
              Portfolio Holdings
            </h2>

            <p className="text-3xl font-bold mt-3">
              {portfolio.length}
            </p>

          </div>

          {/* Profit */}
          <div className="bg-slate-800 p-6 rounded-2xl shadow-lg">

            <h2 className="text-slate-400 text-lg">
              Profit / Loss
            </h2>

            <p className="text-3xl font-bold text-green-400 mt-3">
              Live
            </p>

          </div>

          {/* Trades */}
          <div className="bg-slate-800 p-6 rounded-2xl shadow-lg">

            <h2 className="text-slate-400 text-lg">
              Market Status
            </h2>

            <p className="text-3xl font-bold text-green-400 mt-3">
              Active
            </p>

          </div>

        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Live Stocks */}
          <div className="bg-slate-800 rounded-2xl p-6">

            <h2 className="text-2xl font-bold mb-6">
              Live Market Stocks
            </h2>

            <div className="space-y-4">

              {/* Apple */}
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
                    ${appleStock?.c}
                  </p>

                  <p className="text-green-400">
                    {appleStock?.dp}%
                  </p>

                </div>

              </div>

              {/* Tesla */}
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
                    ${teslaStock?.c}
                  </p>

                  <p className="text-red-400">
                    {teslaStock?.dp}%
                  </p>

                </div>

              </div>

              {/* NVIDIA */}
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
                    ${nvidiaStock?.c}
                  </p>

                  <p className="text-green-400">
                    {nvidiaStock?.dp}%
                  </p>

                </div>

              </div>

            </div>

          </div>

          {/* Portfolio Holdings */}
          <div className="bg-slate-800 rounded-2xl p-6">

            <h2 className="text-2xl font-bold mb-6">
              Portfolio Holdings
            </h2>

            <div className="space-y-4">

              {
                portfolio.map((stock, index) => (

                  <div
                    key={index}
                    className="bg-slate-700 rounded-xl p-4"
                  >

                    <div className="flex justify-between">

                      <h3 className="font-bold">
                        {stock.symbol}
                      </h3>

                      <p>
                        {stock.quantity} Shares
                      </p>

                    </div>

                    <p className="text-green-400 mt-2">
                      Avg Price: ${stock.average_price}
                    </p>

                  </div>

                ))
              }

            </div>

          </div>

          {/* News */}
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
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'

import Navbar from '../components/Navbar'
import API from '../services/api'

export default function Transactions() {

  const token = localStorage.getItem('token')

  if (!token) {
    return <Navigate to="/login" />
  }

  const [transactions, setTransactions] =
    useState([])

  useEffect(() => {

    fetchTransactions()

  }, [])

  const fetchTransactions = async () => {

    try {

      const response =
        await API.get('/stock/transactions', {

          headers: {
            Authorization: `Bearer ${token}`
          }

        })

      setTransactions(response.data)

    } catch (error) {

      console.log(error)

    }
  }

  return (

    <div className="min-h-screen bg-slate-950 text-white">

      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-8">

        <h1 className="text-5xl font-bold text-green-400 mb-10">
          Transaction History
        </h1>

        <div className="bg-slate-800 rounded-2xl overflow-hidden">

          <table className="w-full">

            <thead className="bg-slate-700">

              <tr>

                <th className="p-4 text-left">
                  Symbol
                </th>

                <th className="p-4 text-left">
                  Type
                </th>

                <th className="p-4 text-left">
                  Quantity
                </th>

                <th className="p-4 text-left">
                  Price
                </th>

                <th className="p-4 text-left">
                  Date
                </th>

              </tr>

            </thead>

            <tbody>

              {
                transactions.map((tx, index) => (

                  <tr
                    key={index}
                    className="border-b border-slate-700"
                  >

                    <td className="p-4">
                      {tx.symbol}
                    </td>

                    <td
                      className={`p-4 font-bold ${
                        tx.type === 'BUY'
                          ? 'text-green-400'
                          : 'text-red-400'
                      }`}
                    >
                      {tx.type}
                    </td>

                    <td className="p-4">
                      {tx.quantity}
                    </td>

                    <td className="p-4">
                      ${tx.price}
                    </td>

                    <td className="p-4 text-slate-400">
                      {tx.created_at}
                    </td>

                  </tr>

                ))
              }

            </tbody>

          </table>

        </div>

      </div>

    </div>
  )
}
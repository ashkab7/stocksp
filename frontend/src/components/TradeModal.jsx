import { useState } from 'react'
import API from '../services/api'

export default function TradeModal({

  symbol,
  type,
  onClose,
  refreshData

}) {

  const [quantity, setQuantity] =
    useState(1)

  const [loading, setLoading] =
    useState(false)

  const token =
    localStorage.getItem('token')

  const handleTrade = async () => {

    try {

      setLoading(true)

      const endpoint =
        type === 'BUY'
          ? '/buy'
          : '/sell'

      await API.post(

        endpoint,

        {
          symbol,
          quantity
        },

        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }

      )

      await refreshData()

      onClose()

    } catch (error) {

      alert(
        error.response?.data?.message
      )

    } finally {

      setLoading(false)

    }
  }

  return (

    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">

      <div className="bg-slate-800 p-8 rounded-2xl w-[400px]">

        <h2 className="text-3xl font-bold mb-6">

          {type} {symbol}

        </h2>

        <input
          type="number"
          min="1"
          value={quantity}
          onChange={(e) =>
            setQuantity(e.target.value)
          }
          className="w-full p-4 rounded-xl bg-slate-700 outline-none mb-6"
        />

        <div className="flex gap-4">

          <button
            onClick={handleTrade}
            disabled={loading}
            className={`flex-1 p-4 rounded-xl font-bold ${
              type === 'BUY'
                ? 'bg-green-500'
                : 'bg-red-500'
            }`}
          >

            {
              loading
                ? 'Processing...'
                : type
            }

          </button>

          <button
            onClick={onClose}
            className="flex-1 bg-slate-600 p-4 rounded-xl font-bold"
          >
            Cancel
          </button>

        </div>

      </div>

    </div>
  )
}
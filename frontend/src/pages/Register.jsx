import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import API from '../services/api'

export default function Register() {

  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [walletBalance, setWalletBalance] = useState('100000')

  const handleRegister = async (e) => {

    e.preventDefault()

    try {

      await API.post('/register', {
        username,
        email,
        password,
        wallet_balance: parseFloat(walletBalance)
      })

      alert('Registration Successful')

      navigate('/login')

    } catch (error) {

      alert(
        error.response?.data?.message ||
        'Registration Failed'
      )
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">

      <div className="bg-slate-800 w-full max-w-md p-8 rounded-3xl shadow-2xl">

        <h1 className="text-4xl font-bold text-green-400 mb-2">
          Create Account
        </h1>

        <p className="text-slate-400 mb-8">
          Start your trading journey
        </p>

        <form
          className="space-y-5"
          onSubmit={handleRegister}
        >

          <div>
            <label className="block mb-2 text-slate-300">
              Username
            </label>

            <input
              type="text"
              value={username}
              onChange={(e) =>
                setUsername(e.target.value)
              }
              placeholder="Enter username"
              className="w-full p-4 rounded-xl bg-slate-700 text-white outline-none focus:ring-2 focus:ring-green-400"
            />
          </div>

          <div>
            <label className="block mb-2 text-slate-300">
              Email
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              placeholder="Enter email"
              className="w-full p-4 rounded-xl bg-slate-700 text-white outline-none focus:ring-2 focus:ring-green-400"
            />
          </div>

          <div>
            <label className="block mb-2 text-slate-300">
              Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              placeholder="Enter password"
              className="w-full p-4 rounded-xl bg-slate-700 text-white outline-none focus:ring-2 focus:ring-green-400"
            />
          </div>

          <div>
            <label className="block mb-2 text-slate-300">
              Initial Wallet Balance (₹)
            </label>

            <input
              type="number"
              value={walletBalance}
              onChange={(e) =>
                setWalletBalance(e.target.value)
              }
              placeholder="Enter initial balance"
              className="w-full p-4 rounded-xl bg-slate-700 text-white outline-none focus:ring-2 focus:ring-green-400"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-green-500 hover:bg-green-600 transition p-4 rounded-xl text-lg font-bold"
          >
            Register
          </button>

        </form>

        <p className="text-slate-400 mt-6 text-center">
          Already have an account?{' '}

          <Link
            to="/login"
            className="text-green-400 hover:underline"
          >
            Login
          </Link>

        </p>

      </div>

    </div>
  )
}
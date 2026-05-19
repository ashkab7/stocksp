import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import API from '../services/api'

export default function Login() {

  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleLogin = async (e) => {

    e.preventDefault()

    try {

      const response = await API.post('/login', {
        email,
        password
      })

      localStorage.setItem(
        'token',
        response.data.token
      )

      localStorage.setItem(
        'username',
        response.data.username
      )

      localStorage.setItem(
        'wallet_balance',
        response.data.wallet_balance
      )

      alert('Login Successful')

      navigate('/')

    } catch (error) {

      alert(
        error.response?.data?.message ||
        'Login Failed'
      )
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">

      <div className="bg-slate-800 w-full max-w-md p-8 rounded-3xl shadow-2xl">

        <h1 className="text-4xl font-bold text-green-400 mb-2">
          Welcome Back
        </h1>

        <p className="text-slate-400 mb-8">
          Login to continue trading
        </p>

        <form
          className="space-y-5"
          onSubmit={handleLogin}
        >

          <div>
            <label className="block mb-2 text-slate-300">
              Email
            </label>

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              className="w-full p-4 rounded-xl bg-slate-700 text-white outline-none focus:ring-2 focus:ring-green-400"
            />
          </div>

          <div>
            <label className="block mb-2 text-slate-300">
              Password
            </label>

            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              className="w-full p-4 rounded-xl bg-slate-700 text-white outline-none focus:ring-2 focus:ring-green-400"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-green-500 hover:bg-green-600 transition p-4 rounded-xl text-lg font-bold"
          >
            Login
          </button>

        </form>

        <p className="text-slate-400 mt-6 text-center">
          Don’t have an account?{' '}

          <Link
            to="/register"
            className="text-green-400 hover:underline"
          >
            Register
          </Link>

        </p>

      </div>

    </div>
  )
}
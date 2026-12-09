import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import API, { errMsg, saveSession } from '../services/api'
import AuthLayout, { Field, inputClass } from '../components/AuthLayout'

export default function Login() {
  const navigate = useNavigate()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    if (!login.trim() || !password) {
      setError('Enter your username or email, and your password.')
      return
    }
    setBusy(true)
    try {
      const response = await API.post('/login', { login: login.trim(), password })
      saveSession(response.data)
      toast.success(`Welcome back, ${response.data.username}`)
      navigate('/')
    } catch (err) {
      setError(errMsg(err, 'Could not reach the server. Is the backend running?'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Log in" subtitle="Use your username or email address.">
      <form className="space-y-5" onSubmit={handleLogin} noValidate>
        <Field label="Username or email">
          <input
            type="text"
            autoComplete="username"
            autoFocus
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            placeholder="e.g. ash or ash@example.com"
            className={inputClass}
          />
        </Field>

        <Field label="Password">
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              className={`${inputClass} pr-16`}
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-200">
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </Field>

        {error && <div className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">{error}</div>}

        <button type="submit" disabled={busy}
          className="w-full bg-green-500 hover:bg-green-600 disabled:opacity-60 transition py-2.5 rounded-lg font-semibold text-white">
          {busy ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="text-sm text-slate-400 mt-6">
        New to StockSim? <Link to="/register" className="text-slate-100 underline underline-offset-4 hover:text-green-400">Create an account</Link>
      </p>
    </AuthLayout>
  )
}

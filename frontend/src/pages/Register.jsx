import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import API, { errMsg, saveSession } from '../services/api'
import AuthLayout, { Field, inputClass } from '../components/AuthLayout'

const BALANCE_PRESETS = [10000, 100000, 1000000]

function validate({ username, email, password, confirm, balance }) {
  const errors = {}
  if (!/^[A-Za-z0-9_.]{3,30}$/.test(username)) errors.username = '3 to 30 characters: letters, numbers, _ or .'
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Enter a valid email address'
  if (password.length < 6) errors.password = 'At least 6 characters'
  if (confirm !== password) errors.confirm = "Passwords don't match"
  const b = Number(balance)
  if (!Number.isFinite(b) || b <= 0) errors.balance = 'Enter an amount greater than 0'
  return errors
}

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '', balance: '100000' })
  const [touched, setTouched] = useState(false)
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const errors = validate(form)
  const show = (key) => (touched ? errors[key] : undefined)

  const handleRegister = async (e) => {
    e.preventDefault()
    setTouched(true)
    setServerError('')
    if (Object.keys(errors).length) return
    setBusy(true)
    try {
      await API.post('/register', {
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        wallet_balance: Number(form.balance),
      })
      // Log straight in so the user lands on the dashboard.
      const res = await API.post('/login', { login: form.username.trim(), password: form.password })
      saveSession(res.data)
      toast.success('Account created')
      navigate('/')
    } catch (err) {
      setServerError(errMsg(err, 'Could not reach the server. Is the backend running?'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="You'll log in with your username or email.">
      <form className="space-y-4" onSubmit={handleRegister} noValidate>
        <Field label="Username" hint="Letters, numbers, _ or . (3 to 30 characters)" error={show('username')}>
          <input type="text" autoComplete="username" autoFocus value={form.username} onChange={set('username')}
            placeholder="e.g. ash_trades" className={inputClass} />
        </Field>

        <Field label="Email" error={show('email')}>
          <input type="email" autoComplete="email" value={form.email} onChange={set('email')}
            placeholder="you@example.com" className={inputClass} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Password" error={show('password')}>
            <input type="password" autoComplete="new-password" value={form.password} onChange={set('password')}
              className={inputClass} />
          </Field>
          <Field label="Confirm password" error={show('confirm')}>
            <input type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')}
              className={inputClass} />
          </Field>
        </div>

        <Field label="Starting virtual balance" error={show('balance')}>
          <div className="flex gap-2 mb-2">
            {BALANCE_PRESETS.map((v) => (
              <button type="button" key={v} onClick={() => setForm({ ...form, balance: String(v) })}
                className={`flex-1 py-1.5 rounded-lg text-sm border transition ${Number(form.balance) === v ? 'border-slate-300 text-white bg-slate-800' : 'border-slate-700 text-slate-400 hover:border-slate-500'}`}>
                {v.toLocaleString()}
              </button>
            ))}
          </div>
          <input type="number" min="1" value={form.balance} onChange={set('balance')} className={inputClass} />
        </Field>

        {serverError && <div className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">{serverError}</div>}

        <button type="submit" disabled={busy}
          className="w-full bg-green-500 hover:bg-green-600 disabled:opacity-60 transition py-2.5 rounded-lg font-semibold text-white">
          {busy ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="text-sm text-slate-400 mt-6">
        Already have an account? <Link to="/login" className="text-slate-100 underline underline-offset-4 hover:text-green-400">Log in</Link>
      </p>
    </AuthLayout>
  )
}

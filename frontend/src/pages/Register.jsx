import { Link } from 'react-router-dom'

export default function Register() {
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <div className="bg-slate-800 w-full max-w-md p-8 rounded-3xl shadow-2xl">
        <h1 className="text-4xl font-bold text-green-400 mb-2">
          Create Account
        </h1>

        <p className="text-slate-400 mb-8">
          Start your virtual trading journey
        </p>

        <form className="space-y-5">
          <div>
            <label className="block mb-2 text-slate-300">
              Username
            </label>

            <input
              type="text"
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
              placeholder="Enter password"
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
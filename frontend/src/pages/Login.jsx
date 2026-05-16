export default function Login() {
  return (
    <div className="bg-slate-900 min-h-screen flex items-center justify-center text-white">
      <div className="bg-slate-800 p-8 rounded-2xl w-96">
        <h1 className="text-3xl font-bold mb-6">
          Login
        </h1>

        <input
          type="email"
          placeholder="Email"
          className="w-full p-3 rounded-lg text-black mb-4"
        />

        <input
          type="password"
          placeholder="Password"
          className="w-full p-3 rounded-lg text-black mb-4"
        />

        <button className="w-full bg-green-500 hover:bg-green-600 p-3 rounded-lg font-semibold">
          Login
        </button>
      </div>
    </div>
  )
}
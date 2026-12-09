/** Two-column layout shared by the login and sign-up pages. */
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 border-r border-slate-800 bg-slate-900">
        <div className="text-xl font-semibold tracking-tight">Stock<span className="text-green-400">Sim</span></div>
        <div className="max-w-md">
          <h2 className="text-3xl font-semibold leading-tight mb-4">Practise trading with virtual money, on real market prices.</h2>
          <ul className="space-y-3 text-slate-400">
            <li>US and Indian stocks with live quotes and charts</li>
            <li>Limit, stop-loss, stop-limit and trailing-stop orders</li>
            <li>Lessons and quizzes for beginners</li>
            <li>Race an AI trader that starts with the same money as you</li>
          </ul>
        </div>
        <p className="text-xs text-slate-500">Simulation only. No real money is involved.</p>
      </div>

      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="lg:hidden text-xl font-semibold tracking-tight mb-8">Stock<span className="text-green-400">Sim</span></div>
          <h1 className="text-2xl font-semibold mb-1">{title}</h1>
          <p className="text-slate-400 mb-8">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export function Field({ label, hint, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-300 mb-1.5">{label}</label>
      {children}
      {error ? <p className="text-xs text-red-400 mt-1">{error}</p> : hint ? <p className="text-xs text-slate-500 mt-1">{hint}</p> : null}
    </div>
  );
}

export const inputClass =
  "w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder-slate-500 outline-none focus:border-slate-400 transition";

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function Navbar() {
  const username = localStorage.getItem('username');
  const [region, setRegion] = useState(localStorage.getItem('marketRegion') || 'US');

  const toggleRegion = () => {
    const newRegion = region === 'US' ? 'India' : 'US';
    setRegion(newRegion);
    localStorage.setItem('marketRegion', newRegion);
    window.dispatchEvent(new Event('regionChange'));
  };

  useEffect(() => {
    const handleRegion = () => {
      setRegion(localStorage.getItem('marketRegion') || 'US');
    };
    window.addEventListener('regionChange', handleRegion);
    return () => window.removeEventListener('regionChange', handleRegion);
  }, []);

  const handleLogout = () => {

    localStorage.removeItem('token')
    localStorage.removeItem('username')
    localStorage.removeItem('wallet_balance')

    window.location.href = '/login'
  }

  return (
    <nav className="bg-slate-900 border-b border-slate-800 px-8 py-4 flex justify-between items-center">

      {/* Logo */}
      <div>
        <Link
          to="/"
          className="text-3xl font-bold text-green-400"
        >
          StockSim
        </Link>
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-6">

        {/* Region Toggle */}
        <div className="flex items-center gap-2 bg-slate-800 p-1 rounded-xl mr-2 border border-slate-700">
          <button 
            onClick={() => region !== 'US' && toggleRegion()}
            className={`px-3 py-1 rounded-lg text-sm font-bold transition ${region === 'US' ? 'bg-green-500 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            🇺🇸 US
          </button>
          <button 
            onClick={() => region !== 'India' && toggleRegion()}
            className={`px-3 py-1 rounded-lg text-sm font-bold transition ${region === 'India' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            🇮🇳 IND
          </button>
        </div>

        <Link
          to="/"
          className="text-slate-300 hover:text-green-400 transition font-semibold"
        >
          Dashboard
        </Link>

        <Link
          to="/portfolio"
          className="text-slate-300 hover:text-green-400 transition"
        >
          Portfolio
        </Link>

        <Link
          to="/market"
          className="text-slate-300 hover:text-green-400 transition"
        >
          Market
        </Link>
        <Link
  to="/transactions"
  className="text-slate-300 hover:text-green-400 transition"
>
  Transactions
</Link>

        {/* Username */}
        <div className="bg-slate-800 px-4 py-2 rounded-xl">
          <span className="text-green-400 font-semibold">
            {username}
          </span>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="bg-red-500 hover:bg-red-600 transition px-4 py-2 rounded-xl font-semibold"
        >
          Logout
        </button>

      </div>

    </nav>
  )
}
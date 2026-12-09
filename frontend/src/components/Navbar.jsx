import { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';
import { marketStatus } from '../utils/portfolio';

const LINKS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/market', label: 'Market' },
  { to: '/portfolio', label: 'Positions' },
  { to: '/orders', label: 'Orders' },
  { to: '/watchlists', label: 'Watchlists' },
  { to: '/alerts', label: 'Alerts' },
  { to: '/transactions', label: 'History' },
  { to: '/bot', label: 'AI Bot' },
  { to: '/time-machine', label: 'Time Machine' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/learn', label: 'Learn' },
];

export default function Navbar() {
  const username = localStorage.getItem('username');
  const [region, setRegion] = useState(localStorage.getItem('marketRegion') || 'US');
  const [menuOpen, setMenuOpen] = useState(false);
  const status = marketStatus(region);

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

  // Pop a toast when a price alert fires (checked every 60s).
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    const check = () => API.get('/alerts/unseen').then((r) => {
      (r.data || []).forEach((a) => toast(
        `Alert: ${a.symbol} is ${a.condition === 'ABOVE' ? 'above' : 'below'} ${a.target_price} (now ${Number(a.triggered_price).toFixed(2)})`,
        { duration: 8000 }
      ));
    }).catch(() => {});
    check();
    const id = setInterval(check, 60000);
    return () => clearInterval(id);
  }, []);

  const handleLogout = () => {

    localStorage.removeItem('token')
    localStorage.removeItem('username')
    localStorage.removeItem('wallet_balance')

    window.location.href = '/login'
  }

  const linkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-lg text-sm font-semibold transition whitespace-nowrap ${
      isActive ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
    }`;

  return (
    <nav className="bg-slate-900 border-b border-slate-800 px-6 py-3 sticky top-0 z-40">
      <div className="flex justify-between items-center gap-4">

        {/* Logo */}
        <div className="flex items-center gap-3">
          <Link to="/" className="text-xl font-semibold tracking-tight text-white">Stock<span className="text-green-400">Sim</span></Link>
          <span className={`hidden md:inline text-xs px-2 py-1 rounded-full font-semibold ${status.isOpen ? 'bg-green-500/20 text-green-400' : 'bg-slate-700 text-slate-400'}`}>
            ● {status.label}
          </span>
        </div>

        {/* Navigation (desktop) */}
        <div className="hidden xl:flex items-center gap-1">
          {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>{l.label}</NavLink>)}
        </div>

        <div className="flex items-center gap-3">
          {/* Region Toggle */}
          <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700">
            <button
              onClick={() => region !== 'US' && toggleRegion()}
              className={`px-2 py-1 rounded-lg text-xs font-bold transition ${region === 'US' ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              🇺🇸 US
            </button>
            <button
              onClick={() => region !== 'India' && toggleRegion()}
              className={`px-2 py-1 rounded-lg text-xs font-bold transition ${region === 'India' ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              🇮🇳 IND
            </button>
          </div>

          <div className="hidden sm:block bg-slate-800 px-3 py-1.5 rounded-xl">
            <span className="text-green-400 font-semibold text-sm">{username}</span>
          </div>

          <button
            onClick={handleLogout}
            className="border border-slate-700 hover:bg-slate-800 transition px-3 py-1.5 rounded-lg font-medium text-sm text-slate-300"
          >
            Logout
          </button>

          <button onClick={() => setMenuOpen(!menuOpen)} className="xl:hidden text-2xl px-2" aria-label="Menu">☰</button>
        </div>
      </div>

      {/* Navigation (mobile / narrow) */}
      {menuOpen && (
        <div className="xl:hidden flex flex-wrap gap-1 pt-3">
          {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={linkClass} onClick={() => setMenuOpen(false)}>{l.label}</NavLink>)}
        </div>
      )}
    </nav>
  )
}

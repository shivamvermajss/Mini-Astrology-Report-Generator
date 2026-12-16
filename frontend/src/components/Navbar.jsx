import { LogOut, Sparkles, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-brand">
          <div className="brand-badge brand-badge-sm">
            <Sparkles size={18} />
          </div>
          <div>
            <span className="navbar-title">Mini Astrology Report Generator</span>
            <span className="navbar-tagline">Birth Chart &amp; Planetary Insights</span>
          </div>
        </div>

        <div className="navbar-actions">
          <div className="user-chip" title={user?.email || ''}>
            <User size={15} />
            <span>{user?.name || 'Explorer'}</span>
          </div>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}

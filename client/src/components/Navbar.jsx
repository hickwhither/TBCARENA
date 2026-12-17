import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { getCodeforcesRank } from '../utils/codeforces';
import { CodeforcesIcon } from './CodeforcesIcon';

export function Navbar({ activePage, onNavigate }) {
  const { user, loading, loginWithCodeforces, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  const rating = user?.rating || 800;
  const rank = getCodeforcesRank(user ? rating : null);

  return (
    <header className="navbar bg-base-100/90 backdrop-blur border-b border-base-300 px-4 sm:px-8">
      <div className="flex-1 flex items-center gap-4">
        <button
          type="button"
          onClick={() => onNavigate('arena')}
          className="flex items-center gap-2.5 font-bold text-lg tracking-tight cursor-pointer"
        >
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-primary/15 text-primary font-mono text-sm">
            &lt;/&gt;
          </span>
          <span>TBCArena</span>
        </button>

        <nav className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onNavigate('arena')}
            className={`btn btn-sm ${activePage === 'arena' ? 'btn-primary btn-soft' : 'btn-ghost'}`}
          >
            Arena
          </button>
          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className={`btn btn-sm ${
              activePage === 'leaderboard' ? 'btn-primary btn-soft' : 'btn-ghost'
            }`}
          >
            Leaderboard
          </button>
        </nav>
      </div>

      <div className="flex-none flex items-center gap-3">
        {loading ? (
          <span className="loading loading-spinner loading-sm text-primary" aria-label="Loading session" />
        ) : user ? (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 bg-base-200 rounded-full pl-1.5 pr-3 py-1">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.handle}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold uppercase">
                  {user.handle?.[0] || '?'}
                </div>
              )}
              <span className={`font-semibold text-sm ${rank.colorClass}`}>{user.handle}</span>
              <span className="badge badge-xs badge-ghost font-mono">{rating}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="btn btn-sm btn-ghost border border-base-300"
            >
              {loggingOut ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={loginWithCodeforces}
            className="btn btn-sm btn-primary gap-2"
          >
            <CodeforcesIcon className="w-4 h-4" />
            Login with Codeforces
          </button>
        )}
      </div>
    </header>
  );
}

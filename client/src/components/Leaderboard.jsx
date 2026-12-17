import { useCallback, useEffect, useState } from 'react';
import { getLeaderboard } from '../api/leaderboard';
import { useAuth } from '../hooks/useAuth';
import { getCodeforcesRank } from '../utils/codeforces';

function RankBadge({ rank }) {
  if (rank === 1) return <span className="badge badge-warning font-bold">#1</span>;
  if (rank === 2) return <span className="badge badge-neutral font-bold">#2</span>;
  if (rank === 3) return <span className="badge badge-accent font-bold">#3</span>;
  return <span className="font-mono text-sm text-base-content/70">#{rank}</span>;
}

export function Leaderboard() {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadLeaderboard = useCallback(async () => {
    setError(null);
    try {
      const data = await getLeaderboard();
      setEntries(data.leaderboard || []);
    } catch (err) {
      setError(err.message || 'Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getLeaderboard()
      .then((data) => {
        if (active) setEntries(data.leaderboard || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load leaderboard');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="w-full max-w-3xl space-y-5">
      <div className="card bg-base-100 border border-base-300 shadow-xl">
        <div className="card-body gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Rating Leaderboard</h1>
              <p className="text-sm text-base-content/60">
                Top players ranked by TBCArena Elo rating
              </p>
            </div>
            <button
              type="button"
              onClick={loadLeaderboard}
              disabled={loading}
              className="btn btn-sm btn-outline"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          {error && (
            <div role="alert" className="alert alert-error text-sm">
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-10">
              <span className="loading loading-spinner loading-md text-primary" />
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-10 text-sm text-base-content/60">
              No players on the leaderboard yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th className="w-16">Rank</th>
                    <th>Player</th>
                    <th>Record (W-L-D)</th>
                    <th className="text-right">Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => {
                    const cfRank = getCodeforcesRank(entry.rating);
                    const isMe = user && entry.id === user.id;

                    return (
                      <tr key={entry.id} className={isMe ? 'bg-primary/10' : ''}>
                        <td>
                          <RankBadge rank={entry.rank} />
                        </td>
                        <td>
                          <div className="flex items-center gap-3">
                            {entry.avatar ? (
                              <img
                                src={entry.avatar}
                                alt={entry.handle}
                                className="w-8 h-8 rounded-full object-cover border border-base-300"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-bold uppercase border border-base-300">
                                {entry.handle?.[0] || '?'}
                              </div>
                            )}
                            <div className="flex items-center gap-2">
                              <span className={`font-semibold ${cfRank.colorClass}`}>
                                {entry.handle}
                              </span>
                              {isMe && <span className="badge badge-xs badge-primary">You</span>}
                            </div>
                          </div>
                        </td>
                        <td className="font-mono text-sm">
                          <span className="text-success">{entry.wins}</span> -{' '}
                          <span className="text-error">{entry.losses}</span> -{' '}
                          <span className="text-base-content/60">{entry.draws}</span>
                        </td>
                        <td className={`text-right font-mono font-bold text-base ${cfRank.colorClass}`}>
                          {entry.rating}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

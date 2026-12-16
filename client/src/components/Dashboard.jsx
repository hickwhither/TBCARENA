import { useAuth } from '../hooks/useAuth';
import { useDuel } from '../hooks/useDuel';
import { getCodeforcesRank } from '../utils/codeforces';
import { DuelArena } from './DuelArena';
import { DuelHistory } from './DuelHistory';

export function Dashboard() {
  const { user, error, clearError, refreshUser } = useAuth();
  const {
    connected,
    queueStatus,
    matchingOpponent,
    activeDuel,
    finishedDuel,
    history,
    stats,
    duelError,
    notice,
    joinQueue,
    leaveQueue,
    checkSubmission,
    forfeitDuel,
    dismissFinishedDuel,
    clearDuelError,
    clearNotice,
  } = useDuel(user, refreshUser);

  const rating = user.rating || 800;
  const rank = getCodeforcesRank(rating);
  const shownDuel = activeDuel || finishedDuel;

  return (
    <div className="w-full max-w-3xl space-y-5">
      {error && (
        <div role="alert" className="alert alert-error text-sm">
          <span>{error}</span>
          <button type="button" onClick={clearError} className="btn btn-xs btn-ghost">
            ✕
          </button>
        </div>
      )}

      {duelError && (
        <div role="alert" className="alert alert-error text-sm">
          <span>{duelError}</span>
          <button type="button" onClick={clearDuelError} className="btn btn-xs btn-ghost">
            ✕
          </button>
        </div>
      )}

      <div className="card bg-base-100 border border-base-300 shadow-sm">
        <div className="card-body py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.handle}
                className="w-16 h-16 rounded-full object-cover border-2 border-base-300"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-primary/15 text-primary flex items-center justify-center text-2xl font-bold uppercase border-2 border-base-300">
                {user.handle?.[0] || '?'}
              </div>
            )}

            <div>
              <h2 className={`text-2xl font-bold tracking-tight ${rank.colorClass}`}>
                {user.handle}
              </h2>
              <div className="flex items-center gap-2 text-sm text-base-content/70">
                <span>TBCArena Rating:</span>
                <span className={`font-mono font-bold text-base ${rank.colorClass}`}>{rating}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-center">
            <div className="px-3 py-1.5 rounded-lg bg-base-200 border border-base-300">
              <div className="text-xs text-base-content/60">Record (W-L-D)</div>
              <div className="font-mono font-bold text-sm">
                <span className="text-success">{stats.wins}</span> -{' '}
                <span className="text-error">{stats.losses}</span> -{' '}
                <span className="text-base-content/70">{stats.draws}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {shownDuel ? (
        <DuelArena
          key={shownDuel.id}
          duel={shownDuel}
          currentUserId={user.id}
          notice={notice}
          onClearNotice={clearNotice}
          onCheckSubmission={checkSubmission}
          onForfeit={forfeitDuel}
          onQueueAgain={joinQueue}
          onBackToLobby={dismissFinishedDuel}
        />
      ) : (
        <>
          <div className="card bg-base-100 border border-base-300 shadow-xl">
            <div className="card-body items-center text-center gap-4 py-8">
              <div className="space-y-1">
                <h3 className="text-xl font-bold">1v1 Quick Match</h3>
                <p className="text-sm text-base-content/70 max-w-md">
                  Get matched with an opponent near your TBCArena rating. First player to get
                  Accepted on Codeforces wins!
                </p>
              </div>

              {matchingOpponent ? (
                <div className="flex flex-col items-center gap-3 py-2">
                  <span className="loading loading-spinner loading-md text-primary" />
                  <p className="text-sm font-medium">
                    Matched with <span className="font-bold">{matchingOpponent}</span>! Picking an
                    unsolved Codeforces problem...
                  </p>
                </div>
              ) : queueStatus.inQueue ? (
                <div className="flex flex-col items-center gap-3 w-full max-w-sm">
                  <div className="flex items-center gap-2 text-primary font-medium">
                    <span className="loading loading-ring loading-md" />
                    <span>Searching for opponent... ({queueStatus.waitSeconds}s)</span>
                  </div>
                  <p className="text-xs text-base-content/60 font-mono">
                    Rating range:{' '}
                    {queueStatus.currentRange ? `±${queueStatus.currentRange}` : 'Any rating'} ·{' '}
                    Players in queue: {queueStatus.queueSize}
                  </p>
                  <button type="button" onClick={leaveQueue} className="btn btn-outline btn-sm">
                    Cancel Search
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={joinQueue}
                    disabled={!connected}
                    className="btn btn-primary btn-lg px-8"
                  >
                    {connected ? 'Find Duel' : 'Connecting to Arena...'}
                  </button>
                  <span className="text-xs text-base-content/50">
                    30 min limit · 1 Codeforces problem · Elo rated
                  </span>
                </div>
              )}
            </div>
          </div>

          <DuelHistory duels={history} currentUserId={user.id} />
        </>
      )}
    </div>
  );
}

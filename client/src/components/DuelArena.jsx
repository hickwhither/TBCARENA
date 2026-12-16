import { useEffect, useState } from 'react';
import { getCodeforcesRank } from '../utils/codeforces';

function formatCountdown(endsAt) {
  const remainingMs = Math.max(0, new Date(endsAt).getTime() - Date.now());
  const totalSeconds = Math.floor(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatVerdict(submission) {
  if (!submission) return { label: 'No submission yet', badgeClass: 'badge-ghost' };

  const verdict = submission.verdict;
  if (verdict === 'OK') return { label: 'Accepted', badgeClass: 'badge-success' };
  if (verdict === 'TESTING') return { label: 'Testing...', badgeClass: 'badge-info' };

  const readable = verdict
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  const testInfo =
    typeof submission.passedTestCount === 'number'
      ? ` (test ${submission.passedTestCount + 1})`
      : '';
  return { label: `${readable}${testInfo}`, badgeClass: 'badge-warning' };
}

function PlayerCard({ player, isCurrentUser, isWinner, isFinished }) {
  const rating = isFinished ? player.ratingAfter ?? player.ratingBefore : player.ratingBefore;
  const delta =
    isFinished && typeof player.ratingAfter === 'number'
      ? player.ratingAfter - player.ratingBefore
      : null;
  const rank = getCodeforcesRank(rating);
  const submissionInfo = formatVerdict(player.latestSubmission);

  return (
    <div
      className={`rounded-xl border p-4 bg-base-200/70 flex flex-col gap-3 ${
        isWinner ? 'border-success ring-1 ring-success/40' : 'border-base-300'
      }`}
    >
      <div className="flex items-center gap-3">
        {player.avatar ? (
          <img
            src={player.avatar}
            alt={player.handle}
            className="w-12 h-12 rounded-full object-cover border border-base-300"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-primary/15 text-primary flex items-center justify-center text-lg font-bold uppercase border border-base-300">
            {player.handle?.[0] || '?'}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`font-bold truncate ${rank.colorClass}`}>{player.handle}</span>
            {isCurrentUser && <span className="badge badge-xs badge-primary">You</span>}
            {isWinner && <span className="badge badge-xs badge-success">Winner</span>}
          </div>
          <div className="flex items-center gap-2 text-sm font-mono">
            <span className={rank.colorClass}>{rating}</span>
            {delta !== null && (
              <span className={delta >= 0 ? 'text-success font-semibold' : 'text-error font-semibold'}>
                ({delta >= 0 ? `+${delta}` : delta})
              </span>
            )}
          </div>
        </div>
      </div>

      {!isFinished && (
        <div className="flex items-center justify-between text-xs pt-1 border-t border-base-300">
          <span className="text-base-content/60">Latest attempt</span>
          <span className={`badge badge-sm ${submissionInfo.badgeClass}`}>{submissionInfo.label}</span>
        </div>
      )}
    </div>
  );
}

function getFinishSummary(duel, currentUserId) {
  const isDraw = duel.winnerId === null;
  const didWin = duel.winnerId === currentUserId;

  let title = 'Draw';
  let alertClass = 'alert-info';
  if (!isDraw) {
    title = didWin ? 'Victory!' : 'Defeat';
    alertClass = didWin ? 'alert-success' : 'alert-error';
  }

  let reasonText = 'Match completed.';
  if (duel.resultReason === 'ac') {
    reasonText = didWin
      ? 'You solved the problem first on Codeforces!'
      : isDraw
        ? 'Solved simultaneously.'
        : 'Your opponent solved the problem first.';
  } else if (duel.resultReason === 'timeout') {
    reasonText = 'Time expired with no accepted submission.';
  } else if (duel.resultReason === 'forfeit') {
    reasonText = didWin ? 'Your opponent resigned the duel.' : 'You resigned the duel.';
  }

  return { title, alertClass, reasonText };
}

export function DuelArena({
  duel,
  currentUserId,
  notice,
  onClearNotice,
  onCheckSubmission,
  onForfeit,
  onQueueAgain,
  onBackToLobby,
}) {
  const isFinished = duel.status === 'finished';
  const [timeLeft, setTimeLeft] = useState(() => formatCountdown(duel.endsAt));
  const [confirmForfeit, setConfirmForfeit] = useState(false);
  const [checkCooldown, setCheckCooldown] = useState(false);

  useEffect(() => {
    if (isFinished) return undefined;

    const timer = setInterval(() => {
      setTimeLeft(formatCountdown(duel.endsAt));
    }, 1000);

    return () => clearInterval(timer);
  }, [duel.endsAt, isFinished]);

  const handleCheck = () => {
    if (checkCooldown) return;
    onCheckSubmission();
    setCheckCooldown(true);
    setTimeout(() => setCheckCooldown(false), 3000);
  };

  const finishSummary = isFinished ? getFinishSummary(duel, currentUserId) : null;

  return (
    <div className="card bg-base-100 border border-base-300 shadow-xl">
      <div className="card-body gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="badge badge-primary badge-outline font-semibold">1v1 CP Duel</span>
            <span className="text-xs text-base-content/60 font-mono">Duel #{duel.id}</span>
          </div>

          {!isFinished ? (
            <div className="flex items-center gap-2 bg-base-200 px-3 py-1.5 rounded-lg border border-base-300">
              <span className="text-xs text-base-content/60">Time Left</span>
              <span className="font-mono font-bold text-lg">{timeLeft}</span>
            </div>
          ) : (
            <span className="badge badge-neutral">Finished</span>
          )}
        </div>

        {finishSummary && (
          <div role="alert" className={`alert ${finishSummary.alertClass}`}>
            <div>
              <h3 className="font-bold text-base">{finishSummary.title}</h3>
              <p className="text-sm">{finishSummary.reasonText}</p>
            </div>
          </div>
        )}

        {notice && !isFinished && (
          <div role="status" className="alert alert-info text-sm py-2">
            <span>{notice}</span>
            <button type="button" onClick={onClearNotice} className="btn btn-xs btn-ghost">
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <PlayerCard
            player={duel.player1}
            isCurrentUser={duel.player1.id === currentUserId}
            isWinner={isFinished && duel.winnerId === duel.player1.id}
            isFinished={isFinished}
          />
          <PlayerCard
            player={duel.player2}
            isCurrentUser={duel.player2.id === currentUserId}
            isWinner={isFinished && duel.winnerId === duel.player2.id}
            isFinished={isFinished}
          />
        </div>

        <div className="rounded-xl border border-base-300 bg-base-200/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider text-base-content/60 font-semibold">
                Problem
              </span>
              <span className="badge badge-sm badge-outline font-mono">
                *{duel.problem.rating}
              </span>
            </div>
            <h3 className="text-lg font-bold">
              {duel.problem.contestId}
              {duel.problem.index}. {duel.problem.name}
            </h3>
            <p className="text-xs text-base-content/60">
              Submit your solution on Codeforces — submissions are checked automatically every few seconds.
            </p>
          </div>

          <a
            href={duel.problem.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary shrink-0"
          >
            Open on Codeforces ↗
          </a>
        </div>

        {!isFinished ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleCheck}
              disabled={checkCooldown}
              className="btn btn-outline btn-sm"
            >
              {checkCooldown ? 'Checking...' : 'Check Submission Now'}
            </button>

            {!confirmForfeit ? (
              <button
                type="button"
                onClick={() => setConfirmForfeit(true)}
                className="btn btn-ghost btn-sm text-error"
              >
                Resign Duel
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-error font-medium">Confirm resign?</span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmForfeit(false);
                    onForfeit();
                  }}
                  className="btn btn-error btn-xs"
                >
                  Yes, Resign
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmForfeit(false)}
                  className="btn btn-ghost btn-xs"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <button type="button" onClick={onBackToLobby} className="btn btn-ghost btn-sm">
              Back to Lobby
            </button>
            <button type="button" onClick={onQueueAgain} className="btn btn-primary btn-sm">
              Queue Next Duel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

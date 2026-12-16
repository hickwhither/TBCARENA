import { getCodeforcesRank } from '../utils/codeforces';

export function DuelHistory({ duels, currentUserId }) {
  if (!duels || duels.length === 0) {
    return (
      <div className="card bg-base-100 border border-base-300 shadow-sm">
        <div className="card-body py-6 text-center text-sm text-base-content/60">
          No duels played yet. Start a Quick Match to play your first CP Duel!
        </div>
      </div>
    );
  }

  return (
    <div className="card bg-base-100 border border-base-300 shadow-sm">
      <div className="card-body gap-3">
        <h3 className="font-bold text-base">Recent Duels</h3>
        <div className="overflow-x-auto">
          <table className="table table-sm">
            <thead>
              <tr>
                <th>Result</th>
                <th>Opponent</th>
                <th>Problem</th>
                <th className="text-right">Rating</th>
              </tr>
            </thead>
            <tbody>
              {duels.map((duel) => {
                const isP1 = duel.player1.id === currentUserId;
                const me = isP1 ? duel.player1 : duel.player2;
                const opponent = isP1 ? duel.player2 : duel.player1;
                const oppRank = getCodeforcesRank(opponent.ratingBefore);
                const delta =
                  typeof me.ratingAfter === 'number' ? me.ratingAfter - me.ratingBefore : 0;

                let resultBadge = <span className="badge badge-sm badge-ghost">Draw</span>;
                if (duel.winnerId === currentUserId) {
                  resultBadge = <span className="badge badge-sm badge-success">Win</span>;
                } else if (duel.winnerId !== null) {
                  resultBadge = <span className="badge badge-sm badge-error">Loss</span>;
                }

                return (
                  <tr key={duel.id}>
                    <td>{resultBadge}</td>
                    <td>
                      <span className={`font-medium ${oppRank.colorClass}`}>
                        {opponent.handle}
                      </span>{' '}
                      <span className="text-xs text-base-content/50 font-mono">
                        ({opponent.ratingBefore})
                      </span>
                    </td>
                    <td>
                      <a
                        href={duel.problem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link link-hover text-sm"
                      >
                        {duel.problem.contestId}
                        {duel.problem.index}. {duel.problem.name}
                      </a>{' '}
                      <span className="badge badge-xs badge-outline font-mono">
                        *{duel.problem.rating}
                      </span>
                    </td>
                    <td
                      className={`text-right font-mono font-semibold ${
                        delta > 0 ? 'text-success' : delta < 0 ? 'text-error' : 'text-base-content/60'
                      }`}
                    >
                      {delta > 0 ? `+${delta}` : delta}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { useAuth } from '../hooks/useAuth';
import { CodeforcesIcon } from './CodeforcesIcon';

export function LoginCard() {
  const { error, clearError, loginWithCodeforces } = useAuth();

  return (
    <div className="card w-full max-w-md bg-base-100 border border-base-300 shadow-xl">
      <div className="card-body gap-5">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-2xl bg-base-200 border border-base-300 flex items-center justify-center">
            <CodeforcesIcon className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Sign in to TBCArena</h1>
          <p className="text-sm text-base-content/70">
            Compete in real-time 1v1 competitive programming duels using your Codeforces handle and rating.
          </p>
        </div>

        {error && (
          <div role="alert" className="alert alert-error text-sm py-2.5">
            <span>{error}</span>
            <button
              type="button"
              onClick={clearError}
              className="btn btn-xs btn-ghost"
              aria-label="Dismiss error"
            >
              ✕
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={loginWithCodeforces}
          className="btn btn-primary btn-lg w-full gap-3 text-base"
        >
          <CodeforcesIcon className="w-5 h-5" />
          Continue with Codeforces
        </button>

        <div className="divider text-xs text-base-content/50 my-0">OIDC Authentication</div>

        <p className="text-xs text-center text-base-content/60">
          You will be redirected to Codeforces to authorize your profile, handle, and current rating.
        </p>
      </div>
    </div>
  );
}

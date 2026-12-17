import { ApiError, apiRequest, getApiUrl } from './client';

/**
 * Fetches the currently authenticated user from GET /me.
 * Returns null when unauthenticated (401).
 */
export async function getCurrentUser() {
  try {
    return await apiRequest('/api/me', { method: 'GET' });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

/**
 * Starts Codeforces OAuth/OIDC login by redirecting to GET /auth/codeforces.
 */
export function loginWithCodeforces() {
  window.location.assign(getApiUrl('/auth/codeforces'));
}

/**
 * Logs out the current user via POST /auth/logout.
 */
export async function logoutUser() {
  return apiRequest('/auth/logout', { method: 'POST' });
}

import { apiRequest } from './client';

export async function getLeaderboard() {
  return apiRequest('/api/leaderboard', { method: 'GET' });
}

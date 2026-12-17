import { apiRequest } from './client';

export async function getActiveDuel() {
  return apiRequest('/api/duels/active', { method: 'GET' });
}

export async function getDuelHistory() {
  return apiRequest('/api/duels/history', { method: 'GET' });
}

export async function checkDuelSubmission(duelId) {
  return apiRequest(`/api/duels/${duelId}/check`, { method: 'POST' });
}

export async function forfeitDuelRequest(duelId) {
  return apiRequest(`/api/duels/${duelId}/forfeit`, { method: 'POST' });
}

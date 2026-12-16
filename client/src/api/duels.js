import { apiRequest } from './client';

export async function getActiveDuel() {
  return apiRequest('/duels/active', { method: 'GET' });
}

export async function getDuelHistory() {
  return apiRequest('/duels/history', { method: 'GET' });
}

export async function checkDuelSubmission(duelId) {
  return apiRequest(`/duels/${duelId}/check`, { method: 'POST' });
}

export async function forfeitDuelRequest(duelId) {
  return apiRequest(`/duels/${duelId}/forfeit`, { method: 'POST' });
}

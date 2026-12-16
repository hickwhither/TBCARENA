import { io } from 'socket.io-client';

const SOCKET_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function createDuelSocket() {
  return io(SOCKET_URL || undefined, {
    withCredentials: true,
    autoConnect: false,
  });
}

import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import User from './models/User.js';
import {
  checkDuelSubmissions,
  finishDuel,
  getActiveDuelForUser,
  getQueueStatusForUser,
  initDuelManager,
  joinQueue,
  leaveQueue,
  serializeDuel,
} from './services/duelManager.js';

function parseCookies(cookieHeader = '') {
  const result = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

export function setupSocket(httpServer, clientUrl) {
  const io = new Server(httpServer, {
    cors: {
      origin: clientUrl,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie);
      const token = cookies.token;
      if (!token) {
        return next(new Error('Unauthorized'));
      }

      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findByPk(payload.userId);
      if (!user) {
        return next(new Error('Unauthorized'));
      }

      socket.data.userId = user.id;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  initDuelManager(io);

  io.on('connection', async (socket) => {
    const userId = socket.data.userId;
    socket.join(`user:${userId}`);

    try {
      const activeDuel = await getActiveDuelForUser(userId);
      if (activeDuel) {
        socket.join(`duel:${activeDuel.id}`);
        socket.emit('duel:started', serializeDuel(activeDuel));
      } else {
        socket.emit('queue:status', getQueueStatusForUser(userId));
      }
    } catch (err) {
      console.error('Socket init error:', err);
    }

    socket.on('queue:join', async () => {
      try {
        const user = await User.findByPk(userId);
        if (!user) return;
        await joinQueue(user);
      } catch (err) {
        console.error('queue:join error:', err);
        socket.emit('queue:error', { message: 'Failed to join matchmaking queue' });
      }
    });

    socket.on('queue:leave', () => {
      leaveQueue(userId);
    });

    socket.on('duel:check', async ({ duelId } = {}) => {
      try {
        const activeDuel = await getActiveDuelForUser(userId);
        if (!activeDuel || (duelId && activeDuel.id !== duelId)) return;
        const result = await checkDuelSubmissions(activeDuel, { force: true });
        if (result.cooldown) {
          socket.emit('duel:notice', {
            message: 'Please wait a moment before checking again.',
          });
        }
      } catch (err) {
        console.error('duel:check error:', err);
      }
    });

    socket.on('duel:forfeit', async ({ duelId } = {}) => {
      try {
        const activeDuel = await getActiveDuelForUser(userId);
        if (!activeDuel || (duelId && activeDuel.id !== duelId)) return;
        const winnerId =
          activeDuel.player1Id === userId ? activeDuel.player2Id : activeDuel.player1Id;
        await finishDuel(activeDuel, winnerId, 'forfeit');
      } catch (err) {
        console.error('duel:forfeit error:', err);
      }
    });

    socket.on('disconnect', () => {
      setTimeout(() => {
        const room = io.sockets.adapter.rooms.get(`user:${userId}`);
        if (!room || room.size === 0) {
          leaveQueue(userId);
        }
      }, 3000);
    });
  });

  return io;
}

import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import Duel from '../models/Duel.js';
import User from '../models/User.js';
import { checkPlayerProblemSubmissions, pickDuelProblem } from './codeforces.js';
import { calculateElo } from './elo.js';

const DUEL_DURATION_SECONDS = 30 * 60; // 30 minutes
const TICK_INTERVAL_MS = 5000;
const MANUAL_CHECK_COOLDOWN_MS = 3000;

const queue = new Map(); // userId -> { userId, handle, avatar, rating, joinedAt }
const liveSubmissions = new Map(); // duelId -> { [userId]: latestSubmission }
const lastCheckAt = new Map(); // duelId -> timestamp
const activeCheckLocks = new Set(); // duelId
const finishingDuels = new Set(); // duelId

let ioInstance = null;
let tickTimer = null;
let matchmakingRunning = false;

function getAllowedRange(waitMs) {
  if (waitMs >= 45000) return Infinity;
  return 150 + Math.floor(waitMs / 10000) * 100;
}

export function serializeDuel(duel) {
  const subs = liveSubmissions.get(duel.id) || {};
  return {
    id: duel.id,
    status: duel.status,
    durationSeconds: duel.durationSeconds,
    startedAt: duel.startedAt,
    endsAt: duel.endsAt,
    finishedAt: duel.finishedAt,
    winnerId: duel.winnerId,
    resultReason: duel.resultReason,
    problem: {
      contestId: duel.problemContestId,
      index: duel.problemIndex,
      name: duel.problemName,
      rating: duel.problemRating,
      url: duel.problemUrl,
    },
    player1: {
      id: duel.player1Id,
      handle: duel.player1Handle,
      avatar: duel.player1Avatar,
      ratingBefore: duel.player1RatingBefore,
      ratingAfter: duel.player1RatingAfter,
      latestSubmission: subs[duel.player1Id] || null,
    },
    player2: {
      id: duel.player2Id,
      handle: duel.player2Handle,
      avatar: duel.player2Avatar,
      ratingBefore: duel.player2RatingBefore,
      ratingAfter: duel.player2RatingAfter,
      latestSubmission: subs[duel.player2Id] || null,
    },
  };
}

export async function getActiveDuelForUser(userId) {
  return Duel.findOne({
    where: {
      status: 'active',
      [Op.or]: [{ player1Id: userId }, { player2Id: userId }],
    },
    order: [['createdAt', 'DESC']],
  });
}

export function getQueueStatusForUser(userId) {
  const entry = queue.get(userId);
  if (!entry) {
    return {
      inQueue: false,
      queueSize: queue.size,
      waitSeconds: 0,
      currentRange: 150,
    };
  }
  const waitMs = Date.now() - entry.joinedAt;
  const range = getAllowedRange(waitMs);
  return {
    inQueue: true,
    queueSize: queue.size,
    waitSeconds: Math.floor(waitMs / 1000),
    currentRange: Number.isFinite(range) ? range : null,
  };
}

function emitQueueStatusToAll() {
  if (!ioInstance) return;
  for (const userId of queue.keys()) {
    ioInstance.to(`user:${userId}`).emit('queue:status', getQueueStatusForUser(userId));
  }
}

export async function joinQueue(user) {
  const existingDuel = await getActiveDuelForUser(user.id);
  if (existingDuel) {
    if (ioInstance) {
      await ioInstance.in(`user:${user.id}`).socketsJoin(`duel:${existingDuel.id}`);
      ioInstance.to(`user:${user.id}`).emit('duel:started', serializeDuel(existingDuel));
    }
    return { status: 'in_duel', duel: serializeDuel(existingDuel) };
  }

  if (!queue.has(user.id)) {
    queue.set(user.id, {
      userId: user.id,
      handle: user.handle,
      avatar: user.avatar || null,
      rating: user.rating || 800,
      joinedAt: Date.now(),
    });
  }

  emitQueueStatusToAll();
  await tryMatchmaking();
  return { status: 'queued', queue: getQueueStatusForUser(user.id) };
}

export function leaveQueue(userId) {
  const removed = queue.delete(userId);
  if (ioInstance) {
    ioInstance.to(`user:${userId}`).emit('queue:status', getQueueStatusForUser(userId));
  }
  if (removed) {
    emitQueueStatusToAll();
  }
  return removed;
}

async function tryMatchmaking() {
  if (matchmakingRunning || queue.size < 2) return;
  matchmakingRunning = true;

  try {
    while (queue.size >= 2) {
      const entries = Array.from(queue.values()).sort((a, b) => a.joinedAt - b.joinedAt);
      const now = Date.now();
      let matchedPair = null;

      for (let i = 0; i < entries.length && !matchedPair; i++) {
        for (let j = i + 1; j < entries.length; j++) {
          const a = entries[i];
          const b = entries[j];
          const maxAllowed = Math.max(
            getAllowedRange(now - a.joinedAt),
            getAllowedRange(now - b.joinedAt)
          );
          if (Math.abs(a.rating - b.rating) <= maxAllowed) {
            matchedPair = [a, b];
            break;
          }
        }
      }

      if (!matchedPair) break;

      const [p1, p2] = matchedPair;
      queue.delete(p1.userId);
      queue.delete(p2.userId);
      emitQueueStatusToAll();

      if (ioInstance) {
        ioInstance.to(`user:${p1.userId}`).emit('queue:matching', { opponentHandle: p2.handle });
        ioInstance.to(`user:${p2.userId}`).emit('queue:matching', { opponentHandle: p1.handle });
      }

      try {
        const [user1, user2] = await Promise.all([
          User.findByPk(p1.userId),
          User.findByPk(p2.userId),
        ]);

        if (!user1 || !user2) {
          throw new Error('Matched user record not found');
        }

        const r1 = user1.rating || 800;
        const r2 = user2.rating || 800;
        const problem = await pickDuelProblem(r1, r2, user1.handle, user2.handle);

        const startedAt = new Date();
        const endsAt = new Date(startedAt.getTime() + DUEL_DURATION_SECONDS * 1000);

        const duel = await Duel.create({
          status: 'active',
          player1Id: user1.id,
          player2Id: user2.id,
          player1Handle: user1.handle,
          player2Handle: user2.handle,
          player1Avatar: user1.avatar,
          player2Avatar: user2.avatar,
          player1RatingBefore: r1,
          player2RatingBefore: r2,
          problemContestId: problem.contestId,
          problemIndex: problem.index,
          problemName: problem.name,
          problemRating: problem.rating,
          problemUrl: problem.url,
          durationSeconds: DUEL_DURATION_SECONDS,
          startedAt,
          endsAt,
        });

        liveSubmissions.set(duel.id, {});

        if (ioInstance) {
          await ioInstance.in(`user:${user1.id}`).socketsJoin(`duel:${duel.id}`);
          await ioInstance.in(`user:${user2.id}`).socketsJoin(`duel:${duel.id}`);
          ioInstance.to(`duel:${duel.id}`).emit('duel:started', serializeDuel(duel));
        }
      } catch (err) {
        console.error('Failed to create duel:', err);
        if (ioInstance) {
          const msg = 'Failed to start duel from Codeforces problemset. Please queue again.';
          ioInstance.to(`user:${p1.userId}`).emit('queue:error', { message: msg });
          ioInstance.to(`user:${p2.userId}`).emit('queue:error', { message: msg });
          ioInstance.to(`user:${p1.userId}`).emit('queue:status', getQueueStatusForUser(p1.userId));
          ioInstance.to(`user:${p2.userId}`).emit('queue:status', getQueueStatusForUser(p2.userId));
        }
      }
    }
  } finally {
    matchmakingRunning = false;
  }
}

export async function finishDuel(duelOrId, winnerId, resultReason) {
  const duelId = typeof duelOrId === 'number' ? duelOrId : duelOrId.id;
  if (finishingDuels.has(duelId)) return null;
  finishingDuels.add(duelId);

  try {
    const updatedDuel = await sequelize.transaction(async (t) => {
      const duel = await Duel.findByPk(duelId, { transaction: t });
      if (!duel || duel.status !== 'active') {
        return null;
      }

      const [user1, user2] = await Promise.all([
        User.findByPk(duel.player1Id, { transaction: t }),
        User.findByPk(duel.player2Id, { transaction: t }),
      ]);

      const r1 = user1?.rating || duel.player1RatingBefore || 800;
      const r2 = user2?.rating || duel.player2RatingBefore || 800;

      const score1 = winnerId === duel.player1Id ? 1 : winnerId === duel.player2Id ? 0 : 0.5;
      const { rating1After, rating2After } = calculateElo(r1, r2, score1);

      if (user1) await user1.update({ rating: rating1After }, { transaction: t });
      if (user2) await user2.update({ rating: rating2After }, { transaction: t });

      await duel.update(
        {
          status: 'finished',
          winnerId,
          resultReason,
          player1RatingAfter: rating1After,
          player2RatingAfter: rating2After,
          finishedAt: new Date(),
        },
        { transaction: t }
      );

      return duel;
    });

    if (!updatedDuel) return null;

    const payload = serializeDuel(updatedDuel);
    if (ioInstance) {
      ioInstance
        .to(`duel:${updatedDuel.id}`)
        .to(`user:${updatedDuel.player1Id}`)
        .to(`user:${updatedDuel.player2Id}`)
        .emit('duel:finished', payload);
    }

    liveSubmissions.delete(updatedDuel.id);
    lastCheckAt.delete(updatedDuel.id);
    return payload;
  } finally {
    finishingDuels.delete(duelId);
  }
}

export async function checkDuelSubmissions(duel, { force = false } = {}) {
  if (!duel || duel.status !== 'active') return { duel: null, checked: false };

  const now = Date.now();
  if (now >= new Date(duel.endsAt).getTime()) {
    const finished = await finishDuel(duel, null, 'timeout');
    return { duel: finished || serializeDuel(duel), checked: true };
  }

  if (activeCheckLocks.has(duel.id)) {
    return { duel: serializeDuel(duel), checked: false };
  }

  const prevCheck = lastCheckAt.get(duel.id) || 0;
  if (force && now - prevCheck < MANUAL_CHECK_COOLDOWN_MS) {
    return { duel: serializeDuel(duel), checked: false, cooldown: true };
  }

  activeCheckLocks.add(duel.id);
  lastCheckAt.set(duel.id, now);

  try {
    const sinceEpochSec = Math.floor(new Date(duel.startedAt).getTime() / 1000);
    const [res1, res2] = await Promise.all([
      checkPlayerProblemSubmissions(
        duel.player1Handle,
        duel.problemContestId,
        duel.problemIndex,
        sinceEpochSec
      ),
      checkPlayerProblemSubmissions(
        duel.player2Handle,
        duel.problemContestId,
        duel.problemIndex,
        sinceEpochSec
      ),
    ]);

    const currentSubs = liveSubmissions.get(duel.id) || {};
    const nextSubs = {
      [duel.player1Id]: res1.latestSubmission || currentSubs[duel.player1Id] || null,
      [duel.player2Id]: res2.latestSubmission || currentSubs[duel.player2Id] || null,
    };
    liveSubmissions.set(duel.id, nextSubs);

    const ac1 = res1.acceptedSubmission;
    const ac2 = res2.acceptedSubmission;

    if (ac1 || ac2) {
      let winnerId;
      if (ac1 && ac2) {
        winnerId =
          ac1.creationTimeSeconds < ac2.creationTimeSeconds ||
          (ac1.creationTimeSeconds === ac2.creationTimeSeconds && ac1.id <= ac2.id)
            ? duel.player1Id
            : duel.player2Id;
      } else {
        winnerId = ac1 ? duel.player1Id : duel.player2Id;
      }

      const finished = await finishDuel(duel, winnerId, 'ac');
      return { duel: finished || serializeDuel(duel), checked: true };
    }

    const serialized = serializeDuel(duel);
    if (ioInstance) {
      ioInstance.to(`duel:${duel.id}`).emit('duel:update', serialized);
    }

    return { duel: serialized, checked: true };
  } catch (err) {
    console.warn(`Submission check skipped for duel ${duel.id}:`, err.message);
    return { duel: serializeDuel(duel), checked: false };
  } finally {
    activeCheckLocks.delete(duel.id);
  }
}

async function runTick() {
  emitQueueStatusToAll();
  await tryMatchmaking();

  const activeDuels = await Duel.findAll({ where: { status: 'active' } });
  for (const duel of activeDuels) {
    await checkDuelSubmissions(duel);
  }
}

export function initDuelManager(io) {
  ioInstance = io;
  if (!tickTimer) {
    tickTimer = setInterval(() => {
      runTick().catch((err) => console.error('Duel manager tick error:', err));
    }, TICK_INTERVAL_MS);
  }
}

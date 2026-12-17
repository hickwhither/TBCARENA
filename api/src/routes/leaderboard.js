import express from 'express';
import Duel from '../models/Duel.js';
import User from '../models/User.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const [users, finishedDuels] = await Promise.all([
      User.findAll({
        attributes: ['id', 'handle', 'avatar', 'rating'],
        order: [
          ['rating', 'DESC'],
          ['id', 'ASC'],
        ],
        limit: 100,
      }),
      Duel.findAll({
        attributes: ['player1Id', 'player2Id', 'winnerId'],
        where: { status: 'finished' },
      }),
    ]);

    const statsByUser = new Map();
    const ensureStats = (userId) => {
      if (!statsByUser.has(userId)) {
        statsByUser.set(userId, { wins: 0, losses: 0, draws: 0 });
      }
      return statsByUser.get(userId);
    };

    for (const duel of finishedDuels) {
      const p1 = ensureStats(duel.player1Id);
      const p2 = ensureStats(duel.player2Id);

      if (duel.winnerId === null) {
        p1.draws += 1;
        p2.draws += 1;
      } else if (duel.winnerId === duel.player1Id) {
        p1.wins += 1;
        p2.losses += 1;
      } else if (duel.winnerId === duel.player2Id) {
        p2.wins += 1;
        p1.losses += 1;
      }
    }

    const leaderboard = users.map((u, index) => {
      const stats = statsByUser.get(u.id) || { wins: 0, losses: 0, draws: 0 };
      return {
        rank: index + 1,
        id: u.id,
        handle: u.handle,
        avatar: u.avatar,
        rating: u.rating || 800,
        wins: stats.wins,
        losses: stats.losses,
        draws: stats.draws,
      };
    });

    res.json({ leaderboard });
  } catch (err) {
    console.error('GET /leaderboard error:', err);
    res.status(500).json({ error: 'Failed to load leaderboard' });
  }
});

export default router;

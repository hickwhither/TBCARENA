import express from 'express';
import { Op } from 'sequelize';
import { requireAuth } from '../middleware/auth.js';
import Duel from '../models/Duel.js';
import {
  checkDuelSubmissions,
  finishDuel,
  getActiveDuelForUser,
  serializeDuel,
} from '../services/duelManager.js';

const router = express.Router();

router.get('/active', requireAuth, async (req, res) => {
  try {
    const duel = await getActiveDuelForUser(req.user.id);
    if (!duel) {
      return res.json({ duel: null });
    }
    res.json({ duel: serializeDuel(duel) });
  } catch (err) {
    console.error('GET /duels/active error:', err);
    res.status(500).json({ error: 'Failed to load active duel' });
  }
});

router.get('/history', requireAuth, async (req, res) => {
  try {
    const duels = await Duel.findAll({
      where: {
        status: 'finished',
        [Op.or]: [{ player1Id: req.user.id }, { player2Id: req.user.id }],
      },
      order: [['finishedAt', 'DESC']],
      limit: 20,
    });

    const allFinished = await Duel.findAll({
      attributes: ['winnerId'],
      where: {
        status: 'finished',
        [Op.or]: [{ player1Id: req.user.id }, { player2Id: req.user.id }],
      },
    });

    let wins = 0;
    let losses = 0;
    let draws = 0;
    for (const d of allFinished) {
      if (d.winnerId === null) draws += 1;
      else if (d.winnerId === req.user.id) wins += 1;
      else losses += 1;
    }

    res.json({
      stats: { wins, losses, draws },
      duels: duels.map(serializeDuel),
    });
  } catch (err) {
    console.error('GET /duels/history error:', err);
    res.status(500).json({ error: 'Failed to load duel history' });
  }
});

router.post('/:id/check', requireAuth, async (req, res) => {
  try {
    const duelId = Number(req.params.id);
    const duel = await Duel.findByPk(duelId);
    if (!duel || (duel.player1Id !== req.user.id && duel.player2Id !== req.user.id)) {
      return res.status(404).json({ error: 'Duel not found' });
    }

    const result = await checkDuelSubmissions(duel, { force: true });
    res.json(result);
  } catch (err) {
    console.error('POST /duels/:id/check error:', err);
    res.status(500).json({ error: 'Failed to check submission' });
  }
});

router.post('/:id/forfeit', requireAuth, async (req, res) => {
  try {
    const duelId = Number(req.params.id);
    const duel = await Duel.findByPk(duelId);
    if (!duel || (duel.player1Id !== req.user.id && duel.player2Id !== req.user.id)) {
      return res.status(404).json({ error: 'Duel not found' });
    }
    if (duel.status !== 'active') {
      return res.status(400).json({ error: 'Duel is already finished' });
    }

    const winnerId = duel.player1Id === req.user.id ? duel.player2Id : duel.player1Id;
    const finished = await finishDuel(duel, winnerId, 'forfeit');
    res.json({ duel: finished });
  } catch (err) {
    console.error('POST /duels/:id/forfeit error:', err);
    res.status(500).json({ error: 'Failed to forfeit duel' });
  }
});

export default router;

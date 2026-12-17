import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import sequelize from './config/database.js';
import './models/User.js';
import './models/Duel.js';
import authRoutes from './routes/auth.js';
import duelRoutes from './routes/duels.js';
import leaderboardRoutes from './routes/leaderboard.js';
import { requireAuth } from './middleware/auth.js';
import { setupSocket } from './socket.js';

const app = express();
const httpServer = http.createServer(app);
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.use('/auth', authRoutes);
app.use('/api/duels', duelRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

app.get('/api/me', requireAuth, (req, res) => {
  res.json({
    id: req.user.id,
    cfSub: req.user.cfSub,
    handle: req.user.handle,
    avatar: req.user.avatar,
    rating: req.user.rating || 800,
  });
});

app.get('/', (req, res) => {
  res.send('<a href="/auth/codeforces">Login with Codeforces</a>');
});

setupSocket(httpServer, CLIENT_URL);

const PORT = process.env.PORT || 3000;
sequelize.sync().then(() => {
  httpServer.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
});
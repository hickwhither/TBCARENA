import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Duel = sequelize.define('Duel', {
  status: {
    type: DataTypes.ENUM('active', 'finished', 'cancelled'),
    allowNull: false,
    defaultValue: 'active',
  },
  player1Id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  player2Id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  player1Handle: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  player2Handle: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  player1Avatar: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  player2Avatar: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  player1RatingBefore: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  player2RatingBefore: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  player1RatingAfter: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  player2RatingAfter: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  winnerId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  resultReason: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  problemContestId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  problemIndex: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  problemName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  problemRating: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  problemUrl: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  durationSeconds: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1800,
  },
  startedAt: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  endsAt: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  finishedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
});

export default Duel;

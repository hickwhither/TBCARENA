import { useCallback, useEffect, useRef, useState } from 'react';
import { getActiveDuel, getDuelHistory } from '../api/duels';
import { createDuelSocket } from '../api/socket';

const DEFAULT_QUEUE_STATUS = {
  inQueue: false,
  queueSize: 0,
  waitSeconds: 0,
  currentRange: 150,
};

export function useDuel(user, refreshUser) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [queueStatus, setQueueStatus] = useState(DEFAULT_QUEUE_STATUS);
  const [matchingOpponent, setMatchingOpponent] = useState(null);
  const [activeDuel, setActiveDuel] = useState(null);
  const [finishedDuel, setFinishedDuel] = useState(null);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({ wins: 0, losses: 0, draws: 0 });
  const [duelError, setDuelError] = useState(null);
  const [notice, setNotice] = useState(null);

  const loadHistory = useCallback(async () => {
    try {
      const data = await getDuelHistory();
      setHistory(data.duels || []);
      setStats(data.stats || { wins: 0, losses: 0, draws: 0 });
    } catch {
      // Non-blocking: history will retry after next duel
    }
  }, []);

  useEffect(() => {
    if (!user) return undefined;

    let mounted = true;
    const socket = createDuelSocket();
    socketRef.current = socket;

    getActiveDuel()
      .then((data) => {
        if (mounted && data?.duel) {
          setActiveDuel(data.duel);
        }
      })
      .catch(() => {});

    getDuelHistory()
      .then((data) => {
        if (mounted && data) {
          setHistory(data.duels || []);
          setStats(data.stats || { wins: 0, losses: 0, draws: 0 });
        }
      })
      .catch(() => {});

    socket.on('connect', () => {
      setConnected(true);
      setDuelError(null);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('connect_error', () => {
      setConnected(false);
    });

    socket.on('queue:status', (status) => {
      setQueueStatus(status);
      if (!status.inQueue) {
        setMatchingOpponent(null);
      }
    });

    socket.on('queue:matching', ({ opponentHandle }) => {
      setMatchingOpponent(opponentHandle || 'opponent');
      setDuelError(null);
    });

    socket.on('queue:error', ({ message }) => {
      setMatchingOpponent(null);
      setDuelError(message || 'Matchmaking error');
    });

    socket.on('duel:started', (duel) => {
      setMatchingOpponent(null);
      setQueueStatus(DEFAULT_QUEUE_STATUS);
      setFinishedDuel(null);
      setActiveDuel(duel);
      setDuelError(null);
      setNotice(null);
    });

    socket.on('duel:update', (duel) => {
      setActiveDuel(duel);
    });

    socket.on('duel:notice', ({ message }) => {
      setNotice(message);
    });

    socket.on('duel:finished', (duel) => {
      setActiveDuel(null);
      setFinishedDuel(duel);
      setMatchingOpponent(null);
      setNotice(null);
      refreshUser();
      loadHistory();
    });

    socket.connect();

    return () => {
      mounted = false;
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user, refreshUser, loadHistory]);

  const joinQueue = useCallback(() => {
    setDuelError(null);
    setFinishedDuel(null);
    socketRef.current?.emit('queue:join');
  }, []);

  const leaveQueue = useCallback(() => {
    setMatchingOpponent(null);
    socketRef.current?.emit('queue:leave');
  }, []);

  const checkSubmission = useCallback(() => {
    if (!activeDuel) return;
    setNotice(null);
    socketRef.current?.emit('duel:check', { duelId: activeDuel.id });
  }, [activeDuel]);

  const forfeitDuel = useCallback(() => {
    if (!activeDuel) return;
    socketRef.current?.emit('duel:forfeit', { duelId: activeDuel.id });
  }, [activeDuel]);

  const dismissFinishedDuel = useCallback(() => {
    setFinishedDuel(null);
  }, []);

  const clearDuelError = useCallback(() => setDuelError(null), []);
  const clearNotice = useCallback(() => setNotice(null), []);

  return {
    connected,
    queueStatus,
    matchingOpponent,
    activeDuel,
    finishedDuel,
    history,
    stats,
    duelError,
    notice,
    joinQueue,
    leaveQueue,
    checkSubmission,
    forfeitDuel,
    dismissFinishedDuel,
    clearDuelError,
    clearNotice,
  };
}

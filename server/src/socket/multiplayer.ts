import { Server as HttpServer } from 'node:http';
import { Server as SocketServer, Socket } from 'socket.io';
import crypto from 'node:crypto';
import { config, isOriginAllowed } from '../config';

interface RacePlayer {
  socketId: string;
  name: string;
  progress: number; // 0..100
  wpm: number;
  accuracy: number;
  finishedAt: number | null;
  color: string;
}

interface RaceRoom {
  code: string;
  hostSocketId: string;
  text: string;
  status: 'WAITING' | 'COUNTDOWN' | 'RACING' | 'FINISHED';
  countdown: number;
  startedAt: number | null;
  players: Map<string, RacePlayer>;
}

const RACE_TEXTS = [
  'The quick brown fox glides effortlessly across the glowing midnight track while every clean keystroke surges your racer forward ahead of the pack.',
  'Speed feels thrilling when paired with calm control. Keep your eyes reading one word ahead, stay anchored to the home row, and sprint smoothly toward the finish line.',
  'Consistency wins championships. Precision turns raw velocity into unstoppable momentum across every turn, straightaway, and final sprint on the digital circuit.',
];

const PLAYER_COLORS = ['#7c3aed', '#38bdf8', '#d4a843', '#10b981', '#f43f5e', '#f97316'];

const rooms = new Map<string, RaceRoom>();

function serializeRoom(room: RaceRoom) {
  return {
    code: room.code,
    hostSocketId: room.hostSocketId,
    text: room.text,
    status: room.status,
    countdown: room.countdown,
    startedAt: room.startedAt,
    players: Array.from(room.players.values()).sort((a, b) => {
      if (a.finishedAt && b.finishedAt) return a.finishedAt - b.finishedAt;
      if (a.finishedAt) return -1;
      if (b.finishedAt) return 1;
      return b.progress - a.progress;
    }),
  };
}

function broadcastRoomsList(io: SocketServer) {
  const list = Array.from(rooms.values())
    .filter((r) => r.status === 'WAITING')
    .map((r) => ({ code: r.code, playerCount: r.players.size, maxPlayers: 6 }));
  io.emit('race:rooms', list);
}

export function initMultiplayerSocket(httpServer: HttpServer): SocketServer {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) callback(null, true);
        else callback(new Error(`Origin ${origin} not allowed for Socket.IO`));
      },
      credentials: true,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  io.on('connection', (socket: Socket) => {
    let activeRoomCode: string | null = null;

    socket.on('race:list', () => {
      const list = Array.from(rooms.values())
        .filter((r) => r.status === 'WAITING')
        .map((r) => ({ code: r.code, playerCount: r.players.size, maxPlayers: 6 }));
      socket.emit('race:rooms', list);
    });

    socket.on('race:create', (payload: { name?: string }) => {
      const code = crypto.randomBytes(3).toString('hex').toUpperCase();
      const playerName = (payload?.name || 'Racer').trim().slice(0, 24) || 'Racer';
      const text = RACE_TEXTS[Math.floor(Math.random() * RACE_TEXTS.length)];
      const room: RaceRoom = {
        code,
        hostSocketId: socket.id,
        text,
        status: 'WAITING',
        countdown: 3,
        startedAt: null,
        players: new Map(),
      };
      room.players.set(socket.id, {
        socketId: socket.id,
        name: playerName,
        progress: 0,
        wpm: 0,
        accuracy: 100,
        finishedAt: null,
        color: PLAYER_COLORS[0],
      });
      rooms.set(code, room);
      activeRoomCode = code;
      socket.join(code);
      socket.emit('race:state', serializeRoom(room));
      broadcastRoomsList(io);
    });

    socket.on('race:join', (payload: { code: string; name?: string }) => {
      const code = (payload?.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        socket.emit('race:error', { message: `Room "${code}" not found.` });
        return;
      }
      if (room.status !== 'WAITING') {
        socket.emit('race:error', { message: 'This race has already started.' });
        return;
      }
      if (room.players.size >= 6) {
        socket.emit('race:error', { message: 'This room is full (6/6 players).' });
        return;
      }

      const playerName = (payload?.name || 'Racer').trim().slice(0, 24) || 'Racer';
      const color = PLAYER_COLORS[room.players.size % PLAYER_COLORS.length];
      room.players.set(socket.id, {
        socketId: socket.id,
        name: playerName,
        progress: 0,
        wpm: 0,
        accuracy: 100,
        finishedAt: null,
        color,
      });
      activeRoomCode = code;
      socket.join(code);
      io.to(code).emit('race:state', serializeRoom(room));
      broadcastRoomsList(io);
    });

    socket.on('race:start', () => {
      if (!activeRoomCode) return;
      const room = rooms.get(activeRoomCode);
      if (!room || room.hostSocketId !== socket.id || room.status !== 'WAITING') return;

      room.status = 'COUNTDOWN';
      room.countdown = 3;
      io.to(room.code).emit('race:state', serializeRoom(room));
      broadcastRoomsList(io);

      const timer = setInterval(() => {
        const current = rooms.get(room.code);
        if (!current) {
          clearInterval(timer);
          return;
        }
        current.countdown -= 1;
        if (current.countdown <= 0) {
          clearInterval(timer);
          current.status = 'RACING';
          current.startedAt = Date.now();
        }
        io.to(current.code).emit('race:state', serializeRoom(current));
      }, 1000);
    });

    socket.on('race:progress', (payload: { progress: number; wpm: number; accuracy: number }) => {
      if (!activeRoomCode) return;
      const room = rooms.get(activeRoomCode);
      if (!room || room.status !== 'RACING') return;
      const player = room.players.get(socket.id);
      if (!player || player.finishedAt) return;

      player.progress = Math.max(0, Math.min(100, Math.round(payload.progress || 0)));
      player.wpm = Math.max(0, Math.min(250, Math.round((payload.wpm || 0) * 10) / 10));
      player.accuracy = Math.max(0, Math.min(100, Math.round((payload.accuracy || 0) * 10) / 10));

      if (player.progress >= 100) {
        player.finishedAt = Date.now();
      }

      const allFinished = Array.from(room.players.values()).every((p) => p.finishedAt !== null);
      if (allFinished) {
        room.status = 'FINISHED';
      }

      io.to(room.code).emit('race:state', serializeRoom(room));
    });

    const leaveRoom = () => {
      if (!activeRoomCode) return;
      const room = rooms.get(activeRoomCode);
      if (room) {
        room.players.delete(socket.id);
        socket.leave(activeRoomCode);
        if (room.players.size === 0) {
          rooms.delete(activeRoomCode);
        } else {
          if (room.hostSocketId === socket.id) {
            room.hostSocketId = Array.from(room.players.keys())[0];
          }
          io.to(room.code).emit('race:state', serializeRoom(room));
        }
        broadcastRoomsList(io);
      }
      activeRoomCode = null;
    };

    socket.on('race:leave', leaveRoom);
    socket.on('disconnect', leaveRoom);
  });

  return io;
}

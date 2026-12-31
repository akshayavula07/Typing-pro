import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Car, Copy, LogOut, Play, Trophy, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { sound } from '../../lib/sound';
import { SOCKET_ORIGIN } from '../../lib/api';

interface RacePlayer {
  socketId: string;
  name: string;
  progress: number;
  wpm: number;
  accuracy: number;
  finishedAt: number | null;
  color: string;
}

interface RoomState {
  code: string;
  hostSocketId: string;
  text: string;
  status: 'WAITING' | 'COUNTDOWN' | 'RACING' | 'FINISHED';
  countdown: number;
  startedAt: number | null;
  players: RacePlayer[];
}

export function MultiplayerRace() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const socketRef = useRef<Socket | null>(null);

  const [name, setName] = useState(user?.username || 'Typist');
  const [joinCode, setJoinCode] = useState('');
  const [rooms, setRooms] = useState<Array<{ code: string; playerCount: number; maxPlayers: number }>>([]);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [connected, setConnected] = useState(false);
  const [typed, setTyped] = useState('');
  const [errors, setErrors] = useState(0);

  useEffect(() => {
    const socket = io(SOCKET_ORIGIN || undefined, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      withCredentials: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1200,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('race:list');
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('race:rooms', (list) => setRooms(list));
    socket.on('race:state', (state: RoomState) => setRoom(state));
    socket.on('race:error', (err: { message: string }) => showToast(err.message, 'error'));

    return () => {
      socket.disconnect();
    };
  }, [showToast]);

  const createRoom = () => {
    setTyped('');
    setErrors(0);
    socketRef.current?.emit('race:create', { name });
  };

  const joinRoom = (code: string) => {
    setTyped('');
    setErrors(0);
    socketRef.current?.emit('race:join', { code, name });
  };

  const handleTyping = (val: string) => {
    if (!room || room.status !== 'RACING') return;
    const target = room.text;
    if (val.length > typed.length) {
      const idx = val.length - 1;
      if (val[idx] !== target[idx]) {
        sound.playError();
        setErrors((e) => e + 1);
      } else {
        sound.playKey();
      }
    }
    const capped = val.slice(0, target.length);
    setTyped(capped);

    let correct = 0;
    for (let i = 0; i < capped.length; i++) {
      if (capped[i] === target[i]) correct++;
    }
    const elapsedMin = Math.max(0.5, (Date.now() - (room.startedAt || Date.now())) / 1000) / 60;
    const wpm = Math.round(((correct / 5) / elapsedMin) * 10) / 10;
    const accuracy = Math.round((correct / Math.max(1, correct + errors)) * 1000) / 10;
    const progress = Math.round((correct / target.length) * 100);

    socketRef.current?.emit('race:progress', { progress, wpm, accuracy });
  };

  const isHost = room && socketRef.current?.id === room.hostSocketId;

  if (!room) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-navy-700 dark:bg-navy-900/60">
          <div className="flex items-center gap-2 text-sm">
            <span className={`h-2.5 w-2.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <span className="font-semibold text-navy-900 dark:text-white">
              {connected ? 'Live Socket.IO Server Connected' : 'Connecting to race server...'}
            </span>
          </div>
          <Users className="h-4 w-4 text-brand-purple" />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="tm-card space-y-4 p-5">
            <h3 className="font-display text-lg font-bold text-navy-900 dark:text-white">Create a Race Room</h3>
            <input value={name} onChange={(e) => setName(e.target.value)} className="tm-input" placeholder="Your racer nickname" />
            <button onClick={createRoom} disabled={!connected} className="tm-btn-primary w-full">
              <Play className="h-4 w-4" /> Create Private / Public Room
            </button>
          </div>

          <div className="tm-card space-y-4 p-5">
            <h3 className="font-display text-lg font-bold text-navy-900 dark:text-white">Join by Room Code</h3>
            <input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} className="tm-input font-mono uppercase" placeholder="e.g. A1B2C3" />
            <button onClick={() => joinRoom(joinCode)} disabled={!connected || !joinCode.trim()} className="tm-btn-secondary w-full">
              Join Room
            </button>
          </div>
        </div>

        <div className="tm-card p-5">
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Open Waiting Rooms</h4>
          {rooms.length === 0 ? (
            <p className="text-sm text-slate-500">No open rooms right now — create one above and invite friends with the room code!</p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {rooms.map((r) => (
                <button
                  key={r.code}
                  onClick={() => joinRoom(r.code)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold hover:border-brand-purple dark:border-navy-700"
                >
                  <span className="font-mono text-brand-purple">{r.code}</span>
                  <span className="text-xs text-slate-500">({r.playerCount}/{r.maxPlayers})</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy-900 px-5 py-3 text-white">
        <div className="flex items-center gap-3">
          <span className="text-xs uppercase tracking-wider text-slate-400">Room Code</span>
          <span className="font-mono text-lg font-extrabold text-brand-gold">{room.code}</span>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(room.code);
              showToast('Room code copied!', 'success');
            }}
            className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          {room.status === 'WAITING' && isHost && (
            <button onClick={() => socketRef.current?.emit('race:start')} className="rounded-xl bg-emerald-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-400">
              Start Race
            </button>
          )}
          <button
            onClick={() => {
              socketRef.current?.emit('race:leave');
              setRoom(null);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" /> Leave
          </button>
        </div>
      </div>

      {/* Live Track */}
      <div className="space-y-3 rounded-2xl border border-navy-700 bg-navy-950 p-5 text-white">
        {room.players.map((p, idx) => (
          <div key={p.socketId} className="space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-2">
                {p.finishedAt && <Trophy className="h-3.5 w-3.5 text-brand-gold" />}
                {idx + 1}. {p.name}
              </span>
              <span className="font-mono text-slate-300">{p.wpm} WPM · {p.accuracy}% · {p.progress}%</span>
            </div>
            <div className="relative h-7 rounded-full border border-white/10 bg-navy-900">
              <div className="h-full rounded-full opacity-35 transition-all duration-150" style={{ width: `${p.progress}%`, backgroundColor: p.color }} />
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-150" style={{ left: `${Math.max(4, Math.min(96, p.progress))}%` }}>
                <Car className="h-5 w-5" style={{ color: p.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {room.status === 'WAITING' && (
        <p className="text-center text-sm text-slate-500">
          {isHost ? 'Share the room code with friends, then click Start Race when ready.' : 'Waiting for the host to start the race...'}
        </p>
      )}

      {room.status === 'COUNTDOWN' && (
        <div className="py-6 text-center font-display text-6xl font-extrabold text-brand-purple">{room.countdown}</div>
      )}

      {(room.status === 'RACING' || room.status === 'FINISHED') && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 font-mono text-base leading-relaxed dark:border-navy-700 dark:bg-navy-900">
            {room.text.split('').map((c, i) => (
              <span
                key={i}
                className={
                  i < typed.length
                    ? typed[i] === c
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'bg-rose-500/20 text-rose-500'
                    : 'text-slate-400'
                }
              >
                {c}
              </span>
            ))}
          </div>
          {room.status === 'RACING' && (
            <input
              autoFocus
              value={typed}
              onChange={(e) => handleTyping(e.target.value)}
              placeholder="Type the passage above as fast as you can!"
              className="tm-input font-mono text-base"
            />
          )}
          {room.status === 'FINISHED' && (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-center text-sm font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
              Race Complete! Winner: {room.players[0]?.name} ({room.players[0]?.wpm} WPM)
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Flame, Crown, Zap, Trophy } from 'lucide-react';
import { getJSON, type Profile } from '../lib/api';
import Loader from '../components/Loader';
import ErrorBox from '../components/ErrorBox';
import { useAuth } from '../contexts/AuthContext';
import Avatar from '../components/Avatar';

type LB = {
  date: string;
  todayTop: Profile[];
  allTime: Profile[];
  points: Profile[];
  stats: { members: number; snaps_today: number; longest_streak: number };
};

const BOARDS = [
  { key: 'todayTop', label: 'TOP 10 OF THE DAY', metric: (p: Profile) => `${p.streak_count}D`, note: 'MEMBERS WHO SNAPPED TODAY' },
  { key: 'allTime', label: 'ALL-TIME STREAKS', metric: (p: Profile) => `${p.best_streak}D`, note: 'LONGEST STREAK EVER RECORDED' },
  { key: 'points', label: 'SNAP POINTS', metric: (p: Profile) => `${p.snap_points}`, note: '25 PTS PER STREAK DAY' },
] as const;

export default function Leaderboard() {
  const { user } = useAuth();
  const [lb, setLb] = useState<LB | null>(null);
  const [board, setBoard] = useState<'todayTop' | 'allTime' | 'points'>('todayTop');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true); setError('');
    getJSON<LB>('/api/leaderboard')
      .then(setLb)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const active = BOARDS.find((b) => b.key === board)!;
  const rows = lb ? lb[board] : [];

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
      <p className="font-mono text-[11px] tracking-[0.4em] text-volt">{lb?.date ?? '—'}</p>
      <h1 className="mt-4 font-display text-7xl leading-[0.85] tracking-tight sm:text-9xl">
        LEADER<br /><span className="text-volt">BOARD</span>
      </h1>

      {lb && (
        <div className="mt-8 grid gap-px border-4 border-bone bg-bone/20 sm:grid-cols-3">
          {[
            ['MEMBERS', lb.stats.members], ['SNAPS TODAY', lb.stats.snaps_today], ['LONGEST STREAK', `${lb.stats.longest_streak}D`],
          ].map(([k, v]) => (
            <div key={k} className="bg-steel p-6">
              <p className="font-display text-5xl leading-none text-volt">{v}</p>
              <p className="mt-2 font-mono text-[10px] tracking-[0.3em] text-bone/40">{k}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-2">
        {BOARDS.map((b) => (
          <button key={b.key} onClick={() => setBoard(b.key)} style={{ borderWidth: 3 }}
            className={`border-bone px-5 py-2 font-mono text-[10px] tracking-[0.25em] ${board === b.key ? 'bg-volt text-ink' : 'text-bone hover:bg-bone hover:text-ink'}`}>
            {b.label}
          </button>
        ))}
      </div>
      <p className="mt-3 font-mono text-[10px] tracking-[0.3em] text-bone/40">{active.note}</p>

      {loading && <Loader label="RANKING THE FLOOR" />}
      {!loading && error && <div className="mt-8"><ErrorBox message={error} onRetry={load} /></div>}

      {!loading && !error && (
        <>
          {/* PODIUM */}
          {rows.length >= 3 && (
            <div className="mt-10 grid gap-5 sm:grid-cols-3">
              {[rows[1], rows[0], rows[2]].map((p, idx) => {
                const rank = idx === 1 ? 1 : idx === 0 ? 2 : 3;
                const tall = rank === 1;
                return (
                  <div key={p.id}
                    className={`rise flex flex-col items-center justify-end border-4 p-6 ${
                      tall ? 'border-volt bg-volt text-ink sm:-mt-6 sm:pb-12' : 'border-bone bg-steel'
                    }`} style={{ animationDelay: `${idx * 80}ms` }}>
                    {tall && <Crown className="mb-2 h-8 w-8" />}
                    <Avatar profile={p} size={96} />
                    <p className="mt-3 font-display text-4xl leading-none">#{rank}</p>
                    <p className="mt-1 text-center font-display text-2xl leading-none">{p.name}</p>
                    <p className={`mt-2 font-mono text-[10px] tracking-widest ${tall ? 'text-ink/60' : 'text-bone/40'}`}>{p.level}</p>
                    <p className={`mt-3 flex items-center gap-2 font-display text-4xl ${tall ? 'text-blaze' : 'text-volt'}`}>
                      <Flame className="h-6 w-6" />{active.metric(p)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* LIST */}
          <div className="mt-10 divide-y-4 divide-bone border-4 border-bone">
            {rows.map((p, i) => {
              const mine = user && p.user_id === user.id;
              return (
                <div key={p.id} className={`flex items-center gap-4 p-4 sm:gap-6 sm:p-5 ${mine ? 'bg-volt text-ink' : 'hover:bg-steel'}`}>
                  <span className={`w-14 font-display text-4xl leading-none sm:text-5xl ${mine ? 'text-ink' : i < 3 ? 'text-blaze' : 'text-volt'}`}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <Avatar profile={p} size={56} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-2xl leading-none sm:text-3xl">{p.name} {mine && '(YOU)'}</p>
                    <p className={`font-mono text-[10px] tracking-widest ${mine ? 'text-ink/60' : 'text-bone/40'}`}>
                      {p.level} · {p.goal} · {p.city}
                    </p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <p className={`flex items-center justify-end gap-1 font-mono text-[10px] tracking-widest ${mine ? 'text-ink/60' : 'text-bone/40'}`}>
                      <Flame className="h-3 w-3 text-blaze" />CURRENT {p.streak_count}D
                    </p>
                    <p className={`flex items-center justify-end gap-1 font-mono text-[10px] tracking-widest ${mine ? 'text-ink/60' : 'text-bone/40'}`}>
                      <Trophy className="h-3 w-3 text-volt" />LONGEST {p.best_streak}D
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`flex items-center justify-end gap-2 font-display text-3xl leading-none sm:text-4xl ${mine ? 'text-blaze' : 'text-volt'}`}>
                      {board === 'points' ? <Zap className="h-5 w-5" /> : <Flame className="h-5 w-5" />}
                      {active.metric(p)}
                    </p>
                    <p className={`font-mono text-[9px] tracking-widest ${mine ? 'text-ink/50' : 'text-bone/35'}`}>
                      {board === 'points' ? 'POINTS' : 'DAYS'}
                    </p>
                  </div>
                </div>
              );
            })}
            {rows.length === 0 && (
              <p className="p-10 text-center font-display text-3xl text-bone/40">NOBODY ON THIS BOARD YET</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

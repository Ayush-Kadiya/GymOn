import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Dumbbell, Salad, Trophy, Flame, Brain, ChevronRight, Activity } from 'lucide-react';
import { getJSON, type Profile, type Equipment, type DietPlan, type Competition, type Snap } from '../../lib/api';

type Stats = {
  members: number;
  admins: number;
  equipment: number;
  diet: number;
  competitions: number;
  live: number;
  snaps: number;
  snaps_today: number;
  total_respects: number;
  total_comments: number;
  follows: number;
  chat_questions: number;
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [top, setTop] = useState<Profile[]>([]);
  const [recent, setRecent] = useState<Snap[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getJSON<Profile[]>('/api/profiles'),
      getJSON<Equipment[]>('/api/equipment'),
      getJSON<DietPlan[]>('/api/diet-plans'),
      getJSON<Competition[]>('/api/competitions'),
      getJSON<Snap[]>('/api/snaps'),
      getJSON<{ todayTop: Profile[] }>('/api/leaderboard'),
      getJSON<{ id: number; question: string }[]>('/api/chat'),
    ]).then(async ([members, equipment, diet, comps, snaps, lb, chat]) => {
      const today = new Date().toISOString().slice(0, 10);
      const snapsToday = snaps.filter((s) => s.snap_date === today);
      const totalRespects = snaps.reduce((sum, s) => sum + (s.respect_count ?? s.fire_count ?? 0), 0);
      const totalComments = snaps.reduce((sum, s) => sum + (s.comment_count ?? s.comments?.length ?? 0), 0);
      let follows = 0;
      try {
        const f = await getJSON<{ following: unknown[]; followers: unknown[] }>(`/api/follows?user_id=${members[0]?.user_id}`);
        follows = (f.following.length + f.followers.length);
      } catch { /* noop */ }
      setStats({
        members: members.length,
        admins: members.filter((m) => m.is_admin).length,
        equipment: equipment.length,
        diet: diet.length,
        competitions: comps.length,
        live: comps.filter((c) => c.status === 'LIVE').length,
        snaps: snaps.length,
        snaps_today: snapsToday.length,
        total_respects: totalRespects,
        total_comments: totalComments,
        follows,
        chat_questions: chat.length,
      });
      setTop((lb.todayTop || []).slice(0, 5));
      setRecent(snaps.slice(0, 6));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const CARDS = stats ? [
    { label: 'MEMBERS', value: stats.members, sub: `${stats.admins} ADMIN${stats.admins === 1 ? '' : 'S'}`, icon: Users, to: '/admin/members' },
    { label: 'EQUIPMENT', value: stats.equipment, sub: 'ON FLOOR', icon: Dumbbell, to: '/admin/equipment' },
    { label: 'DIET PLANS', value: stats.diet, sub: 'WEIGHT BRACKETS', icon: Salad, to: '/admin/diet' },
    { label: 'COMPETITIONS', value: stats.competitions, sub: `${stats.live} LIVE`, icon: Trophy, to: '/admin/arena' },
    { label: 'SNAPS', value: stats.snaps, sub: `${stats.snaps_today} TODAY`, icon: Flame, to: '/admin/snaps' },
    { label: 'CHAT BRAIN', value: stats.chat_questions, sub: 'KNOWLEDGE ROWS', icon: Brain, to: '/admin/chat' },
  ] : [];

  return (
    <div className="p-5 sm:p-8">
      <div className="border-b-4 border-bone/15 pb-6">
        <p className="font-mono text-[11px] tracking-[0.4em] text-blaze">OVERVIEW</p>
        <h1 className="mt-2 font-display text-6xl leading-none text-bone">DASHBOARD</h1>
        <p className="mt-3 max-w-2xl text-bone/60">Everything running across the club. Click any card to manage.</p>
      </div>

      {loading && <p className="mt-8 font-mono text-[11px] tracking-widest text-bone/40">LOADING STATS…</p>}

      {!loading && stats && (
        <>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CARDS.map((c) => (
              <Link key={c.label} to={c.to} className="card-brutal flex items-center justify-between p-5">
                <div className="flex items-center gap-4">
                  <c.icon className="h-8 w-8 text-volt" />
                  <div>
                    <p className="font-display text-4xl leading-none text-bone">{c.value}</p>
                    <p className="mt-1 font-mono text-[10px] tracking-[0.3em] text-bone/40">{c.label}</p>
                    <p className="mt-1 font-mono text-[10px] tracking-widest text-blaze">{c.sub}</p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-bone/30" />
              </Link>
            ))}
          </div>

          <div className="mt-10 grid gap-px border-4 border-bone bg-bone/20 sm:grid-cols-4">
            {[
              ['SNAPS TODAY', stats.snaps_today], ['RESPECTS', stats.total_respects], ['COMMENTS', stats.total_comments], ['FOLLOW PAIRS', stats.follows],
            ].map(([k, v]) => (
              <div key={k} className="bg-steel p-5">
                <p className="font-display text-4xl leading-none text-volt">{v}</p>
                <p className="mt-2 font-mono text-[10px] tracking-[0.3em] text-bone/40">{k}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="border-4 border-bone bg-steel">
              <p className="border-b-4 border-bone bg-bone px-5 py-3 font-display text-2xl text-ink">TOP STREAKS RIGHT NOW</p>
              <div className="divide-y-2 divide-bone/10">
                {top.length === 0 && <p className="p-5 font-mono text-[11px] tracking-widest text-bone/40">NO LIVE SNAPS TODAY</p>}
                {top.map((p, i) => (
                  <div key={p.id} className="flex items-center gap-4 p-4">
                    <span className="font-display text-3xl leading-none text-volt w-8">{String(i + 1).padStart(2, '0')}</span>
                    <div className="flex-1">
                      <p className="font-display text-xl leading-none">{p.name}</p>
                      <p className="mt-1 font-mono text-[10px] tracking-widest text-bone/40">{p.level} · {p.city}</p>
                    </div>
                    <span className="flex items-center gap-1 font-display text-2xl text-blaze">🔥 {p.streak_count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-4 border-bone bg-steel">
              <p className="border-b-4 border-bone bg-bone px-5 py-3 font-display text-2xl text-ink">RECENT SNAPS</p>
              <div className="grid grid-cols-3 gap-1 p-2">
                {recent.map((s) => (
                  <a key={s.id} href={s.image_url} target="_blank" rel="noreferrer" className="block aspect-square overflow-hidden border-2 border-bone/20">
                    <img src={s.image_url} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </a>
                ))}
                {recent.length === 0 && <p className="col-span-3 p-5 font-mono text-[11px] tracking-widest text-bone/40">NO SNAPS YET</p>}
              </div>
            </div>
          </div>

          <p className="mt-10 flex items-center gap-2 font-mono text-[10px] tracking-[0.3em] text-bone/30">
            <Activity className="h-3 w-3" /> LIVE · ALL COUNTS UPDATE AS MEMBERS POST AND RESPECT
          </p>
        </>
      )}
    </div>
  );
}

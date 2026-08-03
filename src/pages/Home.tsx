import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Flame, Dumbbell, Trophy, Salad, Users, Quote, Sparkles } from 'lucide-react';
import { getJSON, type Profile, type Competition } from '../lib/api';
import Avatar from '../components/Avatar';

type LB = { todayTop: Profile[]; stats: { members: number; snaps_today: number; longest_streak: number } };

const FALLBACK_QUOTES = [
  "Show up tired, leave dangerous.",
  "One day you'll wish you started today.",
  "The streak doesn't care about your mood.",
  "Discipline is the bridge between goals and progress.",
  "You're one rep away from a better mood.",
];

export default function Home() {
  const [lb, setLb] = useState<LB | null>(null);
  const [comps, setComps] = useState<Competition[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getJSON<LB>('/api/leaderboard').catch(() => null),
      getJSON<Competition[]>('/api/competitions').catch(() => []),
    ]).then(([l, c]) => {
      setLb(l);
      setComps((c || []).filter((x) => x.status === 'LIVE').slice(0, 3));
      setLoading(false);
    });
  }, []);

  const stats = lb?.stats;
  const topStreak = lb?.todayTop?.[0] ?? null;
  const heroQuote = topStreak?.motivation || FALLBACK_QUOTES[0];

  return (
    <div>
      {/* HERO — split layout with TOP STREAK spotlight */}
      <section className="grain relative overflow-hidden border-b-4 border-bone">
        <img src="/seed/hero.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/30" />
        <div className="relative mx-auto grid max-w-[1400px] gap-8 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.4fr_1fr]">
          {/* LEFT — pitch */}
          <div>
            <p className="rise font-mono text-[11px] tracking-[0.5em] text-volt" style={{ animationDelay: '0ms' }}>
              GYMON ATHLETIC CLUB — EST. 2014
            </p>
            <h1
              className="rise mt-6 font-display text-[16vw] leading-[0.82] tracking-tighter text-bone sm:text-[12vw] lg:text-[10rem]"
              style={{ animationDelay: '90ms' }}
            >
              SHOW UP.<br />
              <span className="text-volt">SNAP IT.</span><br />
              <span className="text-outline">STREAK ON.</span>
            </h1>
            <p className="rise mt-8 max-w-xl text-lg leading-relaxed text-bone/75" style={{ animationDelay: '180ms' }}>
              One club. Every machine mapped, every member visible, diet built around your exact bodyweight,
              live competitions with real prizes — and a daily gym-selfie streak that the whole floor can see.
            </p>
            <div className="rise mt-10 flex flex-wrap gap-4" style={{ animationDelay: '260ms' }}>
              <Link to="/snaps" className="btn-volt text-sm">
                <Flame className="h-4 w-4" /> START MY STREAK
              </Link>
              <Link to="/equipment" className="btn-outline text-sm">
                SEE THE FLOOR <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* RIGHT — top streak spotlight card */}
          <aside className="rise relative" style={{ animationDelay: '360ms' }}>
            <div className="absolute -inset-1 bg-volt" aria-hidden />
            <div className="relative border-4 border-ink bg-ink p-1">
              <div className="border-4 border-volt bg-steel p-6 sm:p-7">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-volt" />
                  <p className="font-mono text-[10px] tracking-[0.4em] text-volt">TOP STREAK OF THE DAY</p>
                </div>

                {loading && (
                  <p className="mt-10 font-mono text-[11px] tracking-widest text-bone/50">SCANNING THE FLOOR…</p>
                )}

                {!loading && !topStreak && (
                  <div className="mt-8 space-y-3">
                    <p className="font-display text-5xl leading-none">NO KING YET</p>
                    <p className="text-sm leading-relaxed text-bone/60">
                      Nobody has posted a snap today. Be the first name on today's board.
                    </p>
                    <Link to="/snaps" className="btn-volt mt-4 text-xs">
                      <Flame className="h-4 w-4" /> CLAIM THE SPOT
                    </Link>
                  </div>
                )}

                {!loading && topStreak && (
                  <div className="mt-5">
                    <div className="flex items-center gap-5">
                      <Avatar profile={topStreak} size={104} showBadge />
                      <div className="min-w-0">
                        <p className="font-display text-3xl leading-none text-bone sm:text-4xl">{topStreak.name}</p>
                        <p className="mt-2 font-mono text-[10px] tracking-[0.3em] text-bone/50">
                          {topStreak.level} · {topStreak.goal} · {topStreak.city}
                        </p>
                        <div className="mt-3 inline-flex items-center gap-2 bg-blaze px-3 py-1.5">
                          <Flame className="h-4 w-4 text-bone" />
                          <span className="font-display text-2xl leading-none text-bone">{topStreak.streak_count} DAY STREAK</span>
                        </div>
                      </div>
                    </div>

                    <blockquote className="relative mt-6 border-l-4 border-volt bg-ink/60 p-5">
                      <Quote className="absolute -left-3 -top-3 grid h-6 w-6 place-items-center bg-volt text-ink" />
                      <p className="font-display text-2xl leading-tight text-bone sm:text-3xl">
                        "{heroQuote}"
                      </p>
                      <p className="mt-3 font-mono text-[10px] tracking-[0.3em] text-volt">— {topStreak.name}</p>
                    </blockquote>

                    <div className="mt-5 flex flex-wrap gap-2">
                      <Link to="/leaderboard" className="btn-volt text-xs">SEE FULL BOARD</Link>
                      <Link to="/members" className="btn-outline text-xs">ALL MEMBERS</Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* TICKER STATS */}
      <section className="grid border-b-4 border-bone sm:grid-cols-3">
        {[
          { k: 'ACTIVE MEMBERS', v: loading ? '—' : String(stats?.members ?? 0) },
          { k: 'SNAPS TODAY', v: loading ? '—' : String(stats?.snaps_today ?? 0) },
          { k: 'LONGEST STREAK', v: loading ? '—' : `${stats?.longest_streak ?? 0}D` },
        ].map((s, i) => (
          <div key={s.k} className={`px-6 py-8 ${i < 2 ? 'border-b-4 border-bone sm:border-b-0 sm:border-r-4' : ''}`}>
            <p className="font-display text-6xl leading-none text-volt sm:text-7xl">{s.v}</p>
            <p className="mt-2 font-mono text-[10px] tracking-[0.3em] text-bone/50">{s.k}</p>
          </div>
        ))}
      </section>

      {/* FEATURE GRID */}
      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
        <h2 className="font-display text-6xl leading-none tracking-tight sm:text-8xl">
          EVERYTHING<br /><span className="text-blaze">ON ONE FLOOR</span>
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[
            { to: '/equipment', icon: Dumbbell, title: 'EQUIPMENT VAULT', body: 'Every machine, rack and rig — muscle group, difficulty, burn rate and live availability.' },
            { to: '/members', icon: Users, title: 'MEMBER DIRECTORY', body: 'See who trains here. Real photos, stats, goals, levels and streaks of every single member.' },
            { to: '/diet', icon: Salad, title: 'DIET BY BODYWEIGHT', body: 'Weight-gain and weight-loss plans mapped to exact kg brackets with full macro splits.' },
            { to: '/arena', icon: Trophy, title: 'THE ARENA', body: 'Live competitions. Join in one tap. Winners walk away with real gifts.' },
            { to: '/snaps', icon: Flame, title: 'SNAP STREAK', body: 'Post a gym selfie stamped with the GymOn logo. Miss a day, lose the streak.' },
            { to: '/leaderboard', icon: Trophy, title: 'TOP 10 OF THE DAY', body: 'The daily streak board. Ten names. Everyone sees them.' },
          ].map((f, i) => (
            <Link
              key={f.to + f.title}
              to={f.to}
              className="card-brutal rise group flex flex-col gap-4 p-7"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <f.icon className="h-9 w-9 text-volt" />
              <p className="font-display text-4xl leading-none">{f.title}</p>
              <p className="text-sm leading-relaxed text-bone/60">{f.body}</p>
              <span className="mt-auto font-mono text-[10px] tracking-[0.3em] text-volt">OPEN →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* LIVE COMPETITIONS */}
      <section className="border-y-4 border-bone bg-bone text-ink">
        <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-6xl leading-none sm:text-7xl">LIVE IN THE ARENA</h2>
            <Link to="/arena" className="font-mono text-xs tracking-[0.25em] underline decoration-4 underline-offset-4">
              ALL COMPETITIONS →
            </Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {loading && <p className="font-mono text-xs tracking-widest">LOADING COMPETITIONS…</p>}
            {!loading && comps.length === 0 && <p className="font-mono text-xs tracking-widest">NO LIVE EVENTS RIGHT NOW.</p>}
            {comps.map((c) => (
              <Link key={c.id} to="/arena" className="border-4 border-ink bg-bone p-6 transition-transform hover:-translate-y-1 hover:shadow-[8px_8px_0_#FF3B14]">
                <p className="font-mono text-[10px] tracking-[0.3em] text-blaze">{c.category}</p>
                <p className="mt-2 font-display text-4xl leading-none">{c.title}</p>
                <p className="mt-3 text-sm text-ink/70">{c.description}</p>
                <p className="mt-4 inline-block bg-ink px-3 py-1 font-mono text-[11px] tracking-widest text-volt">
                  🎁 {c.prize}
                </p>
                <p className="mt-3 font-mono text-[11px] text-ink/60">{c.participants} MEMBERS IN</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* TOP STREAKS PREVIEW — with avatars */}
      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-6xl leading-none sm:text-8xl">
            TODAY'S <span className="text-volt">TOP STREAKS</span>
          </h2>
          <Link to="/leaderboard" className="btn-outline text-xs">FULL BOARD</Link>
        </div>
        <div className="mt-10 divide-y-4 divide-bone border-4 border-bone">
          {loading && <p className="p-6 font-mono text-xs tracking-widest text-bone/50">LOADING BOARD…</p>}
          {!loading && (lb?.todayTop.length ?? 0) === 0 && (
            <p className="p-6 font-mono text-xs tracking-widest text-bone/50">NOBODY HAS SNAPPED TODAY. BE THE FIRST.</p>
          )}
          {(lb?.todayTop ?? []).slice(0, 5).map((p, i) => (
            <div key={p.id} className="flex items-center gap-5 p-5 hover:bg-steel">
              <span className="font-display text-5xl leading-none text-volt">{String(i + 1).padStart(2, '0')}</span>
              <Avatar profile={p} size={64} showBadge />
              <div className="flex-1 min-w-0">
                <p className="font-display text-3xl leading-none">{p.name}</p>
                <p className="mt-1 font-mono text-[10px] tracking-widest text-bone/50">{p.level} · {p.goal} · {p.city}</p>
              </div>
              <span className="flex items-center gap-2 font-display text-4xl text-blaze">
                <Flame className="h-6 w-6" />{p.streak_count}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

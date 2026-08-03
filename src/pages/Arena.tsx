import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Gift, Users, Calendar, Check } from 'lucide-react';
import { getJSON, sendJSON, type Competition } from '../lib/api';
import Loader from '../components/Loader';
import ErrorBox from '../components/ErrorBox';
import { useAuth } from '../contexts/AuthContext';

const TABS = ['LIVE', 'UPCOMING', 'FINISHED'];

export default function Arena() {
  const { user, profile } = useAuth();
  const [comps, setComps] = useState<Competition[]>([]);
  const [tab, setTab] = useState('LIVE');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState('');

  const load = useCallback(() => {
    setLoading(true); setError('');
    getJSON<Competition[]>('/api/competitions')
      .then(setComps)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const joined = (c: Competition) => !!user && c.entries.some((e) => e.user_id === user.id);

  const toggle = async (c: Competition) => {
    if (!user) return;
    setBusyId(c.id);
    try {
      if (joined(c)) {
        await sendJSON('/api/competitions', 'DELETE', { competition_id: c.id, user_id: user.id });
        setToast(`YOU LEFT ${c.title}`);
      } else {
        await sendJSON('/api/competitions', 'POST', {
          competition_id: c.id, user_id: user.id, member_name: profile?.name || 'MEMBER',
        });
        setToast(`YOU'RE IN — ${c.title}`);
      }
      load();
      setTimeout(() => setToast(''), 3000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const list = comps.filter((c) => c.status === tab);

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
      <div className="grain relative overflow-hidden border-4 border-bone">
        <img src="/seed/comp.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-transparent" />
        <div className="relative p-8 sm:p-12">
          <p className="font-mono text-[11px] tracking-[0.4em] text-volt">COMPETE · WIN · REPEAT</p>
          <h1 className="mt-4 font-display text-7xl leading-[0.85] tracking-tight sm:text-9xl">
            THE<br /><span className="text-blaze">ARENA</span>
          </h1>
          <p className="mt-5 max-w-xl text-bone/70">
            Club competitions open to every member. One tap to enter. Winners walk out with real gifts —
            supplement stacks, gear, free months and the belt.
          </p>
        </div>
      </div>

      {toast && (
        <p className="mt-6 border-4 border-volt bg-volt p-4 font-display text-2xl text-ink">{toast}</p>
      )}

      <div className="mt-8 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} style={{ borderWidth: 3 }}
            className={`border-bone px-5 py-2 font-mono text-[10px] tracking-[0.25em] ${tab === t ? 'bg-blaze text-bone' : 'text-bone hover:bg-bone hover:text-ink'}`}>
            {t} ({comps.filter((c) => c.status === t).length})
          </button>
        ))}
      </div>

      {!user && (
        <p className="mt-6 border-4 border-volt/50 bg-volt/10 p-4 font-mono text-[11px] tracking-widest text-volt">
          <Link to="/login" className="underline decoration-2 underline-offset-4">SIGN IN</Link> TO ENTER A COMPETITION.
        </p>
      )}

      {loading && <Loader label="LOADING THE BRACKET" />}
      {!loading && error && <div className="mt-10"><ErrorBox message={error} onRetry={load} /></div>}

      {!loading && !error && (
        <div className="mt-10 grid gap-7 lg:grid-cols-2">
          {list.map((c, i) => (
            <article key={c.id} className="rise flex flex-col border-4 border-bone bg-steel" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="relative h-44 overflow-hidden border-b-4 border-bone">
                <img src={c.banner_url} alt={c.title} className="h-full w-full object-cover opacity-70" loading="lazy" />
                <span className={`absolute left-0 top-0 px-3 py-1 font-mono text-[10px] tracking-widest ${
                  c.status === 'LIVE' ? 'bg-blaze text-bone' : c.status === 'UPCOMING' ? 'bg-volt text-ink' : 'bg-bone text-ink'
                }`}>{c.status}</span>
              </div>

              <div className="flex-1 p-6">
                <p className="font-mono text-[10px] tracking-[0.3em] text-volt">{c.category}</p>
                <h2 className="mt-2 font-display text-5xl leading-none">{c.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-bone/65">{c.description}</p>

                <div className="mt-5 border-4 border-volt bg-volt/10 p-4">
                  <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.3em] text-volt"><Gift className="h-4 w-4" /> WINNER GETS</p>
                  <p className="mt-2 font-display text-3xl leading-none">{c.prize}</p>
                  <p className="mt-1 font-mono text-[11px] text-bone/50">VALUE {c.prize_value}</p>
                </div>

                <div className="mt-5 grid gap-2 font-mono text-[11px] tracking-widest text-bone/50">
                  <p className="flex items-center gap-2"><Calendar className="h-3 w-3 text-volt" /> {c.starts_on} → {c.ends_on}</p>
                  <p className="flex items-center gap-2"><Users className="h-3 w-3 text-volt" /> {c.participants} MEMBERS ENTERED</p>
                  <p className="leading-relaxed text-bone/40">RULES: {c.rules}</p>
                </div>

                {c.entries.length > 0 && (
                  <div className="mt-5 border-t-2 border-bone/20 pt-4">
                    <p className="font-mono text-[10px] tracking-[0.3em] text-bone/40">ON THE BOARD</p>
                    <div className="mt-3 space-y-2">
                      {c.entries.slice(0, 5).map((e, idx) => (
                        <div key={e.id} className="flex items-center gap-3 font-mono text-[11px]">
                          <span className="w-6 font-display text-xl text-volt">{idx + 1}</span>
                          <span className="flex-1 tracking-widest text-bone/80">{e.member_name}</span>
                          <span className="text-blaze">{e.score} PTS</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {c.winner_name && (
                  <div className="mt-5 flex items-center gap-3 border-4 border-bone bg-bone p-4 text-ink">
                    <Trophy className="h-7 w-7 text-blaze" />
                    <div>
                      <p className="font-display text-2xl leading-none">WINNER: {c.winner_name}</p>
                      <p className="font-mono text-[10px] tracking-widest text-ink/60">{c.winner_note}</p>
                    </div>
                  </div>
                )}
              </div>

              {c.status !== 'FINISHED' && (
                <div className="border-t-4 border-bone p-5">
                  {user ? (
                    <button onClick={() => toggle(c)} disabled={busyId === c.id}
                      className={joined(c) ? 'btn-outline w-full justify-center text-sm' : 'btn-volt w-full justify-center text-sm'}>
                      {busyId === c.id ? 'WORKING…' : joined(c) ? <><Check className="h-4 w-4" /> YOU'RE ENTERED — LEAVE</> : 'JOIN THIS COMPETITION'}
                    </button>
                  ) : (
                    <Link to="/login" className="btn-volt w-full justify-center text-sm">SIGN IN TO JOIN</Link>
                  )}
                </div>
              )}
            </article>
          ))}
          {list.length === 0 && (
            <p className="col-span-full border-4 border-bone p-10 text-center font-display text-3xl text-bone/40">
              NOTHING {tab} RIGHT NOW
            </p>
          )}
        </div>
      )}
    </div>
  );
}

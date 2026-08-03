import { useEffect, useMemo, useState } from 'react';
import { Search, Flame } from 'lucide-react';
import { getJSON, type Equipment as Eq } from '../lib/api';
import Loader from '../components/Loader';
import ErrorBox from '../components/ErrorBox';

const CATS = ['ALL', 'CARDIO', 'FREE WEIGHTS', 'MACHINES', 'FUNCTIONAL', 'RECOVERY'];

export default function Equipment() {
  const [items, setItems] = useState<Eq[]>([]);
  const [cat, setCat] = useState('ALL');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true); setError('');
    getJSON<Eq[]>('/api/equipment')
      .then(setItems)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const filtered = useMemo(
    () => items.filter((i) =>
      (cat === 'ALL' || i.category === cat) &&
      (i.name.toLowerCase().includes(q.toLowerCase()) || i.muscle_group.toLowerCase().includes(q.toLowerCase()))
    ),
    [items, cat, q]
  );

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
      <p className="font-mono text-[11px] tracking-[0.4em] text-volt">THE FLOOR</p>
      <h1 className="mt-4 font-display text-7xl leading-[0.85] tracking-tight sm:text-9xl">
        EQUIPMENT<br /><span className="text-outline">VAULT</span>
      </h1>
      <p className="mt-5 max-w-2xl text-bone/60">
        Every rig on the floor with muscle group, difficulty, burn rate and live availability.
      </p>

      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3 border-4 border-bone px-4 py-2 lg:w-80">
          <Search className="h-4 w-4 text-volt" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="SEARCH MACHINE OR MUSCLE"
            className="w-full bg-transparent font-mono text-[11px] tracking-widest text-bone outline-none placeholder:text-bone/30" />
        </div>
        <div className="flex flex-wrap gap-2">
          {CATS.map((c) => (
            <button key={c} onClick={() => setCat(c)}
              className={`border-3 border-bone px-4 py-2 font-mono text-[10px] tracking-[0.2em] transition-colors ${
                cat === c ? 'bg-volt text-ink' : 'text-bone hover:bg-bone hover:text-ink'
              }`} style={{ borderWidth: 3 }}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading && <Loader label="RACKING EQUIPMENT" />}
      {!loading && error && <div className="mt-10"><ErrorBox message={error} onRetry={load} /></div>}

      {!loading && !error && (
        <>
          <p className="mt-8 font-mono text-[11px] tracking-[0.3em] text-bone/40">{filtered.length} ITEMS ON FLOOR</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((e, i) => (
              <article key={e.id} className="card-brutal rise overflow-hidden" style={{ animationDelay: `${i * 45}ms` }}>
                <div className="relative h-48 overflow-hidden border-b-4 border-bone">
                  <img src={e.image_url} alt={e.name} className="h-full w-full object-cover" loading="lazy" />
                  <span className={`absolute right-0 top-0 px-3 py-1 font-mono text-[10px] tracking-widest ${
                    e.status === 'AVAILABLE' ? 'bg-volt text-ink' : e.status === 'IN USE' ? 'bg-bone text-ink' : 'bg-blaze text-bone'
                  }`}>{e.status}</span>
                </div>
                <div className="p-5">
                  <p className="font-mono text-[10px] tracking-[0.3em] text-volt">{e.category}</p>
                  <h3 className="mt-1 font-display text-3xl leading-none">{e.name}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-bone/60">{e.description}</p>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t-2 border-bone/20 pt-4 font-mono text-[10px] tracking-widest text-bone/50">
                    <div><p className="text-bone">{e.muscle_group}</p><p>TARGET</p></div>
                    <div><p className="text-bone">{e.difficulty}</p><p>LEVEL</p></div>
                    <div><p className="flex items-center gap-1 text-blaze"><Flame className="h-3 w-3" />{e.calories_per_hour}</p><p>KCAL/HR</p></div>
                  </div>
                  <p className="mt-3 font-mono text-[10px] tracking-widest text-bone/40">UNITS ON FLOOR: {e.quantity}</p>
                </div>
              </article>
            ))}
          </div>
          {filtered.length === 0 && (
            <p className="mt-10 border-4 border-bone p-8 text-center font-display text-3xl text-bone/40">NOTHING MATCHES THAT SEARCH</p>
          )}
        </>
      )}
    </div>
  );
}

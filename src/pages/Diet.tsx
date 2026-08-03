import { useEffect, useMemo, useState } from 'react';
import { Salad, TrendingUp, TrendingDown } from 'lucide-react';
import { getJSON, type DietPlan } from '../lib/api';
import Loader from '../components/Loader';
import ErrorBox from '../components/ErrorBox';
import { useAuth } from '../contexts/AuthContext';

const GOALS = [
  { key: 'ALL', label: 'ALL PLANS' },
  { key: 'WEIGHT GAIN', label: 'WEIGHT GAIN' },
  { key: 'WEIGHT LOSS', label: 'WEIGHT LOSS' },
  { key: 'MAINTAIN', label: 'MAINTAIN' },
];

export default function Diet() {
  const { profile } = useAuth();
  const [plans, setPlans] = useState<DietPlan[]>([]);
  const [goal, setGoal] = useState('ALL');
  const [weight, setWeight] = useState<number>(70);
  const [useWeight, setUseWeight] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { if (profile?.weight_kg) setWeight(profile.weight_kg); }, [profile]);

  const load = () => {
    setLoading(true); setError('');
    getJSON<DietPlan[]>('/api/diet-plans')
      .then(setPlans)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const filtered = useMemo(
    () => plans.filter((p) =>
      (goal === 'ALL' || p.goal === goal) &&
      (!useWeight || (weight >= p.min_weight && weight <= p.max_weight))
    ),
    [plans, goal, useWeight, weight]
  );

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
      <p className="font-mono text-[11px] tracking-[0.4em] text-volt">FUEL</p>
      <h1 className="mt-4 font-display text-7xl leading-[0.85] tracking-tight sm:text-9xl">
        DIET BY<br /><span className="text-volt">BODYWEIGHT</span>
      </h1>
      <p className="mt-5 max-w-2xl text-bone/60">
        Plans banded by kilogram range. Pick gain or loss, drop your weight in, and the exact plan for your
        bracket comes back with full macros and a meal-by-meal breakdown.
      </p>

      <div className="mt-10 border-4 border-bone bg-steel p-6">
        <div className="flex flex-wrap gap-2">
          {GOALS.map((g) => (
            <button key={g.key} onClick={() => setGoal(g.key)} style={{ borderWidth: 3 }}
              className={`border-bone px-4 py-2 font-mono text-[10px] tracking-[0.2em] ${goal === g.key ? 'bg-volt text-ink' : 'text-bone hover:bg-bone hover:text-ink'}`}>
              {g.label}
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
          <label className="flex items-center gap-3 font-mono text-[11px] tracking-[0.2em]">
            <input type="checkbox" checked={useWeight} onChange={(e) => setUseWeight(e.target.checked)}
              className="h-5 w-5 accent-[#D8FF36]" />
            MATCH MY WEIGHT
          </label>
          <div className="flex-1">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-6xl leading-none text-volt">{weight}</span>
              <span className="font-mono text-xs tracking-[0.3em] text-bone/50">KG</span>
            </div>
            <input type="range" min={40} max={140} value={weight} disabled={!useWeight}
              onChange={(e) => setWeight(Number(e.target.value))}
              className="mt-3 w-full accent-[#D8FF36] disabled:opacity-30" />
          </div>
        </div>
      </div>

      {loading && <Loader label="COOKING PLANS" />}
      {!loading && error && <div className="mt-10"><ErrorBox message={error} onRetry={load} /></div>}

      {!loading && !error && (
        <div className="mt-10 grid gap-7 lg:grid-cols-2">
          {filtered.map((p, i) => {
            const gain = p.goal === 'WEIGHT GAIN';
            return (
              <article key={p.id} className="rise border-4 border-bone bg-steel" style={{ animationDelay: `${i * 60}ms` }}>
                <div className={`flex items-start justify-between gap-4 border-b-4 border-bone p-6 ${gain ? 'bg-volt text-ink' : p.goal === 'WEIGHT LOSS' ? 'bg-blaze text-bone' : 'bg-bone text-ink'}`}>
                  <div>
                    <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.3em]">
                      {gain ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />} {p.goal}
                    </p>
                    <p className="mt-2 font-display text-4xl leading-none">{p.title}</p>
                  </div>
                  <span className="whitespace-nowrap border-2 border-current px-3 py-1 font-mono text-[10px] tracking-widest">
                    {p.min_weight}–{p.max_weight} KG
                  </span>
                </div>

                <div className="grid grid-cols-4 divide-x-2 divide-bone/20 border-b-4 border-bone">
                  {[['KCAL', p.calories], ['PROTEIN', `${p.protein_g}G`], ['CARBS', `${p.carbs_g}G`], ['FATS', `${p.fats_g}G`]].map(([k, v]) => (
                    <div key={k} className="p-4">
                      <p className="font-display text-2xl leading-none text-volt sm:text-3xl">{v}</p>
                      <p className="mt-1 font-mono text-[9px] tracking-[0.2em] text-bone/40">{k}</p>
                    </div>
                  ))}
                </div>

                <div className="divide-y-2 divide-bone/15">
                  {p.meals.map((m) => (
                    <div key={m.time + m.name} className="flex gap-4 p-4">
                      <span className="w-16 shrink-0 font-mono text-[11px] tracking-widest text-volt">{m.time}</span>
                      <div className="flex-1">
                        <p className="font-display text-2xl leading-none">{m.name}</p>
                        <p className="mt-1 text-sm text-bone/60">{m.items}</p>
                      </div>
                      <span className="font-mono text-[11px] text-bone/40">{m.kcal}kcal</span>
                    </div>
                  ))}
                </div>

                <div className="border-t-4 border-bone bg-ink p-5">
                  <p className="flex items-start gap-2 text-sm text-bone/70">
                    <Salad className="mt-0.5 h-4 w-4 shrink-0 text-volt" /> {p.tips}
                  </p>
                  <p className="mt-3 font-mono text-[10px] tracking-[0.3em] text-bone/40">RUN FOR {p.duration_weeks} WEEKS, THEN REASSESS</p>
                </div>
              </article>
            );
          })}
          {filtered.length === 0 && (
            <p className="col-span-full border-4 border-bone p-10 text-center font-display text-3xl text-bone/40">
              NO PLAN IN THAT BRACKET — WIDEN THE FILTER
            </p>
          )}
        </div>
      )}
    </div>
  );
}

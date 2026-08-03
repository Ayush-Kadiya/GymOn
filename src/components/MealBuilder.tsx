import { Plus, Trash2, Utensils } from 'lucide-react';

export type MealRow = { time: string; name: string; items: string; kcal: number };

type Props = {
  value: MealRow[];
  onChange: (rows: MealRow[]) => void;
};

const blank = (): MealRow => ({ time: '08:00', name: '', items: '', kcal: 0 });

const PRESETS = [
  { time: '07:30', name: 'BREAKFAST' },
  { time: '11:00', name: 'SNACK' },
  { time: '14:00', name: 'LUNCH' },
  { time: '17:30', name: 'PRE-LIFT' },
  { time: '21:00', name: 'DINNER' },
];

export default function MealBuilder({ value, onChange }: Props) {
  const rows = value.length ? value : [blank()];

  const update = (i: number, patch: Partial<MealRow>) => {
    const next = rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r));
    onChange(next);
  };
  const add = () => onChange([...rows, blank()]);
  const remove = (i: number) => onChange(rows.filter((_, idx) => idx !== i));
  const preset = (i: number) => {
    const p = PRESETS[i % PRESETS.length];
    update(i, { time: p.time, name: p.name });
  };

  const totalKcal = rows.reduce((sum, r) => sum + (Number(r.kcal) || 0), 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="font-mono text-[10px] tracking-[0.3em] text-bone/50">
          <Utensils className="mr-1 inline h-3 w-3 text-volt" /> MEALS
        </label>
        <p className="font-mono text-[10px] tracking-widest text-bone/40">
          {rows.length} MEAL{rows.length === 1 ? '' : 'S'} · {totalKcal} KCAL TOTAL
        </p>
      </div>

      <div className="space-y-3">
        {rows.map((r, i) => (
          <div key={i} className="border-2 border-bone/20 bg-ink/40 p-3">
            <div className="flex items-center justify-between gap-2 pb-3">
              <span className="font-mono text-[10px] tracking-widest text-bone/40">MEAL {i + 1}</span>
              <div className="flex flex-wrap items-center gap-1">
                {PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => preset(i)}
                    className="border border-bone/20 px-2 py-0.5 font-mono text-[9px] tracking-widest text-bone/50 hover:border-volt hover:text-volt"
                  >
                    {p.name}
                  </button>
                ))}
                {rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    title="Remove meal"
                    className="grid h-7 w-7 place-items-center border border-blaze/60 text-blaze hover:bg-blaze hover:text-bone"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-[110px_1fr_90px]">
              <div>
                <label className="mb-1 block font-mono text-[9px] tracking-[0.25em] text-bone/40">TIME</label>
                <input
                  type="time"
                  value={r.time}
                  onChange={(e) => update(i, { time: e.target.value })}
                  className="field font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[9px] tracking-[0.25em] text-bone/40">NAME</label>
                <input
                  type="text"
                  value={r.name}
                  onChange={(e) => update(i, { name: e.target.value })}
                  placeholder="LUNCH"
                  className="field"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[9px] tracking-[0.25em] text-bone/40">KCAL</label>
                <input
                  type="number"
                  value={r.kcal}
                  onChange={(e) => update(i, { kcal: Number(e.target.value) })}
                  min={0}
                  className="field font-mono text-xs"
                />
              </div>
            </div>

            <div className="mt-2">
              <label className="mb-1 block font-mono text-[9px] tracking-[0.25em] text-bone/40">ITEMS</label>
              <textarea
                value={r.items}
                onChange={(e) => update(i, { items: e.target.value })}
                placeholder="200g chicken, 1.5 cup rice, veg, olive oil"
                rows={2}
                className="field resize-none"
              />
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={add}
        className="flex w-full items-center justify-center gap-2 border-2 border-dashed border-bone/30 py-2 font-mono text-[10px] tracking-widest text-bone/60 hover:border-volt hover:text-volt"
      >
        <Plus className="h-3 w-3" /> ADD MEAL
      </button>
    </div>
  );
}

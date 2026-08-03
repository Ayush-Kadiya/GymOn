import { useState } from 'react';
import { type DietPlan } from '../../lib/api';
import { useCrud } from '../../lib/useCrud';
import AdminTable, { type AdminColumn } from '../../components/AdminTable';
import AdminModal, { Field } from '../../components/AdminModal';
import MealBuilder, { type MealRow } from '../../components/MealBuilder';
import ImageUpload from '../../components/ImageUpload';

const GOALS = [
  { value: 'WEIGHT GAIN', label: 'WEIGHT GAIN' },
  { value: 'WEIGHT LOSS', label: 'WEIGHT LOSS' },
  { value: 'MAINTAIN', label: 'MAINTAIN' },
];

const COLS: AdminColumn<DietPlan>[] = [
  { key: 'title', label: 'PLAN', render: (p) => <p className="font-display text-lg leading-none">{p.title}</p> },
  { key: 'goal', label: 'GOAL', render: (p) => <span className="bg-bone px-2 py-1 font-mono text-[10px] tracking-widest text-ink">{p.goal}</span> },
  { key: 'weight', label: 'RANGE', render: (p) => `${p.min_weight}–${p.max_weight}KG` },
  { key: 'calories', label: 'KCAL' },
  { key: 'protein_g', label: 'PROT' },
  { key: 'carbs_g', label: 'CARBS' },
  { key: 'fats_g', label: 'FATS' },
  { key: 'duration_weeks', label: 'WEEKS' },
];

const blankMeals = (): MealRow[] => [
  { time: '08:00', name: 'BREAKFAST', items: '', kcal: 0 },
  { time: '14:00', name: 'LUNCH', items: '', kcal: 0 },
  { time: '21:00', name: 'DINNER', items: '', kcal: 0 },
];

export default function AdminDiet() {
  const { rows, loading, error, reload, create, update, remove } = useCrud<DietPlan>({
    listPath: '/api/diet-plans',
    createPath: '/api/diet-plans',
    updatePath: '/api/diet-plans',
    deletePath: '/api/diet-plans',
  });
  const [editing, setEditing] = useState<DietPlan | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [meals, setMeals] = useState<MealRow[]>(blankMeals());

  const submit = async (data: Record<string, unknown>) => {
    setBusy(true); setFormErr('');
    try {
      const cleaned = meals
        .map((m) => ({ time: m.time, name: String(m.name || '').toUpperCase().trim(), items: String(m.items || '').trim(), kcal: Number(m.kcal) || 0 }))
        .filter((m) => m.name);
      if (!cleaned.length) { setFormErr('Add at least one meal with a name.'); setBusy(false); return; }
      const payload = {
        title: String(data.title || '').trim(),
        goal: data.goal,
        min_weight: Number(data.min_weight),
        max_weight: Number(data.max_weight),
        calories: Number(data.calories),
        protein_g: Number(data.protein_g),
        carbs_g: Number(data.carbs_g),
        fats_g: Number(data.fats_g),
        duration_weeks: Number(data.duration_weeks),
        tips: data.tips,
        meals: cleaned,
      };
      if (editing) await update(editing.id, payload);
      else await create(payload);
      setEditing(null); setAdding(false);
      reload();
    } catch (e) { setFormErr((e as Error).message); }
    finally { setBusy(false); }
  };

  const openEdit = (p: DietPlan) => {
    setEditing(p);
    setMeals(p.meals?.length ? (p.meals as MealRow[]) : blankMeals());
  };
  const openAdd = () => { setAdding(true); setMeals(blankMeals()); };

  return (
    <>
      <AdminTable
        title="DIET PLANS"
        columns={COLS}
        rows={rows}
        loading={loading}
        error={error}
        onAdd={openAdd}
        addLabel="NEW PLAN"
        onEdit={openEdit}
        onDelete={async (p) => {
          if (!confirm(`Delete plan "${p.title}"?`)) return;
          await remove(p.id);
          reload();
        }}
        emptyText="NO DIET PLANS"
      />

      {(editing || adding) && (
        <AdminModal
          open
          onClose={() => { setEditing(null); setAdding(false); setFormErr(''); }}
          title={editing ? 'EDIT DIET PLAN' : 'NEW DIET PLAN'}
          initial={editing as unknown as Record<string, unknown> || { goal: 'MAINTAIN', duration_weeks: 8, min_weight: 60, max_weight: 74, calories: 2000, protein_g: 140, carbs_g: 200, fats_g: 60 }}
          busy={busy}
          onSubmit={submit}
        >
          {({ values, set }) => (
            <>
              {formErr && <p className="border-2 border-blaze bg-blaze/10 p-3 font-mono text-[11px] text-blaze">{formErr}</p>}

              <ImageUpload
                kind="diet"
                folder="diet"
                value={String(values.image_url || '')}
                onChange={(url) => set('image_url', url)}
                aspect="banner"
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="TITLE" name="title" required value={String(values.title || '')} onChange={(v) => set('title', v)} />
                <Field label="GOAL" name="goal" options={GOALS} value={String(values.goal || 'MAINTAIN')} onChange={(v) => set('goal', v)} />
                <Field label="MIN WEIGHT (KG)" name="min_weight" type="number" required value={String(values.min_weight ?? 60)} onChange={(v) => set('min_weight', v)} />
                <Field label="MAX WEIGHT (KG)" name="max_weight" type="number" required value={String(values.max_weight ?? 74)} onChange={(v) => set('max_weight', v)} />
                <Field label="CALORIES" name="calories" type="number" required value={String(values.calories ?? 2000)} onChange={(v) => set('calories', v)} />
                <Field label="PROTEIN (G)" name="protein_g" type="number" required value={String(values.protein_g ?? 140)} onChange={(v) => set('protein_g', v)} />
                <Field label="CARBS (G)" name="carbs_g" type="number" required value={String(values.carbs_g ?? 200)} onChange={(v) => set('carbs_g', v)} />
                <Field label="FATS (G)" name="fats_g" type="number" required value={String(values.fats_g ?? 60)} onChange={(v) => set('fats_g', v)} />
                <Field label="DURATION (WEEKS)" name="duration_weeks" type="number" required value={String(values.duration_weeks ?? 8)} onChange={(v) => set('duration_weeks', v)} />
              </div>

              <Field label="TIPS" name="tips" type="textarea" rows={2} maxLength={400} value={String(values.tips || '')} onChange={(v) => set('tips', v)} />

              <div className="border-t-4 border-bone/15 pt-4">
                <MealBuilder value={meals} onChange={setMeals} />
              </div>
            </>
          )}
        </AdminModal>
      )}
    </>
  );
}

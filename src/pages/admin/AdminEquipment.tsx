import { useState } from 'react';
import { type Equipment } from '../../lib/api';
import { useCrud } from '../../lib/useCrud';
import AdminTable, { type AdminColumn } from '../../components/AdminTable';
import AdminModal, { Field } from '../../components/AdminModal';
import ImageUpload from '../../components/ImageUpload';

const CATS = ['CARDIO', 'FREE WEIGHTS', 'MACHINES', 'FUNCTIONAL', 'RECOVERY'];
const STATUS = ['AVAILABLE', 'IN USE', 'MAINTENANCE'];
const DIFF = ['EASY', 'MEDIUM', 'HARD'];

const COLS: AdminColumn<Equipment>[] = [
  { key: 'name', label: 'EQUIPMENT', render: (e) => (
    <div className="flex items-center gap-3">
      <img src={e.image_url} alt="" className="h-12 w-12 border-2 border-bone object-cover" loading="lazy" />
      <div>
        <p className="font-display text-lg leading-none">{e.name}</p>
        <p className="mt-1 font-mono text-[9px] tracking-widest text-bone/40">{e.muscle_group}</p>
      </div>
    </div>
  ) },
  { key: 'category', label: 'CATEGORY' },
  { key: 'status', label: 'STATUS', render: (e) => <span className={`px-2 py-1 font-mono text-[10px] tracking-widest ${e.status === 'AVAILABLE' ? 'bg-volt text-ink' : e.status === 'IN USE' ? 'bg-bone text-ink' : 'bg-blaze text-bone'}`}>{e.status}</span> },
  { key: 'quantity', label: 'UNITS' },
  { key: 'difficulty', label: 'DIFFICULTY' },
  { key: 'calories_per_hour', label: 'KCAL/HR' },
];

export default function AdminEquipment() {
  const { rows, loading, error, reload, create, update, remove } = useCrud<Equipment>({
    listPath: '/api/equipment',
    createPath: '/api/equipment',
    updatePath: '/api/equipment',
    deletePath: '/api/equipment',
  });
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');

  const submit = async (data: Record<string, unknown>) => {
    setBusy(true); setFormErr('');
    try {
      if (!data.image_url) { setFormErr('Upload a machine image first.'); setBusy(false); return; }
      const payload = {
        name: String(data.name || '').trim(),
        category: data.category,
        muscle_group: data.muscle_group,
        description: data.description,
        image_url: data.image_url,
        quantity: Number(data.quantity),
        calories_per_hour: Number(data.calories_per_hour),
        status: data.status,
        difficulty: data.difficulty,
      };
      if (editing) await update(editing.id, payload);
      else await create(payload);
      setEditing(null); setAdding(false);
      reload();
    } catch (e) { setFormErr((e as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <>
      <AdminTable
        title="EQUIPMENT"
        columns={COLS}
        rows={rows}
        loading={loading}
        error={error}
        onAdd={() => setAdding(true)}
        addLabel="NEW MACHINE"
        onEdit={(r) => setEditing(r)}
        onDelete={async (r) => {
          if (!confirm(`Delete ${r.name}?`)) return;
          await remove(r.id);
          reload();
        }}
        emptyText="NO EQUIPMENT"
      />

      {(editing || adding) && (
        <AdminModal
          open
          onClose={() => { setEditing(null); setAdding(false); setFormErr(''); }}
          title={editing ? 'EDIT MACHINE' : 'NEW MACHINE'}
          initial={editing as unknown as Record<string, unknown> || { status: 'AVAILABLE', difficulty: 'MEDIUM', quantity: 1, calories_per_hour: 400, category: 'FREE WEIGHTS' }}
          busy={busy}
          onSubmit={submit}
        >
          {({ values, set }) => (
            <>
              {formErr && <p className="border-2 border-blaze bg-blaze/10 p-3 font-mono text-[11px] text-blaze">{formErr}</p>}

              <ImageUpload
                kind="equipment"
                folder="equipment"
                value={String(values.image_url || '')}
                onChange={(url) => set('image_url', url)}
                aspect="portrait"
                required
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="NAME" name="name" required value={String(values.name || '')} onChange={(v) => set('name', v)} />
                <Field label="CATEGORY" name="category" options={CATS.map((v) => ({ value: v, label: v }))} value={String(values.category || CATS[1])} onChange={(v) => set('category', v)} />
                <Field label="MUSCLE GROUP" name="muscle_group" placeholder="CHEST / LEGS / CORE" value={String(values.muscle_group || '')} onChange={(v) => set('muscle_group', v)} />
                <Field label="STATUS" name="status" options={STATUS.map((v) => ({ value: v, label: v }))} value={String(values.status || STATUS[0])} onChange={(v) => set('status', v)} />
                <Field label="UNITS" name="quantity" type="number" required value={String(values.quantity ?? 1)} onChange={(v) => set('quantity', v)} />
                <Field label="DIFFICULTY" name="difficulty" options={DIFF.map((v) => ({ value: v, label: v }))} value={String(values.difficulty || 'MEDIUM')} onChange={(v) => set('difficulty', v)} />
                <Field label="KCAL/HR" name="calories_per_hour" type="number" required value={String(values.calories_per_hour ?? 400)} onChange={(v) => set('calories_per_hour', v)} />
              </div>
              <Field label="DESCRIPTION" name="description" type="textarea" rows={3} maxLength={300} required value={String(values.description || '')} onChange={(v) => set('description', v)} />
            </>
          )}
        </AdminModal>
      )}
    </>
  );
}

import { useState } from 'react';
import { Crown } from 'lucide-react';
import { type Competition } from '../../lib/api';
import { useCrud } from '../../lib/useCrud';
import AdminTable, { type AdminColumn } from '../../components/AdminTable';
import AdminModal, { Field } from '../../components/AdminModal';
import ImageUpload from '../../components/ImageUpload';

const STATUS = ['LIVE', 'UPCOMING', 'FINISHED'];
const COLS: AdminColumn<Competition>[] = [
  { key: 'title', label: 'COMPETITION', render: (c) => (
    <div className="flex items-center gap-3">
      <img src={c.banner_url} alt="" className="h-12 w-16 border-2 border-bone object-cover" loading="lazy" />
      <div>
        <p className="font-display text-xl leading-none">{c.title}</p>
        <p className="mt-1 font-mono text-[9px] tracking-widest text-bone/40">{c.category} · {c.starts_on} → {c.ends_on}</p>
      </div>
    </div>
  ) },
  { key: 'prize', label: 'PRIZE' },
  { key: 'prize_value', label: 'VALUE' },
  { key: 'status', label: 'STATUS', render: (c) => <span className={`px-2 py-1 font-mono text-[10px] tracking-widest ${c.status === 'LIVE' ? 'bg-blaze text-bone' : c.status === 'UPCOMING' ? 'bg-volt text-ink' : 'bg-bone text-ink'}`}>{c.status}</span> },
  { key: 'participants', label: 'IN' },
  { key: 'winner_name', label: 'WINNER', render: (c) => c.winner_name ? <span className="flex items-center gap-1 text-volt"><Crown className="h-3 w-3" />{c.winner_name}</span> : '—' },
];

export default function AdminArena() {
  const { rows, loading, error, reload, create, update, remove } = useCrud<Competition>({
    listPath: '/api/competitions',
    createPath: '/api/competitions',
    updatePath: '/api/competitions',
    deletePath: '/api/competitions',
  });
  const [editing, setEditing] = useState<Competition | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');

  const submit = async (data: Record<string, unknown>) => {
    setBusy(true); setFormErr('');
    try {
      if (!data.banner_url) { setFormErr('Upload a banner image first.'); setBusy(false); return; }
      if (editing) await update(editing.id, data);
      else await create(data);
      setEditing(null); setAdding(false);
      reload();
    } catch (e) { setFormErr((e as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <>
      <AdminTable
        title="THE ARENA"
        columns={COLS}
        rows={rows}
        loading={loading}
        error={error}
        onAdd={() => setAdding(true)}
        addLabel="NEW COMPETITION"
        onEdit={(r) => setEditing(r)}
        onDelete={async (c) => {
          if (!confirm(`Delete "${c.title}" and all entries?`)) return;
          await remove(c.id);
          reload();
        }}
        emptyText="NO COMPETITIONS"
      />

      {(editing || adding) && (
        <AdminModal
          open
          onClose={() => { setEditing(null); setAdding(false); setFormErr(''); }}
          title={editing ? 'EDIT COMPETITION' : 'NEW COMPETITION'}
          initial={editing as unknown as Record<string, unknown> || { status: 'UPCOMING', category: 'STREAK' }}
          busy={busy}
          onSubmit={submit}
        >
          {({ values, set }) => (
            <>
              {formErr && <p className="border-2 border-blaze bg-blaze/10 p-3 font-mono text-[11px] text-blaze">{formErr}</p>}

              <ImageUpload
                kind="arena"
                folder="banners"
                value={String(values.banner_url || '')}
                onChange={(url) => set('banner_url', url)}
                aspect="banner"
                required
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="TITLE" name="title" required value={String(values.title || '')} onChange={(v) => set('title', v)} />
                <Field label="CATEGORY" name="category" required placeholder="STREAK / STRENGTH / TRANSFORMATION / CONDITIONING" value={String(values.category || '')} onChange={(v) => set('category', v)} />
                <Field label="PRIZE" name="prize" required value={String(values.prize || '')} onChange={(v) => set('prize', v)} />
                <Field label="PRIZE VALUE" name="prize_value" placeholder="₹15,000" value={String(values.prize_value || '')} onChange={(v) => set('prize_value', v)} />
                <Field label="STATUS" name="status" options={STATUS.map((v) => ({ value: v, label: v }))} value={String(values.status || 'UPCOMING')} onChange={(v) => set('status', v)} />
                <Field label="DATES" name="starts_on" placeholder="01 AUG" value={String(values.starts_on || '')} onChange={(v) => set('starts_on', v)} />
                <Field label="ENDS ON" name="ends_on" placeholder="30 AUG" value={String(values.ends_on || '')} onChange={(v) => set('ends_on', v)} />
              </div>
              <Field label="DESCRIPTION" name="description" type="textarea" rows={3} maxLength={500} required value={String(values.description || '')} onChange={(v) => set('description', v)} />
              <Field label="RULES" name="rules" type="textarea" rows={2} maxLength={400} value={String(values.rules || '')} onChange={(v) => set('rules', v)} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="WINNER NAME" name="winner_name" value={String(values.winner_name || '')} onChange={(v) => set('winner_name', v)} />
                <Field label="WINNER NOTE" name="winner_note" value={String(values.winner_note || '')} onChange={(v) => set('winner_note', v)} />
              </div>
            </>
          )}
        </AdminModal>
      )}
    </>
  );
}

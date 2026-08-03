import { useState } from 'react';
import { type Snap } from '../../lib/api';
import { useCrud } from '../../lib/useCrud';
import AdminTable, { type AdminColumn } from '../../components/AdminTable';
import AdminModal, { Field } from '../../components/AdminModal';

const COLS: AdminColumn<Snap>[] = [
  { key: 'image_url', label: 'PHOTO', render: (s) => <img src={s.image_url} alt="" className="h-14 w-14 border-2 border-bone object-cover" loading="lazy" /> },
  { key: 'member_name', label: 'BY' },
  { key: 'caption', label: 'CAPTION', render: (s) => s.caption ? <span className="line-clamp-2 text-bone/70">{s.caption}</span> : <span className="text-bone/30">—</span> },
  { key: 'workout_type', label: 'TYPE' },
  { key: 'snap_date', label: 'DATE' },
  { key: 'streak_at_post', label: 'STREAK', render: (s) => `DAY ${s.streak_at_post}` },
  { key: 'fire_count', label: '🔥' },
];

export default function AdminSnaps() {
  const { rows, loading, error, reload, update, remove } = useCrud<Snap>({
    listPath: '/api/snaps',
    createPath: '/api/snaps',
    updatePath: '/api/snaps',
    deletePath: '/api/snaps',
  });
  const [editing, setEditing] = useState<Snap | null>(null);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');

  return (
    <>
      <AdminTable
        title="SNAPS"
        columns={COLS}
        rows={rows}
        loading={loading}
        error={error}
        onEdit={(r) => setEditing(r)}
        onDelete={async (s) => {
          if (!confirm('Delete this snap and all its comments/respects?')) return;
          await remove(s.id);
          reload();
        }}
        emptyText="NO SNAPS"
      />

      {editing && (
        <AdminModal
          open
          onClose={() => { setEditing(null); setFormErr(''); }}
          title="EDIT SNAP"
          initial={editing as unknown as Record<string, unknown>}
          busy={busy}
          onSubmit={async (data) => {
            setBusy(true); setFormErr('');
            try {
              await update(editing.id, {
                ...data,
                streak_at_post: Number(data.streak_at_post),
                fire_count: Number(data.fire_count),
              });
              setEditing(null);
              reload();
            } catch (e) { setFormErr((e as Error).message); }
            finally { setBusy(false); }
          }}
        >
          {({ values, set }) => (
            <>
              {formErr && <p className="border-2 border-blaze bg-blaze/10 p-3 font-mono text-[11px] text-blaze">{formErr}</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="MEMBER NAME" name="member_name" required value={String(values.member_name || '')} onChange={(v) => set('member_name', v)} />
                <Field label="WORKOUT TYPE" name="workout_type" value={String(values.workout_type || '')} onChange={(v) => set('workout_type', v)} />
                <Field label="SNAP DATE (YYYY-MM-DD)" name="snap_date" value={String(values.snap_date || '')} onChange={(v) => set('snap_date', v)} />
                <Field label="STREAK AT POST" name="streak_at_post" type="number" value={String(values.streak_at_post ?? 1)} onChange={(v) => set('streak_at_post', v)} />
                <Field label="RESPECT COUNT" name="fire_count" type="number" value={String(values.fire_count ?? 0)} onChange={(v) => set('fire_count', v)} />
                <Field label="IMAGE URL" name="image_url" value={String(values.image_url || '')} onChange={(v) => set('image_url', v)} />
              </div>
              <Field label="CAPTION" name="caption" type="textarea" maxLength={120} value={String(values.caption || '')} onChange={(v) => set('caption', v)} />
            </>
          )}
        </AdminModal>
      )}
    </>
  );
}

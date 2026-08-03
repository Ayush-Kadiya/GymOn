import { useState } from 'react';
import { Crown } from 'lucide-react';
import { type Profile } from '../../lib/api';
import { useCrud } from '../../lib/useCrud';
import AdminTable, { type AdminColumn } from '../../components/AdminTable';
import AdminModal, { Field } from '../../components/AdminModal';
import AvatarPicker from '../../components/AvatarPicker';
import { useAuth } from '../../contexts/AuthContext';
import Avatar from '../../components/Avatar';

const COLS: AdminColumn<Profile>[] = [
  { key: 'name', label: 'MEMBER', render: (m) => (
    <div className="flex items-center gap-3">
      <Avatar profile={m} size={36} />
      <div>
        <p className="font-display text-lg leading-none">{m.name}{m.is_admin && <Crown className="ml-1 inline h-3 w-3 text-volt" />}</p>
        <p className="mt-1 font-mono text-[9px] tracking-widest text-bone/40">{m.email}</p>
      </div>
    </div>
  )},
  { key: 'level', label: 'LEVEL' },
  { key: 'goal', label: 'GOAL' },
  { key: 'city', label: 'CITY' },
  { key: 'streak_count', label: 'STREAK', render: (m) => `${m.streak_count} / ${m.best_streak}D` },
  { key: 'membership', label: 'TIER' },
];

export default function AdminMembers() {
  const { profile: me } = useAuth();
  const { rows, loading, error, reload, update, remove } = useCrud<Profile>({
    listPath: '/api/profiles',
    createPath: '/api/profiles',
    updatePath: '/api/profiles',
    deletePath: '/api/profiles',
  });
  const [editing, setEditing] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);

  const isMe = (m: Profile) => me?.user_id === m.user_id;

  const open = (m: Profile) => {
    setEditing(m);
    setAvatar(m.avatar_url);
  };

  const close = () => {
    setEditing(null);
    setAvatar(null);
    setFormErr('');
  };

  return (
    <>
      <AdminTable
        title="MEMBERS"
        columns={COLS}
        rows={rows}
        loading={loading}
        error={error}
        onEdit={(r) => open(r)}
        onDelete={async (r) => {
          if (isMe(r)) { alert('You cannot delete your own admin profile from here.'); return; }
          if (!confirm(`Delete ${r.name}? This cannot be undone.`)) return;
          await remove(r.id);
          reload();
        }}
        emptyText="NO MEMBERS"
      />

      {editing && (
        <AdminModal
          open={!!editing}
          onClose={close}
          title={editing.is_admin ? 'EDIT ADMIN' : 'EDIT MEMBER'}
          initial={editing as unknown as Record<string, unknown>}
          busy={busy}
          onSubmit={async (data) => {
            setBusy(true); setFormErr('');
            try {
              await update(editing.id, {
                ...data,
                weight_kg: Number(data.weight_kg),
                height_cm: Number(data.height_cm),
                age: Number(data.age),
                streak_count: Number(data.streak_count),
                best_streak: Number(data.best_streak),
                snap_points: Number(data.snap_points),
                is_admin: data.is_admin === 'true',
                name: String(data.name).toUpperCase(),
                avatar_url: avatar, // picked image, or null if removed
              });
              close();
              reload();
            } catch (e) { setFormErr((e as Error).message); }
            finally { setBusy(false); }
          }}
        >
          {({ values, set }) => (
            <>
              {formErr && <p className="border-2 border-blaze bg-blaze/10 p-3 font-mono text-[11px] text-blaze">{formErr}</p>}

              <AvatarPicker
                name={String(values.name || 'MEMBER')}
                value={avatar}
                onChange={setAvatar}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="NAME" name="name" value={String(values.name ?? '')} onChange={(v) => set('name', v)} required />
                <Field label="EMAIL" name="email" type="email" value={String(values.email ?? '')} onChange={(v) => set('email', v)} />
                <Field label="CITY" name="city" value={String(values.city ?? '')} onChange={(v) => set('city', v)} />
                <Field label="WEIGHT (KG)" name="weight_kg" type="number" value={String(values.weight_kg ?? '')} onChange={(v) => set('weight_kg', v)} />
                <Field label="HEIGHT (CM)" name="height_cm" type="number" value={String(values.height_cm ?? '')} onChange={(v) => set('height_cm', v)} />
                <Field label="AGE" name="age" type="number" value={String(values.age ?? '')} onChange={(v) => set('age', v)} />
                <Field label="GOAL" name="goal" value={String(values.goal ?? '')} onChange={(v) => set('goal', v)} options={[
                  { value: 'MUSCLE GAIN', label: 'MUSCLE GAIN' },
                  { value: 'FAT LOSS', label: 'FAT LOSS' },
                  { value: 'STRENGTH', label: 'STRENGTH' },
                  { value: 'ENDURANCE', label: 'ENDURANCE' },
                  { value: 'RECOMP', label: 'RECOMP' },
                ]} />
                <Field label="LEVEL" name="level" value={String(values.level ?? '')} onChange={(v) => set('level', v)} options={[
                  { value: 'ROOKIE', label: 'ROOKIE' },
                  { value: 'REGULAR', label: 'REGULAR' },
                  { value: 'BEAST', label: 'BEAST' },
                  { value: 'ELITE', label: 'ELITE' },
                ]} />
                <Field label="TIER" name="membership" value={String(values.membership ?? 'IRON')} onChange={(v) => set('membership', v)} options={[
                  { value: 'IRON', label: 'IRON' },
                  { value: 'TITANIUM', label: 'TITANIUM' },
                ]} />
                <Field label="ADMIN ACCESS" name="is_admin" value={String(values.is_admin === true || values.is_admin === 'true' ? 'true' : 'false')} onChange={(v) => set('is_admin', v)} options={[
                  { value: 'false', label: 'NO' },
                  { value: 'true', label: 'YES — FULL PANEL' },
                ]} />
                <Field label="CURRENT STREAK" name="streak_count" type="number" value={String(values.streak_count ?? 0)} onChange={(v) => set('streak_count', v)} />
                <Field label="LONGEST STREAK" name="best_streak" type="number" value={String(values.best_streak ?? 0)} onChange={(v) => set('best_streak', v)} />
                <Field label="SNAP POINTS" name="snap_points" type="number" value={String(values.snap_points ?? 0)} onChange={(v) => set('snap_points', v)} />
              </div>
              <Field label="BIO" name="bio" type="textarea" rows={3} maxLength={300} value={String(values.bio ?? '')} onChange={(v) => set('bio', v)} />
              <Field label="MOTIVATION LINE" name="motivation" type="textarea" rows={2} maxLength={200} value={String(values.motivation ?? '')} onChange={(v) => set('motivation', v)} />
            </>
          )}
        </AdminModal>
      )}
    </>
  );
}

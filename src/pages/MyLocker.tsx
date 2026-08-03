import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Save, Trash2, Trophy, Users, UserCheck, Calendar, Camera } from 'lucide-react';
import { getJSON, sendJSON, type Snap, type Competition, type DietPlan, type FollowsPayload } from '../lib/api';
import Loader from '../components/Loader';
import ErrorBox from '../components/ErrorBox';
import { useAuth } from '../contexts/AuthContext';
import Avatar from '../components/Avatar';

const GOALS = ['MUSCLE GAIN', 'FAT LOSS', 'STRENGTH', 'ENDURANCE', 'RECOMP'];
const LEVELS = ['ROOKIE', 'REGULAR', 'BEAST', 'ELITE'];

export default function MyLocker() {
  const { user, profile, refreshProfile } = useAuth();
  const [snaps, setSnaps] = useState<Snap[]>([]);
  const [comps, setComps] = useState<Competition[]>([]);
  const [plan, setPlan] = useState<DietPlan | null>(null);
  const [follow, setFollow] = useState<FollowsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [saved, setSaved] = useState('');
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadErr, setUploadErr] = useState('');
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({ name: '', weight_kg: 70, height_cm: 172, age: 25, goal: GOALS[0], level: LEVELS[0], city: '', bio: '', motivation: '' });

  const uploadAvatar = async (file: File) => {
    if (!user) return;
    setUploadErr('');
    if (!file.type.startsWith('image/')) { setUploadErr('Pick an image file (jpg / png).'); return; }
    if (file.size > 5 * 1024 * 1024) { setUploadErr('Image must be under 5MB.'); return; }
    setUploadBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result as string);
        r.onerror = () => reject(new Error('Could not read that file.'));
        r.readAsDataURL(file);
      });
      const base64 = dataUrl.split(',')[1];
      const r = await sendJSON<{ avatar_url: string; profile: typeof profile }>('/api/avatars', 'POST', {
        user_id: user.id, fileBase64: base64, contentType: file.type,
      });
      await refreshProfile();
      setSaved('PROFILE PHOTO UPDATED');
      setTimeout(() => setSaved(''), 3000);
    } catch (e) {
      setUploadErr((e as Error).message);
    } finally {
      setUploadBusy(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  useEffect(() => {
    if (profile) setForm({
      name: profile.name, weight_kg: profile.weight_kg, height_cm: profile.height_cm, age: profile.age,
      goal: profile.goal, level: profile.level, city: profile.city || '', bio: profile.bio || '',
      motivation: profile.motivation || '',
    });
  }, [profile]);

  const load = useCallback(() => {
    if (!user) return;
    setLoading(true); setError('');
    Promise.all([
      getJSON<Snap[]>(`/api/snaps?user_id=${user.id}&viewer_id=${user.id}`),
      getJSON<Competition[]>('/api/competitions'),
      getJSON<FollowsPayload>(`/api/follows?user_id=${user.id}&viewer_id=${user.id}`),
    ]).then(([s, c, f]) => { setSnaps(s); setComps(c); setFollow(f); })
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [user]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!profile) return;
    const g = profile.goal === 'FAT LOSS' ? 'WEIGHT LOSS' : profile.goal === 'MUSCLE GAIN' ? 'WEIGHT GAIN' : 'MAINTAIN';
    getJSON<DietPlan[]>(`/api/diet-plans?goal=${encodeURIComponent(g)}&weight=${profile.weight_kg}`)
      .then((rows) => setPlan(rows[0] ?? null))
      .catch(() => setPlan(null));
  }, [profile]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormErr(''); setSaved('');
    if (!form.name.trim()) return setFormErr('Name cannot be empty.');
    if (form.weight_kg < 30 || form.weight_kg > 250) return setFormErr('Weight must be between 30 and 250 kg.');
    if (form.height_cm < 100 || form.height_cm > 230) return setFormErr('Height must be between 100 and 230 cm.');
    if (form.age < 12 || form.age > 100) return setFormErr('Age must be between 12 and 100.');
    if (form.motivation.length > 200) return setFormErr('Motivation line must be under 200 characters.');
    setSaving(true);
    try {
      await sendJSON('/api/profiles', 'PUT', { user_id: user.id, ...form, name: form.name.toUpperCase() });
      await refreshProfile();
      setSaved('PROFILE UPDATED');
      setTimeout(() => setSaved(''), 3000);
    } catch (err) {
      setFormErr((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const removeSnap = async (id: number) => {
    if (!user) return;
    try { await sendJSON('/api/snaps', 'DELETE', { id, user_id: user.id }); load(); }
    catch (e) { setError((e as Error).message); }
  };

  const myComps = comps.filter((c) => user && c.entries.some((e) => e.user_id === user.id));

  if (!profile) return <Loader label="OPENING YOUR LOCKER" />;

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
      <div className="flex flex-wrap items-end gap-6">
        <div className="relative">
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadAvatar(f);
            }}
          />
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            disabled={uploadBusy}
            title="Change profile photo"
            className="group relative block disabled:opacity-50"
          >
            <Avatar profile={profile} size={120} showBadge />
            <span className="absolute inset-0 grid place-items-center bg-ink/60 opacity-0 transition-opacity group-hover:opacity-100">
              <Camera className="h-8 w-8 text-volt" />
            </span>
            {uploadBusy && (
              <span className="absolute inset-0 grid place-items-center bg-ink/70">
                <span className="font-mono text-[10px] tracking-widest text-volt">UPLOADING…</span>
              </span>
            )}
          </button>
          <p className="mt-2 text-center font-mono text-[9px] tracking-widest text-bone/40">CLICK TO CHANGE PHOTO</p>
          {uploadErr && <p className="mt-1 max-w-[120px] border-2 border-blaze bg-blaze/10 p-2 font-mono text-[10px] text-blaze">{uploadErr}</p>}
        </div>
        <div>
          <p className="font-mono text-[11px] tracking-[0.4em] text-volt">{profile.membership} MEMBERSHIP</p>
          <h1 className="font-display text-6xl leading-none tracking-tight sm:text-8xl">{profile.name}</h1>
        </div>
      </div>

      {/* STREAK CALLOUT — both current and best */}
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="relative border-4 border-blaze bg-ink p-6 sm:p-8">
          <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.3em] text-blaze"><Flame className="h-3 w-3" /> CURRENT STREAK</p>
          <p className="mt-3 font-display text-8xl leading-none text-blaze sm:text-9xl">{profile.streak_count}</p>
          <p className="mt-2 font-display text-2xl leading-none text-bone">DAYS IN A ROW</p>
          <p className="mt-2 flex items-center gap-1 font-mono text-[10px] tracking-widest text-bone/40">
            <Calendar className="h-3 w-3" />
            {profile.last_snap_date || 'NEVER SNAPPED'}
          </p>
        </div>
        <div className="relative border-4 border-volt bg-ink p-6 sm:p-8">
          <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.3em] text-volt"><Trophy className="h-3 w-3" /> LONGEST STREAK</p>
          <p className="mt-3 font-display text-8xl leading-none text-volt sm:text-9xl">{profile.best_streak}</p>
          <p className="mt-2 font-display text-2xl leading-none text-bone">PERSONAL BEST</p>
          <p className="mt-2 font-mono text-[10px] tracking-widest text-bone/40">
            {profile.streak_count >= profile.best_streak && profile.best_streak > 0
              ? '🔥 CURRENT STREAK IS YOUR NEW BEST'
              : profile.best_streak - profile.streak_count > 0
                ? `${profile.best_streak - profile.streak_count} DAY${profile.best_streak - profile.streak_count === 1 ? '' : 'S'} OFF YOUR RECORD`
                : 'EVERY NEW DAY PUSHES THE RECORD UP'}
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-px border-4 border-bone bg-bone/20 sm:grid-cols-4">
        {[
          ['CURRENT', `${profile.streak_count}D`], ['LONGEST', `${profile.best_streak}D`],
          ['SNAP POINTS', String(profile.snap_points)], ['TOTAL SNAPS', String(snaps.length)],
        ].map(([k, v]) => (
          <div key={k} className="bg-steel p-6">
            <p className={`font-display text-5xl leading-none ${k === 'CURRENT' ? 'text-blaze' : 'text-volt'}`}>{v}</p>
            <p className="mt-2 font-mono text-[10px] tracking-[0.3em] text-bone/40">{k}</p>
          </div>
        ))}
      </div>

      {/* FOLLOWERS / FOLLOWING */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link to={`/members?focus=${user?.id}`} className="card-brutal flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <Users className="h-7 w-7 text-volt" />
            <div>
              <p className="font-display text-3xl leading-none">{follow?.follower_count ?? 0}</p>
              <p className="mt-1 font-mono text-[10px] tracking-[0.3em] text-bone/50">FOLLOWERS</p>
            </div>
          </div>
          <p className="font-mono text-[10px] tracking-widest text-volt">VIEW →</p>
        </Link>
        <Link to={`/members?focus=${user?.id}`} className="card-brutal flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <UserCheck className="h-7 w-7 text-blaze" />
            <div>
              <p className="font-display text-3xl leading-none">{follow?.following_count ?? 0}</p>
              <p className="mt-1 font-mono text-[10px] tracking-[0.3em] text-bone/50">FOLLOWING</p>
            </div>
          </div>
          <p className="font-mono text-[10px] tracking-widest text-volt">VIEW →</p>
        </Link>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        <form onSubmit={save} className="border-4 border-bone bg-steel">
          <p className="border-b-4 border-bone bg-bone px-6 py-4 font-display text-3xl leading-none text-ink">EDIT MY PROFILE</p>
          <div className="grid gap-5 p-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">NAME</label>
              <input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">WEIGHT (KG)</label>
              <input className="field" type="number" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: Number(e.target.value) })} />
            </div>
            <div>
              <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">HEIGHT (CM)</label>
              <input className="field" type="number" value={form.height_cm} onChange={(e) => setForm({ ...form, height_cm: Number(e.target.value) })} />
            </div>
            <div>
              <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">AGE</label>
              <input className="field" type="number" value={form.age} onChange={(e) => setForm({ ...form, age: Number(e.target.value) })} />
            </div>
            <div>
              <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">CITY</label>
              <input className="field" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div>
              <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">GOAL</label>
              <select className="field" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })}>
                {GOALS.map((g) => <option key={g} value={g} className="bg-ink">{g}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">LEVEL</label>
              <select className="field" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
                {LEVELS.map((l) => <option key={l} value={l} className="bg-ink">{l}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">BIO</label>
              <textarea className="field resize-none" rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">MOTIVATION LINE ({form.motivation.length}/200)</label>
              <textarea className="field resize-none" rows={2} value={form.motivation} maxLength={200}
                onChange={(e) => setForm({ ...form, motivation: e.target.value })}
                placeholder="A line the rest of the club sees when you top the streak board." />
            </div>
            {formErr && <p className="border-2 border-blaze bg-blaze/10 p-3 font-mono text-[11px] text-blaze sm:col-span-2">{formErr}</p>}
            {saved && <p className="border-2 border-volt bg-volt/10 p-3 font-mono text-[11px] text-volt sm:col-span-2">{saved}</p>}
            <button type="submit" disabled={saving} className="btn-volt justify-center text-sm sm:col-span-2">
              <Save className="h-4 w-4" /> {saving ? 'SAVING…' : 'SAVE PROFILE'}
            </button>
          </div>
        </form>

        <div className="space-y-8">
          <div className="border-4 border-volt bg-steel">
            <p className="border-b-4 border-volt bg-volt px-6 py-4 font-display text-3xl leading-none text-ink">YOUR MATCHED DIET PLAN</p>
            <div className="p-6">
              {plan ? (
                <>
                  <p className="font-display text-4xl leading-none">{plan.title}</p>
                  <p className="mt-2 font-mono text-[10px] tracking-[0.3em] text-volt">{plan.goal} · {plan.min_weight}–{plan.max_weight} KG</p>
                  <div className="mt-5 grid grid-cols-4 gap-2 font-mono text-[10px] tracking-widest text-bone/50">
                    <div><p className="font-display text-2xl text-bone">{plan.calories}</p><p>KCAL</p></div>
                    <div><p className="font-display text-2xl text-bone">{plan.protein_g}</p><p>PROT</p></div>
                    <div><p className="font-display text-2xl text-bone">{plan.carbs_g}</p><p>CARB</p></div>
                    <div><p className="font-display text-2xl text-bone">{plan.fats_g}</p><p>FAT</p></div>
                  </div>
                  <Link to="/diet" className="btn-outline mt-6 text-xs">SEE ALL PLANS</Link>
                </>
              ) : (
                <p className="font-mono text-[11px] tracking-widest text-bone/50">NO EXACT MATCH FOR YOUR WEIGHT BRACKET YET — BROWSE ALL PLANS.</p>
              )}
            </div>
          </div>

          <div className="border-4 border-bone bg-steel">
            <p className="border-b-4 border-bone bg-bone px-6 py-4 font-display text-3xl leading-none text-ink">MY COMPETITIONS</p>
            <div className="divide-y-2 divide-bone/15">
              {myComps.length === 0 && <p className="p-6 font-mono text-[11px] tracking-widest text-bone/50">NOT ENTERED IN ANYTHING. <Link to="/arena" className="text-volt underline">GO TO THE ARENA</Link>.</p>}
              {myComps.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-4 p-5">
                  <div>
                    <p className="font-display text-2xl leading-none">{c.title}</p>
                    <p className="font-mono text-[10px] tracking-widest text-bone/40">{c.status} · 🎁 {c.prize}</p>
                  </div>
                  <span className="font-mono text-[10px] tracking-widest text-volt">{c.participants} IN</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <h2 className="mt-16 font-display text-5xl leading-none sm:text-6xl">MY SNAPS</h2>
      {loading && <Loader label="LOADING YOUR SNAPS" />}
      {!loading && error && <div className="mt-6"><ErrorBox message={error} onRetry={load} /></div>}
      {!loading && !error && (
        <div className="mt-8 grid gap-5 sm:grid-cols-3 lg:grid-cols-5">
          {snaps.map((s) => (
            <div key={s.id} className="border-4 border-bone bg-steel">
              <img src={s.image_url} alt={s.caption} className="aspect-[4/5] w-full border-b-4 border-bone object-cover" loading="lazy" />
              <div className="p-3">
                <p className="flex items-center gap-1 font-mono text-[10px] tracking-widest text-blaze"><Flame className="h-3 w-3" />DAY {s.streak_at_post}</p>
                <p className="mt-1 font-mono text-[9px] tracking-widest text-bone/40">{s.snap_date}</p>
                <button onClick={() => removeSnap(s.id)} className="mt-3 flex w-full items-center justify-center gap-1 border-2 border-blaze/50 py-1 font-mono text-[9px] tracking-widest text-blaze hover:bg-blaze hover:text-bone">
                  <Trash2 className="h-3 w-3" /> DELETE
                </button>
              </div>
            </div>
          ))}
          {snaps.length === 0 && (
            <p className="col-span-full border-4 border-bone p-8 text-center font-display text-2xl text-bone/40">
              NO SNAPS YET — <Link to="/snaps" className="text-volt">POST YOUR FIRST</Link>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

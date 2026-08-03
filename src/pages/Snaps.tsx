import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Upload, Camera, X, Calendar } from 'lucide-react';
import { getJSON, sendJSON, type Snap } from '../lib/api';
import Loader from '../components/Loader';
import ErrorBox from '../components/ErrorBox';
import SnapCard from '../components/SnapCard';
import { useAuth } from '../contexts/AuthContext';

const TYPES = ['PUSH DAY', 'PULL DAY', 'LEG DAY', 'CARDIO', 'FULL BODY', 'MOBILITY'];

/** Draws the source image onto a canvas and burns the GymOn streak stamp into it. */
function stampImage(file: File, streak: number, name: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file is not a valid image.'));
      img.onload = () => {
        const MAX = 1000;
        const scale = Math.min(1, MAX / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unsupported in this browser.'));
        ctx.drawImage(img, 0, 0, w, h);

        const unit = Math.max(14, Math.round(w * 0.032));

        // bottom gradient scrim
        const grad = ctx.createLinearGradient(0, h - unit * 8, 0, h);
        grad.addColorStop(0, 'rgba(11,11,11,0)');
        grad.addColorStop(1, 'rgba(11,11,11,0.85)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, h - unit * 8, w, unit * 8);

        // top-left logo badge
        const pad = unit * 0.7;
        ctx.fillStyle = '#D8FF36';
        const badgeW = unit * 7.4, badgeH = unit * 2.1;
        ctx.fillRect(pad, pad, badgeW, badgeH);
        ctx.fillStyle = '#0B0B0B';
        ctx.font = `${unit * 1.35}px Anton, Impact, sans-serif`;
        ctx.textBaseline = 'middle';
        ctx.fillText('GYMON', pad + unit * 0.45, pad + badgeH / 2 + unit * 0.06);

        // streak stamp bottom-left
        ctx.fillStyle = '#FF3B14';
        ctx.fillRect(pad, h - pad - unit * 3, unit * 3, unit * 3);
        ctx.fillStyle = '#F2F0E7';
        ctx.font = `${unit * 1.7}px Anton, Impact, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(String(streak), pad + unit * 1.5, h - pad - unit * 1.75);
        ctx.font = `${unit * 0.55}px 'Space Mono', monospace`;
        ctx.fillText('DAY', pad + unit * 1.5, h - pad - unit * 0.55);

        // name + date bottom-right
        ctx.textAlign = 'right';
        ctx.fillStyle = '#F2F0E7';
        ctx.font = `${unit * 1.15}px Anton, Impact, sans-serif`;
        ctx.fillText(name.toUpperCase(), w - pad, h - pad - unit * 1.6);
        ctx.fillStyle = '#D8FF36';
        ctx.font = `${unit * 0.6}px 'Space Mono', monospace`;
        ctx.fillText(new Date().toLocaleDateString(), w - pad, h - pad - unit * 0.4);

        resolve(c.toDataURL('image/jpeg', 0.86));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - 86400000).toISOString().slice(0, 10);
const tomorrow = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

export default function Snaps() {
  const { user, profile, refreshProfile } = useAuth();
  const [snaps, setSnaps] = useState<Snap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<string>('');
  const [caption, setCaption] = useState('');
  const [type, setType] = useState(TYPES[0]);
  const [posting, setPosting] = useState(false);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    setLoading(true); setError('');
    const url = user ? `/api/snaps?viewer_id=${encodeURIComponent(user.id)}` : '/api/snaps';
    getJSON<Snap[]>(url)
      .then(setSnaps)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [user]);
  useEffect(() => { load(); }, [load]);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setFormError('');
    if (!f.type.startsWith('image/')) return setFormError('Pick an image file (jpg / png).');
    if (f.size > 8 * 1024 * 1024) return setFormError('Image must be under 8MB.');
    try {
      // The stamp on the photo shows the streak number after this post is counted.
      const nextStreak = profile?.last_snap_date === today()
        ? (profile?.streak_count ?? 1)
        : (profile?.streak_count ?? 0) + 1;
      const stamped = await stampImage(f, nextStreak, profile?.name || 'MEMBER');
      setPreview(stamped);
    } catch (e) {
      setFormError((e as Error).message);
    }
  };

  const post = async () => {
    if (!user || !preview) return;
    if (caption.trim().length > 120) return setFormError('Caption must be under 120 characters.');
    setPosting(true); setFormError('');
    try {
      const base64 = preview.split(',')[1];
      const r = await sendJSON<{ streak_increased: boolean; profile: { streak_count: number; best_streak: number; last_snap_date: string | null }; snap: Snap }>(
        '/api/snaps', 'POST',
        { user_id: user.id, member_name: profile?.name, caption: caption.trim(), workout_type: type, fileBase64: base64, contentType: 'image/jpeg' }
      );
      setPreview(''); setCaption('');
      if (fileRef.current) fileRef.current.value = '';
      await refreshProfile();
      setSnaps((cur) => [r.snap, ...cur]);
      setToast(r.streak_increased
        ? `🔥 STREAK EXTENDED — DAY ${r.profile.streak_count}. NEXT DAY COUNTS ON ${tomorrow()}.`
        : 'SNAP POSTED — STREAK ALREADY COUNTED TODAY');
      setTimeout(() => setToast(''), 5000);
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setPosting(false);
    }
  };

  const onSnapChanged = (next: Snap) => setSnaps((cur) => cur.map((s) => (s.id === next.id ? next : s)));
  const onSnapDeleted = (id: number) => setSnaps((cur) => cur.filter((s) => s.id !== id));

  const snappedToday = profile?.last_snap_date === today();
  const yesterdaySnap = profile?.last_snap_date === yesterday();
  const streakValid = !!profile && (snappedToday || yesterdaySnap);

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
      <p className="font-mono text-[11px] tracking-[0.4em] text-volt">DAILY PROOF</p>
      <h1 className="mt-4 font-display text-7xl leading-[0.85] tracking-tight sm:text-9xl">
        SNAP<br /><span className="text-blaze">STREAK</span>
      </h1>
      <p className="mt-5 max-w-2xl text-bone/60">
        One gym selfie a day. We burn the GymOn logo and your streak number straight into the photo.
        The streak counts <span className="text-volt">one day per calendar day</span>: a snap on {today()} only counts the next day as a continuation if you snap again on {tomorrow()}. Skip a day and the counter resets to one.
      </p>

      {toast && <p className="mt-6 border-4 border-volt bg-volt p-4 font-display text-2xl text-ink">{toast}</p>}

      {/* STREAK STATUS BAR */}
      {profile && (
        <div className="mt-8 grid gap-px border-4 border-bone bg-bone/20 sm:grid-cols-3">
          <div className={`p-5 ${streakValid ? 'bg-blaze' : 'bg-steel'}`}>
            <p className="font-mono text-[10px] tracking-[0.3em] text-bone/70">CURRENT STREAK</p>
            <p className="mt-2 font-display text-5xl leading-none text-bone">{profile.streak_count}<span className="ml-1 text-2xl">D</span></p>
          </div>
          <div className="bg-steel p-5">
            <p className="font-mono text-[10px] tracking-[0.3em] text-bone/40">LONGEST EVER</p>
            <p className="mt-2 font-display text-5xl leading-none text-volt">{profile.best_streak}<span className="ml-1 text-2xl">D</span></p>
          </div>
          <div className="bg-steel p-5">
            <p className="font-mono text-[10px] tracking-[0.3em] text-bone/40">LAST SNAP</p>
            <p className="mt-2 flex items-center gap-2 font-display text-3xl leading-none text-bone">
              <Calendar className="h-5 w-5 text-volt" />
              {profile.last_snap_date || 'NEVER'}
            </p>
            <p className="mt-2 font-mono text-[9px] tracking-widest text-bone/40">
              {snappedToday ? '✓ COUNTED TODAY' : streakValid ? 'NEXT DAY = STREAK +1' : '⚠ SNAP TODAY TO RESCUE STREAK'}
            </p>
          </div>
        </div>
      )}

      {/* UPLOADER */}
      <div className="mt-10 border-4 border-volt bg-steel">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-4 border-volt bg-volt px-6 py-4">
          <p className="font-display text-3xl leading-none text-ink">POST TODAY'S SNAP</p>
          {profile && (
            <p className="font-mono text-[11px] tracking-[0.25em] text-ink/80">
              {snappedToday ? 'DONE TODAY — POST AGAIN ANYTIME' : 'NOT YET POSTED TODAY'}
            </p>
          )}
        </div>

        {!user ? (
          <div className="p-8">
            <p className="font-mono text-[11px] tracking-widest text-bone/60">MEMBERS ONLY. SIGN IN TO POST A SNAP AND BUILD A STREAK.</p>
            <Link to="/login" className="btn-volt mt-5 text-sm">SIGN IN</Link>
          </div>
        ) : (
          <div className="grid gap-6 p-6 md:grid-cols-2">
            <div>
              <input ref={fileRef} type="file" accept="image/*" capture="user" onChange={(e) => pick(e.target.files?.[0])} className="hidden" />
              {preview ? (
                <div className="relative">
                  <img src={preview} alt="Snap preview" className="w-full border-4 border-bone" />
                  <button onClick={() => { setPreview(''); if (fileRef.current) fileRef.current.value = ''; }}
                    className="absolute right-2 top-2 grid h-9 w-9 place-items-center border-2 border-ink bg-blaze text-bone">
                    <X className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <button onClick={() => fileRef.current?.click()}
                  className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-4 border-4 border-dashed border-bone/40 text-bone/50 hover:border-volt hover:text-volt">
                  <Camera className="h-12 w-12" />
                  <span className="font-display text-3xl">TAKE / UPLOAD SELFIE</span>
                  <span className="font-mono text-[10px] tracking-[0.25em]">JPG OR PNG · MAX 8MB</span>
                </button>
              )}
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">WORKOUT TYPE</label>
                <div className="flex flex-wrap gap-2">
                  {TYPES.map((t) => (
                    <button key={t} onClick={() => setType(t)} style={{ borderWidth: 2 }}
                      className={`border-bone px-3 py-1 font-mono text-[10px] tracking-widest ${type === t ? 'bg-blaze text-bone' : 'text-bone/70 hover:bg-bone hover:text-ink'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">CAPTION ({caption.length}/120)</label>
                <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={4} maxLength={120}
                  placeholder="Squat PR today. 140kg x 3." className="field resize-none" />
              </div>
              {formError && <p className="border-2 border-blaze bg-blaze/10 p-3 font-mono text-[11px] text-blaze">{formError}</p>}
              <button onClick={post} disabled={!preview || posting} className="btn-volt justify-center text-sm">
                <Upload className="h-4 w-4" /> {posting ? 'STAMPING & UPLOADING…' : 'POST SNAP & EXTEND STREAK'}
              </button>
              <p className="font-mono text-[10px] leading-relaxed tracking-widest text-bone/35">
                THE LOGO STAMP AND STREAK NUMBER ARE BURNED INTO THE IMAGE BEFORE UPLOAD.
                POSTING AGAIN ON THE SAME DAY REPLACES THE STAMP BUT DOESN'T DOUBLE-COUNT THE STREAK.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* FEED */}
      <h2 className="mt-16 font-display text-6xl leading-none sm:text-7xl">THE <span className="text-volt">FEED</span></h2>
      <p className="mt-2 font-mono text-[10px] tracking-[0.3em] text-bone/40">
        RESPECT A SNAP TO SHOW LOVE. ONE RESPECT PER MEMBER PER POST. COMMENTS ARE OPEN TO SIGNED-IN MEMBERS.
      </p>
      {loading && <Loader label="LOADING SNAPS" />}
      {!loading && error && <div className="mt-8"><ErrorBox message={error} onRetry={load} /></div>}
      {!loading && !error && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {snaps.map((s, i) => (
            <div key={s.id} className="rise" style={{ animationDelay: `${i * 40}ms` }}>
              <SnapCard snap={s} onChanged={onSnapChanged} onDeleted={onSnapDeleted} />
            </div>
          ))}
          {snaps.length === 0 && (
            <p className="col-span-full border-4 border-bone p-10 text-center font-display text-3xl text-bone/40">NO SNAPS YET — START THE FEED</p>
          )}
        </div>
      )}
    </div>
  );
}

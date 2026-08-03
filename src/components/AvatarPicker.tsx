import { useRef, useState } from 'react';
import { Camera, Upload, X } from 'lucide-react';
import { initials } from '../lib/api';

const MAX_DIM = 800;

/**
 * Resizes an image to MAX_DIM max-edge and re-encodes as JPEG (quality 0.85).
 * Returns a base64 data URL ready to store in the `avatar_url` text column.
 */
function processImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Pick an image file.'));
    if (file.size > 8 * 1024 * 1024) return reject(new Error('Image must be under 8MB.'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image.'));
      img.onload = () => {
        const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unsupported.'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

type Props = {
  /** The current avatar URL or null. */
  value: string | null;
  /** Display name — used for the initials fallback and confirmation. */
  name: string;
  /** Called with the new value (data URL or null). */
  onChange: (next: string | null) => void;
};

export default function AvatarPicker({ value, name, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setErr(''); setBusy(true);
    try {
      const next = await processImage(f);
      onChange(next);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const clear = () => onChange(null);

  return (
    <div>
      <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">AVATAR</label>
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid h-28 w-28 shrink-0 place-items-center overflow-hidden border-4 border-bone bg-volt text-ink">
          {value ? (
            <img src={value} alt={name} className="h-full w-full object-cover" />
          ) : (
            <span className="font-display text-4xl">{initials(name || 'M')}</span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="user"
            onChange={(e) => pick(e.target.files?.[0])}
            className="hidden"
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={busy}
              className="btn-volt text-xs disabled:opacity-50">
              <Camera className="h-4 w-4" /> {busy ? 'PROCESSING…' : 'TAKE / UPLOAD PHOTO'}
            </button>
            {value && (
              <button type="button" onClick={clear} className="btn-outline text-xs">
                <X className="h-3 w-3" /> REMOVE
              </button>
            )}
          </div>
          <p className="font-mono text-[10px] tracking-widest text-bone/40">
            JPG / PNG · AUTO-RESIZED TO {MAX_DIM}PX · STORED INLINE
          </p>
          {err && <p className="border-2 border-blaze bg-blaze/10 p-2 font-mono text-[10px] text-blaze">{err}</p>}
        </div>
      </div>
    </div>
  );
}

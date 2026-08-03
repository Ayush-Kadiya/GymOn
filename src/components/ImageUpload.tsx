import { useRef, useState } from 'react';
import { Camera, Upload, X } from 'lucide-react';
import { sendJSON } from '../lib/api';

type Props = {
  kind: 'arena' | 'equipment' | 'diet' | 'snap' | 'misc';
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  className?: string;
  aspect?: 'square' | 'banner' | 'portrait' | 'auto';
  required?: boolean;
};

const aspectClass = {
  square: 'aspect-square',
  banner: 'aspect-[3/1]',
  portrait: 'aspect-[4/5]',
  auto: 'aspect-[4/5]',
};

export default function ImageUpload({ kind, value, onChange, folder, className = '', aspect = 'auto', required }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setError('');
    if (!f.type.startsWith('image/')) return setError('Pick an image file (jpg / png / webp).');
    if (f.size > 10 * 1024 * 1024) return setError('Image must be under 10MB.');
    setUploading(true);
    try {
      const reader = new FileReader();
      const base64: string = await new Promise((resolve, reject) => {
        reader.onerror = () => reject(new Error('Could not read that file.'));
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.readAsDataURL(f);
      });
      const r = await sendJSON<{ url: string }>('/api/uploads', 'POST', {
        kind, folder: folder || kind, fileName: f.name, fileBase64: base64, contentType: f.type,
      });
      onChange(r.url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={className}>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        // allow camera on mobile browsers
        {...(typeof window !== 'undefined' && /Mobi|Android/i.test(navigator.userAgent) ? { capture: 'environment' as const } : {})}
        onChange={(e) => pick(e.target.files?.[0])}
        className="hidden"
        required={required && !value}
      />
      {value ? (
        <div className="relative">
          <img src={value} alt="preview" className={`w-full ${aspectClass[aspect]} border-4 border-bone object-cover`} />
          <button
            type="button"
            onClick={() => onChange('')}
            title="Remove image"
            className="absolute right-2 top-2 grid h-9 w-9 place-items-center border-2 border-ink bg-blaze text-bone"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className={`flex ${aspectClass[aspect]} w-full flex-col items-center justify-center gap-2 border-4 border-dashed border-bone/30 text-bone/50 hover:border-volt hover:text-volt disabled:opacity-50`}
        >
          {uploading ? (
            <>
              <Upload className="h-8 w-8 animate-pulse" />
              <span className="font-mono text-[10px] tracking-[0.25em]">UPLOADING…</span>
            </>
          ) : (
            <>
              <Camera className="h-8 w-8" />
              <span className="font-mono text-[10px] tracking-[0.25em]">TAP TO UPLOAD / TAKE PHOTO</span>
              <span className="font-mono text-[9px] tracking-widest text-bone/30">JPG · PNG · WEBP · MAX 10MB</span>
            </>
          )}
        </button>
      )}
      <input type="hidden" name={value ? 'image_set' : 'image_required'} value={value ? '1' : ''} />
      {error && <p className="mt-1 border-2 border-blaze bg-blaze/10 p-2 font-mono text-[10px] text-blaze">{error}</p>}
    </div>
  );
}

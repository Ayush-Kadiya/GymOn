import { useState, useEffect, type ReactNode, type FormEvent } from 'react';
import { X } from 'lucide-react';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  onSubmit: (data: Record<string, unknown>) => void | Promise<void>;
  initial?: Record<string, unknown>;
  submitLabel?: string;
  children: (api: { values: Record<string, unknown>; set: (k: string, v: unknown) => void }) => ReactNode;
  busy?: boolean;
};

export default function AdminModal({ open, onClose, title, onSubmit, initial, submitLabel = 'SAVE', children, busy }: Props) {
  const [values, setValues] = useState<Record<string, unknown>>(initial || {});

  useEffect(() => {
    if (open) setValues(initial || {});
  }, [open, initial]);

  if (!open) return null;

  const set = (k: string, v: unknown) => setValues((cur) => ({ ...cur, [k]: v }));

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/90 p-4" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto border-4 border-volt bg-ink" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b-4 border-volt bg-volt px-5 py-4">
          <p className="font-display text-3xl leading-none text-ink">{title}</p>
          <button type="button" onClick={onClose} className="text-ink"><X className="h-6 w-6" /></button>
        </div>
        <form
          onSubmit={async (e: FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            await onSubmit(values);
          }}
          className="space-y-4 p-6"
        >
          {children({ values, set })}
          <div className="flex justify-end gap-2 pt-4">
            <button type="button" onClick={onClose} className="btn-outline text-xs">CANCEL</button>
            <button type="submit" disabled={busy} className="btn-volt text-xs">{busy ? 'SAVING…' : submitLabel}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export const Field = ({
  label, name, type = 'text', value, onChange, required, maxLength, options, placeholder, hint, rows,
}: {
  label: string; name: string; type?: string;
  value?: string | number;
  onChange?: (v: string) => void;
  required?: boolean; maxLength?: number;
  options?: { value: string; label: string }[];
  placeholder?: string; hint?: string; rows?: number;
}) => (
  <div>
    <label className="mb-2 block font-mono text-[10px] tracking-[0.3em] text-bone/50">{label}{required && ' *'}</label>
    {options ? (
      <select
        value={String(value ?? '')}
        onChange={(e) => onChange?.(e.target.value)}
        required={required}
        className="field"
      >
        {options.map((o) => <option key={o.value} value={o.value} className="bg-ink">{o.label}</option>)}
      </select>
    ) : type === 'textarea' ? (
      <textarea
        value={String(value ?? '')}
        onChange={(e) => onChange?.(e.target.value)}
        required={required}
        maxLength={maxLength}
        rows={rows || 3}
        placeholder={placeholder}
        className="field resize-none"
      />
    ) : (
      <input
        name={name}
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange?.(e.target.value)}
        required={required}
        maxLength={maxLength}
        placeholder={placeholder}
        className="field"
      />
    )}
    {hint && <p className="mt-1 font-mono text-[10px] tracking-widest text-bone/40">{hint}</p>}
  </div>
);

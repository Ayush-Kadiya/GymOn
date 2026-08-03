import type { ReactNode } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';

export type AdminColumn<T> = {
  key: keyof T | string;
  label: string;
  render?: (row: T) => ReactNode;
  width?: string;
};

type Props<T> = {
  title: string;
  columns: AdminColumn<T>[];
  rows: T[];
  loading?: boolean;
  error?: string;
  onAdd?: () => void;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  emptyText?: string;
  addLabel?: string;
  toolbar?: ReactNode;
};

export default function AdminTable<T extends { id: number }>({
  title, columns, rows, loading, error, onAdd, onEdit, onDelete, emptyText, addLabel = 'NEW ENTRY', toolbar,
}: Props<T>) {
  return (
    <div className="p-5 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-4 border-bone/15 pb-6">
        <div>
          <p className="font-mono text-[11px] tracking-[0.4em] text-blaze">ADMIN</p>
          <h1 className="mt-2 font-display text-6xl leading-none text-bone">{title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {toolbar}
          {onAdd && (
            <button onClick={onAdd} className="btn-volt text-xs">
              <Plus className="h-4 w-4" /> {addLabel}
            </button>
          )}
        </div>
      </div>

      {loading && <p className="mt-8 font-mono text-[11px] tracking-widest text-bone/40">LOADING…</p>}
      {error && <p className="mt-8 border-2 border-blaze bg-blaze/10 p-4 font-mono text-[11px] text-blaze">{error}</p>}
      {!loading && !error && rows.length === 0 && (
        <p className="mt-8 border-4 border-bone/20 p-10 text-center font-display text-3xl text-bone/40">{emptyText || 'NO ROWS'}</p>
      )}

      {!loading && !error && rows.length > 0 && (
        <div className="mt-8 overflow-x-auto border-4 border-bone">
          <table className="w-full">
            <thead className="bg-bone text-ink">
              <tr>
                {columns.map((c) => (
                  <th key={String(c.key)} style={{ width: c.width }} className="px-4 py-3 text-left font-mono text-[10px] tracking-[0.2em]">{c.label}</th>
                ))}
                {(onEdit || onDelete) && <th className="px-4 py-3 text-right font-mono text-[10px] tracking-[0.2em]">ACTIONS</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id} className={i % 2 ? 'bg-steel' : 'bg-ink'}>
                  {columns.map((c) => (
                    <td key={String(c.key)} className="px-4 py-3 align-top text-sm">
                      {c.render ? c.render(r) : String((r as Record<string, unknown>)[c.key as string] ?? '—')}
                    </td>
                  ))}
                  {(onEdit || onDelete) && (
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        {onEdit && (
                          <button onClick={() => onEdit(r)} title="Edit" className="grid h-8 w-8 place-items-center border-2 border-bone/30 text-bone hover:border-volt hover:text-volt">
                            <Pencil className="h-3 w-3" />
                          </button>
                        )}
                        {onDelete && (
                          <button onClick={() => onDelete(r)} title="Delete" className="grid h-8 w-8 place-items-center border-2 border-bone/30 text-bone hover:border-blaze hover:text-blaze">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

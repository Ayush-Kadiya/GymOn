import { useState } from 'react';
import { type ChatQuestion } from '../../lib/api';
import { useCrud } from '../../lib/useCrud';
import AdminTable, { type AdminColumn } from '../../components/AdminTable';
import AdminModal, { Field } from '../../components/AdminModal';

const COLS: AdminColumn<ChatQuestion>[] = [
  { key: 'question', label: 'QUESTION', render: (q) => <p className="font-display text-lg leading-none">{q.question}</p> },
  { key: 'category', label: 'CATEGORY', render: (q) => <span className="bg-bone px-2 py-1 font-mono text-[10px] tracking-widest text-ink">{q.category}</span> },
  { key: 'answer', label: 'ANSWER', render: (q) => <span className="line-clamp-2 text-sm text-bone/70">{q.answer}</span> },
  { key: 'keywords', label: 'KEYWORDS' },
];

export default function AdminChat() {
  const { rows, loading, error, reload, create, update, remove } = useCrud<ChatQuestion>({
    listPath: '/api/chat',
    createPath: '/api/chat',
    updatePath: '/api/chat',
    deletePath: '/api/chat',
  });
  const [editing, setEditing] = useState<ChatQuestion | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');

  const submit = async (data: Record<string, unknown>) => {
    setBusy(true); setFormErr('');
    try {
      if (editing) await update(editing.id, data);
      else await create({ ...data, admin_create: true });
      setEditing(null); setAdding(false);
      reload();
    } catch (e) { setFormErr((e as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <>
      <AdminTable
        title="CHAT BRAIN"
        columns={COLS}
        rows={rows}
        loading={loading}
        error={error}
        onAdd={() => setAdding(true)}
        addLabel="NEW ANSWER"
        onEdit={(r) => setEditing(r)}
        onDelete={async (q) => {
          if (!confirm(`Delete the answer for "${q.question}"?`)) return;
          await remove(q.id);
          reload();
        }}
        emptyText="NO ANSWERS"
      />

      {(editing || adding) && (
        <AdminModal
          open
          onClose={() => { setEditing(null); setAdding(false); setFormErr(''); }}
          title={editing ? 'EDIT ANSWER' : 'NEW ANSWER'}
          initial={editing as unknown as Record<string, unknown> || { category: 'GENERAL' }}
          busy={busy}
          onSubmit={submit}
        >
          {({ values, set }) => (
            <>
              {formErr && <p className="border-2 border-blaze bg-blaze/10 p-3 font-mono text-[11px] text-blaze">{formErr}</p>}
              <Field label="QUESTION" name="question" required hint="WHAT THE USER ASKS" value={String(values.question || '')} onChange={(v) => set('question', v)} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="CATEGORY" name="category" placeholder="TRAINING / NUTRITION / EQUIPMENT / MEMBERSHIP / STREAKS / COMPETITIONS" value={String(values.category || '')} onChange={(v) => set('category', v)} />
                <Field label="KEYWORDS" name="keywords" hint="COMMA SEPARATED" placeholder="streak, snap, selfie, how streak" value={String(values.keywords || '')} onChange={(v) => set('keywords', v)} />
              </div>
              <Field label="ANSWER" name="answer" type="textarea" rows={4} maxLength={600} required hint="WHAT THE BOT WILL REPLY" value={String(values.answer || '')} onChange={(v) => set('answer', v)} />
            </>
          )}
        </AdminModal>
      )}
    </>
  );
}

import { useEffect, useRef, useState } from 'react';
import { MessageSquare, X, Send, Bot } from 'lucide-react';
import { getJSON, sendJSON } from '../lib/api';

type Msg = { role: 'bot' | 'user'; text: string; suggestions?: string[]; tag?: string };

export default function GymBot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [starters, setStarters] = useState<string[]>([]);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: 'bot',
      tag: 'GYM BRAIN',
      text: "I'm VAULTBOT. Ask me anything about training, diet, our equipment, streaks, competitions or membership.",
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getJSON<{ id: number; question: string }[]>('/api/chat')
      .then((rows) => setStarters(rows.sort(() => Math.random() - 0.5).slice(0, 4).map((r) => r.question)))
      .catch(() => setStarters([]));
  }, []);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, open]);

  const ask = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    setMsgs((m) => [...m, { role: 'user', text: q }]);
    setInput('');
    setBusy(true);
    try {
      const r = await sendJSON<{ answer: string; suggestions?: string[]; category?: string; source?: string }>(
        '/api/chat', 'POST', { message: q }
      );
      setMsgs((m) => [...m, { role: 'bot', text: r.answer, suggestions: r.suggestions, tag: r.source || 'GYM BRAIN' }]);
    } catch {
      setMsgs((m) => [...m, { role: 'bot', text: 'Bot went offline mid-set. Try that question again.', tag: 'ERROR' }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-[60] flex items-center gap-2 border-4 border-ink bg-volt px-4 py-3 font-display text-xl text-ink shadow-[6px_6px_0_#0B0B0B] transition-transform hover:-translate-y-1"
      >
        {open ? <X className="h-5 w-5" /> : <MessageSquare className="h-5 w-5" />}
        {open ? 'CLOSE' : 'ASK VAULTBOT'}
      </button>

      {open && (
        <div className="fixed bottom-24 right-3 z-[60] flex h-[70vh] w-[calc(100vw-24px)] max-w-[400px] flex-col border-4 border-volt bg-ink shadow-[10px_10px_0_rgba(216,255,54,0.25)]">
          <div className="flex items-center gap-3 border-b-4 border-volt bg-volt px-4 py-3">
            <Bot className="h-6 w-6 text-ink" />
            <div>
              <p className="font-display text-2xl leading-none text-ink">VAULTBOT</p>
              <p className="font-mono text-[10px] tracking-widest text-ink/70">GYM Q&amp;A · ALWAYS ON</p>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
                <div
                  className={`max-w-[88%] border-2 p-3 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'border-bone bg-bone text-ink'
                      : 'border-volt/50 bg-steel text-bone'
                  }`}
                >
                  {m.role === 'bot' && m.tag && (
                    <p className="mb-1 font-mono text-[9px] tracking-[0.25em] text-volt">{m.tag}</p>
                  )}
                  {m.text}
                  {m.suggestions && (
                    <div className="mt-3 space-y-2">
                      {m.suggestions.map((s) => (
                        <button key={s} onClick={() => ask(s)} className="block w-full border border-volt/60 px-2 py-1 text-left font-mono text-[11px] text-volt hover:bg-volt hover:text-ink">
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && <p className="font-mono text-[11px] tracking-widest text-volt">VAULTBOT IS TYPING…</p>}
            {msgs.length === 1 && starters.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="font-mono text-[10px] tracking-[0.25em] text-bone/40">TRY ASKING</p>
                {starters.map((s) => (
                  <button key={s} onClick={() => ask(s)} className="block w-full border-2 border-bone/20 px-3 py-2 text-left font-mono text-[11px] text-bone/80 hover:border-volt hover:text-volt">
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); ask(input); }}
            className="flex border-t-4 border-volt"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a gym question…"
              className="flex-1 bg-ink px-4 py-3 font-mono text-xs text-bone outline-none placeholder:text-bone/30"
            />
            <button type="submit" disabled={busy} className="grid w-14 place-items-center bg-volt text-ink disabled:opacity-40">
              <Send className="h-5 w-5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

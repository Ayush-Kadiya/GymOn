import { useState } from 'react';
import { Flame, MessageCircle, Heart, Send, X, Trash2 } from 'lucide-react';
import { getJSON, sendJSON, timeAgo, type Snap, type SnapComment } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import Avatar from './Avatar';

type Props = {
  snap: Snap;
  onChanged: (next: Snap) => void;
  onDeleted?: (id: number) => void;
};

export default function SnapCard({ snap, onChanged, onDeleted }: Props) {
  const { user, profile } = useAuth();
  const [openComments, setOpenComments] = useState(false);
  const [respectBusy, setRespectBusy] = useState(false);
  const [commentBody, setCommentBody] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [showRespectList, setShowRespectList] = useState(false);
  const isMine = user?.id === snap.user_id;

  const respectCount = snap.respect_count ?? snap.fire_count ?? 0;
  const respected = !!snap.respected_by_me;

  const toggleRespect = async () => {
    if (!user) return;
    setRespectBusy(true);
    try {
      const r = await sendJSON<{ respected_by_me: boolean; respect_count: number; respect_users: { user_id: string; member_name: string; created_at: string }[] }>(
        '/api/snaps', 'PUT',
        { id: snap.id, user_id: user.id, member_name: profile?.name, action: 'respect' }
      );
      onChanged({
        ...snap,
        respect_count: r.respect_count,
        respected_by_me: r.respected_by_me,
        respect_users: r.respect_users,
        fire_count: r.respect_count,
      });
    } finally {
      setRespectBusy(false);
    }
  };

  const submitComment = async () => {
    if (!user || !commentBody.trim()) return;
    setCommentBusy(true);
    try {
      const r = await sendJSON<{ comment: SnapComment; comment_count: number }>(
        '/api/snaps', 'PUT',
        { id: snap.id, user_id: user.id, member_name: profile?.name, action: 'comment', body: commentBody.trim() }
      );
      onChanged({ ...snap, comment_count: r.comment_count, comments: [...(snap.comments || []), r.comment] });
      setCommentBody('');
    } finally {
      setCommentBusy(false);
    }
  };

  const removeComment = async (cid: number) => {
    if (!user) return;
    try {
      await sendJSON('/api/snaps', 'PUT', { id: snap.id, user_id: user.id, action: 'delete_comment', comment_id: cid });
      const next = (snap.comments || []).filter((c) => c.id !== cid);
      onChanged({ ...snap, comments: next, comment_count: next.length });
    } catch { /* noop */ }
  };

  const removeSnap = async () => {
    if (!user) return;
    if (!confirm('Delete this snap? This cannot be undone.')) return;
    try {
      await sendJSON('/api/snaps', 'DELETE', { id: snap.id, user_id: user.id });
      onDeleted?.(snap.id);
    } catch { /* noop */ }
  };

  return (
    <article className="border-4 border-bone bg-steel">
      <div className="relative aspect-[4/5] overflow-hidden border-b-4 border-bone bg-ink">
        <img src={snap.image_url} alt={snap.caption || 'gym snap'} className="h-full w-full object-cover" loading="lazy" />
      </div>
      <div className="p-4">
        <div className="flex items-center gap-3">
          <Avatar profile={{ name: snap.member_name, avatar_url: null, streak_count: 0 }} size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-xl leading-none">{snap.member_name}</p>
            <p className="font-mono text-[9px] tracking-widest text-bone/40">
              {snap.workout_type} · {snap.snap_date} · {timeAgo(snap.created_at)}
            </p>
          </div>
          <span className="flex items-center gap-1 font-mono text-[10px] text-blaze"><Flame className="h-3 w-3" />DAY {snap.streak_at_post}</span>
        </div>

        {snap.caption && <p className="mt-3 text-sm leading-relaxed text-bone/70">{snap.caption}</p>}

        <div className="mt-4 flex items-center gap-2">
          <button
            onClick={toggleRespect}
            disabled={!user || respectBusy}
            title={!user ? 'Sign in to respect' : respected ? 'Remove your respect' : 'Respect this snap'}
            className={`flex flex-1 items-center justify-center gap-2 border-2 py-2 font-mono text-[10px] tracking-[0.25em] transition-colors ${
              respected
                ? 'border-blaze bg-blaze text-bone'
                : 'border-bone/30 text-bone/80 hover:border-blaze hover:text-blaze'
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {respected ? '🔥 RESPECTED' : '🤜 RESPECT'}
            <span className="font-display text-base">{respectCount}</span>
          </button>
          <button
            onClick={() => setOpenComments(true)}
            className="flex flex-1 items-center justify-center gap-2 border-2 border-bone/30 py-2 font-mono text-[10px] tracking-[0.25em] text-bone/80 hover:border-volt hover:text-volt"
          >
            <MessageCircle className="h-4 w-4" /> COMMENT <span className="font-display text-base">{snap.comment_count ?? snap.comments?.length ?? 0}</span>
          </button>
          {isMine && (
            <button onClick={removeSnap} title="Delete snap" className="grid h-9 w-9 place-items-center border-2 border-blaze/50 text-blaze hover:bg-blaze hover:text-bone">
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        {respectCount > 0 && (
          <button
            onClick={() => setShowRespectList(true)}
            className="mt-3 w-full border-t-2 border-bone/15 pt-3 text-left font-mono text-[10px] tracking-widest text-bone/60 hover:text-volt"
          >
            <Heart className="mr-1 inline h-3 w-3 text-blaze" />
            {respectCount} RESPECT{respectCount === 1 ? '' : 'S'}
            {snap.respect_users && snap.respect_users.length > 0 && (
              <> · {snap.respect_users.slice(0, 3).map((r) => r.member_name).join(', ')}{snap.respect_users.length > 3 ? '…' : ''}</>
            )}
          </button>
        )}
      </div>

      {openComments && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/85 p-2 sm:items-center sm:p-4" onClick={() => setOpenComments(false)}>
          <div className="flex h-[85vh] w-full max-w-xl flex-col border-4 border-volt bg-ink" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b-4 border-volt bg-volt px-5 py-4">
              <div>
                <p className="font-display text-2xl leading-none text-ink">COMMENTS</p>
                <p className="font-mono text-[10px] tracking-widest text-ink/70">{snap.comment_count ?? 0} TOTAL · {snap.member_name}</p>
              </div>
              <button onClick={() => setOpenComments(false)} className="text-ink"><X className="h-6 w-6" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {(!snap.comments || snap.comments.length === 0) && (
                <p className="py-12 text-center font-mono text-[11px] tracking-widest text-bone/40">
                  {user ? 'NO COMMENTS YET — DROP THE FIRST ONE' : 'SIGN IN TO COMMENT'}
                </p>
              )}
              {(snap.comments || []).map((c) => (
                <div key={c.id} className="mb-4 flex gap-3 border-b-2 border-bone/10 pb-4">
                  <Avatar profile={{ name: c.member_name, avatar_url: null, streak_count: 0 }} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg leading-none">{c.member_name}</p>
                    <p className="mt-1 text-sm leading-relaxed text-bone/80">{c.body}</p>
                    <p className="mt-1 font-mono text-[9px] tracking-widest text-bone/40">{timeAgo(c.created_at)}</p>
                  </div>
                  {user && c.user_id === user.id && (
                    <button onClick={() => removeComment(c.id)} className="text-blaze/60 hover:text-blaze"><Trash2 className="h-4 w-4" /></button>
                  )}
                </div>
              ))}
            </div>

            {user ? (
              <form
                onSubmit={(e) => { e.preventDefault(); submitComment(); }}
                className="flex gap-2 border-t-4 border-volt p-3"
              >
                <Avatar profile={profile || { name: 'YOU', avatar_url: null, streak_count: 0 }} size={32} />
                <input
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  maxLength={240}
                  placeholder="Add a comment…"
                  className="flex-1 border-2 border-bone bg-ink px-3 py-2 font-mono text-xs text-bone outline-none focus:border-volt"
                />
                <button type="submit" disabled={commentBusy || !commentBody.trim()} className="grid w-12 place-items-center bg-volt text-ink disabled:opacity-40">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <p className="border-t-4 border-volt p-4 text-center font-mono text-[11px] tracking-widest text-bone/40">
                SIGN IN TO JOIN THE THREAD
              </p>
            )}
          </div>
        </div>
      )}

      {showRespectList && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/85 p-2 sm:items-center sm:p-4" onClick={() => setShowRespectList(false)}>
          <div className="w-full max-w-md border-4 border-volt bg-ink" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b-4 border-volt bg-volt px-5 py-4">
              <p className="font-display text-2xl leading-none text-ink">RESPECTED BY</p>
              <button onClick={() => setShowRespectList(false)} className="text-ink"><X className="h-6 w-6" /></button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-2">
              {(snap.respect_users || []).length === 0 && (
                <p className="p-6 text-center font-mono text-[11px] tracking-widest text-bone/40">NOTHING HERE YET</p>
              )}
              {(snap.respect_users || []).map((r) => (
                <div key={r.user_id + r.created_at} className="flex items-center gap-3 border-b-2 border-bone/10 p-3">
                  <Avatar profile={{ name: r.member_name, avatar_url: null, streak_count: 0 }} size={36} />
                  <div className="flex-1">
                    <p className="font-display text-lg leading-none">{r.member_name}</p>
                    <p className="font-mono text-[9px] tracking-widest text-bone/40">{timeAgo(r.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

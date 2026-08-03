import { useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Flame } from 'lucide-react';
import { getJSON, type FollowRow } from '../lib/api';
import Avatar from './Avatar';

type Props = {
  userId: string;
  kind: 'followers' | 'following';
  open: boolean;
  onClose: () => void;
};

export default function FollowList({ userId, kind, open, onClose }: Props) {
  const [data, setData] = useState<FollowRow[] | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/85 p-2 sm:items-center sm:p-4" onClick={onClose}>
      <div className="flex h-[80vh] w-full max-w-md flex-col border-4 border-volt bg-ink" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b-4 border-volt bg-volt px-5 py-4">
          <p className="font-display text-2xl leading-none text-ink">
            {kind === 'followers' ? 'FOLLOWERS' : 'FOLLOWING'}
          </p>
          <button onClick={onClose} className="text-ink"><X className="h-6 w-6" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <FollowListContents
            userId={userId}
            kind={kind}
            data={data}
            setData={setData}
            loading={loading}
            setLoading={setLoading}
          />
        </div>
      </div>
    </div>
  );
}

function FollowListContents({
  userId, kind, data, setData, loading, setLoading,
}: {
  userId: string;
  kind: 'followers' | 'following';
  data: FollowRow[] | null;
  setData: (d: FollowRow[]) => void;
  loading: boolean;
  setLoading: (b: boolean) => void;
}) {
  if (loading || data === null) {
    setLoading(true);
    getJSON<{ followers: FollowRow[]; following: FollowRow[] }>(`/api/follows?user_id=${encodeURIComponent(userId)}`)
      .then((r) => { setData(kind === 'followers' ? r.followers : r.following); setLoading(false); })
      .catch(() => setLoading(false));
    return <p className="p-6 text-center font-mono text-[11px] tracking-widest text-bone/40">LOADING…</p>;
  }
  if (data.length === 0) {
    return (
      <p className="p-6 text-center font-mono text-[11px] tracking-widest text-bone/40">
        {kind === 'followers' ? 'NO FOLLOWERS YET' : 'NOT FOLLOWING ANYONE YET'}
      </p>
    );
  }
  return (
    <ul className="divide-y-2 divide-bone/10">
      {data.map((row) => {
        const p = row.profile;
        return (
          <li key={row.id}>
            <Link to={`/members?focus=${encodeURIComponent(p?.user_id || (kind === 'followers' ? row.follower_id : row.following_id))}`}
              onClick={(e) => { e.stopPropagation(); }} className="flex items-center gap-3 p-3 hover:bg-steel">
              <Avatar profile={p || { name: kind === 'followers' ? row.follower_name : 'MEMBER', avatar_url: null, streak_count: 0 }} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg leading-none">{p?.name || row.follower_name}</p>
                <p className="mt-1 font-mono text-[9px] tracking-widest text-bone/40">
                  {p ? `${p.level} · ${p.city}` : 'MEMBER'}
                </p>
              </div>
              {p && (
                <span className="flex items-center gap-1 font-mono text-[10px] text-blaze">
                  <Flame className="h-3 w-3" />{p.streak_count}D
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

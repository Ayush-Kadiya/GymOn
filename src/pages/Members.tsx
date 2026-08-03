import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Search, Flame, X, UserPlus, UserCheck, MessageCircle, Heart, Camera, Users } from 'lucide-react';
import { getJSON, sendJSON, type Profile, type Snap, type FollowsPayload, timeAgo } from '../lib/api';
import Loader from '../components/Loader';
import ErrorBox from '../components/ErrorBox';
import Avatar from '../components/Avatar';
import FollowList from '../components/FollowList';
import SnapCard from '../components/SnapCard';
import { useAuth } from '../contexts/AuthContext';

const GOALS = ['ALL', 'MUSCLE GAIN', 'FAT LOSS', 'STRENGTH', 'ENDURANCE', 'RECOMP'];

export default function Members() {
  const { user, profile } = useAuth();
  const [params, setParams] = useSearchParams();
  const focusId = params.get('focus');

  const [members, setMembers] = useState<Profile[]>([]);
  const [q, setQ] = useState('');
  const [goal, setGoal] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<Profile | null>(null);
  const [snapOpen, setSnapOpen] = useState<Snap | null>(null);

  const load = () => {
    setLoading(true); setError('');
    getJSON<Profile[]>('/api/profiles')
      .then(setMembers)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  useEffect(() => {
    if (!focusId) return;
    const m = members.find((x) => x.user_id === focusId);
    if (m) setOpen(m);
  }, [focusId, members]);

  const filtered = useMemo(
    () => members.filter((m) =>
      (goal === 'ALL' || m.goal === goal) &&
      (m.name.toLowerCase().includes(q.toLowerCase()) || (m.city || '').toLowerCase().includes(q.toLowerCase()))
    ),
    [members, q, goal]
  );

  const bmi = (p: Profile) => (p.weight_kg / Math.pow((p.height_cm || 170) / 100, 2)).toFixed(1);

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
      <p className="font-mono text-[11px] tracking-[0.4em] text-volt">WHO TRAINS HERE</p>
      <h1 className="mt-4 font-display text-7xl leading-[0.85] tracking-tight sm:text-9xl">
        MEMBER<br /><span className="text-blaze">DIRECTORY</span>
      </h1>

      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3 border-4 border-bone px-4 py-2 lg:w-80">
          <Search className="h-4 w-4 text-volt" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="SEARCH NAME OR CITY"
            className="w-full bg-transparent font-mono text-[11px] tracking-widest outline-none placeholder:text-bone/30" />
        </div>
        <div className="flex flex-wrap gap-2">
          {GOALS.map((g) => (
            <button key={g} onClick={() => setGoal(g)}
              style={{ borderWidth: 3 }}
              className={`border-bone px-4 py-2 font-mono text-[10px] tracking-[0.2em] ${goal === g ? 'bg-blaze text-bone' : 'text-bone hover:bg-bone hover:text-ink'}`}>
              {g}
            </button>
          ))}
        </div>
      </div>

      {loading && <Loader label="PULLING MEMBER CARDS" />}
      {!loading && error && <div className="mt-10"><ErrorBox message={error} onRetry={load} /></div>}

      {!loading && !error && (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((m, i) => (
            <button key={m.id} onClick={() => { setOpen(m); setParams({ focus: m.user_id }); }}
              className="card-brutal rise flex flex-col gap-4 p-5 text-left" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="flex items-start justify-between">
                <Avatar profile={m} size={72} showBadge />
                <span className="flex items-center gap-1 border-2 border-blaze px-2 py-1 font-mono text-[10px] text-blaze">
                  <Flame className="h-3 w-3" />{m.streak_count}D
                </span>
              </div>
              <div>
                <p className="font-display text-3xl leading-none">{m.name}</p>
                <p className="mt-1 font-mono text-[10px] tracking-widest text-bone/50">{m.level} · {m.city}</p>
              </div>
              <div className="mt-1 grid grid-cols-3 gap-1 border-t-2 border-bone/20 pt-3 font-mono text-[10px] tracking-widest text-bone/50">
                <div><p className="text-bone">{m.weight_kg}KG</p><p>WEIGHT</p></div>
                <div><p className="text-bone">{bmi(m)}</p><p>BMI</p></div>
                <div><p className="text-bone">{m.snap_points}</p><p>PTS</p></div>
              </div>
              <p className="inline-block w-fit bg-bone px-2 py-1 font-mono text-[9px] tracking-[0.2em] text-ink">{m.goal}</p>
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="col-span-full border-4 border-bone p-8 text-center font-display text-3xl text-bone/40">NO MEMBERS MATCH</p>
          )}
        </div>
      )}

      {open && (
        <ProfileModal
          profile={open}
          onClose={() => { setOpen(null); setParams({}); }}
          onOpenSnap={(s) => setSnapOpen(s)}
        />
      )}

      {snapOpen && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/90 p-2 sm:items-center sm:p-4"
          onClick={() => setSnapOpen(null)}>
          <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <SnapCard snap={snapOpen} onChanged={(s) => setSnapOpen(s)} onDeleted={() => setSnapOpen(null)} />
            <button onClick={() => setSnapOpen(null)} className="mt-3 w-full border-2 border-bone/40 py-2 font-mono text-[10px] tracking-widest text-bone/60 hover:border-bone">CLOSE</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileModal({ profile, onClose, onOpenSnap }: { profile: Profile; onClose: () => void; onOpenSnap: (s: Snap) => void }) {
  const { user, profile: me } = useAuth();
  const [tab, setTab] = useState<'posts' | 'followers' | 'following'>('posts');
  const [snaps, setSnaps] = useState<Snap[]>([]);
  const [snapsLoading, setSnapsLoading] = useState(false);
  const [follow, setFollow] = useState<FollowsPayload | null>(null);
  const [followLoading, setFollowLoading] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [openList, setOpenList] = useState<'followers' | 'following' | null>(null);

  const bmi = (p: Profile) => (p.weight_kg / Math.pow((p.height_cm || 170) / 100, 2)).toFixed(1);
  const isMe = user?.id === profile.user_id;

  const loadSnaps = useCallback(() => {
    setSnapsLoading(true);
    const url = user
      ? `/api/snap-card?user_id=${encodeURIComponent(profile.user_id)}&viewer_id=${encodeURIComponent(user.id)}`
      : `/api/snap-card?user_id=${encodeURIComponent(profile.user_id)}`;
    getJSON<{ snaps: Snap[] }>(url)
      .then((r) => setSnaps(r.snaps))
      .catch(() => setSnaps([]))
      .finally(() => setSnapsLoading(false));
  }, [profile.user_id, user]);
  const loadFollow = useCallback(() => {
    setFollowLoading(true);
    const url = user
      ? `/api/follows?user_id=${encodeURIComponent(profile.user_id)}&viewer_id=${encodeURIComponent(user.id)}`
      : `/api/follows?user_id=${encodeURIComponent(profile.user_id)}`;
    getJSON<FollowsPayload>(url)
      .then(setFollow)
      .catch(() => setFollow(null))
      .finally(() => setFollowLoading(false));
  }, [profile.user_id, user]);

  useEffect(() => { loadSnaps(); loadFollow(); }, [loadSnaps, loadFollow]);

  const toggleFollow = async () => {
    if (!user || isMe) return;
    setFollowBusy(true);
    try {
      if (follow?.is_following) {
        await sendJSON('/api/follows', 'DELETE', { follower_id: user.id, following_id: profile.user_id });
      } else {
        await sendJSON('/api/follows', 'POST', { follower_id: user.id, following_id: profile.user_id, follower_name: me?.name });
      }
      loadFollow();
    } finally { setFollowBusy(false); }
  };

  const onSnapChanged = (s: Snap) => setSnaps((cur) => cur.map((x) => (x.id === s.id ? s : x)));
  const onSnapDeleted = (id: number) => setSnaps((cur) => cur.filter((x) => x.id !== id));

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/90 p-4" onClick={onClose}>
      <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto border-4 border-volt bg-steel" onClick={(e) => e.stopPropagation()}>
        {/* HEADER */}
        <div className="flex items-start justify-between gap-4 border-b-4 border-volt bg-volt p-5">
          <div className="flex items-center gap-4">
            <Avatar profile={profile} size={72} />
            <div>
              <p className="font-display text-4xl leading-none text-ink">{profile.name}</p>
              <p className="mt-1 font-mono text-[10px] tracking-[0.3em] text-ink/70">{profile.membership} · {profile.city}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isMe && user && (
              <button onClick={toggleFollow} disabled={followBusy}
                className={`flex items-center gap-1 px-3 py-2 font-mono text-[10px] tracking-widest ${follow?.is_following ? 'border-2 border-ink bg-ink text-volt hover:bg-bone hover:text-ink' : 'bg-blaze text-bone border-2 border-ink hover:bg-ink hover:text-volt'}`}>
                {follow?.is_following ? <><UserCheck className="h-3 w-3" /> FOLLOWING</> : <><UserPlus className="h-3 w-3" /> FOLLOW</>}
              </button>
            )}
            <button onClick={onClose} className="text-ink"><X className="h-6 w-6" /></button>
          </div>
        </div>

        {/* STATS */}
        <div className="grid grid-cols-2 gap-px border-b-4 border-bone bg-bone/20 sm:grid-cols-5">
          {[
            ['WEIGHT', `${profile.weight_kg}KG`], ['HEIGHT', `${profile.height_cm}CM`],
            ['CURRENT', `${profile.streak_count}D`], ['LONGEST', `${profile.best_streak}D`],
            ['FOLLOWERS', String(follow?.follower_count ?? 0)],
          ].map(([k, v]) => (
            <div key={k} className="bg-steel p-3">
              <p className={`font-display text-2xl leading-none ${k === 'CURRENT' ? 'text-blaze' : k === 'LONGEST' ? 'text-volt' : 'text-bone'}`}>{v}</p>
              <p className="mt-1 font-mono text-[9px] tracking-[0.2em] text-bone/40">{k}</p>
            </div>
          ))}
        </div>

        {/* BIO + MOTIVATION */}
        <div className="grid gap-5 p-5 sm:grid-cols-[1.2fr_1fr]">
          <p className="text-sm leading-relaxed text-bone/70">{profile.bio}</p>
          {profile.motivation && (
            <div className="border-l-4 border-volt bg-ink/40 p-4">
              <p className="font-mono text-[10px] tracking-[0.3em] text-volt">WHAT DRIVES ME</p>
              <p className="mt-2 font-display text-2xl leading-snug text-bone">"{profile.motivation}"</p>
            </div>
          )}
        </div>

        {/* TABS */}
        <div className="flex border-b-4 border-bone">
          {[
            { key: 'posts', label: `POSTS (${snaps.length})` },
            { key: 'followers', label: `FOLLOWERS (${follow?.follower_count ?? 0})` },
            { key: 'following', label: `FOLLOWING (${follow?.following_count ?? 0})` },
          ].map((t) => (
            <button key={t.key} onClick={() => setTab(t.key as 'posts' | 'followers' | 'following')}
              style={{ borderWidth: 0 }}
              className={`flex-1 border-b-4 px-3 py-3 font-mono text-[10px] tracking-[0.2em] ${tab === t.key ? 'border-volt bg-volt text-ink' : 'border-transparent text-bone/70'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB CONTENT */}
        <div className="p-5">
          {tab === 'posts' && (
            <>
              {snapsLoading && <p className="font-mono text-[11px] tracking-widest text-bone/40">LOADING POSTS…</p>}
              {!snapsLoading && snaps.length === 0 && (
                <div className="border-4 border-bone/20 p-8 text-center">
                  <Camera className="mx-auto h-8 w-8 text-bone/30" />
                  <p className="mt-3 font-display text-2xl text-bone/40">NO POSTS YET</p>
                  {isMe && <Link to="/snaps" className="btn-volt mt-4 text-xs">POST YOUR FIRST SNAP</Link>}
                </div>
              )}
              {!snapsLoading && snaps.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {snaps.map((s) => (
                    <button key={s.id} onClick={() => onOpenSnap(s)} className="group relative aspect-square overflow-hidden border-2 border-bone/20">
                      <img src={s.image_url} alt={s.caption || 'snap'} className="h-full w-full object-cover transition-transform group-hover:scale-110" loading="lazy" />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                      <div className="absolute bottom-1 left-1 right-1 flex items-center gap-2 px-1 font-mono text-[10px] tracking-widest text-bone opacity-0 group-hover:opacity-100">
                        <span className="flex items-center gap-1"><Heart className="h-3 w-3 text-blaze" />{s.respect_count ?? 0}</span>
                        <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3 text-volt" />{s.comment_count ?? 0}</span>
                        <span className="ml-auto flex items-center gap-1 text-blaze"><Flame className="h-3 w-3" />{s.streak_at_post}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'followers' && (
            <FollowerList
              list={follow?.followers || []}
              loading={followLoading}
              onClickMember={() => { /* modal already open, no nav */ }}
            />
          )}

          {tab === 'following' && (
            <FollowerList
              list={follow?.following || []}
              loading={followLoading}
              onClickMember={() => { /* modal already open, no nav */ }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function FollowerList({ list, loading, onClickMember }: { list: { id: number; follower_id: string; following_id: string; follower_name: string; created_at: string; profile: Profile | null }[]; loading: boolean; onClickMember: () => void }) {
  if (loading) return <p className="font-mono text-[11px] tracking-widest text-bone/40">LOADING…</p>;
  if (!list.length) return (
    <div className="border-4 border-bone/20 p-8 text-center">
      <Users className="mx-auto h-8 w-8 text-bone/30" />
      <p className="mt-3 font-display text-2xl text-bone/40">EMPTY LIST</p>
    </div>
  );
  return (
    <ul className="divide-y-2 divide-bone/10">
      {list.map((row) => {
        const p = row.profile;
        return (
          <li key={row.id} className="flex items-center gap-3 p-3">
            <Avatar profile={p || { name: row.follower_name, avatar_url: null, streak_count: 0 }} size={44} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-lg leading-none">{p?.name || row.follower_name}</p>
              <p className="mt-1 font-mono text-[9px] tracking-widest text-bone/40">
                {p ? `${p.level} · ${p.city}` : 'MEMBER'} · SINCE {timeAgo(row.created_at)}
              </p>
            </div>
            {p && (
              <span className="flex items-center gap-1 font-mono text-[10px] text-blaze">
                <Flame className="h-3 w-3" />{p.streak_count}D
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

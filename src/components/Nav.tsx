import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { Menu, X, Flame, LogOut, Shield } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Avatar from './Avatar';

const LINKS = [
  { to: '/equipment', label: 'EQUIPMENT' },
  { to: '/members', label: 'MEMBERS' },
  { to: '/diet', label: 'DIET' },
  { to: '/arena', label: 'ARENA' },
  { to: '/snaps', label: 'SNAP STREAK' },
  { to: '/leaderboard', label: 'LEADERBOARD' },
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const out = async () => {
    await signOut();
    setOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 border-b-4 border-bone bg-ink">
      <div className="mx-auto flex max-w-[1400px] items-stretch justify-between">
        <Link to="/" className="group flex items-center gap-3 border-r-4 border-bone px-4 py-3 sm:px-6">
          <span className="grid h-9 w-9 place-items-center bg-volt font-display text-xl text-ink">GO</span>
          <span className="font-display text-2xl leading-none tracking-tight text-bone sm:text-3xl">
            Gym<span className="text-volt">On</span>
          </span>
        </Link>

        <nav className="hidden items-stretch lg:flex">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `flex items-center border-l-4 border-bone/20 px-4 font-mono text-[11px] tracking-[0.2em] transition-colors ${
                  isActive ? 'bg-volt text-ink' : 'text-bone hover:bg-bone hover:text-ink'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 border-l-4 border-bone px-4 lg:flex">
          {user ? (
            <>
              <Link to="/me" className="flex items-center gap-2 bg-bone px-3 py-2 font-mono text-[11px] tracking-widest text-ink hover:bg-volt">
                <Flame className="h-4 w-4" />
                {profile?.streak_count ?? 0} DAY
              </Link>
              {profile && (
                <Link to="/me" className="border-2 border-bone/40 hover:border-volt" title={profile.name}>
                  <Avatar profile={profile} size={36} />
                </Link>
              )}
              {profile?.is_admin && (
                <Link to="/admin" title="Admin panel" className="grid h-9 w-9 place-items-center border-2 border-blaze bg-blaze text-bone hover:bg-bone hover:text-blaze">
                  <Shield className="h-4 w-4" />
                </Link>
              )}
              <button onClick={out} title="Sign out" className="grid h-9 w-9 place-items-center border-2 border-bone/40 text-bone hover:border-blaze hover:text-blaze">
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link to="/login" className="bg-blaze px-4 py-2 font-mono text-[11px] tracking-widest text-bone hover:bg-volt hover:text-ink">
              JOIN / LOGIN
            </Link>
          )}
        </div>

        <button onClick={() => setOpen(!open)} className="border-l-4 border-bone px-4 text-bone lg:hidden" aria-label="Menu">
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t-4 border-bone bg-ink lg:hidden">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block border-b-2 border-bone/15 px-5 py-4 font-display text-3xl tracking-tight ${
                  isActive ? 'bg-volt text-ink' : 'text-bone'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
          {user ? (
            <div className="flex">
              <Link to="/me" onClick={() => setOpen(false)} className="flex flex-1 items-center gap-3 bg-bone px-5 py-4 font-display text-2xl text-ink">
                {profile && <Avatar profile={profile} size={36} />}
                <span>{profile?.name?.split(' ')[0] ?? 'MY LOCKER'} · {profile?.streak_count ?? 0}🔥</span>
              </Link>
              <button onClick={out} className="bg-blaze px-5 py-4 font-display text-2xl text-bone">OUT</button>
            </div>
          ) : (
            <Link to="/login" onClick={() => setOpen(false)} className="block bg-blaze px-5 py-4 font-display text-3xl text-bone">
              JOIN / LOGIN
            </Link>
          )}
        </div>
      )}
    </header>
  );
}

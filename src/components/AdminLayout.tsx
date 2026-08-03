import { NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Dumbbell, Salad, Trophy, Flame, Brain, Shield, ChevronLeft, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useState } from 'react';

const NAV = [
  { to: '/admin', label: 'DASHBOARD', icon: LayoutDashboard, end: true },
  { to: '/admin/members', label: 'MEMBERS', icon: Users },
  { to: '/admin/equipment', label: 'EQUIPMENT', icon: Dumbbell },
  { to: '/admin/diet', label: 'DIET PLANS', icon: Salad },
  { to: '/admin/arena', label: 'THE ARENA', icon: Trophy },
  { to: '/admin/snaps', label: 'SNAPS', icon: Flame },
  { to: '/admin/chat', label: 'CHAT BRAIN', icon: Brain },
];

export default function AdminLayout() {
  const { profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const current = NAV.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)));

  return (
    <div className="bg-ink">
      {/* TOP BAR */}
      <header className="border-b-4 border-blaze bg-ink">
        <div className="mx-auto flex max-w-[1600px] items-stretch">
          <div className="flex items-center gap-3 border-r-4 border-bone/20 px-5 py-3 sm:px-7">
            <span className="grid h-9 w-9 place-items-center bg-blaze font-display text-xl text-bone"><Shield className="h-5 w-5" /></span>
            <div>
              <p className="font-display text-2xl leading-none text-bone">ADMIN PANEL</p>
              <p className="font-mono text-[10px] tracking-[0.3em] text-bone/50">GYMON OPERATIONS</p>
            </div>
          </div>

          <button onClick={() => setOpen(!open)} className="ml-auto border-l-4 border-bone/20 px-5 text-bone lg:hidden" aria-label="Menu">
            {open ? <X className="h-6 w-6" /> : '☰'}
          </button>

          <div className="ml-auto hidden items-center gap-3 border-l-4 border-bone/20 px-5 lg:flex">
            {profile && <span className="font-mono text-[10px] tracking-[0.25em] text-bone/60">SIGNED IN AS <span className="text-volt">{profile.name}</span></span>}
            <Link to="/" className="flex items-center gap-1 border-2 border-bone/40 px-3 py-2 font-mono text-[10px] tracking-widest text-bone hover:border-volt hover:text-volt">
              <ChevronLeft className="h-3 w-3" /> BACK TO SITE
            </Link>
            <button onClick={signOut} className="border-2 border-blaze px-3 py-2 font-mono text-[10px] tracking-widest text-blaze hover:bg-blaze hover:text-bone">SIGN OUT</button>
          </div>
        </div>

        {open && (
          <div className="border-t-2 border-bone/20 lg:hidden">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
                className={({ isActive }) => `flex items-center gap-3 border-b border-bone/10 px-5 py-4 font-display text-2xl ${isActive ? 'bg-blaze text-bone' : 'text-bone'}`}>
                <n.icon className="h-5 w-5" /> {n.label}
              </NavLink>
            ))}
          </div>
        )}
      </header>

      <div className="mx-auto grid max-w-[1600px] lg:grid-cols-[260px_1fr]">
        {/* SIDEBAR */}
        <aside className="hidden border-r-4 border-bone/20 bg-steel lg:block">
          <nav className="sticky top-0 py-6">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 border-b-2 border-bone/10 px-6 py-4 font-mono text-[11px] tracking-[0.25em] transition-colors ${
                    isActive ? 'bg-blaze text-bone' : 'text-bone/70 hover:bg-bone hover:text-ink'
                  }`
                }>
                <n.icon className="h-4 w-4" /> {n.label}
              </NavLink>
            ))}
            <div className="border-t-4 border-bone/20 p-6">
              <p className="font-mono text-[10px] tracking-[0.3em] text-bone/40">CURRENT SECTION</p>
              <p className="mt-2 font-display text-3xl leading-none text-volt">{current?.label ?? '—'}</p>
            </div>
          </nav>
        </aside>

        <main className="min-h-[80vh] bg-ink">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

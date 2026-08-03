import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="mt-24 border-t-4 border-bone bg-ink">
      <div className="marquee border-b-4 border-bone bg-volt py-2">
        <div className="marquee-track font-display text-2xl tracking-tight text-ink">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="mx-6">NO EXCUSES · SHOW UP DAILY · KEEP THE STREAK ALIVE ·</span>
          ))}
        </div>
      </div>
      <div className="mx-auto grid max-w-[1400px] gap-8 px-5 py-12 sm:px-8 md:grid-cols-3">
        <div>
          <p className="font-display text-5xl leading-none text-bone">Gym<span className="text-volt">On</span></p>
          <p className="mt-3 max-w-xs font-mono text-xs leading-relaxed text-bone/60">
            Athletic club · 24/7 floor access · Streak culture since 2014.
          </p>
        </div>
        <div className="font-mono text-xs tracking-widest text-bone/70">
          <p className="mb-3 text-volt">FLOOR</p>
          <ul className="space-y-2">
            <li><Link to="/equipment" className="hover:text-bone">EQUIPMENT</Link></li>
            <li><Link to="/members" className="hover:text-bone">MEMBER DIRECTORY</Link></li>
            <li><Link to="/diet" className="hover:text-bone">DIET PLANS</Link></li>
          </ul>
        </div>
        <div className="font-mono text-xs tracking-widest text-bone/70">
          <p className="mb-3 text-volt">COMPETE</p>
          <ul className="space-y-2">
            <li><Link to="/arena" className="hover:text-bone">THE ARENA</Link></li>
            <li><Link to="/snaps" className="hover:text-bone">SNAP STREAK</Link></li>
            <li><Link to="/leaderboard" className="hover:text-bone">TOP 10 OF THE DAY</Link></li>
          </ul>
        </div>
      </div>
      <p className="border-t-2 border-bone/15 px-5 py-5 text-center font-mono text-[10px] tracking-[0.3em] text-bone/40">
        © {new Date().getFullYear()} GYMON ATHLETIC CLUB
      </p>
    </footer>
  );
}

import { initials, type Profile } from '../lib/api';

/**
 * Renders a member's photo when an avatar_url exists, otherwise falls back to
 * a brutal initials tile. Used everywhere we need to represent a member.
 */
export default function Avatar({
  profile,
  size = 56,
  className = '',
  rounded = false,
  showBadge = false,
}: {
  profile: Pick<Profile, 'name' | 'avatar_url' | 'streak_count'>;
  size?: number;
  className?: string;
  rounded?: boolean;
  showBadge?: boolean;
}) {
  const dim = `${size}px`;
  const radius = rounded ? '9999px' : '0';
  const fontSize = size < 40 ? size * 0.4 : size < 70 ? size * 0.38 : size * 0.4;
  const photo = profile.avatar_url;
  return (
    <span
      className={`relative inline-block shrink-0 ${className}`}
      style={{ width: dim, height: dim }}
    >
      {photo ? (
        <img
          src={photo}
          alt={profile.name}
          className="block h-full w-full border-2 border-bone object-cover"
          style={{ borderRadius: radius }}
          loading="lazy"
        />
      ) : (
        <span
          className="grid h-full w-full place-items-center border-2 border-bone bg-volt font-display text-ink"
          style={{ borderRadius: radius, fontSize: `${fontSize}px`, lineHeight: 1 }}
        >
          {initials(profile.name)}
        </span>
      )}
      {showBadge && (profile.streak_count ?? 0) > 0 && (
        <span
          className="absolute -right-1 -bottom-1 grid place-items-center border-2 border-bone bg-blaze font-display leading-none text-bone"
          style={{ width: Math.max(20, size * 0.36), height: Math.max(20, size * 0.36), fontSize: size < 50 ? '10px' : '12px' }}
          title={`${profile.streak_count} day streak`}
        >
          🔥
        </span>
      )}
    </span>
  );
}

export async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error((await res.json().catch(() => ({ error: res.statusText }))).error || 'Request failed');
  return res.json();
}

export async function sendJSON<T>(url: string, method: 'POST' | 'PUT' | 'DELETE', body: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({ error: res.statusText }))).error || 'Request failed');
  return res.json();
}

export type Profile = {
  id: number;
  user_id: string;
  email: string | null;
  name: string;
  weight_kg: number;
  height_cm: number;
  age: number;
  goal: string;
  level: string;
  membership: string;
  bio: string;
  city: string;
  streak_count: number;
  best_streak: number;
  snap_points: number;
  last_snap_date: string | null;
  joined_at: string;
  avatar_url: string | null;
  motivation: string;
  is_admin: boolean;
};

export type Equipment = {
  id: number;
  name: string;
  category: string;
  muscle_group: string;
  description: string;
  image_url: string;
  quantity: number;
  status: string;
  difficulty: string;
  calories_per_hour: number;
};

export type Meal = { time: string; name: string; items: string; kcal: number };

export type DietPlan = {
  id: number;
  title: string;
  goal: string;
  min_weight: number;
  max_weight: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
  meals: Meal[];
  tips: string;
  duration_weeks: number;
};

export type Entry = { id: number; competition_id: number; user_id: string; member_name: string; score: number };

export type Competition = {
  id: number;
  title: string;
  description: string;
  category: string;
  prize: string;
  prize_value: string;
  starts_on: string;
  ends_on: string;
  status: string;
  banner_url: string;
  rules: string;
  winner_name: string | null;
  winner_note: string | null;
  entries: Entry[];
  participants: number;
};

export type RespectHit = { user_id: string; member_name: string; created_at: string };

export type SnapComment = {
  id: number;
  snap_id: number;
  user_id: string;
  member_name: string;
  body: string;
  created_at: string;
};

export type Snap = {
  id: number;
  user_id: string;
  member_name: string;
  image_url: string;
  caption: string;
  workout_type: string;
  snap_date: string;
  streak_at_post: number;
  fire_count: number;
  created_at: string;
  respect_count?: number;
  comment_count?: number;
  respect_users?: RespectHit[];
  comments?: SnapComment[];
  respected_by_me?: boolean;
};

export type FollowRow = {
  id: number;
  follower_id: string;
  following_id: string;
  follower_name: string;
  created_at: string;
  profile: Profile | null;
};

export type FollowsPayload = {
  followers: FollowRow[];
  following: FollowRow[];
  follower_count: number;
  following_count: number;
  is_following: boolean;
};

export type ChatQuestion = {
  id: number;
  question: string;
  answer: string;
  keywords: string;
  category: string;
};

export const initials = (name: string) =>
  name.split(' ').filter(Boolean).slice(0, 2).map((n) => n[0]).join('').toUpperCase();

export const timeAgo = (iso: string) => {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString();
};

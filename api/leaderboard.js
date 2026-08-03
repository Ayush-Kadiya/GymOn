import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const today = new Date().toISOString().slice(0, 10);
    const [{ data: profiles, error: e1 }, { data: snapsToday, error: e2 }] = await Promise.all([
      supabase.from('profiles_v3').select('*').order('streak_count', { ascending: false }),
      supabase.from('snaps').select('*').eq('snap_date', today),
    ]);
    if (e1) throw e1;
    if (e2) throw e2;

    const all = profiles || [];
    const snappedIds = new Set((snapsToday || []).map((s) => s.user_id));

    const todayTop = all
      .filter((p) => snappedIds.has(p.user_id))
      .sort((a, b) => (b.streak_count || 0) - (a.streak_count || 0) || (b.snap_points || 0) - (a.snap_points || 0))
      .slice(0, 10);

    const allTime = [...all]
      .sort((a, b) => (b.best_streak || 0) - (a.best_streak || 0) || (b.snap_points || 0) - (a.snap_points || 0))
      .slice(0, 10);

    const points = [...all]
      .sort((a, b) => (b.snap_points || 0) - (a.snap_points || 0))
      .slice(0, 10);

    return res.status(200).json({
      date: today,
      todayTop,
      allTime,
      points,
      stats: {
        members: all.length,
        snaps_today: (snapsToday || []).length,
        longest_streak: all.reduce((m, p) => Math.max(m, p.best_streak || 0), 0),
      },
    });
  } catch (err) {
    console.error('leaderboard error', err);
    return res.status(500).json({ error: err.message });
  }
}

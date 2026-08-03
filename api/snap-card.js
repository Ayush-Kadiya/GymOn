import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const { user_id, viewer_id } = req.query;
    if (!user_id) return res.status(400).json({ error: 'user_id required' });
    const { data: snaps, error } = await supabase
      .from('snaps').select('*').eq('user_id', user_id)
      .order('created_at', { ascending: false }).limit(20);
    if (error) throw error;
    const ids = (snaps || []).map((s) => s.id);
    if (!ids.length) return res.status(200).json({ snaps: [] });
    const [respectsRes, commentsRes, myRespectsRes] = await Promise.all([
      supabase.from('snap_respects').select('snap_id, user_id, member_name, created_at').in('snap_id', ids),
      supabase.from('snap_comments').select('*').in('snap_id', ids).order('created_at', { ascending: true }),
      viewer_id
        ? supabase.from('snap_respects').select('snap_id').eq('user_id', viewer_id).in('snap_id', ids)
        : Promise.resolve({ data: [] }),
    ]);
    const rBy = new Map();
    for (const r of respectsRes.data || []) {
      if (!rBy.has(r.snap_id)) rBy.set(r.snap_id, []);
      rBy.get(r.snap_id).push({ user_id: r.user_id, member_name: r.member_name, created_at: r.created_at });
    }
    const cBy = new Map();
    for (const c of commentsRes.data || []) {
      if (!cBy.has(c.snap_id)) cBy.set(c.snap_id, []);
      cBy.get(c.snap_id).push(c);
    }
    const mine = new Set((myRespectsRes.data || []).map((r) => r.snap_id));
    const enriched = (snaps || []).map((s) => ({
      ...s,
      respect_count: rBy.get(s.id)?.length ?? 0,
      comment_count: cBy.get(s.id)?.length ?? 0,
      respect_users: (rBy.get(s.id) || []).slice(-6).reverse(),
      comments: cBy.get(s.id) || [],
      respected_by_me: mine.has(s.id),
    }));
    return res.status(200).json({ snaps: enriched });
  } catch (err) {
    console.error('snap-card error', err);
    return res.status(500).json({ error: err.message });
  }
}

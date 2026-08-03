import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { user_id, viewer_id } = req.query;
      if (!user_id) return res.status(400).json({ error: 'user_id required' });

      const [followersRes, followingRes, viewerRes] = await Promise.all([
        supabase.from('follows').select('*').eq('following_id', user_id).order('created_at', { ascending: false }),
        supabase.from('follows').select('*').eq('follower_id', user_id).order('created_at', { ascending: false }),
        viewer_id && viewer_id !== user_id
          ? supabase.from('follows').select('id').eq('follower_id', viewer_id).eq('following_id', user_id).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      if (followersRes.error) throw followersRes.error;
      if (followingRes.error) throw followingRes.error;

      const followerIds = (followersRes.data || []).map((r) => r.follower_id);
      const followingIds = (followingRes.data || []).map((r) => r.following_id);
      const allIds = [...new Set([...followerIds, ...followingIds])];

      let profileMap = new Map();
      if (allIds.length) {
        const { data: profiles, error: pErr } = await supabase
          .from('profiles_v3').select('user_id, name, avatar_url, level, city, streak_count, best_streak')
          .in('user_id', allIds);
        if (pErr) throw pErr;
        profileMap = new Map((profiles || []).map((p) => [p.user_id, p]));
      }

      const hydrate = (rows) => rows.map((r) => ({
        ...r,
        profile: profileMap.get(r.follower_id) || profileMap.get(r.following_id) || null,
      }));

      return res.status(200).json({
        followers: hydrate(followersRes.data || []),
        following: hydrate(followingRes.data || []),
        follower_count: (followersRes.data || []).length,
        following_count: (followingRes.data || []).length,
        is_following: !!viewerRes.data,
      });
    }

    if (req.method === 'POST') {
      const { follower_id, following_id, follower_name } = req.body || {};
      if (!follower_id || !following_id) return res.status(400).json({ error: 'follower_id and following_id required' });
      if (follower_id === following_id) return res.status(400).json({ error: 'cannot follow yourself' });

      const { data: existing, error: findErr } = await supabase
        .from('follows').select('*').eq('follower_id', follower_id).eq('following_id', following_id).maybeSingle();
      if (findErr) throw findErr;
      if (existing) {
        return res.status(200).json({ ok: true, action: 'already' });
      }
      const { error: insErr } = await supabase.from('follows').insert({
        follower_id, following_id, follower_name: follower_name || 'MEMBER',
      });
      if (insErr) throw insErr;
      return res.status(201).json({ ok: true, action: 'followed' });
    }

    if (req.method === 'DELETE') {
      const { follower_id, following_id } = req.body || {};
      if (!follower_id || !following_id) return res.status(400).json({ error: 'follower_id and following_id required' });
      const { error } = await supabase.from('follows')
        .delete().eq('follower_id', follower_id).eq('following_id', following_id);
      if (error) throw error;
      return res.status(200).json({ ok: true, action: 'unfollowed' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('follows error', err);
    return res.status(500).json({ error: err.message });
  }
}

import supabase from './db-client.js';

const todayStr = () => new Date().toISOString().slice(0, 10);
const yesterdayStr = () => new Date(Date.now() - 86400000).toISOString().slice(0, 10);

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { user_id, viewer_id } = req.query;
      let q = supabase.from('snaps').select('*').order('created_at', { ascending: false }).limit(60);
      if (user_id) q = q.eq('user_id', user_id);
      const { data: snapRows, error } = await q;
      if (error) throw error;
      if (!snapRows || !snapRows.length) return res.status(200).json([]);

      const ids = snapRows.map((s) => s.id);
      const [respectsRes, commentsRes, myRespectsRes] = await Promise.all([
        supabase.from('snap_respects').select('snap_id, user_id, member_name, created_at').in('snap_id', ids),
        supabase.from('snap_comments').select('*').in('snap_id', ids).order('created_at', { ascending: true }),
        viewer_id
          ? supabase.from('snap_respects').select('snap_id').eq('user_id', viewer_id).in('snap_id', ids)
          : Promise.resolve({ data: [] }),
      ]);

      const respectsBy = new Map();
      for (const r of respectsRes.data || []) {
        if (!respectsBy.has(r.snap_id)) respectsBy.set(r.snap_id, []);
        respectsBy.get(r.snap_id).push({ user_id: r.user_id, member_name: r.member_name, created_at: r.created_at });
      }
      const commentsBy = new Map();
      for (const c of commentsRes.data || []) {
        if (!commentsBy.has(c.snap_id)) commentsBy.set(c.snap_id, []);
        commentsBy.get(c.snap_id).push(c);
      }
      const mine = new Set((myRespectsRes.data || []).map((r) => r.snap_id));

      const enriched = snapRows.map((s) => ({
        ...s,
        respect_count: respectsBy.get(s.id)?.length ?? s.fire_count ?? 0,
        comment_count: commentsBy.get(s.id)?.length ?? 0,
        respect_users: (respectsBy.get(s.id) || []).slice(-6).reverse(),
        comments: commentsBy.get(s.id) || [],
        respected_by_me: mine.has(s.id),
      }));
      return res.status(200).json(enriched);
    }

    if (req.method === 'POST') {
      const { user_id, member_name, caption, workout_type, fileBase64, contentType } = req.body || {};
      if (!user_id || !fileBase64) return res.status(400).json({ error: 'user_id and image required' });

      const { data: profile, error: pErr } = await supabase
        .from('profiles_v3').select('*').eq('user_id', user_id).maybeSingle();
      if (pErr) throw pErr;
      if (!profile) return res.status(400).json({ error: 'profile not found' });

      const buffer = Buffer.from(fileBase64, 'base64');
      const path = `${user_id}/${Date.now()}.jpg`;
      const { error: upErr } = await supabase.storage
        .from('snaps')
        .upload(path, buffer, { contentType: contentType || 'image/jpeg', upsert: true });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from('snaps').getPublicUrl(path);
      const image_url = urlData.publicUrl;

      // Streak counts only when the previous snap was exactly the prior calendar day.
      const today = todayStr();
      const yesterday = yesterdayStr();
      let streak = profile.streak_count || 0;
      let counted = false;
      if (profile.last_snap_date === today) {
        // already posted today, streak unchanged
      } else if (profile.last_snap_date === yesterday) {
        streak = streak + 1;
        counted = true;
      } else {
        streak = 1;
        counted = true;
      }
      const best = Math.max(streak, profile.best_streak || 0);
      const points = (profile.snap_points || 0) + (counted ? 25 : 10);

      const { data: snap, error: sErr } = await supabase
        .from('snaps')
        .insert({
          user_id,
          member_name: member_name || profile.name,
          image_url,
          caption: caption || '',
          workout_type: workout_type || 'TRAINING',
          snap_date: today,
          streak_at_post: streak,
          fire_count: 0,
          created_at: new Date().toISOString(),
        })
        .select().single();
      if (sErr) throw sErr;

      const { data: updated, error: uErr } = await supabase
        .from('profiles_v3')
        .update({ streak_count: streak, best_streak: best, last_snap_date: today, snap_points: points })
        .eq('user_id', user_id).select().single();
      if (uErr) throw uErr;

      return res.status(201).json({
        snap: { ...snap, respect_count: 0, comment_count: 0, respect_users: [], comments: [], respected_by_me: false },
        profile: updated,
        streak_increased: counted,
      });
    }

    if (req.method === 'PUT') {
      const { id, user_id, member_name, action } = req.body || {};
      if (!id || !user_id || !action) return res.status(400).json({ error: 'id, user_id, action required' });

      if (action === 'respect') {
        // Toggle: if a respect row exists for this (snap, user), remove it; else insert.
        const { data: existing } = await supabase
          .from('snap_respects').select('id').eq('snap_id', id).eq('user_id', user_id).maybeSingle();
        if (existing) {
          const { error: delErr } = await supabase.from('snap_respects').delete().eq('id', existing.id);
          if (delErr) throw delErr;
        } else {
          const { error: insErr } = await supabase.from('snap_respects')
            .insert({ snap_id: id, user_id, member_name: member_name || 'MEMBER' });
          if (insErr) throw insErr;
        }
        // Recompute the snap's denormalized fire_count for quick display.
        const { data: rows } = await supabase.from('snap_respects').select('id, user_id, member_name, created_at').eq('snap_id', id).order('created_at', { ascending: false });
        const { error: upErr } = await supabase.from('snaps').update({ fire_count: (rows || []).length }).eq('id', id);
        if (upErr) throw upErr;
        return res.status(200).json({
          respected_by_me: !existing,
          respect_count: (rows || []).length,
          respect_users: (rows || []).slice(0, 6),
        });
      }

      if (action === 'comment') {
        const body = (req.body?.body || '').toString().trim();
        if (!body) return res.status(400).json({ error: 'body required' });
        if (body.length > 240) return res.status(400).json({ error: 'comment too long (240 max)' });
        const { data: c, error: cErr } = await supabase.from('snap_comments').insert({
          snap_id: id, user_id, member_name: member_name || 'MEMBER', body,
        }).select().single();
        if (cErr) throw cErr;
        const { count } = await supabase.from('snap_comments').select('id', { count: 'exact', head: true }).eq('snap_id', id);
        return res.status(201).json({ comment: c, comment_count: count || 0 });
      }

      if (action === 'delete_comment') {
        const { comment_id } = req.body || {};
        if (!comment_id) return res.status(400).json({ error: 'comment_id required' });
        const { error: dErr } = await supabase.from('snap_comments').delete().eq('id', comment_id).eq('user_id', user_id);
        if (dErr) throw dErr;
        return res.status(200).json({ ok: true });
      }

      return res.status(400).json({ error: 'unknown action' });
    }

    if (req.method === 'DELETE') {
      const { id, user_id } = req.body || {};
      if (!id || !user_id) return res.status(400).json({ error: 'id and user_id required' });
      await supabase.from('snap_respects').delete().eq('snap_id', id);
      await supabase.from('snap_comments').delete().eq('snap_id', id);
      const { error } = await supabase.from('snaps').delete().eq('id', id).eq('user_id', user_id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('snaps error', err);
    return res.status(500).json({ error: err.message });
  }
}

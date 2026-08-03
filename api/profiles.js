import supabase from './db-client.js';

const TABLE = 'profiles_v3';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { id, user_id, admin } = req.query;
      if (id) {
        const { data, error } = await supabase.from(TABLE).select('*').eq('id', Number(id)).maybeSingle();
        if (error) throw error;
        return res.status(200).json(data);
      }
      if (user_id) {
        const { data, error } = await supabase.from(TABLE).select('*').eq('user_id', user_id).maybeSingle();
        if (error) throw error;
        return res.status(200).json(data);
      }
      let q = supabase.from(TABLE).select('*').order('streak_count', { ascending: false });
      if (admin === '1') q = q.order('joined_at', { ascending: false });
      const { data, error } = await q;
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const { user_id, email, name, is_admin } = req.body || {};
      if (!user_id) return res.status(400).json({ error: 'user_id required' });

      // 1. Try by user_id first
      const { data: byUid, error: e1 } = await supabase
        .from(TABLE).select('*').eq('user_id', user_id).maybeSingle();
      if (e1) throw e1;
      if (byUid) return res.status(200).json(byUid);

      // 2. Recovery: if a profile already exists for this email (e.g. user_id
      //    was rotated by a re-seed), claim it by updating user_id. This
      //    keeps the existing admin/streak/history intact.
      if (email) {
        const { data: byEmail, error: e2 } = await supabase
          .from(TABLE).select('*').eq('email', email).maybeSingle();
        if (e2) throw e2;
        if (byEmail) {
          const { data: claimed, error: e3 } = await supabase
            .from(TABLE).update({ user_id }).eq('id', byEmail.id).select().single();
          if (e3) throw e3;
          return res.status(200).json(claimed);
        }
      }

      const fallback = (email || 'new member').split('@')[0].replace(/[._-]/g, ' ');
      const insert = {
        user_id,
        email: email || null,
        name: (name || fallback).toUpperCase(),
        weight_kg: 72,
        height_cm: 172,
        age: 25,
        goal: 'MUSCLE GAIN',
        level: 'ROOKIE',
        membership: 'IRON',
        bio: 'Fresh on the floor. Chasing the first streak.',
        city: 'MUMBAI',
        streak_count: 0,
        best_streak: 0,
        snap_points: 0,
        last_snap_date: null,
        motivation: 'One day at a time. The streak is the proof.',
        avatar_url: null,
        is_admin: !!is_admin,
        joined_at: new Date().toISOString(),
      };
      const { data, error } = await supabase.from(TABLE).insert(insert).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const { user_id, id, ...fields } = req.body || {};
      const allowed = ['name', 'weight_kg', 'height_cm', 'age', 'goal', 'level', 'bio', 'city', 'membership', 'motivation', 'avatar_url', 'streak_count', 'best_streak', 'snap_points', 'is_admin'];
      const patch = {};
      for (const k of allowed) if (fields[k] !== undefined) patch[k] = fields[k];
      if (!Object.keys(patch).length) return res.status(400).json({ error: 'nothing to update' });

      let q = supabase.from(TABLE).update(patch);
      if (user_id) q = q.eq('user_id', user_id);
      else if (id) q = q.eq('id', Number(id));
      else return res.status(400).json({ error: 'user_id or id required' });
      const { data, error } = await q.select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const { user_id, id } = req.body || {};
      if (!user_id && !id) return res.status(400).json({ error: 'user_id or id required' });
      let q = supabase.from(TABLE).delete();
      if (user_id) q = q.eq('user_id', user_id);
      else q = q.eq('id', Number(id));
      const { error } = await q;
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('profiles error', err);
    return res.status(500).json({ error: err.message });
  }
}

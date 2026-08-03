import supabase from './db-client.js';

const ALLOWED = ['title', 'description', 'category', 'prize', 'prize_value', 'starts_on', 'ends_on', 'status', 'banner_url', 'rules', 'winner_name', 'winner_note'];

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
      const [{ data: comps, error: e1 }, { data: entries, error: e2 }] = await Promise.all([
        supabase.from('competitions').select('*').order('id', { ascending: true }),
        supabase.from('competition_entries').select('*').order('score', { ascending: false }),
      ]);
      if (e1) throw e1;
      if (e2) throw e2;
      const merged = (comps || []).map((c) => {
        const list = (entries || []).filter((e) => e.competition_id === c.id);
        return { ...c, entries: list, participants: list.length };
      });
      return res.status(200).json(merged);
    }

    if (req.method === 'POST') {
      const { competition_id, user_id, member_name } = req.body || {};
      if (competition_id && user_id) {
        // user joining
        const { data: existing, error: findErr } = await supabase
          .from('competition_entries').select('*')
          .eq('competition_id', competition_id).eq('user_id', user_id).maybeSingle();
        if (findErr) throw findErr;
        if (existing) return res.status(200).json(existing);
        const { data, error } = await supabase
          .from('competition_entries')
          .insert({ competition_id, user_id, member_name: member_name || 'MEMBER', score: 0, joined_at: new Date().toISOString() })
          .select().single();
        if (error) throw error;
        return res.status(201).json(data);
      }
      // admin creating a competition
      const patch = {};
      for (const k of ALLOWED) if (req.body?.[k] !== undefined) patch[k] = req.body[k];
      if (!patch.title) return res.status(400).json({ error: 'title required' });
      const { data, error } = await supabase.from('competitions').insert(patch).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const { id, ...rest } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });
      const patch = {};
      for (const k of ALLOWED) if (rest[k] !== undefined) patch[k] = rest[k];
      if (!Object.keys(patch).length) return res.status(400).json({ error: 'nothing to update' });
      const { data, error } = await supabase.from('competitions').update(patch).eq('id', Number(id)).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const { id, competition_id, user_id } = req.body || {};
      if (competition_id && user_id) {
        const { error } = await supabase.from('competition_entries').delete().eq('competition_id', competition_id).eq('user_id', user_id);
        if (error) throw error;
        return res.status(200).json({ ok: true, kind: 'entry_removed' });
      }
      if (!id) return res.status(400).json({ error: 'id or (competition_id, user_id) required' });
      // remove entries first, then competition
      await supabase.from('competition_entries').delete().eq('competition_id', Number(id));
      const { error } = await supabase.from('competitions').delete().eq('id', Number(id));
      if (error) throw error;
      return res.status(200).json({ ok: true, kind: 'competition_removed' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('competitions error', err);
    return res.status(500).json({ error: err.message });
  }
}

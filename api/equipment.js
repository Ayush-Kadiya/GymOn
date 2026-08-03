import supabase from './db-client.js';

const ALLOWED = ['name', 'category', 'muscle_group', 'description', 'image_url', 'quantity', 'status', 'difficulty', 'calories_per_hour'];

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
      const { category } = req.query;
      let q = supabase.from('equipment').select('*').order('id', { ascending: true });
      if (category && category !== 'ALL') q = q.eq('category', category);
      const { data, error } = await q;
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      const patch = {};
      for (const k of ALLOWED) if (body[k] !== undefined) patch[k] = body[k];
      if (!patch.name) return res.status(400).json({ error: 'name required' });
      const { data, error } = await supabase.from('equipment').insert(patch).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const { id, ...rest } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });
      const patch = {};
      for (const k of ALLOWED) if (rest[k] !== undefined) patch[k] = rest[k];
      if (!Object.keys(patch).length) return res.status(400).json({ error: 'nothing to update' });
      const { data, error } = await supabase.from('equipment').update(patch).eq('id', Number(id)).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const { id } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });
      const { error } = await supabase.from('equipment').delete().eq('id', Number(id));
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('equipment error', err);
    return res.status(500).json({ error: err.message });
  }
}

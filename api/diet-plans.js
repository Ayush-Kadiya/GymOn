import supabase from './db-client.js';

const ALLOWED = ['title', 'goal', 'min_weight', 'max_weight', 'calories', 'protein_g', 'carbs_g', 'fats_g', 'meals', 'tips', 'duration_weeks'];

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
      const { goal, weight } = req.query;
      let q = supabase.from('diet_plans').select('*').order('min_weight', { ascending: true });
      if (goal && goal !== 'ALL') q = q.eq('goal', goal);
      if (weight) {
        const w = Number(weight);
        q = q.lte('min_weight', w).gte('max_weight', w);
      }
      const { data, error } = await q;
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      const patch = {};
      for (const k of ALLOWED) if (body[k] !== undefined) patch[k] = body[k];
      if (!patch.title) return res.status(400).json({ error: 'title required' });
      if (patch.meals && !Array.isArray(patch.meals)) return res.status(400).json({ error: 'meals must be an array' });
      const { data, error } = await supabase.from('diet_plans').insert(patch).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const { id, ...rest } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });
      const patch = {};
      for (const k of ALLOWED) if (rest[k] !== undefined) patch[k] = rest[k];
      if (patch.meals && !Array.isArray(patch.meals)) return res.status(400).json({ error: 'meals must be an array' });
      if (!Object.keys(patch).length) return res.status(400).json({ error: 'nothing to update' });
      const { data, error } = await supabase.from('diet_plans').update(patch).eq('id', Number(id)).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const { id } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });
      const { error } = await supabase.from('diet_plans').delete().eq('id', Number(id));
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('diet-plans error', err);
    return res.status(500).json({ error: err.message });
  }
}

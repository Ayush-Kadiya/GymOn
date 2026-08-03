import supabase from './db-client.js';

const STOP = new Set(['the','a','an','is','are','do','i','me','my','to','for','of','and','in','on','how','what','can','should','you','it','with','best','get','be','at','that','this','if','or','was','have','has','will','when','which']);

function tokenize(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
}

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
      const { data, error } = await supabase
        .from('chat_knowledge').select('*').order('id', { ascending: true });
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      // Either: admin creating a knowledge row, OR user asking a question.
      const body = req.body || {};
      if (body.admin_create) {
        const { question, answer, keywords, category } = body;
        if (!question || !answer) return res.status(400).json({ error: 'question and answer required' });
        const { data, error } = await supabase.from('chat_knowledge').insert({
          question, answer, keywords: keywords || '', category: category || 'GENERAL',
        }).select().single();
        if (error) throw error;
        return res.status(201).json(data);
      }
      const { message } = body;
      if (!message || !String(message).trim()) return res.status(400).json({ error: 'message required' });

      const { data: kb, error } = await supabase.from('chat_knowledge').select('*');
      if (error) throw error;

      const tokens = tokenize(message);
      let best = null;
      let bestScore = 0;
      for (const row of kb || []) {
        const keys = String(row.keywords || '').toLowerCase().split(',').map((k) => k.trim()).filter(Boolean);
        const qTokens = tokenize(row.question);
        let score = 0;
        for (const t of tokens) {
          for (const k of keys) {
            if (k === t) score += 3;
            else if (k.includes(' ') && String(message).toLowerCase().includes(k)) score += 4;
            else if (k.startsWith(t) || t.startsWith(k)) score += 1.2;
          }
          if (qTokens.includes(t)) score += 1;
        }
        if (score > bestScore) { bestScore = score; best = row; }
      }

      const lower = String(message).toLowerCase();
      if (/\b(streak|leaderboard|top ten|top 10)\b/.test(lower) && bestScore < 6) {
        const { data: tops } = await supabase.from('profiles_v3').select('name, streak_count').order('streak_count', { ascending: false }).limit(3);
        const line = (tops || []).map((t, i) => `${i + 1}. ${t.name} — ${t.streak_count} days`).join('  |  ');
        return res.status(200).json({
          answer: `Current streak kings on the floor: ${line}. Post a gym selfie every single day on the SNAP STREAK page to climb. Miss one day and your streak resets to 1 — no mercy.`,
          category: 'STREAKS', source: 'LIVE DATA',
        });
      }
      if (/\b(competition|contest|prize|gift|arena)\b/.test(lower) && bestScore < 6) {
        const { data: comps } = await supabase.from('competitions').select('title, prize, status').eq('status', 'LIVE').limit(4);
        if (comps && comps.length) {
          const line = comps.map((c) => `${c.title} (win: ${c.prize})`).join(' • ');
          return res.status(200).json({
            answer: `Live in the ARENA right now: ${line}. Hit JOIN on the Arena page and your name is locked into the bracket.`,
            category: 'COMPETITIONS', source: 'LIVE DATA',
          });
        }
      }

      if (best && bestScore >= 2) {
        return res.status(200).json({ answer: best.answer, category: best.category, source: 'GYM BRAIN' });
      }

      const { data: sample } = await supabase.from('chat_knowledge').select('question').limit(60);
      const picks = (sample || []).sort(() => Math.random() - 0.5).slice(0, 3).map((s) => s.question);
      return res.status(200).json({
        answer: "I train on gym topics only — lifting, diet, equipment, streaks, competitions and membership. Rephrase it or try one of these:",
        suggestions: picks, category: 'UNKNOWN', source: 'GYM BRAIN',
      });
    }

    if (req.method === 'PUT') {
      const { id, ...rest } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });
      const allowed = ['question', 'answer', 'keywords', 'category'];
      const patch = {};
      for (const k of allowed) if (rest[k] !== undefined) patch[k] = rest[k];
      if (!Object.keys(patch).length) return res.status(400).json({ error: 'nothing to update' });
      const { data, error } = await supabase.from('chat_knowledge').update(patch).eq('id', Number(id)).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const { id } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });
      const { error } = await supabase.from('chat_knowledge').delete().eq('id', Number(id));
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('chat error', err);
    return res.status(500).json({ error: err.message });
  }
}

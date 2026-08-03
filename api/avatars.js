import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

    const { user_id, fileBase64, contentType, fileName } = req.body || {};
    if (!user_id || !fileBase64) return res.status(400).json({ error: 'user_id and fileBase64 required' });
    if (!contentType || !contentType.startsWith('image/')) return res.status(400).json({ error: 'only images allowed' });

    const buffer = Buffer.from(fileBase64, 'base64');
    if (buffer.byteLength > 5 * 1024 * 1024) return res.status(400).json({ error: 'image too large (5MB max)' });

    const ext = (contentType.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
    const path = `${user_id}/${Date.now()}.${ext}`;

    const { error: upErr } = await supabase.storage
      .from('avatars')
      .upload(path, buffer, { contentType, upsert: true });
    if (upErr) throw upErr;

    const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
    const publicUrl = urlData.publicUrl;

    const { data: updated, error: profErr } = await supabase
      .from('profiles_v3')
      .update({ avatar_url: publicUrl })
      .eq('user_id', user_id)
      .select()
      .single();
    if (profErr) throw profErr;

    return res.status(200).json({ avatar_url: publicUrl, profile: updated });
  } catch (err) {
    console.error('avatars error', err);
    return res.status(500).json({ error: err.message });
  }
}

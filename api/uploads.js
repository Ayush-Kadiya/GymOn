import supabase from './db-client.js';

const BUCKETS = ['uploads', 'gymon-uploads']; // try a few names; create one on the fly
const ALLOWED_BUCKETS = ['competition-banners', 'equipment-images', 'snap-images', 'uploads'];
const BUCKET_PREFIX = {
  arena: 'competition-banners',
  equipment: 'equipment-images',
  diet: 'equipment-images',
  snap: 'snap-images',
  misc: 'uploads',
};

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

async function ensureBucket(name) {
  // best-effort create; ignore errors (already exists)
  try {
    await supabase.storage.createBucket(name, { public: true });
  } catch (e) { /* noop */ }
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  try {
    const { kind, fileName, fileBase64, contentType, folder } = req.body || {};
    if (!fileBase64) return res.status(400).json({ error: 'fileBase64 required' });
    const bucket = BUCKET_PREFIX[kind] || 'uploads';
    await ensureBucket(bucket);

    const safeName = (fileName || `upload-${Date.now()}.jpg`)
      .replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${folder || 'misc'}/${Date.now()}-${safeName}`;

    const buffer = Buffer.from(fileBase64, 'base64');
    if (buffer.length > 10 * 1024 * 1024) {
      return res.status(400).json({ error: 'file too large (10MB max)' });
    }

    const { error: upErr } = await supabase.storage
      .from(bucket)
      .upload(path, buffer, { contentType: contentType || 'image/jpeg', upsert: true });
    if (upErr) throw upErr;

    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(path);
    return res.status(200).json({ url: urlData.publicUrl, bucket, path });
  } catch (err) {
    console.error('uploads error', err);
    return res.status(500).json({ error: err.message });
  }
}

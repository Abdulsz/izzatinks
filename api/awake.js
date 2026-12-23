// Runs once a day (see vercel.json). Supabase pauses free projects that nobody uses for a week.
const { url, key } = require('../photos.js');
module.exports = async (req, res) => {
  if (!url) return res.status(200).json({ ok: false });
  const r = await fetch(`${url}/rest/v1/photos?select=id&limit=1`, { headers: { apikey: key } }).catch(() => ({ ok: false }));
  res.setHeader('Cache-Control', 'no-store'); res.status(r.ok ? 200 : 502).json({ ok: r.ok });
};

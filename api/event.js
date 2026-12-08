// API de Conversões da Meta (servidor) para o site da Niima.
// Configure na Vercel: Settings > Environment Variables > META_CAPI_TOKEN
// (gerado no Gerenciador de Eventos do pixel Niima). Sem o token, nada é enviado.
const PIXEL_ID = process.env.META_PIXEL_ID || '1126377523572840';
const GRAPH = 'https://graph.facebook.com/v24.0';
const ALLOWED = ['PageView', 'ViewContent', 'Lead', 'Contact', 'InitiateCheckout'];

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const token = process.env.META_CAPI_TOKEN;
  if (!token) return res.status(200).json({ skipped: 'META_CAPI_TOKEN not set' });

  let b = req.body || {};
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  if (!ALLOWED.includes(b.event_name)) return res.status(400).json({ error: 'event' });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const data = [{
    event_name: b.event_name,
    event_time: Math.floor(Date.now() / 1000),
    event_id: b.event_id,
    action_source: 'website',
    event_source_url: b.url,
    user_data: {
      client_ip_address: ip || undefined,
      client_user_agent: req.headers['user-agent'],
      fbp: b.fbp || undefined,
      fbc: b.fbc || undefined
    },
    custom_data: b.custom_data || {}
  }];

  try {
    const r = await fetch(`${GRAPH}/${PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data })
    });
    const out = await r.json();
    return res.status(r.ok ? 200 : 502).json(out);
  } catch (e) {
    return res.status(502).json({ error: 'meta_unreachable' });
  }
};

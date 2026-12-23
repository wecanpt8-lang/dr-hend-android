// Cloudflare Worker: KV binding اسمه DATA و Secret اسمه SYNC_KEY
export default {
  async fetch(req, env) {
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization', 'Access-Control-Allow-Methods': 'GET, PUT' };
    const reply = (status, body = null) => new Response(body, { status, headers });
    if (req.method === 'OPTIONS') return reply(204);
    if (!env.SYNC_KEY || req.headers.get('Authorization') !== 'Bearer ' + env.SYNC_KEY) return reply(401);
    if (req.method === 'GET') { const d = await env.DATA.get('state'); return d ? reply(200, d) : reply(404); }
    if (req.method !== 'PUT') return reply(405);
    await env.DATA.put('state', await req.text());
    return reply(200);
  },
};

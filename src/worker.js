// Worker: phục vụ file tĩnh trong /public, và API bảng xếp hạng tại /api/scores (KV binding "KQ").
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });

async function scores(request, env) {
  if (!env.KQ) return json({ error: 'Chưa gắn KV KQ' }, 500);
  let b = [];
  try { b = JSON.parse(await env.KQ.get('board') || '[]'); } catch (e) {}
  if (request.method === 'POST') {
    const x = await request.json().catch(() => ({}));
    const name = String(x.name || '').trim().slice(0, 16), score = Math.floor(+x.score);
    if (!name || !(score > 0) || score > 7000) return json({ error: 'invalid' }, 400);
    const old = b.find(e => e.name === name);
    if (old) { if (score > old.score) { old.score = score; old.t = Date.now(); } }
    else b.push({ name, score, t: Date.now() });
    b.sort((a, c) => c.score - a.score); b = b.slice(0, 50);
    await env.KQ.put('board', JSON.stringify(b));
  }
  return json(b.slice(0, 20));
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === '/api/scores') return scores(request, env);
    return env.ASSETS.fetch(request);
  }
};

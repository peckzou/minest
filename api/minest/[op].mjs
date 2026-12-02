// Minest AI on Vercel: /api/minest/<op> — ai-chat, ai-chat-stream, ai-plan, ai-expand, ai-analyze,
// ai-diagnose, ai-board, ai-judge (44.7 voice quiz), ai-image (53.4: cartoon pictures, limited per instance), lk-extract (Living Knowledge: a source piece → a checked proposal),
// lk-ask (Living Knowledge: a question answered from the user's pages, every point cited), lk-compose (a page body drafted from its accepted claims), lk-link (pairs of pages → suggested links, each with its reason),
// lk-synthesize (the nodes the user picked → an Insight Card; a point with no citation is returned as a hypothesis),
// lk-terms (key terms of nodes, used on the device to pick the pairs worth judging),
// ai-imagineer (Dream Workshop: one sentence → an editable plan of an experience), ai-imagineer-edit (edits to the open work). Same logic as the Mac server (api/_minest/core.mjs).
// Every request must carry X-Minest-Token = MINEST_AI_TOKEN (the app), or a Google sign-in on the allowed list
// (X-Minest-Id-Token, see api/_minest/auth.mjs), so the API key behind it cannot be used by anyone else.
import { headers, handle, streamChat } from '../_minest/core.mjs';
import { authorize } from '../_minest/auth.mjs';

export const config = { runtime: 'nodejs' };
const imageLimits = new Map();
// Living Knowledge can now look for links by itself while its page is open (Slow Lane), so its calls are counted here too,
// whatever the app's own budget says: at most LK_LIMIT lk-* calls per caller in LK_WINDOW (per instance, like the pictures).
const lkLimits = new Map(), LK_LIMIT = Math.max(1, Number(process.env.MINEST_LK_CALLS_PER_10MIN || 60)), LK_WINDOW = 600000;

const send = (res, status, body) => {
  res.statusCode = status;
  Object.entries(headers).forEach(([k, v]) => res.setHeader(k, v));
  res.end(JSON.stringify(body));
};

export default async function handler(req, res) {
  if (req.query && req.query.op === 'rv-world') return (await import('../_rv-world/handler.mjs')).default(req, res);   // RV World's open-data proxy (no AI, no token)
  if (req.method === 'OPTIONS') { res.statusCode = 204; Object.entries(headers).forEach(([k, v]) => res.setHeader(k, v)); return res.end(); }
  if (req.method !== 'POST') return send(res, 405, { error: 'POST required' });
  const auth = await authorize(req, process.env.MINEST_AI_TOKEN);
  if (!auth.ok) return send(res, auth.status, { error: auth.error });
  const op = String((req.query && req.query.op) || '').replace(/[^a-z-]/g, '');
  if (op === 'ai-image') {   // pictures cost more than text: a small per-instance limit per caller
    const who = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim(), now = Date.now();
    const b = imageLimits.get(who) || { at: now, n: 0 }; if (now - b.at > 60000) { b.at = now; b.n = 0; }
    if (b.n >= 12) { res.setHeader('Retry-After', '60'); return send(res, 429, { error: 'Too many pictures at once — please wait a minute.' }); }
    b.n++; imageLimits.set(who, b); if (imageLimits.size > 500) imageLimits.clear();
  }
  if (/^lk-/.test(op)) {
    const who = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim(), now = Date.now();
    const b = lkLimits.get(who) || { at: now, n: 0 }; if (now - b.at > LK_WINDOW) { b.at = now; b.n = 0; }
    if (b.n >= LK_LIMIT) { res.setHeader('Retry-After', String(Math.ceil((b.at + LK_WINDOW - now) / 1000))); return send(res, 429, { error: 'Living Knowledge: too many AI calls in a short time — please wait a few minutes.' }); }
    b.n++; lkLimits.set(who, b); if (lkLimits.size > 2000) lkLimits.clear();
  }
  const input = req.body && typeof req.body === 'object' ? req.body : {};
  if (op === 'ai-chat-stream') {
    try { const r = await handle('/' + op, input); return await streamChat(res, input, r.__stream); }
    catch (error) { try { res.end('data: ' + JSON.stringify({ error: error.message }) + '\n\n'); } catch (e) {} return; }
  }
  // Long AI calls (40–80 s) can outlast the phone's idle timeout, so the reply starts at once and a
  // space goes out every 8 s until the JSON is ready (leading whitespace is valid JSON).
  // Errors therefore come back as 200 + { error } — the app checks for that.
  res.statusCode = 200;
  Object.entries(headers).forEach(([k, v]) => res.setHeader(k, v));
  res.write(' ');
  const beat = setInterval(() => { try { res.write(' '); } catch (e) {} }, 8000);
  try {
    const result = await handle('/' + op, input);
    clearInterval(beat); res.end(JSON.stringify(result));
  } catch (error) {
    clearInterval(beat); res.end(JSON.stringify({ error: error.message }));
  }
}

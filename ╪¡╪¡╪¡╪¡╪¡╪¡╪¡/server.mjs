// Zero Day server: serves the site and proxies chat to Google Gemini.
// The API key is read from the environment and never sent to the browser.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));
if (existsSync(join(ROOT, '.env'))) {
  for (const line of readFileSync(join(ROOT, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const PORT = Number(process.env.PORT || 3000);
const SYSTEM = 'You are Zero Day, a calm, precise AI assistant. Answer briefly and plainly. Reply in the language the user writes in.';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const hits = new Map();

function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function chat(req, res) {
  if (!KEY) return send(res, 500, { error: 'GEMINI_API_KEY is not set on the server' });
  const ip = req.socket.remoteAddress, now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60000);
  if (recent.length >= 20) return send(res, 429, { error: 'Too many questions, wait a minute' });
  hits.set(ip, [...recent, now]);
  let raw = '';
  for await (const c of req) { raw += c; if (raw.length > 100000) return send(res, 413, { error: 'Too large' }); }
  let msgs;
  try { msgs = JSON.parse(raw).messages; } catch { return send(res, 400, { error: 'Bad JSON' }); }
  if (!Array.isArray(msgs) || !msgs.length) return send(res, 400, { error: 'No messages' });
  const contents = msgs.slice(-20).map((m) => ({ role: m.role === 'model' ? 'model' : 'user', parts: [{ text: String(m.text || '').slice(0, 4000) }] }));
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents }),
    });
    const j = await r.json();
    if (!r.ok) return send(res, 502, { error: j.error?.message || 'Gemini error' });
    const reply = j.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
    if (!reply) return send(res, 502, { error: 'Gemini returned no text' });
    send(res, 200, { reply });
  } catch (e) { send(res, 502, { error: 'Could not reach Gemini' }); }
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname === '/api/chat') return chat(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Method not allowed' });
  let p = normalize(decodeURIComponent(url.pathname));
  if (p === '/' || p === '\\') p = '/index.html';
  const file = join(ROOT, p);
  const rel = file.slice(ROOT.length);
  if (!file.startsWith(ROOT) || /^[\\/](\.|server\.mjs|package|node_modules)/.test(rel) || rel.includes('/.')) return send(res, 404, 'Not found', 'text/plain');
  try { send(res, 200, await readFile(file), TYPES[extname(file)] || 'application/octet-stream'); }
  catch { send(res, 404, 'Not found', 'text/plain'); }
}).listen(PORT, () => console.log(`Zero Day on http://localhost:${PORT}  (model ${MODEL}, key ${KEY ? 'set' : 'MISSING'})`));

// War — the website's server (Cloudflare Pages Functions).
// Everything under /api lands here. It does four jobs:
//   accounts   POST /api/register, /api/login, /api/logout; GET /api/me
//   saves      GET/PUT /api/doc?path=…   (your own data/users/<you>/… only; feed/… is read-only)
//   AI         POST /api/claude          (Gemini or Claude; the key stays here, never in the browser)
//   news feed  POST /api/feed            (admin only: header x-admin-token)
// Bindings (set in the Cloudflare dashboard):
//   DB                 D1 database (schema.sql)
//   GEMINI_API_KEY     secret: Google Gemini answers (free tier available)   } set one of these;
//   ANTHROPIC_API_KEY  secret: Claude answers                                } Gemini wins if both are set
//   GEMINI_MODEL       optional, default gemini-3.1-flash-lite
//   CLAUDE_MODEL       optional, default claude-sonnet-5-5
//   DAILY_LIMIT        optional, AI calls per player per day, default 1500
//   EDITION            optional, keeps the classic and Citizens saves apart, default war
//   ADMIN_TOKEN        optional secret, needed only for /api/feed
//   ANTHROPIC_URL, GEMINI_URL  optional, for local testing against a mock

const enc = new TextEncoder();
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
const fail = (code, status = 400, message = code) => json({ error: { code, message } }, status);
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha256 = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const randomHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const edition = env => (env.EDITION || 'war').replace(/[^a-z0-9_-]/gi, '');
const MAX_DOC = 1_000_000; // a save chunk is ~190k characters

async function hashPassword(pw, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, key, 256));
}
function same(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

function cookie(req, name) { const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)')); return m ? m[1] : null; }
function sessionCookie(req, token, maxAge) {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `war_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}
async function currentUser(req, env) {
  const t = cookie(req, 'war_session'); if (!t) return null;
  const row = await env.DB.prepare('SELECT u.id, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires > ?').bind(await sha256(t), Date.now()).first();
  return row || null;
}
async function startSession(req, env, userId) {
  const token = randomHex(32); const days = 60;
  await env.DB.prepare('INSERT INTO sessions (token, user_id, expires) VALUES (?, ?, ?)').bind(await sha256(token), userId, Date.now() + days * 86400000).run();
  await env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(Date.now()).run();
  return sessionCookie(req, token, days * 86400);
}

async function body(req) { try { return await req.json(); } catch { return {}; } }
const validName = n => typeof n === 'string' && /^[A-Za-z0-9_.-]{3,24}$/.test(n);

async function register(req, env) {
  const { name, password } = await body(req);
  if (!validName(name)) return fail('bad_name', 400, 'Usernames are 3–24 letters, digits, . _ or -.');
  if (typeof password !== 'string' || password.length < 8 || password.length > 200) return fail('bad_password', 400, 'Passwords need at least 8 characters.');
  const taken = await env.DB.prepare('SELECT 1 FROM users WHERE lower(name) = lower(?)').bind(name).first();
  if (taken) return fail('name_taken', 409, 'That username is taken.');
  const id = randomHex(12), salt = randomHex(16);
  await env.DB.prepare('INSERT INTO users (id, name, salt, hash, created) VALUES (?, ?, ?, ?, ?)').bind(id, name, salt, await hashPassword(password, salt), Date.now()).run();
  return json({ id, name }, 200, { 'set-cookie': await startSession(req, env, id) });
}
async function login(req, env) {
  const { name, password } = await body(req);
  if (!validName(name) || typeof password !== 'string') return fail('bad_login', 401, 'Wrong username or password.');
  const u = await env.DB.prepare('SELECT id, name, salt, hash FROM users WHERE lower(name) = lower(?)').bind(name).first();
  if (!u || !same(await hashPassword(password, u.salt), u.hash)) return fail('bad_login', 401, 'Wrong username or password.');
  return json({ id: u.id, name: u.name }, 200, { 'set-cookie': await startSession(req, env, u.id) });
}
async function logout(req, env) {
  const t = cookie(req, 'war_session'); if (t) await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(await sha256(t)).run();
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie(req, '', 0) });
}

// Paths are the game's own: data/users/<uid>/… and feed/…
function docAccess(path, user) {
  if (typeof path !== 'string' || path.length > 200 || !/^[A-Za-z0-9_/.-]+$/.test(path) || path.includes('..')) return null;
  if (path.startsWith('feed/')) return 'read';
  if (user && path.startsWith(`data/users/${user.id}/`)) return 'write';
  return null;
}
async function doc(req, env, user) {
  if (!user) return fail('signed_out', 401, 'Sign in to use cloud saves.');
  const path = new URL(req.url).searchParams.get('path'); const access = docAccess(path, user);
  if (!access) return fail('forbidden', 403);
  const key = `${edition(env)}:${path}`;
  if (req.method === 'GET') {
    const row = await env.DB.prepare('SELECT data FROM docs WHERE path = ?').bind(key).first();
    return json(row ? { exists: true, data: JSON.parse(row.data) } : { exists: false });
  }
  if (req.method === 'PUT') {
    if (access !== 'write') return fail('forbidden', 403);
    const text = await req.text(); if (text.length > MAX_DOC) return fail('too_large', 413);
    try { const v = JSON.parse(text); if (!v || typeof v !== 'object' || Array.isArray(v)) throw 0; } catch { return fail('bad_json'); }
    await env.DB.prepare('INSERT INTO docs (path, data, updated) VALUES (?, ?, ?) ON CONFLICT(path) DO UPDATE SET data = excluded.data, updated = excluded.updated').bind(key, text, Date.now()).run();
    return json({ ok: true });
  }
  return fail('method', 405);
}

function extractJson(text) {
  const t = String(text || '').trim();
  try { return JSON.parse(t); } catch { }
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/); if (fence) try { return JSON.parse(fence[1]); } catch { }
  const starts = [t.indexOf('{'), t.indexOf('[')].filter(i => i >= 0); if (!starts.length) return null;
  const s = Math.min(...starts), e = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  try { return JSON.parse(t.slice(s, e + 1)); } catch { return null; }
}
const SYSTEM = 'You are the AI inside the browser strategy game War. Reply with valid JSON only: no prose, no code fences.';
// Meetings support OpenAI and Gemini. Retain the older route for preexisting chat clients.
const provider = env => env.OPENAI_API_KEY ? 'openai' : env.GEMINI_API_KEY ? 'gemini' : env.ANTHROPIC_API_KEY ? 'claude' : null;
async function askOpenAI(env,prompt,maxTokens) {
  const r=await fetch('https://api.openai.com/v1/chat/completions',{
    method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+env.OPENAI_API_KEY},
    body:JSON.stringify({model:env.OPENAI_MODEL||'gpt-4.1-mini',max_completion_tokens:maxTokens,
      response_format:{type:'json_object'},messages:[{role:'system',content:SYSTEM},{role:'user',content:prompt}]})
  });
  if(!r.ok)return {status:r.status};
  return {text:(await r.json()).choices?.[0]?.message?.content};
}
async function askGemini(env, prompt, maxTokens) {
  const model = env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
  const r = await fetch(env.GEMINI_URL || `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', maxOutputTokens: maxTokens },
    }),
  });
  if (!r.ok) return { status: r.status };
  const out = await r.json();
  return { text: (out.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('') };
}
async function askClaude(env, prompt, maxTokens) {
  const r = await fetch(env.ANTHROPIC_URL || 'https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: env.CLAUDE_MODEL || 'claude-sonnet-5-5', max_tokens: maxTokens, system: SYSTEM, messages: [{ role: 'user', content: prompt }] }),
  });
  if (!r.ok) return { status: r.status };
  const out = await r.json();
  return { text: (out.content || []).filter(b => b.type === 'text').map(b => b.text).join('') };
}
async function modelReply(req, env, user, conference=false) {
  if (!user) return fail('signed_out', 401, 'Sign in to use the AI.');
  const who = provider(env); if (!who) return fail('sampling_disabled', 503, 'No AI key is set up on this server.');
  const { prompt, max_tokens, meeting } = await body(req);
  if((conference||meeting) && who==='claude')return fail('meeting_provider_unavailable',503);
  if (typeof prompt !== 'string' || !prompt || prompt.length > 60000) return fail('bad_prompt');
  const day = new Date().toISOString().slice(0, 10), limit = +env.DAILY_LIMIT || 1500; // the AI leaders' reviews use most of these (strategist.js); Google's own free quota may stop us sooner
  const used = await env.DB.prepare('INSERT INTO usage (user_id, day, n) VALUES (?, ?, 1) ON CONFLICT(user_id, day) DO UPDATE SET n = n + 1 RETURNING n').bind(user.id, day).first();
  if (used && used.n > limit) return fail('rate_limited', 429, `Daily AI limit of ${limit} reached; the game uses its built-in AI until tomorrow.`);
  const maxTokens = Math.min(+max_tokens || 2000, 8000); // a strategic review answers for eight governments at once
  const res = who==='openai' ? await askOpenAI(env,prompt,maxTokens) : who === 'gemini' ? await askGemini(env, prompt, maxTokens) : await askClaude(env, prompt, maxTokens);
  // A full free quota upstream behaves like the daily limit: the game falls back to its built-in AI.
  if (res.status === 429) return fail('rate_limited', 429, 'The AI is busy or out of free quota; the game uses its built-in AI for now.');
  if (res.status) return fail('upstream', 502, `AI request failed (${res.status}).`);
  const parsed = extractJson(res.text); if (parsed === null) return fail('bad_output', 502, 'The AI did not return JSON.');
  return json({ json: parsed });
}

async function feed(req, env) {
  if (!env.ADMIN_TOKEN || !same(req.headers.get('x-admin-token') || '', env.ADMIN_TOKEN)) return fail('forbidden', 403);
  // New stories are merged with the ones already there (same id replaces); the newest 60 are kept.
  const { items, replace } = await body(req); if (!Array.isArray(items)) return fail('bad_feed');
  const key = `${edition(env)}:feed/realworld`; let old = [];
  if (!replace) try { const row = await env.DB.prepare('SELECT data FROM docs WHERE path = ?').bind(key).first(); if (row) old = JSON.parse(JSON.parse(row.data).j).items || []; } catch { }
  const byId = new Map(); for (const it of [...old, ...items]) if (it && typeof it === 'object' && it.id) byId.set(String(it.id), it);
  const all = [...byId.values()].sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 60);
  const doc = JSON.stringify({ j: JSON.stringify({ updated: Date.now(), items: all }) });
  await env.DB.prepare('INSERT INTO docs (path, data, updated) VALUES (?, ?, ?) ON CONFLICT(path) DO UPDATE SET data = excluded.data, updated = excluded.updated').bind(key, doc, Date.now()).run();
  return json({ ok: true, items: all.length });
}

// The tables are created on first use, so setting up the database needs no extra step (schema.sql is the same SQL).
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS docs (path TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS usage (user_id TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (user_id, day))`,
];
let ready = null;
const ensureTables = env => ready ||= env.DB.batch(SCHEMA.map(q => env.DB.prepare(q))).catch(e => { ready = null; throw e; });

export async function onRequest({ request: req, env, params }) {
  if (!env.DB) return fail('no_database', 503, 'The DB binding is missing: see DEPLOY.md.');
  const route = (params.path || []).join('/'), m = req.method;
  // Writes must come from this site (stops other pages using a signed-in visitor's cookie).
  if (m !== 'GET') { const o = req.headers.get('origin'); if (o && o !== new URL(req.url).origin) return fail('bad_origin', 403); }
  try {
    await ensureTables(env);
    if (route === 'health') return json({ ok: true, edition: edition(env), claude: !!provider(env), ai: provider(env) });
    if (route === 'register' && m === 'POST') return await register(req, env);
    if (route === 'login' && m === 'POST') return await login(req, env);
    if (route === 'logout' && m === 'POST') return await logout(req, env);
    if (route === 'feed' && m === 'POST') return await feed(req, env);
    const user = await currentUser(req, env);
    if (route === 'me') return json(user ? { id: user.id, name: user.name, claude: !!provider(env), ai: provider(env) } : { id: null });
    if (route === 'doc') return await doc(req, env, user);
    if (route === 'meeting' && m === 'POST') return await modelReply(req, env, user,true);
    if (route === 'claude' && m === 'POST') return await modelReply(req, env, user);
    return fail('not_found', 404);
  } catch (e) { return fail('server', 500, String(e && e.message || e).slice(0, 200)); }
}

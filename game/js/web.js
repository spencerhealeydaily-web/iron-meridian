// Website mode. When War runs on its own site (Cloudflare Pages, see DEPLOY.md) there is no
// window.claude, so this module provides the same three capabilities the game already uses,
// backed by the site's /api: user (your account), db (cloud saves) and sample (Claude, with the
// API key kept on the server). Elsewhere (Claude artifact, GitHub Pages, a local file, the test
// server) it does nothing and the game runs as before with browser saves and built-in AI.

const local = ['localhost', '127.0.0.1', ''].includes(location.hostname) || location.hostname.endsWith('github.io') || location.protocol === 'file:';
const forced = new URLSearchParams(location.search).has('api');
export const web = { on: false, me: null, claude: false };

async function api(path, opts = {}) {
  const r = await fetch('/api/' + path, { credentials: 'same-origin', ...opts, headers: { 'content-type': 'application/json', ...(opts.headers || {}) } });
  let b = null; try { b = await r.json(); } catch { }
  if (!r.ok) { const e = new Error(b?.error?.message || `HTTP ${r.status}`); e.code = b?.error?.code || 'http_' + r.status; e.status = r.status; throw e; }
  return b;
}

const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

if (!window.claude && (forced || !local)) {
  try {
    const me = await timeout(api('me'), 5000);
    web.on = true; web.me = me?.id ? me : null; web.claude = !!me?.claude;
  } catch { /* no server here: stay offline */ }
}

// what the game shows about the site's AI: signed out, the leaders run on built-in rules
window.__warWeb = { on: web.on, signedIn: !!web.me, ai: web.claude, provider:web.me?.ai };
if (web.on && web.me) {
  const db = {
    doc(path) {
      const q = 'doc?path=' + encodeURIComponent(path);
      return {
        async get() { const r = await api(q); return { exists: !!r.exists, data: () => r.data }; },
        async set(obj) { await api(q, { method: 'PUT', body: JSON.stringify(obj) }); },
      };
    },
  };
  const sample = { async json(prompt, opts = {}) { const r = await api('claude', { method: 'POST', body: JSON.stringify({ prompt, max_tokens: opts.max_tokens }) }); return r.json; } };
  const user = { id: async () => web.me.id, name: async () => web.me.name };
  const caps = { db, user, ...(web.claude ? { sample } : {}) };
  window.claude = { site: true, async use(name) { if (caps[name]) return caps[name]; const e = new Error(name + ' is not available'); e.code = 'not_granted'; throw e; } };
}

// ---- Account button and sign-in box ----
function accountUI() {
  const css = document.createElement('style');
  css.textContent = `#acct{position:fixed;left:10px;bottom:10px;z-index:9000;font:600 12px/1 var(--ui-font,system-ui);background:rgba(20,24,30,.88);color:#e8e2cf;border:1px solid #6b5f3f;border-radius:6px;padding:7px 10px;cursor:pointer}
#acct:hover{border-color:#c9a94e}
#acct.mini{bottom:48px;padding:6px 8px;border-radius:50%;opacity:.8}
#acctBox{position:fixed;inset:0;z-index:9001;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center}
#acctBox form{background:#1d222a;color:#e8e2cf;border:1px solid #6b5f3f;border-radius:8px;padding:20px 22px;width:300px;font:14px system-ui;display:flex;flex-direction:column;gap:10px}
#acctBox h3{margin:0 0 4px;font-size:16px;letter-spacing:.04em}#acctBox p{margin:0;font-size:12px;color:#b8b09a;line-height:1.4}
#acctBox input{padding:8px;border-radius:4px;border:1px solid #555;background:#11151a;color:#fff;font-size:14px}
#acctBox .row{display:flex;gap:8px}#acctBox button{flex:1;padding:8px;border-radius:4px;border:1px solid #6b5f3f;background:#2c3440;color:#e8e2cf;cursor:pointer;font-weight:600}
#acctBox button.pri{background:#8a6d1f;border-color:#c9a94e;color:#fff}#acctBox .err{color:#ff8a7a;min-height:1em}`;
  document.head.appendChild(css);
  const b = document.createElement('button'); b.id = 'acct'; b.type = 'button';
  b.textContent = web.me ? `☁ ${web.me.name} · sign out` : '☁ Sign in to save online';
  b.title = web.me ? 'Your worlds are saved to your account' : 'Without an account, worlds are saved in this browser only';
  b.onclick = () => web.me ? signOut() : openBox();
  document.body.appendChild(b);
  // full label on the start screen; a small cloud while playing, clear of the news ticker
  const full = b.textContent;
  setInterval(() => { const onStart = !!document.querySelector('#modal:not(.hidden) .start') || !window.__im?.G; b.classList.toggle('mini', !onStart); b.textContent = onStart ? full : '☁'; }, 700);
}
async function signOut() {
  if (!confirm('Sign out? Your worlds stay saved in your account.')) return;
  try { await api('logout', { method: 'POST', body: '{}' }); } catch { }
  location.reload();
}
function openBox() {
  const wrap = document.createElement('div'); wrap.id = 'acctBox';
  wrap.innerHTML = `<form><h3>WAR · ACCOUNT</h3><p>Sign in and your worlds are saved online, so they keep going on any device.</p>
<input name="name" autocomplete="username" placeholder="Username" required minlength="3" maxlength="24">
<input name="password" type="password" autocomplete="current-password" placeholder="Password (8+ characters)" required minlength="8">
<div class="err"></div><div class="row"><button class="pri" value="login">Sign in</button><button value="register">Create account</button></div>
<div class="row"><button type="button" value="cancel">Play as guest</button></div></form>`;
  const f = wrap.querySelector('form'), field = n => f.elements.namedItem(n), err = wrap.querySelector('.err'); let mode = 'login';
  f.querySelectorAll('button[value]').forEach(x => x.addEventListener('click', () => { mode = x.value; }));
  wrap.querySelector('button[value=cancel]').onclick = () => wrap.remove();
  wrap.addEventListener('mousedown', e => { if (e.target === wrap) wrap.remove(); });
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    const body = JSON.stringify({ name: field('name').value.trim(), password: field('password').value });
    try { await api(mode === 'register' ? 'register' : 'login', { method: 'POST', body }); location.reload(); }
    catch (x) { err.textContent = x.message; }
  };
  document.body.appendChild(wrap); field('name').focus();
}
if (web.on) { if (document.body) accountUI(); else addEventListener('DOMContentLoaded', accountUI); }

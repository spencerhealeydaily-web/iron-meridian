// Send real-world news stories to the website's feed (DESIGN.md "Real-world news" has the item format).
//   ADMIN_TOKEN=… node tools/push_feed.mjs https://your-site.pages.dev stories.json [--replace]
// stories.json is an array of items, or { items: [...] }. Stories merge with the feed by id unless --replace.
import { readFileSync } from 'node:fs';
const [site, file] = process.argv.slice(2); const replace = process.argv.includes('--replace');
if (!site || !file || !process.env.ADMIN_TOKEN) { console.error('usage: ADMIN_TOKEN=… node tools/push_feed.mjs <site url> <stories.json> [--replace]'); process.exit(1); }
const raw = JSON.parse(readFileSync(file, 'utf8')); const items = Array.isArray(raw) ? raw : raw.items;
const r = await fetch(new URL('/api/feed', site), { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': process.env.ADMIN_TOKEN }, body: JSON.stringify({ items, replace }) });
console.log(r.status, await r.text()); process.exit(r.ok ? 0 : 1);

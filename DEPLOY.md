# Put War online

**Live:** https://iron-meridian-2jw.pages.dev (Cloudflare Pages project `iron-meridian`, D1 `war-db`, Gemini free tier).

War can run as its own website. Players get accounts, their worlds are saved on the server (so a world keeps going for months, on any device), and foreign leaders answer through an AI using **your** API key: Google Gemini (has a free tier) or Claude. The key stays on the server: no player ever sees it.

It runs on **Cloudflare Pages**. The whole thing can run for $0: Cloudflare's free plan covers the site, accounts and saves, and Gemini's free tier covers the AI. Setup takes about 15 minutes in the browser. You don't need to install anything.

| Piece | What it is |
|---|---|
| `game/` | The game itself (static files) |
| `functions/api/[[path]].js` | The server: accounts, cloud saves, the Claude proxy, the news feed |
| `schema.sql` | The database tables |
| `game/js/web.js` | Connects the game to the server. It does nothing in the Claude artifact or on GitHub Pages |

## 1. Get an AI key

**Free: Google Gemini (recommended to start)**

1. Go to **aistudio.google.com**, sign in with a Google account, and open **Get API key → Create API key**.
2. Don't add billing if you want it to stay free. The free tier has daily caps per project (AI Studio shows them). When the cap is reached, the game quietly uses its built-in AI until the next day.
3. Note: Google may use free-tier requests to improve its products. Paid tiers don't.

**Paid: Claude**: at **console.anthropic.com**, add billing, create a key under **API Keys**, and set a monthly spend limit.

You only need one. If both are set, Gemini is used.

## 2. Create a Cloudflare account

Go to **dash.cloudflare.com** and sign up (free).

## 3. Create the database

1. In the left menu, open **Storage & Databases → D1 SQL Database → Create**.
2. Name the database `war-db`, then create it. That's all: the site creates its tables itself the first time it runs.

## 4. Create the website from your GitHub repo

1. Open **Workers & Pages → Create**, then choose the **Pages** tab and **Connect to Git**. If the screen only offers Workers, look for the "Pages" link.
2. Allow Cloudflare to see your GitHub account, then pick the `iron-meridian` repo.
3. Use these settings:
   - **Project name:** `war` (your address becomes `war.pages.dev`, or a variant if that name is taken)
   - **Production branch:** `main`
   - **Framework preset:** None
   - **Build command:** leave empty
   - **Build output directory:** `game`
4. Press **Save and Deploy**.

## 5. Connect the database and the key

In the new project, open **Settings**:

1. **Bindings → Add → D1 database.** Set the variable name to `DB` and the database to `war-db`.
2. **Variables and Secrets → Add.**
   - Add `GEMINI_API_KEY` (or `ANTHROPIC_API_KEY` for Claude), set the type to **Secret**, and paste your key as the value.
   - Optional extras:

| Name | Type | What it does |
|---|---|---|
| `DAILY_LIMIT` | Text | AI calls per player per day. Default `1500` (the AI leaders use most of them); above it, the game uses its built-in AI until tomorrow |
| `GEMINI_MODEL` | Text | Which Gemini model. Default `gemini-3.1-flash-lite` (light and fast); `gemini-3.5-flash` is smarter. Check AI Studio for each model's free daily cap |
| `CLAUDE_MODEL` | Text | Which Claude model, if you use Claude. Default `claude-sonnet-5-5` |
| `ADMIN_TOKEN` | Secret | Any long random password. Needed only to send real-world news (step 8) |

3. Open **Deployments**, then on the latest one press **⋯ → Retry deployment**. Settings take effect on the next deploy.

## 6. Play

Open `https://war.pages.dev` (your project's address).

- The **☁ Sign in to save online** button sits in the bottom-left corner. Create an account there. From then on your worlds save to the server every 90 seconds and whenever you leave the page.
- To keep playing on another device, sign in there with the same account.
- Without an account, the game still works, but worlds save in that browser only.
- **To bring a world from the Claude artifact:** in the artifact, open **Menu → Saved worlds → Copy save code**. On the website, sign in, open the same menu, press **Load save code** and paste the code.

From now on, every push to `main` redeploys the site within a minute or two.

## 7. Optional extras

- **Your own domain:** in the project, open **Custom domains → Set up a domain**.
- **The Citizens edition as a second site:**
  1. Repeat step 4 with project name `war-citizens` and production branch `citizens`.
  2. Repeat step 5 with the same `war-db` database.
  3. Add one more text variable: `EDITION` = `citizens`. This keeps the two editions' saves apart.

## 8. Real-world news

The game reads stories from the site's news feed every 15 minutes. To send stories, run the following from any computer with Node (`stories.json` uses the item format in `game/js/realnews.js`):

```bash
ADMIN_TOKEN=your-admin-token node tools/push_feed.mjs https://war.pages.dev stories.json
```

New stories merge with the existing ones by id. The newest 60 are kept.

## What it costs

**Nothing, with Cloudflare's free plan and Gemini's free tier.** No server to rent: Cloudflare runs the site and stores the saves.

- **Cloudflare, free plan:**
  - the game's files are served free and without limit;
  - 100,000 server requests a day, and 100,000 database writes a day (5 GB of storage);
  - one player playing nonstop uses about 3,000 writes a day, so roughly 30 players can play all day. If you ever pass that, the Workers Paid plan is $5/month; until then saves past the cap fail for the rest of the day (UTC) and the game keeps a copy in the browser.
- **Gemini free tier:** $0, within Google's daily caps.
- **Claude** (if you choose it instead): pay per call, capped by `DAILY_LIMIT` and your spend limit.

## Security notes

- **Passwords:** stored as salted PBKDF2 hashes. Sessions last 60 days in an HttpOnly cookie.
- **Saves:** a player can read and write only their own saves. Everyone can read the news feed; only someone with `ADMIN_TOKEN` can change it.
- **Cross-site requests:** writes from other websites are refused.
- **Losing your password:** there is no reset yet. Ask the site owner, who can delete the account row in D1 so you can register again.

## Test it on your machine (for development)

```bash
npm i -g wrangler
python3 tests/web/mock_claude.py &                     # a stand-in for Gemini and Claude, so tests cost nothing
printf 'GEMINI_API_KEY=test-key\nGEMINI_URL=http://127.0.0.1:8799/v1beta/models/m:generateContent\nADMIN_TOKEN=dev\n' > .dev.vars   # never commit this file
wrangler pages dev game --d1 DB=war-local --port 8788
# in another terminal, once: create the tables in the local database
#   (needs a wrangler.toml with a [[d1_databases]] binding DB, database_id "war-local")
wrangler d1 execute DB --local --file=schema.sql
python3 tests/web/site.py http://localhost:8788/?api   # sign up, save, sign in elsewhere, reload from cloud
```

On `localhost`, add `?api` to the address so the game looks for the server. On a real domain it does that by itself.

### City Fronts meetings

Room conversations work offline with local campaign rules. For model-generated replies, configure the Pages environment with the existing D1 database and an OPENAI_API_KEY secret. OPENAI_MODEL defaults to gpt-4.1-mini. Gemini is also supported. Signed-in players see the provider before sending a question. The meeting endpoint uses the account quota. Cloud replies can only supply dialogue. The defense review uses fixed local rules, and the browser may use its own online speech recognition service. Never put a provider key in a client file.

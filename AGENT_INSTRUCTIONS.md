# Standing instructions for scheduled work sessions

You are continuing development of **War** (formerly Iron Meridian), a browser grand-strategy game. Each
session starts fresh. Everything you know comes from this repo, so read and update these
files every session.

## Every session

0. **Check the lock.** Sessions start every hour, so an earlier one may still be running.
   - If `LOCK` exists on `main` and its timestamp is less than 100 minutes old, stop
     immediately and report "previous session still running".
   - Otherwise write `LOCK` with the current UTC time and a one-line task name, then
     commit and push it.
   - Delete `LOCK` in your final commit, including when you stop early with work
     unfinished.
1. **Get the code.** Clone this repo (or read it through the GitHub connector). Read
   `DESIGN.md`, `ROADMAP.md`, `PROGRESS.md`, and `FEEDBACK.md`.
2. **Pick work.**
   - Unaddressed items in FEEDBACK.md come first.
   - Otherwise take the first `[ ]` or `[~]` item in ROADMAP.md.
   - The player asked for continuous work until the roadmap is complete, so CHECKPOINTs
     do not block. When you reach one: publish, add a "playtest suggested" note to
     FEEDBACK.md, mark it `[x]`, and continue with the next item.
   - When every item is `[x]`, write "ROADMAP COMPLETE" in PROGRESS.md and report it.
     Ongoing items do not count toward completion.
3. **Rebuild map data if needed.** `game/data/world.json` and `game/data/relief.jpg` are generated, and committed
   so the website (DEPLOY.md) can serve them straight from the repo. Commit them again whenever you rebuild them.
   To regenerate:
   `bash tools/fetch_data.sh && (cd tools && npm i) && bash tools/build_data.sh`.
   The published artifact already holds world.json and relief.jpg. Re-publish them only
   if you change the map or relief pipeline.
4. **Build the item.** Keep `game/js/sim.js`, `state.js`, `ai.js`, and `data.js` free of
   DOM code so they run in Node.
5. **Test.**
   - `node tests/sim.test.mjs 60 USA` and `node tests/sim.test.mjs 30 HTI` must print
     ALL OK (Haiti losing a test war is expected).
   - Add assertions for what you built.
   - Run `bash tests/ui/run_all.sh` (headless Chromium checks for movement, counters,
     map visuals, battles, sound, and pan/zoom frame times). Each prints `ERRORS [...]`, which
     must be empty apart from the Google Fonts load failure in sandboxed sessions.
   - For UI changes, load the page in headless Chromium (Python Playwright). Serve with
     `cd game && python3 -m http.server 8765`, take screenshots, and check for page
     errors. `window.__im` exposes `{G, map, ui}` for debugging.
6. **Publish the game.**
   - Artifact slug: `5fc3542b-1122-4605-90cf-b8348b5065b1`.
   - Call `list_files` (or `get_artifact`) for the live version.
   - Publish changed files with `publish_files`, using `mode: "patch"` and
     `base_version` = the live version, with paths like `index.html` and `js/sim.js`.
   - Capabilities `db`, `user`, and `sample` are already declared. Don't redeclare them
     unless you add a new capability.
   - Never break save compatibility. If the state shape changes, bump `VERSION` in
     data.js and add a migration in main.js (`readSave`).
   - If no artifact publishing tool is available in your session, skip publishing, note
     "publish pending" in PROGRESS.md, and say so in your report. The next session that
     has the tool publishes every changed file.
7. **Record progress.**
   - Mark the roadmap item `[x]`, or `[~]` with notes.
   - Append a dated entry to PROGRESS.md: what changed, what's next, and any problems.
   - Commit and push to `main`.
8. **Report.** Finish with a short summary for the player: what's new and what to try in
   the game.

## Rules

- **Size.** One roadmap item per session, unless items are tiny. A smaller finished task
  beats a big broken one. If you run out of room, leave the game working, mark `[~]`, and
  explain in PROGRESS.md.
- **Testing.** Never publish a version that fails the sim test or throws page errors.
- **Claude calls.** In-game Claude calls (`sample`) must only start from a player action
  (a click), never from timers or loops. That is a platform rule.
- **Saves.** Database documents are capped at 256 KiB. Saves are chunked; keep it that
  way.
- **Tone.** Real countries are portrayed neutrally. Personas are game flavor, not claims
  about real leaders.

## Two editions (since 2026-12-07)

- **War**, the classic game, lives on branch `main` and is published to artifact
  `5fc3542b-1122-4605-90cf-b8348b5065b1`. Core fixes, balance and the nation game go here.
- **War: Citizens** lives on branch `citizens` and is published to artifact
  `f776cd15-4346-4d73-810e-9dc788a4be0e`. It is the classic game plus the Citizens layer
  (CITIZENS.md, ROADMAP Phases 8–15).
- **Merging:** merge `main` into `citizens` after every change to the classic game, so the
  edition keeps building on top of it. Never merge `citizens` into `main`.
- **Data:** each artifact has its own database, so saves and the real-world news feed
  (`feed/realworld`) are separate. Anything that writes the feed writes both.

## Website
War also runs as its own website on Cloudflare Pages (DEPLOY.md): `functions/api/[[path]].js` is the server
(accounts, cloud saves, the Claude proxy, the news feed), `schema.sql` its database, and `game/js/web.js`
gives the game the same `window.claude` capabilities (`user`, `db`, `sample`) on top of `/api`. The game code
does not know which host it is on. Each push to `main` (or `citizens`) redeploys that edition's site.
Test the site with `tests/web/site.py` against `wrangler pages dev` (DEPLOY.md, "Test it on your machine").

# Standing instructions for scheduled work sessions

You are continuing development of **Iron Meridian**, a browser grand-strategy game. Each
session starts fresh. Everything you know comes from this repo, so read and update these
files every session.

## Every session

1. **Get the code.** Clone this repo (or read it through the GitHub connector). Read
   `DESIGN.md`, `ROADMAP.md`, `PROGRESS.md`, and `FEEDBACK.md`.
2. **Pick work.**
   - Unaddressed items in FEEDBACK.md come first.
   - Otherwise take the first `[ ]` or `[~]` item in ROADMAP.md.
   - If it's a **CHECKPOINT** that hasn't been answered in FEEDBACK.md, do not start the
     next phase. Do bug fixes, polish, or balance from "Ongoing" instead, and say you're
     waiting on a playtest.
3. **Rebuild map data if needed.** `game/data/world.json` is generated and not committed.
   To run the sim test locally, regenerate it:
   `bash tools/fetch_data.sh && (cd tools && npm i && node build_map.mjs ../data_dl/prov.topo.json ../data_dl/a0.geojson ../data_dl/places.geojson ../game/data/world.json)`.
   The published artifact already holds world.json. Re-publish it only if you change the
   map pipeline.
4. **Build the item.** Keep `game/js/sim.js`, `state.js`, `ai.js`, and `data.js` free of
   DOM code so they run in Node.
5. **Test.**
   - `node tests/sim.test.mjs 60 USA` and `node tests/sim.test.mjs 30 HTI` must print
     ALL OK (Haiti losing a test war is expected).
   - Add assertions for what you built.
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

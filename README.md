# War: Citizens edition

This is the **citizens** branch: the classic game (branch `main`) plus the Citizens layer from
CITIZENS.md, where you play people inside countries as well as governments. It is published as its
own artifact, so the classic game stays intact. Merge `main` into this branch regularly so core fixes flow
through.


A real-time, never-ending grand strategy game on a real present-day world map. Play as any
of 186 real nations. You can conquer, trade, threaten, or keep the peace. Foreign leaders
answer your diplomacy with Claude.

- **Play:** https://claude.ai/artifact/Cps45hhD8JsSzzy4Xk8jVi
- **Design:** [DESIGN.md](DESIGN.md)
- **Roadmap:** [ROADMAP.md](ROADMAP.md)
- **Progress:** [PROGRESS.md](PROGRESS.md)
- **Feedback:** [FEEDBACK.md](FEEDBACK.md)
- **Put it online (your own website, accounts, cloud saves, Claude):** [DEPLOY.md](DEPLOY.md)
- **Instructions for automated sessions:** [AGENT_INSTRUCTIONS.md](AGENT_INSTRUCTIONS.md)

## Develop

```bash
bash tools/fetch_data.sh                       # Natural Earth downloads into data_dl/
(cd tools && npm i) && bash tools/build_data.sh   # world.json + relief.jpg
node tests/sim.test.mjs 60 USA                 # headless simulation test
cd game && python3 -m http.server 8765         # open http://localhost:8765
```

Map data © Natural Earth (public domain).

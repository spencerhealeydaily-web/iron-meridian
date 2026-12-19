# War

A real-time, never-ending grand strategy game on a real present-day world map. Play as any
of 186 real nations. You can conquer, trade, threaten, or keep the peace. Foreign leaders
answer your diplomacy with Claude.

- **Play:** https://claude.ai/artifact/Cps45hhD8JsSzzy4Xk8jVi
- **Design:** [DESIGN.md](DESIGN.md)
- **Roadmap:** [ROADMAP.md](ROADMAP.md)
- **Active expansion and handoff** — [The Finishing Touches](THE_FINISHING_TOUCHES.md)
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

Map boundaries, populated places and river lines from Natural Earth (public domain). Additional settlements from [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), filtered, projected and rounded for gameplay.

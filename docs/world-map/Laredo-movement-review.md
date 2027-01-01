# B1 | Crossing orders

[Run the movement exercise](Laredo-movement.html) or follow **Movement drill** in the [tabletop exercise](Laredo.html). This is a two-sided rules prototype with visible traffic and a local save. Its fictional road graph never grants campaign access.

## Reproduce the checks

1. Leave the grid hidden. Reserve the first slot for evacuation B and resolve 12 seconds. B crosses, A waits at F5, and C joins the approach. A gets the next slot even if priority remains with B. Closing the bridge holds orders on the shoulders. Reopening releases them. Reverse priority and repeat.
2. Select a convoy and pin I5 on the lower road. Add the upper deck I5↑. The route reaches the ramp at K5 before entering the deck. The two roads share a drawing coordinate but no turn. Confirm or cancel the draft.
3. Switch to Orchard approach. Order A to D5 and I to E4. Confirm both. I waits at D3 until the engineers complete two work windows. Try recalling them halfway and reloading before resuming. With the guard facing west, armor pins it from D5 and infantry reaches its side. Each full window in this position costs 15 cohesion. Bringing reserve R from F3 to E4 or pivoting the guard breaks the pin. Sending both formations to D5 never earns side pressure.
4. Toggle the grid while reviewing the order. Geometry, clock, priority and routes stay identical. Compare the labels and hex outlines with the same formation selected. This verifies state parity. Player preference remains a human playtest question.

Run `node tests/laredo-movement.test.mjs` for queue fairness, order independence, overpass legality, delayed work, pivot, screen and replay. Run `python3 tests/laredo-movement-browser.py` with Chromium and Playwright for the controls at 1366 × 768, 1920 × 1080 and 390 × 844.

Exercise scope is deliberately limited to formation movement along the illustrated graph. Resolution advances one 12-second window per click. Exposure scores are scenario estimates. Both players can see the graph and their opponent’s orders during this drill. The campaign retains its own clock and fog of war.

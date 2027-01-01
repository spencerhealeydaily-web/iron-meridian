# Laredo reserve and withdrawal exercise

[Play the B3 exercise](Laredo-support.html) from the [tabletop](Laredo.html). Open the standalone HTML locally or serve the folder over HTTP. Select Interception, Evacuation or Pass and play. The exercise tests support timing separately from campaign saves and the movement exercise. Its diagram represents two exit sectors around a fixed rally point.

## Acceptance checks

Both commanders commit before resolution. Each window represents 12 seconds. An order preview costs nothing. A confirmed flight consumes its full fuel allocation including return. Recall before final commitment refunds all but one fuel. Each side has a single air slot. Flights must return and rearm before reuse. Observers timestamp contacts. Unconfirmed or stale reports cannot authorize strikes.

| Trial | Orders | Observed result |
| --- | --- | --- |
| Late arrival | Hold twice while the convoy moves north. Stage a patrol as it makes the third move. | Missed contact. The convoy escapes. |
| Lost contact | Let the convoy move north. Approve a strike while it advances again. Take cover on arrival. | The strike cancels. No convoy damage. |
| Recall | Request the same strike and recall before arrival. | One fuel spent. The flight returns. |
| False alarm | Stage a southern patrol while the convoy sends a decoy. Advance north. | A false report draws the patrol to the wrong exit. |
| Diversion | Patrol north as the convoy departs. Switch to the south road. | The convoy loses progress but escapes the patrol zone. |
| Escort | Patrol north as the convoy departs. Commit the convoy escort on arrival. | The convoy keeps moving. Escort readiness is spent. |
| Rescue | Approve the strike after one northward move. Keep moving through impact. | A truck recovers the stranded convoy with equipment. An air pickup gets the crew out but leaves equipment. |
| Terrain | Request suppression, smoke or canopy damage after observing movement. | Suppression denies a move. Smoke breaks observation. Debris closes the sector for two windows. |
| Weather | Launch a strike in window five. | The fog in window six cancels the pass. |

## Reproduce

Run from the repository root.

    node tests/laredo-support.test.mjs
    CHROME=/usr/bin/chromium python3 tests/laredo-support-browser.py

The rule test also replays serialized histories. The browser test checks sector selection, disabled orders, recall after reloading the page, sealed pass-and-play, strike approval and rescue at 1366 × 768, 1920 × 1080 and 390 × 844.

This is prototype evidence only. A sector tap selects a bounded search area. There is no freehand polygon editor. The diagram uses a fixed guard position and two evacuation roads. The airspace and fuel budgets belong to this encounter. Campaign integration, human balance review and physical device performance require separate checks.

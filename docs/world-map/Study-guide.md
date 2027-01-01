# Laredo observer guide

Run the [exercise](Laredo.html) with [paired debrief sheets](Laredo-debrief.md). Keep player reports outside the repository. Use anonymous codes. Record the exact commit the players used. Keep paper sheets, scripted tests and browser exports in separate collections.

## Before play

Recruit 8–12 participants including newcomers and experienced strategy players. Use this command from the repository root to make an empty schedule for 10 people. The template also supports 8 or 12. Use a fresh folder for each build.

```sh
mkdir -p /tmp/laredo-study
node tools/study-template.mjs "$(git rev-parse --short HEAD)" 10 > /tmp/laredo-study/study.json
```

Each pair plays all three openings twice. The schedule rotates the first attacker and the opening order. Pass and play takes eight turns per game. Save each report under its scheduled filename next to study.json. Fill in both seats independently before discussing the outcome. For each reply, enter the turn number, what the player expected, what they observed, what else they could have done and whether the log agreed. Use true or false for logAgrees.

## Observe each participant

1. In the orchard, ask how to reach the opposite side of the guard. Observe whether the player identifies the blockage, queues the engineer and explains the flank. Record identifiedBlock, queuedRepair, explainedFlank and coached as booleans.
2. In the support drill, set one objective. Count required interventions during delegation, excluding deliberate overrides. Record interventions as a whole number. Check the forecast and reasons for failed orders. Record previewAccurate and failedOrderExplained as booleans.
3. Record group as new or experienced. List decisions that changed the outcome in decisions. Leave this list empty if none were identified. In notes, compare the player's reactions to saving the convoy and controlling the bridge. Describe confusing prompts and the most useful counterplay.

## Review

```sh
node tools/study-review.mjs /tmp/laredo-study/study.json
```

Inspect missing participants, trust issues, workload above two interventions and fewer than two distinct decisions. Clarity requires 80% uncoached success. Review the actual explanations before accepting them. Check outcomes by build, suggested opening and first attacker order. Inspect the opponent's orders before attributing an advantage to an opening. Above 65% wins in at least 30 comparable games warrants investigation. A single 10-person session gives only 10 games per preset. Keep collecting comparable pairs before judging balance.

The validator replays the orders and checks completeness. It cannot establish who played, whether the observers were accurate or whether the game was fun.

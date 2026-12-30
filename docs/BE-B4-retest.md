# Beacon B4 independent confirmation retest

**Passed on Atlas review commit `48fc7b7efe33235e6b4e57b37d396ab5f91d2f1c`** with Node 24.22.3 and Playwright using local Chromium. Reproduce from the repository root with the existing fixtures.

```sh
set -e
for name in flank-confirmation route-closure-preview command-parity beacon-reload operationControl
do
  node tests/$name.test.mjs
done
python tests/flank-browser.py
```

| Check | Observed result |
|---|---|
| Forecast and route closure | Roster changes, detours, reopening and explicit acceptance passed. Texas #712 led while #713 changed from Courtyard (+35%) to East edge (+20%). With no open approach at least 45° apart the group kept its orders. |
| District modal | At 1366×768 and 390×844 the initial preview drew two lines. Closing the route then clicking once showed +20%, “No orders” and “Confirm revised flank”. Neither priority changed. Cancel left both unset. Repeating and confirming set both to flank. No horizontal modal overflow at revision or page errors. |
| Authority and persistence | Four command traces matched through arrival at hour 131 in province 993 with an empty path and zero progress. The revised forecast preserved the group until confirmation. Reload retained movement, delegation and supply. Losing the gate reset the clock and severed supply. |
| Operation control | Two fronts, saved orders, reinforcement consent, alert deduplication, override, loss and contact limits passed. |

The stale forecast issue is covered on this branch. Keep the existing regression. These are controlled fixtures and browser viewports. Physical touch input, production deployment, post-arrival AI decisions and full Quick/Direct campaign equivalence remain unverified. Keep B4 open.

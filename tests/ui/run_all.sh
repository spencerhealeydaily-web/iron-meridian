#!/usr/bin/env bash
# Headless Chromium checks (Python Playwright). Needs game/data built (tools/build_data.sh).
# Each script prints its findings and an ERRORS list; screenshots go to tests/ui/out/.
# A "Failed to load resource" error for Google Fonts is expected in sandboxed sessions.
cd "$(dirname "$0")"
for f in move_preview hover_waypoints counters_groups map_visuals battle sound perf_pan_zoom mobile terrain_panel crossings_map traversal research_eng eng_units crossing_op op_threats bridges works seasons supply map_modes sea_zones air missiles negotiate news un spy cyber peace nuclear economy tech_tree upgrade chronicle stats slots sweep tour cow_controls research_cats government crime borders laws media late_statecraft ai_leaders ai_artifact troops frontier_ui frontier_mode clickall cow_controls security_creative flat_map play_modes unit_guide cow_build unitbar roster empire territory; do
  echo "== $f"
  limit=240
  if [[ "$f" = clickall ]]; then limit=720; fi
  timeout "$limit" python3 -I "$f.py" 2>&1 | tail -3
  result=${PIPESTATUS[0]}
  if [[ $result != 0 ]]; then echo "$f exited with status $result"; failed=1; fi
done
exit "${failed:-0}"

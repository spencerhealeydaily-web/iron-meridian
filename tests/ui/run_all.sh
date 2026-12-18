#!/usr/bin/env bash
# Headless Chromium checks (Python Playwright). Needs game/data built (tools/build_data.sh).
# Each script prints its findings and an ERRORS list; screenshots go to tests/ui/out/.
# A "Failed to load resource" error for Google Fonts is expected in sandboxed sessions.
cd "$(dirname "$0")"
checks=(move_preview hover_waypoints counters_groups map_visuals battle sound perf_pan_zoom mobile terrain_panel crossings_map traversal research_eng eng_units crossing_op op_threats bridges works seasons supply map_modes sea_zones air missiles negotiate news un spy cyber peace nuclear economy tech_tree upgrade chronicle stats slots sweep tour cow_controls research_cats government crime borders laws media late_statecraft ai_leaders ai_artifact troops frontier_ui frontier_mode clickall cow_controls security_creative flat_map play_modes unit_guide cow_build unitbar roster empire territory districts services marching development border_orders integrity command_room atlas residence localcity cityfronts borough defenses conference)
if (( $# )); then checks=("$@"); fi
failed=0
for f in "${checks[@]}"; do
  echo "== $f"
  limit=240
  if [[ "$f" = clickall || "$f" = perf_pan_zoom ]]; then limit=900; fi
  log=$(timeout "$limit" python3 -I "$f.py" 2>&1)
  result=$?
  if [[ $result != 0 ]] || grep -Eq '^(FAIL|SOME FAILED|Traceback)' <<<"$log"; then
    echo "$f failed (exit $result)"
    echo "$log"
    failed=1
  else
    tail -3 <<<"$log"
  fi
done
exit "${failed:-0}"

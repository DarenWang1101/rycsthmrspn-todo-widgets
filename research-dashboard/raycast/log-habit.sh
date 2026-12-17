#!/bin/bash
# @raycast.schemaVersion 1
# @raycast.title Dashboard: Log Habit
# @raycast.mode compact
# @raycast.packageName Research Dashboard
# @raycast.argument1 {"type":"text","placeholder":"Exact title or #ID"}

set -euo pipefail
ROOT="$HOME/.hammerspoon/research-dashboard"
"$ROOT/run-store" log-habit "$1" >/dev/null
/usr/bin/open -g "hammerspoon://research-dashboard?action=refresh" || true
echo "Saved."

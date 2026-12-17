#!/bin/bash
# @raycast.schemaVersion 1
# @raycast.title Dashboard: Add Task
# @raycast.mode compact
# @raycast.packageName Research Dashboard
# @raycast.argument1 {"type":"text","placeholder":"Task"}

set -euo pipefail
ROOT="$HOME/.hammerspoon/research-dashboard"
"$ROOT/run-store" add-task "$1" >/dev/null
/usr/bin/open -g "hammerspoon://research-dashboard?action=refresh" || true
printf "%s\n" "Task saved."

#!/bin/bash
# @raycast.schemaVersion 1
# @raycast.title Dashboard: List Habits
# @raycast.mode fullOutput
# @raycast.packageName Research Dashboard

set -euo pipefail
ROOT="$HOME/.hammerspoon/research-dashboard"
"$ROOT/run-store" list-habits

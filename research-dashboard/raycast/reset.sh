#!/bin/bash
# @raycast.schemaVersion 1
# @raycast.title Dashboard: Reset Widget Layout
# @raycast.mode silent
# @raycast.packageName Research Dashboard

set -euo pipefail
ROOT="$HOME/.hammerspoon/research-dashboard"
/usr/bin/open -g "hammerspoon://research-dashboard?action=reset"

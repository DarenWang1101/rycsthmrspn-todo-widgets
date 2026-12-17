#!/bin/bash
# @raycast.schemaVersion 1
# @raycast.title Dashboard: Toggle Pins
# @raycast.mode silent
# @raycast.packageName Research Dashboard

set -euo pipefail
ROOT="$HOME/.hammerspoon/research-dashboard"
/usr/bin/open -g "hammerspoon://research-dashboard?action=pin"

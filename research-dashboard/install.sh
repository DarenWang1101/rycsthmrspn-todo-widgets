#!/bin/bash
set -euo pipefail
umask 077
ROOT="$(cd "$(dirname "$0")" && pwd)"
DEST="$HOME/.hammerspoon/research-dashboard"
if [[ -e "$DEST" ]]; then
  echo "Already exists: $DEST. Not overwriting. See README for upgrades." >&2
  exit 1
fi
PYTHON="${PYTHON:-$(command -v python3 || true)}"
if [[ -z "$PYTHON" ]] || ! "$PYTHON" -c 'import sys,sqlite3; assert sys.version_info >= (3,9)' ; then
  echo "Python 3.9+ with sqlite3 required. Run PYTHON=/absolute/path/to/python3 ./install.sh" >&2
  exit 1
fi
PYTHON="$("$PYTHON" -c 'import sys; print(sys.executable)')"
mkdir -p "$HOME/.hammerspoon"
mkdir "$DEST"
cp "$ROOT/"{init.lua,widget.html,store.py,run-store} "$DEST/"
cp -R "$ROOT/raycast" "$DEST/"
printf '%s\n' "$PYTHON" > "$DEST/python-path"
chmod +x "$DEST/run-store" "$DEST"/raycast/*.sh
"$DEST/run-store" snapshot 0 >/dev/null
printf '\nInstalled files at %s\n' "$DEST"
printf '%s\n' 'Append this line to ~/.hammerspoon/init.lua (only once):' 'local researchDashboard = require("research-dashboard")' 'Then reload Hammerspoon. Optional legacy Script Commands directory:'
printf '%s\n' "$DEST/raycast"

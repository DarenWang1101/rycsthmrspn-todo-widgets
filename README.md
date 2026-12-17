# rycsthmrspn-todo-widgets

**Research Dashboard** — Raycast controls, Hammerspoon widgets.

A local-first productivity dashboard for macOS. Raycast is the primary keyboard-driven controller; two independently floating Hammerspoon widgets keep tasks and weekly habits visible while you work.

**v0.3.0 — first combined source release.** Includes the accepted v0.1.1 widget layout, transparent theme add-on and native Raycast extension. No compact-layout redesign or new window-layer behavior.

## Features

- Today: add, edit, complete, reopen and archive tasks; unfinished tasks carry forward.
- Weekly habits: log and undo daily check-ins, browse previous weeks, manage recurring habits.
- Two independent widgets: pin above ordinary application windows, drag, collapse, hide and restore; per-widget dark/light/transparent theme.
- Native Raycast search, task and habit management, quick entry, widget controls and optional menu-bar counts.
- Local SQLite data, one shared backend, no remote data service.

## Architecture

```text
Raycast native commands ───┐
                           ├── Python CLI ── SQLite
Hammerspoon webview cards ──┘
          ↑
          └─ Raycast window controls (hammerspoon:// URL)
```

Both interfaces read the same database. Open lists and widgets refresh approximately every three seconds. Window-control commands dispatch to Hammerspoon separately from data mutations.

## Requirements

- macOS, Hammerspoon 1.x (Lua), and Raycast with extension development support.
- Python 3.9+ with SQLite support.
- Node.js 22.22.2+ and npm (Node 22 LTS or 24 recommended).

## Fresh installation

Clone the repository into a permanent location:

```bash
git clone https://github.com/DarenWang1101/rycsthmrspn-todo-widgets.git
cd rycsthmrspn-todo-widgets
```

Alternatively, extract the source archive and enter its root. From the project root:

```bash
bash research-dashboard/install.sh
```

The installer copies only the module into `~/.hammerspoon/research-dashboard`, selects an absolute Python interpreter, and refuses to overwrite an existing installation. Append the following line **once** to your existing `~/.hammerspoon/init.lua`:

```lua
local researchDashboard = require("research-dashboard")
```

Reload Hammerspoon. Grant requested Accessibility permissions and verify both widgets appear. Then install the Raycast extension:

```bash
cd raycast-extension
npm ci
npm run typecheck
npm run build
npm run dev
```

Open Raycast and search **Research Dashboard**. After registration, stop the development watcher with Ctrl+C if desired. Keep the extension source directory. No Raycast Store submission is involved.

## Existing users

If the v0.1.1 widgets, translucent theme and v0.3.0 Raycast extension already work, **no reinstall is needed**. This release bundles those same components. Do not run the fresh-install script over an existing module.

For a source upgrade, back up the installed Hammerspoon module and database first. Temporarily disable the dashboard require line, reload Hammerspoon, move the installed module folder to a backup location, run the installer, restore the require line and reload. The data lives in a separate folder; no database migration is needed. See the component guides for details.

## Daily workflow

| Raycast command | Suggested alias | Purpose |
|---|---|---|
| Research Dashboard | rd | Combined searchable tasks and habits |
| Today's Tasks | td | Manage your task list |
| Track Habits | hb | Check in and browse habit history |
| Quick Add Task | add | Enter a task directly |
| Quick Add Habit | ah | Create a recurring habit |
| Dashboard Widget Controls | dw | Show, toggle, pin, refresh and reset |
| Dashboard Menu Bar | — | Optional counts and quick actions (disabled by default) |

Use Return to toggle a task or today's habit, Cmd+Return to edit a task or open habit history, and Cmd+R to refresh. More options appear in each action panel. The widget header's theme button cycles dark → light → transparent.

Optional older Raycast Script Commands are included in the widget module; they are not required for the native extension.

## Always-on-top troubleshooting

The widgets are intended to stay above normal application windows, not over every macOS system or fullscreen surface. Raycast itself may temporarily appear above the cards.

If the cards disappear behind Chrome or VS Code, inspect their current state in the Hammerspoon Console:

```lua
hs.inspect(require("research-dashboard").status())
```

Each visible pinned card should report `pinned = true`, `visible = true`, `desiredVisible = true`, `ready = true`, and the window level should equal `floatingLevel`.

If either card is unpinned, run **Dashboard Widget Controls → Toggle Both Pins** once to pin both. If both are already pinned, do not toggle. Reapply the existing positions and visibility with:

```lua
require("research-dashboard").show("tasks")
require("research-dashboard").show("habits")
```

This is the restoration sequence confirmed on the original user's Mac. If needed, **Reset Widget Layout** restores the default pinned, visible positions (and changes the positions). Pin state is stored in Hammerspoon settings. Window requests from Raycast confirm dispatch, not native window state.

## Data and privacy

The default database lives outside this repository:

`~/Library/Application Support/Research Dashboard/dashboard.sqlite3`

No personal tasks, habit records, Hammerspoon configuration, interpreter path or database are distributed. The underlying SQLite schema is unchanged. Archive hides items without deleting their stored records. Back up your database before any upgrades. For tests, use isolated temporary databases.

## Source and tests

- [Hammerspoon module](research-dashboard/README.md): widget behavior, installer, Python CLI and optional scripts.
- [Raycast extension](raycast-extension/README.md): native commands, keyboard shortcuts and development.
- [Release history](CHANGELOG.md).

From repository root:

```bash
python3 research-dashboard/tests/test_store.py
lua research-dashboard/tests/bridge_mock.lua .
cd raycast-extension
npm ci
npm test
npm run typecheck
npm run build
```

The mock bridge checks Lua logic, not real macOS window stacking. The original widget UI browser harness requires Playwright and Chromium. Native macOS acceptance is reported separately from automated tests.

The extension is local-source only, not an official Raycast Store extension.

## License

[MIT](LICENSE).

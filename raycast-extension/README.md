# Research Dashboard — Raycast v0.3.0

A local, native Raycast extension for the accepted Hammerspoon Research Dashboard. This is a **separate installation**: it does not replace the Hammerspoon module, its transparent theme, its local SQLite database, or existing Raycast Script Commands. Nothing is published to the Raycast Store.

## Requirements and installation

- Current Raycast for macOS with local extension development support.
- Existing, working Research Dashboard (the included v0.1.1 widget module with transparent theme).
- Node.js **22.22.2 or newer**, npm, and the existing dashboard's Python installation. Node 24 works well.

Check the existing backend:
```bash
node --version
npm --version
~/.hammerspoon/research-dashboard/run-store snapshot 0
```

Keep the extracted extension source folder in a permanent location (e.g. `~/Developer/research-dashboard-raycast-v0.3.0`). From that folder:

```bash
npm ci
npm run build
npm run dev
```

Wait for the development build to finish, then open Raycast and search **Research Dashboard**. The seven commands are registered locally. The optional menu-bar command is disabled by default; enable it in Raycast Settings → Extensions → Research Dashboard if desired. Official Raycast local development instructions: https://developers.raycast.com/basics/create-your-first-extension. After the command is registered, Ctrl+C stops the development watcher; the local extension remains installed. Re-run `npm run dev` if changing the source.

No Raycast Store publication is required. The manifest author is a local placeholder; if needed, replace the author field in package.json with your Raycast username before running dev. The initial install requires npm package access, but the extension does not use network services at runtime.

## Primary interface

| Command | Suggested alias | Function |
|---|---|---|
| Research Dashboard | rd | Combined tasks and habits, native search, filter dropdown |
| Today's Tasks | td | Today's unfinished and completed tasks |
| Track Habits | hb | Habit search, toggle today, browse weekly/daily history |
| Quick Add Task | add | Type the task directly in Raycast root search |
| Quick Add Habit | ah | Create a recurring habit directly in root search |
| Dashboard Widget Controls | dw | Show, toggle, pin, refresh or reset widget positions |
| Dashboard Menu Bar | — | Optional daily count and quick task/habit toggles |

Assign aliases and global hotkeys in Raycast Settings yourself. Existing Script Commands continue to function: disable their duplicate aliases only after testing this extension.

### Tasks

Open Today's Tasks or the combined Dashboard. Search by title, select an item, and press Return to complete or reopen it. Cmd+Return opens Edit Task. Cmd+N opens the add form from item actions. Cmd+Shift+Backspace opens an archive confirmation. Archive hides a task; records remain in SQLite. Cmd+R requests a refresh. Unfinished tasks carry forward; tasks completed on previous days remain stored but are not shown by the existing backend.

### Habits

Open Track Habits. Return logs or undoes today. Cmd+Return (when viewing this week) opens the seven-day history view; Return on a date toggles that date if it is today or earlier. Previous-week rows open the history view directly. Use Cmd+[ / Cmd+] on a habit or the Browse Habit Weeks row to navigate; the action panel also exposes previous/next/current-week actions. Log history, edit names and archive through the action panel. Future dates cannot be marked. Creating a new habit does not automatically mark it as completed.

### Widget controls

Each action uses the existing Hammerspoon URL binding. A successful dispatch confirms a request was sent, not that macOS changed a window. Data actions do not open or activate Hammerspoon: both interfaces use the existing backend and poll for updates. Open Raycast lists refresh every 3 seconds while mounted; the widget poll is already 3 seconds, so changes usually appear within that interval. The optional menu bar uses the native 1-minute Raycast interval and refreshes immediately after a menu action.

### Source and data architecture

Raycast invokes `~/.hammerspoon/research-dashboard/run-store` using `execFile("/bin/bash", [script, ...args])`. User text is passed as separate arguments, not shell-interpolated. The existing Python store owns transactions and validation. No schema changes, data migration, external service or duplicate task database. The menu bar has an optional separate display, disabled by default.

## Local acceptance checklist

- [ ] npm ci, npm run build, npm run dev all succeed on Mac.
- [ ] Raycast root shows the commands (and not just the old Script Commands).
- [ ] Raycast can read the previously created tasks/habits.
- [ ] Enter completes/reopens a task; Cmd+Enter edits it.
- [ ] Quick Add Task from root appears on the existing pinned widget.
- [ ] A click in the widget appears in an open Raycast list.
- [ ] Add a habit, log today, undo, then log an earlier date.
- [ ] Browse previous week, return to this week; future dates cannot be logged.
- [ ] Archive confirmation works; archive is visible in both views.
- [ ] Widget Controls request shows/hides/pins and reset works with Hammerspoon.
- [ ] Optional menu bar count and click actions work after enabling it.
- [ ] Existing transparent theme and widget positions are unchanged (unless you intentionally reset them).

## Development and tests

```bash
npm run typecheck
npm test
npm run build
```

The Node test runner uses an exact copy of the accepted Python CLI in tests/fixture, and temporary isolated SQLite files, never the production database. To test a different installed backend safely: `DASHBOARD_TEST_BACKEND="$HOME/.hammerspoon/research-dashboard/run-store" npm test`. The reference store honors the test-only RESEARCH_DASHBOARD_DATA environment variable. All source type-checks against the actual pinned @raycast/api 1.104.25 SDK. The Raycast build compiles all seven command entry points. Five integration tests passed. Native Raycast UI, keyboard behaviors, optional menu bar and Hammerspoon window requests still require macOS verification; the Linux environment cannot render them.

## Uninstall

Disable or remove the local Research Dashboard extension in Raycast Settings → Extensions. Removing the extension will not remove tasks, habits or Hammerspoon widgets. Do not delete the existing dashboard database. Existing Script Commands can be re-enabled if needed.

MIT. The original icon is included in assets/icon.png.

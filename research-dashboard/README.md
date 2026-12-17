# Hammerspoon widget module — v0.1.1 + transparent theme

Two lightweight, independently pinned, borderless macOS widgets. Designed for Hammerspoon **1.x / Lua** (not the Hammerspoon 2 JavaScript API). The widget module requires no Übersicht, server, account, npm dependencies, or changes to existing shortcuts. The separate native Raycast extension uses npm. Local SQLite persistence via Python 3.9+ (standard library).

## v0.1.1 bridge hotfix

Fixes the invalid third argument to hs.task.new and the integral-floating-point week parameter sent to Python (e.g. -1.0). Failed mutations now schedule a snapshot; snapshot recovery clears the database error. Visible pinned widgets are explicitly raised above ordinary windows. Window layering must still be verified on native macOS. The original database is unchanged.

Existing v0.1.0 users: use the standalone hotfix script rather than reinstalling. After reload, run `require("research-dashboard").reset()` in Hammerspoon Console to restore the pinned, visible default layout (resets widget positions). `hs.inspect(require("research-dashboard").status())` reports current visibility, pin state and window levels.

Regression check: with Lua 5.4 available, from the parent directory run `lua research-dashboard/tests/bridge_mock.lua .`. This mocks Hammerspoon rather than verifying native AppKit window behavior.

## Install

1. Unzip the package and open Terminal in the extracted `research-dashboard` folder.
2. Run `bash install.sh`. If Python is not found, run `PYTHON=/absolute/path/to/python3 bash install.sh`. The installer checks the version, captures the absolute interpreter path for Raycast's restricted PATH, and refuses to overwrite an existing dashboard directory.
3. Back up your existing Hammerspoon config if desired, then **append only** this line to `~/.hammerspoon/init.lua`:

   ```lua
   local researchDashboard = require("research-dashboard")
   ```

   If your config uses a nonstandard Lua package path, use this alternative instead (not both):

   ```lua
   researchDashboard = dofile(hs.configdir .. "/research-dashboard/init.lua")
   ```

4. Reload Hammerspoon. Grant Accessibility access if Hammerspoon requests it. Two cards should appear near the right edge of the primary display.
5. For optional legacy Script Commands only: in Raycast Settings → Extensions → Script Commands → Add Script Directory, select `~/.hammerspoon/research-dashboard/raycast` (use Cmd+Shift+G in the picker). Search for **Dashboard:** commands. Assign aliases/hotkeys in Raycast if desired.

The installer copies files and initializes the database, but never edits your init.lua or recreates any existing hotkeys.

## Use the widgets

- **Today**: + adds a task; circle/check toggles completion; pencil edits; × asks for a second click to archive. Unfinished tasks carry forward automatically, completed tasks remain until midnight local time. Archived and previous-day completed tasks remain in SQLite but are hidden.
- **Weekly habits**: + adds a habit; colored dots log/undo a day; arrows browse previous weeks; This week returns to today. Future dates are disabled. ⋯ opens habit management to rename/archive. Archive hides the habit (including its historical display) but preserves its records.
- **◆ / ◇** pins/unpins each widget; unpin uses an experimental low desktop window level. **− / +** collapses/restores each card. **◐** cycles dark, light and transparent. Header drag moves the card; position is persisted. **×** at top hides the card; restore from Raycast.
- Widgets join normal Spaces. The app does not attempt to draw above system security panels, lock screens or fullscreen windows. Desktop visibility, text-field focus, drag precision and display reconnect behavior need native macOS verification.
- No sample data is silently created; preview data is separate.

## Raycast commands

| Command (prefix Dashboard:) | Suggested alias |
|---|---|
| Add Task | td |
| Add Habit | ah |
| List Today | today |
| List Habits | habits |
| Complete Task | done |
| Log Habit | hb |
| Show Today | showtd |
| Show Habits | showhb |
| Toggle Widgets | dash |
| Toggle Pins | pin |
| Reset Widget Layout | dashreset |

Complete Task and Log Habit accept an exact title (case-insensitive) or `#ID` displayed by List Today/List Habits. Duplicate titles require IDs. Task/habit writes work even if Hammerspoon is not running; the floating UI refreshes every three seconds while running. Window control commands dispatch a Hammerspoon URL, not a promise that the window successfully changed. 

## Verification checklist on your Mac

- [ ] Reload config with no dashboard errors in Hammerspoon Console.
- [ ] Add a task using Raycast and see it in Today within 3 seconds.
- [ ] Check it off, edit it, and verify List Today reflects the result.
- [ ] Add a habit, log today, navigate to previous week, and return.
- [ ] Complete or log from Raycast via exact title and #ID.
- [ ] Try dark/light/transparent, collapse and restore, drag each header, hide and restore via Raycast.
- [ ] Switch Chrome/VS Code windows; confirm pinned cards stay visible and unpinned cards are covered.
- [ ] Reload Hammerspoon; confirm state, positions and visibility persist.
- [ ] Move across Spaces and displays; test fullscreen separately. If a widget is lost, use Dashboard: Reset Widget Layout.
- [ ] Verify inline text entry accepts Japanese/Chinese IME and doesn't interfere with normal app focus.

## Storage and technical details

Database: `~/Library/Application Support/Research Dashboard/dashboard.sqlite3`. Contains tasks, habits, and dated habit logs. Data is stored locally, with parameterized SQL, transactional writes, and no networking. The Hammerspoon bridge allows only predefined commands and passes arguments directly without interpolating user data into shell commands. UI text is assigned with textContent. Widget preferences are in Hammerspoon settings with the prefix `research.dashboard.`. 

To manually inspect:

```bash
~/.hammerspoon/research-dashboard/run-store snapshot 0
~/.hammerspoon/research-dashboard/run-store list-tasks
~/.hammerspoon/research-dashboard/run-store list-habits
```

The UI is in widget.html; init.lua hosts it, handles pinning/drag/theme and dispatches storage operations asynchronously. store.py is the shared command API. Raycast scripts use absolute installed paths and real shebangs starting at byte zero.

## Updating / uninstalling

Before upgrading, quit/reload Hammerspoon after commenting out the dashboard require line. Move only the installed `~/.hammerspoon/research-dashboard` folder to a backup name, then install the new package and restore the require line. Re-add the Script Directory in Raycast if necessary. The separate database is preserved. To uninstall, comment/remove the require line, reload Hammerspoon, remove the dashboard Script Directory in Raycast, and move the installed dashboard directory to Trash. The SQLite database remains intact; delete it only if you explicitly want to remove all records.

## Tests

`python3 tests/test_store.py` (uses temporary database). JavaScript, Lua, and shell syntax checked on Linux. The installer is tested with a temporary home directory. `tests/ui.cjs` is a Playwright browser harness that connects the actual widget UI to a temporary SQLite backend with a mock native bridge; run with Node, Playwright, and a working Chromium executable, e.g. `CHROMIUM=/path/to/chromium node tests/ui.cjs`. Chromium is unavailable in the development environment; that test has not executed. Native Hammerspoon integration cannot be verified on Linux. The developer has reported successful local macOS widget tests and successful Raycast use; the complete combined package is not independently verified on macOS.

Official API reference: https://www.hammerspoon.org/docs/hs.webview.html, https://www.hammerspoon.org/docs/hs.webview.usercontent.html, https://www.hammerspoon.org/docs/hs.urlevent.html, https://github.com/raycast/script-commands.

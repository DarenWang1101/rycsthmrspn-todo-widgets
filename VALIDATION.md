# Release validation

Combined source package, 2026-12-17.

| Check | Result |
|---|---|
| Python storage regression suite | 7 passed |
| Hammerspoon Lua bridge mock | Passed |
| Shell syntax | Passed |
| Fresh installer in temporary HOME | Passed |
| Installer refusal to overwrite existing module | Passed |
| Native Raycast integration tests (isolated SQLite) | 5 passed |
| TypeScript | Passed |
| Raycast official build, all seven commands | Passed |

The release build used the previously installed exact lockfile dependencies. An offline fresh npm install was not possible because one package tarball was absent from the local npm cache; a normal connected npm install is documented. No lockfile or dependency version was changed.

Original user's native macOS reports: v0.1.1 widget acceptance checklist passed; transparent theme works; native Raycast extension works; restoring pin/visibility after switching to Raycast resolved the reported window-stacking issue. Not independently retested on a physical Mac for this combined release. Native UI, all Spaces, external displays, fullscreen and optional menu bar are not exhaustively verified.

No personal data, private OS configuration, runtime dependencies or generated build output are included. No new window-level behavior was introduced.

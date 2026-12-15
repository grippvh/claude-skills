# Deciding the bucket

## The four questions

For each candidate:

1. **What is it?** Cache / rebuildable artifact / state with value / the user's own file /
   load-bearing install or config.
2. **What breaks if it disappears now?** Nothing / next use rebuilds it / the user redoes work /
   something that depends on it fails.
3. **How does it come back?** Automatically / by an explicit reinstall or rebuild / from a backup
   or another copy / not at all.
4. **Is it sensitive?** Public artifact / personal data / credentials / work or customer data.

| Kind | Impact | Recovery | Sensitivity | Bucket |
|---|---|---|---|---|
| Cache | Nothing | Automatic | Public | 🟢 |
| Rebuildable artifact | Next build slower | Automatic or explicit rebuild | Public | 🟢 or 🟡 |
| State with value | Redo work | Backup or rebuild | Any | 🟡 or 🔴 |
| The user's own file | Lost if no other copy | Only from another copy | Personal | 🟠 or 🔴 |
| Load-bearing | Something fails | Reinstall + reconfigure | Any | 🔴 |
| Sensitive | — | — | Personal / credentials / work data | 🔴 always |

## Examples

**🟢 safe-delete** (candidates — confirm each with the four questions, not by path name alone)
- App and browser caches (`~/Library/Caches/<app>`, `~/.cache/<app>`, browser Cache folders —
  not the profile).
- Package download caches, via the tool's own clean command.
- Build outputs in inactive projects (`node_modules`, `target/`, `dist/`, `__pycache__`).
- Installers (`.dmg`, `.pkg`, `.exe`, `.msi`) of apps that are already installed and can be
  downloaded again (a paid or offline-only installer is 🟡).

**🟡 prune**
- Dependency stores that are slow to rebuild (`~/.m2`, `~/.gradle/caches`).
- Local AI models, old runtime versions (check project pins first).
- Old device backups when a newer one exists for the same device — after checking which device
  and date each is: a newer backup does not always contain what the old one held.
- Docker images and build cache (volumes are 🔴).
- Broken symlinks — confirm which tool created them first; some point to unmounted drives.
- The Trash: it may be someone's undo.

**🟠 move off**
- Videos, photo exports, recordings, course material the user wants to keep but rarely opens.
- Archives of old projects or years-old folders.
- Large datasets that can be re-fetched, VM images not used for months.

**🔴 discuss**
- Messenger databases (chat history may exist only on this machine).
- Password-manager, signing-key and credential stores.
- Runtimes or tools other projects still use (check `which`, project configs).
- VM and container volumes that hold sessions or databases.
- Anything under shared system folders whose owner is unclear.
- Large unexplained files in the home folder that look like data exports — delete-worthy *and*
  possibly sensitive.

## Reversibility check

Before any batch, ask "if this is a mistake, how does the user get it back?"

- Comes back automatically on next use → fine to batch.
- Comes back with one command the user can run → fine to batch; write that command into the
  action log.
- Takes a long download or rebuild → 🟡, ask.
- Needs a backup, another person, or cannot come back → 🔴, decide individually.

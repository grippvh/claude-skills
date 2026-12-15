# Tracker template

The tracker `disk-cleanup-<YYYY-MM-DD>.md` holds every decision and every action. It survives the
session, lets the user pick up later, and tells next month's cleanup what was decided last time.
A new cleanup gets a new dated file.

```markdown
# Disk cleanup — <YYYY-MM-DD>

**Start:** <used> used / <free> free / <total> total (<pct>% full)
**Machine:** <OS + version>
**Goal:** <e.g. "free 30 GB">

Status: `[ ]` pending · `[~]` in progress · `[x]` done · `[s]` skipped

## 🟢 Safe-delete
| # | Status | Path | Size | Why safe | How | Date |
|---|---|---|---|---|---|---|

## 🟡 Prune
| # | Status | Path | Size | What it costs | How | Decision | Date |
|---|---|---|---|---|---|---|---|

## 🟠 Move off
| # | Status | Path | Size | Destination | Decision | Date |
|---|---|---|---|---|---|---|

## 🔴 Discuss
| # | Status | Path | Size | Question | Decision | Date |
|---|---|---|---|---|---|---|

## Action log
| Date | Action | Freed | How to undo |
|---|---|---|---|

## Follow-ups
- [ ] <e.g. move videos once the external disk is connected; Homebrew migration as its own project>
```

## Filling rules

- Number per bucket (🟢 1, 2, 3 …; 🟡 1, 2, 3 …) so the user can say "skip 🟡 4".
- **Path**: the exact path, not "some cache files".
- **How**: the native command or settings screen that will be used.
- **Freed**: the change in free space measured after the step.
- **How to undo**: the reinstall command, "in Trash until emptied", or "not reversible".
- Flip statuses as you go (`[ ]` → `[~]` → `[x]` / `[s]`), not in a batch at the end.

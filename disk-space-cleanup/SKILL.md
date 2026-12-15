---
name: disk-space-cleanup
description: >
  Free up disk space safely on a Mac, Windows or Linux computer: a read-only audit of where the
  space goes (photos, videos, downloads, messenger media, device backups, apps, caches, developer
  tools), every candidate sorted by risk into a tracker the user decides on, then cleanup in
  stages with a before/after check. Use when the disk is full or nearly full, "no space left on
  device", "free up space", "what's taking all my storage", "почисти диск / мак", "Speicher voll",
  or when the user wants to slim down caches, old backups or developer tooling.
---

# Disk space cleanup

Reclaim space without losing anything the user cares about. Three rules carry the whole skill:

- **Look before touching.** The audit is read-only: no deletes, no moves.
- **Decide everything, then act.** Every candidate gets a decision in the tracker before the
  first byte is removed.
- **Prefer the owner's own cleanup.** Apps and tools that made the data usually offer a way to
  shrink it (Storage settings, the messenger's "clear cache", `brew cleanup`, `docker system
  prune`). Their way keeps their state consistent; deleting their folders by hand often does not.

Match the user's level: plain words and settings screens for a non-technical user, commands and
paths for a developer.

## Risk buckets

Sort every candidate into one bucket. `references/deciding-buckets.md` has the four questions
that decide a bucket and worked examples per bucket.

| Bucket | Meaning | Default action |
|---|---|---|
| 🟢 **safe-delete** | Cache or rebuildable artifact; comes back by itself when needed | One batch confirmation |
| 🟡 **prune** | Rebuildable, but costs time or holds some state | Confirm per group, pause on unclear items |
| 🟠 **move off** | The user's own files that do not need the internal disk | Move only when the destination (external disk, cloud) is available |
| 🔴 **discuss** | Load-bearing, sensitive, or the user's only copy | One item at a time, with a suggested default |

The user's own files — photos, videos, documents, chats, recordings — are 🟠 or 🔴, never 🟢,
however old they look. When unsure, choose 🔴: one question is cheap, a lost file is not.

## 1. Audit (read-only)

1. Record the start state: total, used, free per volume.
2. Find where the bulk lives: top-level folders, then drill into the biggest ones until entries
   are concrete files or app folders. Commands per OS and the usual suspects (photo libraries,
   device backups, messenger media, downloads, installers, Trash) are in
   `references/where-space-goes.md`.
3. On a developer machine, also check package caches, containers, IDEs and build artifacts:
   `references/developer-tools.md`.
4. List big files (over ~500 MB) in the home folder, and on other data volumes when relevant.

Identify things by path, size, type and owning app. A file that looks like a data export or holds
personal data is not opened to find out: ask the user what it is.

Done when every folder over ~1 GB is either explained or listed as a candidate with path and size,
and anything the scan could not read (permission errors) is named as a gap.

## 2. Decide

Create the tracker `disk-cleanup-<YYYY-MM-DD>.md` from `references/tracker-template.md` in a
private local folder (the home folder by default; outside any git repository — it lists file
names). Then walk the user through the buckets in this order:

1. 🟢 — list with sizes and a one-line reason each; one go/no-go for the batch.
2. 🟡 — grouped (e.g. "package caches", "old app versions"); stop on anything unclear.
3. 🟠 — ask where things should go. When no destination is available, the item stays listed as a
   follow-up; moving it elsewhere on the same disk frees nothing.
4. 🔴 — one at a time: what it is, what is lost if removed, what stays, your suggested default.

Done when every candidate has a recorded decision (do / skip) in the tracker.

## 3. Execute in stages

Order: 🟢 and decided 🟡 first (native cleanup commands, then plain deletes of pure caches),
then 🟠 moves, then the approved 🔴 items. After each stage: update the tracker status, add a line
to the action log, re-check free space.

- **Match the command to the decision.** A native cleanup command often covers more than one item
  (`brew cleanup`, `docker system prune`, `conda clean --all`, `apt autoremove`). Preview first
  where the tool can (`brew cleanup -n`, `apt-get -s autoremove`, `conda clean --all --dry-run`,
  `docker system df`), and run it only when its scope matches what the user approved.
- Personal files go to the Trash / Recycle Bin rather than being deleted permanently, so a mistake
  stays recoverable until the user empties it.
- **Moving off is copy → check → delete.** Copy to the destination, check the copy (same size and
  count, a few files open), make sure the destination is not now the only copy the user has, and
  only then remove the original, with the user's go-ahead. A photo library moves through the
  Photos app's own procedure, not by copying its folder.
- **Commands that need admin rights (`sudo`) are run by the user.** Show one exact command, say
  what it does, and let the user paste it into their own terminal. Keep each command small enough
  to read; give no root scripts.
- Shared system folders (`/usr/local`, `/opt`, `/Library`, `/etc`, `C:\Windows`) hold files from
  more than one installer. Touch an exact path there only after identifying which tool owns it,
  and only through that tool's own uninstall when it has one.
- Replacing a tool (Intel Homebrew on Apple Silicon, Anaconda with uv, an old runtime) is a
  migration, not a cleanup. Record it as a follow-up in the tracker; `references/developer-tools.md`
  describes the safe order when the user wants to do it.
- The agent's own permission and trust settings stay under the user's control: they are not a
  cleanup target.

## 4. Verify

1. Compare free space with the start state and log the delta.
2. If less space came back than expected: Trash not yet emptied, files still held open by a
   running app, or filesystem snapshots (macOS local Time Machine snapshots, btrfs/ZFS snapshots).
   List snapshots read-only first. Deleting a snapshot removes a restore point, so it needs its own
   explicit consent after checking that a recent backup exists; macOS also frees local snapshots
   on its own when space runs low.
3. After developer-tool changes, run the user's real workflow (open the project, build, run
   tests) — a tool resolving on `PATH` is not proof that it works.

Done when the tracker shows the freed amount and every item is `[x]` or `[s]`, and the user knows
where the tracker lives.

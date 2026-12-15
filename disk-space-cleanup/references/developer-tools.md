# Developer tools

Where a developer machine grows, and the tool's own way to shrink each. Sizing commands are
read-only; cleanup commands run only after the user's decision in the tracker.

## Package managers and runtimes

The "what did I install on purpose" list is the useful one: dependencies usually come back with
their parents (locally built or private packages may not).

| Tool | What was installed | Size / cache | Native cleanup |
|---|---|---|---|
| Homebrew | `brew leaves`, `brew list --cask` | `du -sh "$(brew --cache)"` | preview `brew cleanup -n`, then `brew cleanup`; `brew uninstall <formula>` |
| npm | `npm ls -g --depth=0` | `du -sh ~/.npm` | `npm cache clean --force` |
| pnpm / yarn | — | `pnpm store path`, `yarn cache dir` | `pnpm store prune`, `yarn cache clean` |
| pip / uv | `pip list --user` | `pip cache dir`, `uv cache dir` | `pip cache purge`, `uv cache clean` |
| conda | `conda env list` | `du -sh <conda root>/pkgs` | preview `conda clean --all --dry-run` (environments can link into this cache); `conda env remove -n <env>` |
| Maven / Gradle | — | `du -sh ~/.m2/repository ~/.gradle/caches` | delete the cache folder (next build re-downloads; 🟡 — `~/.m2` can also hold artifacts built locally and never published) |
| cargo / rustup | `cargo install --list`, `rustup toolchain list` | `du -sh ~/.cargo/registry ~/.rustup/toolchains` | `rustup toolchain uninstall <old>` |
| Go | — | `go env GOMODCACHE` | `go clean -modcache` |
| version managers | `pyenv versions`, `nvm ls`, `asdf list` | their install dirs | `pyenv uninstall`, `nvm uninstall`, `asdf uninstall` |
| Ollama / local models | `ollama list` | `du -sh ~/.ollama/models` | `ollama rm <model>` (🟡: re-download is slow) |

Before dropping an old runtime version, search projects for pins: `.python-version`,
`.nvmrc`, `.node-version`, `.tool-versions`, `pom.xml` / `build.gradle` toolchains.

## Containers and VMs

| Tool | Size | Native cleanup |
|---|---|---|
| Docker | `docker system df -v` | `docker image prune`, `docker builder prune`; `docker system prune` (review its warning). Volumes (`docker volume ls`) often hold databases → 🔴 |
| Podman | `podman system df` | `podman system prune` |
| VMs (UTM, Parallels, VirtualBox, Android emulators) | VM folder size | Delete from the VM manager; each VM is 🔴 until the user confirms it is unused |

## IDEs and build artifacts

- JetBrains: old version folders under `~/Library/Application Support/JetBrains` and
  `~/Library/Caches/JetBrains` (macOS) — keep the version in use; the Toolbox app can remove old
  ones.
- VS Code: `~/Library/Application Support/Code/Cache*`, `CachedData` → 🟢.
- Xcode: `~/Library/Developer/Xcode/DerivedData` → 🟢; simulators: list with
  `xcrun simctl list devices unavailable`, then `xcrun simctl delete unavailable` once the user
  agrees (it removes their data too); old device support folders → 🟡.
- Build outputs inside projects (`node_modules`, `target`, `build`, `dist`, `.next`,
  `__pycache__`): 🟢 for inactive projects once nothing was edited or built by hand inside them,
  🔴 for the ones the user works on this week (a reinstall mid-task costs real time). Find them
  with
  `find ~ -xdev -type d \( -name node_modules -o -name target \) -prune -exec du -sh {} + 2>/dev/null | sort -rh | head -30`.

## Migrations

Replacing a tool (Intel Homebrew under `/usr/local` on Apple Silicon, Anaconda with uv, an old
database server) frees space but is its own project. When the user wants it, keep this order:

1. **Inventory** what depends on the old tool: what was installed on purpose, environments,
   services and their data, shell config lines, IDE paths.
2. **Back up the data**, not just lists: database files, environments the user still needs,
   config. Confirm the backup opens.
3. **Install the new tool next to the old one.** Nothing is removed yet.
4. **Move the user's work over** and **run their real workflow** on the new tool.
5. **Remove the old tool through its own uninstaller**, one group at a time, each with explicit
   approval. Files whose owner is unclear stay.
6. **Edit shell config by removing only the old tool's lines**, keeping a dated copy of the file.

Ask for a second opinion on the plan (another agent or a fresh session) before step 5 when it
touches several system folders.

# Where the space goes

Measuring commands and the usual suspects per OS. The measuring and big-file commands only read.
The "native way to shrink it" column is for step 3, after the user has decided.

## Contents

- Measuring
- macOS
- Windows
- Linux
- Big files and heuristics

## Measuring

| Goal | macOS / Linux | Windows (PowerShell) |
|---|---|---|
| Free space per volume | `df -h` | `Get-PSDrive -PSProvider FileSystem` |
| Biggest folders in home | `du -h -d 1 ~ 2>/dev/null \| sort -rh \| head -30` | `Get-ChildItem $HOME -Directory -Force \| ForEach-Object { [pscustomobject]@{ Path = $_.FullName; GB = [math]::Round(((Get-ChildItem $_.FullName -Recurse -Force -File -ErrorAction SilentlyContinue \| Measure-Object Length -Sum).Sum) / 1GB, 2) } } \| Sort-Object GB -Descending \| Select-Object -First 30` |
| Drill one level down | `du -h -d 1 <dir> 2>/dev/null \| sort -rh \| head -15` | same as above with `<dir>` instead of `$HOME` |

Stop drilling when entries are under ~50 MB or a single file explains the size.

Visual tools help a non-technical user see the picture: the OS's own Storage screen first; then
GrandPerspective or DaisyDisk (macOS), WizTree or WinDirStat (Windows), Disk Usage Analyzer /
`ncdu` (Linux).

## macOS

Start with **System Settings → General → Storage**: it sizes Photos, Messages, Apps, iCloud Drive
and offers built-in recommendations (Store in iCloud, Optimise Storage, empty Trash automatically).

| Location | What it is | Native way to shrink it |
|---|---|---|
| `~/Pictures/Photos Library.photoslibrary` | Photos library | iCloud Photos → "Optimise Mac Storage"; or move the library to an external disk via Photos |
| `~/Library/Application Support/MobileSync/Backup` | iPhone / iPad backups | Finder → device → Manage Backups; keep the newest per device |
| `~/Library/Messages/Attachments` | iMessage photos and videos | Settings → Storage → Messages; Messages → "Keep messages" |
| `~/Library/Group Containers/*Telegram*`, `*whatsapp*` | Messenger media and cache | In the app: Telegram → Data and Storage → Storage Usage; WhatsApp → Storage and Data |
| `~/Library/Containers/com.apple.mail/Data/Library/Mail Downloads` | Copies of opened mail attachments | 🟡: clear once the mails and attachments are still on the server |
| `~/Downloads`, `~/Desktop`, `~/Movies` | The user's own files | User decides; often 🟠 |
| `*.dmg`, `*.pkg` anywhere | Installers | 🟢 once the app is installed and the installer can be downloaded again |
| `/Applications` | Apps | Uninstall unused apps; large creative apps may keep libraries in `/Library/Application Support/<App>` — remove those through the app's own content manager |
| `~/Library/Caches` | App caches | 🟢 per app once its owner is known, preferably while the app is closed |
| `~/.Trash` | Trash | Ask before emptying: it may be someone's undo |

Local Time Machine snapshots: `tmutil listlocalsnapshots /` (read-only). See SKILL.md step 4
before touching them.

## Windows

Start with **Settings → System → Storage**: it shows categories and **Cleanup recommendations**
(temporary files, large or unused files, files synced to the cloud, unused apps). **Storage Sense**
automates cleanup; depending on its settings it also empties Downloads and the Recycle Bin, so
review them before turning it on.

| Location | What it is | Native way to shrink it |
|---|---|---|
| `%TEMP%`, Windows temporary files | Temp files | Storage → Temporary files |
| `C:\Windows.old` | Previous Windows install after an upgrade | Storage → Temporary files → "Previous Windows installation(s)" |
| `C:\Windows\WinSxS` | Component store | Only via `Dism /Online /Cleanup-Image /StartComponentCleanup` (admin) |
| `%USERPROFILE%\Downloads`, `Videos`, `Desktop` | The user's own files | User decides; OneDrive "Free up space" keeps them online-only |
| `%LOCALAPPDATA%\<App>\Cache` | App caches | In-app clear first |
| `hiberfil.sys`, `pagefile.sys` | Hibernation / paging | System files; leave unless the user knowingly changes the setting |

## Linux

| Location | What it is | Native way to shrink it |
|---|---|---|
| `~/.cache` | User caches | 🟢 per app |
| `/var/log/journal` | systemd journal | `journalctl --disk-usage`; shrink with `sudo journalctl --vacuum-time=2weeks` |
| `/var/cache/apt`, `/var/cache/dnf` | Package downloads | `sudo apt clean` / `sudo dnf clean all` |
| unused packages | Dependencies nothing needs | preview `apt-get -s autoremove`, then `sudo apt autoremove` |
| snaps / flatpaks | Old revisions, unused runtimes | `snap list --all` (disabled revisions); `flatpak uninstall --unused` |
| `~/.local/share/Trash` | Trash | Ask before emptying |

## Big files and heuristics

```bash
# macOS / Linux: files over 500 MB in the home folder (this volume only), biggest first
find ~ -xdev -type f -size +500M -exec du -h {} + 2>/dev/null | sort -rh | head -40
```

```powershell
# Windows
Get-ChildItem $HOME -Recurse -File -Force -ErrorAction SilentlyContinue |
  Where-Object Length -gt 500MB | Sort-Object Length -Descending |
  Select-Object FullName, @{n='GB';e={[math]::Round($_.Length/1GB,2)}} -First 40
```

- Untouched for a year and over 100 MB → good 🟠 candidate.
- Large files in odd places (home root, Desktop) that look like exports or database dumps → 🔴,
  and possibly sensitive: ask the user what they are rather than opening them.
- A folder named after a tool nobody mentioned → 🔴 until its owner is known.
- Space that stays "used" after deleting: Trash, files held open by running apps (`lsof +L1` on
  macOS/Linux), snapshots.

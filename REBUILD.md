# Nscale Motion — rebuild from nothing

If a machine is lost, an account is locked, or the repo is gone, this is the order to get back to a working
setup. Keep a copy of this file outside the repo (Google Drive, iCloud, a printout) — it is the one document
that explains where everything else is.

Last checked: 6 Dec 2026. Panel versions then: After Effects 2.7.0, Premiere Pro 1.5.0.

---

## 1. Where everything lives

| Thing | Where | Notes |
|---|---|---|
| Source code, template project, catalogues, mogrts, library page | GitHub `dougturnerct-droid/nscale-motion`, branch `main` | The repo is the product. Everything below is reproducible from it except the three credentials in §2. |
| Released packages (`.zxp`) | GitHub Releases on the same repo, tags `v2.7.0` etc. | `install.sh` downloads `releases/latest`. Rebuildable from source with `build/release.sh`. |
| Local backups | `~/Backups/nscale-motion/` on the laptop | `*.bundle` = full git history; `*.tgz` = working tree incl. `build/cert`; `notion.json` = Notion token. Written daily 12:30 + at login by `build/backup.sh` (launchd `com.nscale.motion.backup`). |
| Template comps | `assets/templates.aep` in the repo | Cluster 01–05, end card, event post (`social-asset`). Built by the scripts in `dev/`, so they can be regenerated if the .aep is lost (see §6). |
| Motion library (reference page) | claude.ai artifact `https://claude.ai/artifact/DDnXbWJU8q7JQuXTmTNmiF`, mirrored at `library/index.html` in the repo | The repo copy is what the panel shows. |
| Panel UI design | Figma file `zrtnT36ODcOIKB4dA8NQF7` (page "Panel"), `btn` component set `4:49` | Button states, tab order. |
| End card design | Figma `a2YCznSZbikBfxjx29MY7A`, node `15187:75456` | |
| Motion language deck | Figma Slides `TqAil1fYUHl2NwaGS0QuE5` ("One motion language for Nscale") | Source of truth for tokens; the `CLAUDE.md` in the repo repeats the agreed values. |
| Notion "Social posts" database | Under "Motion System" in the nscale Notion workspace. Data source `41dcaf6b-fadc-81cb-8c96-000bbbbbfd8d`, page `41dcaf6bfadc8135a40df95667d3018d` | Panel pulls rows with Status = Ready. Template select names must equal `notion` in `assets/templates.json`. |
| Review inbox | Google Drive folder "Claude inbox", id `1G5DWYizOq3DJAvg0N1HMmN_xv8tPqlUK` | Send tab writes `<comp>_vNN.json/.mp4/_sheet.png` + `latest.txt` here. |
| Working notes for Claude | `CLAUDE.md` in the repo | Tokens, conventions, gotchas. Read it before touching code. |

## 2. Credentials you must recreate or restore (not in git)

1. **GitHub access** — the repo owner is the `dougturnerct-droid` account. A personal access token (classic, `repo` scope) is in the macOS keychain of each working Mac for `git push`; `gh auth login` holds a separate one for `build/release.sh`. If the account is lost: fork or re-upload the repo from the latest `.bundle` to a new account and change `REPO` in `install.sh`, `index.html` (`NOTION`/update check), `premiere/ppro/index.html` and `build/release.sh`.
2. **Signing certificate** — `build/cert/` (gitignored): `cert.p12` + `password.txt`. Restore from the `.tgz` backup. If gone, `build/sign.sh` makes a new self-signed one on first run; existing installs don't care (CEP checks the signature of what's installed, not continuity), but ship the next release normally.
3. **Notion token** — `~/Library/Application Support/Nscale Motion/notion.json` → `{"token":"ntn_…"}`. Restore from the backup folder or paste the shared internal integration token into the panel (Templates → Notion → Connection). If the integration itself is gone: Notion → Settings → Integrations → new internal integration, share the Social posts database with it.

## 3. A new Mac, step by step

```
# 1. tools
xcode-select --install
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
brew install gh node
gh auth login                      # GitHub CLI, for releases

# 2. the repo (pick one)
git clone https://github.com/dougturnerct-droid/nscale-motion ~/Documents/nscale-motion
#   or, from a backup bundle:
git clone ~/Backups/nscale-motion/nscale-motion-<latest>.bundle ~/Documents/nscale-motion
cd ~/Documents/nscale-motion && git remote set-url origin https://github.com/dougturnerct-droid/nscale-motion

# 3. things not in git
tar -xzf ~/Backups/nscale-motion/nscale-motion-<latest>.tgz -C /tmp
cp -R /tmp/nscale-motion/build/cert ~/Documents/nscale-motion/build/
mkdir -p ~/Library/Application\ Support/Nscale\ Motion
cp ~/Backups/nscale-motion/notion.json ~/Library/Application\ Support/Nscale\ Motion/

# 4. dev install of both panels (reads the repo live)
cd ~/Library/Application\ Support/Adobe/CEP/extensions/
ln -s ~/Documents/nscale-motion com.nscale.motion
ln -s ~/Documents/nscale-motion/premiere com.nscale.motion.ppro
defaults write com.adobe.CSXS.11 PlayerDebugMode 1
defaults write com.adobe.CSXS.12 PlayerDebugMode 1
killall cfprefsd
#   (never leave another copy of the extension in that folder — CEP registers every folder by manifest ID)

# 5. backups
chmod +x ~/Documents/nscale-motion/build/backup.sh
sed "s|__HOME__|$HOME|g" ~/Documents/nscale-motion/build/com.nscale.motion.backup.plist > ~/Library/LaunchAgents/com.nscale.motion.backup.plist
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.nscale.motion.backup.plist
```

Fonts: DM Sans and DM Mono via Adobe Fonts (activate in Creative Cloud) — the template comps and the panel use them.
Relaunch After Effects and Premiere; Window → Extensions → Nscale Motion.

For a user who only needs the panels (no dev setup): `curl -fsSL https://raw.githubusercontent.com/dougturnerct-droid/nscale-motion/main/install.sh | sh`.

## 4. Releasing

1. Bump `CSXS/manifest.xml` (ExtensionBundleVersion + both Extension Version) and, if Premiere changed, `premiere/CSXS/manifest.xml`.
2. Add a `## x.y.z — date` section at the top of `CHANGELOG.md`.
3. Commit, then `./build/release.sh`. It signs both panels, writes `version.json` and the `BUILT` stamps, tags `v<AE version>`, uploads both `.zxp` to GitHub Releases. Installed panels show an "Update available" bar on next launch.

## 5. If GitHub is gone

- The newest `.bundle` in `~/Backups/nscale-motion/` is the whole history: `git clone <bundle> nscale-motion`.
- Create a new empty repo anywhere, `git remote set-url origin <new url>`, `git push --all && git push --tags`.
- Change `REPO`/URLs as listed in §2.1, run a release so `releases/latest` exists, and give users the new install line.

## 6. If the template project is gone

`assets/templates.aep` is in git, so this only matters if every copy is lost. The comps can be regenerated from `dev/`:

| Comp | Build | Animate | Extras |
|---|---|---|---|
| cluster-01 · stat card | `build-cluster-01.jsx` | `animate-cluster-01.jsx` | `add-window-matte.jsx`, `add-exit-reverse.jsx` |
| cluster-02 · rack grid | `build-cluster-02.jsx` | `animate-cluster-02.jsx` + hand-made line keys (from outside, s, move) | `count-cluster-02-metrics.jsx`, `move-counts-cluster-02.jsx`, `exit-grid-cluster-02.jsx` |
| cluster-03 · spec table | `build-cluster-03.jsx` | `draw-lines-cluster-03.jsx`, `add-exit-reverse.jsx`, `reorder-row-exit.jsx` | |
| cluster-04 · tests | `build-cluster-04.jsx` | `animate-cluster-04.jsx`, `match-cut-cluster-04.jsx`, `add-exit-reverse.jsx`, `reorder-row-exit.jsx` | |
| cluster-05 · handover | `build-cluster-05.jsx` | `animate-cluster-05.jsx`, `add-window-matte.jsx`, `add-exit-reverse.jsx` | |
| end card | `build-end-card.jsx` | `animate-end-card.jsx` (runs the exit itself) | |

All comps 1080×1080, 60 fps (`set-60fps.jsx` converts). Then Templates → Build cluster cards to regenerate the mogrts into `premiere/Mogrts/`. The event post comp (`social-asset`) was hand-built; it has no build script.

## 7. If the Notion database is gone

Recreate "Social posts" with: title `Post`; `Template` (select: Event post, Quote post, Cluster 01 Stat card, Cluster 02 Rack grid, Cluster 03 Spec table, Cluster 04 Test results, Cluster 05 Handover, End card); `Status` (status: Draft, Ready, Sent to Media Encoder, Rendered, Failed); checkboxes `Light`, `Dark`; text `File name`, `Notes`, `Output`, `Panel notes`, `Rendered by`; date `Event date`, `Rendered at`; person `Requested by`. Put the new data-source id in `NOTION.dataSource` and the page URL in `NOTION.dbUrl` in `index.html`. Page bodies are either `### Field` headings with the copy under them or a Field | Word count | Copy table; rows titled `TEMPLATE …` are examples.

## 8. Who to tell

Motion language or behaviour changes: Hamish and Jack. Token names, CSS variables, `data-motion` attributes: Jonas. Anything in the design-system Figma file: Hamish.

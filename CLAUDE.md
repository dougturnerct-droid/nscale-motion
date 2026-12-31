# Nscale Motion — working notes for Claude

Two Adobe CEP panels that apply Nscale's motion language and fill branded templates. Owner: Doug Turner
(freelance, Webflow background, no hand-written CSS — explain code at that level, give full files not snippets).
Work in this repo on whichever Mac is open; git is the only sync between the mini and the laptop.

## Layout
- `index.html` — After Effects panel (all panel JS inline). `jsx/host.jsx` — ExtendScript it calls via `bridge.run(action, payload)`.
- `premiere/ppro/index.html` + `premiere/ppro/jsx/host.jsx` — Premiere panel. `premiere/templates.json` its catalogue, `premiere/Mogrts/` the shipped .mogrt files, `premiere/thumbs/` card pictures.
- `assets/templates.aep` — the AE template project (one comp per template). `assets/templates.json` — the AE catalogue: folders → templates → fields. `assets/thumbs/` card pictures (`title`, `sub`, `thumb` label the cards in the Templates tab).
- `dev/` — one-off build/animate scripts for the template comps, run from AE (panel Text tab → "Run latest" runs the newest file by mtime, or File → Scripts → Run Script File). `scripts/` — the mogrt exporters the panel bundles (`runBundled`).
- `library/index.html` — the motion library page shown in the Library tab (mirrors the claude.ai artifact).
- `build/release.sh` — signs both panels, writes `version.json`, stamps `BUILT`, tags `v<AE version>`, uploads to GitHub Releases. Needs `gh` signed in. `build/cert/` is gitignored (local on each Mac).
- `install.sh` — the one-line installer users run (`curl … | sh`); `NSM_ONLY=ppro` for Premiere only.

## Versions
- AE version in `CSXS/manifest.xml` (ExtensionBundleVersion + both Extension Version). Premiere in `premiere/CSXS/manifest.xml`. Bump both when their files change, add a `## x.y.z — date` section to `CHANGELOG.md`, commit, then `./build/release.sh`.
- Installed panels compare their version to `version.json` on GitHub and show an update bar.
- Dev installs: `~/Library/Application Support/Adobe/CEP/extensions/com.nscale.motion` → symlink to this repo, `…/com.nscale.motion.ppro` → `premiere/`. Needs `defaults write com.adobe.CSXS.11/12 PlayerDebugMode 1`. Never leave a `.bak` copy inside that folder — CEP registers every folder by manifest ID and the panel goes grey. Relaunch the app after changing manifests; closing/reopening the panel is enough for HTML changes.

## ExtendScript rules (host.jsx, dev/, scripts/)
- ES3 only: no `let`/`const`/arrows/`JSON`. ASCII only — write `·` as `·` (layer names use "Theme · controls", "Frame · left" etc.).
- `$.fileName` is unreliable when run from the panel; the panel passes `root: EXT_ROOT` and host calls `nsmSetExt(p)`. Dev scripts that need sibling files try `$.fileName`, then `NSM_EXT`, then `app.project.file.parent.parent`.
- `sourceRectAtTime(t)` takes layer time: subtract `layer.startTime`.
- Shape groups: reference by name, never `content(1)` indexing. Rebuild group contents on each run rather than patching.
- Keyframe labels are the convention the exit script depends on: enter 9 (green), exit 1 (red), move 8 (blue), line 2 (yellow).
- `dev/add-exit-reverse.jsx` mirrors the whole enter as the exit, ending at the work-area end; it skips effects named Progress / Pass / Count / *count and separated Position.
- Bezier → AE ease: out influence = x1·100, out speed = (y1/x1)·Δ/T; in influence = (1−x2)·100, in speed = ((1−y2)/(1−x2))·Δ/T. Clamp influence 0.1–100. Set BEZIER + no auto/continuous first.

## Motion tokens (Expressive unless stated; 60 fps comps)
- Steps: xs 217 ms/13f, s 350/21f, m 567/34f, l 917/55f, xl 1483/89f, xxl 2400/144f. Productive is the same scale two steps down (xs 50 … xxl 917).
- Curves: enter (0.3,0.3,0.15,1), exit (0.85,0,0.7,0.7), move (0.5,0.13,0.3,1), line (0.6,0,0.8,0.5). Productive: enter (0.2,0.8,0.3,1), exit (0.7,0,0.8,0.2), move (0.65,0,0.35,1), line (0.55,0,0.9,0.55).
- Rise 24 px; carry-through 32 px (12 Productive). Units rise + fade as one; nothing inside a unit moves on its own. No overshoot, no bounce, no blur, no idle loops. Exit = enter reversed.
- Full reference: the Library tab, and the nscale-motion-system skill if available.

## Templates
- Split screens are separate: `assets/split-screens.aep` + `assets/split-media/`, catalogue `kind: split`. See TEMPLATES.md before touching the rig.
- The logo stinger is separate too: `assets/logo-stinger.aep`, built by `dev/build-logo-stinger.jsx`.
- So is the brand transition: `assets/brand-transition.aep`, built by `dev/build-brand-transition.jsx`. `cutAt` in the catalogues puts its cut on the playhead.
- Cluster cards 01–05 (1080×1080, transparent, 60 fps) and the end card live in `templates.aep`. Fields in `templates.json` map to text layers of the same name, or effect controls on "Theme · controls". Stat count-ups read the "Count" slider; the panel re-keys it to the typed number.
- Mogrts: Templates tab → Build cluster cards runs `scripts/nscale_cluster_to_mogrt.jsx`; save into `premiere/Mogrts/` and commit. Name = "Nscale - <template name> - 1x1" (file-safe, no colons).
- Notion: "Social posts" database under Motion System (data source `41dcaf6b-fadc-81cb-8c96-000bbbbbfd8d`). Template select names = `notion` in `templates.json`. Page body = either `### Field` headings with the copy under them, or a Field | Word count | Copy table. Rows titled `TEMPLATE …` are examples and never render. The panel pulls Status = Ready, renders via Media Encoder, writes back Output / Rendered by / Rendered at.

## Templates page (both panels)
- After Effects: the `TP` module in `index.html` draws `#tab-social`; `renderSocial` is only the Posts tab. Premiere: the whole of `premiere/ppro/index.html`. The `.nsp` styles are the same in both files: change them together.
- Catalogue keys it uses: `design` + `style` (templates on one card), `about`, `category`, `more` on a field, `styleField` (AE). Without them a card uses `title`, `sub` and the folder.
- AE marks what it places: comp comment `nscale-template:<id>`, or `[nscale-template <id> <placement> <layer>]` on each layer. Updating depends on these: don't clear them.
- Updates send only changed fields plus the selection's key, and the host refuses if the selection has moved (`nspPatch`, `tplPatch`).
- The panels run Chromium 99: no `light-dark()`, `:has()`, popover, `color-mix()` or `@starting-style`.

## Deliver tab (Premiere)
- All in `premiere/ppro/deliver/`: `deliver.js` (tab), `deliver.jsx` (Premiere), `handover.js` (packing), `files.js` (names, folders, notes), `presets.js` + `presets/*.epr`. `index.html` only calls `Deliver.body()`, `foot()` and `refresh()`, so it can be lifted out. The `.js` helpers run in Node, which `premiere/CSXS/manifest.xml` switches on.
- Draft and Check get their frame size from the sequence's shorter side when rendering; Final follows the sequence.
- It uses `sequence.exportAsProject` and copies files itself. `projectManager` takes unrelated clips and leaves old relative paths. A moved project opens offline until `repair()` rewrites its paths, which is what Open a handover does.
- Never save, change or close the editor's project, and never delete or overwrite a file.

## Review loop
- Doug sends a comp from the panel's Send tab to Drive "Claude inbox" (folder `1G5DWYizOq3DJAvg0N1HMmN_xv8tPqlUK`) and says "inbox". Read the newest `<comp>_vNN.json` (the dump carries his note), the `_sheet.png` contact sheet (2040×1656, 4×3 cells of 510×552, comp inside a cell at x 18–496, y 57–535, bg (20,20,20) alpha 0) and the mp4. Don't trust the cached `latest.txt`.
- Thumbnails: crop cell row 1 col 1 (fully in) of the last sheet.

## Sign-offs to flag
- Token names/values, CSS variable names, `data-motion` attributes: Jonas. Motion library / behaviour changes: Hamish and Jack. Motion collections or styles in the design-system Figma file: Hamish.

# Nscale Motion — agent handover

For an agent taking over the Nscale Motion project (the After Effects + Premiere panels and the "send to Claude" review
loop). Written 29 Dec 2026. Read `CLAUDE.md` in the repo as well: it holds the coding rules and is kept current.

## 1. Who and what

- **Owner:** Doug Turner, designer/filmmaker, Nscale (contract). Webflow background, no hand-written CSS: explain code at
  that level, give full files not snippets. Direct and plain. Research-and-synthesis tool, not a thinking partner: present
  information and options, don't narrate his state of mind, ask what he thinks before interpreting.
- **Project:** two Adobe CEP panels that apply Nscale's motion language and fill branded templates.
  - After Effects panel "Nscale Motion" (`index.html` + `jsx/host.jsx`), v2.10.0.
  - Premiere panel (`premiere/`), v1.7.0. Installs mogrts from `premiere/Mogrts/` or the shared Drive folder.
- **Repo:** GitHub `dougturnerct-droid/nscale-motion`, main branch. Local clone `~/Documents/nscale-motion` on Doug's
  laptop `nsc-lt-xjy7` (user `doug.turner.ct`). The Mac mini is being decommissioned; the laptop is the machine.
- **Release:** `./build/release.sh` from Terminal on the laptop (needs `gh` signed in). Bump versions in both
  `CSXS/manifest.xml` files, add a `## x.y.z — date` section to `CHANGELOG.md`, commit, run it. It signs, tags, uploads to
  GitHub Releases and copies `premiere/Mogrts` to Drive. Users update with the one-liner in the README.

## 2. Access the agent needs

| Need | How | Notes |
|---|---|---|
| Repo files | Linked laptop folder `~/Documents/nscale-motion` (file bridge + shell) | Deliver scripts by writing files into `dev/` or `scripts/`. Git commits work from the shell with `-c user.name="Doug Turner" -c user.email="doug.turner.ct@nscale.com"`; delete stale `.git/*.lock` after (needs the delete permission). **Push does not work from the bridge** — Doug pushes from Terminal. |
| Review loop | Google Drive connector | Inbox folder id `1G5DWYizOq3DJAvg0N1HMmN_xv8tPqlUK` ("Claude inbox", inside Doug's private `Doug-ops_Motion`). |
| Design source | Figma connector | Lower thirds file `Y3mZQv5HmtPtN7KsYZpv9L` (set `83:92`, screens section `89:634`). Motion deck (Slides) `TqAil1fYUHl2NwaGS0QuE5`. Scratch file for motion tests `97TPyK3pchLkLb9bzJM6bi`. |
| Social queue | Notion connector | "Social posts" database, data source `41dcaf6b-fadc-81cb-8c96-000bbbbbfd8d`. The panel's own Notion integration token was **never created** (TechOps/Security review pending; Manu owns the ticket). |
| Shared assets | Drive | Motion `1fcM-Uo4HWYr8h6vFKaXY-LeoKKVgvewI` → `00 Admin, 01 Projects, 02 Library (Footage, Brand assets, Mogrts, Motion language, Templates, Video Graphics), 03 Tools, 99 Archive`. Mogrts `1IBXyusQNjMW2HQPcusquXnl7yKzr_sF2`. Video Graphics `1Ln-G0Y73ddUpfxR9vBV56lbrjF3-T4MR` (README doc inside). |

Never put tokens or certificates in the repo, the ticket, chat, or the Drive folder: `build/cert/` is gitignored and
local; a Notion token, if one is ever issued, lives only in `~/Library/Application Support/Nscale Motion/notion.json`.
`assets/templates.aep` is laptop-only (binary, unmergeable); never try to merge or regenerate it.

## 3. The "send to Claude" loop (the main way work arrives)

1. Doug opens a comp in AE, writes a note in the panel's **Send** tab and presses Send. The panel uploads to the inbox:
   - `<name>_vNN.json` — comp dump: size, fps, work area, `moment`, his `note` (the instruction), every layer with
     transform/effects/shape props, keyframes with `t`, `v`, `label`, `easeIn`/`easeOut` `[speed, influence]`, text documents.
   - `<name>_vNN_sheet.png` — contact sheet (2040×1026 for 12 cells, 4 columns), frame number and time per cell.
   - `<name>_vNN.mp4` — half-res draft render of the work area.
   - `latest.txt` — **cached and unreliable; ignore it.** List the folder by `modifiedTime desc` instead.
2. He says **"inbox"** in chat. Read the newest json first (the `note` is the brief), look at the sheet, watch the mp4 if
   timing matters. The Send tab sends the *active* comp — check the `comp` name in the json matches what the note says;
   he has sent the wrong comp twice.
3. Derive curves from the dump: for a key pair with duration T and change d, `x1 = outInf/100`, `y1 = |outSpeed|·T/d·x1`,
   `x2 = 1 − inInf/100`, `y2 = 1 − |inSpeed|·T/d·(1−x2)`. Match against the token curves below.
4. Deliver scripts as files into `dev/` (one-offs) or `scripts/` (bundled exporters) on the laptop; he runs them from AE
   (File › Scripts › Run Script File, or the panel's **Run latest** which runs the newest `.jsx` in his Scripts folder).
   Then update the catalogues, `TEMPLATES.md`, `CHANGELOG.md`, commit, tell him to push.

## 4. Non-negotiable coding rules (summary of CLAUDE.md)

- ExtendScript is **ES3 and ASCII only**: no `let`/`const`/arrows/`JSON`/trailing commas; write `·` as `\u00b7`.
  Layer `Theme \u00b7 controls` is the per-comp control null.
- `$.fileName` is unreliable from the panel; the panel passes `root: EXT_ROOT`, host calls `nsmSetExt(p)`.
- Keyframe labels are a contract: enter 9, exit 1, move 8, line 2 (the panel re-times by label).
- Bezier → AE ease: out influence `x1·100`, out speed `(y1/x1)·Δ/T`; in influence `(1−x2)·100`, in speed
  `((1−y2)/(1−x2))·Δ/T`; clamp influence 0.1–100; set BEZIER, auto/continuous off, before setting eases.
- Catalogue (`assets/templates.json`): folders → templates → `fields`. `type: text` → text layer of that `layer` name;
  `number`/`slider`/`checkbox` → effect control of that name on the controls null. `kind: event` → event pipeline.
  `alpha: true` → ProRes 4444 .mov. `place: layers` → "Add to open comp" copies layers in instead of a precomp.
- Premiere catalogue (`premiere/templates.json`): `file` with `{format}`, `formats`, `fields` (`param` = Essential
  Graphics name), optional `note` (callout, `**bold**`) and `ae` (AE template id with `{format}` → enables **Send to
  After Effects**).
- Dropdown controls (`setPropertyParameters`) fail on Doug's AE: use sliders with a comment (1 = …, 2 = …).

## 5. Motion tokens (60 fps)

| Step | Productive | Expressive |
|---|---|---|
| xs | 3f | 13f |
| s | 8f | 21f |
| m | 13f | 34f |
| l | 21f | 55f |
| xl | 34f | 89f |
| xxl | 55f | 144f |

Curves — Expressive: enter (0.3, 0.3, 0.15, 1), exit (0.85, 0, 0.7, 0.7), move (0.5, 0.13, 0.3, 1), line (0.6, 0, 0.8, 0.5).
Productive: enter (0.2, 0.8, 0.3, 1), exit (0.7, 0, 0.8, 0.2), move (0.65, 0, 0.35, 1), line (0.55, 0, 0.9, 0.55).
Rise 24 px (placeholder), carry-through 32 / 12 px. No overshoot, no bounce, no blur on motion, no idle loops; exit =
enter reversed. Colours: chalk #FDFFF8, midnight #040E27, brand blue #0F41F3, frost #E1EAF9, spearmint #00DF99.
Type: DM Sans (Adobe Fonts) — Black for names/headings, Regular for roles.

## 6. State of the templates (29 Dec 2026)

- **Cluster cards 01–05, end card, event post (`social-asset`)** — done, in `templates.aep`, catalogued, mogrts shipped.
- **Text moves** (Slide in by word, Rise by line, Rise by word, Type) — done, v2.9.0 added the Productive/Expressive switch
  and per-move options.
- **Lower thirds** — rebuilt in Dec 2026 from Figma `lower-thirds-01`. `dev/build-lower-third.jsx` builds ten comps
  (`lower-third_<1920|1080|9x16|4x5|4K>[_box]`): `Name`, `Role`, optional `Role 2`, `Line` + `Dot` on the box's top
  edge, box that follows the text, controls `Accent` (1 chalk / 2 blue), `Background` (1 none / 2 faded dark), `Blur`,
  `Box opacity`, `Position` (1 default / 2 alternative / 3 flush), pads/gap/box %. Enter/exit baked from Doug's
  layouts with labels. `dev/export-lower-third-variants.jsx` renders both accents. `scripts/nscale_lower_third_to_mogrt.jsx`
  exports every format for Premiere. **Rule: the blurred box is AE-only** (an adjustment layer can't see footage outside
  its comp, so neither a precomp, a .mov nor a mogrt can blur); Premiere gets a flat 40% box and a "Send to After
  Effects" button that hands the fields to the AE panel via `~/Library/Application Support/Nscale Motion/handoff.json`.
- **Untested on Doug's machine** as of the last session: "Add to open comp" as layers (matte re-link), the Premiere →
  AE handoff, ProRes 4444 alpha renders. v2.10.0 / 1.7.0 is committed but **not pushed or released**; the lower third
  mogrts in `premiere/Mogrts` are still the November files until he runs the export.

## 7. Open items

1. Doug: rebuild lower thirds in `templates.aep`, run the mogrt export into `premiere/Mogrts`, commit, `git push`,
   `./build/release.sh`.
2. Event post scripts (`dev/build-event-post.jsx`, `dev/animate-event-post.jsx`) once he sends `social-asset` through the inbox.
3. Figma: lower thirds 9:16 bottom safe margin (currently 400; LinkedIn's own diagram says 560; Doug thinks 560 is too
   high) and right margin (suggested 210). 16:9 has no finished screen in Figma; AE uses box 48/40.
4. Notion token: waiting on Security via Manu (TechOps). Proposal sent: per-person tokens, file in Application Support.
5. Motion tokens Figma plugin (`nscale-motion-tokens.zip`, rebuilt Dec 2026) — not yet run in a file.
6. Editor-facing note for working via Dynamic Link (install, fonts, templates.aep, Replace With AE Composition).

## 8. Sign-offs to flag

Token names/values, CSS variable names, `data-motion` attributes → **Jonas**. Motion language or behaviour changes →
**Hamish** and **Jack**. Motion variables/styles in the Identity System Figma library → **Hamish**.

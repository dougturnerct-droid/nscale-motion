# Nscale Motion panel — how templates work

The After Effects panel (`index.html` + `jsx/host.jsx`) and the Premiere panel (`premiere/ppro/`) share one idea: a
template is a comp in `assets/templates.aep`, described by an entry in a catalogue JSON, filled by naming layers.
Nothing is hard-coded per template in the panel; add an entry and a comp and it appears.

## The pieces

| Piece | Where | What it does |
|---|---|---|
| Template project | `assets/templates.aep` | One comp per template. The panel copies the comp, fills it, renders or drops it into your comp. |
| AE catalogue | `assets/templates.json` | Folders → templates → fields. Drives the Templates tab: folder buttons, cards, the form. |
| Thumbnails | `assets/thumbs/<id>.png` | 300 px square, shown on the card. `thumb` in the catalogue overrides the path. |
| Fill logic | `jsx/host.jsx` → `socialRun` / `socialFillGeneric` | Reads the job from the panel, sets text and controls, renders via Media Encoder or adds the comp at the playhead. |
| Premiere catalogue | `premiere/templates.json` | Same shape, but each template is a `.mogrt` in `premiere/Mogrts/` with Essential Graphics fields. |
| Mogrt builders | `scripts/*.jsx` (bundled with the panel) | Templates tab → "Build…" buttons. Export `templates.aep` comps as `.mogrt` with the catalogue's fields exposed. |
| Build / animate scripts | `dev/` | One-off ExtendScripts that build and animate the comps. Not shipped. Run from the Text tab (Run latest) or File → Scripts. |

## A template entry (AE)

```json
{
  "id": "cluster-01",                 // folder path + id is the key everywhere (thumbs, Notion, Premiere)
  "name": "01 Stat card",             // form heading; also the mogrt file name
  "title": "Cluster 01", "sub": "stat card",   // card labels in the Templates tab
  "comp": "cluster-01 \u00b7 stat card",       // the comp in templates.aep, exact name
  "notion": "Cluster 01 Stat card",   // the Template select option in the Social posts database
  "size": "1x1", "dark": true, "built": true,
  "fields": [
    { "name": "Tag",       "layer": "Tag label", "type": "text",     "placeholder": "Latest cluster handover" },
    { "name": "Stat",      "layer": "Stat",      "type": "text",     "hint": "number then suffix" },
    { "name": "Racks",     "layer": "Racks",     "type": "number",   "min": 0, "max": 5000, "default": 43 },
    { "name": "Show logo", "layer": "Show logo", "type": "checkbox", "default": true }
  ]
}
```

How a field reaches the comp (`socialFillGeneric`):

- `type: text` → the text layer named `layer` gets the value. Multi-line is fine (`"multiline": true` gives a bigger box in the form).
- `type: number` / `checkbox` → the effect control named `layer` on the layer **`Theme · controls`** (a null; the `·` is `\u00b7`). Sliders keep their keyframes: the panel re-keys the *last* keyframe to the typed value, so a count-up still counts. Checkboxes set 1/0.
- A text field called **`Stat`** also re-keys the `Count` slider to the number at the front of the text, so stat cards count up to whatever was typed.
- `"kind": "event"` switches to the event pipeline (below) instead of the generic fill.

Folders nest: `folders[].folders[].templates[]`. The folder path becomes the folder button ("Data centres / Cluster handover").

## What a template comp needs

- 1080×1080 (social) or 1920×1080 (video), **60 fps**, transparent background unless the card has one.
- A null called `Theme · controls` with the number / checkbox fields as Slider / Checkbox Controls. Keep expressions reading from it rather than from magic numbers, so the panel can change one thing.
- Text layers named exactly as the catalogue's `layer` values.
- Keyframe labels: enter **9** (green), exit **1** (red), move **8** (blue), line **2** (yellow). `dev/add-exit-reverse.jsx` builds the exit from the enter using these; the mogrt builder protects the enter and exit as regions so stretching the clip in Premiere only lengthens the hold.
- Timings on the token steps (Expressive xs 13f, s 21f, m 34f, l 55f, xl 89f, xxl 144f; Productive is the same scale two steps down) and the house curves. The panel's Timing tab applies both to selected keys.
- Fonts: DM Sans / DM Mono (Adobe Fonts).

## Adding a new template, start to finish

1. Build the comp in `templates.aep` — by hand or with a `dev/build-*.jsx` script (the cluster cards and end card all have one, so they can be regenerated). Animate it (`dev/animate-*.jsx`) and run `add-exit-reverse.jsx` for the out.
2. Add the entry to `assets/templates.json` in the right folder; make a thumb (`assets/thumbs/<id>.png`, 300 px). The Send tab's contact sheet is the easiest source: crop the fully-in cell.
3. Reload the panel: Templates tab → the folder → the card → fill the form → Preview / Apply / Render.
4. Premiere: add the same template to `premiere/templates.json` (with `folder`, `title`, `sub`, `formats`, `fields` using `param` names) and export the `.mogrt` into `premiere/Mogrts/` with the matching `scripts/*_to_mogrt.jsx` builder. The release copies the Mogrts folder to Drive `Motion / 02 Library / Mogrts`.
5. Notion (optional): add the template name to the Social posts database's `Template` select and a `TEMPLATE · …` example row with a Field / Word count / Copy table.
6. Commit, bump the versions in `CSXS/manifest.xml` (and `premiere/CSXS/manifest.xml` if the mogrts changed), changelog, `./build/release.sh`.

## The event post (`kind: event`)

The one template that isn't the generic fill. Comp `social-asset`, built by hand, needs these layers:

| Layer | Type | Role |
|---|---|---|
| `Theme · controls` | null | `Dark mode` checkbox (the panel renders `_light` and `_dark` from it) |
| `Heading` | text | the event name. Point or box text, DM Sans, 135 px, leading 1.1 |
| `Subheading` ×2 | text | the top line (the higher one) and the bottom line; sorted by Y |
| `chip-date` | shape | a rect group + a text layer parented to it; the rect resizes to the text |
| `chip-loc` | shape | same; hidden when the Location chip is blank |
| `png-sequence_main` | footage | the glass element; the panel lowers it to clear the heading |

What `socialRun` does with a job: splits a long event name into two lines where the halves are most even (or honours your return), shrinks it below 135 px only if the widest line exceeds 860 px, resizes the two chips to their text and hides the location chip when empty, then measures how close the glass element comes to the heading over the work area and drops it just enough. Light and dark are rendered as separate files with `Dark mode` toggled. The fields in the catalogue are `Top line`, `Event name`, `Date chip`, `Location chip`.

### Scripts for the event template

There is no `dev/build-event-post.jsx` — the comp predates the script-built cards. Two scripts are worth having so it
can be regenerated and re-animated like the others:

- `dev/build-event-post.jsx` — rebuilds `social-asset` from the layout (layer names above, positions, type, the chip
  construction, the controls).
- `dev/animate-event-post.jsx` — the enter (tag/top line, heading by line, chips as units, glass element) with the
  labels, so `add-exit-reverse.jsx` can mirror it.

To write them I need the comp: open `social-asset` in `templates.aep` and send it from the Send tab (JSON + sheet),
and the scripts come back built from the actual positions and keyframes rather than guesses.

## Lower thirds (video)

`dev/build-lower-third.jsx` builds ten comps in `templates.aep`: `lower-third_<fmt>` and `lower-third_<fmt>_box` for
1920, 1080 (1:1), 9x16, 4x5 and 4K. Layers: `Name`, `Role`, `Role 2` (optional second line; blank = one line), `Dot`
(anchored at its centre on the box's top-right corner), `Line` (top edge, Trim Paths), `Box`, `Box matte`, `Blur`
(adjustment layer, alpha-matted to the box), all driven from `Theme · controls`: `Accent` (1 chalk, 2 brand blue),
`Background` (1 none, 2 faded dark), `Blur`, `Box opacity` (8 = Figma, over the blur), `Position` (1 default, 2
alternative, 3 flush; the px per format are in `SIZES.pos`), pads, gap, box width/height %, grow-from. The box and
line follow the text; two role lines make it taller. Enter/exit keyframes are baked in with the panel's labels.
`dev/export-lower-third-variants.jsx` renders every comp in both accents.

The catalogue has them under `Video / Lower thirds` with `place: layers`: **Add to open comp** copies the layers into the
edit comp above the selected clip (not a precomp), so the `Blur` adjustment layer can blur the footage. A precomp,
a rendered .mov, or a mogrt can't: an adjustment layer only sees layers in its own comp.

**Premiere gets the flat version.** `scripts/nscale_lower_third_to_mogrt.jsx` exports every `lower-third_*` comp as
`Nscale - Lower third[ box] - <format>.mogrt` with Name / Role / Role 2 / Accent / Position (+ Box opacity on the box,
set to 40, Blur off). The blurred box is After Effects only; editors who want that look send the clip to AE.

## Logo stinger

Five comps, `logo stinger · <size>`, in their own project `assets/logo-stinger.aep` (catalogue key `project`). They come from
Ilkay's v5 and are built by `dev/build-logo-stinger.jsx`. An interim version: no new design round yet.

- **Switches** on `Theme · controls`: `Animate out` (off: every animation is read no later than the hold, so the logo stays
  to the last frame) and `Blue background` (off: transparent).
- **`Logo · size`** is a null holding the logo's scale and centre. 16:9 keeps the designed size, the others use 60% of the width.
- The exit is the enter played backwards. To change the timing, change the build script and run it on the working copy in
  `~/Documents/nscale-motion-work/stinger`, not the exit keys by hand.
- To update the panel: remove everything but the five comps from a version of the working copy and copy it to
  `assets/logo-stinger.aep`. For Premiere, run `scripts/nscale_stinger_to_mogrt.jsx` on a copy, save, run it again.
- Posts (Render as a post) only renders from `templates.aep`, so templates with a `project` aren't offered there.

## Brand transition

Ten comps, `brand transition · <long|short> · <size>`, in their own project `assets/brand-transition.aep`. They come from Ilkay's
two v2 wipes and are built by `dev/build-brand-transition.jsx`. An interim version.

- **It sits over a cut.** Transparent before and after, fully blue at the cut, and the cut is always the exact middle of the comp
  (2.333 s in long, 0.9 s in short), whatever the switches say. `Cut (s)` holds it: don't change it on its own.
- **`cutAt`** in both catalogues is that time in seconds. The panels use it to put the cut on the playhead. In Premiere, `span` is
  the empty track it needs, and changing Long to Short keeps the cut where it is.
- **Switches** on `Theme · controls`: `Show logo` (off: plain blue, held for step s), `Show lines` (off: no border,
  corners or edge line; the clip keeps its length, so it starts and ends with nothing showing) and `Pull lines back` (off: the lines leave
  the way they were going; on: they go back the way they came, last one first).
- **No keyframes.** Every move is worked out from the token steps chosen on `Theme · controls`: Expressive in long,
  Productive in short. So there are no keyframe labels, and `add-exit-reverse.jsx` doesn't apply.
- **Not as the storyboard** (Figma `118:788`), agreed by Doug on 31 Dec 2026: it has the logo, it runs longer (long 4.6 s, not 2.5 s),
  the lines speed up as they draw, and by default they don't leave in reverse.
- To update the panel: from a version of the working copy, remove every comp outside the `Brand transition` folder, then use Remove
  Unused Footage. Don't delete `Null` items by hand: that takes the controls with it. Copy the result to `assets/brand-transition.aep`.
- For Premiere, run `scripts/nscale_transition_to_mogrt.jsx` on a copy, save, run it again. Only a few frames of blue around the cut can
  stretch, so a longer clip means longer blue.

## Split screens (`kind: split`)

Four styles, one comp each, in `assets/split-screens.aep` (not `templates.aep`). The catalogue entries point there with
`"project"`, and `"projectName"` names the folder the comps land in. Their placeholder clips are `assets/split-media/`.

- **Settings** are effects on `Theme · controls`: Columns, Col A/B/C Rows, Auto Sequence (add screens one by one),
  Hold 1 to 3 (time on 1, 2 and 3 columns; 0 skips the step), Final Hold, Start clips on reveal, Moment.
- **Timing** follows the library's "splits" rule: the move curve at step xl. Moment picks Productive (34 frames, the default)
  or Expressive (89 frames). Transition (s) reads it: don't type into it. The exit is the enter reversed. Split screens placed
  before 31 Dec 2026 have no Moment and keep their old 0.7 s; the After Effects panel reads each one's own speed.
- **Ready-made layouts** by shape are `SPLIT_LAYOUTS`, the same list in both panels' `index.html`: change them together.
- **Clips** are the layers `Media A1` to `Media C3` (column A to C, row 1 to 3). Each one scales to fill its cell; moving the
  layer reframes it and can't leave a gap. `Clip in (s)` on the layer is where in the footage it starts. A clip that's too
  short holds its last frame.
- **Position and zoom** from the panel are the layer's own Position and Scale values, which the rig's expressions read:
  Position is the offset from the comp centre in footage pixels, Scale is 100 or more (`splitSetFrame` in `jsx/host.jsx`).
- **`MOSAIC_CONTROLLER`** works everything out from the settings. Don't edit it. `_T A1` etc. are when each cell opens, `_A`
  when the last layout lands, `_X` when the exit starts.
- The rig follows its comp size, so there's one comp per style, not one per format.
- **Always add it as a precomp, never `place: layers`:** its timing reads its own comp's time and length.
- `splitApply` in `jsx/host.jsx` sets the size, the clips and the comp length. `splitPlan` in `index.html` decides which
  fields and cells the form shows.
- To change the rig: edit the approved working copy in `~/Documents/nscale-motion-work/split-screens`, make the panel version
  from it, and copy that to `assets/split-screens.aep`. Keep `split-media` beside it so the placeholder links hold.

### In Premiere

- Placeholders must be images or video (solids can't be swapped), and a swapped clip starts where its layer starts in the
  template. Premiere ignores time remapping, so the "one by one" templates have fixed step timing and layout, always
  Productive. In 9:16 they go from one screen to two stacked.
- `scripts/nscale_split_to_mogrt.jsx` builds and exports the 30 mogrts from a copy of `assets/split-screens.aep`. Run it, save,
  then run it again until it says all done. It writes into `premiere/Mogrts`.
- `premiere/templates.json`: `media`, `span`, `length` and `link` are explained in its `_split_note`. If the fixed step
  timing in the exporter changes, change `length.base` (and `length.formats` for 9:16) too.
- `premiere/split-screens/` is a copy of `assets/split-screens.aep` and its clips, for Edit in After Effects. **Update both
  together.**

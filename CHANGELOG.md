# Nscale Motion — what changed

Newest first. Each heading is the After Effects panel version, which is also the release tag;
the Premiere panel version is noted where it changed. Install or update with the line in the README.

## Next (branch m16-templates-page, not released, version to be set at release)

Both panels

- Templates page rewritten, the same in Premiere and After Effects: search, filters, recents and one card per
  design. Style and size are choices inside it, and the size follows the open sequence or comp. The main button is always in view.
- Select a placed template and its text loads. Update writes only what was changed, so several lower thirds can
  change accent and keep their names. If the selection has moved on, nothing is written.
- Quick add: a + on a card adds it without opening it, for templates with nothing to type (split screens, End card).
- Lower thirds have clearer pictures.
- New look: neutral greys and violet, so the panel doesn't look like the work.
- Logo stinger: a new card under Brand, in 16:9, 16:9 4K, 1:1, 4:5 and 9:16. The logo builds, holds and leaves in 5.6 s.
  Animate out off keeps the logo to the last frame. Blue background off puts it over footage. In Premiere, dragging the
  end of the clip changes only the hold.
- Brand transition: a new card under Transitions, Long (4.6 s) and Short (1.6 s), in 16:9, 16:9 4K, 1:1, 4:5 and 9:16. Put the
  playhead on your cut and add it: the middle of the transition lands on the cut. Show logo off is plain blue with a shorter hold.
  Show lines off leaves only the blue wipe. Pull lines back makes the lines leave the way they came.

Premiere

- Deliver: a new tab. Draft (720p), Check (1080p) and Final (24 Mbps, or ProRes 422 HQ for YouTube) render through Media Encoder
  with set names and rising version numbers, into the project folder's 04 renders. Nothing is overwritten.
- Include motion handover packs a copy of the open sequence with its media, templates and linked After Effects projects, plus notes
  and a reference render, into 06 handover. The size is shown first. Open a handover makes a copy that finds its media wherever
  the folder is. Restart Premiere after updating: this tab needs it.
- Changing the style of a placed clip replaces it: its text stays, Motion settings and effects start fresh.
- Split screens offer Open in After Effects for moving or zooming a video in its cell, which Premiere's own version can't do.
- Track is in the ··· menu; templates folder and installed sizes are in Settings.
- The panel now recognises the size of a placed clip from its name (it only knew the older 16:9 style, not 16x9).

After Effects

- Rendering social posts has its own Posts tab. Template project, Notion connection and building mogrts are in Settings.
- Updating works on templates added with this version. Split screens added earlier also work.
- Split screens: click a cell to move its video left, right, up or down, or zoom in. It moves in the comp straight away,
  and can't leave a gap. The panel draws each step of the layout and follows the playhead.
- The panel keeps the comp you're working in when you pick clips in the Project panel.
- Text tab: Productive / Expressive now changes the timing of the moves. Before, only the button changed.
- Send and Render buttons stay at the bottom of their tabs. Nscale Bar and the Library take the new look.

## 2.10.0 — 18 Dec 2026

After Effects panel 2.10.0 · Premiere panel 1.7.0

- Lower thirds, rebuilt from the Figma lower-thirds-01 set: line and dot on the box's top edge, chalk or
  brand blue accent, no background or a faded dark box. Ten comps in templates.aep (16:9, 16:9 4K, 1:1,
  4:5, 9:16, each with a box version), built by dev/build-lower-third.jsx with the enter and exit baked in.
  Name, Role and an optional Role 2; the box and line follow the text. Position control: default,
  alternative, flush (per format; 16:9 default keeps the text inside action safe).
- Templates tab: a Video › Lower thirds folder. "Add to open comp" places a lower third as layers above
  the selected clip (not a precomp) so its Blur adjustment layer blurs the footage; a second one in the
  same comp is renamed and its expressions rewired. Lower thirds render as ProRes 4444 .mov with alpha.
- Premiere panel 1.7.0: Lower third and Lower third box replace the old gradient lower third, in all five
  formats, with Name / Role / Role 2 / Accent / Position and Box opacity. The blurred box is After Effects
  only (a mogrt can't blur what's beneath it); Premiere gets a flat midnight box at 40%.
- dev/export-lower-third-variants.jsx renders every lower third in both accents.
- Templates tab: a Video › Split screens folder with Mosaic, No border, Grid zoom in and Grid zoom out.
  Choose columns, rows, holds and size, put a clip in each cell (from the Project panel or a file) and pick
  where each clip starts. Clips start when their cell opens. The comp length is set from the holds. Get from
  selected and Update selected change a split screen that's already in a comp.
- Split screens follow the motion tokens: the move curve at step xl, Productive by default with Expressive as a choice in
  After Effects. Ready-made layouts for 16:9, 1:1 and 9:16 in both panels. The grid zooms start at 3 x 3.
- Premiere panel: a Split screens folder with six templates in every size. Clips are dropped
  on the Media slots by hand; the panel trims the template to its holds and only uses a track with room for it.
  Edit in After Effects places a linked, fully editable version and passes its settings to the After Effects panel.
- Split screens come from their own small project (assets/split-screens.aep), so adding one doesn't import
  every other template. A failed "Add to open comp" no longer leaves the imported templates behind.
- TEMPLATES.md: how templates, the catalogue and the event pipeline work.

## 2.9.0 — 8 Dec 2026

After Effects panel 2.9.0 · Premiere panel 1.6.1 (unchanged)

- Text tab: a Productive / Expressive switch. Every move's timing follows the token steps
  (Slide in by word xl / m, Rise by line xxl / l, Rise by word l), and the button labels show
  the frames for the chosen moment. Type stays 150f.
- Text tab: the small details are now options on each move, remembered per move: the little
  position shift behind the fade, the spearmint flash as each word or line lands, the 3px lift
  while typing. Defaults match what the moves did before.
- Rise by word: "Keep the rising word centred" keys the layer's X position so the word
  currently rising sits at the comp's centre (single line; press In again after editing the text).
- Shared Premiere templates: the release copies premiere/Mogrts into Google Drive /
  Motion / 02 Library / Mogrts, and the Premiere panel looks there if its own copy is missing.

## 2.8.1 — 1 Dec 2026

After Effects panel 2.8.1 · Premiere panel 1.6.1

- 04 Test results: the progress view no longer shows the big percentage under the box.
  The hatching still fills with progress.

## 2.8.0 — 30 Nov 2026

After Effects panel 2.8.0 · Premiere panel 1.6.0

Cluster card updates. Each new option is a switch in the Templates tab and in the Premiere
templates; with the switch left on, the card looks and moves exactly as before.

- 02 Rack grid: **Show numbers**. Off shows just the words: "racks" on the left, "MW"
  right-aligned 80 px from the edge, each rising and fading in on its own. The words are
  now editable as **Label 1** and **Label 2**.
- 03 Spec table: **Four rows**. Off gives the three-row layout (GPUs, Platform, Location)
  with larger type and more space between rows; Status moves up into the Fabric row's slot.
- 04 Test results: **Show tests**. Off gives the progress view: one Midnight panel, the
  headline, a large box whose Spearmint hatching fills with progress, and a big percentage
  that counts up with it.
- 05 Handover: new layout. Taller card, two-line caption ("NVIDIA GB300 GPUs. / Handed over
  in four weeks."), a Chalk tag, and a Spearmint **Status** chip under the caption (default
  "Live").
- Premiere: the End card template now ships with its .mogrt (it was listed but missing).

## 2.7.0 — 26 Nov 2026

After Effects panel 2.7.0 · Premiere panel 1.5.0

- Buttons follow the Figma panel design: idle, hover and active states on the curve,
  timing and template buttons (radius 4, blue hover, mint outline when active). Hovering
  a curve sends a dot along it on that curve's own easing.
- Tabs reordered: Home, Timing, Text, Templates, Send, Library, Notes, Render.
- Templates tab: folders are buttons instead of a dropdown, and each template is a card
  with a thumbnail. Add `title`, `sub` and `thumb` to a template in assets/templates.json
  to label it; thumbnails live in assets/thumbs.
- Premiere 1.5.0: templates grouped into folders (Titles, Cluster handover, Text moves,
  Brand / Sign-off) with the same button states and thumbnail cards. `folder` in
  premiere/templates.json sets the group.
- Library tab refreshed from the motion library, including "How we move" and behaviours.

## 2.6.0 — 25 Nov 2026

After Effects panel 2.6.0 · Premiere panel 1.4.0

- Social: "Send to Media Encoder". Saves your project, fills the template in a temporary
  copy, hands each light/dark file to Media Encoder, and reopens your project within a few
  seconds. After Effects stays free while Media Encoder renders.
- Social: the template project ships inside the panel (`assets/templates.aep`), so
  you no longer open it yourself. Choose overrides it with another .aep; Built-in goes back.
- Social: a Template picker lists every comp in the project that has `Theme · controls`;
  press Scan to refresh the list.
- "Render here instead" keeps the old in-After-Effects render for the comp you have open.
- Social: "Pull Ready rows" loads posts from the Notion database *Social posts* (under Motion
  System). A post is a page made from a template per post type; its headings are the fields
  and the text under each heading is the copy. After a Media Encoder hand-off the rows are
  marked "Sent to Media Encoder" (or Failed) with the output path, who sent it and when. Needs
  the shared Notion token pasted once per Mac, under Connection in the Social tab.
- The Social tab is now **Templates**, with folders: Data centres / Cluster handover (01 Stat
  card, 02 Rack grid, 03 Spec table, 04 Test results, 05 Handover), Social / Events (Event
  post), Brand / Sign-off (End card). Pick a template and its form appears; every field goes
  to the text layer or control of the same name. The cluster cards are 1:1, 60 fps, animated
  in and out to the motion guidelines, with a transparent background for footage behind.
- "Add to open comp" drops the filled template into the comp you have open as a precomp at
  the playhead, so screens can be sequenced into each other; one undo step.
- Premiere panel 1.4.0: ships the five cluster cards (1:1) and the four text moves (16:9, 1:1,
  9:16) as templates alongside the lower third and title.
- Premiere: the cluster cards and the four text moves can be exported as .mogrt files from the
  Text tab (Build cluster cards, Build text moves). Cluster cards go out 1:1 with the catalogue's
  fields as Essential Graphics controls and the count-ups intact; text moves build one comp per
  move in 16:9, 1:1 and 9:16 with a "Text" field. In and out are protected regions. The Premiere
  panel lists them once the files are in its Mogrts folder.
- Motion library: a November tooling entry in the changelog (templates, counts, text moves, 60 fps).
- Text tab: the four moves are named for what they do rather than who they are for (Slide in by
  word, Rise by line, Rise by word, Type); the animations are unchanged.
- Animated figures end on what you type: a keyframed count (the stat on 01/05, racks and MW
  on 02) is re-keyed to the typed value rather than overwritten.

## 2.5.2 — 19 Nov 2026

After Effects panel 2.5.2 · Premiere panel 1.3.0

- Both panels now check for updates when opened and show "Update available" with a
  Copy-install-line button and a link to this page.
- Premiere: the ten .mogrt templates ship inside the panel. No Google Drive folder needed.
  Choose still overrides; Built-in goes back to the shipped set.
- Premiere: lower third gains Role line 2, Gradient opacity and Midnight gradient.
  "Get from selected" reads them back.
- Premiere: template buttons show the name only.
- Premiere: fixed templates reported missing when stored as plain files.

## 2.5.1 — 19 Nov 2026

After Effects panel 2.5.1 · Premiere panel 1.0.0

- First signed release. Install is one Terminal line: no admin password, no debug-mode
  flags, no third-party installer. Replaces the Google Drive symlink install.
- After Effects panel is the 2.5 Drive build unchanged (Social tab, loop export,
  template builders).
- Premiere panel packaged for the first time.

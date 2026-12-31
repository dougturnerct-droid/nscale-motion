// Nscale: export the split screens as Premiere templates (.mogrt). Open a copy of assets/split-screens.aep first, saved.
// Builds one comp per template and size in the folder "Nscale split mogrts", then exports into premiere/Mogrts.
// Run 1 builds the comps. Save the project. Run 2 onwards exports, a few minutes at a time, until none are left.
// (An export reloads the project, so nothing found before it can be used after it: hence two passes, and names not objects.)
// Exporting also saves the project. The folder's comment holds the build time; anything exported since is done.
// Delete the folder in the project to rebuild everything.
//
// Premiere ignores time remapping on swapped clips, so here each clip's LAYER starts when its cell opens. That fixes the
// step timing: only the final hold (and, where every clip starts together, the layout) can change in Premiere.
(function () {
    var FOLDER = "Nscale split mogrts", LEN = 30, BUDGET = 200, CTL = "Theme \u00b7 controls", CELLS = ["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C2", "C3"];
    function say(m) { if (typeof $.global.NSM_SAY === "function") $.global.NSM_SAY(m); else alert(m, "Nscale split mogrts"); }
    var root = null, tries = [], i, t0 = new Date().getTime();
    try { tries.push(File($.fileName).parent.parent); } catch (e0) {}
    try { if (typeof NSM_EXT !== "undefined" && NSM_EXT) tries.push(NSM_EXT); } catch (e1) {}
    for (i = 0; i < tries.length && !root; i++) if (new File(tries[i].fsName + "/jsx/host.jsx").exists) root = tries[i];
    if (!root) { say("Couldn't find the panel's folder."); return; }
    if (typeof splitResize !== "function") $.evalFile(new File(root.fsName + "/jsx/host.jsx"));
    var out = new Folder(root.fsName + "/premiere/Mogrts"); if (!out.exists) { say("This runs from the repo: there is no premiere/Mogrts folder here."); return; }
    var ALL = [["16x9", 1920, 1080], ["16x9 4K", 3840, 2160], ["1x1", 1080, 1080], ["4x5", 1080, 1350], ["9x16", 1080, 1920]];
    var GRID = ["Columns", "Col A Rows", "Col B Rows", "Col C Rows"];
    // 9:16 has no room for three columns: its one by one versions go from one screen to top / bottom
    var TALL = { set: { "Columns": 1, "Col A Rows": 2, "Col B Rows": 1, "Hold 2 (s)": 0, "Hold 3 (s)": 0 }, cells: ["A1", "A2"], poster: 4 };
    // set: values before export. show: controls in Premiere, in order. cells: the media slots.
    var LIST = [
        { name: "Split Mosaic fixed", comp: "mosaic", sizes: ALL, set: { "Auto Sequence": 0, "Col C Rows": 1, "Final Hold (s)": 4 }, show: GRID.concat(["Final Hold (s)", "Outer Border"]), cells: CELLS, poster: 2 },
        { name: "Split No border fixed", comp: "no border", sizes: ALL, set: { "Auto Sequence": 0, "Final Hold (s)": 4 }, show: GRID.concat(["Final Hold (s)"]), cells: CELLS, poster: 2 },
        { name: "Split Mosaic build", comp: "mosaic", sizes: ALL, tall: TALL, set: { "Col C Rows": 1, "Final Hold (s)": 1.4 }, show: ["Final Hold (s)", "Outer Border"], cells: ["A1", "B1", "B2", "C1"], poster: 8 },
        { name: "Split No border build", comp: "no border", sizes: ALL, tall: TALL, set: { "Final Hold (s)": 1.4 }, show: ["Final Hold (s)"], cells: ["A1", "B1", "B2", "C1"], poster: 8 },
        { name: "Split Grid zoom in", comp: "grid zoom in", sizes: ALL, set: { "Final Hold (s)": 3 }, show: GRID.concat(["Zoom Column", "Zoom Row", "Hold 1 (s)", "Final Hold (s)"]), cells: CELLS, poster: 1.5 },
        { name: "Split Grid zoom out", comp: "grid zoom out", sizes: ALL, set: { "Final Hold (s)": 3 }, show: GRID.concat(["Final Hold (s)"]), cells: CELLS, poster: 5 }
    ];
    function compNamed(n) { for (var a = 1; a <= app.project.numItems; a++) { var x = app.project.item(a); if (x instanceof CompItem && x.name === n) return x; } return null; }
    function folderNamed(n) { for (var a = 1; a <= app.project.numItems; a++) { var x = app.project.item(a); if (x instanceof FolderItem && x.name === n) return x; } return null; }
    var folder = null, stills = {}, built = 0, made = [], failed = [], left = 0;
    function prepare() {
        folder = folderNamed(FOLDER) || app.project.items.addFolder(FOLDER);
        // stills as placeholders: a slot is as long as its placeholder layer, and a still can run the whole template
        for (var a = 0; a < CELLS.length; a++) {
            var nm = "Still " + CELLS[a], it = null; for (var b = 1; b <= app.project.numItems; b++) if (app.project.item(b).name === nm) it = app.project.item(b);
            if (!it) { it = app.project.importFile(new ImportOptions(new File(root.fsName + "/assets/split-media/media-" + CELLS[a].toLowerCase() + ".png"))); it.name = nm; it.parentFolder = folder; }
            stills[CELLS[a]] = it;
        }
    }
    function menu(ui, name) {   // the zoom sliders become 1/2/3 menus
        var fx = ui.property("ADBE Effect Parade"), at = fx.property(name).propertyIndex, v = Math.round(fx.property(name).property(1).value); if (fx.property(name).property(1).name === "Menu") return;
        fx.property(name).remove(); var dd = fx.addProperty("ADBE Dropdown Control").property(1).setPropertyParameters(["1", "2", "3"]).propertyGroup(1); dd.name = name;
        fx.property(name).property(1).setValue(v); fx.property(name).moveTo(at);
    }
    function build(T, S, name) {
        var src = compNamed("split screen \u00b7 " + T.comp); if (!src) throw new Error("no comp split screen " + T.comp);
        var c = src.duplicate(), j, k, L, lk; c.name = name; c.parentFolder = folder; c.comment = "";
        splitResize(c, S[1], S[2]); c.duration = LEN; c.workAreaStart = 0; c.workAreaDuration = LEN;
        for (j = 1; j <= c.numLayers; j++) { L = c.layer(j); lk = L.locked; L.locked = false; L.outPoint = LEN; L.locked = lk; }
        var ui = c.layer(CTL), ct = c.layer("MOSAIC_CONTROLLER");
        if (T.comp.indexOf("grid") === 0) { menu(ui, "Zoom Column"); menu(ui, "Zoom Row"); }
        var tall = S[0] === "9x16" ? T.tall : null, slots = tall ? tall.cells : T.cells;
        for (k in T.set) splitFx(ui, k).setValue(T.set[k]);
        if (tall) for (k in tall.set) splitFx(ui, k).setValue(tall.set[k]);
        if (S[0] === "9x16" && T.name.indexOf("fixed") > 0) { splitFx(ui, "Columns").setValue(1); splitFx(ui, "Col A Rows").setValue(2); splitFx(ui, "Col B Rows").setValue(1); }
        for (j = 0; j < CELLS.length; j++) {
            L = c.layer("Media " + CELLS[j]); var start = splitFx(ct, "_T " + CELLS[j] + " (internal)").valueAtTime(0, false);
            L.property("ADBE Time Remapping").expression = ""; L.timeRemapEnabled = false; L.replaceSource(stills[CELLS[j]], false); L.name = "Media " + CELLS[j];
            L.property("ADBE Effect Parade").property("Clip in (s)").remove(); L.startTime = start; L.outPoint = LEN;
        }
        // each new control goes to the top of the list, so add them in reverse
        for (j = slots.length - 1; j >= 0; j--) { L = c.layer("Media " + slots[j]); if (!L.canAddToMotionGraphicsTemplate(c)) throw new Error("can't expose " + L.name); L.addToMotionGraphicsTemplateAs(c, L.name); }
        for (j = T.show.length - 1; j >= 0; j--) { var p = splitFx(ui, T.show[j]); if (!p.canAddToMotionGraphicsTemplate(c)) throw new Error("can't expose " + T.show[j]); p.addToMotionGraphicsTemplateAs(c, T.show[j]); }
        c.time = tall ? tall.poster : T.poster; c.motionGraphicsTemplateName = name; built++;
        return c;
    }
    var only = null, want = [], todo = []; try { only = $.global.NSM_SPLIT_ONLY; } catch (e2) {}   // a list of names, for a trial run
    for (i = 0; i < LIST.length; i++) for (var s = 0; s < LIST[i].sizes.length; s++)
        if (!only || (";" + only + ";").indexOf(";" + LIST[i].name + " - " + LIST[i].sizes[s][0] + ";") >= 0) want.push({ T: LIST[i], S: LIST[i].sizes[s], name: "Nscale - " + LIST[i].name + " - " + LIST[i].sizes[s][0] });
    for (i = 0; i < want.length; i++) if (!compNamed(want[i].name)) todo.push(want[i]);
    if (todo.length) {
        app.beginUndoGroup("Nscale split mogrts"); prepare();
        for (i = 0; i < todo.length; i++) { try { build(todo[i].T, todo[i].S, todo[i].name); } catch (e3) { var bad = compNamed(todo[i].name); if (bad) bad.remove(); failed.push(todo[i].name + ": " + e3.toString() + (e3.line ? " (line " + e3.line + ")" : "")); } }
        folder.comment = "built " + new Date().getTime(); app.endUndoGroup();
        say("Built " + built + " of " + todo.length + " comps. Save the project, then run this again to export." + (failed.length ? " Problems: " + failed.join("; ") : ""));
        return;
    }
    if (!app.project.file || app.project.dirty) { say("Save the project first, then run this again to export."); return; }
    folder = folderNamed(FOLDER); var since = parseInt(String(folder.comment).replace("built ", ""), 10) || 0;
    for (i = 0; i < want.length; i++) {
        var f = new File(out.fsName + "/" + want[i].name + ".mogrt"); if (f.exists && f.modified.getTime() > since) continue;
        if ((new Date().getTime() - t0) / 1000 > BUDGET) { left++; continue; }
        var c = compNamed(want[i].name), ok = false; try { ok = c.exportAsMotionGraphicsTemplate(true, out.fsName); } catch (e4) { failed.push(want[i].name + ": " + e4.toString()); continue; }
        if (ok) made.push(want[i].name); else failed.push(want[i].name + ": export refused");
    }
    say("Exported " + made.length + (left ? ", " + left + " still to do: run again" : ", all done") + (failed.length ? ". Problems: " + failed.join("; ") : ""));
})();

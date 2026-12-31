// Nscale: export the brand transition as Premiere templates (.mogrt), long and short, one per size. Open a copy of assets/brand-transition.aep first, saved.
// Run 1 builds the comps in the folder "Nscale transition mogrts". Save the project. Run 2 exports them into premiere/Mogrts.
// (An export saves and reloads the project, so nothing found before it can be used after it: hence two passes, and names not objects.)
// Delete the folder in the project to rebuild. The template comps are not touched.
//
// Everything but a few frames of full blue around the cut is protected, so stretching the clip in Premiere only lengthens the blue.
(function () {
    var FOLDER = "Nscale transition mogrts", CTL = "Theme \u00b7 controls", SHOW = ["Show logo", "Show lines", "Pull lines back"], ON = [1, 1, 0], FPS = 60;
    var SIZES = ["16x9", "16x9 4K", "1x1", "4x5", "9x16"], KINDS = [["long", 131, 149], ["short", 54, 57]];   // the frames that may stretch: logo in, blue full, with or without the logo
    var root = null, tries = [], all = [], i, j, todo = [], done = [], failed = [];
    try { tries.push(File($.fileName).parent.parent); } catch (e0) {}
    try { if (typeof NSM_EXT !== "undefined" && NSM_EXT) tries.push(NSM_EXT); } catch (e1) {}
    for (i = 0; i < tries.length && !root; i++) if (new Folder(tries[i].fsName + "/premiere/Mogrts").exists) root = tries[i];
    if (!root) { alert("This runs from the repo: there is no premiere/Mogrts folder here."); return; }
    var out = new Folder(root.fsName + "/premiere/Mogrts");
    function named(n, type) { for (var a = 1; a <= app.project.numItems; a++) { var x = app.project.item(a); if (x instanceof type && x.name === n) return x; } return null; }
    for (i = 0; i < KINDS.length; i++) for (j = 0; j < SIZES.length; j++) all.push({ k: KINDS[i], src: "brand transition \u00b7 " + KINDS[i][0] + " \u00b7 " + SIZES[j], title: "Nscale - Brand transition " + KINDS[i][0] + " - " + SIZES[j] });
    for (i = 0; i < all.length; i++) if (!named(all[i].title, CompItem)) todo.push(all[i]);
    if (todo.length) {
        app.beginUndoGroup("Nscale transition mogrts");
        var folder = named(FOLDER, FolderItem) || app.project.items.addFolder(FOLDER);
        for (i = 0; i < todo.length; i++) {
            var c = null, T = todo[i];
            try {
                var src = named(T.src, CompItem); if (!src) throw new Error("no template comp for this size");
                c = src.duplicate(); c.name = T.title; c.parentFolder = folder; c.comment = "";
                var a = new MarkerValue("In"), b = new MarkerValue("Out"), t1 = T.k[1] / FPS, t2 = T.k[2] / FPS;
                a.duration = t1; b.duration = c.duration - t2; a.protectedRegion = true; b.protectedRegion = true;
                while (c.markerProperty.numKeys) c.markerProperty.removeKey(1);
                c.markerProperty.setValueAtTime(0, a); c.markerProperty.setValueAtTime(t2, b);
                var fx = c.layer(CTL).property("ADBE Effect Parade");
                for (j = SHOW.length - 1; j >= 0; j--) {   // each new control goes to the top of the list, so add them in reverse
                    var p = fx.property(SHOW[j]).property(1); p.setValue(ON[j]); if (!p.canAddToMotionGraphicsTemplate(c)) throw new Error("can't expose " + SHOW[j]); p.addToMotionGraphicsTemplateAs(c, SHOW[j]);
                }
                c.motionGraphicsTemplateName = T.title; c.time = c.duration / 2; done.push(T.title);
            } catch (e2) { if (c) c.remove(); failed.push(T.title + ": " + e2.toString()); }
        }
        app.endUndoGroup();
        alert("Built " + done.length + " of " + todo.length + ". Save the project, then run this again to export." + (failed.length ? " Problems: " + failed.join("; ") : ""));
        return;
    }
    if (!app.project.file || app.project.dirty) { alert("Save the project first, then run this again to export."); return; }
    var titles = []; for (i = 0; i < all.length; i++) titles.push(all[i].title);
    for (i = 0; i < titles.length; i++) {
        var ok = false; try { ok = named(titles[i], CompItem).exportAsMotionGraphicsTemplate(true, out.fsName); } catch (e3) { failed.push(titles[i] + ": " + e3.toString()); continue; }
        if (ok) done.push(titles[i]); else failed.push(titles[i] + ": export refused");
    }
    alert("Exported " + done.length + " of " + titles.length + " to premiere/Mogrts" + (failed.length ? ". Problems: " + failed.join("; ") : ""));
})();

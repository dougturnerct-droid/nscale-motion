// Nscale: export the logo stinger as Premiere templates (.mogrt), one per size. Open a copy of assets/logo-stinger.aep first, saved.
// Run 1 builds the comps in the folder "Nscale stinger mogrts". Save the project. Run 2 exports them into premiere/Mogrts.
// (An export saves and reloads the project, so nothing found before it can be used after it: hence two passes, and names not objects.)
// Delete the folder in the project to rebuild. The template comps are not touched.
//
// The in and the out are protected, so stretching or trimming the clip in Premiere only changes the hold.
(function () {
    var FOLDER = "Nscale stinger mogrts", CTL = "Theme - controls".replace("-", "\u00b7"), SIZES = ["16x9", "16x9 4K", "1x1", "4x5", "9x16"], SHOW = ["Animate out", "Blue background"], FPS = 60;
    var root = null, tries = [], i, j, todo = [], done = [], failed = [];
    try { tries.push(File($.fileName).parent.parent); } catch (e0) {}
    try { if (typeof NSM_EXT !== "undefined" && NSM_EXT) tries.push(NSM_EXT); } catch (e1) {}
    for (i = 0; i < tries.length && !root; i++) if (new Folder(tries[i].fsName + "/premiere/Mogrts").exists) root = tries[i];
    if (!root) { alert("This runs from the repo: there is no premiere/Mogrts folder here."); return; }
    var out = new Folder(root.fsName + "/premiere/Mogrts");
    function named(n, type) { for (var a = 1; a <= app.project.numItems; a++) { var x = app.project.item(a); if (x instanceof type && x.name === n) return x; } return null; }
    function title(s) { return "Nscale - Logo stinger - " + s; }
    function keys(g, box) {   // last green key = the in is over, first red key = the out starts
        for (var a = 1; a <= g.numProperties; a++) { var p = g.property(a); if (p.propertyType !== PropertyType.PROPERTY) { keys(p, box); continue; } if (!p.canVaryOverTime) continue; for (var k = 1; k <= p.numKeys; k++) { if (p.keyLabel(k) === 1) box.out = Math.min(box.out, p.keyTime(k)); else box.enter = Math.max(box.enter, p.keyTime(k)); } }
    }
    for (i = 0; i < SIZES.length; i++) if (!named(title(SIZES[i]), CompItem)) todo.push(SIZES[i]);
    if (todo.length) {
        app.beginUndoGroup("Nscale stinger mogrts");
        var folder = named(FOLDER, FolderItem) || app.project.items.addFolder(FOLDER);
        for (i = 0; i < todo.length; i++) {
            var c = null;
            try {
                var src = named("logo stinger \u00b7 " + todo[i], CompItem); if (!src) throw new Error("no template comp for this size");
                c = src.duplicate(); c.name = title(todo[i]); c.parentFolder = folder; c.comment = "";
                var box = { enter: 0, out: c.duration }; for (j = 1; j <= c.numLayers; j++) keys(c.layer(j), box);
                var a = new MarkerValue("In"), b = new MarkerValue("Out"); a.duration = box.enter; b.duration = c.duration - box.out; a.protectedRegion = true; b.protectedRegion = true;
                c.markerProperty.setValueAtTime(0, a); c.markerProperty.setValueAtTime(box.out, b);
                var fx = c.layer(CTL).property("ADBE Effect Parade");
                for (j = SHOW.length - 1; j >= 0; j--) {   // each new control goes to the top of the list, so add them in reverse
                    var p = fx.property(SHOW[j]).property(1); p.setValue(1); if (!p.canAddToMotionGraphicsTemplate(c)) throw new Error("can't expose " + SHOW[j]); p.addToMotionGraphicsTemplateAs(c, SHOW[j]);
                }
                c.motionGraphicsTemplateName = title(todo[i]); c.time = 2; done.push(todo[i] + " (in " + Math.round(box.enter * FPS) + "f, out from " + Math.round(box.out * FPS) + "f)");
            } catch (e2) { if (c) c.remove(); failed.push(todo[i] + ": " + e2.toString()); }
        }
        app.endUndoGroup();
        alert("Built " + done.join(", ") + ". Save the project, then run this again to export." + (failed.length ? " Problems: " + failed.join("; ") : ""));
        return;
    }
    if (!app.project.file || app.project.dirty) { alert("Save the project first, then run this again to export."); return; }
    for (i = 0; i < SIZES.length; i++) {
        var ok = false; try { ok = named(title(SIZES[i]), CompItem).exportAsMotionGraphicsTemplate(true, out.fsName); } catch (e3) { failed.push(SIZES[i] + ": " + e3.toString()); continue; }
        if (ok) done.push(SIZES[i]); else failed.push(SIZES[i] + ": export refused");
    }
    alert("Exported " + done.length + " of " + SIZES.length + " to premiere/Mogrts" + (failed.length ? ". Problems: " + failed.join("; ") : ""));
})();

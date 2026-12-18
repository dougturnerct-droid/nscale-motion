// Lower third exporter: the final variants (two accents per comp).
// Renders the comps from build-lower-third.jsx (lower-third_1920, _1080, _9x16, each with a _box twin) in both accents.
// Run from File > Scripts. If comps are selected in the Project panel only those are rendered; otherwise all of COMPS.
// Each comp is duplicated per accent into the "lower third exports" folder and queued as H.264; the sources are untouched.
//
// Output: <folder you choose>/lower-third_<size>_<accent>_<background>.mp4
//         e.g. lower-third_1920_chalk_none.mp4, lower-third_1080_blue_faded-dark.mp4

var COMPS = ["lower-third_1920", "lower-third_1920_box", "lower-third_1080", "lower-third_1080_box", "lower-third_9x16", "lower-third_9x16_box", "lower-third_4x5", "lower-third_4x5_box", "lower-third_4K", "lower-third_4K_box"];
var ACCENTS = [{ id: "chalk", v: 1 }, { id: "blue", v: 2 }];
var RENDER_NOW = true;        // false: just queue, press Render or send to Media Encoder yourself
var TEMPLATE = "H.264 - Match Render Settings - 15 Mbps";

(function () {
    var CTL = "Theme \u00b7 controls", FOLDER_NAME = "lower third exports";

    var comps = [];
    for (var i = 0; i < app.project.selection.length; i++) if (app.project.selection[i] instanceof CompItem) comps.push(app.project.selection[i]);
    if (!comps.length) for (var j = 1; j <= app.project.numItems; j++) { var it0 = app.project.item(j); if (it0 instanceof CompItem && indexOf(COMPS, it0.name) >= 0) comps.push(it0); }
    if (!comps.length) { alert("No lower third comps found. Run build-lower-third.jsx first, or select comps in the Project panel."); return; }
    for (var c0 = 0; c0 < comps.length; c0++) { var ok = false; try { ok = !!comps[c0].layer(CTL).property("ADBE Effect Parade").property("Accent"); } catch (e) {} if (!ok) { alert("\"" + comps[c0].name + "\" has no " + CTL + " layer with an Accent slider."); return; } }

    var out = Folder.selectDialog("Where should the lower third renders go?");
    if (!out) return;

    var folder = null;
    for (var i2 = 1; i2 <= app.project.numItems; i2++) { var it = app.project.item(i2); if (it instanceof FolderItem && it.name === FOLDER_NAME) folder = it; }
    if (!folder) folder = app.project.items.addFolder(FOLDER_NAME);

    app.beginUndoGroup("Export lower third variants");
    var rq = app.project.renderQueue, made = [];
    for (var ci = 0; ci < comps.length; ci++) {
        var src = comps[ci];
        var bgProp = src.layer(CTL).property("ADBE Effect Parade").property("Background").property(1);
        var bgName = Math.round(bgProp.value) == 2 ? "faded-dark" : "none";
        var base = src.name.replace(/_box$/, "").replace(/[\/:\s]+/g, "-");
        for (var a = 0; a < ACCENTS.length; a++) {
            var acc = ACCENTS[a];
            var name = base + "_" + acc.id + "_" + bgName;
            for (var p = app.project.numItems; p >= 1; p--) { var old = app.project.item(p); if (old instanceof CompItem && old.name === name) old.remove(); }
            var c = src.duplicate(); c.name = name; c.parentFolder = folder;
            c.layer(CTL).property("ADBE Effect Parade").property("Accent").property(1).setValue(acc.v);
            var item = rq.items.add(c);
            var om = item.outputModule(1);
            try { om.applyTemplate(TEMPLATE); } catch (e5) {}
            om.file = new File(out.fsName + "/" + name + ".mp4");
            made.push(name);
        }
    }
    app.endUndoGroup();

    if (RENDER_NOW) {
        var useAME = false; try { useAME = typeof rq.queueInAME === "function"; } catch (e6) {}
        if (useAME) { rq.queueInAME(true); alert(made.length + " renders sent to Media Encoder -> " + out.fsName + "\n\n" + made.join("\n"), "Lower third exports"); }
        else { rq.render(); alert(made.length + " renders done -> " + out.fsName, "Lower third exports"); }
    } else alert(made.length + " renders queued. Press Render, or Queue in AME.\n" + made.join("\n"), "Lower third exports");

    function indexOf(arr, v) { for (var k = 0; k < arr.length; k++) if (arr[k] === v) return k; return -1; }
})();

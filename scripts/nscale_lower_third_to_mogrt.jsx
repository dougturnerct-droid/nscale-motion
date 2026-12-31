// Nscale: export the lower thirds as Premiere templates (.mogrt).
// Run in After Effects with assets/templates.aep open (Nscale panel > Run latest script, or File > Scripts > Run Script File)
// after dev/build-lower-third.jsx has made the comps. Works on copies in the folder "Nscale lower third mogrts"; the
// template comps are not touched. Run again any time to rebuild.
//
// Every comp called lower-third_<size> or lower-third_<size>_box is exported (size: 1920, 4K, 1080, 4x5, 9x16); the format
// in the file name comes from the comp size:
//   1920x1080 16x9 \u00b7 3840x2160 16x9 4K \u00b7 1080x1080 1x1 \u00b7 1080x1350 4x5 \u00b7 1080x1920 9x16
// Files: "Nscale - Lower third - <format>.mogrt" (no background) and "Nscale - Lower third box - <format>.mogrt".
// Essential Graphics: Name, Role, Role 2 (text), Accent (1 chalk, 2 brand blue), Position (1 default, 2 alternative, 3 flush),
// and Box opacity on the box version.
// The box version's Blur is switched off: a mogrt can't blur the Premiere footage beneath it (an adjustment layer only
// affects layers inside the mogrt), so the box is a flat midnight fill at BOX_OPACITY_PPRO instead of Figma's 8 % over blur.
// In and Out are protected regions, so stretching the clip in Premiere only lengthens the hold.
(function () {
    var FOLDER = "Nscale lower third mogrts", CTL = "Theme \u00b7 controls", made = [], failed = [], notes = [];
    var FORMATS = { "1920x1080": "16x9", "3840x2160": "16x9 4K", "1080x1080": "1x1", "1080x1350": "4x5", "1080x1920": "9x16" };
    var TIMING = { none: { inEnd: 1.9167, outStart: 6.2 }, box: { inEnd: 1.2167, outStart: 5.85 } };   // from build-lower-third.jsx
    var BOX_OPACITY_PPRO = 40;   // midnight fill % for the box in Premiere (Figma's 8 % only reads over a blur, which a mogrt can't do)

    function compNamed(n) { for (var i = 1; i <= app.project.numItems; i++) { var it = app.project.item(i); if (it instanceof CompItem && it.name === n) return it; } return null; }
    function folderNamed(n) { for (var i = 1; i <= app.project.numItems; i++) { var it = app.project.item(i); if (it instanceof FolderItem && it.name === n) return it; } return null; }
    function layerNamed(comp, name) { for (var i = 1; i <= comp.numLayers; i++) if (comp.layer(i).name === name) return comp.layer(i); return null; }

    var sources = [];
    for (var s = 1; s <= app.project.numItems; s++) { var it0 = app.project.item(s); if (it0 instanceof CompItem && /^lower-third_(1920|4K|1080|4x5|9x16)(_box)?$/.test(it0.name)) sources.push(it0); }
    if (!sources.length) { alert("No lower-third_<size> comps in this project. Run dev/build-lower-third.jsx first.", "Nscale lower third mogrts"); return; }
    var out = Folder.selectDialog("Where should the lower third .mogrt files go? (the repo's premiere/Mogrts folder ships them with the panel)");
    if (!out) return;

    app.beginUndoGroup("Nscale lower third mogrts");
    var folder = folderNamed(FOLDER) || app.project.items.addFolder(FOLDER), built = [];
    for (var i = 0; i < sources.length; i++) {
        var src = sources[i], boxed = /_box$/.test(src.name), fmt = FORMATS[src.width + "x" + src.height];
        if (!fmt) { failed.push(src.name + ": " + src.width + "x" + src.height + " is not a panel format"); continue; }
        var name = "Nscale - Lower third" + (boxed ? " box" : "") + " - " + fmt;
        try {
            var old = compNamed(name); if (old) old.remove();
            var c = src.duplicate(); c.name = name; c.parentFolder = folder; c.time = 3;   // 3 s = everything is in, for the preview picture
            var ctl = layerNamed(c, CTL), fx = ctl ? ctl.property("ADBE Effect Parade") : null, exposed = 0;
            if (!fx) throw new Error("no " + CTL + " layer");
            var texts = ["Name", "Role", "Role 2"];
            for (var t = 0; t < texts.length; t++) { var TL = layerNamed(c, texts[t]); if (!TL) { notes.push(name + ": no layer " + texts[t]); continue; }
                TL.property("ADBE Text Properties").property("ADBE Text Document").addToMotionGraphicsTemplateAs(c, texts[t]); exposed++; }
            fx.property("Accent").property(1).addToMotionGraphicsTemplateAs(c, "Accent"); exposed++;
            fx.property("Position").property(1).addToMotionGraphicsTemplateAs(c, "Position"); exposed++;
            if (boxed) {   // Premiere can't blur the footage under a mogrt, so the blur is off and the box is a flat darker fill
                try { fx.property("Blur").property(1).setValue(0); } catch (eB) {}
                var bo = fx.property("Box opacity").property(1); bo.setValue(BOX_OPACITY_PPRO); bo.addToMotionGraphicsTemplateAs(c, "Box opacity"); exposed++;
            }
            // timing: trim to the work area, protect the in and the out
            var end = c.workAreaStart + c.workAreaDuration; if (end > 0.5) c.duration = end; else end = c.duration;
            var tm = TIMING[boxed ? "box" : "none"];
            for (var mk = c.markerProperty.numKeys; mk >= 1; mk--) c.markerProperty.removeKey(mk);
            var mIn = new MarkerValue("In"); mIn.duration = tm.inEnd; var mOut = new MarkerValue("Out"); mOut.duration = Math.max(0, end - tm.outStart);
            try { mIn.protectedRegion = true; mOut.protectedRegion = true; } catch (eP) { notes.push("protected regions need After Effects 2019 or later"); }
            c.markerProperty.setValueAtTime(0, mIn); c.markerProperty.setValueAtTime(tm.outStart, mOut);
            c.motionGraphicsTemplateName = name;
            built.push({ name: name, fields: exposed });
        } catch (e3) { failed.push(name + ": " + e3.toString() + (e3.line ? " (line " + e3.line + ")" : "")); }
    }
    app.endUndoGroup();
    for (var b = 0; b < built.length; b++) {
        var B = built[b], cc = compNamed(B.name); if (!cc) { failed.push(B.name + ": comp lost before export"); continue; }
        var ok = false; try { ok = cc.exportAsMotionGraphicsTemplate(true, out.fsName); } catch (e4) { failed.push(B.name + ": " + e4.toString()); continue; }
        if (ok) made.push(B.name + ".mogrt (" + B.fields + " fields)"); else failed.push(B.name + ": export refused (save the project, then run again)");
    }
    alert((made.length ? "Exported to " + out.fsName + ":\n- " + made.join("\n- ") : "Nothing exported.") + (failed.length ? "\n\nProblems:\n- " + failed.join("\n- ") : "") + (notes.length ? "\n\nNotes:\n- " + notes.join("\n- ") : "") + "\n\nThe comps are in the project folder \"" + FOLDER + "\".", "Nscale lower third mogrts");
})();

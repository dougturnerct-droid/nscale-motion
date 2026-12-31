// Nscale: builds the logo stinger templates, one comp per size, from "Nscale_Logo_Sting_4K_v5".
// Run on the stinger working copy. The source comp is not touched; run again any time to rebuild.
//
// What it changes from v5:
//   - the exit is the enter played backwards (same lengths and overlaps, token exit curve), labelled red
//   - the comp ends when the logo has gone
//   - the background is brand blue, with a "Blue background" switch on "Theme - controls" (off = transparent)
//   - "Animate out" on the same layer: off, every animated property stays where it lands and the logo is there to the last frame
//   - one null, "Logo - size", holds the logo's scale and centre for each size
(function () {
    var SRC = "Nscale_Logo_Sting_4K_v5", FOLDER = "Logo stinger", CTL = "Theme \u00b7 controls", SIZER = "Logo \u00b7 size", FPS = 60;
    var BLUE = [15 / 255, 65 / 255, 243 / 255], EXIT_AT = 250;   // the frame the exit starts on, as in v5
    var FULL = 1824;                                              // width of the whole logo in the 4K comp, px
    // name, width, height, how much of the width the logo takes (null = as designed)
    var SIZES = [["16x9", 1920, 1080, null], ["16x9 4K", 3840, 2160, null], ["1x1", 1080, 1080, 0.6], ["4x5", 1080, 1350, 0.6], ["9x16", 1080, 1920, 0.6]];
    var i, j, src = null, folder = null, made = [];
    for (i = 1; i <= app.project.numItems; i++) { var it = app.project.item(i); if (it instanceof CompItem && it.name === SRC) src = it; if (it instanceof FolderItem && it.name === FOLDER) folder = it; }
    if (!src) { alert("No comp called " + SRC + " in this project."); return; }
    if (folder) for (i = folder.numItems; i >= 1; i--) folder.item(i).remove(); else folder = app.project.items.addFolder(FOLDER);

    function keyed(g, list) {   // every property with keyframes
        for (var a = 1; a <= g.numProperties; a++) { var p = g.property(a); if (p.propertyType === PropertyType.PROPERTY) { if (p.canVaryOverTime && p.numKeys) list.push(p); } else keyed(p, list); }
        return list;
    }
    function spatial(p) { return p.propertyValueType === PropertyValueType.TwoD_SPATIAL || p.propertyValueType === PropertyValueType.ThreeD_SPATIAL; }
    function distance(p, a, b) {   // spatial properties ease along the path; the rest keep their direction
        if (!(a instanceof Array)) return b - a;
        var s = 0; for (var k = 0; k < a.length; k++) s += (b[k] - a[k]) * (b[k] - a[k]); return Math.sqrt(s);
    }
    function ease(p, k1, k2, x1, y1, x2, y2) {   // cubic bezier (x1, y1, x2, y2) between two keys
        var T = p.keyTime(k2) - p.keyTime(k1), v = distance(p, p.keyValue(k1), p.keyValue(k2)) / T;
        p.setInterpolationTypeAtKey(k1, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER); p.setInterpolationTypeAtKey(k2, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
        p.setTemporalContinuousAtKey(k1, false); p.setTemporalContinuousAtKey(k2, false); p.setTemporalAutoBezierAtKey(k1, false); p.setTemporalAutoBezierAtKey(k2, false);
        p.setTemporalEaseAtKey(k1, p.keyInTemporalEase(k1), [new KeyframeEase(y1 / x1 * v, x1 * 100)]);
        p.setTemporalEaseAtKey(k2, [new KeyframeEase((1 - y2) / (1 - x2) * v, (1 - x2) * 100)], p.keyOutTemporalEase(k2));
    }
    function straight(p, k) { if (!spatial(p)) return; var z = p.keyValue(k), o = []; for (var a = 0; a < z.length; a++) o.push(0); p.setSpatialAutoBezierAtKey(k, false); p.setSpatialContinuousAtKey(k, false); p.setSpatialTangentsAtKey(k, o, o); }

    for (var s = 0; s < SIZES.length; s++) {
        var S = SIZES[s], c = src.duplicate(), props = [], L, enterEnd = 0;
        c.name = "logo stinger \u00b7 " + S[0]; c.parentFolder = folder; c.comment = "";
        for (i = c.numLayers; i >= 1; i--) { L = c.layer(i); L.locked = false; if (!L.enabled || L.name === "Blue Solid 1") L.remove(); }
        c.layer("NULL CONTROL").name = "Symbol \u00b7 slide";

        // animation: keep the enter, rebuild the exit as its mirror
        for (i = 1; i <= c.numLayers; i++) keyed(c.layer(i), props);
        for (i = 0; i < props.length; i++) { if (props[i].numKeys !== 4) throw new Error(props[i].parentProperty.name + " > " + props[i].name + " has " + props[i].numKeys + " keys, expected 4"); enterEnd = Math.max(enterEnd, Math.round(props[i].keyTime(2) * FPS)); }
        for (i = 0; i < props.length; i++) {
            var p = props[i], f1 = Math.round(p.keyTime(1) * FPS), f2 = Math.round(p.keyTime(2) * FPS), out = p.keyValue(1), on = p.keyValue(2);
            p.removeKey(4); p.removeKey(3);
            p.setValueAtTime((EXIT_AT + enterEnd - f2) / FPS, on); p.setValueAtTime((EXIT_AT + enterEnd - f1) / FPS, out);
            if (p.numKeys !== 4) throw new Error("exit keys landed on the enter: " + p.name);
            for (j = 1; j <= 4; j++) { straight(p, j); p.setLabelAtKey(j, j < 3 ? 9 : 1); }
            ease(p, 1, 2, 0.3, 0.3, 0.15, 1); ease(p, 3, 4, 0.85, 0, 0.7, 0.7);
        }

        // the size null covers the 4K frame exactly while the logo is attached to it, so nothing moves; then it is scaled and centred
        var z = c.layers.addNull(); z.name = SIZER; z.source.name = SIZER;
        z.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([1920, 1080]); z.property("ADBE Transform Group").property("ADBE Position").setValue([1920, 1080]);
        for (i = 1; i <= c.numLayers; i++) { L = c.layer(i); if (L !== z && L.name !== SIZER && !L.parent) L.parent = z; }
        c.width = S[1]; c.height = S[2];
        var k = (S[3] ? S[1] * S[3] / FULL : S[1] / 3840) * 100;
        z.property("ADBE Transform Group").property("ADBE Position").setValue([S[1] / 2, S[2] / 2]); z.property("ADBE Transform Group").property("ADBE Scale").setValue([k, k]);

        // the switch and the background
        var n = c.layers.addNull(); n.name = CTL; n.source.name = CTL; n.moveToBeginning();
        var cb = n.property("ADBE Effect Parade").addProperty("ADBE Checkbox Control"); cb.name = "Blue background"; cb.property(1).setValue(1);
        var bg = c.layers.addSolid(BLUE, "Background", S[1], S[2], 1); bg.moveToEnd();
        bg.property("ADBE Transform Group").property("ADBE Opacity").expression = 'thisComp.layer("' + CTL + '").effect("Blue background")(1) * 100';

        // off: read every animation no later than the hold, so the exit keys are never reached
        var sw = n.property("ADBE Effect Parade").addProperty("ADBE Checkbox Control"); sw.name = "Animate out"; sw.property(1).setValue(1);
        for (i = 0; i < props.length; i++) props[i].expression = 'thisComp.layer("' + CTL + '").effect("Animate out")(1) == 1 ? value : valueAtTime(Math.min(time, ' + (EXIT_AT - 10) / FPS + '))';

        c.duration = (EXIT_AT + enterEnd) / FPS; c.workAreaStart = 0; c.workAreaDuration = c.duration; c.time = 2;
        made.push(c.name + " " + c.width + "x" + c.height + ", " + Math.round(c.duration * FPS) + " frames, logo at " + Math.round(k * 10) / 10 + "%");
    }
    alert("Built:\n" + made.join("\n"));
})();

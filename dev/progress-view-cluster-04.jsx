// cluster-04: a "Show tests" switch between the tests view (as built) and the progress view
// (Figma Design-work, node 15492:46626). Run with the 04 comp open. Re-run safe: the progress layers are rebuilt.
//  - Adds a "Show tests" checkbox to Theme - controls (on by default, so the card looks exactly as before).
//  - Show tests ON:  unchanged.
//  - Show tests OFF: the progress view.
//      One Midnight panel, 1014 x 1014 (Panel - top grown to full height, fixed at 33,33). It fades in over l, enter curve.
//      Panel - bottom, the split line, the thin progress bar + small %, and the test rows are hidden.
//      Tag and Headline keep their place; with the panel no longer rising they rise 24 px + fade as units instead.
//      New: "Progress box" (915 x 448 chalk 0.5 px outline at 83,544) with a Spearmint 45deg hatch that fills
//      left to right with the Progress slider. (The big "100%" from the Figma was dropped in 2.8.1; a run removes
//      any "Progress big value" layer left from an earlier version.)
//      Order: panel 0, tag, headline, box, 5 frames apart (tag and headline start at their in-points).
//      Each unit is driven by a "View in" slider on its layer: 0 -> 100 enter (green), 100 -> 0 exit (red).
//      The exit is the whole enter mirrored, ending at the work-area end: box leaves first, panel last.
//  - Your keyframes on the existing layers are untouched; expressions read the checkbox.
(function () {
    var comp = app.project.activeItem;
    if (!(comp instanceof CompItem)) { alert("Open the cluster-04 comp first."); return; }
    var FPS = comp.frameRate, F = 1 / FPS;
    var CTRL = "Theme \u00B7 controls", PANEL = "Panel \u00B7 top";
    var ENTER = [0.3, 0.3, 0.15, 1], EXIT = [0.85, 0, 0.7, 0.7], GREEN = 9, RED = 1;
    var L_FRAMES = 55, STEP = 5, RISE = 24;
    var C = { chalk: [253 / 255, 255 / 255, 248 / 255], mint: [0, 223 / 255, 153 / 255] };
    // geometry: Figma frame minus 1 px, then relative to Panel - top at 33,33
    // height 448 (was the Figma's 278; set on the comp by eye in Dec 2026, built at full size so the hatch stays at 45deg)
    var BOX = { x: 83 - 33, y: 544 - 33, w: 915, h: 448 };
    var PITCH = 8;

    function layer(n) { try { return comp.layer(n); } catch (e) { return null; } }
    function tr(L) { return L.property("ADBE Transform Group"); }
    function clearKeys(p) { while (p.numKeys) p.removeKey(1); }
    function ease1D(prop, k1, k2, c, delta, T, label) {
        var d = Math.abs(delta) || 1;
        var oi = Math.min(100, Math.max(0.1, c[0] * 100)), os = (c[1] / c[0]) * d / T;
        var ii = Math.min(100, Math.max(0.1, (1 - c[2]) * 100)), is = ((1 - c[3]) / (1 - c[2])) * d / T;
        prop.setInterpolationTypeAtKey(k1, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
        prop.setInterpolationTypeAtKey(k2, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
        try { prop.setTemporalContinuousAtKey(k1, false); prop.setTemporalAutoBezierAtKey(k1, false); prop.setTemporalContinuousAtKey(k2, false); prop.setTemporalAutoBezierAtKey(k2, false); } catch (e) {}
        prop.setTemporalEaseAtKey(k1, [new KeyframeEase(0, 0.1)], [new KeyframeEase(os, oi)]);
        prop.setTemporalEaseAtKey(k2, [new KeyframeEase(is, ii)], [new KeyframeEase(0, 0.1)]);
        try { prop.setLabelAtKey(k1, label); prop.setLabelAtKey(k2, label); } catch (e2) {}
    }
    // "View in" slider: enter at frame f0 (l, enter curve), exit mirrored against the work-area end (l, exit curve)
    var WA_END = Math.round((comp.workAreaStart + comp.workAreaDuration) * FPS);
    function viewIn(L, f0) {
        var fx = L.property("ADBE Effect Parade");
        if (!fx.property("View in")) fx.addProperty("ADBE Slider Control").name = "View in";
        var s = fx.property("View in").property(1), T = L_FRAMES * F;
        var outEnd = WA_END - f0, outStart = outEnd - L_FRAMES;
        clearKeys(s);
        s.setValueAtTime(f0 * F, 0); s.setValueAtTime((f0 + L_FRAMES) * F, 100);
        s.setValueAtTime(outStart * F, 100); s.setValueAtTime(outEnd * F, 0);
        ease1D(s, 1, 2, ENTER, 100, T, GREEN);
        ease1D(s, 3, 4, EXIT, 100, T, RED);
    }
    function addRectGroup(L, name, w, h, x, y) {
        var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = name;
        g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
        var gc = L.property("ADBE Root Vectors Group").property(name).property("ADBE Vectors Group");
        gc.property(1).property("ADBE Vector Rect Size").setValue([w, h]);
        gc.property(1).property("ADBE Vector Rect Position").setValue([x, y]);
        return name;
    }
    function contents(L, name) { return L.property("ADBE Root Vectors Group").property(name).property("ADBE Vectors Group"); }

    var ctl = layer(CTRL), panel = layer(PANEL);
    if (!ctl || !panel) { alert('"' + CTRL + '" or "' + PANEL + '" not found. Open the cluster-04 comp.'); return; }

    app.beginUndoGroup("Cluster-04 progress view");

    var fx = ctl.property("ADBE Effect Parade");
    if (!fx.property("Show tests")) { var cb = fx.addProperty("ADBE Checkbox Control"); cb.name = "Show tests"; cb.property(1).setValue(1); }
    var TESTS = 'var tests = thisComp.layer("' + CTRL + '").effect("Show tests")("Checkbox") == 1;\n';
    var PROG = 'thisComp.layer("' + CTRL + '").effect("Progress")("Slider")';

    // ---- 1. hide the tests-view layers when Show tests is off
    var hidden = [];
    for (var i = 1; i <= comp.numLayers; i++) {
        var L = comp.layer(i), n = L.name;
        if (/^(Test|Result|Row) \d/.test(n) || n === "Panel \u00B7 bottom" || n === "Frame \u00B7 split" || n === "Progress fill" || n === "Progress value") {
            tr(L).property("ADBE Opacity").expression = TESTS + 'tests ? value : 0';
            hidden.push(n);
        }
    }

    // ---- 2. panel: full height, fixed, fades in
    var pc = contents(panel, "Rect").property(1);
    pc.property("ADBE Vector Rect Size").expression = TESTS + 'tests ? value : [1014, 1014]';
    pc.property("ADBE Vector Rect Position").expression = TESTS + 'tests ? value : [507, 507]';
    tr(panel).property("ADBE Position").expression = TESTS + 'tests ? value : [33, 33]';
    tr(panel).property("ADBE Opacity").expression = TESTS + 'tests ? value : effect("View in")("Slider")';
    viewIn(panel, 0);

    // ---- 3. tag + headline: rise 24 + fade (from their own resting key) when the panel no longer carries them
    function riseFade(L, f0) {
        var p = tr(L).property("ADBE Position"), rest = p.numKeys > 1 ? p.keyValue(2) : p.value;
        viewIn(L, f0);
        p.expression = TESTS + 'var e = effect("View in")("Slider") / 100;\ntests ? value : [' + rest[0] + ', ' + rest[1] + ' + ' + RISE + ' * (1 - e)]';
        tr(L).property("ADBE Opacity").expression = TESTS + 'tests ? value : effect("View in")("Slider")';
    }
    var tag = layer("Tag background"), head = layer("Headline");
    var fTag = tag ? Math.ceil(tag.inPoint * FPS - 0.001) : 16;
    var fHead = head ? Math.max(fTag + STEP, Math.ceil(head.inPoint * FPS - 0.001)) : fTag + STEP;
    var fBox = fHead + STEP;
    if (tag) riseFade(tag, fTag);
    if (head) riseFade(head, fHead);

    // ---- 4. progress box: outline, hatch (alpha-matted by a rect that grows with Progress), rebuilt each run
    var names = ["Progress box", "Progress box \u00B7 hatch", "Progress box \u00B7 matte", "Progress big value"];
    for (var k = 0; k < names.length; k++) { var old = layer(names[k]); if (old) old.remove(); }

    var box = comp.layers.addShape(); box.name = "Progress box";
    addRectGroup(box, "Outline", BOX.w, BOX.h, BOX.w / 2, BOX.h / 2);
    contents(box, "Outline").addProperty("ADBE Vector Graphic - Stroke");
    var st = contents(box, "Outline").property(2);
    st.property("ADBE Vector Stroke Color").setValue(C.chalk.concat([1])); st.property("ADBE Vector Stroke Width").setValue(0.5);
    tr(box).property("ADBE Anchor Point").setValue([0, 0]);
    box.parent = panel; tr(box).property("ADBE Position").setValue([BOX.x, BOX.y]);

    var hatch = comp.layers.addShape(); hatch.name = "Progress box \u00B7 hatch";
    var hg = hatch.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); hg.name = "Lines";
    hg.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
    hg.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
    hg.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Repeater");
    var hc = contents(hatch, "Lines");
    var diag = Math.ceil(Math.sqrt(BOX.w * BOX.w + BOX.h * BOX.h)), copies = Math.ceil(diag / PITCH) + 2;
    hc.property(1).property("ADBE Vector Rect Size").setValue([1, diag * 1.5]);
    hc.property(1).property("ADBE Vector Rect Position").setValue([-diag / 2 + BOX.w / 2, BOX.h / 2]);
    hc.property(2).property("ADBE Vector Fill Color").setValue(C.mint.concat([1]));
    hc.property(3).property("ADBE Vector Repeater Copies").setValue(copies);
    hc.property(3).property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([PITCH, 0]);
    var ht = hatch.property("ADBE Root Vectors Group").property("Lines").property("ADBE Vector Transform Group");
    ht.property("ADBE Vector Rotation").setValue(45);
    ht.property("ADBE Vector Anchor").setValue([BOX.w / 2, BOX.h / 2]);
    ht.property("ADBE Vector Position").setValue([BOX.w / 2, BOX.h / 2]);
    tr(hatch).property("ADBE Anchor Point").setValue([0, 0]);
    hatch.parent = box; tr(hatch).property("ADBE Position").setValue([0, 0]);

    var matte = comp.layers.addShape(); matte.name = "Progress box \u00B7 matte";
    addRectGroup(matte, "Fill", BOX.w, BOX.h, BOX.w / 2, BOX.h / 2);
    contents(matte, "Fill").addProperty("ADBE Vector Graphic - Fill");
    var mr = contents(matte, "Fill").property(1);
    mr.property("ADBE Vector Rect Size").expression = 'var p = Math.max(0, Math.min(100, ' + PROG + ')) / 100; [' + BOX.w + ' * p, ' + BOX.h + ']';
    mr.property("ADBE Vector Rect Position").expression = 'var s = content("Fill").content(1).size; [s[0] / 2, s[1] / 2]';
    tr(matte).property("ADBE Anchor Point").setValue([0, 0]);
    matte.parent = box; tr(matte).property("ADBE Position").setValue([0, 0]);

    // stacking: just above the panel, matte directly above the hatch
    box.moveBefore(panel); hatch.moveBefore(panel); matte.moveBefore(hatch);
    if (typeof hatch.setTrackMatte === "function") hatch.setTrackMatte(matte, TrackMatteType.ALPHA);
    else hatch.trackMatteType = TrackMatteType.ALPHA;
    matte.enabled = false;

    // ---- 5. motion + visibility of the box (progress view only)
    viewIn(box, fBox);
    tr(box).property("ADBE Position").expression = 'var e = effect("View in")("Slider") / 100;\n[' + BOX.x + ', ' + BOX.y + ' + ' + RISE + ' * (1 - e)]';
    tr(box).property("ADBE Opacity").expression = TESTS + 'tests ? 0 : effect("View in")("Slider")';
    tr(hatch).property("ADBE Opacity").expression = 'thisComp.layer("Progress box").transform.opacity';

    app.endUndoGroup();
    alert("Show tests switch added.\n\nHidden in the progress view: " + hidden.length + " layers.\nEnter frames: panel 0, tag " + fTag + ", headline " + fHead +
        ", box " + fBox + " (l = " + L_FRAMES + "f). Exits mirrored to frame " + WA_END + ".\n\nUntick Theme \u00B7 controls > Show tests to check the progress view, then save the project.");
})();

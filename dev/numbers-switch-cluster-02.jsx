// cluster-02: a "Show numbers" switch for the metrics. Run with the 02 comp open. Re-run safe.
//  - Adds a "Show numbers" checkbox to Theme - controls (on by default, so the card looks exactly as before).
//  - Renames "Metric racks - unit" to "Label 1" and "Metric MW - unit" to "Label 2" (the words "racks" and "MW").
//  - Numbers ON:  unchanged. The labels sit just after their number and ride its rise, as now.
//  - Numbers OFF: "Metric racks" and "Metric MW" are hidden. Label 1's anchor (left of the text) sits at x 65.
//    Label 2 is right-aligned: its anchor moves to the right edge of the text and sits at x 1000 (80 px in from the edge).
//    Both labels then enter on their own: rise 24 px + fade as one unit, l (55f), enter curve, driven by a "Words"
//    slider on each label (0 -> 100, green keys). The exit is the enter reversed (exit curve, red keys), ending where
//    the label's fade-out ends today. Re-running add-exit-reverse.jsx mirrors these keys the same way.
//  - The labels' leading space (" racks") is added by an expression only when the numbers show, so people can type
//    "racks" or " racks" and both work.
// Grid, lines, corners, panel, tag and headline are not touched.
(function () {
    var comp = app.project.activeItem;
    if (!(comp instanceof CompItem)) { alert("Open the cluster-02 comp first."); return; }
    var FPS = comp.frameRate, F = 1 / FPS;
    var CTRL = "Theme \u00B7 controls";
    var ENTER = [0.3, 0.3, 0.15, 1], EXIT = [0.85, 0, 0.7, 0.7], GREEN = 9, RED = 1;
    var L_FRAMES = 55, RISE = 24;
    var LABEL1_X = 65, LABEL2_X = 1000;

    function layer(n) { try { return comp.layer(n); } catch (e) { return null; } }
    function tr(L) { return L.property("ADBE Transform Group"); }
    function snap(t) { return Math.round(t * FPS) / FPS; }
    function clearKeys(p) { while (p.numKeys) p.removeKey(1); }
    // Bezier -> AE ease on a 1D property between keys k1 and k2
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
    function slider(L, name) {
        var fx = L.property("ADBE Effect Parade");
        if (!fx.property(name)) fx.addProperty("ADBE Slider Control").name = name;
        return fx.property(name).property(1);
    }

    var ctl = layer(CTRL);
    if (!ctl) { alert('"' + CTRL + '" not found. Open the cluster-02 comp.'); return; }

    app.beginUndoGroup("Cluster-02 numbers switch");

    // 1. the switch
    var fx = ctl.property("ADBE Effect Parade");
    if (!fx.property("Show numbers")) { var cb = fx.addProperty("ADBE Checkbox Control"); cb.name = "Show numbers"; cb.property(1).setValue(1); }
    var SHOW = 'thisComp.layer("' + CTRL + '").effect("Show numbers")("Checkbox") == 1';

    // 2. rename the unit layers (re-run safe)
    var pairs = [
        { label: "Label 1", old: "Metric racks \u00B7 unit", num: "Metric racks", count: "Racks count", x: LABEL1_X, right: false },
        { label: "Label 2", old: "Metric MW \u00B7 unit", num: "Metric MW", count: "MW count", x: LABEL2_X, right: true }
    ];
    var report = [];
    for (var i = 0; i < pairs.length; i++) {
        var P = pairs[i];
        var lab = layer(P.label) || layer(P.old), num = layer(P.num);
        if (!lab || !num) { report.push("Skipped " + P.label + ": layer not found."); continue; }
        lab.name = P.label;

        // resting baseline = the number's lowest y across its position keys (where it lands)
        var nPos = tr(num).property("ADBE Position"), restY = nPos.value[1];
        if (nPos.numKeys) { restY = nPos.keyValue(1)[1]; for (var k = 2; k <= nPos.numKeys; k++) restY = Math.min(restY, nPos.keyValue(k)[1]); }

        // 3. the number hides when the switch is off
        var nOp = tr(num).property("ADBE Opacity");
        nOp.expression = 'var show = ' + SHOW + ';\nshow ? value : 0';

        // 4. "Words" slider on the label: 0 -> 100 enter, 100 -> 0 exit (used only when the numbers are hidden)
        var lOp = tr(lab).property("ADBE Opacity");
        var tIn = lOp.numKeys ? snap(lOp.keyTime(1)) : snap(0.17);
        var tOutEnd = lOp.numKeys > 2 ? snap(lOp.keyTime(lOp.numKeys)) : snap(comp.workAreaStart + comp.workAreaDuration - 2 * F);
        var T = L_FRAMES * F, tInEnd = tIn + T, tOut = tOutEnd - T;
        if (tOut < tInEnd) { tOut = tInEnd; tOutEnd = tOut + T; }
        var w = slider(lab, "Words");
        clearKeys(w);
        w.setValueAtTime(tIn, 0); w.setValueAtTime(tInEnd, 100);
        w.setValueAtTime(tOut, 100); w.setValueAtTime(tOutEnd, 0);
        ease1D(w, 1, 2, ENTER, 100, T, GREEN);
        ease1D(w, 3, 4, EXIT, 100, T, RED);

        // 5. position: numbers on = after the number (as before); off = fixed x, rise 24 px with the Words slider
        tr(lab).property("ADBE Position").expression =
            'var show = ' + SHOW + ';\n' +
            'var out;\n' +
            'if (show) {\n' +
            '  var v = thisComp.layer("' + P.num + '"); var s = thisComp.layer("' + CTRL + '").effect("' + P.count + '")("Slider"); var tEnd = time;\n' +
            '  for (var i = 1; i <= s.numKeys; i++) { if (s.key(i).value >= 100) { tEnd = s.key(i).time; break; } }\n' +
            '  var r = v.sourceRectAtTime(tEnd - v.startTime, false);\n' +
            '  out = [v.position[0] + r.left + r.width, v.position[1]];\n' +
            '} else {\n' +
            '  var w = effect("Words")("Slider");\n' +
            '  out = [' + P.x + ', ' + restY + ' + ' + RISE + ' * (1 - w / 100)];\n' +
            '}\n' +
            'out';

        // 6. anchor: Label 2 right-aligns when the numbers are hidden (anchor on the right edge of the text)
        var anc = tr(lab).property("ADBE Anchor Point");
        if (P.right) anc.expression =
            'var show = ' + SHOW + ';\n' +
            'var out = value;\n' +
            'if (!show) { var r = sourceRectAtTime(time, false); out = [r.left + r.width, value[1]]; }\n' +
            'out';
        else anc.expression = '';

        // 7. opacity: numbers on = your keys; off = the Words slider (fade and rise as one)
        lOp.expression = 'var show = ' + SHOW + ';\nshow ? value : effect("Words")("Slider")';

        // 8. text: leading space only when there's a number in front of it
        lab.property("ADBE Text Properties").property("ADBE Text Document").expression =
            'var show = ' + SHOW + ';\nvar t = String(value).replace(/^\\s+/, "");\nshow ? " " + t : t';

        report.push(P.label + ": rest y " + Math.round(restY * 10) / 10 + ", words in " + tIn.toFixed(2) + "-" + tInEnd.toFixed(2) + " s, out " + tOut.toFixed(2) + "-" + tOutEnd.toFixed(2) + " s");
    }

    app.endUndoGroup();
    alert("Numbers switch added.\n\n" + report.join("\n") + "\n\nUntick Theme \u00B7 controls > Show numbers to check the words-only version, then save the project.");
})();

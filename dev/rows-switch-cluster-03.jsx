// cluster-03: a "Four rows" switch for the spec table. Run with the 03 comp open. Re-run safe.
//  - Adds a "Four rows" checkbox to Theme - controls (on by default, so the card looks exactly as before).
//  - Four rows ON:  unchanged (GPUs / Platform / Location / Fabric + Status, 76.5 px rows, label 26 / value 32 / pill 28).
//  - Four rows OFF: the three-row design (Figma Design-work, node 15492:46590):
//      Row 4 (label, value, divider) hidden.
//      Rows 1-3 on a 94.5 px pitch starting at y 587.25, every label, value and the pill text at 35 px.
//      Status row 136 px tall: label baseline in line with the pill text, pill 74 px tall (15 px padding).
//      Status takes Row 4's place in the stagger: it comes in one step earlier (its in-point moves to Row 4's),
//      and the whole of its motion, exit included, plays that step earlier too.
//  - Everything is done with expressions reading the checkbox, so the switch works live in the mogrt.
//    Your keyframes are untouched: positions add an offset to them, opacity and timing read them with valueAtTime.
// Coordinates follow build-cluster-03.jsx: Figma frame minus 1 px, baselines from DM Sans metrics.
(function () {
    var comp = app.project.activeItem;
    if (!(comp instanceof CompItem)) { alert("Open the cluster-03 comp first."); return; }
    var CTRL = "Theme \u00B7 controls", PANEL = [33, 547];
    var ASC = 0.992, DESC = 0.310;
    function baselineY(top, size, lh) { return top + (lh * size - (ASC + DESC) * size) / 2 + ASC * size; }
    function layer(n) { try { return comp.layer(n); } catch (e) { return null; } }
    function tr(L) { return L.property("ADBE Transform Group"); }
    function r3(v) { return Math.round(v * 1000) / 1000; }
    // the resting y of a keyed position = its value at the last enter key (key 2), else its static value
    function restY(L) { var p = tr(L).property("ADBE Position"); return p.numKeys > 1 ? p.keyValue(2)[1] : p.value[1]; }

    // ---- three-row layout (comp coordinates), from Figma 15492:46590
    var SIZE = 35, TY = 587.25, RH = 94.5, PAD = 31, TW = 913;
    var labelBase = [], valueRel = [], dividerRel = [];
    for (var i = 0; i < 3; i++) {
        var top = TY + i * RH;
        var lb = baselineY(top + PAD + (32 - 24) / 2, SIZE, 24 / SIZE);   // label box (24 tall) centred in the 32 px value line
        var vb = baselineY(top + PAD, SIZE, 32 / SIZE);                   // value: DM Mono, 32 px line
        labelBase.push(lb - PANEL[1]);                                     // rows are parented to Panel - bottom
        valueRel.push([TW, r3(vb - lb)]);
        dividerRel.push([0, r3(Math.round(top + RH) - lb)]);
    }
    var sTop = TY + 3 * RH;                                                // status row, 136 tall
    var sLabel = baselineY(sTop + 56, SIZE, 24 / SIZE);
    var pillTop = sTop + PAD, PILL_H = 74;
    var sText = baselineY(pillTop + 15, SIZE, 1.25);
    var bgRel = [TW, r3(pillTop - sLabel)];
    var txtRel = [-15, r3(sText - pillTop)];

    var ctl = layer(CTRL);
    if (!ctl) { alert('"' + CTRL + '" not found. Open the cluster-03 comp.'); return; }
    var need = ["Row 1 label", "Row 2 label", "Row 3 label", "Row 4 label", "Status label", "Status background", "Status"];
    for (var n = 0; n < need.length; n++) if (!layer(need[n])) { alert('Layer "' + need[n] + '" not found.'); return; }

    app.beginUndoGroup("Cluster-03 rows switch");

    var fx = ctl.property("ADBE Effect Parade");
    if (!fx.property("Four rows")) { var cb = fx.addProperty("ADBE Checkbox Control"); cb.name = "Four rows"; cb.property(1).setValue(1); }
    var THREE = 'var three = thisComp.layer("' + CTRL + '").effect("Four rows")("Checkbox") != 1;\n';
    function sizeExpr(L) {
        L.property("ADBE Text Properties").property("ADBE Text Document").expression =
            THREE + 'three ? text.sourceText.style.setFontSize(' + SIZE + ') : value';
    }
    function posExpr(L, three) {   // three = [x, y] used when Four rows is off
        tr(L).property("ADBE Position").expression = THREE + 'three ? [' + three[0] + ', ' + three[1] + '] : value';
    }

    // ---- rows 1-3: shift the keyed rise onto the new baselines, resize the type, re-place value and divider
    for (var r = 1; r <= 3; r++) {
        var lab = layer("Row " + r + " label"), val = layer("Row " + r + " value"), div = layer("Row " + r + " divider");
        var dy = r3(labelBase[r - 1] - restY(lab));
        tr(lab).property("ADBE Position").expression = THREE + 'value + [0, three ? ' + dy + ' : 0]';
        sizeExpr(lab);
        if (val) { sizeExpr(val); posExpr(val, valueRel[r - 1]); }
        if (div) posExpr(div, dividerRel[r - 1]);
    }

    // ---- row 4: hidden (opacity doesn't pass down through parenting, so each layer gets it)
    var r4 = ["Row 4 label", "Row 4 value", "Row 4 divider"];
    for (var k = 0; k < r4.length; k++) { var L4 = layer(r4[k]); if (L4) tr(L4).property("ADBE Opacity").expression = THREE + 'three ? 0 : value'; }

    // ---- status row: one stagger step earlier, new baseline, bigger pill
    var row4 = layer("Row 4 label"), sl = layer("Status label"), sb = layer("Status background"), st = layer("Status");
    var STEP = r3(sl.startTime - row4.startTime);                 // the row stagger (startTime never moves, so re-run safe)
    var IN4 = r3(sl.startTime), IN3 = r3(row4.inPoint);           // when the status row appears, four rows / three rows
    var sdy = r3((sLabel - PANEL[1]) - restY(sl));
    var status = [sl, sb, st];
    for (var s = 0; s < status.length; s++) {
        if (status[s].inPoint > IN3) status[s].inPoint = IN3;
        tr(status[s]).property("ADBE Opacity").expression =
            THREE + 'var d = three ? ' + STEP + ' : 0, t0 = three ? ' + IN3 + ' : ' + IN4 + ';\ntime < t0 ? 0 : valueAtTime(time + d)';
    }
    tr(sl).property("ADBE Position").expression = THREE + 'var d = three ? ' + STEP + ' : 0;\nvalueAtTime(time + d) + [0, three ? ' + sdy + ' : 0]';
    sizeExpr(sl);
    posExpr(sb, bgRel);
    posExpr(st, txtRel);
    sizeExpr(st);
    var rect = sb.property("ADBE Root Vectors Group").property("Rect").property("ADBE Vectors Group").property(1);
    rect.property("ADBE Vector Rect Size").expression =
        THREE + 'var t = thisComp.layer("Status"); var r = t.sourceRectAtTime(time, false); [r.width + 30, three ? ' + PILL_H + ' : 65]';

    app.endUndoGroup();
    alert("Four rows switch added.\n\nThree-row offsets: rows " + [labelBase[0], labelBase[1], labelBase[2]].join(", ").replace(/(\.\d{3})\d+/g, "$1") +
        "\nStatus moves " + sdy + " px and comes in " + STEP + " s earlier.\n\nUntick Theme \u00B7 controls > Four rows to check the three-row version, then save the project.");
})();

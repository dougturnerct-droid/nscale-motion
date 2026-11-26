// Animates "end card" like cluster 01 / 05: the frame lines draw from the centre outwards (l, line curve), the corners
// mark in (s, enter), and the blue background and logo are revealed through the window between the lines (same
// window matte as the cluster cards). The logo keeps its rise + fade (l, enter), starting 2f before the lines clear it.
// The exit is the enter reversed (runs dev/add-exit-reverse.jsx at the end). Run with the comp open; re-run replaces.
(function () {
    var MOMENT = "expressive";
    var comp = app.project.activeItem;
    if (!(comp instanceof CompItem) || comp.name !== "end card") { for (var i = 1; i <= app.project.numItems; i++) if (app.project.item(i) instanceof CompItem && app.project.item(i).name === "end card") comp = app.project.item(i); }
    if (!(comp instanceof CompItem)) { alert("No comp called \"end card\". Run build-end-card.jsx first."); return; }
    var FPS = comp.frameRate, F = 1 / FPS;
    var TOK = {
        productive: { xs: 50, s: 133, m: 217, l: 350, xl: 567, xxl: 917, enter: [0.2, 0.8, 0.3, 1], exit: [0.7, 0, 0.8, 0.2], move: [0.65, 0, 0.35, 1], line: [0.55, 0, 0.9, 0.55], rise: 24 },
        expressive: { xs: 217, s: 350, m: 567, l: 917, xl: 1483, xxl: 2400, enter: [0.3, 0.3, 0.15, 1], exit: [0.85, 0, 0.7, 0.7], move: [0.5, 0.13, 0.3, 1], line: [0.6, 0, 0.8, 0.5], rise: 24 }
    }[MOMENT];
    var LABEL = { enter: 9, exit: 1, move: 8, line: 2 };
    function fr(ms) { return Math.max(1, Math.round(ms / 1000 * FPS)) * F; }
    var L = fr(TOK.l), S = fr(TOK.s), LEAD = 2 * F;

    function bez(s, a, b) { var u = 1 - s; return 3 * u * u * s * a + 3 * u * s * s * b + s * s * s; }
    function whenAt(curve, frac) { if (frac <= 0) return 0; if (frac >= 1) return 1; var lo = 0, hi = 1; for (var i = 0; i < 40; i++) { var mid = (lo + hi) / 2; if (bez(mid, curve[1], curve[3]) < frac) lo = mid; else hi = mid; } return bez((lo + hi) / 2, curve[0], curve[2]); }
    function curveName(c) { for (var k in LABEL) if (LABEL.hasOwnProperty(k) && TOK[k] === c) return k; return "enter"; }
    function ease(prop, k1, k2, curve, delta, T) {
        var x1 = curve[0], y1 = curve[1], x2 = curve[2], y2 = curve[3], d = Math.abs(delta) || 1;
        var oi = Math.min(100, Math.max(0.1, x1 * 100)), os = (x1 > 0 ? y1 / x1 : 0) * d / T;
        var ii = Math.min(100, Math.max(0.1, (1 - x2) * 100)), is = (x2 < 1 ? (1 - y2) / (1 - x2) : 0) * d / T;
        prop.setInterpolationTypeAtKey(k1, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
        prop.setInterpolationTypeAtKey(k2, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
        try { prop.setTemporalContinuousAtKey(k1, false); prop.setTemporalAutoBezierAtKey(k1, false); prop.setTemporalContinuousAtKey(k2, false); prop.setTemporalAutoBezierAtKey(k2, false); } catch (e) {}
        var dims = 1; try { dims = prop.isSpatial ? 1 : (prop.value.length || 1); } catch (e2) {}
        function mk(sp, inf) { var a = []; for (var i = 0; i < dims; i++) a.push(new KeyframeEase(sp, inf)); return a; }
        prop.setTemporalEaseAtKey(k1, mk(0, 0.1), mk(os, oi));
        prop.setTemporalEaseAtKey(k2, mk(is, ii), mk(0, 0.1));
        var lb = LABEL[curveName(curve)]; try { prop.setLabelAtKey(k1, lb); prop.setLabelAtKey(k2, lb); } catch (e3) {}
    }
    function clearKeys(prop) { while (prop.numKeys) prop.removeKey(1); }
    function key1D(prop, t0, v0, t1, v1, curve) { clearKeys(prop); prop.setValueAtTime(t0, v0); prop.setValueAtTime(t1, v1); ease(prop, 1, 2, curve, v1 - v0, t1 - t0); }
    function key2D(prop, t0, v0, t1, v1, curve) { clearKeys(prop); prop.setValueAtTime(t0, v0); prop.setValueAtTime(t1, v1); var dx = v1[0] - v0[0], dy = v1[1] - v0[1]; ease(prop, 1, 2, curve, Math.sqrt(dx * dx + dy * dy), t1 - t0); try { prop.setSpatialTangentsAtKey(1, [0, 0], [0, 0]); prop.setSpatialTangentsAtKey(2, [0, 0], [0, 0]); } catch (e) {} }
    function layer(n) { try { return comp.layer(n); } catch (e) { return null; } }
    function tr(Lr) { return Lr.property("ADBE Transform Group"); }

    var CX = comp.width / 2, CY = comp.height / 2, T_LINE = L;
    var LN = "Frame \u00b7 left", RN = "Frame \u00b7 right", TN = "Frame \u00b7 top", BN = "Frame \u00b7 bottom";

    app.beginUndoGroup("Animate end card");
    comp.workAreaStart = 0; comp.workAreaDuration = comp.duration;

    // ---- 1. lines from the centre out, corners mark in as the lines arrive
    var lines = { top: [layer(TN), 33], bottom: [layer(BN), 1046], left: [layer(LN), 33], right: [layer(RN), 1046] };
    for (var k in lines) {
        if (!lines.hasOwnProperty(k) || !lines[k][0]) continue;
        var Ln = lines[k][0], end = lines[k][1], p = tr(Ln).property("ADBE Position");
        if (k === "top" || k === "bottom") key2D(p, 0, [0, CY], T_LINE, [0, end], TOK.line); else key2D(p, 0, [CX, 0], T_LINE, [end, 0], TOK.line);
    }
    var corners = [["Corner \u00b7 top left", -45], ["Corner \u00b7 top right", 45], ["Corner \u00b7 bottom left", -45], ["Corner \u00b7 bottom right", 45]], tC = Math.max(0, T_LINE - LEAD);
    for (var c = 0; c < corners.length; c++) {
        var Cl = layer(corners[c][0]); if (!Cl) continue;
        var ap = tr(Cl).property("ADBE Anchor Point"), cp = tr(Cl).property("ADBE Position"); clearKeys(cp);
        if (ap.value[0] < 1) { ap.setValue([2.5, 2.5]); cp.setValue([cp.value[0] + 2.5, cp.value[1] + 2.5]); }
        var sc = tr(Cl).property("ADBE Scale"); clearKeys(sc); sc.setValue([100, 100]);
        key1D(tr(Cl).property("ADBE Rotate Z"), tC, corners[c][1], tC + S, 0, TOK.enter);
        key1D(tr(Cl).property("ADBE Opacity"), tC, 0, tC + S, 100, TOK.enter);
    }

    // ---- 2. logo: rise 24px + fade, l, enter, 2f before the left/right lines clear its width (760 wide, centred)
    var logo = layer("Logo");
    if (logo) {
        var half = 380, tHit = whenAt(TOK.line, half / (CX - 33)) * T_LINE, t0 = Math.max(0, Math.round((tHit - LEAD) * FPS) * F);
        var T = tr(logo), pos = T.property("ADBE Position"); clearKeys(pos);
        var p0 = pos.value, base = [p0[0], CY + 40.5];   // the build script centres it at 499 + 81/2; keep that
        try { pos.dimensionsSeparated = true; } catch (e) {}
        var px = T.property("ADBE Position_0"), py = T.property("ADBE Position_1"); clearKeys(px); px.setValue(base[0]);
        key1D(py, t0, base[1] + TOK.rise, t0 + L, base[1], TOK.enter);
        key1D(T.property("ADBE Opacity"), t0, 0, t0 + L, 100, TOK.enter);
    }

    // ---- 3. window matte on Background and Logo (same as add-window-matte.jsx)
    for (var i = comp.numLayers; i >= 1; i--) if (/^Window matte/.test(comp.layer(i).name)) comp.layer(i).remove();
    var targets = ["Background", "Logo"];
    for (var t = 0; t < targets.length; t++) {
        var target = layer(targets[t]); if (!target) continue;
        var M = comp.layers.addShape(); M.name = "Window matte \u00b7 " + targets[t]; M.label = 9;
        var g = M.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = "Window";
        g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
        g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
        var gc = M.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group");
        gc.property(2).property("ADBE Vector Fill Color").setValue([1, 1, 1, 1]);
        M.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0]);
        M.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
        var pre = 'var l = thisComp.layer("' + LN + '").position[0], r = thisComp.layer("' + RN + '").position[0];' +
                  'var t = thisComp.layer("' + TN + '").position[1], b = thisComp.layer("' + BN + '").position[1];';
        gc.property(1).property("ADBE Vector Rect Size").expression = pre + '[Math.max(0, r - l), Math.max(0, b - t)]';
        gc.property(1).property("ADBE Vector Rect Position").expression = pre + '[(l + r) / 2, (t + b) / 2]';
        M.moveBefore(target);
        if (typeof target.setTrackMatte === "function") target.setTrackMatte(M, TrackMatteType.ALPHA); else target.trackMatteType = TrackMatteType.ALPHA;
    }
    app.endUndoGroup();

    // ---- 4. exit = enter reversed, ending at the work-area end
    var exitScript = null;
    try { exitScript = new File(File($.fileName).parent.fsName + "/add-exit-reverse.jsx"); } catch (e4) {}
    if (exitScript && exitScript.exists) { comp.openInViewer(); $.evalFile(exitScript); }
    else alert("End card animated. Now run dev/add-exit-reverse.jsx with the comp open to add the exit.");
})();

// Animates "end card" like cluster 02: the blue background fades in (l, enter), the frame lines come in from just
// outside the frame (s, move curve, as in 02), the corners mark in (s, enter) as the lines land, and the logo keeps
// its rise + fade (l, enter) from frame 0. No window matte. The comp is set to 4 s. The exit is the enter reversed (runs add-exit-reverse.jsx).
// Run with the comp open; re-run replaces.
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
    var DUR = 4; try { comp.duration = DUR; } catch (eD) {}   // the card lasts 4 s; the exit ends at the work-area end
    comp.workAreaStart = 0; comp.workAreaDuration = Math.min(DUR, comp.duration);

    // ---- 1. lines from just outside the frame to 33 / 1046, s, move curve (cluster 02). Corners mark in as they land.
    var T_IN = S;
    var lines = { top: [layer(TN), -2, 33], bottom: [layer(BN), 1082, 1046], left: [layer(LN), -2, 33], right: [layer(RN), 1080, 1046] };
    for (var k in lines) {
        if (!lines.hasOwnProperty(k) || !lines[k][0]) continue;
        var Ln = lines[k][0], from = lines[k][1], to = lines[k][2], p = tr(Ln).property("ADBE Position");
        if (k === "top" || k === "bottom") key2D(p, 0, [0, from], T_IN, [0, to], TOK.move); else key2D(p, 0, [from, 0], T_IN, [to, 0], TOK.move);
    }
    var corners = [["Corner \u00b7 top left", -45], ["Corner \u00b7 top right", 45], ["Corner \u00b7 bottom left", -45], ["Corner \u00b7 bottom right", 45]], tC = Math.max(0, T_IN - LEAD);
    for (var c = 0; c < corners.length; c++) {
        var Cl = layer(corners[c][0]); if (!Cl) continue;
        var ap = tr(Cl).property("ADBE Anchor Point"), cp = tr(Cl).property("ADBE Position"); clearKeys(cp);
        if (ap.value[0] < 1) { ap.setValue([2.5, 2.5]); cp.setValue([cp.value[0] + 2.5, cp.value[1] + 2.5]); }
        var sc = tr(Cl).property("ADBE Scale"); clearKeys(sc); sc.setValue([100, 100]);
        key1D(tr(Cl).property("ADBE Rotate Z"), tC, corners[c][1], tC + S, 0, TOK.enter);
        key1D(tr(Cl).property("ADBE Opacity"), tC, 0, tC + S, 100, TOK.enter);
    }

    // ---- 1b. background fades in, l, enter, from frame 0
    var bgL = layer("Background");
    if (bgL) key1D(tr(bgL).property("ADBE Opacity"), 0, 0, L, 100, TOK.enter);

    // ---- 2. logo: rise 24px + fade, l, enter, from frame 0
    var logo = layer("Logo");
    if (logo) {
        var t0 = 0, T = tr(logo), pos = T.property("ADBE Position"); clearKeys(pos);
        var p0 = pos.value, base = [p0[0], CY + 40.5];   // the build script centres it at 499 + 81/2; keep that
        try { pos.dimensionsSeparated = true; } catch (e) {}
        var px = T.property("ADBE Position_0"), py = T.property("ADBE Position_1"); clearKeys(px); px.setValue(base[0]);
        key1D(py, t0, base[1] + TOK.rise, t0 + L, base[1], TOK.enter);
        key1D(T.property("ADBE Opacity"), t0, 0, t0 + L, 100, TOK.enter);
    }

    // ---- 3. no window matte on this card: drop any left from an earlier run
    for (var i = comp.numLayers; i >= 1; i--) if (/^Window matte/.test(comp.layer(i).name)) comp.layer(i).remove();
    if (bgL) { try { bgL.setTrackMatte(null, TrackMatteType.NO_TRACK_MATTE); } catch (e5) { try { bgL.trackMatteType = TrackMatteType.NO_TRACK_MATTE; } catch (e6) {} } }
    if (logo) { try { logo.setTrackMatte(null, TrackMatteType.NO_TRACK_MATTE); } catch (e7) { try { logo.trackMatteType = TrackMatteType.NO_TRACK_MATTE; } catch (e8) {} } }
    app.endUndoGroup();

    // ---- 4. exit = enter reversed, ending at the work-area end (dev/add-exit-reverse.jsx, found next to this script,
    //         in the panel's dev folder, or next to the template project)
    var tries = [], exitScript = null;
    try { tries.push(new File(File($.fileName).parent.fsName + "/add-exit-reverse.jsx")); } catch (e4) {}
    try { if (typeof NSM_EXT !== "undefined" && NSM_EXT) tries.push(new File(NSM_EXT.fsName + "/dev/add-exit-reverse.jsx")); } catch (e5) {}
    try { if (app.project.file) tries.push(new File(app.project.file.parent.parent.fsName + "/dev/add-exit-reverse.jsx")); } catch (e6) {}
    for (var ti = 0; ti < tries.length && !exitScript; ti++) if (tries[ti].exists) exitScript = tries[ti];
    if (exitScript) { comp.openInViewer(); $.evalFile(exitScript); }
    else alert("End card animated (no exit yet): couldn't find dev/add-exit-reverse.jsx. Run it with the comp open to add the exit.");
})();

// cluster-05: layout v2 (Figma Design-work, node 15492:46466), patched onto the open comp. Destructive, re-run safe.
// Your animation is kept; only these change:
//  - Card background: 1014 x 665 (was 523), so it reaches y 943.
//  - Stat caption: two lines, "NVIDIA GB300 GPUs." / "Handed over in four weeks." (same first baseline, leading 61.6).
//  - Tag background: Chalk (was Spearmint). The label stays Midnight.
//  - New status chip under the caption: "Status background" (Spearmint, fits the text, padding 15, 65 tall) at 78, 828,
//    with "Status" (DM Sans Black 28, -3%, Midnight, "Live") parented to it. Both sit behind the same window matte
//    as the other text. It rises 24 + fades as one unit: the caption's enter keys, 4 frames later.
// Afterwards, re-run add-exit-reverse.jsx (work area = card length) so the chip gets its mirrored exit with the rest.
(function () {
    var comp = app.project.activeItem;
    if (!(comp instanceof CompItem)) { alert("Open the cluster-05 comp first."); return; }
    var FPS = comp.frameRate, F = 1 / FPS;
    var C = { chalk: [253 / 255, 255 / 255, 248 / 255], midnight: [4 / 255, 14 / 255, 39 / 255], mint: [0, 223 / 255, 153 / 255] };
    var CHIP = { x: 78, y: 828 }, STEP = 4, RED = 1;
    function layer(n) { try { return comp.layer(n); } catch (e) { return null; } }
    function tr(L) { return L.property("ADBE Transform Group"); }
    function rectOf(L) { return L.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group"); }

    var card = layer("Card background"), cap = layer("Stat caption"), tagBg = layer("Tag background");
    var win = layer("Window matte \u00B7 Panel");
    if (!card || !cap || !tagBg) { alert("Card background, Stat caption or Tag background not found. Open the cluster-05 comp."); return; }

    app.beginUndoGroup("Cluster-05 layout v2");

    // 1. card background
    var cr = rectOf(card).property(1);
    cr.property("ADBE Vector Rect Size").setValue([1014, 665]);
    cr.property("ADBE Vector Rect Position").setValue([507, 332.5]);

    // 2. two-line caption, same style
    var ctp = cap.property("ADBE Text Properties").property("ADBE Text Document"), cd = ctp.value;
    cd.text = "NVIDIA GB300 GPUs.\rHanded over in four weeks.";
    try { cd.leading = 61.6; } catch (e) {}
    ctp.setValue(cd);

    // 3. tag: Chalk
    var tf = rectOf(tagBg).property(2).property("ADBE Vector Fill Color");
    tf.expression = ""; tf.setValue(C.chalk.concat([1]));

    // 4. status chip (rebuilt each run)
    var old = layer("Status"); if (old) old.remove();
    old = layer("Status background"); if (old) old.remove();

    var bg = comp.layers.addShape(); bg.name = "Status background";
    var g = bg.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = "Rect";
    g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
    g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
    var gc = rectOf(bg);
    gc.property(2).property("ADBE Vector Fill Color").setValue(C.mint.concat([1]));
    gc.property(1).property("ADBE Vector Rect Size").expression = 'var t = thisComp.layer("Status"); var r = t.sourceRectAtTime(time, false); [r.width + 30, 65]';
    gc.property(1).property("ADBE Vector Rect Position").expression = 'var s = content(1).content(1).size; [s[0] / 2, s[1] / 2]';
    tr(bg).property("ADBE Anchor Point").setValue([0, 0]);
    tr(bg).property("ADBE Position").setValue([CHIP.x, CHIP.y]);

    var txt = comp.layers.addText("Live"); txt.name = "Status";
    var tp = txt.property("ADBE Text Properties").property("ADBE Text Document"), d = tp.value;
    try { d.font = "DMSans-Black"; } catch (e2) {}
    d.fontSize = 28; d.fillColor = C.midnight; d.applyFill = true; d.applyStroke = false; d.tracking = -30;
    try { d.leading = 35; } catch (e3) {}
    d.justification = ParagraphJustification.LEFT_JUSTIFY; tp.setValue(d);
    txt.parent = bg; tr(txt).property("ADBE Position").setValue([15, 42.048]);   // same offset as the tag label
    tr(txt).property("ADBE Opacity").expression = 'thisComp.layer("Status background").transform.opacity';

    // stacking: just above the caption, text over its background; same window matte as the caption
    bg.moveBefore(cap); txt.moveBefore(bg);
    if (win) {
        var mt = cap.trackMatteType && cap.trackMatteType !== TrackMatteType.NO_TRACK_MATTE ? cap.trackMatteType : TrackMatteType.ALPHA;
        if (typeof bg.setTrackMatte === "function") { bg.setTrackMatte(win, mt); txt.setTrackMatte(win, mt); }
    }

    // 5. motion: the caption's enter keys (not the red exit ones), STEP frames later, shifted onto the chip's y
    var cPos = tr(cap).property("ADBE Position"), sep = cPos.dimensionsSeparated;
    var srcY = sep ? tr(cap).property("ADBE Position_1") : cPos, srcO = tr(cap).property("ADBE Opacity");
    var capRest = sep ? srcY.value : cPos.value[1];
    if (srcY.numKeys > 1) capRest = sep ? srcY.keyValue(2) : srcY.keyValue(2)[1];
    var dy = CHIP.y - capRest, shift = STEP * F;
    var bPos = tr(bg).property("ADBE Position");
    bPos.dimensionsSeparated = true;
    var dstY = tr(bg).property("ADBE Position_1"), dstO = tr(bg).property("ADBE Opacity");
    function copyEnter(src, dst, mapV) {
        var n = 0;
        for (var k = 1; k <= src.numKeys; k++) {
            var lab = 0; try { lab = src.keyLabel(k); } catch (e) {}
            if (lab === RED) continue;
            var t = src.keyTime(k) + shift, v = mapV(src.keyValue(k));
            dst.setValueAtTime(t, v); n++;
            var i = dst.nearestKeyIndex(t);
            dst.setInterpolationTypeAtKey(i, src.keyInInterpolationType(k), src.keyOutInterpolationType(k));
            try { dst.setTemporalContinuousAtKey(i, false); dst.setTemporalAutoBezierAtKey(i, false); } catch (e1) {}
            try { dst.setTemporalEaseAtKey(i, src.keyInTemporalEase(k), src.keyOutTemporalEase(k)); } catch (e2) {}
            try { dst.setLabelAtKey(i, lab); } catch (e3) {}
        }
        return n;
    }
    var nY = copyEnter(srcY, dstY, function (v) { return (sep ? v : v[1]) + dy; });
    var nO = copyEnter(srcO, dstO, function (v) { return v; });

    app.endUndoGroup();
    alert("Layout v2 applied.\n\nCard 665 tall, caption two lines, tag Chalk, status chip at " + CHIP.x + ", " + CHIP.y +
        " (" + nY + " position / " + nO + " opacity keys from the caption, " + STEP + " frames later)." +
        (win ? "" : "\n\nWindow matte \u00B7 Panel not found: the chip has no matte.") +
        "\n\nNow re-run add-exit-reverse.jsx so the chip exits with the rest, then save the project.");
})();

// Nscale lower thirds, final set. Builds four comps with the enter/exit animation baked in:
//   lower-third_1920        1920 x 1080, no background (the default)
//   lower-third_1920_box    1920 x 1080, faded dark box (midnight 8% over a blur) that wipes on and off
//   lower-third_1080        1080 x 1080, no background
//   lower-third_1080_box    1080 x 1080, faded dark box
//   lower-third_9x16        1080 x 1920, no background (Figma 9:16: 60 px from the left, 400 px up for platform UI)
//   lower-third_9x16_box    1080 x 1920, faded dark box
// Run from File > Scripts > Run Script File. Re-running replaces the four comps. Edit BUILD below to make fewer.
//
// Controls ("Theme \u00b7 controls", a null at the box's bottom-left):
// Text layers: Name, Role, Role 2. Role 2 is an optional second role line: when it is empty the box closes up to one line.
//   Position    1 default, 2 alternative, 3 flush  (box [left, bottom] per size, see SIZES.pos; the slide-in is relative)
//   Accent      1 chalk, 2 brand blue              (line and dot colour; text is always chalk)
//   Background  1 none, 2 faded dark               (fixed per comp, but you can flip it)
//   Blur        on: the faded dark box blurs what's behind it (Figma "blurred dark"); off: a plain midnight box
//   Box opacity midnight fill of the faded dark box, 8 as in Figma (relies on the blur; use ~40 where there is no blur, e.g. Premiere)
//   Dot size, Line width, Pad top/right/bottom/left, Gap, Box width % / Box height %, Grow from right / Grow from top
// Sizes: 1920 = DM Sans Black 72 / Regular 48, pads 24 (48 when boxed) / 120 / 48 / 48, gap 10. Positions: 1 = 48/40 (the text,
//          48 px further in, sits inside action safe: 96 from the sides, 54 up), 2 = 80/200 (Figma WIP), 3 = flush. 4K = x2.
//        1080 = 0.75x: 54 / 36, pads 18 (36 boxed) / 90 / 36 / 36, gap 8. Positions: 1 = 60/120 (Figma 1:1), 2 = 20/120, 3 = 0/120.
//        9x16 = as 1080, 1 = 60/400 (Figma 9:16, clears Shorts / Reels / LinkedIn UI), 2 = 20/400, 3 = 0/400.
//        4x5 = as 1080. All five formats build by default; trim BUILD to make fewer.
//
// Animation (Doug's layout, Dec 18; curves = the panel's Expressive enter/move/line/exit):
//   none:  line draws 0.25-1.17 (55f) > null slides 30 px right 0.62-1.70 while the name fades up (0.62-1.53, 55f)
//          and the role slides in 36 px and fades (0.67-1.58) > dot appears at 1.17 and rotates in from -57 (46f).
//          Out: name/role slide 40 px right and fade (6.2-6.55, 21f), line trims from the start (6.2-6.77, 34f),
//          dot rotates to 45 (6.52-6.87) and cuts at 6.9.
//   box:   box width wipes on from the left 0.25-0.6 (21f) with the line, null slides 0.25-0.82 (34f, move curve),
//          name rises 20 px and fades 0.5-1.07 (34f), role 0.65-1.22, dot rotates in 0.43-1.2.
//          Out: name/role 5.85-6.2 / 5.92-6.27, line trims 6.2-6.77, box wipes off to the right 6.03-6.63 (36f;
//          Grow from right switches on at 5.12), dot rotates 6.43-6.78 and cuts at 6.6 with the box.
// Keys carry the panel's labels (enter 9, exit 1, move 8, line 2), so Run latest / the step buttons re-time them.
// Position expressions add the layer's own keyframed value as an offset (layers sit at 0,0).

var BUILD = [
    { size: 1920, boxed: false },
    { size: 1920, boxed: true },
    { size: 1080, boxed: false },
    { size: 1080, boxed: true },
    { size: "9x16", boxed: false },
    { size: "9x16", boxed: true },
    { size: "4x5", boxed: false },
    { size: "4x5", boxed: true },
    { size: "4K", boxed: false },
    { size: "4K", boxed: true }
];
var SIZES = {
    // pos: the "Position" control's options as [left, bottom] of the box: 1 default, 2 alternative, 3 flush
    1920: { W: 1920, H: 1080, name: 72, role: 48, padTop: [24, 48], pad: [120, 48, 48], gap: 10, dot: 6, line: 0.5, pos: [[48, 40], [80, 200], [0, 0]], s: 1 },
    1080: { W: 1080, H: 1080, name: 54, role: 36, padTop: [18, 36], pad: [90, 36, 36], gap: 8, dot: 6, line: 0.5, pos: [[60, 120], [20, 120], [0, 120]], s: 0.75 },
    "9x16": { W: 1080, H: 1920, name: 54, role: 36, padTop: [18, 36], pad: [90, 36, 36], gap: 8, dot: 6, line: 0.5, pos: [[60, 400], [20, 400], [0, 400]], s: 0.75 },
    "4x5": { W: 1080, H: 1350, name: 54, role: 36, padTop: [18, 36], pad: [90, 36, 36], gap: 8, dot: 6, line: 0.5, pos: [[60, 120], [20, 120], [0, 120]], s: 0.75 },
    "4K": { W: 3840, H: 2160, name: 144, role: 96, padTop: [48, 96], pad: [240, 96, 96], gap: 20, dot: 12, line: 1, pos: [[96, 80], [160, 400], [0, 0]], s: 2 }
};
var SAMPLE_NAME = "Mike Czamara", SAMPLE_ROLE = "SVP, Global programs and Data center operations", SAMPLE_ROLE_2 = "";   // Role 2 blank by default

(function () {
    var FPS = 60, DUR = 8, WORK_END = 7.1;
    var CHALK = [253 / 255, 255 / 255, 248 / 255], MIDNIGHT = [4 / 255, 14 / 255, 39 / 255], BLUE = [15 / 255, 65 / 255, 243 / 255];
    var FONT_BLACK = "DMSans-Black", FONT_REG = "DMSans-Regular";
    var CTL = "Theme \u00b7 controls";
    var CURVE = {   // cubic beziers, as the panel applies them
        enter: [0.3, 0.3, 0.15, 1],      // Expressive enter
        move: [0.5, 0.13, 0.3, 1],       // Expressive move
        line: [0.6, 0, 0.8, 0.5],        // Expressive line
        exit: [0.85, 0, 0.7, 0.7]        // Expressive exit
    };
    var LABEL = { enter: 9, exit: 1, move: 8, line: 2 };

    app.beginUndoGroup("Build lower thirds");
    for (var b = 0; b < BUILD.length; b++) buildOne(BUILD[b]);
    app.endUndoGroup();

    function buildOne(spec) {
        var S = SIZES[spec.size], boxed = spec.boxed, s = S.s, W = S.W, H = S.H;
        var NAME = "lower-third_" + spec.size + (boxed ? "_box" : "");
        for (var i = app.project.numItems; i >= 1; i--) { var it = app.project.item(i); if (it instanceof CompItem && it.name === NAME) it.remove(); }
        var comp = app.project.items.addComp(NAME, W, H, 1, DUR, FPS);
        comp.bgColor = [0.5, 0.5, 0.5]; comp.workAreaStart = 0; comp.workAreaDuration = WORK_END;

        // ---- controls
        var ctl = comp.layers.addNull(); ctl.name = CTL; ctl.label = 11;
        var ctlPos = ctl.property("ADBE Transform Group").property("ADBE Position");
        ctlPos.setValue([0, 0]);
        var fx = ctl.property("ADBE Effect Parade");
        function slider(n, v) { fx.addProperty("ADBE Slider Control").name = n; fx.property(n).property(1).setValue(v); }
        function check(n, v) { fx.addProperty("ADBE Checkbox Control").name = n; fx.property(n).property(1).setValue(v ? 1 : 0); }
        slider("Accent", 1); slider("Background", boxed ? 2 : 1); check("Blur", true); slider("Box opacity", 8); slider("Position", 1);
        // the null sits at the chosen [left, bottom]; its own keyframes (the slide-in) are offsets from there
        var posList = "[" + [ "[" + S.pos[0].join(",") + "]", "[" + S.pos[1].join(",") + "]", "[" + S.pos[2].join(",") + "]" ].join(", ") + "]";
        ctlPos.expression = '// Position control: 1 default, 2 alternative, 3 flush (left, bottom in px); keyframes are offsets\n' +
            'var o = ' + posList + '[Math.max(0, Math.min(2, Math.round(effect("Position")("Slider")) - 1))];\n[o[0], thisComp.height - o[1]] + value';
        slider("Dot size", S.dot); slider("Line width", S.line);
        slider("Pad top", S.padTop[boxed ? 1 : 0]); slider("Pad right", S.pad[0]); slider("Pad bottom", S.pad[1]); slider("Pad left", S.pad[2]); slider("Gap", S.gap);
        slider("Box width %", 100); slider("Box height %", 100); check("Grow from right", false); check("Grow from top", false);
        try { fx.property("Accent").comment = "1 chalk, 2 brand blue"; fx.property("Background").comment = "1 none, 2 faded dark"; fx.property("Position").comment = "1 default, 2 alternative, 3 flush"; } catch (eC) {}

        // shared expression prefix: controls, both text rectangles, the box geometry, the palette
        var PRE =
            'var C = thisComp.layer(' + q(CTL) + '); var P = C.transform.position;\n' +
            'var bg = Math.round(C.effect("Background")("Slider")), acc = Math.round(C.effect("Accent")("Slider"));\n' +
            'var accent = acc == 2 ? [' + BLUE.join(',') + ', 1] : [' + CHALK.join(',') + ', 1];\n' +
            'var pt = C.effect("Pad top")("Slider"), pr = C.effect("Pad right")("Slider"), pb = C.effect("Pad bottom")("Slider"), pl = C.effect("Pad left")("Slider"), gap = C.effect("Gap")("Slider");\n' +
            'var N = thisComp.layer("Name"), R = thisComp.layer("Role"), R2 = thisComp.layer("Role 2");\n' +
            'var nr = N.sourceRectAtTime(N.sourceTime(time), false), rr = R.sourceRectAtTime(R.sourceTime(time), false), r2r = R2.sourceRectAtTime(R2.sourceTime(time), false);\n' +
            'var nfs = N.text.sourceText.style.fontSize, rfs = R.text.sourceText.style.fontSize, BL = (1 - 1.302) / 2 + 0.992;\n' +
            '// lines: from the measured height (works for returns; assumes leading = font size). Role 2 is optional: empty = no line.\n' +
            'var has2 = String(R2.text.sourceText).replace(/\\s/g, "").length > 0;\n' +
            'var nl = Math.max(1, Math.round(nr.height / nfs)), rl = Math.max(1, Math.round(rr.height / rfs)), r2l = has2 ? Math.max(1, Math.round(r2r.height / rfs)) : 0;\n' +
            'var w = Math.max(nr.width, rr.width, has2 ? r2r.width : 0) + pl + pr, h = pt + nfs * nl + gap + rfs * (rl + r2l) + pb;\n' +
            'var r2Top = -pb - rfs * r2l, rTop = r2Top - rfs * rl, nTop = rTop - gap - nfs * nl;\n' +
            'var bw = w * C.effect("Box width %")("Slider") / 100, bh = h * C.effect("Box height %")("Slider") / 100;\n' +
            'var x0 = C.effect("Grow from right")("Checkbox") == 1 ? w - bw : 0, top = C.effect("Grow from top")("Checkbox") == 1 ? -h : -bh, bot = top + bh;\n';
        var CTLPOS = 'thisComp.layer(' + q(CTL) + ').transform.position + value';

        // ---- text
        function text(name, str, font, size) {
            var L = comp.layers.addText(str); L.name = name;
            var tp = L.property("ADBE Text Properties").property("ADBE Text Document"), d = tp.value;
            try { d.font = font; } catch (e) {}
            if (d.font !== font) alert("Font not installed: " + font + ". Activate DM Sans (Adobe Fonts) and re-run.");
            d.fontSize = size; d.fillColor = CHALK; d.applyFill = true; d.applyStroke = false; d.tracking = 0;
            try { d.leading = size; } catch (e2) {}
            d.justification = ParagraphJustification.LEFT_JUSTIFY;
            tp.setValue(d);
            L.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0]);
            L.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
            return L;
        }
        var role2 = text("Role 2", SAMPLE_ROLE_2, FONT_REG, S.role); role2.comment = "optional second role line; leave empty for one line";
        var role = text("Role", SAMPLE_ROLE, FONT_REG, S.role);
        var name = text("Name", SAMPLE_NAME, FONT_BLACK, S.name);
        name.property("ADBE Transform Group").property("ADBE Position").expression = '// Nscale lower third: name, pad-left in, above the role; keyframes are offsets\n' + PRE + '[P[0] + pl - nr.left, P[1] + nTop + BL * nfs] + value';
        role.property("ADBE Transform Group").property("ADBE Position").expression = '// Nscale lower third: role, pad-left in, above role 2 (or pad-bottom up); keyframes are offsets\n' + PRE + '[P[0] + pl - rr.left, P[1] + rTop + BL * rfs] + value';
        role2.property("ADBE Transform Group").property("ADBE Position").expression = '// Nscale lower third: optional second role line, pad-bottom up; keyframes are offsets\n' + PRE + '[P[0] + pl - r2r.left, P[1] + r2Top + BL * rfs] + value';

        // ---- shape helpers
        function shapeLayer(nm) {
            var L = comp.layers.addShape(); L.name = nm; L.label = 9;
            L.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0]);
            L.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
            L.property("ADBE Transform Group").property("ADBE Position").expression = CTLPOS;
            return L;
        }
        function rectGroup(L, gname, sizeExpr, posExpr) {
            var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = gname;
            var v = function () { return L.property("ADBE Root Vectors Group").property(gname).property("ADBE Vectors Group"); };
            v().addProperty("ADBE Vector Shape - Rect"); v().addProperty("ADBE Vector Graphic - Fill");
            v().property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Size").expression = PRE + sizeExpr;
            v().property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Position").expression = PRE + posExpr;
            return v;
        }

        // ---- box: midnight at 8% when Background = 2, invisible otherwise; a matted blur underneath when Blur is on
        var box = shapeLayer("Box");
        var bv = rectGroup(box, "Rect", '[bw, bh]', '[x0 + bw / 2, (top + bot) / 2]');
        bv().property("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue([MIDNIGHT[0], MIDNIGHT[1], MIDNIGHT[2], 1]);
        bv().property("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Opacity").expression = '// none 0 \u00b7 faded dark = Box opacity (Figma: 8 over a blur)\n' + PRE + 'bg == 2 ? C.effect("Box opacity")("Slider") : 0';

        var matte = shapeLayer("Box matte"); matte.comment = "alpha matte for the blur; always solid";
        rectGroup(matte, "Rect", '[bw, bh]', '[x0 + bw / 2, (top + bot) / 2]');
        var blur = comp.layers.addSolid([1, 1, 1], "Blur", W, H, 1); blur.adjustmentLayer = true; blur.label = 9;
        blur.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2").name = "Blur";
        blur.property("ADBE Effect Parade").property("Blur").property("ADBE Gaussian Blur 2-0001").setValue(40 * s);   // ~ Figma background blur 20
        try { blur.property("ADBE Effect Parade").property("Blur").property("ADBE Gaussian Blur 2-0002").setValue(1); } catch (eR) {}   // repeat edge pixels
        blur.property("ADBE Transform Group").property("ADBE Opacity").expression = PRE + '(bg == 2 && C.effect("Blur")("Checkbox") == 1) ? 100 : 0';
        matte.moveBefore(blur);
        if (typeof blur.setTrackMatte === "function") blur.setTrackMatte(matte, TrackMatteType.ALPHA); else blur.trackMatteType = TrackMatteType.ALPHA;

        // ---- top line: a stroked path along the box's top edge (trim paths animates it), Line width px, accent colour
        var line = shapeLayer("Line");
        var lg = line.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); lg.name = "Top";
        var lv = function () { return line.property("ADBE Root Vectors Group").property("Top").property("ADBE Vectors Group"); };
        lv().addProperty("ADBE Vector Shape - Group"); lv().addProperty("ADBE Vector Filter - Trim"); lv().addProperty("ADBE Vector Graphic - Stroke");
        lv().property("ADBE Vector Shape - Group").property("ADBE Vector Shape").expression =
            '// two-point path along the top edge of the box\n' + PRE + 'createPath([[x0, top], [x0 + bw, top]], [], [], false)';
        lv().property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Color").expression = PRE + 'accent';
        lv().property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Width").expression = 'thisComp.layer(' + q(CTL) + ').effect("Line width")("Slider")';
        lv().property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Line Cap").setValue(1);   // butt
        var trimStart = lv().property("ADBE Vector Filter - Trim").property("ADBE Vector Trim Start");
        var trimEnd = lv().property("ADBE Vector Filter - Trim").property("ADBE Vector Trim End");

        // ---- the dot: its own layer, anchored at its centre on the box's top-right corner, so Rotation spins it in place
        var dot = comp.layers.addShape(); dot.name = "Dot"; dot.label = 9;
        dot.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0]);
        dot.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
        dot.property("ADBE Transform Group").property("ADBE Position").expression = '// centre of the dot = the box\'s top-right corner; keyframes offset from there\n' + PRE + 'P + [x0 + bw, top] + value';
        var dg = dot.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); dg.name = "Square";
        var dv = function () { return dot.property("ADBE Root Vectors Group").property("Square").property("ADBE Vectors Group"); };
        dv().addProperty("ADBE Vector Shape - Rect"); dv().addProperty("ADBE Vector Graphic - Fill");
        dv().property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Size").expression = 'var s = thisComp.layer(' + q(CTL) + ').effect("Dot size")("Slider"); [s, s]';
        dv().property("ADBE Vector Shape - Rect").property("ADBE Vector Rect Position").setValue([0, 0]);
        dv().property("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").expression = PRE + 'accent';

        // ---- order: controls, Name, Role, Dot, Line, Box, Box matte, Blur
        ctl.moveToBeginning(); name.moveAfter(ctl); role.moveAfter(name); role2.moveAfter(role); dot.moveAfter(role2); line.moveAfter(dot); box.moveAfter(line); matte.moveAfter(box); blur.moveAfter(matte);

        // ---- animation
        var T = function (p) { return p.property("ADBE Transform Group"); };
        var nPos = T(name).property("ADBE Position"), nOp = T(name).property("ADBE Opacity");
        var rPos = T(role).property("ADBE Position"), rOp = T(role).property("ADBE Opacity");
        var r2Pos = T(role2).property("ADBE Position"), r2Op = T(role2).property("ADBE Opacity");
        var dRot = T(dot).property("ADBE Rotate Z");
        var slide = 30 * s, rise = 20 * s, roleIn = 36 * s, outX = 40 * s;

        if (!boxed) {
            seg(ctlPos, 0.6167, [-slide, 0], 1.7, [0, 0], "enter", LABEL.enter);
            seg(trimEnd, 0.25, 0, 1.1667, 100, "line", LABEL.line);
            seg(nOp, 0.6167, 0, 1.5333, 100, "enter", LABEL.enter);
            seg(rPos, 0.6667, [-roleIn, 0], 1.5833, [0, 0], "enter", LABEL.enter);
            seg(rOp, 0.6667, 0, 1.5833, 100, "enter", LABEL.enter);
            seg(r2Pos, 0.6667, [-roleIn, 0], 1.5833, [0, 0], "enter", LABEL.enter);
            seg(r2Op, 0.6667, 0, 1.5833, 100, "enter", LABEL.enter);
            seg(dRot, 1.15, -57, 1.9167, 0, "enter", LABEL.enter);
            seg(nPos, 6.2, [0, 0], 6.55, [outX, 0], "exit", LABEL.exit);
            seg(nOp, 6.2, 100, 6.55, 0, "exit", LABEL.exit);
            seg(rPos, 6.2, [0, 0], 6.55, [outX, 0], "exit", LABEL.exit);
            seg(rOp, 6.2, 100, 6.55, 0, "exit", LABEL.exit);
            seg(r2Pos, 6.2, [0, 0], 6.55, [outX, 0], "exit", LABEL.exit);
            seg(r2Op, 6.2, 100, 6.55, 0, "exit", LABEL.exit);
            seg(trimStart, 6.2, 0, 6.7667, 100, "exit", LABEL.exit);
            seg(dRot, 6.5167, 0, 6.8667, 45, "exit", LABEL.exit);
            dot.inPoint = 1.1667; dot.outPoint = 6.9;
        } else {
            var bwP = fx.property("Box width %").property(1), gr = fx.property("Grow from right").property(1);
            seg(ctlPos, 0.25, [-slide, 0], 0.8167, [0, 0], "move", LABEL.move);
            seg(bwP, 0.25, 0, 0.6, 100, "line", LABEL.line);
            seg(trimEnd, 0.25, 0, 0.6, 100, "line", LABEL.line);
            seg(nPos, 0.5, [0, rise], 1.0667, [0, 0], "enter", LABEL.enter);
            seg(nOp, 0.5, 0, 1.0667, 100, "enter", LABEL.enter);
            seg(rPos, 0.65, [0, rise], 1.2167, [0, 0], "enter", LABEL.enter);
            seg(rOp, 0.65, 0, 1.2167, 100, "enter", LABEL.enter);
            seg(r2Pos, 0.65, [0, rise], 1.2167, [0, 0], "enter", LABEL.enter);
            seg(r2Op, 0.65, 0, 1.2167, 100, "enter", LABEL.enter);
            seg(dRot, 0.4333, -57, 1.2, 0, "enter", LABEL.enter);
            gr.setValueAtTime(0, 0); gr.setValueAtTime(5.1167, 1);
            for (var gk = 1; gk <= gr.numKeys; gk++) gr.setInterpolationTypeAtKey(gk, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
            seg(nPos, 5.85, [0, 0], 6.2, [outX, 0], "exit", LABEL.exit);
            seg(nOp, 5.85, 100, 6.2, 0, "exit", LABEL.exit);
            seg(rPos, 5.9167, [0, 0], 6.2667, [outX, 0], "exit", LABEL.exit);
            seg(rOp, 5.8667, 100, 6.2167, 0, "exit", LABEL.exit);
            seg(r2Pos, 5.9167, [0, 0], 6.2667, [outX, 0], "exit", LABEL.exit);
            seg(r2Op, 5.8667, 100, 6.2167, 0, "exit", LABEL.exit);
            seg(bwP, 6.0333, 100, 6.6333, 0, "exit", LABEL.exit);
            seg(trimStart, 6.2, 0, 6.7667, 100, "exit", LABEL.exit);
            seg(dRot, 6.4333, 0, 6.7833, 45, "exit", LABEL.exit);
            dot.inPoint = 0.45; dot.outPoint = 6.6;
        }
        comp.openInViewer();
    }

    // one keyframed segment t1 -> t2 with a cubic bezier, plus the panel's label on the first key
    function seg(prop, t1, v1, t2, v2, curveName, label) {
        var c = CURVE[curveName];
        prop.setValueAtTime(t1, v1); prop.setValueAtTime(t2, v2);
        var k1 = prop.nearestKeyIndex(t1), k2 = prop.nearestKeyIndex(t2);
        var spatial = (prop.propertyValueType === PropertyValueType.TwoD_SPATIAL || prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL);
        var d, dims;
        if (v1 instanceof Array) { var dx = v2[0] - v1[0], dy = v2[1] - v1[1]; d = Math.sqrt(dx * dx + dy * dy); dims = spatial ? 1 : v1.length; }
        else { d = Math.abs(v2 - v1); dims = 1; }
        var T = t2 - t1;
        var outInf = clamp(c[0] * 100), outSpd = (c[1] / c[0]) * d / T;
        var inInf = clamp((1 - c[2]) * 100), inSpd = ((1 - c[3]) / (1 - c[2])) * d / T;
        if (v1 instanceof Array ? false : v2 < v1) { outSpd = -outSpd; inSpd = -inSpd; }
        var B = KeyframeInterpolationType.BEZIER;
        prop.setInterpolationTypeAtKey(k1, B, B); prop.setInterpolationTypeAtKey(k2, B, B);
        try { prop.setTemporalAutoBezierAtKey(k1, false); prop.setTemporalContinuousAtKey(k1, false); prop.setTemporalAutoBezierAtKey(k2, false); prop.setTemporalContinuousAtKey(k2, false); } catch (e0) {}
        // keep the incoming side of k1 and the outgoing side of k2 flat (they sit next to holds)
        var k1In = prop.keyInTemporalEase(k1), k2Out = prop.keyOutTemporalEase(k2);
        prop.setTemporalEaseAtKey(k1, k1In, eases(outSpd, outInf, dims));
        prop.setTemporalEaseAtKey(k2, eases(inSpd, inInf, dims), k2Out);
        if (spatial) { try { prop.setSpatialTangentsAtKey(k1, [0, 0], [0, 0]); prop.setSpatialTangentsAtKey(k2, [0, 0], [0, 0]); } catch (e1) {} }
        try { prop.setLabelAtKey(k1, label); } catch (e2) {}
    }
    function eases(spd, inf, dims) { var a = []; for (var i = 0; i < dims; i++) a.push(new KeyframeEase(spd, inf)); return a; }
    function clamp(x) { return Math.max(0.1, Math.min(100, x)); }
    function q(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'; }
})();

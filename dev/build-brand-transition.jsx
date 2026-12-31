// Nscale: builds the brand transition templates, long and short, one comp per size, from Ilkay's two v2 wipe comps.
// Run on the brand transition working copy. The source comps are not touched; run again any time to rebuild.
//
// The rig has no keyframes: every move is worked out from the token steps chosen on "Theme - controls".
// What it changes from v2:
//   - the two placeholder shots are gone, so it is transparent before and after and sits over a cut
//   - the cut is always the exact middle of the comp ("Cut (s)"), whatever the switches say, with a marker on it
//   - "Show logo": off = plain blue, held for step s instead of the logo hold
//   - "Show lines": off = no border, corners or edge line, only the blue wipe
//   - "Pull lines back": off = the lines leave the way they were going, on = they go back the way they came, last one first
//   - the logo sits in the centre of every size
(function () {
    var CTL = "Theme \u00b7 controls", OLD = "WIPE_CONTROLS", FOLDER = "Brand transition", FPS = 60;
    // name, source comp, frame the cut is on (the comp is twice that long)
    var KINDS = [["long", "NSC_Wipe_Branded_1920x1080px_v2", 140], ["short", "NSC_Wipe_ShortEdits_1920x1080px_v2", 54]];
    // name, width, height, logo scale (1 = as designed at 1920; 0.707 = 60% of a 1080 width), scale of lines, corners and margin
    var SIZES = [["16x9", 1920, 1080, 1, 1], ["16x9 4K", 3840, 2160, 2, 2], ["1x1", 1080, 1080, 0.707, 1], ["4x5", 1080, 1350, 0.707, 1], ["9x16", 1080, 1920, 0.707, 1]];
    var PX = ["Margin", "Line Thickness", "Corner Size", "Edge Line Thickness", "Edge Corner Size"];
    var i, j, folder = null, made = [], srcs = [];

    function find(n, type) { for (var a = 1; a <= app.project.numItems; a++) { var x = app.project.item(a); if (x instanceof type && x.name === n) return x; } return null; }
    function swap(s, a, b, must) { if (s.indexOf(a) < 0) { if (must) throw new Error("the rig has changed, can't find: " + a); return s; } return s.split(a).join(b); }
    function each(g, fn) { for (var a = 1; a <= g.numProperties; a++) { var p = g.property(a); if (p.propertyType === PropertyType.PROPERTY) fn(p); else each(p, fn); } }
    function add(L, match, name, v) { var e = L.property("ADBE Effect Parade").addProperty(match); e.name = name; e.property(1).setValue(v); }
    function ctl(L, name) { return L.property("ADBE Effect Parade").property(name).property(1); }

    for (i = 0; i < KINDS.length; i++) { srcs[i] = find(KINDS[i][1], CompItem); if (!srcs[i]) { alert("No comp called " + KINDS[i][1] + " in this project."); return; } }
    folder = find(FOLDER, FolderItem);
    if (folder) for (i = folder.numItems; i >= 1; i--) folder.item(i).remove(); else folder = app.project.items.addFolder(FOLDER);

    var STEPS = 'var MD=Math.round(effect("Mode")(1))==2?1:0,ST=[[50,217],[133,350],[217,567],[350,917],[567,1483],[917,2400]];function sp(n){return ST[clamp(Math.round(effect(n)(1)),1,6)-1][MD]/1000;}';

    for (var k = 0; k < KINDS.length; k++) for (var s = 0; s < SIZES.length; s++) {
        var K = KINDS[k], S = SIZES[s], c = srcs[k].duplicate(), n, L;
        c.name = "brand transition \u00b7 " + K[0] + " \u00b7 " + S[0]; c.parentFolder = folder; c.comment = "";
        for (i = c.numLayers; i >= 1; i--) { L = c.layer(i); L.locked = false; if (L.name.indexOf("SHOT_") === 0) L.remove(); }
        c.width = S[1]; c.height = S[2];

        n = c.layer(OLD); n.name = CTL;
        add(n, "ADBE Checkbox Control", "Show logo", 1);
        add(n, "ADBE Checkbox Control", "Show lines", 1);
        add(n, "ADBE Checkbox Control", "Pull lines back", 0);
        add(n, "ADBE Slider Control", "Cut (s)", K[2] / FPS);
        add(n, "ADBE Slider Control", "_Hold (internal)", 0);
        for (i = 0; i < PX.length; i++) ctl(n, PX[i]).setValue(ctl(n, PX[i]).value * S[4]);
        ctl(n, "_Hold (internal)").expression = STEPS + 'effect("Show logo")(1)==1?sp("Logo Hold (step)"):ST[1][MD]/1000;';
        ctl(n, "Wipe Start (s)").expression = STEPS + 'effect("Cut (s)")(1)-effect("_Hold (internal)")(1)/2-sp("Wipe In (step)");';

        // every layer reads the renamed controls layer, and the hold that follows the logo switch
        for (i = 1; i <= c.numLayers; i++) each(c.layer(i), function (p) {
            if (!p.canSetExpression || !p.expression) return;
            var x = p.expression, y = swap(x, OLD, CTL);
            if (p.propertyGroup(1).name !== "_Hold (internal)") y = swap(y, 'wh=sp("Logo Hold (step)")', 'wh=c("_Hold (internal)")');
            if (y !== x) p.expression = y;
        });

        // the four border lines: how they leave
        var SIDES = ["_Top (internal)", "_Right (internal)", "_Bottom (internal)", "_Left (internal)"];
        for (i = 0; i < 4; i++) {
            var q = ctl(n, SIDES[i]), e = q.expression;
            e = swap(e, "(time-os-I*lg)/lo", "(time-os-(PB?3-I:I)*lg)/lo", true);
            e = swap(e, "var I=" + i + ";", 'var I=' + i + ',PB=c("Pull lines back")==1;', true);
            e = swap(e, "(I==0||I==1)?[r,g]:[L-g,L-r];", "if(PB){g=Math.min(g,L-r);r=0;}(I==0||I==1)?[r,g]:[L-g,L-r];", true);
            q.expression = e;
        }

        var LINES = ["WIPE_EDGE", "BORDER_CORNERS", "BORDER_LINES"];
        for (i = 0; i < LINES.length; i++) c.layer(LINES[i]).property("ADBE Transform Group").property("ADBE Opacity").expression =
            'var C=thisComp.layer("' + CTL + '");C.effect("Show lines")(1)==1?C.effect("Lines Opacity")(1):0;';

        // the logo: centred and scaled; its mask is worked out in the logo's own pixels
        L = c.layer("LOGO"); var t = L.property("ADBE Transform Group");
        t.property("ADBE Anchor Point").setValue([960, 540]);
        if (t.property("ADBE Position").dimensionsSeparated) { t.property("ADBE Position_0").setValue(S[1] / 2); t.property("ADBE Position_1").setValue(S[2] / 2); }
        else t.property("ADBE Position").setValue([S[1] / 2, S[2] / 2]);
        t.property("ADBE Scale").setValue([S[3] * 100, S[3] * 100]);
        t.property("ADBE Opacity").expression = 'thisComp.layer("' + CTL + '").effect("Show logo")(1) * 100';
        L.property("ADBE Mask Parade").property("Blue reveal").property("ADBE Mask Shape").expression =
            '// the logo shows only inside the blue, and above its own baseline\r' +
            'var B=thisComp.layer("' + CTL + '").effect("_Blue (internal)")(1),K=transform.scale[0]/100,BASE=591;function lx(x){return (x-thisComp.width/2)/K+960;}\r' +
            'B[1]>B[0]?createPath([[lx(B[0]),-4],[lx(B[1]),-4],[lx(B[1]),BASE],[lx(B[0]),BASE]],[],[],true):createPath([[0,-10],[1,-10],[1,-9],[0,-9]],[],[],true);';

        c.duration = 2 * K[2] / FPS; c.workAreaStart = 0; c.workAreaDuration = c.duration;
        for (i = 1; i <= c.numLayers; i++) { c.layer(i).startTime = 0; c.layer(i).inPoint = 0; c.layer(i).outPoint = c.duration; }
        while (c.markerProperty.numKeys) c.markerProperty.removeKey(1);
        c.markerProperty.setValueAtTime(K[2] / FPS, new MarkerValue("Cut here"));
        c.time = K[2] / FPS;

        var bad = [];
        for (i = 1; i <= c.numLayers; i++) each(c.layer(i), function (p) { if (p.canSetExpression && p.expression) { p.valueAtTime(c.time, false); if (p.expressionError) bad.push(p.name + ": " + p.expressionError); } });
        made.push(c.name + ", " + c.width + "x" + c.height + ", " + 2 * K[2] + " frames" + (bad.length ? ", ERRORS " + bad.length + ": " + bad[0] : ""));
    }
    alert("Built:\n" + made.join("\n"));
})();

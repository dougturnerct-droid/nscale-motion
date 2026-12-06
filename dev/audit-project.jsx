// Project audit: writes <project name>_audit.json next to the open project (or to the Desktop if unsaved).
// For every comp: size, fps, duration, layer counts (enabled / disabled / guide), per-layer type, keyframe and
// expression counts, and Lottie (Bodymovin) blockers: 3D layers, layer styles, unsupported effects, sourceText
// expressions, time remap, blending modes, motion blur, merge paths, raster footage, text layers. Totals at the end.
// Run from File > Scripts > Run Script File with the project open.
(function () {
    var proj = app.project; if (!proj) { alert("Open a project first."); return; }
    var out = { project: proj.file ? proj.file.name : "(unsaved)", comps: [], totals: { comps: 0, layers: 0, enabledLayers: 0, keyframes: 0, expressions: 0, footage: 0, precomps: 0 } };
    var OK_EFFECTS = { "ADBE Slider Control": 1, "ADBE Checkbox Control": 1, "ADBE Point Control": 1, "ADBE Color Control": 1, "ADBE Angle Control": 1, "ADBE Layer Control": 1, "ADBE Fill": 1, "ADBE Tint": 1, "ADBE Tritone": 1, "ADBE Stroke": 1, "ADBE Drop Shadow": 1, "ADBE Gaussian Blur 2": 1, "ADBE Pro Levels2": 1 };
    function walk(g, acc, layerName) {
        for (var i = 1; i <= g.numProperties; i++) {
            var p = g.property(i);
            if (p.propertyType === PropertyType.PROPERTY) {
                if (p.numKeys) acc.keys += p.numKeys;
                if (p.expressionEnabled && p.expression) { acc.expr++; if (p.matchName === "ADBE Text Document") acc.flags.push("sourceText expression on " + layerName); }
            } else {
                if (p.matchName === "ADBE Vector Filter - Merge") acc.flags.push("merge paths on " + layerName);
                if (p.matchName === "ADBE Vector Graphic - G-Fill" || p.matchName === "ADBE Vector Graphic - G-Stroke") acc.gradients++;
                if (p.matchName === "ADBE Vector Filter - Repeater") acc.repeaters++;
                walk(p, acc, layerName);
            }
        }
    }
    for (var i = 1; i <= proj.numItems; i++) {
        var it = proj.item(i);
        if (it instanceof FootageItem) { out.totals.footage++; continue; }
        if (!(it instanceof CompItem)) continue;
        var c = { name: it.name, w: it.width, h: it.height, fps: it.frameRate, duration: Math.round(it.duration * 100) / 100, workArea: [Math.round(it.workAreaStart * 100) / 100, Math.round((it.workAreaStart + it.workAreaDuration) * 100) / 100], layers: 0, enabled: 0, disabled: 0, guides: 0, text: 0, shapes: 0, precomps: 0, solids: 0, nulls: 0, footage: 0, keyframes: 0, expressions: 0, gradients: 0, repeaters: 0, lottieFlags: [], layerList: [] };
        var isPrecomp = false; for (var u = 0; u < it.usedIn.length; u++) if (it.usedIn[u] instanceof CompItem) { isPrecomp = true; break; }
        c.usedAsPrecomp = isPrecomp;
        for (var L = 1; L <= it.numLayers; L++) {
            var ly = it.layer(L); c.layers++;
            if (ly.enabled) c.enabled++; else c.disabled++;
            if (ly.guideLayer) c.guides++;
            var type = "other";
            if (ly instanceof TextLayer) { type = "text"; c.text++; }
            else if (ly instanceof ShapeLayer) { type = "shape"; c.shapes++; }
            else if (ly.nullLayer) { type = "null"; c.nulls++; }
            else if (ly instanceof AVLayer && ly.source instanceof CompItem) { type = "precomp"; c.precomps++; }
            else if (ly instanceof AVLayer && ly.source && ly.source.mainSource instanceof SolidSource) { type = "solid"; c.solids++; }
            else if (ly instanceof AVLayer && ly.source) { type = "footage"; c.footage++; }
            var acc = { keys: 0, expr: 0, flags: [], gradients: 0, repeaters: 0 };
            try { walk(ly, acc, ly.name); } catch (e) {}
            c.keyframes += acc.keys; c.expressions += acc.expr; c.gradients += acc.gradients; c.repeaters += acc.repeaters;
            if (ly.enabled) {
                if (ly.threeDLayer) acc.flags.push("3D layer: " + ly.name);
                try { if (ly.motionBlur) acc.flags.push("motion blur: " + ly.name); } catch (e1) {}
                try { if (ly.blendingMode !== BlendingMode.NORMAL) acc.flags.push("blend mode on " + ly.name); } catch (e2) {}
                try { if (ly.timeRemapEnabled) acc.flags.push("time remap on " + ly.name); } catch (e3) {}
                try { var ls = ly.property("ADBE Layer Styles"); if (ls && ls.canSetEnabled && ls.enabled) acc.flags.push("layer styles on " + ly.name); } catch (e4) {}
                try { var fx = ly.property("ADBE Effect Parade"); if (fx) for (var f = 1; f <= fx.numProperties; f++) if (!OK_EFFECTS[fx.property(f).matchName]) acc.flags.push("effect " + fx.property(f).name + " on " + ly.name); } catch (e5) {}
                if (type === "footage") acc.flags.push("raster/video footage: " + ly.name);
                if (type === "text") acc.flags.push("text layer (export with glyphs): " + ly.name);
            }
            for (var fl = 0; fl < acc.flags.length; fl++) c.lottieFlags.push(acc.flags[fl]);
            c.layerList.push({ name: ly.name, type: type, enabled: ly.enabled, keys: acc.keys, expr: acc.expr, parent: ly.parent ? ly.parent.name : null, inOut: [Math.round(ly.inPoint * 100) / 100, Math.round(ly.outPoint * 100) / 100] });
        }
        out.comps.push(c);
        out.totals.comps++; out.totals.layers += c.layers; out.totals.enabledLayers += c.enabled; out.totals.keyframes += c.keyframes; out.totals.expressions += c.expressions; if (isPrecomp) out.totals.precomps++;
    }
    function js(v) {   // tiny JSON writer (ES3 has no JSON)
        if (v === null || v === undefined) return "null";
        if (typeof v === "number" || typeof v === "boolean") return String(v);
        if (typeof v === "string") return '"' + v.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n") + '"';
        if (v instanceof Array) { var a = []; for (var i = 0; i < v.length; i++) a.push(js(v[i])); return "[" + a.join(",") + "]"; }
        var o = []; for (var k in v) if (v.hasOwnProperty(k)) o.push(js(k) + ":" + js(v[k])); return "{" + o.join(",") + "}";
    }
    var base = proj.file ? proj.file.parent.fsName + "/" + proj.file.name.replace(/\.aep$/i, "") : Folder.desktop.fsName + "/project";
    var f = new File(base + "_audit.json"); f.encoding = "UTF-8"; f.open("w"); f.write(js(out)); f.close();
    alert("Audit written:\n" + f.fsName + "\n\n" + out.totals.comps + " comps, " + out.totals.layers + " layers (" + out.totals.enabledLayers + " enabled), " + out.totals.keyframes + " keyframes, " + out.totals.expressions + " expressions.", "Project audit");
})();

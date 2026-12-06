// Reframe for Lottie: for each comp selected in the Project panel (or the active comp), makes "<name> 640x720":
// a 640x720 comp with the original nested, scaled to FIT its width (1920 -> 640 = 33.3%) and centred, same fps,
// duration and work area. Change MODE to "fill" to fill the height instead (crops the sides).
// Then export each new comp with Bodymovin (Window > Extensions > Bodymovin), with Glyphs on for text layers.
(function () {
    var MODE = "fit", W = 640, H = 720;
    var sel = [], items = app.project.selection;
    for (var i = 0; i < items.length; i++) if (items[i] instanceof CompItem) sel.push(items[i]);
    if (!sel.length && app.project.activeItem instanceof CompItem) sel.push(app.project.activeItem);
    if (!sel.length) { alert("Select the comps to reframe in the Project panel, then run again."); return; }
    app.beginUndoGroup("Reframe 640x720");
    var made = [];
    for (var s = 0; s < sel.length; s++) {
        var src = sel[s], name = src.name.replace(/ 640x720$/, "") + " 640x720";
        for (var p = app.project.numItems; p >= 1; p--) { var it = app.project.item(p); if (it instanceof CompItem && it.name === name) it.remove(); }
        var c = app.project.items.addComp(name, W, H, 1, src.duration, src.frameRate);
        c.parentFolder = src.parentFolder; c.bgColor = src.bgColor;
        var L = c.layers.add(src); L.name = src.name;
        var sc = MODE === "fill" ? Math.max(W / src.width, H / src.height) : Math.min(W / src.width, H / src.height);
        L.property("ADBE Transform Group").property("ADBE Scale").setValue([sc * 100, sc * 100]);
        L.property("ADBE Transform Group").property("ADBE Position").setValue([W / 2, H / 2]);
        L.collapseTransformation = true;   // vectors stay crisp; Bodymovin exports the nested shapes as shapes
        c.workAreaStart = src.workAreaStart; c.workAreaDuration = src.workAreaDuration;
        made.push(name + " at " + Math.round(sc * 1000) / 10 + "%");
    }
    app.endUndoGroup();
    alert("Made:\n" + made.join("\n") + "\n\nNow export each with Bodymovin, Glyphs on.", "Reframe 640x720");
})();

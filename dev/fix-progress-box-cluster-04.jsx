// cluster-04, on the open comp: tidies the progress view without touching any timing. Re-run safe.
//  - Removes "Progress big value" (dropped in 2.8.1).
//  - Progress box: the height you set with Scale (161.3% of 278 = 448) becomes the box's real size, and Scale goes
//    back to 100%, so the hatch stays at 45deg and the outline stays 0.5 px all round.
//    The hatch lines and the fill matte are re-fitted to 915 x 448. Position, keys and expressions are left alone.
(function () {
    var comp = app.project.activeItem;
    if (!(comp instanceof CompItem)) { alert("Open the cluster-04 comp first."); return; }
    var W = 915, H = 448, PITCH = 8;
    var CTRL = "Theme \u00B7 controls";
    function layer(n) { try { return comp.layer(n); } catch (e) { return null; } }
    function tr(L) { return L.property("ADBE Transform Group"); }
    function grp(L, name) { return L.property("ADBE Root Vectors Group").property(name); }

    var box = layer("Progress box"), hatch = layer("Progress box \u00B7 hatch"), matte = layer("Progress box \u00B7 matte");
    if (!box || !hatch || !matte) { alert("Progress box layers not found. Run progress-view-cluster-04.jsx first."); return; }

    app.beginUndoGroup("Cluster-04 progress box tidy");

    var big = layer("Progress big value"); if (big) big.remove();

    // box: real size, no scale
    tr(box).property("ADBE Scale").setValue([100, 100]);
    var out = grp(box, "Outline").property("ADBE Vectors Group").property(1);
    out.property("ADBE Vector Rect Size").setValue([W, H]);
    out.property("ADBE Vector Rect Position").setValue([W / 2, H / 2]);

    // hatch: lines long enough to cover the new diagonal, rotated about the box centre
    var hc = grp(hatch, "Lines").property("ADBE Vectors Group");
    var diag = Math.ceil(Math.sqrt(W * W + H * H)), copies = Math.ceil(diag / PITCH) + 2;
    hc.property(1).property("ADBE Vector Rect Size").setValue([1, diag * 1.5]);
    hc.property(1).property("ADBE Vector Rect Position").setValue([-diag / 2 + W / 2, H / 2]);
    hc.property(3).property("ADBE Vector Repeater Copies").setValue(copies);
    var ht = grp(hatch, "Lines").property("ADBE Vector Transform Group");
    ht.property("ADBE Vector Anchor").setValue([W / 2, H / 2]);
    ht.property("ADBE Vector Position").setValue([W / 2, H / 2]);

    // matte: grows with Progress across the full 915 x 448
    var mr = grp(matte, "Fill").property("ADBE Vectors Group").property(1);
    mr.property("ADBE Vector Rect Size").expression =
        'var p = Math.max(0, Math.min(100, thisComp.layer("' + CTRL + '").effect("Progress")("Slider"))) / 100; [' + W + ' * p, ' + H + ']';

    app.endUndoGroup();
    alert("Progress box is now " + W + " x " + H + " at 100% scale" + (big ? ", and the big value is removed." : ".") + "\n\nSave the project, then rebuild the mogrts.");
})();

// Deliver tab: the Premiere side. ES3, ASCII only. The panel calls nsd_run(name, payload) and gets JSON back.
// Nothing here saves, changes or closes the editor's project.
var NSD_TICKS = 254016000000;   // Premiere's ticks in one second
function nsdJ(v) {
    if (v === null || v === undefined) return "null";
    var t = typeof v, a = [], i, k;
    if (t === "number") return isFinite(v) ? String(v) : "null";
    if (t === "boolean") return v ? "true" : "false";
    if (t === "string") {
        var s = "";
        for (i = 0; i < v.length; i++) { var c = v.charCodeAt(i), h = c.toString(16); s += (c < 32 || c > 126 || c === 34 || c === 92) ? "\\u" + "0000".substr(h.length) + h : v.charAt(i); }
        return '"' + s + '"';
    }
    if (v instanceof Array) { for (i = 0; i < v.length; i++) a.push(nsdJ(v[i])); return "[" + a.join(",") + "]"; }
    if (t === "object") { for (k in v) if (v.hasOwnProperty(k)) a.push(nsdJ(String(k)) + ":" + nsdJ(v[k])); return "{" + a.join(",") + "}"; }
    return nsdJ(String(v));
}
function nsdSeq(id) {
    var S = app.project.sequences; for (var i = 0; i < S.numSequences; i++) if (S[i].sequenceID === id) return S[i];
    throw new Error("That sequence isn't in the project in front any more. Click its timeline and try again.");
}
function nsdFresh(p) { if (File(p).exists) throw new Error("There's already a file with that name, so nothing was written: " + p); }
// Media Encoder's messages, passed on to the panel
function nsdTell(kind, job, info) {
    try {
        if (!nsdTell.lib) nsdTell.lib = new ExternalObject("lib:\\PlugPlugExternalObject");
        var e = new CSXSEvent(); e.type = "com.nscale.motion.ppro.deliver"; e.data = nsdJ({ kind: kind, job: String(job), info: String(info) }); e.dispatch();
    } catch (err) {}
}
function nsdDone(j, f) { nsdTell("complete", j, f); } function nsdErr(j, m) { nsdTell("error", j, m); }
function nsdProg(j, n) { nsdTell("progress", j, n); } function nsdCan(j) { nsdTell("cancelled", j, ""); }
var NSD_BOUND = false;
var NSD = {
    info: function () {
        var q = app.project ? app.project.activeSequence : null, r = { version: app.version, project: app.project ? app.project.path : "", sequence: null };
        if (q) r.sequence = { id: q.sequenceID, name: q.name, w: parseInt(q.frameSizeHorizontal, 10), h: parseInt(q.frameSizeVertical, 10), fps: NSD_TICKS / Number(q.timebase), seconds: (Number(q.end) - Number(q.zeroPoint)) / NSD_TICKS };
        return r;
    },
    folder: function (p) { var f = Folder.selectDialog(p.title); return f ? f.fsName : ""; },
    // one sequence and what it uses, as a new project file. The open project stays in front, unsaved changes included.
    exportProject: function (p) {
        nsdFresh(p.path); var ok = nsdSeq(p.id).exportAsProject(p.path);
        if (!ok || !File(p.path).exists) throw new Error("Premiere couldn't write a project for this sequence."); return true;
    },
    render: function (p) {
        nsdFresh(p.path); var q = nsdSeq(p.id);
        if (!NSD_BOUND) { app.encoder.bind("onEncoderJobComplete", nsdDone); app.encoder.bind("onEncoderJobError", nsdErr); app.encoder.bind("onEncoderJobProgress", nsdProg); app.encoder.bind("onEncoderJobCanceled", nsdCan); NSD_BOUND = true; }
        var job = String(app.encoder.encodeSequence(q, p.path, p.preset, 0, 1));   // 0 = the whole sequence, 1 = leave the queue when done
        if (!job || job === "0" || job === "undefined") throw new Error("Media Encoder didn't take the render. Check that it's installed and opens.");
        app.encoder.startBatch(); return job;
    },
    open: function (p) { if (!app.openDocument(p.path)) throw new Error("Premiere couldn't open " + p.path); return app.project.path; }
};
function nsd_run(name, p) { try { return nsdJ({ ok: true, r: NSD[name](p || {}) }); } catch (e) { return nsdJ({ ok: false, error: String(e.message || e) }); } }

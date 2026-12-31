// Nscale Motion for Premiere Pro: host script (ExtendScript, runs inside Premiere).
// The panel calls nsp_run(action, payload). Returns "OK:message", "WARN:message", "PATH:folder",
// "STATE:{json}" (templates, the Mogrts folder, the open sequence) or "TEXT:{json}" (fields read from a selected clip).
// What templates exist, their fields and their file names all come from templates.json, next to the ae and ppro
// folders. Adding a template means adding it there and putting its .mogrt files in the Mogrts folder: no code change.

// The extension root (where templates.json and Mogrts/ live). The panel sends it with every call as
// payload.root, from CEP's own getSystemPath("extension"); $.fileName is only a fallback, because
// Premiere doesn't always set it when it loads this file from the manifest.
var NSP_ROOT = (function () { try { var f = File($.fileName); return f.exists ? f.parent.parent.parent : null; } catch (e) { return null; } })();
function nspSetRoot(p) { if (p) { var d = new Folder(String(p).replace(/[\/\\]+$/, "")); if (d.exists) NSP_ROOT = d; } }
function nspJoin(folder, name) { return String(folder.fsName).replace(/[\/\\]+$/, "") + "/" + name; }
var NSP_SPAN = 6;   // seconds of free track needed when picking a track automatically

// small JSON writer (Premiere's ExtendScript has no JSON object)
function nspJSON(v) {
    if (v === null || v === undefined) return "null";
    var t = typeof v;
    if (t === "number") return isFinite(v) ? String(v) : "null";
    if (t === "boolean") return v ? "true" : "false";
    if (t === "string") return '"' + v.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r/g, "\\r").replace(/\n/g, "\\n").replace(/\t/g, "\\t") + '"';
    if (v instanceof Array) { var a = []; for (var i = 0; i < v.length; i++) a.push(nspJSON(v[i])); return "[" + a.join(",") + "]"; }
    var o = []; for (var k in v) if (v.hasOwnProperty(k)) o.push(nspJSON(String(k)) + ":" + nspJSON(v[k])); return "{" + o.join(",") + "}";
}
function nspParse(s) { try { return eval("(" + s + ")"); } catch (e) { return null; } }

function nspConfig() {
    if (!NSP_ROOT) return null;
    var f = new File(nspJoin(NSP_ROOT, "templates.json")); if (!f.exists) return null;
    f.encoding = "UTF-8"; f.open("r"); var s = f.read(); f.close();
    return nspParse(s);
}
// a folder path may start with ~ and use * in a folder name (the Google Drive path has the account in it)
function nspExpand(p) {
    var parts = String(p).split("/"), found = [new Folder(parts[0] === "~" ? "~" : (parts[0] === "" ? "/" : parts[0]))];
    for (var i = 1; i < parts.length; i++) {
        var seg = parts[i], next = []; if (!seg) continue;
        for (var j = 0; j < found.length; j++) {
            if (seg.indexOf("*") < 0) { next.push(new Folder(found[j].fsName + "/" + seg)); continue; }
            var hits = found[j].exists ? found[j].getFiles(seg) : [];
            for (var h = 0; h < hits.length; h++) if (hits[h] instanceof Folder) next.push(hits[h]);
        }
        found = next;
    }
    for (var k = 0; k < found.length; k++) if (found[k].exists) return found[k];
    return null;
}
// Order: a folder the editor chose, then the Mogrts folder shipped inside the panel, then the Drive paths in templates.json
function nspFolder(chosen, cfg) {
    if (chosen) { var c = new Folder(chosen); if (c.exists) return c; }
    if (NSP_ROOT) { var b = new Folder(nspJoin(NSP_ROOT, "Mogrts")); if (b.exists) return b; }
    var list = (cfg && cfg.mogrtFolders) || [];
    for (var i = 0; i < list.length; i++) { var f = nspExpand(list[i]); if (f) return f; }
    return null;
}
// After Effects sometimes exports "<name>.mogrt" as a folder with the real file inside; accept both
// Names are compared loosely: "Nscale - Lower third - 16x9.mogrt" also matches "Nscale \u00b7 Lower third \u00b7 16:9.mogrt"
function nspKey(n) { return String(n).toLowerCase().replace(/\.mogrt$/, "").replace(/[^a-z0-9]+/g, ""); }
function nspMogrt(folder, name) {
    if (!folder) return null;
    // Check the plain file first. (Folder(path).exists is true for a file too in Premiere's ExtendScript,
    // so testing the wrapper-folder case first would swallow flat files.)
    var f = new File(nspJoin(folder, name));
    if (f.exists && f instanceof File) return f;
    var asFolder = new Folder(nspJoin(folder, name));
    if (asFolder.exists && asFolder instanceof Folder) { var inner = asFolder.getFiles("*.mogrt"); for (var i = 0; i < inner.length; i++) if (inner[i] instanceof File) return inner[i]; }
    var want = nspKey(name), all = folder.getFiles("*.mogrt");
    for (var k = 0; k < all.length; k++) {
        if (nspKey(all[k].displayName) !== want) continue;
        if (all[k] instanceof File) return all[k];
        var inner2 = all[k].getFiles("*.mogrt"); for (var m = 0; m < inner2.length; m++) if (inner2[m] instanceof File) return inner2[m];
    }
    return null;
}
function nspFileName(tpl, formatId) { return String(tpl.file).replace("{format}", formatId); }
function nspTemplate(cfg, id) { for (var i = 0; i < cfg.templates.length; i++) if (cfg.templates[i].id === id) return cfg.templates[i]; return null; }
function nspFormat(cfg, id) { for (var i = 0; i < cfg.formats.length; i++) if (cfg.formats[i].id === id) return cfg.formats[i]; return null; }

// the format that fits a sequence: an exact frame size, else the nearest shape (4K when the frame is that wide)
function nspFormatFor(cfg, w, h) {
    var best = null, bestD = 1e9;
    for (var i = 0; i < cfg.formats.length; i++) {
        var f = cfg.formats[i];
        if (f.w === w && f.h === h) return f.id;
        var d = Math.abs(Math.log((w / h) / (f.w / f.h))) + Math.abs(Math.log(w / f.w)) * 0.1;
        if (d < bestD) { bestD = d; best = f.id; }
    }
    return best;
}
function nspSeqInfo(cfg) {
    var seq = app.project.activeSequence; if (!seq) return null;
    var w = parseInt(seq.frameSizeHorizontal, 10), h = parseInt(seq.frameSizeVertical, 10);
    return { name: seq.name, w: w, h: h, format: nspFormatFor(cfg, w, h) };
}

// which template and format a placed clip is, from its name (e.g. "Nscale \u00b7 Lower third \u00b7 9:16")
function nspWhat(cfg, item) {
    var n = String(item.name), tpl = null, fmt = "";
    for (var i = 0; i < cfg.templates.length; i++) if (n.indexOf(cfg.templates[i].match) >= 0) tpl = cfg.templates[i];
    function ends(s) { return n.length >= s.length && n.substr(n.length - s.length) === s; }   // the files say 16x9, older ones 16:9
    for (var j = 0; j < cfg.formats.length; j++) { var fj = cfg.formats[j]; if ((ends(fj.label) || ends(fj.id)) && (!fmt || fj.id.length > fmt.length)) fmt = fj.id; }
    return { tpl: tpl, format: fmt };
}

function nspPickTrack(seq, t, want) {
    var n = seq.videoTracks.numTracks;
    if (want && want > 0) return Math.min(want, n) - 1;
    for (var i = 1; i < n; i++) {
        var tr = seq.videoTracks[i], free = true;
        for (var c = 0; c < tr.clips.numItems; c++) { var cl = tr.clips[c]; if (cl.start.seconds < t + NSP_SPAN && cl.end.seconds > t) { free = false; break; } }
        if (free) return i;
    }
    return n - 1;
}
// a split screen goes in at full length and is then trimmed, so it needs a track that's empty for all of it:
// Premiere overwrites whatever is in the way. -1 when there isn't one.
function nspFreeTrack(seq, t, want, span) {
    var n = seq.videoTracks.numTracks, from = want > 0 ? want - 1 : 1, to = want > 0 ? want - 1 : n - 1;
    for (var i = from; i <= to && i < n; i++) {
        var tr = seq.videoTracks[i], free = !tr.isLocked || !tr.isLocked();
        for (var c = 0; c < tr.clips.numItems && free; c++) { var cl = tr.clips[c]; if (cl.start.seconds < t + span && cl.end.seconds > t) free = false; }
        if (free) return i;
    }
    return -1;
}
// Transitions: "cutAt" in the catalogue is where the cut is, in seconds from the start. The start that puts it on a given
// time, in whole frames of the sequence; "" when that would be before the sequence begins.
function nspCutStart(seq, ticks, cutAt) { var fr = Number(seq.timebase), x = Number(ticks) - Math.round(cutAt * 254016000000 / fr) * fr; return x < 0 ? "" : String(x); }
function nspClear(seq, track, t, span, item) {   // is the track empty for this long, not counting the clip itself?
    var cl = seq.videoTracks[track].clips;
    for (var i = 0; i < cl.numItems; i++) if (cl[i].nodeId !== item.nodeId && cl[i].start.seconds < t + span && cl[i].end.seconds > t) return false;
    return true;
}
function nspNoRoom(span) { return "WARN:This needs a video track that's empty for " + span + " seconds after the playhead. Add a track (Sequence \u203a Add Tracks) or choose another, then try again."; }
// "length" in the catalogue: seconds with no hold, plus the fields that add to it. Never runs over the next clip.
function nspFit(seq, item, tpl) {
    if (!tpl.length) return "";
    var by = tpl.length.formats, fm = by ? nspWhat(nspConfig(), item).format : "";   // some sizes have fewer steps
    var len = by && by[fm] ? by[fm] : tpl.length.base, i, j, tr = nspTrackOf(seq, item), stop = -1;
    for (i = 0; i < tpl.length.add.length; i++) for (j = 0; j < tpl.fields.length; j++) if (tpl.fields[j].param === tpl.length.add[i]) { var v = nspGetValue(item, tpl.fields[j]); if (v > 0) len += v; }
    var end = item.start.seconds + Math.min(len, tpl.span || len), note = len > (tpl.span || len) ? "the longest it can be is " + tpl.span + " s" : "";
    if (tr >= 0) for (i = 0; i < seq.videoTracks[tr].clips.numItems; i++) { var o = seq.videoTracks[tr].clips[i]; if (o.nodeId !== item.nodeId && o.start.seconds > item.start.seconds && (stop < 0 || o.start.seconds < stop)) stop = o.start.seconds; }
    if (stop > 0 && end > stop) { end = stop; note = "cut short by the next clip on its track"; }
    try { var t = new Time(); t.seconds = end; item.end = t; } catch (e) { note = "trim the clip's end by hand"; }
    return note;
}
function nspTrackOf(seq, item) {
    for (var i = 0; i < seq.videoTracks.numTracks; i++) { var tr = seq.videoTracks[i]; for (var c = 0; c < tr.clips.numItems; c++) if (tr.clips[c].nodeId === item.nodeId) return i; }
    return -1;
}

function nspParam(item, name) { var c = null; try { c = item.getMGTComponent(); } catch (e) {} return c ? c.properties.getParamForDisplayName(name) : null; }
// After Effects templates hold text as JSON with a "textEditValue"; older versions take plain text
function nspSetText(item, name, text) {
    var p = nspParam(item, name); if (!p) return false;
    var t = String(text).replace(/\r\n|\n/g, "\r"), cur = p.getValue(), obj = nspParse(cur);
    if (obj && typeof obj === "object" && obj.textEditValue !== undefined) { obj.textEditValue = t; p.setValue(nspJSON(obj), true); }
    else p.setValue(t, true);
    return true;
}
function nspGetText(item, name) {
    var p = nspParam(item, name); if (!p) return null;
    var cur = p.getValue(), obj = nspParse(cur);
    return String(obj && typeof obj === "object" && obj.textEditValue !== undefined ? obj.textEditValue : cur).replace(/\r/g, "\n");
}
// A menu's first option may be 0 in Premiere and 1 in After Effects. A freshly placed template settles it: its "Col C Rows"
// is still at the catalogue's default. The answer is kept in Application Support for clips placed earlier.
var NSP_MENU = (function () { try { var f = new File(Folder.userData.fsName + "/Nscale Motion/menu.txt"); if (f.exists) { f.open("r"); var v = parseInt(f.read(), 10); f.close(); if (v === 0 || v === 1) return v; } } catch (e) {} return 1; })();
function nspLearnMenus(item, tpl) {
    for (var i = 0; i < tpl.fields.length; i++) { var f = tpl.fields[i]; if (f.type !== "choice" || f.param !== "Col C Rows") continue;
        var p = nspParam(item, f.param), d = p ? f["default"] - parseInt(p.getValue(), 10) : -1; if (d !== 0 && d !== 1) return;
        NSP_MENU = d; try { var dir = new Folder(Folder.userData.fsName + "/Nscale Motion"); if (!dir.exists) dir.create(); var o = new File(dir.fsName + "/menu.txt"); o.open("w"); o.write(String(d)); o.close(); } catch (e) {} }
}
// Non-text fields: a slider is a number, a checkbox is true/false
function nspSetValue(item, f, v) {
    var p = nspParam(item, f.param); if (!p) return false;
    if (f.type === "checkbox") { p.setValue(v === true || v === "true" || v === 1 || v === "1", true); return true; }
    if (f.type === "choice") { var ch = parseInt(v, 10); if (!isFinite(ch)) return true; p.setValue(ch - NSP_MENU, true); return true; }
    if (f.type === "slider" || f.type === "number") { var n = parseFloat(v); if (!isFinite(n)) return true; p.setValue(n, true); return true; }
    return nspSetText(item, f.param, v);
}
function nspGetValue(item, f) {
    if (f.type === "choice") { var pc = nspParam(item, f.param); return pc ? parseInt(pc.getValue(), 10) + NSP_MENU : null; }
    if (f.type === "number") { var pn = nspParam(item, f.param); return pn ? Math.round(parseFloat(pn.getValue()) * 100) / 100 : null; }
    if (f.type === "checkbox" || f.type === "slider") { var p = nspParam(item, f.param); if (!p) return null; var v = p.getValue(); return f.type === "checkbox" ? (v === true || v === "true" || v === 1) : parseFloat(v); }
    return nspGetText(item, f.param);
}
function nspFill(item, tpl, values, onlyGiven) {
    var missing = [];
    for (var i = 0; i < tpl.fields.length; i++) {
        var f = tpl.fields[i], v = values ? values[f.param] : undefined;
        if (v === undefined || v === null) { if (onlyGiven) continue; v = (f["default"] !== undefined ? f["default"] : ""); }
        if (onlyGiven && v === "" && !f.optional && !f.type) continue;   // an empty required text field means "leave it"
        if (!nspSetValue(item, f, v)) missing.push(f.label);
    }
    return missing;
}
function nspSelected(cfg, seq) {
    var sel = [], s = seq.getSelection();
    for (var i = 0; i < s.length; i++) { var it = s[i]; try { if (it.getMGTComponent() && nspWhat(cfg, it).tpl) sel.push(it); } catch (e) {} }
    return sel;
}

function nspState(p) {
    var cfg = nspConfig(); if (!cfg) return "WARN:templates.json is missing from this version of the panel.";
    var folder = nspFolder(p.folder, cfg), seq = nspSeqInfo(cfg), found = {};
    for (var i = 0; i < cfg.templates.length; i++) for (var j = 0; j < cfg.formats.length; j++)
        found[cfg.templates[i].id + "/" + cfg.formats[j].id] = !!nspMogrt(folder, nspFileName(cfg.templates[i], cfg.formats[j].id));
    return "STATE:" + nspJSON({ templates: cfg.templates, formats: cfg.formats, folder: folder ? folder.fsName : "", found: found, sequence: seq });
}
function nspAdd(p) {
    var cfg = nspConfig(); if (!cfg) return "WARN:templates.json is missing from this version of the panel.";
    var seq = app.project.activeSequence; if (!seq) return "WARN:Open a sequence first.";
    var tpl = nspTemplate(cfg, p.id); if (!tpl) return "WARN:Unknown template.";
    var info = nspSeqInfo(cfg), fmt = p.format && nspFormat(cfg, p.format) ? p.format : info.format;
    var folder = nspFolder(p.folder, cfg); if (!folder) return "WARN:Choose the Mogrts folder first (under Templates folder).";
    var file = nspMogrt(folder, nspFileName(tpl, fmt));
    if (!file) return "WARN:" + nspFileName(tpl, fmt) + " isn't in the Mogrts folder.";
    var pos = seq.getPlayerPosition(), at = tpl.cutAt ? nspCutStart(seq, pos.ticks, tpl.cutAt) : pos.ticks, half = Math.round((tpl.cutAt || 0) * 10) / 10;
    if (!at) return "WARN:The playhead needs to be on your cut, at least " + half + " seconds into the sequence.";
    var track = tpl.span ? nspFreeTrack(seq, pos.seconds - (tpl.cutAt || 0), p.track, tpl.span) : nspPickTrack(seq, pos.seconds, p.track);
    if (track < 0) return tpl.cutAt ? "WARN:This needs a video track that's empty for " + half + " seconds on both sides of the playhead. Add a track (Sequence \u203a Add Tracks) or choose another, then try again." : nspNoRoom(tpl.span);
    var item = seq.importMGT(file.fsName, at, track, 0);
    if (!item) return "WARN:Premiere didn't place the template. Is After Effects installed on this computer?";
    nspLearnMenus(item, tpl);
    var missing = nspFill(item, tpl, p.values, false), fit = nspFit(seq, item, tpl);
    return "OK:" + tpl.name + " \u00b7 " + nspFormat(cfg, fmt).label + " on V" + (track + 1) + (tpl.cutAt ? " with its middle on the playhead" : " at the playhead") + (tpl.media ? ". Select it, then drop your clips on the Media slots in Properties" : "") + (fit ? " \u00b7 " + fit : "") + (missing.length ? " \u00b7 couldn't set " + missing.join(", ") : "");
}
// swap a placed clip for the same template in another format: same track, start and length, same text
function nspSwap(cfg, seq, item, tpl, fmt, folder, values, into) {
    into = into || tpl;
    var file = nspMogrt(folder, nspFileName(into, fmt)); if (!file) return { warn: nspFileName(into, fmt) + " isn't in the Mogrts folder" };
    var track = nspTrackOf(seq, item); if (track < 0) return { warn: "couldn't find the clip's track" };
    var keep = {}, i;
    for (i = 0; i < tpl.fields.length; i++) { var cur = nspGetText(item, tpl.fields[i].param); if (cur !== null) keep[tpl.fields[i].param] = cur; }
    if (values) for (i = 0; i < into.fields.length; i++) { var v = values[into.fields[i].param]; if (v !== undefined && v !== null && (v !== "" || into.fields[i].optional)) keep[into.fields[i].param] = v; }
    var startTicks = item.start.ticks, endTicks = item.end.ticks;
    if (into !== tpl && tpl.cutAt && into.cutAt) {   // long to short or back: the cut stays where it is, and the clip takes its own length
        var fr = Number(seq.timebase), cut = Number(startTicks) + Math.round(tpl.cutAt * 254016000000 / fr) * fr;
        startTicks = nspCutStart(seq, cut, into.cutAt); endTicks = "";
        if (!startTicks) return { warn: into.name + " is too long to fit before this cut" };
        if (!nspClear(seq, track, Number(startTicks) / 254016000000, into.span, item)) return { warn: into.name + " needs " + into.span + " empty seconds around the cut on its track" };
    }
    item.remove(false, false);
    var n = seq.importMGT(file.fsName, startTicks, track, 0); if (!n) return { warn: "Premiere didn't place the template" };
    var note = ""; if (endTicks) try { var t = new Time(); t.ticks = endTicks; n.end = t; } catch (e) { note = "length reset: trim it back"; }
    nspFill(n, into, keep, false);
    return { note: note };
}
// every Nscale clip in the sequence (used after duplicating a sequence into another shape)
function nspAll(cfg, seq) {
    var all = [];
    for (var i = 0; i < seq.videoTracks.numTracks; i++) { var tr = seq.videoTracks[i]; for (var c = 0; c < tr.clips.numItems; c++) { var it = tr.clips[c]; try { if (it.getMGTComponent() && nspWhat(cfg, it).tpl) all.push(it); } catch (e) {} } }
    return all;
}
function nspUpdate(p) {
    var cfg = nspConfig(); if (!cfg) return "WARN:templates.json is missing from this version of the panel.";
    var seq = app.project.activeSequence; if (!seq) return "WARN:Open a sequence first.";
    var sel = p.all ? nspAll(cfg, seq) : nspSelected(cfg, seq);
    if (!sel.length) return p.all ? "WARN:There are no Nscale clips in this sequence." : "WARN:Select one or more Nscale clips in the timeline.";
    var folder = nspFolder(p.folder, cfg), info = nspSeqInfo(cfg), want = p.format && nspFormat(cfg, p.format) ? p.format : info.format;
    var texted = 0, swapped = 0, notes = [];
    for (var i = 0; i < sel.length; i++) {
        var w = nspWhat(cfg, sel[i]), vals = (p.id === w.tpl.id) ? p.values : null;   // text only goes onto clips of the template being edited
        if (w.tpl.media) {   // swapping the size would lose the clips dropped into it
            if (vals) { nspFill(sel[i], w.tpl, vals, true); var fit = nspFit(seq, sel[i], w.tpl); texted++; if (fit) notes.push(fit); }
            if (w.format !== want && notes.join("|").indexOf("keep their size") < 0) notes.push("split screens keep their size: add a new one for " + nspFormat(cfg, want).label);
            continue;
        }
        if (w.format !== want) {
            var r = nspSwap(cfg, seq, sel[i], w.tpl, want, folder, vals);
            if (r.warn) { notes.push(r.warn); continue; }
            swapped++; if (vals) texted++; if (r.note && notes.join("|").indexOf(r.note) < 0) notes.push(r.note);
        } else if (vals) { nspFill(sel[i], w.tpl, vals, true); texted++; }
    }
    var did = [];
    if (swapped) did.push(swapped + " clip" + (swapped === 1 ? "" : "s") + " now " + nspFormat(cfg, want).label);
    if (texted) did.push("updated " + texted);
    if (!did.length) return notes.length ? "WARN:" + notes.join("; ") : (p.all ? "OK:All " + sel.length + " Nscale clips already match this sequence." : "WARN:Nothing to update: the selected clips already match.");
    return "OK:" + did.join(", ") + (notes.length ? " \u00b7 " + notes.join(" \u00b7 ") : "");
}
function nspRead() {
    var cfg = nspConfig(); if (!cfg) return "WARN:templates.json is missing from this version of the panel.";
    var seq = app.project.activeSequence; if (!seq) return "WARN:Open a sequence first.";
    var sel = nspSelected(cfg, seq); if (!sel.length) return "WARN:Select an Nscale clip in the timeline.";
    var w = nspWhat(cfg, sel[0]), values = {};
    for (var i = 0; i < w.tpl.fields.length; i++) { var v = nspGetValue(sel[0], w.tpl.fields[i]); if (v !== null) values[w.tpl.fields[i].param] = v; }
    return "TEXT:" + nspJSON({ id: w.tpl.id, name: sel[0].name, values: values });
}

// Hand a template and its field values to the After Effects panel: a small JSON file in the user's
// Application Support that the AE panel reads (and deletes) when it next gets focus.
function nspHandoffFile() { var d = new Folder(Folder.userData.fsName + "/Nscale Motion"); if (!d.exists) d.create(); return new File(d.fsName + "/handoff.json"); }
function nspHandoff(p) {
    var f = nspHandoffFile(); f.encoding = "UTF-8";
    if (!f.open("w")) return "WARN:Couldn't write " + f.fsName;
    f.write(nspJSON({ template: p.template, fields: p.fields || {}, from: "premiere", at: new Date().getTime() })); f.close();
    return "OK:Ready for After Effects";
}

// Edit in After Effects: a copy of the split screen project next to the Premiere project, its comp brought in over
// Dynamic Link and placed at the playhead, and the settings left for the After Effects panel to pick up.
function nspCopyDir(from, to) { if (!to.exists && !to.create()) return false; var l = from.getFiles(), ok = true; for (var i = 0; i < l.length; i++) if (l[i] instanceof File && l[i].name.charAt(0) !== ".") { var d = new File(nspJoin(to, l[i].displayName)); if (!d.exists && !l[i].copy(d.fsName)) ok = false; } return ok; }
function nspBin(name) { var r = app.project.rootItem, i; for (i = 0; i < r.children.numItems; i++) if (r.children[i].name === name && r.children[i].type === ProjectItemType.BIN) return r.children[i]; r.createBin(name); for (i = 0; i < r.children.numItems; i++) if (r.children[i].name === name && r.children[i].type === ProjectItemType.BIN) return r.children[i]; return null; }
function nspEdit(p) {
    var cfg = nspConfig(), tpl = cfg && nspTemplate(cfg, p.id), seq = app.project.activeSequence, i, n = 1;
    if (!tpl || !tpl.link) return "WARN:This template has no After Effects version.";
    if (!seq) return "WARN:Open a sequence first.";
    var pf = new File(app.project.path); if (!app.project.path || !pf.exists) return "WARN:Save the Premiere project first: the After Effects file goes next to it.";
    var pos = seq.getPlayerPosition(), track = nspFreeTrack(seq, pos.seconds, p.track, 10); if (track < 0) return nspNoRoom(10);
    var src = new File(nspJoin(NSP_ROOT, "split-screens/split-screens.aep")); if (!src.exists) return "WARN:split-screens.aep is missing from this version of the panel.";
    var dir = new Folder(nspJoin(pf.parent, "Nscale split screens")); if (!dir.exists && !dir.create()) return "WARN:Couldn't create " + dir.fsName;
    if (!nspCopyDir(new Folder(nspJoin(NSP_ROOT, "split-screens/split-media")), new Folder(nspJoin(dir, "split-media")))) return "WARN:Couldn't copy the placeholder clips to " + dir.fsName;
    function two(x) { return x < 10 ? "0" + x : String(x); }
    var name = tpl.link.file, dest = new File(nspJoin(dir, name + " " + two(n) + ".aep")); while (dest.exists) { n++; dest = new File(nspJoin(dir, name + " " + two(n) + ".aep")); }
    if (!src.copy(dest.fsName)) return "WARN:Couldn't write " + dest.fsName;
    var byHand = " The file is ready at " + dest.fsName + ": bring it in with File \u203a Adobe Dynamic Link \u203a Import After Effects Composition.";
    var bin = nspBin("Nscale split screens"), had = {}, item = null; if (!bin) return "WARN:Couldn't make a bin." + byHand;
    for (i = 0; i < bin.children.numItems; i++) had[bin.children[i].nodeId] = true;
    app.project.importAEComps(dest.fsName, [tpl.link.comp], bin);
    for (i = 0; i < bin.children.numItems; i++) if (!had[bin.children[i].nodeId]) item = bin.children[i];
    if (!item) return "WARN:Premiere didn't bring the comp in." + byHand;
    try { item.name = name + " " + two(n); } catch (e1) {}
    seq.videoTracks[track].overwriteClip(item, pos.seconds);
    var f = {}, k; for (k in p.values) if (p.values.hasOwnProperty(k)) f[k] = p.values[k]; for (k in tpl.link.set) if (tpl.link.set.hasOwnProperty(k)) f[k] = tpl.link.set[k];
    if (tpl.link.tall && nspSeqInfo(cfg).format === "9x16") for (k in tpl.link.tall) if (tpl.link.tall.hasOwnProperty(k)) f[k] = tpl.link.tall[k];
    var h = nspHandoffFile(); h.encoding = "UTF-8"; if (h.open("w")) { h.write(nspJSON({ template: tpl.link.template, byLayer: f, size: parseInt(seq.frameSizeHorizontal, 10) + "x" + parseInt(seq.frameSizeVertical, 10), from: "premiere", at: new Date().getTime() })); h.close(); }
    return "OK:Linked on V" + (track + 1) + ". Select it and press Cmd+E to open it in After Effects, then press Update selected in the Nscale panel there.";
}

// ---- the selection: what the panel shows, and changing only what the editor changed ----
var NSP_MANY = 60;   // more clips than this aren't read one by one, so selecting a whole timeline stays quick
function nspSelKey(sel) { var k = []; for (var i = 0; i < sel.length; i++) k.push(String(sel[i].nodeId)); return k.join(","); }
// "LOOK:{json}": the open sequence, and the selected Nscale clips: their templates, the first one's values, and which
// fields differ between them. Light enough to run every time the selection changes.
function nspLook() {
    var cfg = nspConfig(); if (!cfg) return "WARN:templates.json is missing from this version of the panel.";
    var seq = app.project.activeSequence, out = { sequence: nspSeqInfo(cfg), selection: null }; if (!seq) return "LOOK:" + nspJSON(out);
    var raw = seq.getSelection(); if (raw && raw.length > NSP_MANY) { out.selection = { key: "many", many: true, count: raw.length, ids: [], formats: [], values: {}, mixed: [] }; return "LOOK:" + nspJSON(out); }
    var sel = nspSelected(cfg, seq); if (!sel.length) return "LOOK:" + nspJSON(out);
    var ids = [], fmts = [], values = {}, mixed = [], seenId = {}, seenF = {}, seenM = {};
    for (var i = 0; i < sel.length; i++) {
        var w = nspWhat(cfg, sel[i]), F = w.tpl.fields;
        if (!seenId["_" + w.tpl.id]) { seenId["_" + w.tpl.id] = 1; ids.push(w.tpl.id); }
        if (!seenF["_" + w.format]) { seenF["_" + w.format] = 1; fmts.push(w.format); }
        for (var j = 0; j < F.length; j++) {
            var v = nspGetValue(sel[i], F[j]); if (v === null) continue;
            if (values[F[j].param] === undefined) values[F[j].param] = v;
            else if (values[F[j].param] !== v && !seenM["_" + F[j].param]) { seenM["_" + F[j].param] = 1; mixed.push(F[j].param); }
        }
    }
    out.selection = { key: nspSelKey(sel), count: sel.length, ids: ids, formats: fmts, values: values, mixed: mixed };
    return "LOOK:" + nspJSON(out);
}
// p.values holds only the fields the editor changed; every other field, and the clip's size, is left alone.
// p.key says which clips the panel was showing: if the selection has moved on, nothing is written.
// p.to (optional) is another style of the same design. That replaces the clip, so its Motion and effects start fresh.
function nspPatch(p) {
    var cfg = nspConfig(); if (!cfg) return "WARN:templates.json is missing from this version of the panel.";
    var seq = app.project.activeSequence; if (!seq) return "WARN:Open a sequence first.";
    var sel = nspSelected(cfg, seq); if (!sel.length || nspSelKey(sel) !== String(p.key)) return "STALE:The selection changed, so nothing was updated. Check the boxes and press Update again.";
    var folder = nspFolder(p.folder, cfg), info = nspSeqInfo(cfg), into = p.to ? nspTemplate(cfg, p.to) : null, done = 0, notes = [], i;
    for (i = 0; i < sel.length; i++) {
        var w = nspWhat(cfg, sel[i]);
        if (into && into.id !== w.tpl.id) {
            if (w.tpl.media || into.media) { notes.push("split screens keep their style: add a new one instead"); continue; }
            var r = nspSwap(cfg, seq, sel[i], w.tpl, w.format || info.format, folder, p.values, into);
            if (r.warn) { notes.push(r.warn); continue; }
            done++; if (r.note) notes.push(r.note); continue;
        }
        var missing = nspFill(sel[i], w.tpl, p.values, true), fit = w.tpl.length ? nspFit(seq, sel[i], w.tpl) : "";
        done++; if (missing.length) notes.push("couldn't set " + missing.join(", ")); if (fit) notes.push(fit);
    }
    var seen = {}, tidy = []; for (i = 0; i < notes.length; i++) if (!seen["_" + notes[i]]) { seen["_" + notes[i]] = 1; tidy.push(notes[i]); }
    if (!done) return "WARN:Nothing was updated: " + tidy.join("; ") + ".";
    return "OK:Updated " + done + " clip" + (done === 1 ? "" : "s") + (tidy.length ? " \u00b7 " + tidy.join(" \u00b7 ") : "");
}
// Premiere tells this script when the timeline selection changes; this passes it on to the panel.
var NSP_WATCHING = false;
function nspTell() {
    try { if (!nspTell.lib) nspTell.lib = new ExternalObject("lib:\\PlugPlugExternalObject"); var e = new CSXSEvent(); e.type = "com.nscale.motion.ppro.selection"; e.data = "changed"; e.dispatch(); } catch (err) {}
}
function nspWatch() {
    if (NSP_WATCHING) return "WATCH:on";
    try { app.bind("onActiveSequenceSelectionChanged", nspTell); NSP_WATCHING = true; } catch (e) { return "WATCH:off"; }
    try { app.bind("onSequenceActivated", nspTell); } catch (e2) {}
    return "WATCH:on";
}

function nsp_run(action, p) {
    p = p || {}; nspSetRoot(p.root);
    try {
        p = p || {};
        if (action === "debug") { var dcfg = nspConfig(), dfold = nspFolder(p.folder, dcfg), names = []; if (dfold) { var dl = dfold.getFiles(); for (var di = 0; di < dl.length; di++) names.push(dl[di].displayName); } var probe = dfold ? nspJoin(dfold, "Nscale - Title - 16x9.mogrt") : ""; var pf = probe ? new File(probe) : null; return "OK:" + names.length + " entries in " + (dfold ? dfold.fsName : "none") + " | probe " + (pf && pf.exists ? "found" : "MISSING") + " " + probe + " | first: " + names.slice(0, 3).join(", "); }
        if (action === "chooseFolder") { var f = Folder.selectDialog("Choose a Mogrts folder (only needed to override the templates shipped with the panel)"); return f ? "PATH:" + f.fsName : "WARN:No folder chosen."; }
        if (action === "state") return nspState(p);
        if (action === "add") return nspAdd(p);
        if (action === "update") return nspUpdate(p);
        if (action === "matchAll") return nspUpdate({ all: true, format: p.format, folder: p.folder });
        if (action === "look") return nspLook();
        if (action === "patch") return nspPatch(p);
        if (action === "watch") return nspWatch();
        if (action === "read") return nspRead();
        if (action === "handoff") return nspHandoff(p);
        if (action === "edit") return nspEdit(p);
        return "WARN:Unknown action " + action;
    } catch (err) { return "WARN:Error: " + err.toString() + (err.line ? " (line " + err.line + ")" : ""); }
}

// Handover folders. Runs in the panel's Node, not in Premiere.
// plan()   reads the project Premiere exported for one sequence: what it needs, how big that is, what's missing. Writes nothing.
// build()  copies the files and writes a project that points at the copies. Never overwrites, never deletes.
// repair() for whoever receives it: writes a new project file that points at where the folder is now.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const dec = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const enc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const MEDIA = /<Media ObjectUID[\s\S]*?<\/Media>/g;
const tag = (m, t) => { const x = new RegExp('<' + t + '>([^<]*)</' + t + '>').exec(m); return x ? dec(x[1]) : ''; };
const source = m => tag(m, 'ActualMediaFilePath') || tag(m, 'FilePath');
const stat = p => { try { return fs.statSync(p); } catch (e) { return null; } };
function readProject(p) { const b = fs.readFileSync(p); return (b[0] === 0x1f && b[1] === 0x8b ? zlib.gunzipSync(b) : b).toString('utf8'); }   // a .prproj is zipped XML
const writeProject = (p, xml) => fs.writeFileSync(p, zlib.gzipSync(Buffer.from(xml, 'utf8')), { flag: 'wx' });

// the files an After Effects project uses, read from the project file
function aepFootage(aep) {
  const s = fs.readFileSync(aep).toString('utf8'), seen = new Set(), re = /\{[^{}]*"fullpath":"((?:[^"\\]|\\.)*)"[^{}]*\}/g; let m;
  while ((m = re.exec(s))) if (!/"target_is_folder":true/.test(m[0])) { try { seen.add(JSON.parse('"' + m[1] + '"')); } catch (e) {} }
  return [...seen];
}
// fonts used in titles, where Premiere stores them readably
function fonts(xml) {
  const out = new Set(), find = s => { for (const m of s.matchAll(/"font(?:EditValue|Name|PostScriptName)?"\s*:\s*\[?\s*"([A-Za-z0-9][^"\\]{1,60})"/g)) out.add(m[1]); };
  find(xml); for (const m of xml.matchAll(/Encoding="base64"[^>]*>([^<]{40,})</g)) { const b = Buffer.from(m[1], 'base64'); find(b.toString('utf8')); find(b.toString('utf16le')); }
  return [...out].sort();
}
// Premiere can treat numbered stills as one clip. The project doesn't say so plainly, so it's flagged and not guessed.
function numbered(p) {
  const m = /^(.*?)(\d+)(\.(?:png|jpe?g|tiff?|exr|dpx|tga|psd))$/i.exec(path.basename(p)); if (!m) return false;
  return !!stat(path.join(path.dirname(p), m[1] + String(Number(m[2]) + 1).padStart(m[2].length, '0') + m[3]));
}
function plan(prproj) {
  const xml = readProject(prproj), by = new Map(), copies = [], missing = [], used = new Set(), notes = [], templates = new Set();
  const free = to => { const e = path.extname(to), b = to.slice(0, to.length - e.length); let t = to, n = 2; while (used.has(t.toLowerCase())) t = `${b} (${n++})${e}`; used.add(t.toLowerCase()); return t; };
  const add = (from, to, kind) => { const st = stat(from); if (!st || !st.isFile()) { missing.push({ path: from, kind }); return null; } const t = free(to); copies.push({ from, to: t, size: st.size, kind }); return t; };
  for (const m of xml.match(MEDIA) || []) {
    const from = source(m); if (from[0] !== '/' || by.has(from)) continue;   // colour mattes and titles have no file
    const base = path.basename(from), ext = path.extname(from).toLowerCase(); let to;
    if (ext === '.aegraphic') { templates.add(path.basename(base, path.extname(base))); to = add(from, path.join('Motion Graphics Template Media', path.basename(path.dirname(from)), base), 'template'); }
    else if (ext === '.aep') {
      const name = free(path.join('ae', path.basename(base, ext))), home = path.dirname(from); to = add(from, path.join(name, base), 'after effects');
      if (to) for (const f of aepFootage(from)) {
        const rel = path.relative(home, f), inside = !rel.startsWith('..');
        const put = add(f, path.join(name, inside ? rel : path.join('footage', path.basename(f))), 'used by ' + base);
        if (put && !inside) notes.push(`After Effects may ask for ${path.basename(f)}. It's in ${path.dirname(put)}.`);
      }
    } else {
      to = add(from, path.join('media', base), 'media');
      if (to && numbered(from)) notes.push(`${base} looks like part of a numbered set. If it's an image sequence, only this frame was packed.`);
      if (to && /\.(r3d|ari)$/.test(ext)) notes.push(`${base} is camera raw. If the clip is split over several files, only this one was packed.`);
    }
    by.set(from, to);
  }
  return { xml, by, copies, missing, notes, templates: [...templates], projects: copies.filter(c => c.kind === 'after effects').map(c => c.to), fonts: fonts(xml), bytes: copies.reduce((a, c) => a + c.size, 0) };
}
// points one media entry at a file. An entry can hold two relative paths, so all of them are changed.
function point(m, abs, to) {
  const rel = '<RelativePath>' + enc('./' + to) + '</RelativePath>'; abs = enc(abs);
  m = m.replace(/<(ActualMediaFilePath|FilePath)>[^<]*</g, (_, t) => `<${t}>${abs}<`);
  return /<RelativePath>/.test(m) ? m.replace(/<RelativePath>[^<]*<\/RelativePath>/g, () => rel) : m.replace(/<ImplementationID>/, () => rel + '\n\t\t<ImplementationID>');
}
async function copy(from, to, step, cancelled) {
  try { await fs.promises.copyFile(from, to, fs.constants.COPYFILE_EXCL | fs.constants.COPYFILE_FICLONE_FORCE); step(fs.statSync(to).size); return; }   // instant on the same disk
  catch (e) { if (e.code === 'EEXIST') throw e; }
  const st = fs.statSync(from), out = fs.createWriteStream(to, { flags: 'wx' }); let failed = null; out.on('error', e => { failed = e; });
  for await (const part of fs.createReadStream(from, { highWaterMark: 4 << 20 })) {
    if (failed || cancelled()) break;
    await new Promise(ok => out.write(part, ok)); step(part.length);
  }
  await new Promise(ok => { if (failed) ok(); else { out.once('error', ok); out.end(ok); } });
  if (failed) throw failed; if (!cancelled()) fs.utimesSync(to, st.atime, st.mtime);
}
async function build(p, dest, name, onProgress, cancelled) {
  cancelled = cancelled || (() => false); onProgress = onProgress || (() => {}); fs.mkdirSync(dest); let done = 0;   // mkdir fails if it's already there
  for (const c of p.copies) {
    if (cancelled()) return { cancelled: true };
    const to = path.join(dest, c.to); fs.mkdirSync(path.dirname(to), { recursive: true }); await copy(c.from, to, n => { done += n; onProgress(done, p.bytes, c.to); }, cancelled);
    if (cancelled()) return { cancelled: true };
    if (fs.statSync(to).size !== c.size) throw new Error('This copy came out a different size: ' + c.to);
  }
  const xml = p.xml.replace(MEDIA, m => { const to = p.by.get(source(m)); return to ? point(m, path.join(dest, to), to) : m; });
  const file = path.join(dest, name + '.prproj'); writeProject(file, xml); return { file };
}
function repair(prproj, out) {
  const dir = path.dirname(prproj), missing = []; let fixed = 0;
  const xml = readProject(prproj).replace(MEDIA, m => {
    const rel = tag(m, 'RelativePath'); if (!rel.startsWith('./')) { if (source(m)[0] === '/' && !stat(source(m))) missing.push(path.basename(source(m))); return m; }
    const to = rel.slice(2), abs = path.join(dir, to); if (!stat(abs)) { missing.push(to); return m; } fixed++; return point(m, abs, to);
  });
  if (!fixed) throw new Error("This project wasn't made by Include motion handover, so there's nothing to reconnect. Open it in Premiere as usual.");
  writeProject(out, xml); return { fixed, missing: [...new Set(missing)] };
}
module.exports = { plan, build, repair, readProject };

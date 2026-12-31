// Names, version numbers, folders and the notes file. Runs in the panel's Node.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const FOLDERS = ['01 brief', '02 assets', '03 ae', '04 renders', '05 delivered', '06 handover'];
const list = d => { try { return fs.readdirSync(d); } catch (e) { return []; } };
// "DCs - Nscale is Building _Nova music_v2.mp4" becomes "dcs-nscale-is-building-nova-music-v2"
const clean = s => String(s).replace(/\.(prproj|mp4|mov|mxf|avi)$/i, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || 'untitled';
const baseName = (project, sequence) => { const p = clean(path.basename(project)), s = clean(sequence); return p === s ? p : p + '_' + s; };
const two = n => String(n).padStart(2, '0');
// the next number after anything already rendered or delivered, whatever its format; taken = names queued but not written yet
function nextRender(root, base, type, ext, taken) {
  const re = new RegExp('^' + base + '_' + type + '_v(\\d+)\\.', 'i'); let n = 0;
  for (const f of list(path.join(root, '04 renders')).concat(list(path.join(root, '05 delivered')), taken || [])) { const m = re.exec(f); if (m) n = Math.max(n, Number(m[1])); }
  return `${base}_${type}_v${two(n + 1)}.${ext}`;
}
const missingFolders = root => FOLDERS.filter(f => !fs.existsSync(path.join(root, f)));
const makeFolders = root => { const add = missingFolders(root); add.forEach(f => fs.mkdirSync(path.join(root, f))); return add; };
// a project saved inside a folder that already follows the template needs no choosing
function guessRoot(project) { let d = path.dirname(project); for (let i = 0; i < 4 && d !== path.dirname(d); i++, d = path.dirname(d)) if (['04 renders', '02 assets', '03 ae'].filter(f => fs.existsSync(path.join(d, f))).length > 1) return d; return ''; }
function handoverDir(root, base, day) { const at = path.join(root, '06 handover', day + '_' + base); let d = at, n = 2; while (fs.existsSync(d)) d = at + '_' + n++; return d; }
function freeSpace(dir) { try { const m = /\s\d+\s+\d+\s+(\d+)\s+\d+%/.exec(cp.execFileSync('/bin/df', ['-k', dir]).toString()); return m ? Number(m[1]) * 1024 : null; } catch (e) { return null; } }
const bytes = n => n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n >= 1e6 ? Math.round(n / 1e6) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
const length = s => { const m = Math.floor(s / 60), x = Math.round((s - m * 60) * 10) / 10; return m ? `${m} min ${x} s` : `${x} s`; };
const fps = n => String(Math.round(n * 1000) / 1000);
function notes(o) {
  const q = o.sequence, p = o.plan, item = a => a.length ? a.map(x => '- ' + x) : ['- None found'];
  return [`HANDOVER: ${q.name}`, `Packed ${o.when} from ${path.basename(o.project)}`, '', 'WHAT WE NEED FROM MOTION', o.wish.trim() || 'Nothing written. Ask the editor.', '',
    'HOW TO OPEN IT', 'In Premiere: Nscale panel, Deliver, Open a handover, then choose this folder.', 'That makes a copy that finds its media wherever the folder is. Without the panel, open the project and point Premiere at the media folder when it asks.', '',
    'SEQUENCE', `- Size: ${q.w} x ${q.h}`, `- Frame rate: ${fps(q.fps)} fps`, `- Length: ${length(q.seconds)}`, `- Premiere version: ${o.version}`, `- Reference render: ${o.reference || 'not made'}`, '',
    'MISSING (offline when this was packed)', ...item(p.missing.map(m => `${m.path}${m.kind === 'media' ? '' : ' (' + m.kind + ')'}`)), '',
    'FONTS FOUND IN TITLES (there may be others)', ...item(p.fonts), '', 'TEMPLATES', ...item(p.templates), '', 'AFTER EFFECTS PROJECTS', ...item(p.projects), '',
    ...(p.notes.length ? ['WORTH CHECKING', ...item(p.notes), ''] : []), `PACKED: ${p.copies.length} files, ${bytes(p.bytes)}`, ...p.copies.map(c => `- ${c.to}`), ''].join('\n');
}
module.exports = { clean, baseName, nextRender, missingFolders, makeFolders, guessRoot, handoverDir, freeSpace, bytes, length, fps, notes };

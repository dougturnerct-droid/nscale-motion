/* The Deliver tab: renders with set names and settings, and a folder motion can open. Uses S, $, esc, draw, bar and toast from
   index.html, which calls Deliver.body() and Deliver.foot(). Everything else lives in this folder, so it can be lifted out. */
window.Deliver = (function () {
  const req = window.require || (window.cep_node && window.cep_node.require), dir = EXT_ROOT.replace(/^file:\/\//, '') + '/ppro/deliver';
  const lib = n => req(decodeURIComponent(dir) + '/' + n), node = !!(CEP && req);
  const fs = node && req('fs'), path = node && req('path'), os = node && req('os'), cp = node && req('child_process'), F = node && lib('files.js'), H = node && lib('handover.js'), Z = node && lib('presets.js');
  const TYPES = { draft: ['Draft', 'Small and quick, for a first look · 720p H.264'], check: ['Check', 'For feedback · 1080p H.264'], final: ['Final', ''] };
  const D = { info: null, type: store.get('deliver.type', 'check'), prores: false, pack: null, wish: '', roots: store.get('deliver.roots', {}), review: null, copying: null, done: null, jobs: [], busy: '', msg: null };
  if (!CEP) Object.assign(D, { info: { project: '/Projects/2701_launch/launch-film.prproj', sequence: { id: '1', name: 'Launch film', w: 1920, h: 1080, fps: 25, seconds: 61 } }, roots: { '/Projects/2701_launch/launch-film.prproj': '/Projects/2701_launch' } });   // in a browser, for looking at the layout

  const host = (name, p) => new Promise(ok => CEP.evalScript(`nsd_run(${JSON.stringify(name)},${JSON.stringify(p || {})})`, r => {
    let v; try { v = JSON.parse(r); } catch (e) { v = { ok: false, error: 'Something went wrong in Premiere. Close and reopen the panel, then try again.' }; } ok(v);
  }));
  const ask = async (name, p) => { const r = await host(name, p); if (!r.ok) throw new Error(r.error.replace(/^Error: /, '')); return r.r; };
  const ready = node ? new Promise(ok => CEP.evalScript(`$.evalFile(${JSON.stringify(decodeURIComponent(dir) + '/deliver.jsx')})`, ok)) : Promise.resolve();
  const redraw = () => { if (S.view === 'deliver') draw(); };
  const show = p => cp.execFile('/usr/bin/open', ['-R', p]);
  const root = () => { const p = D.info && D.info.project; if (!p) return ''; const r = D.roots[p] || (node ? F.guessRoot(p) : ''); return r && (!node || fs.existsSync(r)) ? r : ''; };
  const pack = () => D.pack === null ? D.type === 'final' : D.pack;
  const ext = () => D.type === 'final' && D.prores ? 'mov' : 'mp4';
  const base = () => node ? F.baseName(D.info.project, D.info.sequence.name) : 'launch-film';
  const name = () => node ? F.nextRender(root(), base(), D.type, ext(), D.jobs.map(j => j.name)) : `launch-film_${D.type}_v03.${ext()}`;
  const plain = e => e && e.code === 'ENOSPC' ? 'The disk is full.' : e && (e.code === 'EACCES' || e.code === 'EPERM') ? 'The panel isn’t allowed to write there. Choose another project folder.' : String(e && e.message || e);

  async function refresh() {
    if (!node) return; await ready; const r = await host('info'); if (!r.ok) return;
    const was = JSON.stringify(D.info); D.info = r.r; if (was !== JSON.stringify(D.info)) redraw();
  }
  async function guard(title, fn) {   // one job at a time; anything that goes wrong is shown, not swallowed
    if (D.busy || !node) return; D.busy = title; D.msg = null; redraw();
    try { await fn(); } catch (e) { D.review = null; D.copying = null; D.msg = { bad: true, title: 'Couldn’t finish: ' + title.toLowerCase(), text: plain(e) }; }
    D.busy = ''; redraw();
  }
  const temp = () => { const t = path.join(os.tmpdir(), 'nscale-deliver', String(Date.now())); fs.mkdirSync(t, { recursive: true }); return t; };
  async function render(q, type, prores, file) {
    const key = type === 'final' && prores ? 'final-prores' : type, preset = Z.sizedPreset(key, path.join(decodeURIComponent(dir), 'presets', key + '.epr'), q.w, q.h, path.join(temp(), key + '.epr'));
    const job = { name: path.basename(file), file, id: '', state: 'Waiting for Media Encoder' }; job.id = await ask('render', { id: q.id, path: file, preset }); D.jobs.unshift(job); redraw();
  }
  const start = withRender => guard(withRender ? 'Starting the render' : 'Checking the handover', async () => {
    await refresh(); const q = D.info.sequence, r = root(); if (!q) throw new Error('Open a sequence first.'); if (!r) throw new Error('Choose the project folder first.');
    D.done = null; const added = F.makeFolders(r); if (added.length) toast('Added ' + added.join(', '));
    const job = withRender ? { type: D.type, prores: D.prores, file: path.join(r, '04 renders', name()) } : null;
    if (withRender && !pack()) { await render(q, job.type, job.prores, job.file); toast('Sent to Media Encoder'); return; }
    const raw = path.join(temp(), 'sequence.prproj'); await ask('exportProject', { id: q.id, path: raw });
    D.review = { plan: H.plan(raw), q, r, job, info: D.info, base: base(), free: F.freeSpace(r) };
  });
  const confirm = () => guard('Packing the handover', async () => {
    const v = D.review, p = v.plan, now = new Date(), day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; D.review = null;
    if (v.job) await render(v.q, v.job.type, v.job.prores, v.job.file);
    const to = F.handoverDir(v.r, v.base, day); D.copying = { done: 0, all: p.bytes, stop: false }; redraw(); let last = 0;
    const out = await H.build(p, to, v.base, (done, all) => { D.copying.done = done; if (Date.now() - last > 200) { last = Date.now(); if (S.view === 'deliver') bar(); } }, () => D.copying.stop);
    D.copying = null;
    if (out.cancelled) { D.done = { title: 'Handover stopped', text: 'What was copied so far is still in the folder. You can delete it in Finder.', folder: to, missing: [] }; return; }
    let ref = '', warn = ''; try { fs.mkdirSync(path.join(to, 'reference')); ref = `reference/${v.base}_reference.mp4`; await render(v.q, 'check', false, path.join(to, ref)); } catch (e) { ref = ''; warn = ' The reference render didn’t start: ' + plain(e); }
    fs.writeFileSync(path.join(to, 'READ ME - handover notes.txt'), F.notes({ sequence: v.q, plan: p, project: v.info.project, version: v.info.version, wish: D.wish, when: `${day} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, reference: ref }), { flag: 'wx' });
    D.done = { title: 'Handover packed', text: `${p.copies.length} files, ${F.bytes(p.bytes)}. Wait for the reference render to finish before you upload it.` + warn, folder: to, missing: p.missing.map(m => path.basename(m.path)) }; D.wish = '';
  });
  const openHandover = () => guard('Opening the handover', async () => {
    await ready; const d = await ask('folder', { title: 'Choose the handover folder' }); if (!d) return;
    const all = fs.readdirSync(d).filter(f => /\.prproj$/i.test(f) && !f.startsWith('.')), src = all.filter(f => !/ - opened /.test(f)); if (!src.length) throw new Error('There’s no Premiere project in that folder. Choose the dated folder inside 06 handover.');
    const n = new Date(), stamp = [n.getFullYear(), n.getMonth() + 1, n.getDate()].map(x => String(x).padStart(2, '0')).join('-') + ' ' + [n.getHours(), n.getMinutes(), n.getSeconds()].map(x => String(x).padStart(2, '0')).join('.');
    const out = path.join(d, src[0].replace(/\.prproj$/i, '') + ' - opened ' + stamp + '.prproj'), r = H.repair(path.join(d, src[0]), out); await ask('open', { path: out }); await refresh();
    D.msg = { bad: r.missing.length > 0, title: r.missing.length ? 'Opened, but some files are missing' : 'Handover opened', text: (r.missing.length ? r.missing.join(', ') + '. ' : 'All its media was found. ') + 'Work in this copy: ' + path.basename(out) + '.' + (all.length > src.length ? ' You’ve opened this handover before, so there’s an earlier copy next to it.' : '') };
  });
  const choose = () => guard('Choosing the folder', async () => {
    await refresh(); const d = await ask('folder', { title: 'Choose the project folder, the one that holds 01 brief, 02 assets and so on' }); if (d) { D.roots[D.info.project] = d; store.set('deliver.roots', D.roots); }
  });

  if (node) CEP.addEventListener('com.nscale.motion.ppro.deliver', e => {
    let v = e.data; if (typeof v === 'string') try { v = JSON.parse(v); } catch (x) { return; } const j = D.jobs.find(x => x.id === v.job); if (!j || j.over) return;
    if (v.kind === 'progress') { const s = 'Rendering ' + Math.round(Math.min(1, Number(v.info)) * 100) + '%'; if (s === j.state) return; j.state = s; const el = document.querySelector(`[data-job="${j.id}"]`); if (el) el.textContent = s; return; }
    j.over = true; j.state = v.kind === 'complete' ? 'Done' : v.kind === 'cancelled' ? 'Cancelled in Media Encoder' : 'Failed: ' + v.info; j.good = v.kind === 'complete'; j.bad = v.kind === 'error'; redraw();
  });

  /* ---------- drawing ---------- */
  const seg = (opts, at, d) => `<div class="nsp-segment">${opts.map(([v, n]) => `<button type="button" class="nsp-choice" data-d="${d}" data-v="${v}" aria-pressed="${v === at}" ${D.busy || D.review ? 'disabled' : ''}>${n}</button>`).join('')}</div>`;
  const btn = (d, n, cls, more) => `<button type="button" class="nsp-btn ${cls}" data-d="${d}" ${more || ''}>${n}</button>`;
  const files = a => a.slice(0, 6).map(esc).join('<br>') + (a.length > 6 ? `<br>and ${a.length - 6} more` : '');
  function body() {
    const received = `<div class="nsp-set" style="border:0"><div><b>Received a handover?</b><small>Opens a copy that finds its media</small></div>${btn('open', 'Open…', 'secondary', D.busy ? 'disabled' : '')}</div>`;
    if (CEP && !req) return '<div class="nsp-message blocking" role="alert"><b>Restart Premiere to use Deliver</b>The panel was updated and needs a restart to turn this on.</div>';
    const msg = D.msg ? `<div class="nsp-message ${D.msg.bad ? 'blocking' : ''}" role="${D.msg.bad ? 'alert' : 'note'}"><b>${esc(D.msg.title)}</b>${esc(D.msg.text)}<div class="nsp-row">${btn('dismiss', 'Dismiss', 'quiet')}</div></div>` : '';
    const done = D.done ? `<div class="nsp-message"><b>${esc(D.done.title)}</b>${esc(D.done.text)}${D.done.missing.length ? `<br><strong style="color:var(--flag)">Not included, offline:</strong><br>${files(D.done.missing)}` : ''}<div class="nsp-row">${btn('show', 'Show in Finder', 'secondary', `data-v="${esc(D.done.folder)}"`)}${btn('undone', 'Dismiss', 'quiet')}</div></div>` : '';
    const jobs = D.jobs.length ? `<h3 style="margin-top:16px">Renders</h3>${D.jobs.map(j => `<div class="nsp-set" style="padding:8px 0"><div><b class="nsp-path" title="${esc(j.file)}">${esc(j.name)}</b><small data-job="${esc(j.id)}" ${j.good ? 'style="color:var(--good)"' : j.bad ? 'style="color:var(--flag)"' : ''}>${esc(j.state)}</small></div>${j.good ? btn('show', 'Show', 'quiet', `data-v="${esc(j.file)}"`) : ''}</div>`).join('')}` : '';
    const q = D.info && D.info.sequence; if (!q) return msg + done + `<div class="nsp-empty">Open a sequence to render it or hand it over.</div>` + jobs + received;
    const r = root(), add = r && node ? F.missingFolders(r) : [], lock = D.busy || D.review ? 'disabled' : '';
    return `${msg}${done}
      <div class="nsp-field"><div class="nsp-lab"><span>Render</span></div>${seg(Object.keys(TYPES).map(k => [k, TYPES[k][0]]), D.type, 'type')}</div>
      ${D.type === 'final' ? `<div class="nsp-field">${seg([['h264', 'H.264'], ['prores', 'ProRes for YouTube']], D.prores ? 'prores' : 'h264', 'format')}</div>` : ''}
      <p style="margin:-4px 0 14px;color:var(--sub);font-size:12px">${D.type === 'final' ? (D.prores ? 'ProRes 422 HQ, a much bigger file' : 'H.264, 24 Mbps') + ' · your sequence’s size and frame rate' : TYPES[D.type][1]}</p>
      <div class="nsp-field"><div class="nsp-lab"><span>Project folder</span></div><div class="nsp-row" style="align-items:center"><span class="nsp-path" style="flex:1;min-width:0" title="${esc(r)}">${r ? esc(r.split('/').pop()) : 'Not chosen yet'}</span>${btn('choose', r ? 'Change…' : 'Choose…', 'secondary', lock)}</div>${add.length ? `<small style="color:var(--sub)">Will add ${esc(add.join(', '))}</small>` : ''}</div>
      <div class="nsp-field"><label class="nsp-switch"><span>Include motion handover</span><input type="checkbox" id="d-pack" ${pack() ? 'checked' : ''} ${lock}></label><small style="color:var(--sub)">A copy of this sequence and its media that motion can open</small></div>
      <div class="nsp-field"><label for="d-wish"><span>What would you like from motion? · optional</span></label><textarea id="d-wish" placeholder="For example: name titles for both speakers, and a logo at the end" ${D.busy ? 'disabled' : ''}>${esc(D.wish)}</textarea></div>${jobs}${received}`;
  }
  function foot() {
    const q = D.info && D.info.sequence; if ((CEP && !req) || (!q && !D.copying)) return '';
    const wrap = s => `<footer class="nsp-foot">${s}</footer>`;
    if (D.copying) { const c = D.copying, n = c.all ? Math.round(c.done / c.all * 100) : 0; return wrap(`<div class="nsp-line"><span><strong>${c.stop ? 'Stopping…' : `Copying ${n}%`}</strong> · ${F.bytes(c.done)} of ${F.bytes(c.all)}</span></div><div role="progressbar" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="100" aria-label="Copying" style="height:4px;margin-bottom:8px;border-radius:4px;background:var(--line);overflow:hidden"><div style="height:100%;width:${n}%;background:var(--accent)"></div></div><div class="nsp-row">${btn('stop', 'Stop copying', 'secondary', c.stop ? 'disabled' : '')}</div>`); }
    if (D.review) {
      const v = D.review, p = v.plan, tight = v.free !== null && v.free < p.bytes * 1.05 + 5e8, miss = p.missing.map(m => m.path.split('/').pop());
      return wrap(`<div class="nsp-message ${tight ? 'blocking' : ''}" role="${tight ? 'alert' : 'note'}"><b>${tight ? 'Not enough space for this handover' : `This handover is ${F.bytes(p.bytes)}`}</b>${tight ? `It needs ${F.bytes(p.bytes)} and there’s ${F.bytes(v.free)} free.` : `${p.copies.length} files, copied to 06 handover.${v.free !== null ? ` ${F.bytes(v.free)} free.` : ''}`}${miss.length ? `<br><strong style="color:var(--flag)">${miss.length} offline, will be left out:</strong><br>${files(miss)}` : ''}</div><div class="nsp-row">${btn('confirm', v.job ? 'Render and copy' : 'Copy', 'main', tight || D.busy ? 'disabled' : '')}${btn('cancel', 'Cancel', 'secondary')}</div>`);
    }
    const r = root(), no = D.busy ? 'aria-busy="true" disabled' : r ? '' : 'disabled title="Choose the project folder first"';
    return wrap(`<div class="nsp-line"><span style="min-width:0;overflow-wrap:anywhere">${r ? `<strong>${esc(name())}</strong>` : 'Choose the project folder first'}</span></div><div class="nsp-row">${btn('go', 'Render ' + TYPES[D.type][0], 'main', no)}${btn('only', 'Handover only', 'secondary', D.busy || !r ? 'disabled' : '')}</div>`);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-d]'); if (!b || b.disabled) return; const v = b.dataset.v;
    ({ type() { D.type = v; D.pack = null; store.set('deliver.type', v); redraw(); }, format() { D.prores = v === 'prores'; redraw(); }, choose, go: () => start(true), only: () => start(false), confirm, open: openHandover,
      cancel() { D.review = null; redraw(); }, stop() { if (D.copying) D.copying.stop = true; bar(); }, show() { if (node) show(v); }, dismiss() { D.msg = null; redraw(); }, undone() { D.done = null; redraw(); } })[b.dataset.d]();
  });
  document.addEventListener('change', e => { if (e.target.id === 'd-pack') { D.pack = e.target.checked; redraw(); } });
  document.addEventListener('input', e => { if (e.target.id === 'd-wish') D.wish = e.target.value; });
  return { body, foot, refresh, D };
})();

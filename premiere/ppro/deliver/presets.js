// Draft and Check: a copy of the shipped preset with the frame size worked out from the sequence. Final follows the sequence by itself.
const fs = require('fs');
const SHORT = { draft: 720, check: 1080 };   // the shorter side, so vertical and square keep their shape
function sizeFor(kind, w, h) { const s = SHORT[kind], k = s ? Math.min(1, s / Math.min(w, h)) : 1, even = n => Math.round(n * k / 2) * 2; return s ? { w: even(w), h: even(h) } : { w, h }; }
function sizedPreset(kind, base, w, h, out) {
  if (!SHORT[kind]) return base; const z = sizeFor(kind, w, h); let t = fs.readFileSync(base, 'utf8'), n = 0;
  t = t.replace(/<ExporterParam ObjectID[\s\S]*?<\/ExporterParam>/g, b => { const v = /<ParamIdentifier>ADBEVideoWidth</.test(b) ? z.w : /<ParamIdentifier>ADBEVideoHeight</.test(b) ? z.h : 0; if (!v) return b; n++; return b.replace(/<ParamValue>[^<]*</, `<ParamValue>${v}<`); });
  if (n !== 2) throw new Error('Preset has no frame size to set: ' + base); fs.writeFileSync(out, t, { flag: 'wx' }); return out;
}
module.exports = { sizeFor, sizedPreset };

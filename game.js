// =====================================================================
//  Galactic Railroad — engine. (Text/photos live in story.js.)
// =====================================================================
(() => {
'use strict';
const S = window.STORY;
const N = S.stations.length;
const W = 320, H = 180;
const $ = id => document.getElementById(id);
const cv = $('game');
const mainCtx = cv.getContext('2d');
let ctx = mainCtx;
mainCtx.imageSmoothingEnabled = false;
const wrap = $('wrap'), ui = $('ui');

// ---------------------------------------------------------------- layout
function fit() {
  let s = Math.min(innerWidth / W, innerHeight / H);
  if (s >= 2.5) s = Math.floor(s);
  wrap.style.width = W * s + 'px';
  wrap.style.height = H * s + 'px';
  ui.style.fontSize = (8 * s) + 'px';
}
addEventListener('resize', fit); fit();

// ---------------------------------------------------------------- utils
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const h1 = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hashStr = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rnd = Math.random;
const aabb = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// ---------------------------------------------------------------- text helpers
const RUBY_RE = /\[([^|\]]+)\|([^\]]+)\]/g;
const ruby = s => esc(s).replace(RUBY_RE, '<ruby>$1<rt>$2</rt></ruby>');
const plain = s => String(s).replace(RUBY_RE, '$1');
function T(o, extra = '') {
  if (o == null) return '';
  if (typeof o === 'string') return `<span class="jp only ${extra}">${ruby(o)}</span>`;
  const hasJ = !!o.jp, hasE = !!o.en;
  return (hasJ ? `<span class="jp${hasE ? '' : ' only'}">${ruby(o.jp)}</span>` : '') +
         (hasE ? `<span class="en${hasJ ? '' : ' only'}">${esc(o.en)}</span>` : '');
}
function rubyTokens(s) {
  const out = []; let last = 0, m; RUBY_RE.lastIndex = 0;
  while ((m = RUBY_RE.exec(s))) { for (const c of s.slice(last, m.index)) out.push({ b: c }); out.push({ b: m[1], r: m[2] }); last = RUBY_RE.lastIndex; }
  for (const c of s.slice(last)) out.push({ b: c });
  return out;
}
function tokensHTML(tk, n) { let h = ''; for (let k = 0; k < tk.length && k < n; k++) { const t = tk[k]; h += t.r ? `<ruby>${esc(t.b)}<rt>${esc(t.r)}</rt></ruby>` : esc(t.b); } return h; }

// ---------------------------------------------------------------- drawing primitives
function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function circ(cx, cy, r, c) { ctx.fillStyle = c; cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r); for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.8)); ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }
function tri(cx, by, hw, h, c) { ctx.fillStyle = c; cx = Math.round(cx); by = Math.round(by); for (let y = 0; y < h; y++) { const w = Math.floor(hw * (y + 1) / h); ctx.fillRect(cx - w, by - h + y, w * 2 + 1, 1); } }
function halfDisc(cx, cy, r, c) { ctx.fillStyle = c; for (let y = -r; y <= 0; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.8)); ctx.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1); } }
function triR(cx, by, hw, h, c) { ctx.fillStyle = c; cx = Math.round(cx); by = Math.round(by); for (let y = 0; y < h; y++) { const w = Math.floor(hw * (y + 1) / h); ctx.fillRect(cx, by - h + y, w + 1, 1); } }
function line(x0, y0, x1, y1, c) { ctx.fillStyle = c; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; ctx.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), 1, 1); } }
function repeat(off, period, fn) { const s = Math.floor(off / period) - 1; const e = s + Math.ceil(W / period) + 3; for (let i = s; i < e; i++) fn(i * period - off, i); }
function sky(cols, horizon = H) {
  const n = cols.length, bh = horizon / n;
  for (let i = 0; i < n; i++) {
    R(0, Math.floor(i * bh), W, Math.ceil(bh) + 1, cols[i]);
    if (i > 0) { ctx.fillStyle = cols[i]; const y = Math.floor(i * bh) - 1; for (let x = y & 1; x < W; x += 2) ctx.fillRect(x, y, 1, 1); const y2 = y - 2; for (let x = 0; x < W; x += 4) ctx.fillRect(x + (y2 & 2), y2, 1, 1); }
  }
}
function drawMap(map, x, y, pal) { x = Math.round(x); y = Math.round(y); for (let r = 0; r < map.length; r++) { const row = map[r]; for (let c = 0; c < row.length; c++) { const ch = row[c]; if (ch !== '.' && ch !== ' ') { ctx.fillStyle = pal[ch]; ctx.fillRect(x + c, y + r, 1, 1); } } } }
function withCtx(c2, fn) { const old = ctx; ctx = c2; try { fn(); } finally { ctx = old; } }
function alpha(a, fn) { const o = ctx.globalAlpha; ctx.globalAlpha = a; fn(); ctx.globalAlpha = o; }

// tiny 3x5 pixel font for numbers / signs
const FONT = { '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'], '3': ['111', '001', '111', '001', '111'], '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'], '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'], '8': ['111', '101', '111', '101', '111'], '9': ['111', '101', '111', '001', '111'], 'M': ['101', '111', '111', '101', '101'], 'P': ['110', '101', '110', '100', '100'], 'H': ['101', '101', '111', '101', '101'], 'U': ['101', '101', '101', '101', '111'], 'S': ['111', '100', '111', '001', '111'], 'O': ['111', '101', '101', '101', '111'], 'L': ['100', '100', '100', '100', '111'], 'D': ['110', '101', '101', '101', '110'], ' ': ['000', '000', '000', '000', '000'], '/': ['001', '001', '010', '100', '100'], 'Q': ['111', '101', '101', '111', '001'], '-': ['000', '000', '111', '000', '000'], 'G': ['111', '100', '101', '101', '111'], 'A': ['111', '101', '111', '101', '101'], 'W': ['101', '101', '111', '111', '101'], 'N': ['110', '101', '101', '101', '101'], 'I': ['111', '010', '010', '010', '111'], 'Y': ['101', '101', '010', '010', '010'], 'K': ['101', '110', '100', '110', '101'], 'T': ['111', '010', '010', '010', '010'] };
function ptext(str, x, y, c, s = 1) { ctx.fillStyle = c; let cx = Math.round(x); for (const ch of String(str)) { const g = FONT[ch] || FONT[' ']; for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) if (g[r][k] === '1') ctx.fillRect(cx + k * s, Math.round(y) + r * s, s, s); cx += 4 * s; } }

// ---------------------------------------------------------------- input
const keys = {}, pressed = {};
const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'a', KeyZ: 'a', Enter: 'a', KeyL: 'lang', KeyM: 'mute', KeyN: 'skip', KeyX: 'b', KeyJ: 'b', KeyF: 'b', KeyC: 'b' };
for (let d = 0; d <= 9; d++) KEYMAP['Digit' + d] = 'd' + d;
function press(k) { if (!keys[k]) pressed[k] = true; keys[k] = true; audioInit(); }
function release(k) { keys[k] = false; }
const keyOf = e => KEYMAP[e.code] || ((e.key === 'z' || e.key === 'Z') ? 'a' : null);
addEventListener('keydown', e => { if (e.target && e.target.tagName === 'INPUT') return; const k = keyOf(e); if (!k) return; e.preventDefault(); press(k); });
addEventListener('keyup', e => { const k = keyOf(e); if (k) release(k); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const hit = k => { if (pressed[k]) { pressed[k] = false; return true; } return false; };

// touch buttons
const touchEl = $('touch'), fireBtn = $('tb-fire');
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (isTouch) touchEl.classList.remove('hidden');
touchEl.querySelectorAll('.tb').forEach(b => {
  const k = b.dataset.k;
  const down = e => { e.preventDefault(); b.classList.add('on'); press(k); };
  const up = e => { e.preventDefault(); b.classList.remove('on'); release(k); };
  b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
});
// tapping the dialog or the screen = "Z"
$('dialog').addEventListener('pointerdown', e => { e.preventDefault(); press('a'); setTimeout(() => release('a'), 60); });
cv.addEventListener('pointerdown', e => { if (!G.scene || !G.scene.tapOK) return; press('a'); setTimeout(() => release('a'), 60); });

// ---------------------------------------------------------------- audio (chiptune)
const AC = { ctx: null, master: null, muted: false };
function audioInit() {
  if (AC.ctx) { if (AC.ctx.state === 'suspended') AC.ctx.resume(); return; }
  try { AC.ctx = new (window.AudioContext || window.webkitAudioContext)(); AC.master = AC.ctx.createGain(); AC.master.gain.value = 0.5; AC.master.connect(AC.ctx.destination); music.next = AC.ctx.currentTime + 0.05; } catch (e) { }
}
function noteAt(f, t, dur, type = 'square', vol = 0.05, slide = 0) {
  if (!AC.ctx || AC.muted) return;
  const o = AC.ctx.createOscillator(), g = AC.ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AC.master); o.start(t); o.stop(t + dur + 0.02);
}
const tone = (f, dur, type, vol, slide = 0, delay = 0) => AC.ctx && noteAt(f, AC.ctx.currentTime + delay, dur, type, vol, slide);
const sfx = {
  jump: () => tone(300, 0.12, 'square', 0.05, 300),
  coin: () => { tone(988, 0.07, 'square', 0.05); tone(1319, 0.18, 'square', 0.05, 0, 0.07); },
  hurt: () => tone(220, 0.25, 'sawtooth', 0.06, -160),
  ok: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'square', 0.05, 0, i * 0.08)),
  bad: () => { tone(180, 0.15, 'square', 0.06); tone(140, 0.25, 'square', 0.06, 0, 0.12); },
  warp: () => tone(160, 1.4, 'triangle', 0.09, 1600),
  blip: () => tone(700 + rnd() * 80, 0.025, 'square', 0.02),
  boom: () => tone(90, 0.4, 'sawtooth', 0.07, -50),
  door: () => tone(400, 0.3, 'triangle', 0.06, 300),
};
const midi = m => 440 * Math.pow(2, (m - 69) / 12);
const SCALES = { yo: [0, 2, 5, 7, 9], in: [0, 1, 5, 7, 8], major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10], whole: [0, 2, 4, 6, 8, 10], hijaz: [0, 1, 4, 5, 7, 8, 10] };
const EXTRA_MUSIC = { whale: { scale: 'minor', root: 50, tempo: 0.17 }, train: { scale: 'yo', root: 62, tempo: 0.19, wave: 'triangle' }, end: { scale: 'yo', root: 60, tempo: 0.24, wave: 'triangle' } };
const music = { key: null, pat: null, bass: null, step: 0, next: 0, tempo: 0.2, wave: 'square' };
function setMusic(key) {
  if (music.key === key) return; music.key = key;
  const m = key && ((THEMES[key] && THEMES[key].music) || EXTRA_MUSIC[key]);
  if (!m) { music.pat = null; return; }
  const r = mulberry32(hashStr(key) + 3); const sc = SCALES[m.scale];
  const pat = []; let deg = 2 + Math.floor(r() * 3);
  for (let k = 0; k < 32; k++) {
    if (k % 4 !== 0 && r() < 0.3) { pat.push(null); continue; }
    deg = clamp(deg + Math.floor(r() * 5) - 2, 0, sc.length * 2 - 1);
    pat.push(m.root + Math.floor(deg / sc.length) * 12 + sc[deg % sc.length]);
  }
  const s = i => sc[i % sc.length];
  music.pat = pat; music.bass = [0, 0, s(3), s(2), 0, 0, s(1), s(4)].map(v => m.root - 24 + v);
  music.tempo = m.tempo; music.wave = m.wave || 'square'; music.step = 0;
  if (AC.ctx) music.next = AC.ctx.currentTime + 0.05;
}
function musicTick() {
  if (!AC.ctx || AC.muted || !music.pat) return;
  const now = AC.ctx.currentTime;
  if (music.next < now - 0.3) music.next = now;
  while (music.next < now + 0.12) {
    const i = music.step % music.pat.length, n = music.pat[i];
    if (n != null) noteAt(midi(n), music.next, music.tempo * 0.95, music.wave, 0.022);
    if (i % 4 === 0) noteAt(midi(music.bass[(i / 4) % music.bass.length]), music.next, music.tempo * 3.6, 'triangle', 0.05);
    music.next += music.tempo; music.step++;
  }
}

// ---------------------------------------------------------------- particles / fx
const parts = [];
function burst(x, y, n, cols, spd = 60, life = 0.6, g = 120, size = 1) {
  for (let k = 0; k < n; k++) { const a = rnd() * Math.PI * 2, s = spd * (0.3 + rnd() * 0.7); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: life * (0.6 + rnd() * 0.6), c: cols[k % cols.length], g, size }); }
}
function updParts(dt) { for (let k = parts.length - 1; k >= 0; k--) { const p = parts[k]; p.life -= dt; if (p.life <= 0) { parts.splice(k, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } }
function drawParts(cam = 0, camY = 0) { for (const p of parts) R(p.x - cam, p.y - camY, p.size, p.size, p.c); }

// ---------------------------------------------------------------- scenery pieces
const STARS = Array.from({ length: 150 }, (_, i) => ({ x: h1(i) * W * 2, y: h1(i + 500) * H, b: h1(i + 900) }));
const MW = Array.from({ length: 260 }, (_, i) => { const x = h1(i + 77) * W * 2; return { x, y: 10 + x * 0.22 + (h1(i + 33) - 0.5) * 34 * (0.4 + h1(i + 4)), c: h1(i + 9) }; });
function starfield(off, t, maxY = H) {
  for (const s of STARS) {
    if (s.y > maxY) continue;
    const x = ((s.x - off) % (W * 2) + W * 2) % (W * 2); if (x >= W) continue;
    const tw = Math.sin(t * 2 + s.b * 40) > 0.5;
    if (s.b > 0.96) { R(x - 1, s.y, 3, 1, '#7a80d8'); R(x, s.y - 1, 1, 3, '#7a80d8'); R(x, s.y, 1, 1, '#fff'); }
    else R(x, s.y, 1, 1, s.b > 0.8 ? (tw ? '#ffffff' : '#aab0e0') : s.b > 0.45 ? '#6a70a8' : '#3a4078');
  }
}
function milkyWay(off) { for (const d of MW) { const x = ((d.x - off) % (W * 2) + W * 2) % (W * 2); if (x < W && d.y < H) R(x, (d.y) % H, 1, 1, d.c > 0.7 ? '#b8bcf0' : d.c > 0.35 ? '#6a6ab8' : '#3a3a80'); } }
function palm(x, by, h, leaf, trunk) {
  for (let k = 0; k < h; k++) R(x + Math.round(Math.sin(k / 9) * 2), by - k, 2, 1, trunk);
  const tx = x + Math.round(Math.sin(h / 9) * 2), ty = by - h;
  for (const [dx, dy] of [[-1, 0.2], [1, 0.2], [-0.8, -0.5], [0.8, -0.5], [-0.4, 0.7], [0.4, 0.7]]) for (let k = 0; k < 10; k++) R(tx + dx * k, ty + dy * k + (k * k) * 0.06, 2, 1, leaf);
}
function brachio(x, by, c) {
  R(x - 16, by - 24, 34, 13, c); R(x - 12, by - 27, 26, 3, c); R(x - 18, by - 20, 2, 7, c);
  for (const lx of [-13, -5, 6, 13]) R(x + lx, by - 12, 4, 12, c);
  for (let k = 0; k < 9; k++) R(x + 12 + k * 2, by - 26 - k * 3.2, 5, 5, c);
  R(x + 28, by - 56, 9, 5, c);
  for (let k = 0; k < 14; k++) R(x - 18 - k * 2, by - 20 + k * 0.6, 3, 3, c);
}
function pagoda(x, by, c1, c2) {
  for (let k = 0; k < 5; k++) { const y = by - 12 - k * 13; R(x - 7 + k, y, 14 - k * 2, 12, c2); R(x - 15 + k * 1.5, y - 2, 30 - k * 3, 3, c1); R(x - 16 + k * 1.5, y - 1, 2, 1, c1); R(x + 14 - k * 1.5, y - 1, 2, 1, c1); }
  R(x - 1, by - 86, 2, 14, c1);
}
function sakura(x, by, t, i) {
  R(x - 2, by - 26, 4, 26, '#4a2a2e'); R(x - 8, by - 22, 7, 2, '#4a2a2e'); R(x + 1, by - 18, 8, 2, '#4a2a2e');
  circ(x - 8, by - 30, 10, '#e890ac'); circ(x + 8, by - 28, 9, '#e890ac'); circ(x, by - 38, 11, '#f4b0c6'); circ(x + 3, by - 33, 6, '#ffd0de');
}
function torii(x, by, open, t) {
  if (open) alpha(0.55 + Math.sin(t * 6) * 0.2, () => { R(x + 8, by - 28, 16, 28, '#fff6d0'); R(x + 10, by - 26, 12, 26, '#ffffff'); });
  R(x + 4, by - 38, 4, 38, '#d8342c'); R(x + 24, by - 38, 4, 38, '#d8342c');
  R(x + 3, by - 4, 6, 4, '#1a1a1a'); R(x + 23, by - 4, 6, 4, '#1a1a1a');
  R(x - 3, by - 44, 38, 3, '#1a1a1a'); R(x - 4, by - 45, 3, 2, '#1a1a1a'); R(x + 33, by - 45, 3, 2, '#1a1a1a');
  R(x - 1, by - 41, 34, 3, '#d8342c'); R(x + 1, by - 32, 30, 3, '#d8342c'); R(x + 14, by - 38, 4, 6, '#d8342c');
  if (open) for (let k = 0; k < 4; k++) R(x + 8 + h1(k + Math.floor(t * 8)) * 16, by - 4 - h1(k * 3 + Math.floor(t * 8)) * 30, 1, 1, '#fff');
}
function route66(x, by) {
  R(x - 1, by - 30, 2, 30, '#6a6a6a');
  R(x - 10, by - 48, 20, 18, '#f4f4f4'); R(x - 8, by - 50, 16, 2, '#f4f4f4'); R(x - 6, by - 30, 12, 2, '#f4f4f4');
  R(x - 10, by - 48, 20, 1, '#1a1a1a'); ptext('US', x - 3.5, by - 47, '#1a1a1a'); R(x - 9, by - 41, 18, 1, '#1a1a1a'); ptext('66', x - 7, by - 39, '#1a1a1a', 2);
}

// ---------------------------------------------------------------- THEMES
const THEMES = {
  whale: { // inside the whale: climb up to the puppy HQ in its brain
    vertical: true, vh: 720, music: { scale: 'minor', root: 50, tempo: 0.17 }, item: 'heart', shirt: '#3a5a8a',
    ground: { top: '#f4a0b4', fill: '#b8485e', dot: '#8a2a40', edge: '#d86a80' },
    bg(cam, t, p) {
      sky(['#2a060e', '#3a0a16', '#4e1220', '#621a2a', '#7a2434']);
      const sh = (1 - p) * 120;
      for (let k = 0; k < 7; k++) { const y = ((k * 40 + sh) % 280) - 50; for (let a = 0; a <= 40; a++) { const ang = Math.PI * a / 40; R(160 + Math.cos(ang) * 150, y + Math.sin(ang) * 26, 3, 2, '#e8d8c8'); } }
      for (let k = 0; k < 14; k++) { const x = h1(k) * W, l = (t * 20 + h1(k + 9) * 200) % 220; R(x, l - 40, 1, 4, '#c85a70'); }
      alpha(0.25 + Math.sin(t * 2) * 0.1, () => circ(160, 30 - sh * 0.1, 50, '#ff6a8a'));
    },
    gateDraw(x, by, open, t) {
      R(x - 4, by - 40, 40, 40, '#3a3a4a'); R(x - 4, by - 40, 40, 3, '#6a6a7a'); R(x + 4, by - 32, 24, 32, open ? '#ffe066' : '#1a1a24');
      R(x + 2, by - 46, 28, 8, '#d8303a'); ptext('HQ', x + 10, by - 45, '#fff');
      if (open) alpha(0.3 + Math.sin(t * 6) * 0.2, () => circ(x + 16, by - 16, 20, '#fff6c0'));
    },
  },
  space: {
    floating: true, music: { scale: 'whole', root: 57, tempo: 0.22, wave: 'triangle' },
    ground: { top: '#b8bede', fill: '#4b5274', dot: '#363c5c', edge: '#8a90b4' }, item: 'star', shirt: '#e8e8ff',
    bg(cam, t) {
      sky(['#03030a', '#060818', '#0a0e26', '#0e1434']); milkyWay(cam * 0.03); starfield(cam * 0.08, t);
      const px = W + 40 - ((cam * 0.05) % (W + 100));
      circ(px, 42, 14, '#c88a5a'); R(px - 12, 36, 25, 2, '#a8684a'); R(px - 13, 44, 27, 2, '#e8b884'); R(px - 24, 42, 49, 1, '#f0e0b0'); R(px - 20, 41, 41, 1, '#e8d8a8');
      const ex = W * 0.6 - ((cam * 0.02) % (W * 1.4));
      circ(ex, 150, 22, '#2a5ab8'); circ(ex - 6, 144, 8, '#3a9a4a'); circ(ex + 8, 156, 6, '#3a9a4a'); circ(ex + 4, 140, 4, '#eef');
    },
  },
  dino: {
    music: { scale: 'minor', root: 52, tempo: 0.17 }, ground: { top: '#5fa83a', fill: '#7a4a2a', dot: '#5e3820', edge: '#3e7a2a' }, shirt: '#3a8ac8',
    bg(cam, t) {
      sky(['#f7c46a', '#f6a25a', '#ee7f4c', '#d85e44', '#b04a44']);
      circ(250, 42, 16, '#fff0b0');
      repeat(cam * 0.15, 140, (x, i) => {
        const h = 50 + h1(i) * 30, cx = x + 70;
        tri(cx, 152, 46 + h1(i + 3) * 20, h, '#6a2e3a'); R(cx - 6, 152 - h, 13, 3, '#ff7a2a');
        if (Math.sin(t * 3 + i) > 0) R(cx - 2, 154 - h - 4, 4, 3, '#ffd04a');
        for (let k = 0; k < 3; k++) { const sy = (t * 12 + k * 14 + i * 7) % 42; circ(cx + Math.sin(t + k) * 4, 152 - h - 6 - sy, 2 + sy / 9, '#9a6a6a'); }
      });
      repeat(cam * 0.35, 200, (x, i) => { if (h1(i + 7) < 0.45) return; brachio(x + 60, 152, '#4a2433'); });
      repeat(cam * 0.6, 90, (x, i) => palm(x + 30, 152, 26 + h1(i) * 14, '#2e5a2a', '#5a3a2a'));
    },
  },
  ice: {
    music: { scale: 'major', root: 64, tempo: 0.24, wave: 'triangle' }, ground: { top: '#ffffff', fill: '#9cc4e4', dot: '#7fa8cc', edge: '#d8ecff' },
    enemy: 'snowball', item: 'fish', shirt: '#c8343c',
    bg(cam, t) {
      sky(['#86b8e8', '#9ccaf2', '#b7dcfb', '#cfe8ff']);
      circ(70, 36, 10, '#ffffff');
      repeat(cam * 0.15, 110, (x, i) => { const h = 50 + h1(i) * 40; tri(x + 55, 152, 50 + h1(i + 2) * 20, h, '#eef7ff'); triR(x + 55, 152, 50 + h1(i + 2) * 20, h, '#c4dcf2'); });
      repeat(cam * 0.3, 260, (x, i) => { if (h1(i) < 0.5) return; const mx = x + 80; circ(mx, 136, 12, '#6a5040'); R(mx + 8, 128, 10, 10, '#6a5040'); R(mx + 16, 134, 3, 14, '#6a5040'); R(mx - 8, 140, 4, 12, '#6a5040'); R(mx + 4, 140, 4, 12, '#6a5040'); R(mx + 14, 140, 8, 2, '#f4ecd8'); });
      repeat(cam * 0.45, 56, (x, i) => { const px = x + 20, h = 22 + h1(i) * 14; tri(px, 152, 9, h, '#3a6a7a'); tri(px, 152 - h * 0.45, 7, h * 0.55, '#4a7a8a'); R(px - 2, 152 - h, 5, 3, '#fff'); });
      for (let k = 0; k < 50; k++) { const x = ((h1(k) * W * 1.3 - cam * 0.6 + Math.sin(t + k) * 6) % W + W) % W; const y = (h1(k + 50) * H + t * (14 + h1(k) * 14)) % H; R(x, y, 1, 1, '#ffffff'); }
    },
  },
  egypt: {
    water: true, music: { scale: 'hijaz', root: 57, tempo: 0.2 }, ground: { top: '#f2d28a', fill: '#d9b066', dot: '#c09850', edge: '#e8c478' }, shirt: '#f4f4f4',
    door: { frame: '#c8a060', top: '#a88040', mark: '#7a5a30' },
    bg(cam, t) {
      sky(['#5ab0e6', '#7ec8f0', '#a6daf4', '#f6e6b0', '#f2d28a']);
      circ(60, 36, 14, '#fff8d0'); circ(60, 36, 11, '#fffbe6');
      repeat(cam * 0.12, 170, (x, i) => { const h = 46 + h1(i) * 26; tri(x + 80, 152, h, h, '#e0b060'); triR(x + 80, 152, h, h, '#b88a40'); });
      repeat(cam * 0.3, 380, (x, i) => { const sx = x + 120; R(sx, 128, 44, 24, '#c89a52'); R(sx + 30, 112, 16, 18, '#c89a52'); R(sx + 28, 110, 20, 6, '#3a5aa0'); R(sx + 32, 118, 2, 2, '#5a3a1a'); R(sx + 40, 118, 2, 2, '#5a3a1a'); R(sx + 44, 146, 12, 6, '#c89a52'); });
      repeat(cam * 0.6, 120, (x, i) => { if (h1(i + 5) > 0.5) palm(x + 40, 152, 30 + h1(i) * 10, '#4a8a3a', '#7a5a3a'); });
    },
  },
  rome: {
    music: { scale: 'major', root: 60, tempo: 0.18 }, ground: { top: '#d8d0c0', fill: '#9a9080', dot: '#7a7060', edge: '#b8b0a0' },
    enemy: 'soldier', item: 'coin', shirt: '#e8e0d0',
    bg(cam, t) {
      sky(['#5aa0e6', '#78b4ee', '#9ccaf4', '#c4e0f8']);
      repeat(cam * 0.05 + t * 4, 150, (x, i) => { const y = 24 + h1(i) * 30; circ(x + 20, y, 6, '#fff'); circ(x + 30, y - 3, 8, '#fff'); circ(x + 41, y, 6, '#fff'); R(x + 14, y, 34, 6, '#fff'); });
      repeat(cam * 0.1, 160, (x, i) => circ(x + 80, 170, 50 + h1(i) * 14, '#8ab878'));
      repeat(cam * 0.22, 420, (x, i) => {
        const cx = x + 100; R(cx, 104, 130, 48, '#d8c6a0'); R(cx, 104, 130, 2, '#b8a680');
        for (let r = 0; r < 3; r++) for (let a = 0; a < 11; a++) { R(cx + 5 + a * 11.5, 110 + r * 14, 6, 9, '#8a7658'); R(cx + 6 + a * 11.5, 109 + r * 14, 4, 1, '#8a7658'); }
      });
      repeat(cam * 0.45, 70, (x, i) => { if (h1(i + 1) < 0.4) return; const h = 34 + h1(i) * 18; R(x + 30, 152 - h, 6, h, '#2e5a3a'); R(x + 31, 152 - h - 4, 4, 4, '#2e5a3a'); R(x + 28, 152 - h * 0.7, 10, h * 0.6, '#2e5a3a'); });
      repeat(cam * 0.7, 200, (x, i) => { if (h1(i + 9) < 0.5) return; for (const k of [0, 1, 2]) { const hh = [40, 26, 34][k]; R(x + k * 16, 152 - hh, 7, hh, '#eae2d2'); R(x + k * 16 - 1, 152 - hh - 2, 9, 2, '#cfc6b4'); } });
    },
  },
  heian: {
    music: { scale: 'in', root: 62, tempo: 0.23, wave: 'triangle' }, ground: { top: '#9a6a42', fill: '#6a4430', dot: '#523222', edge: '#7a5236' },
    shirt: '#a83a5a', tile: { bg: '#f4ecd8', fg: '#2a1a1a', hi: '#fff', lo: '#c8343c' },
    bg(cam, t) {
      sky(['#2a2350', '#4a3070', '#8a4a80', '#c8688a', '#f0a0a0']);
      circ(250, 40, 11, '#fff4dc');
      repeat(cam * 0.08, 120, (x, i) => tri(x + 60, 150, 70, 34 + h1(i) * 20, '#4a3a6a'));
      repeat(cam * 0.25, 260, (x, i) => pagoda(x + 120, 152, '#2a1e34', '#5a2a3a'));
      repeat(cam * 0.55, 110, (x, i) => sakura(x + 50, 152, t, i));
      for (let k = 0; k < 30; k++) { const x = ((h1(k) * W * 1.4 - t * (12 + h1(k) * 10) + Math.sin(t * 2 + k) * 6) % W + W) % W; const y = (h1(k + 30) * H + t * (10 + h1(k) * 12)) % H; R(x, y, 2, 1, k & 1 ? '#ffc0d4' : '#f490b0'); }
    },
  },
  edo: {
    water: true, waterCol: '#1a4a8a', music: { scale: 'in', root: 57, tempo: 0.26, wave: 'triangle' }, ground: { top: '#7a9a4a', fill: '#4a3a2a', dot: '#3a2a1e', edge: '#5a7a3a' },
    item: 'lantern', shirt: '#3a5a8a',
    bg(cam, t) {
      sky(['#070a1e', '#0c1230', '#141c44', '#1e2a58'], 100);
      starfield(cam * 0.02, t, 90);
      circ(70, 30, 13, '#fff2c8'); circ(66, 27, 3, '#efe0b0');
      const fx = 220 - (cam * 0.02) % 500;
      tri(fx, 100, 80, 56, '#2c3a6a'); tri(fx, 100 - 56 + 16, 23, 16, '#e8eef8');
      repeat(cam * 0.3, 48, (x, i) => {
        const h = 10 + h1(i) * 8; R(x, 100 - h, 42, h, '#121830'); tri(x + 21, 100 - h, 24, 7, '#0c1024');
        if (h1(i + 4) > 0.3) R(x + 8, 100 - h + 3, 4, 3, '#ffcf6a'); if (h1(i + 8) > 0.5) R(x + 26, 100 - h + 3, 4, 3, '#ffcf6a');
        if (h1(i + 2) > 0.7) { R(x + 36, 100 - h - 12, 1, 12, '#3a2a2a'); R(x + 34, 100 - h - 14, 5, 6, '#e8483c'); }
      });
      R(0, 100, W, 80, '#1a3466'); R(0, 100, W, 2, '#284a86');
      for (let k = 0; k < 36; k++) { const x = ((h1(k) * W * 1.5 - cam * (0.8 + h1(k + 3) * 0.6)) % (W * 1.5) + W * 1.5) % (W * 1.5); R(x - 20, 104 + h1(k + 9) * 74, 6 + h1(k) * 12, 1, '#3a64a0'); }
      for (let y = 104; y < 134; y += 3) R(64 + Math.sin(t * 3 + y) * 3, y, 12 - (y - 104) * 0.3, 1, '#c8c08a');
    },
  },
  meiji: {
    music: { scale: 'yo', root: 60, tempo: 0.17 }, ground: { top: '#8a8a8a', fill: '#545454', dot: '#3a3a3a', edge: '#6a6a6a' },
    enemy: 'crow', item: 'kippu', shirt: '#2a3a6a',
    bg(cam, t) {
      sky(['#8a94a4', '#a0a8b6', '#b8bec8', '#cfd0d4']);
      repeat(cam * 0.15, 90, (x, i) => { const h = 34 + h1(i) * 34; R(x, 152 - h, 74, h, '#8a4a3a'); R(x, 152 - h, 74, 2, '#6a3a2a'); for (let r = 0; r < h / 10 - 1; r++) for (let c = 0; c < 6; c++) R(x + 5 + c * 12, 152 - h + 6 + r * 10, 5, 6, h1(i * 9 + r * 6 + c) > 0.4 ? '#e8d090' : '#4a3030'); });
      repeat(cam * 0.25, 340, (x, i) => { const cx = x + 100; R(cx, 74, 22, 78, '#7a5a4a'); tri(cx + 11, 74, 14, 14, '#4a3a3a'); circ(cx + 11, 88, 6, '#f4f0e0'); R(cx + 11, 84, 1, 4, '#1a1a1a'); R(cx + 11, 88, 3, 1, '#1a1a1a'); });
      repeat(cam * 0.3, 150, (x, i) => { const sx = x + 40; R(sx, 60, 8, 92, '#5a3a34'); R(sx - 1, 58, 10, 3, '#3a2a24'); for (let k = 0; k < 5; k++) { const sy = (t * 10 + k * 12) % 60; circ(sx + 4 + sy * 0.5, 54 - sy, 3 + sy / 10, '#d8dade'); } });
      repeat(cam * 0.75, 120, (x, i) => { R(x + 40, 120, 2, 32, '#2a2a2a'); R(x + 37, 116, 8, 5, '#2a2a2a'); R(x + 38, 117, 6, 3, '#ffe08a'); alpha(0.2, () => circ(x + 41, 119, 7, '#ffe08a')); });
    },
  },
  us80: {
    music: { scale: 'minor', root: 57, tempo: 0.15 }, ground: { top: '#ff4ad0', fill: '#1a0628', dot: '#4a1a6a', edge: '#8a2aa0' },
    shirt: '#4af0ff', tile: { bg: '#1a0a2a', fg: '#4af0ff', hi: '#ff4ad0', lo: '#ff4ad0' },
    bg(cam, t) {
      sky(['#12062a', '#2a0a4a', '#5a127a', '#a82a8a', '#ff5a8a', '#ffa04a'], 118);
      starfield(cam * 0.05, t, 60);
      for (let y = -26; y <= 0; y++) { const w = Math.floor(Math.sqrt(26 * 26 - y * y)); const c = y < -16 ? '#ffe04a' : y < -8 ? '#ffa04a' : '#ff5a8a'; if (y > -14 && ((y + 30) % 4 === 0)) continue; R(160 - w, 118 + y, w * 2, 1, c); }
      R(0, 118, W, 62, '#1a0628');
      for (let k = 0; k < 9; k++) { const p = ((k + (t * 0.8) % 1) / 9); const y = 118 + p * p * 62; R(0, y, W, 1, '#ff4ad0'); }
      for (let j = -10; j <= 10; j++) line(160 + j * 6, 118, 160 + j * 46, 180, '#c83ab0');
      repeat(cam * 0.4, 140, (x, i) => { if (h1(i) > 0.6) palm(x + 30, 120, 34, '#12041e', '#12041e'); });
    },
  },
  rocket: {
    vertical: true, music: { scale: 'major', root: 60, tempo: 0.16, wave: 'triangle' },
    ground: { top: '#d8d8e0', fill: '#5a5a6a', dot: '#3a3a48', edge: '#9a9aaa' }, item: 'star', shirt: '#e8e8e8',
    bg(cam, t, p = 0) {
      const A = ['#2a5aa8', '#3a78c8', '#5a98e0', '#8ab8ee', '#f0c890'], B = ['#0a1438', '#14245a', '#24387a', '#3a5aa0', '#5a7ac0'], C = ['#000004', '#02020c', '#060818', '#0a0e26', '#0e1434'];
      sky(p < 0.35 ? A : p < 0.7 ? B : C);
      if (p >= 0.35) starfield(cam * 0.05, t, H * Math.min(1, (p - 0.3) * 2.5));
      const my = 40 + (1 - p) * 140; circ(250, my, 10 + p * 18, '#e8e8f0'); circ(244, my - 4, 3 + p * 3, '#c8c8d4'); circ(258, my + 5, 2 + p * 3, '#c8c8d4');
      const base = 175 + p * 330, rx = 110 - cam * 0.2;
      R(rx - 30, base - 330, 6, 330, '#8a3a2a'); for (let y = base - 330; y < base; y += 14) { line(rx - 30, y, rx - 24, y + 14, '#6a2a1a'); }
      R(rx - 9, base - 300, 18, 300, '#f4f4f4'); R(rx - 9, base - 300, 4, 300, '#d8d8e0');
      for (const by of [60, 140, 220]) R(rx - 9, base - by, 18, 6, '#1a1a1a');
      tri(rx, base - 300, 9, 30, '#f4f4f4'); R(rx - 1, base - 344, 2, 14, '#d8d8e0');
      R(rx - 16, base - 26, 7, 26, '#d8d8e0'); R(rx + 9, base - 26, 7, 26, '#d8d8e0');
      if (p < 0.2) { R(0, base - 10, W, 200, '#3a4a3a'); }
    },
  },
  phone: {
    music: { scale: 'major', root: 62, tempo: 0.15 },
    ground: { top: '#ffd23a', fill: '#2a2a3e', dot: '#1a1a2a', edge: '#c8a028' }, item: 'heart', shirt: '#d8342c',
    bg(cam, t) {
      sky(['#2a1a5a', '#4a2a7a', '#7a3a8a', '#c85a7a', '#f0906a']);
      repeat(cam * 0.1, 70, (x, i) => { const h = 40 + h1(i) * 50; R(x, 180 - h - 30, 50, h + 30, '#3a2a5a'); for (let r = 0; r < h / 8; r++) for (let c = 0; c < 4; c++) if (h1(i * 17 + r * 5 + c) > 0.45) R(x + 5 + c * 11, 180 - h - 26 + r * 8, 5, 4, '#ffd88a'); });
      repeat(cam * 0.3, 230, (x, i) => { const px = x + 80, ph = 80; R(px, 180 - ph - 20, 46, ph + 20, '#1a1a24'); R(px + 3, 180 - ph - 16, 40, ph - 2, h1(i) > 0.5 ? '#4ab8ff' : '#ff8ac8'); R(px + 19, 180 - ph - 19, 8, 2, '#3a3a4a');
        for (let k = 0; k < 3; k++) { R(px + 7, 180 - ph - 10 + k * 16, 22, 9, '#fff'); R(px + 9, 180 - ph - 7 + k * 16, 14, 1, '#aab'); R(px + 9, 180 - ph - 4 + k * 16, 9, 1, '#aab'); } });
      for (let k = 0; k < 7; k++) { const x = ((h1(k) * W * 1.6 - cam * 0.5 + t * 8) % (W + 40) + W + 40) % (W + 40) - 20, y = 20 + h1(k + 7) * 70 + Math.sin(t * 2 + k) * 3;
        R(x, y, 20, 9, '#ffffff'); R(x + 3, y + 9, 3, 2, '#ffffff'); for (let d = 0; d < 3; d++) if (Math.floor(t * 3 + k) % 4 > d) R(x + 5 + d * 4, y + 4, 2, 2, '#7a7a8a'); }
    },
  },
  world: {
    music: { scale: 'yo', root: 62, tempo: 0.17, wave: 'triangle' },
    ground: { top: '#e8d8a0', fill: '#9a6a44', dot: '#7a4a30', edge: '#c8a870' }, item: 'star', shirt: '#2a2a3a',
    bg(cam, t) {
      sky(['#3a88d8', '#5aa0e2', '#86bcec', '#b8d8f4', '#e8f0f8']);
      circ(270, 30, 11, '#fff8d8');
      repeat(cam * 0.05 + t * 5, 170, (x, i) => { const y = 20 + h1(i) * 34; circ(x + 20, y, 6, '#fff'); circ(x + 31, y - 3, 8, '#fff'); circ(x + 42, y, 6, '#fff'); R(x + 14, y, 34, 6, '#fff'); });
      { const ax = ((t * 30) % (W + 60)) - 30; R(ax, 46, 16, 3, '#f4f4f4'); R(ax + 5, 42, 4, 11, '#e0e0e8'); R(ax, 44, 2, 3, '#d8342c'); }
      repeat(cam * 0.15, 600, (x, i) => {
        // Teotihuacan
        for (let k = 0; k < 5; k++) R(x + 40 + k * 8, 140 - (k + 1) * 9, 110 - k * 16, 9, k & 1 ? '#a88a5a' : '#b89a6a');
        // Polish castle
        const cx = x + 240; R(cx, 96, 90, 50, '#a84a3a'); for (let k = 0; k < 9; k++) R(cx + k * 10, 92, 6, 4, '#a84a3a'); R(cx + 10, 76, 16, 70, '#9a3a2a'); tri(cx + 18, 76, 10, 16, '#5a3a3a'); R(cx + 64, 70, 16, 76, '#9a3a2a'); tri(cx + 72, 70, 10, 18, '#5a3a3a');
        for (let k = 0; k < 4; k++) R(cx + 32 + k * 9, 110, 4, 6, '#3a2a2a');
        // Jamaica beach
        R(x + 380, 132, 200, 14, '#3a8ac8'); R(x + 380, 130, 200, 2, '#8ad0f0'); palm(x + 420, 140, 34, '#2e7a3a', '#7a5a3a'); palm(x + 520, 140, 28, '#2e7a3a', '#7a5a3a');
      });
      R(0, 146, W, 40, '#8ab8a0'); for (let k = 0; k < 40; k++) R(((h1(k) * W * 2 - cam * 0.15) % W + W) % W, 148 + h1(k + 40) * 30, 3, 1, '#7aa890');
    },
  },
  route66: {
    music: { scale: 'major', root: 62, tempo: 0.14 },
    bg(cam, t) {
      sky(['#3a80d8', '#5a98e2', '#86b6ec', '#b8d4f0', '#f0d8a8'], 140);
      circ(270, 30, 12, '#fff8d8');
      repeat(cam * 0.08, 210, (x, i) => { const w = 60 + h1(i) * 50, h = 26 + h1(i + 1) * 24, mx = x + 60; R(mx, 140 - h, w, h, '#c46a3a'); tri(mx, 140, 12, h, '#c46a3a'); tri(mx + w, 140, 12, h, '#a8522a'); R(mx, 140 - h, w, 3, '#d88050'); });
      repeat(cam * 0.4, 80, (x, i) => { if (h1(i) < 0.5) return; const cx = x + 30, h = 16 + h1(i + 2) * 10; R(cx, 140 - h, 4, h, '#3a7a3a'); R(cx - 5, 140 - h + 6, 3, 6, '#3a7a3a'); R(cx - 5, 140 - h + 10, 5, 2, '#3a7a3a'); R(cx + 6, 140 - h + 3, 3, 6, '#3a7a3a'); R(cx + 4, 140 - h + 7, 4, 2, '#3a7a3a'); });
      repeat(cam * 0.8, 110, (x, i) => { R(x + 50, 96, 2, 44, '#5a4a3a'); R(x + 44, 99, 14, 2, '#5a4a3a'); line(x + 51, 99, x + 161, 99, '#3a3a3a'); });
      repeat(cam * 0.9, 460, (x, i) => route66(x + 200, 140));
      R(0, 140, W, 40, '#34343e'); R(0, 141, W, 1, '#d8d8d8'); R(0, 177, W, 1, '#d8d8d8');
      repeat(cam, 44, x => R(x, 159, 22, 2, '#f2c14e'));
    },
  },
};

// ---------------------------------------------------------------- items / enemies / player
const PAL = { y: '#ffe066', o: '#f0a020', b: '#6ab4e8', B: '#3a7ab8', k: '#1a1a1a', g: '#f4c430', d: '#b8862a', w: '#fff8d0', c: '#f4ecd0', r: '#c8343c' };
const MAPS = {
  star: ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '..yoy..', '.yy.yy.', 'y.....y'],
  fish: ['..bbbb..b', '.bbbbbbbb', 'bkbbbBbb.', '.BBBBBBBb', '..BBBB..b'],
  coin: ['.ggg.', 'gwggd', 'ggdgd', 'gggdd', '.ddd.'],
  kippu: ['cccccccccc', 'crrrrrrrrc', 'cccccccccc', 'ckkckkkckc', 'cccccccccc'],
  lantern: ['.kkk.', 'rrrrr', 'rwrrr', 'rrrrr', 'rrrrr', '.kkk.', '..y..'],
  heart: ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'],
};
function drawItem(kind, x, y, t) {
  const m = MAPS[kind] || MAPS.star; const bob = Math.round(Math.sin(t * 4 + x * 0.1) * 1.5);
  if (Math.sin(t * 5 + x) > 0.85) R(x - 1, y - 6 + bob, 1, 1, '#fff');
  drawMap(m, x - (m[0].length >> 1), y - (m.length >> 1) + bob, PAL);
}
function drawEnemy(kind, x, by, t, face) {
  const f = Math.floor(t * 6) % 2;
  if (kind === 'snowball') { const r = 5; circ(x + 5, by - r, r, '#f4faff'); R(x + 6, by - 3, 3, 2, '#b8d0e8'); R(x + (face > 0 ? 6 : 2), by - 7, 1, 2, '#1a1a1a'); R(x + (face > 0 ? 8 : 4), by - 7, 1, 2, '#1a1a1a'); return; }
  if (kind === 'soldier') {
    R(x + 2 + f, by - 4, 2, 4, '#5a3a2a'); R(x + 6 - f, by - 4, 2, 4, '#5a3a2a');
    R(x + 1, by - 11, 8, 7, '#b83030'); R(x + 2, by - 16, 6, 5, '#f2c29a'); R(x + 1, by - 17, 8, 2, '#909aa8'); R(x + 3, by - 20, 4, 3, '#d83030');
    R(x + (face > 0 ? 6 : 3), by - 14, 1, 1, '#1a1a1a'); R(x + (face > 0 ? 8 : -1), by - 12, 3, 8, '#d8a830'); return;
  }
  if (kind === 'crow') { R(x + 3, by - 3, 1, 3, '#d8a830'); R(x + 6, by - 3, 1, 3, '#d8a830'); circ(x + 5, by - 7, 4, '#1a1a24'); R(x + (face > 0 ? 6 : 1), by - 12, 4, 4, '#1a1a24'); R(x + (face > 0 ? 10 : -1), by - 10, 2, 1, '#e8a830'); R(x + (face > 0 ? 8 : 2), by - 11, 1, 1, '#fff'); R(x + (face > 0 ? 0 : 8), by - 9 - f, 3, 2, '#2a2a34'); return; }
  circ(x + 5, by - 5, 5, '#8a4ac8'); R(x + 3, by - 7, 1, 2, '#fff'); R(x + 7, by - 7, 1, 2, '#fff');
}
const ENEMY_H = { snowball: 10, soldier: 18, crow: 13 };

function bodyDims(a) { const legH = [2, 3, 5, 6][a], bodyH = [4, 5, 6, 7][a]; return { legH, bodyH, total: legH + bodyH + 6 }; }
function newPlayer(age) { const d = bodyDims(age); return { x: 30, y: 100, w: 6, h: d.total, vx: 0, vy: 0, face: 1, onGround: false, at: 0, inv: 0, jbuf: 0, coy: 0, age, on: null, air: 1, noCut: 0, bh: d.total, trail: [], fcd: 0 }; }
function drawPerson(sx, by, face, frame, age, shirt, opts = {}) {
  const { legH, bodyH } = bodyDims(age); const skin = '#f2c29a', hair = opts.hair || '#2a1a14';
  const lk = opts.look || null, o = lk && lk.outfit;
  shirt = (o && OUTFIT_SHIRT[o]) || shirt; const pants = (o && OUTFIT_PANTS[o]) || '#2a3a6a';
  sx = Math.round(sx); by = Math.round(by);
  const sw = frame === 1 ? 1 : frame === 3 ? -1 : 0, f = face > 0;
  const top = by - legH - bodyH;
  if (lk && lk.back) drawBack(lk.back, f ? sx - 2 : sx + 7, top, bodyH, opts.flame);
  R(sx + 2 + sw, by - legH, 2, legH, pants); R(sx + 4 - sw, by - legH, 2, legH, pants);
  R(sx + 1 + sw, by - 1, 3, 1, '#141414'); R(sx + 4 - sw, by - 1, 3, 1, '#141414');
  R(sx + 1, top, 6, bodyH, shirt);
  R(sx, top + 1 + (sw > 0 ? 1 : 0), 1, bodyH - 2, skin); R(sx + 7, top + 1 + (sw < 0 ? 1 : 0), 1, bodyH - 2, skin);
  const hy = top - 6;
  R(sx + 1, hy, 6, 6, skin); R(sx + 1, hy, 6, 2, hair);
  if (f) R(sx + 1, hy, 1, 4, hair); else R(sx + 6, hy, 1, 4, hair);
  R(f ? sx + 5 : sx + 2, hy + 3, 1, 1, '#1a1a1a');
  if (o) drawOutfit(o, sx, hy, top, bodyH, f);
  if (opts.hat) { R(sx, hy - 1, 8, 2, opts.hat); R(sx + 1, hy - 3, 6, 2, opts.hat); R(sx + 3, hy - 2, 2, 1, '#f2c14e'); }
  if (lk && lk.hold) drawHold(lk.hold, f ? sx + 7 : sx - 1, top + bodyH - 3, f, by + (opts.rideH || 0), opts.t || 0);
}
function drawPlayer(P, cam, shirt, camY = 0) {
  if (P.inv > 0 && Math.floor(G.t * 16) % 2) return;
  const r = LOOK.ride, rh = RIDE_H[r] || 0, sx = P.x - 1 - cam, by = P.y + P.h - camY, moving = Math.abs(P.vx) > 5;
  const frame = r ? 0 : !P.onGround && !P.wet ? 1 : moving ? Math.floor(P.at) % 4 : 0;
  if (r === 'pony' || r === 'bike') drawRide(r, sx, by, P.face, P.at, moving);
  drawPerson(sx, by - rh, P.face, frame, P.age, shirt, { look: LOOK, t: P.at, rideH: rh, flame: !P.onGround && LOOK.back === 'rocket' && P.vy < 0 });
  if (r === 'car') drawRide(r, sx, by, P.face, P.at, moving);
  drawGun(P, sx, by - rh);
}

// ---------------------------------------------------------------- platform physics
function physStep(P, plats, dt, o = {}) {
  const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0); const MAX = (o.speed || 90) * (P.wet ? 0.7 : 1);
  if (dir) { P.vx += dir * 720 * dt; P.face = dir; } else { const d = 900 * dt; P.vx = Math.abs(P.vx) <= d ? 0 : P.vx - Math.sign(P.vx) * d; }
  P.vx = clamp(P.vx, -MAX, MAX);
  if (o.jump !== false && hit('a')) P.jbuf = 0.13;
  P.jbuf -= dt; P.coy = P.onGround ? 0.09 : P.coy - dt;
  const wet = o.wet ? o.wet(P) : null; P.wet = !!wet;
  if (wet) {
    if (P.jbuf > 0) { P.jbuf = 0; const atTop = P.y + P.h * 0.5 < wet.y + 6; P.vy = atTop ? -255 : -125; P.noCut = 0.3; sfx.jump(); burst(P.x + 3, P.y + 2, 4, ['#cfefff', '#fff'], 20, 0.7, -40); }
    P.coy = 0; P.air = 1;
  }
  if (P.jbuf > 0 && P.coy > 0) { P.vy = -(o.jumpV || 248); P.coy = 0; P.jbuf = 0; P.onGround = false; sfx.jump(); }
  else if (P.jbuf > 0 && o.dbl && P.air > 0 && !P.onGround && P.coy <= 0) { P.vy = -215; P.air--; P.jbuf = 0; P.noCut = 0; tone(520, 0.12, 'square', 0.04, 400); burst(P.x + 3, P.y + P.h, 8, ['#fff', '#cfe8ff', '#f2c14e'], 45, 0.35, 0); }
  if (P.noCut > 0) P.noCut -= dt;
  if (!keys.a && P.vy < -90 && P.noCut <= 0) P.vy = -90;
  P.vy = Math.min(P.vy + (wet ? 300 : 720) * dt, wet ? 50 : 330);
  const px = P.x; P.x += P.vx * dt;
  for (const p of plats) {
    if (!p.ground) continue;
    if (P.x < p.x + p.w && P.x + P.w > p.x && P.y + P.h > p.y + 3 && P.y < p.y + p.h) { P.x = (px + P.w <= p.x + 1) ? p.x - P.w : p.x + p.w; P.vx = 0; }
  }
  const pb = P.y + P.h; P.y += P.vy * dt; P.onGround = false;
  if (P.vy >= 0) for (const p of plats) {
    if (P.x + P.w > p.x + 1 && P.x < p.x + p.w - 1 && pb <= p.y + 1 && P.y + P.h >= p.y) { P.y = p.y - P.h; P.vy = 0; P.onGround = true; P.on = p; break; }
  }
  if (P.onGround) P.air = o.airMax || 1;
  if (P.onGround && Math.abs(P.vx) > 5) P.at += dt * Math.abs(P.vx) / 9;
  if (P.inv > 0) P.inv -= dt;
}
function drawPlats(plats, cam, camY, g, LH) {
  for (const p of plats) {
    const x = Math.round(p.x - cam), y = Math.round(p.y - camY); if (x > W || x + p.w < 0) continue;
    const h = p.ground ? LH - p.y : p.h; if (y > H || y + h < 0) continue;
    const seed = p.mv ? p.mv.x0 : p.x;
    R(x, y, p.w, h, g.fill); R(x, y, p.w, 2, g.top); R(x, y + 2, p.w, 1, g.edge);
    for (let k = 2; k < p.w - 2; k += 6) { const hx = h1(k * 13 + seed); if (hx > 0.45) R(x + k, y + 4 + Math.floor(hx * 97) % Math.max(1, Math.min(h, 60) - 5), 2, 1, g.dot); }
    if (!p.ground) { R(x, y + h - 1, p.w, 1, g.dot); if (p.mv) { R(x + 2, y + h, 2, 1, g.edge); R(x + p.w - 4, y + h, 2, 1, g.edge); } }
  }
}

// ---------------------------------------------------------------- photos (cache + small thumbnails for the canvas)
const PHOTO = {};
function photoImg(src) {
  if (!src) return null;
  if (!PHOTO[src]) { const o = { ok: false, img: new Image(), th: {} }; o.img.onload = () => o.ok = true; o.img.src = src; PHOTO[src] = o; }
  return PHOTO[src];
}
S.stations.forEach(st => (st.photos || []).forEach(p => photoImg(p.src)));
function thumb(src, w, h) {
  const o = photoImg(src); if (!o || !o.ok) return null;
  const k = w + 'x' + h; if (o.th[k]) return o.th[k];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const iw = o.img.naturalWidth, ih = o.img.naturalHeight, s = Math.min(iw / w, ih / h);
  g.drawImage(o.img, (iw - w * s) / 2, (ih - h * s) / 2, w * s, h * s, 0, 0, w, h);
  return (o.th[k] = c);
}
function drawPhotoSprite(src, x, y, t, big) {
  const bob = Math.round(Math.sin(t * 3 + x * 0.05) * 1.5); y += bob;
  alpha(0.25 + Math.sin(t * 5 + x) * 0.12, () => circ(x, y, big ? 12 : 10, '#fff6c0'));
  R(x - 6, y - 7, 13, 15, '#f4f1e8'); R(x - 6, y + 7, 13, 1, '#b8b0a0');
  const th = thumb(src, 11, 10); if (th) ctx.drawImage(th, Math.round(x - 5), Math.round(y - 6)); else R(x - 5, y - 6, 11, 10, '#4a4a5a');
  if (Math.sin(t * 6 + x) > 0.8) { R(x + 6, y - 9, 1, 3, '#fff'); R(x + 5, y - 8, 3, 1, '#fff'); }
}

// ---------------------------------------------------------------- world generator (big 2D level)
function makeWorld(th, nPhotos, seed, waterAt) {
  const r = mulberry32(seed);
  const plats = [], springs = [], spots = [], water = [];
  let Lw, LH, gate;
  if (th.vertical) {
    // tall launch tower: climb up to the gate at the top
    Lw = 420; LH = th.vh || 960; const GY = LH - 30;
    plats.push({ x: 0, y: GY, w: Lw, h: 30, ground: true });
    springs.push({ x: 300, y: GY, c: 0 });
    const cols = [40, 150, 260]; let ci = 0, dir = 1, k = 0;
    for (let y = GY - 34; y > 130; y -= 34, k++) {
      ci += dir; if (ci <= 0 || ci >= 2) dir = -dir;
      const x = cols[ci] + (r() * 16 - 8) | 0, w = 70 + (r() * 14 | 0);
      const p = { x, y, w, h: 6 };
      if (k % 7 === 5) p.mv = { x0: 40, x1: Lw - 40 - w, sp: 0.7 + r() * 0.4, ph: r() * 6 };
      plats.push(p);
      if (k % 4 === 2) spots.push({ x: x + w / 2, y: y - 12, high: true });
      else if (r() < 0.5) spots.push({ x: x + w / 2, y: y - 12 });
    }
    const top = { x: 0, y: 110, w: Lw, h: 8, end: true }; plats.push(top);
    gate = { x: Lw / 2 - 16, y: top.y };
    return { w: Lw, h: LH, plats, springs, spots, gate, water, gy: GY, start: { x: 40, y: GY } };
  }
  LH = th.water ? 386 : 320; const GY = th.water ? LH - 100 : LH - 34;
  const fl = !!th.floating;
  const ground = (x, w, y = GY) => plats.push(fl ? { x, y: y + 4, w, h: 8 } : { x, y, w, h: LH - y, ground: true });
  ground(0, 200); let x = 200;
  const KINDS = ['tower', 'spring', 'mover', 'hill', 'float', 'tower', 'spring', 'cave'];
  const nSec = Math.max(5, nPhotos * 2 + 2);
  let order = []; while (order.length < nSec) { const bag = KINDS.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } order = order.concat(bag); }
  order = order.slice(0, nSec);
  if (th.water) order.splice(Math.min(nSec, Math.round(nSec * (waterAt == null ? 0.55 : waterAt))), 0, 'water');
  for (let s = 0; s < order.length; s++) {
    const k = order[s]; const SW = k === 'water' ? 300 : 250;
    if (k === 'tower') {
      ground(x, SW);
      const steps = [[30, 34, 44], [86, 68, 40], [140, 102, 44], [70, 140, 50]];
      for (const [dx, dy, w] of steps) plats.push({ x: x + dx, y: GY - dy, w, h: 6 });
      spots.push({ x: x + 95, y: GY - 152, high: true });
      spots.push({ x: x + 200, y: GY - 12 });
    } else if (k === 'spring') {
      ground(x, SW); springs.push({ x: x + 50, y: fl ? GY + 4 : GY, c: 0 });
      plats.push({ x: x + 100, y: GY - 122, w: 80, h: 8 });
      plats.push({ x: x + 192, y: GY - 62, w: 40, h: 6 });
      spots.push({ x: x + 140, y: GY - 134, high: true });
    } else if (k === 'mover') {
      ground(x, 60); const gx = x + 60, gw = 130;
      plats.push({ x: gx + 6, y: GY - 10, w: 38, h: 6, mv: { x0: gx + 4, x1: gx + gw - 42, sp: 0.9, ph: r() * 6 } });
      plats.push({ x: gx + 40, y: GY - 54, w: 50, h: 6 });
      ground(gx + gw, SW - 60 - gw);
      spots.push({ x: gx + 65, y: GY - 66, high: true });
    } else if (k === 'hill') {
      ground(x, 50);
      if (fl) plats.push({ x: x + 50, y: GY - 36, w: 100, h: 8 }); else plats.push({ x: x + 50, y: GY - 36, w: 100, h: LH - GY + 36, ground: true });
      if (fl) plats.push({ x: x + 150, y: GY - 70, w: 46, h: 8 }); else plats.push({ x: x + 150, y: GY - 70, w: 46, h: LH - GY + 70, ground: true });
      plats.push({ x: x + 90, y: GY - 110, w: 40, h: 6 });
      ground(x + 196, SW - 196);
      spots.push({ x: x + 110, y: GY - 122, high: true });
      spots.push({ x: x + 70, y: GY - 48 });
    } else if (k === 'float') {
      ground(x, 40);
      plats.push({ x: x + 62, y: GY - 22, w: 34, h: 6 });
      plats.push({ x: x + 112, y: GY - 58, w: 34, h: 6 });
      plats.push({ x: x + 162, y: GY - 30, w: 34, h: 6 });
      ground(x + 210, SW - 210);
      spots.push({ x: x + 129, y: GY - 70, high: true });
    } else if (k === 'water') { // a river / lake you can dive into and swim
      ground(x, 40); const floor = GY + 62;
      plats.push({ x: x + 40, y: floor, w: SW - 80, h: LH - floor, ground: true });
      ground(x + SW - 40, 40);
      water.push({ x: x + 40, y: GY + 6, w: SW - 80, h: floor - GY - 6 });
      plats.push({ x: x + 120, y: GY + 34, w: 30, h: 6 });
      spots.push({ x: x + SW / 2 + 30, y: floor - 12, tag: 'underwater' });
      spots.push({ x: x + 90, y: GY + 2, tag: 'surface' });
    } else { // cave: a low ceiling path with a secret ledge
      ground(x, SW);
      plats.push({ x: x + 40, y: GY - 46, w: 170, h: 8 });
      plats.push({ x: x + 110, y: GY - 100, w: 44, h: 6 });
      spots.push({ x: x + 125, y: GY - 12 });
      spots.push({ x: x + 132, y: GY - 112, high: true });
    }
    x += SW;
  }
  ground(x, 240); const endP = plats[plats.length - 1]; endP.end = true;
  Lw = x + 240; gate = { x: Lw - 90, y: endP.y };
  return { w: Lw, h: LH, plats, springs, spots, gate, water, gy: GY, start: { x: 30, y: plats[0].y } };
}

// ================================================================ EXPLORE MODE
// ================================================================ PIBBLE, PUPPIES, BUDDIES (pixel maps)
function drawMapF(map, x, y, pal, flip, s = 1) {
  x = Math.round(x); y = Math.round(y); const w = map[0].length;
  for (let r = 0; r < map.length; r++) { const row = map[r]; for (let c = 0; c < row.length; c++) { const ch = row[c]; if (ch !== '.' && ch !== ' ') { ctx.fillStyle = pal[ch]; ctx.fillRect(x + (flip ? w - 1 - c : c) * s, y + r * s, s, s); } } }
}
const PIB = [
  '..........ss.ss.',
  '.........swwswws',
  '........wwwwwwww',
  '........wwkwwwwn',
  '..s.....wwwwwwww',
  '..sw....wwkppppk',
  '...wwwwwwwwkkkk.',
  '..wwwwwwwwwwww..',
  '..wwwwwwwwwwsw..',
  '..ww.ww....ww.ww',
  '..ww.ww....ww.ww',
];
const PIB_RUN = ['..ww..ww...ww..w', '.ww....ww..ww..w'];
const PIB_PAL = { w: '#f6f1ea', s: '#e0c8c0', k: '#1a1a1a', n: '#3a2a2a', p: '#f07890' };
const PIB_GL1 = { w: '#4af0ff', s: '#4af0ff', k: '#4af0ff', n: '#4af0ff', p: '#4af0ff' };
const PIB_GL2 = { w: '#ff4ad0', s: '#ff4ad0', k: '#ff4ad0', n: '#ff4ad0', p: '#ff4ad0' };
// Pibble is drawn in high resolution on a layer above the pixel world: a hologram from the real world.
const HK = 4; // hi-res pixels per game pixel
const hiCv = $('hi'), hctx = hiCv.getContext('2d');
const pibCv = document.createElement('canvas'), pctx = pibCv.getContext('2d');
function paintPibble(g, t, mouthOpen) {
  // a cream French bulldog puppy in a green knit sweater, in a 100×100 box, facing you
  const E = (x, y, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); };
  const wag = Math.sin(t * 9) * 4;
  // paws waving
  E(20, 62 - wag * 0.5, 7, 6, '#f1e6da'); E(80, 62 + wag * 0.5, 7, 6, '#f1e6da'); E(20, 60 - wag * 0.5, 3, 2.2, '#e8a7a7'); E(80, 60 + wag * 0.5, 3, 2.2, '#e8a7a7');
  // pink belly + sweater
  E(50, 92, 17, 7, '#f2c3c3');
  const sw = g.createLinearGradient(0, 60, 0, 92); sw.addColorStop(0, '#6cc44a'); sw.addColorStop(1, '#4a9e30');
  g.fillStyle = sw; g.beginPath(); g.ellipse(50, 77, 31, 17, 0, 0, Math.PI * 2); g.fill();
  E(26, 70, 10, 8, '#62b840', -0.5); E(74, 70, 10, 8, '#62b840', 0.5);
  g.strokeStyle = 'rgba(40,90,25,0.55)'; g.lineWidth = 1;
  for (let x = 24; x <= 76; x += 4) { g.beginPath(); for (let y = 62; y < 92; y += 3) { g.moveTo(x - 1, y); g.lineTo(x + 1, y + 2); g.lineTo(x - 1, y + 3); } g.stroke(); }
  E(50, 62, 22, 5, '#58ac38');
  // ears (big bat ears, pink inside)
  for (const sd of [-1, 1]) {
    g.fillStyle = '#efe5d8'; g.beginPath(); g.moveTo(50 + sd * 12, 24); g.quadraticCurveTo(50 + sd * 36, -6, 50 + sd * 38, 8); g.quadraticCurveTo(50 + sd * 40, 26, 50 + sd * 26, 34); g.closePath(); g.fill();
    g.fillStyle = '#e9a3a6'; g.beginPath(); g.moveTo(50 + sd * 17, 25); g.quadraticCurveTo(50 + sd * 33, 3, 50 + sd * 34, 11); g.quadraticCurveTo(50 + sd * 35, 24, 50 + sd * 26, 30); g.closePath(); g.fill();
  }
  // head
  const hd = g.createRadialGradient(44, 30, 4, 50, 40, 34); hd.addColorStop(0, '#fbf6ee'); hd.addColorStop(0.7, '#efe4d6'); hd.addColorStop(1, '#d8c8b6');
  g.fillStyle = hd; g.beginPath(); g.ellipse(50, 40, 29, 25, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(160,140,120,0.35)'; g.lineWidth = 0.8;
  for (const dy of [0, 3]) { g.beginPath(); g.moveTo(42, 24 + dy); g.quadraticCurveTo(50, 21 + dy, 58, 24 + dy); g.stroke(); }
  // grey muzzle
  const mz = g.createRadialGradient(50, 50, 2, 50, 52, 16); mz.addColorStop(0, '#a99b95'); mz.addColorStop(1, '#c7b8ae');
  g.fillStyle = mz; g.beginPath(); g.ellipse(50, 52, 15, 11, 0, 0, Math.PI * 2); g.fill();
  // open happy mouth
  const mo = mouthOpen == null ? 1 : mouthOpen;
  E(50, 57, 8, 2 + 5 * mo, '#7a2a36'); E(50, 59 + 1.5 * mo, 5.5, 1 + 2.8 * mo, '#f08ea0');
  // nose
  E(50, 46, 6, 3.8, '#5a4446'); E(48, 45, 1.6, 0.9, 'rgba(255,255,255,0.5)');
  // eyes
  for (const ex of [37, 63]) { E(ex, 38, 5.2, 5.6, '#1d181c'); E(ex - 1.6, 36, 1.8, 1.8, '#ffffff'); E(ex + 1.5, 39.5, 0.8, 0.8, 'rgba(255,255,255,0.7)'); }
}
// the real Pibble: a cutout of the photo, shown as a hologram
const pibImg = new Image(); pibImg.src = 'img/pibble.png';
const PIB_ASP = 217 / 317;
function pibBox(x, y, s) { const w = 24 * s, h = w * PIB_ASP; return { w, h, left: x + 8 * s - w / 2, top: y + 11 * s - h }; }
function drawPibble(x, y, face, t, s = 1, run = false, mouthOpen) {
  const onMain = ctx === mainCtx, k = onMain ? HK : 1, g = onMain ? hctx : ctx;
  const b = pibBox(x, y, s); const bob = run ? -Math.abs(Math.sin(t * 10)) * 2 : 0;
  const pw = Math.max(8, Math.round(b.w * k)), ph = Math.max(6, Math.round(b.h * k));
  if (pibCv.width !== pw || pibCv.height !== ph) { pibCv.width = pw; pibCv.height = ph; }
  pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.clearRect(0, 0, pw, ph);
  if (pibImg.complete && pibImg.naturalWidth) {
    pctx.save(); pctx.translate(pw / 2, ph); pctx.rotate(Math.sin(t * 2.2) * 0.05); pctx.imageSmoothingEnabled = true; pctx.imageSmoothingQuality = 'high';
    pctx.drawImage(pibImg, -pw / 2, -ph, pw, ph); pctx.restore();
  } else { pctx.save(); pctx.scale(pw / 100, ph / 100); paintPibble(pctx, t, mouthOpen); pctx.restore(); }
  // digitized: scanlines + a cyan tint
  pctx.globalCompositeOperation = 'destination-out'; pctx.fillStyle = 'rgba(0,0,0,0.18)';
  const step = Math.max(1, Math.round(ph / 45)); for (let r = Math.floor(t * 30) % (step * 2); r < ph; r += step * 2) pctx.fillRect(0, r, pw, step);
  pctx.globalCompositeOperation = 'source-atop'; pctx.fillStyle = 'rgba(80,220,255,0.10)'; pctx.fillRect(0, 0, pw, ph);
  pctx.globalCompositeOperation = 'source-over';
  const dx = b.left * k, dy = (b.top + bob) * k;
  g.save(); g.globalAlpha = (onMain ? ctx.globalAlpha : g.globalAlpha) * 0.95;
  if (face < 0) { g.translate(dx + pw, 0); g.scale(-1, 1); } else g.translate(dx, 0);
  g.shadowColor = 'rgba(74,240,255,0.8)'; g.shadowBlur = Math.max(2, pw * 0.05);
  const glitch = Math.sin(t * 1.7) > 0.93 || Math.sin(t * 7.3) > 0.985;
  if (!glitch) g.drawImage(pibCv, 0, dy);
  else { const n = 7; for (let i = 0; i < n; i++) { const sy = i * ph / n, off = (h1(i + Math.floor(t * 20)) - 0.5) * pw * 0.12; g.drawImage(pibCv, 0, sy, pw, ph / n, off, dy + sy, pw, ph / n); } }
  g.restore();
}
function pibMouth(x, y, s) { const b = pibBox(x, y, s); return { x: b.left + 0.43 * b.w, y: b.top + 0.53 * b.h }; }
const PUP = [
  ['......e.e.', '......ckck', 'c.ccccccc.', '.ccccccc..', '.c.c..c.c.'],
  ['......e.e.', '......ckck', '.cccccccp.', 'cccccccc..', 'c..c.c..c.'],
];
const PUP_COLS = [{ c: '#b07040', e: '#6a3a1a' }, { c: '#d8a868', e: '#9a6a3a' }, { c: '#eee6d8', e: '#b8a890' }, { c: '#4a3a34', e: '#2a1e1a' }, { c: '#c88a50', e: '#f4ece0' }];
function drawPuppy(x, by, face, t, col, s = 1) {
  const f = ((Math.floor(t * 12 + x * 0.3) % 2) + 2) % 2;
  drawMapF(PUP[f], x, by - 5 * s, { c: col.c, e: col.e, k: '#1a1a1a', p: '#f07890' }, face < 0, s);
}
const BUDDY = {
  duck: ['....yy..', '...ykyo.', 'y..yyy..', 'yyyyyy..', '.yyyyy..', '..o.o...'],
  chick: ['.yy..', 'ykyo.', 'yyy..', '.yy..', '.o.o.'],
  bunny: ['.w.w..', '.w.w..', '.www..', '.wkw..', 'wwwww.', 'wwwwww', '.w..w.'],
};
const BUDDY_PAL = { y: '#f8e050', o: '#f09020', k: '#1a1a1a', w: '#f4f4f4' };
function drawBuddy(kind, x, by, t, face) {
  if (kind === 'fish') { const m = MAPS.fish; drawMapF(m, x, by - 14 + Math.sin(t * 3) * 2, PAL, face < 0); return; }
  const m = BUDDY[kind]; if (!m) return; const hop = kind === 'bunny' ? Math.abs(Math.sin(t * 6)) * 3 : 0;
  drawMapF(m, x, by - m.length - hop, BUDDY_PAL, face < 0);
}

// ================================================================ LOOK — everything you've become
let LOOK = { outfit: null, ride: null, hold: null, back: null, fx: null, buddies: [] };
function resetLook() { LOOK = { outfit: null, ride: null, hold: null, back: null, fx: null, buddies: [] }; }
// every new photo ends the ride (the toy car lasts "until the next picture") unless it says keepRide
function applyLook(L) {
  L = L || {};
  if (!L.keepRide) { LOOK.ride = L.ride || null; LOOK.fx = L.fx || null; } else if (L.fx) LOOK.fx = L.fx;
  for (const k of ['outfit', 'hold', 'back']) if (L[k]) LOOK[k] = L[k];
  if (L.buddy && !LOOK.buddies.includes(L.buddy)) LOOK.buddies.push(L.buddy);
}
const RIDE_H = { car: 4, bike: 5, pony: 8 };
function rideOpts() {
  const r = LOOK.ride;
  return { speed: r === 'car' ? 135 : r === 'bike' ? 125 : r === 'pony' ? 115 : 90, jumpV: r === 'pony' ? 290 : 248, airMax: LOOK.back === 'rocket' ? 2 : 1 };
}
function fitRide(P) { const want = P.bh + (RIDE_H[LOOK.ride] || 0); if (P.h !== want) { P.y -= want - P.h; P.h = want; } }
function trailPush(P) { P.trail.push({ x: P.x, y: P.y + P.h, f: P.face }); if (P.trail.length > 160) P.trail.shift(); }
function drawCompanions(P, cam, camY, t, pibble = true) {
  const tr = P.trail; if (!tr.length) return;
  LOOK.buddies.forEach((b, k) => { const pt = tr[Math.max(0, tr.length - 1 - (k + 1) * 11)]; drawBuddy(b, pt.x - cam - pt.f * 3, pt.y - camY, t + k, pt.f); });
  if (pibble) { const pt = tr[Math.max(0, tr.length - 1 - 14)]; drawPibble(pt.x - cam - pt.f * 16, pt.y - camY - 30 + Math.sin(t * 2.5) * 2, P.face, t); }
}

const OUTFIT_SHIRT = { gown: '#f6f4ec', santa: '#c8303a', polish: '#f6f6f6', bear: '#e8b030', kungfu: '#1e1e1e', flatcap: '#f2f2ee', knight: '#8a8a96' };
const OUTFIT_PANTS = { gown: '#f6f4ec', kungfu: '#1e1e1e', bear: '#d8a028', flatcap: '#4a4a54' };
function drawOutfit(o, sx, hy, top, bodyH, f) {
  switch (o) {
    case 'santa': R(sx, hy - 1, 8, 2, '#fff'); R(sx + 1, hy - 3, 6, 2, '#c8303a'); R(f ? sx - 1 : sx + 6, hy - 4, 3, 2, '#c8303a'); R(f ? sx - 2 : sx + 9, hy - 3, 2, 2, '#fff'); break;
    case 'polish': R(sx + 1, top + (bodyH >> 1), 6, bodyH - (bodyH >> 1), '#d8303a'); break;
    case 'bear': R(sx, hy - 2, 2, 2, '#e8b030'); R(sx + 6, hy - 2, 2, 2, '#e8b030'); R(sx + 1, hy, 6, 1, '#e8b030'); break;
    case 'sombrero': R(sx - 3, hy, 14, 1, '#c89a40'); R(sx + 1, hy - 3, 6, 3, '#c89a40'); R(sx + 1, hy - 1, 6, 1, '#c8343c'); break;
    case 'sunhat': R(sx - 2, hy, 12, 1, '#d8c08a'); R(sx + 1, hy - 2, 6, 2, '#d8c08a'); break;
    case 'straw': R(sx - 2, hy, 12, 1, '#e8d070'); R(sx + 1, hy - 2, 6, 2, '#e8d070'); R(sx + 1, hy - 1, 6, 1, '#8a5a2a'); break;
    case 'helmet': R(sx, hy - 1, 8, 3, '#3a8ae0'); R(sx + 1, hy - 2, 6, 1, '#3a8ae0'); R(sx + 2, hy - 2, 2, 1, '#8ac0ff'); break;
    case 'flatcap': R(sx, hy - 1, 8, 2, '#5a5a64'); R(f ? sx + 6 : sx - 1, hy, 3, 1, '#4a4a54'); R(sx + 1, top, 2, bodyH, '#5a5a64'); R(sx + 5, top, 2, bodyH, '#5a5a64'); break;
    case 'nightcap': R(sx, hy - 1, 8, 2, '#3a5ab8'); R(f ? sx - 2 : sx + 6, hy - 3, 4, 2, '#3a5ab8'); R(f ? sx - 3 : sx + 10, hy - 2, 1, 1, '#fff'); break;
    case 'goggles': R(sx + 1, hy + 2, 6, 1, '#2a6ab8'); R(f ? sx + 4 : sx + 1, hy + 2, 3, 2, '#8ad0ff'); break;
    case 'kungfu': R(sx + 1, top + bodyH - 2, 6, 1, '#3ac050'); R(sx + 1, hy + 1, 6, 1, '#d8303a'); break;
    case 'knight': R(sx, hy - 1, 8, 7, '#a0a0aa'); R(sx, hy + 2, 8, 1, '#2a2a2a'); R(sx + 3, hy - 3, 2, 2, '#c8343c'); break;
    case 'shades': R(sx + 1, hy + 3, 6, 1, '#111'); R(f ? sx + 4 : sx + 1, hy + 3, 3, 2, '#111'); break;
    case 'gown': if (Math.sin(G.t * 3) > 0) R(sx + 3, hy - 3, 2, 1, '#fff6c0'); break;
  }
}
function drawBack(k, bx, top, bodyH, flame) {
  if (k === 'guitar') { R(bx, top - 4, 2, bodyH + 3, '#6a3a1a'); R(bx - 1, top + bodyH - 3, 4, 4, '#c87a30'); }
  else if (k === 'rocket') { R(bx, top - 2, 3, bodyH + 2, '#eeeef4'); R(bx, top - 4, 3, 2, '#d8343c'); R(bx, top + 1, 3, 1, '#3a6ab8'); if (flame) R(bx, top + bodyH, 3, 2 + (Math.floor(G.t * 20) % 2), '#ffb030'); }
  else if (k === 'backpack') { R(bx, top + 1, 3, bodyH - 1, '#3a6ab8'); R(bx, top + 1, 3, 1, '#5a8ae0'); }
}
function drawHold(k, hx, hy, f, by, t) {
  switch (k) {
    case 'honey': R(hx, hy, 3, 3, '#c8801a'); R(hx, hy, 3, 1, '#f0e0a0'); break;
    case 'taco': R(hx - 1, hy, 4, 2, '#f0c050'); R(hx, hy - 1, 2, 1, '#4ab040'); R(hx + 1, hy - 1, 1, 1, '#d8343c'); break;
    case 'phone': R(hx, hy - 1, 2, 3, '#1a1a1a'); R(hx, hy - 1, 2, 1, '#8ad0ff'); break;
    case 'flag': R(hx, hy - 6, 1, 8, '#ccc'); R(f ? hx + 1 : hx - 4, hy - 6, 4, 2, '#fff'); R(f ? hx + 1 : hx - 4, hy - 4, 4, 2, '#d8303a'); break;
    case 'sword': R(hx, hy - 6, 1, 7, '#e8e8f0'); R(hx - 1, hy, 3, 1, '#c8a040'); break;
    case 'boat': R(hx - 1, hy + 1, 5, 2, '#8a5a2a'); R(hx + 1, hy - 3, 1, 4, '#ddd'); R(hx + 2, hy - 3, 2, 3, '#fff'); break;
    case 'ball': { const bx = hx + (f ? 3 : -4); R(bx, by - 3, 3, 3, '#fff'); R(bx + (Math.floor(t * 2) % 2), by - 2, 1, 1, '#222'); break; }
  }
}
function drawRide(k, x, by, face, t, moving) {
  const f = face > 0; x = Math.round(x); by = Math.round(by);
  if (k === 'car') {
    R(x - 3, by - 2, 3, 2, '#222'); R(x + 8, by - 2, 3, 2, '#222');
    R(x - 4, by - 6, 16, 4, '#e8303a'); R(f ? x + 8 : x - 4, by - 8, 4, 2, '#e8303a'); R(f ? x + 7 : x, by - 9, 1, 3, '#bfe4ff'); R(x - 4, by - 4, 16, 1, '#ffd04a');
    if (moving && Math.floor(t * 4) % 2) R(f ? x - 5 : x + 12, by - 4, 1, 1, '#aaa');
  } else if (k === 'bike') {
    for (const wx of [x - 3, x + 6]) { R(wx, by - 4, 4, 4, '#222'); R(wx + 1, by - 3, 2, 2, '#999'); }
    line(x - 1, by - 2, x + 8, by - 2, '#e8303a'); line(x + 2, by - 5, x - 1, by - 2, '#e8303a'); line(x + 2, by - 5, x + 8, by - 2, '#e8303a'); R(f ? x + 6 : x - 1, by - 6, 3, 1, '#333');
  } else if (k === 'pony') {
    const lf = moving ? Math.floor(t) % 2 : 0;
    R(x - 4, by - 9, 14, 5, '#9a6a3a'); for (const [lx, o] of [[-3, 0], [0, 1], [5, 0], [8, 1]]) R(x + lx, by - 4 + (o === lf ? 1 : 0), 2, 4 - (o === lf ? 1 : 0), '#7a4a2a');
    const hx = f ? x + 8 : x - 6; R(hx, by - 14, 4, 6, '#9a6a3a'); R(f ? hx + 3 : hx - 2, by - 12, 3, 3, '#9a6a3a'); R(f ? hx - 1 : hx + 4, by - 14, 1, 6, '#3a2414'); R(f ? hx + 2 : hx + 1, by - 13, 1, 1, '#1a1a1a');
    R(f ? x - 6 : x + 10, by - 9, 2, 5, '#3a2414');
  }
}

// ================================================================ WEAPONS (McDonald's-style) & FOES
const WEAPONS = {
  burger: { jp: 'ビッグマック・ランチャー', en: 'Big Mac Launcher', cd: 0.3 },
  fries: { jp: 'ポテト・マシンガン', en: 'French Fry Machine Gun', cd: 0.08 },
  nugget: { jp: 'ナゲット・ボム', en: 'Nugget Bombs', cd: 0.42 },
  combo: { jp: 'ハッピーセット・キャノン', en: 'Happy Meal Cannon', cd: 0.2 },
  taco: { jp: 'タコス・ランチャー', en: 'Taco Launcher', cd: 0.24 },
  shake: { jp: 'シェイク・バズーカ', en: 'Milkshake Bazooka', cd: 0.3 },
};
const BURGER = ['.ooooo.', 'oowoowo', 'ggggggg', 'ddddddd', '.ooooo.'];
const BURGER_PAL = { o: '#e0a040', w: '#fff4d0', g: '#4ac040', d: '#6a3a1a' };
// auto-aim: the weapon swivels toward the nearest puppy (up, down, left or right) and the shot is
// thrown on an arc that actually lands on it, so it never sails over their tiny heads.
function aimTarget(P, foes) {
  let best = null, bd = 240; const px = P.x + 3, py = P.y + P.h / 2;
  for (const f of foes) { if (!f.alive) continue; const fx = f.x + f.w / 2, fy = f.y - f.h / 2, d = Math.hypot(fx - px, (fy - py) * 1.3); if (d < bd && Math.abs(fy - py) < 110) { bd = d; best = f; } }
  return best;
}
function fireWeapon(P, shots, foes) {
  const w = G.weapon; if (!w) return;
  const tg = aimTarget(P, foes);
  const d = tg ? (Math.sign(tg.x + tg.w / 2 - (P.x + 3)) || P.face) : P.face, x = P.x + 3 + d * 5, y = P.y + Math.min(6, P.h * 0.35);
  P.face = d;
  for (const f of foes) if (f.alive && !f.boss && Math.abs(f.x + f.w / 2 - (P.x + 3)) < 12 && Math.abs(f.y - (P.y + P.h)) < 14) killFoe(f, fireWeapon.onKill); // point-blank
  // velocity that hits the target with speed spd under gravity g (falls back to the old straight throw)
  const aim = (spd, g, vx0, vy0) => {
    if (!tg) return [vx0, vy0];
    const lead = (tg.vx || 0) * 0.12, tx = tg.x + tg.w / 2 + lead, ty = tg.y - tg.h / 2;
    const dx = tx - x, dy = ty - y, tt = clamp(Math.hypot(dx, dy) / spd, 0.07, 1.1);
    return [dx / tt, dy / tt - 0.5 * g * tt];
  };
  if (tg) { P.aimA = Math.atan2(tg.y - tg.h / 2 - y, Math.abs(tg.x + tg.w / 2 - x) + 1); P.aimT = G.t; }
  const burger = () => { const [vx, vy] = aim(190, 330, d * 175 + P.vx * 0.3, -120); shots.push({ k: 'burger', x, y, vx, vy, g: 330, life: 1.6, boom: rnd() < 0.4, b: 1 }); };
  const fry = (s = 0) => { const [vx, vy] = aim(280, 0, d * 280, 0); shots.push({ k: 'fry', x, y: y + 1, vx, vy: vy + s + (rnd() - 0.5) * 24, g: 0, life: 0.6 }); };
  if (w === 'burger') { burger(); tone(180, 0.12, 'square', 0.05, 220); }
  else if (w === 'fries') { fry(); tone(900 + rnd() * 200, 0.03, 'square', 0.025); }
  else if (w === 'nugget') { const [vx, vy] = aim(150, 430, d * 150, -170); shots.push({ k: 'nug', x, y, vx, vy, g: 430, life: 1.2, boom: true, bounce: true }); tone(300, 0.08, 'triangle', 0.05, 200); }
  else if (w === 'taco') { const [vx, vy] = aim(220, 120, d * 210, -40); shots.push({ k: 'taco', x, y, vx, vy, g: 120, life: 1.2, pierce: 3, spin: 0 }); tone(420, 0.1, 'square', 0.045, -150); }
  else if (w === 'shake') { const [vx, vy] = aim(240, 60, d * 240, -20); shots.push({ k: 'shake', x, y, vx, vy, g: 60, life: 1.2, boom: true }); tone(140, 0.2, 'sawtooth', 0.06, 200); }
  else { burger(); fry(-40); fry(0); fry(40); tone(220, 0.12, 'square', 0.05, 300); }
  burst(x, y, 3, ['#fff', '#ffd04a'], 30, 0.2, 0);
}
function killFoe(f, onKill) {
  if (!f.alive) return; if (f.boss) { f.hit({}); return; } f.alive = false;
  burst(f.x + f.w / 2, f.y - f.h / 2, 10, ['#fff', '#ffe066', f.col ? f.col.c : '#ccc'], 70, 0.5, 120);
  tone(1100 + rnd() * 300, 0.07, 'square', 0.03, 400); onKill && onKill(f);
}
function explode(x, y, r, foes, onKill) {
  burst(x, y, 40, ['#ff2a2a', '#d80000', '#ff2a2a', '#ff5a3a', '#ffd04a', '#fff'], 130, 0.6, 40, 2); alpha(0.5, () => {}); sfx.boom(); G.shake = Math.max(G.shake, 4);
  G.flash = 0.12;
  for (const f of foes) if (f.alive && f.boss && Math.hypot(f.x + f.w / 2 - x, f.y - f.h / 2 - y) < r + 10) f.hit({ boom: true });
  for (const f of foes) if (f.alive && !f.boss && Math.hypot(f.x + f.w / 2 - x, f.y - f.h / 2 - y) < r) killFoe(f, onKill);
}
function updShots(shots, dt, plats, foes, onKill, extraHit) {
  for (let k = shots.length - 1; k >= 0; k--) {
    const s = shots[k]; const oy = s.y; s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; let gone = false;
    if (s.vy > 0) for (const p of plats) if (s.x > p.x && s.x < p.x + p.w && oy <= p.y && s.y >= p.y) {
      if (s.bounce) { s.y = p.y; s.vy *= -0.45; s.vx *= 0.7; } else if (s.k === 'burger' && s.b > 0) { s.b--; s.y = p.y; s.vy *= -0.35; s.vx *= 0.6; } else gone = true; break;
    }
    for (const f of foes) {
      if (gone || !f.alive) continue;
      if (s.x > f.x - 4 && s.x < f.x + f.w + 4 && s.y > f.y - f.h - 6 && s.y < f.y + 3) {
        if (f.boss) { f.hit(s); gone = true; continue; }
        if (s.boom) explode(s.x, s.y, s.k === 'nug' ? 30 : 24, foes, onKill); else killFoe(f, onKill);
        if (s.pierce) { s.pierce--; if (s.pierce > 0) continue; } gone = true;
      }
    }
    if (!gone && extraHit && extraHit(s)) gone = true;
    if (!gone && s.life <= 0) { if (s.boom && s.k === 'nug') explode(s.x, s.y, 30, foes, onKill); gone = true; }
    if (gone) shots.splice(k, 1);
  }
}
function drawShots(shots, cx, cy, t) {
  for (const s of shots) {
    const x = Math.round(s.x - cx), y = Math.round(s.y - cy);
    if (s.k === 'burger') drawMapF(BURGER, x - 3, y - 2, BURGER_PAL, false);
    else if (s.k === 'fry') R(x - 2, y, 4, 1, '#ffd84a');
    else if (s.k === 'shake') { R(x - 2, y - 3, 5, 6, '#f8e8f0'); R(x - 2, y - 3, 5, 1, '#ff8ab0'); R(x, y - 6, 1, 3, '#d8303a'); }
    else if (s.k === 'taco') { const up = Math.floor(t * 12 + s.x) % 2; R(x - 3, y - 1, 6, 2, '#f0c050'); R(x - 2, y - 2 + up * 3, 4, 1, '#4ab040'); R(x - 1, y - 2 + up * 3, 1, 1, '#d8343c'); }
    else { R(x - 1, y - 1, 3, 3, '#d89a40'); R(x - 1, y - 1, 3, 1, '#f0c070'); }
  }
}
function drawGun(P, sx, by) {
  if (!G.weapon) return; const { legH, bodyH } = bodyDims(P.age); const y = Math.round(by - legH - bodyH + 1), f = P.face > 0;
  const c = G.weapon === 'nugget' ? '#e8902a' : G.weapon === 'taco' ? '#3a9a4a' : G.weapon === 'shake' ? '#ff8ab0' : '#d8303a';
  const since = G.t - (P.aimT || -9), a = since < 0.7 ? clamp(P.aimA || 0, -1.2, 1.2) * Math.min(1, (0.7 - since) * 4) : 0;
  ctx.save(); ctx.translate(Math.round(f ? sx + 3 : sx + 5) + 0.5, y + 1.5); if (!f) ctx.scale(-1, 1); ctx.rotate(a);
  ctx.fillStyle = c; ctx.fillRect(0, -1.5, 8, 3); ctx.fillStyle = '#ffd04a'; ctx.fillRect(8, -1.5, 1, 3); ctx.fillRect(2, -0.5, 4, 1);
  ctx.restore();
}
// one puppy: runs at you, hops gaps and walls, jumps up to reach you
function newPuppy(x, y, sp) { return { x, y, w: 10, h: 5, vx: 0, vy: 0, sp, alive: true, pup: true, onG: false, face: 1, col: PUP_COLS[Math.floor(rnd() * PUP_COLS.length)], t: rnd() * 5 }; }
function puppyStep(d, P, plats, dt, worldH) {
  d.t += dt; const dancing = d.dance > 0; if (dancing) d.dance -= dt;
  const dir = dancing ? (Math.floor(d.t * 4) % 2 ? 1 : -1) : (Math.sign(P.x - d.x) || 1); d.face = dir;
  d.vx += ((dancing ? 0 : dir * d.sp) - d.vx) * Math.min(1, dt * 4); d.vy = Math.min(d.vy + 720 * dt, 330);
  if (dancing && d.onG && rnd() < dt * 5) d.vy = -110;
  const nx = d.x + d.vx * dt; let blocked = false;
  for (const p of plats) if (p.ground && nx < p.x + p.w && nx + d.w > p.x && d.y > p.y + 3 && d.y - d.h < p.y + (p.h || 999)) blocked = true;
  if (!blocked) d.x = nx; else if (d.onG) d.vy = -260;
  if (d.onG && !dancing) { // hop over gaps
    const fx = d.x + d.w / 2 + dir * 8; let sup = false;
    for (const p of plats) if (fx > p.x && fx < p.x + p.w && Math.abs(p.y - d.y) < 3) sup = true;
    if (!sup) d.vy = -235;
  }
  const pb = d.y; d.y += d.vy * dt; d.onG = false;
  if (d.vy >= 0) for (const p of plats) if (d.x + d.w > p.x + 1 && d.x < p.x + p.w - 1 && pb <= p.y + 1 && d.y >= p.y) { d.y = p.y; d.vy = 0; d.onG = true; break; }
  if (!dancing && d.onG && P.y + P.h < d.y - 14 && Math.abs(P.x - d.x) < 70 && rnd() < dt * 3) d.vy = -255;
  if (d.y > worldH + 40) d.alive = false;
}
function puppyBite(d, P) {
  if (!d.alive || P.inv > 0 || d.dance > 0) return false;
  if (aabb(P, { x: d.x, y: d.y - d.h, w: d.w, h: d.h })) { P.vx = (P.x < d.x ? -1 : 1) * 130; P.vy = -140; P.onGround = false; P.inv = 1; sfx.hurt(); G.shake = 2; d.vx = -d.face * 120; return true; }
  return false;
}
function drawCrate(x, y, t, kind) {
  x = Math.round(x); y = Math.round(y); alpha(0.3 + Math.sin(t * 6) * 0.15, () => circ(x + 6, y - 6, 11, '#ffe066'));
  R(x, y - 11, 13, 11, '#d8303a'); R(x, y - 11, 13, 2, '#ffd04a'); R(x + 1, y - 1, 11, 1, '#8a1a1a');
  if (kind === 'fries') { for (let k = 0; k < 4; k++) R(x + 3 + k * 2, y - 9 - (k & 1), 1, 4, '#ffd84a'); R(x + 3, y - 6, 7, 4, '#ffffff'); }
  else if (kind === 'nugget') { R(x + 3, y - 7, 3, 3, '#d89a40'); R(x + 7, y - 6, 3, 3, '#d89a40'); }
  else drawMapF(BURGER, x + 3, y - 8, BURGER_PAL, false);
}
function weaponBanner(k) { showCenter(`<div class="banner wbanner">${T({ jp: WEAPONS[k].jp + '！！', en: WEAPONS[k].en + '!!' })}</div>`); setTimeout(() => { if (centerEl.querySelector('.wbanner')) hideCenter(); }, 2200); }

// guitar: press ▼ to strum — nearby puppies stop and dance
function strum(P, foes) {
  const ch = [[60, 64, 67, 72], [57, 60, 64, 69], [62, 65, 69, 74], [55, 59, 62, 67]][Math.floor(rnd() * 4)];
  ch.forEach((m, k) => tone(midi(m), 0.5, 'triangle', 0.05, 0, k * 0.05));
  for (let k = 0; k < 5; k++) parts.push({ x: P.x + 3, y: P.y, vx: (rnd() - 0.5) * 40, vy: -30 - rnd() * 20, g: -10, life: 1.1, c: ['#ffe066', '#ff9ad0', '#9ae0ff'][k % 3], size: 2 });
  for (const f of foes) if (f.alive && f.pup && Math.abs(f.x - P.x) < 80 && Math.abs(f.y - (P.y + P.h)) < 50) f.dance = 2.2;
}

const MODES = {};
const ageOf = (i, st) => st.playerAge != null ? st.playerAge : Math.min(3, Math.floor(i * 4 / N));
MODES.explore = (st, th, i, cfg = {}) => {
  const hidden = cfg.photos || (st.photos || []).slice(1);
  const Wd = makeWorld(th, hidden.length, hashStr(st.id + (cfg.part || '')) + 7, cfg.waterAt);
  const P = newPlayer(ageOf(i, st)); fitRide(P); P.x = Wd.start.x; P.y = Wd.start.y - P.h;
  // photo spots: a photo with "at" goes to that kind of spot; the rest prefer the high, hard-to-reach ones
  const tagged = Wd.spots.filter(s => s.tag), free = Wd.spots.filter(s => !s.tag);
  const hi = free.filter(s => s.high), lo = free.filter(s => !s.high);
  const pick = [], plain = hidden.filter(p => !(p.at && tagged.some(s => s.tag === p.at)));
  const pool = hi.length >= plain.length ? hi : hi.concat(lo); let pk = 0;
  for (const p of hidden) {
    const tg = p.at && tagged.find(s => s.tag === p.at && !pick.includes(s));
    pick.push(tg || pool[Math.floor((pk++ + 0.5) * pool.length / Math.max(1, plain.length))]);
  }
  const pics = hidden.map((p, k) => ({ ...pick[k], p, got: false }));
  const used = new Set(pick);
  const item = th.item || 'star';
  const bonus = free.filter(s => !used.has(s)).slice(0, 12).map(s => ({ x: s.x, y: s.y, got: false }));
  const enemies = [];
  if (th.enemy) { let k = 0; for (const p of Wd.plats) if (p.ground && p.w >= 200 && p.x > 220 && p.x < Wd.w - 300 && (k++ % 2 === 0)) enemies.push({ x: p.x + p.w / 2, y: p.y, w: 10, minX: p.x + 30, maxX: p.x + p.w - 42, vx: 22, h: ENEMY_H[th.enemy] || 10, alive: true }); }
  // the puppies (a raid) and your McDonald's weapons
  const raidCfg = cfg.raid !== undefined ? cfg.raid : st.raid;
  const raid = raidCfg ? { left: raidCfg.count || 12, state: 'wait', spawnT: 0, weapon: raidCfg.weapon === 'all' ? 'combo' : raidCfg.weapon, start: raidCfg.start || 'photo' } : null;
  const pups = [], shots = []; let crate = null;
  let found = 0, stars = 0, camX = 0, camY = Wd.h - H, cp = { x: P.x, y: Wd.start.y }, warn = 0, busy = false;
  camY = clamp(P.y - H * 0.55, 0, Wd.h - H);
  const shirt = st.shirt || th.shirt || '#c8343c';
  const inWater = Wd.water.length ? (Q) => Wd.water.find(w => Q.x + 3 > w.x && Q.x + 3 < w.x + w.w && Q.y + Q.h * 0.5 > w.y && Q.y < w.y + w.h) : null;
  const foes = () => enemies.concat(pups);
  function startRaid() {
    raid.state = 'on';
    say([{ who: 'pibble', jp: 'あっ！[子犬|こいぬ]がまた[来|き]ました！！', en: 'Oh no! The puppies are back!!' }], () => {
      if (raid.weapon) crate = { x: clamp(P.x + P.face * 46, 20, Wd.w - 30), y: camY - 10, vy: 0, kind: raid.weapon };
    });
  }
  if (raid && raid.start === 'enter') raid.state = 'on';
  function giveWeapon(k) {
    G.weapon = k; sfx.ok(); weaponBanner(k);
    if (!G.taughtFire) { G.taughtFire = true; setTimeout(() => setPrompt(T({ jp: 'X（🍔）でうつ', en: 'X (🍔) to shoot' })), 400); setTimeout(() => setPrompt(''), 4500); }
  }
  const M = {
    P, W: Wd, pics, pups, done: false, result: null,
    hud: () => (hidden.length ? `<span class="inl">${T({ jp: `[写真|しゃしん] ${found}/${hidden.length}`, en: 'photos' })}</span> ` : '') + (raid && raid.state === 'on' ? `<span class="bonus">🐶${raid.left + pups.filter(d => d.alive).length}</span> ` : '') + (bonus.length ? `<span class="bonus">★${stars}</span>` : ''),
    update(dt, t) {
      for (const p of Wd.plats) if (p.mv) { const ox = p.x; p.x = p.mv.x0 + (p.mv.x1 - p.mv.x0) * (0.5 + 0.5 * Math.sin(t * p.mv.sp + p.mv.ph)); if (P.onGround && P.on === p) P.x += p.x - ox; }
      const wasG = P.onGround, ro = rideOpts();
      physStep(P, Wd.plats, dt, { dbl: true, speed: ro.speed, jumpV: ro.jumpV, airMax: ro.airMax, wet: inWater }); P.x = clamp(P.x, 0, Wd.w - P.w);
      trailPush(P);
      if (LOOK.fx === 'bubbles' && LOOK.ride && rnd() < dt * 7) burst(P.x + (P.face > 0 ? -3 : 9), P.y + P.h - 6, 1, ['#d8f4ff', '#ffffff', '#ffe8a0'], 8, 1.3, -28);
      if (LOOK.fx === 'splash' && !wasG && P.onGround) burst(P.x + 3, P.y + P.h, 12, ['#8ad0ff', '#cfefff', '#fff'], 60, 0.5, 200);
      if (P.wet && rnd() < dt * 2) burst(P.x + 3, P.y, 1, ['#cfefff'], 5, 1.2, -30);
      for (const s of Wd.springs) {
        s.c = Math.max(0, s.c - dt * 4);
        if (P.onGround && P.x + P.w > s.x && P.x < s.x + 12 && Math.abs(P.y + P.h - s.y) < 2) { P.vy = -440; P.noCut = 0.6; P.onGround = false; P.coy = 0; s.c = 1; sfx.door(); burst(s.x + 6, s.y - 2, 8, ['#fff', '#f2c14e'], 50, 0.4, 60); }
      }
      if (P.onGround && P.on && !P.on.mv && P.on.w >= 24) cp = { x: clamp(P.x - 8 * P.face, P.on.x + 3, P.on.x + Math.max(3, P.on.w - 22)), y: P.on.y };
      if (P.y > Wd.h + 30) { P.x = cp.x; P.y = cp.y - P.h - 1; P.vx = P.vy = 0; P.inv = 1; sfx.hurt(); G.shake = 3; }
      // weapons + guitar
      P.fcd -= dt;
      if (keys.b && G.weapon && P.fcd <= 0) { fireWeapon(P, shots, foes()); P.fcd = WEAPONS[G.weapon].cd; }
      if (hit('down') && LOOK.back === 'guitar') strum(P, pups);
      updShots(shots, dt, Wd.plats, foes(), null);
      for (const b of bonus) if (!b.got && aabb(P, { x: b.x - 7, y: b.y - 7, w: 14, h: 14 })) { b.got = true; stars++; burst(b.x, b.y, 10, ['#ffe066', '#fff'], 60, 0.4, 60); sfx.coin(); }
      for (const pc of pics) if (!pc.got && aabb(P, { x: pc.x - 8, y: pc.y - 9, w: 16, h: 18 })) {
        pc.got = true; found++; sfx.ok(); burst(pc.x, pc.y, 24, ['#fff', '#fff6c0', '#f2c14e'], 90, 0.7, 20);
        P.vx = 0; applyLook(pc.p.look); fitRide(P);
        const after = () => {
          if (pc.p.weapon) giveWeapon(pc.p.weapon);
          if (LOOK.back === 'guitar' && !G.taughtGuitar) { G.taughtGuitar = true; say([{ who: 'pibble', jp: 'ギターです！▼（またはS）でひいて！', en: 'A guitar! Press ▼ (or S) to play it — puppies love to dance!' }]); }
          if (cfg.onPhoto && cfg.onPhoto(pc.p, M)) return;
          if (raid && raid.state === 'wait' && raid.start === 'photo') startRaid();
        };
        showFoundPhoto(pc.p, found, hidden.length, after);
      }
      // raid: puppies rain down from the sky
      if (raid && raid.state === 'on') {
        raid.spawnT -= dt; const alive = pups.filter(d => d.alive).length;
        if (raid.left > 0 && alive < 8 && raid.spawnT <= 0) {
          raid.spawnT = 0.55; raid.left--;
          const sx = clamp(P.x + (rnd() < 0.5 ? -1 : 1) * (70 + rnd() * 90), 10, Wd.w - 20);
          pups.push(newPuppy(sx, camY - 8, 50 + rnd() * 28));
        }
        if (raid.left <= 0 && alive === 0 && !busy) {
          raid.state = 'done'; sfx.ok();
          say([{ who: 'pibble', jp: 'やった！[子犬|こいぬ]をおいはらいました！', en: 'We did it! We drove the puppies away!' }]);
        }
      }
      for (const d of pups) if (d.alive) {
        // a puppy that got left far behind jumps back in near you
        if (Math.abs(d.x - P.x) > 280 || Math.abs(d.y - P.y) > 170) { d.x = clamp(P.x + (rnd() < 0.5 ? -1 : 1) * (60 + rnd() * 80), 10, Wd.w - 20); d.y = camY - 8; d.vy = 0; }
        puppyStep(d, P, Wd.plats, dt, Wd.h + 400); puppyBite(d, P);
      }
      for (let k = pups.length - 1; k >= 0; k--) if (!pups[k].alive) pups.splice(k, 1);
      if (crate) {
        crate.vy = Math.min(crate.vy + 500 * dt, 260); const oy = crate.y; crate.y += crate.vy * dt;
        for (const p of Wd.plats) if (crate.x + 13 > p.x && crate.x < p.x + p.w && oy <= p.y && crate.y >= p.y) { crate.y = p.y; crate.vy = 0; }
        if (crate.y > Wd.h) { crate.y = P.y; crate.x = P.x; }
        if (aabb(P, { x: crate.x, y: crate.y - 11, w: 13, h: 11 })) { burst(crate.x + 6, crate.y - 6, 20, ['#d8303a', '#ffd04a', '#fff'], 80, 0.6, 60); giveWeapon(crate.kind); crate = null; }
      }
      for (const e of enemies) {
        if (!e.alive) continue;
        e.x += e.vx * dt; if (e.x < e.minX || e.x > e.maxX) { e.vx *= -1; e.x = clamp(e.x, e.minX, e.maxX); }
        const eb = { x: e.x, y: e.y - e.h, w: 10, h: e.h };
        if (aabb(P, eb)) {
          if (P.vy > 0 && P.y + P.h < e.y - e.h + 6) { e.alive = false; P.vy = -200; burst(e.x + 5, e.y - 5, 14, ['#fff', '#ccc', '#f2c14e'], 80, 0.5); sfx.boom(); }
          else if (P.inv <= 0) { P.vx = (P.x < e.x ? -1 : 1) * 80; P.vy = -120; P.inv = 1.2; sfx.hurt(); G.shake = 2; }
        }
      }
      const g = Wd.gate, raidOK = !raid || raid.state === 'done';
      if (!cfg.noGate && P.x + P.w > g.x + 8 && P.x < g.x + 24 && Math.abs(P.y + P.h - g.y) < 4) {
        if (found >= hidden.length && raidOK) { M.done = true; burst(g.x + 16, g.y - 20, 30, ['#fff', '#fff6c0', '#f2c14e'], 90, 0.8, 0); }
        else if (warn <= 0) {
          warn = 2.5; sfx.bad();
          setPrompt(found < hidden.length ? T({ jp: `[写真|しゃしん]があと ${hidden.length - found} まい！`, en: `${hidden.length - found} more photo${hidden.length - found > 1 ? 's' : ''} to find!` })
                                          : T({ jp: '[子犬|こいぬ]をぜんぶおいはらって！', en: 'Drive off all the puppies first!' }));
        }
      }
      if (warn > 0) { warn -= dt; if (warn <= 0) setPrompt(''); }
      const tx = clamp(P.x - W * 0.42, 0, Math.max(0, Wd.w - W)), ty = clamp(P.y - H * 0.55, 0, Wd.h - H);
      camX += (tx - camX) * Math.min(1, dt * 8); camY += (ty - camY) * Math.min(1, dt * 6);
      M.camX = camX; M.camY = camY;
    },
    draw(t) {
      const cx = Math.round(camX), cy = Math.round(camY);
      // jump up high and the backdrop sinks a little (perspective): the sky's top row stretches to fill above it
      const bdy = (!th.floating && !th.vertical) ? Math.round(Math.min(150, Math.max(0, (Wd.h - H - camY) * 0.6))) : 0;
      if (bdy > 0) { ctx.save(); ctx.translate(0, bdy); th.bg(camX, t, 0); ctx.restore(); ctx.drawImage(ctx.canvas, 0, bdy, W, 1, 0, 0, W, bdy); }
      else th.bg(camX, t, Wd.h > H ? 1 - camY / (Wd.h - H) : 0);
      // the ground below the horizon: pits show dark earth, never sky
      if (!th.floating && !th.vertical) { const gy = Math.round(Wd.gy - cy) + 3; if (gy < H) { R(0, gy, W, H - gy, th.ground.dot); alpha(0.5, () => R(0, gy + 8, W, H - gy - 8, '#000')); } }
      drawPlats(Wd.plats, cx, cy, th.ground, Wd.h);
      for (const s of Wd.springs) drawSpring(s.x - cx, s.y - cy, s.c);
      if (!cfg.noGate) (th.gateDraw || torii)(Wd.gate.x - cx, Wd.gate.y - cy, found >= hidden.length && (!raid || raid.state === 'done'), t);
      for (const b of bonus) if (!b.got) drawItem(item, b.x - cx, b.y - cy, t);
      for (const pc of pics) if (!pc.got) drawPhotoSprite(pc.p.src, pc.x - cx, pc.y - cy, t);
      for (const e of enemies) if (e.alive) drawEnemy(th.enemy, e.x - cx, e.y - cy, t, Math.sign(e.vx));
      if (crate) drawCrate(crate.x - cx, crate.y - cy, t, crate.kind);
      drawCompanions(P, cx, cy, t);
      for (const d of pups) drawPuppy(d.x - cx, d.y - cy, d.face, d.t, d.col);
      drawPlayer(P, cx, shirt, cy); drawShots(shots, cx, cy, t); drawParts(cx, cy);
      for (const w of Wd.water) {
        const x = Math.round(w.x - cx), y = Math.round(w.y - cy);
        alpha(0.5, () => R(x, y, w.w, w.h, th.waterCol || '#2a7ab8'));
        for (let k = 0; k < w.w; k += 6) R(x + k, y + (Math.sin(t * 3 + k * 0.3) > 0 ? 0 : 1), 4, 1, '#d8f2ff');
        for (let k = 8; k < w.w; k += 23) { const h = 8 + (k * 7) % 12; for (let j = 0; j < h; j++) R(x + k + Math.round(Math.sin(t * 2 + j * 0.4 + k) * 1.5), y + w.h - j, 1, 1, '#3a8a5a'); }
      }
      // little arrow toward the nearest photo you still need, if it is off-screen
      let best = null, bd = 1e9; for (const pc of pics) if (!pc.got) { const d = Math.abs(pc.x - P.x) + Math.abs(pc.y - P.y); if (d < bd) { bd = d; best = pc; } }
      if (best) { const sx = best.x - cx, sy = best.y - cy; if (sx < 0 || sx > W || sy < 0 || sy > H) { const ax = clamp(sx, 8, W - 8), ay = clamp(sy, 22, H - 8); alpha(0.55 + Math.sin(t * 6) * 0.3, () => { R(ax - 3, ay - 3, 7, 7, '#f4f1e8'); R(ax - 2, ay - 2, 5, 4, '#7a8ab8'); }); } }
    },
    dispose() { setPrompt(''); },
  };
  return M;
};
function drawSpring(x, y, c) {
  const h = Math.round(8 - c * 4); x = Math.round(x); y = Math.round(y);
  for (let k = 0; k < h; k += 2) R(x + 1, y - k - 1, 10, 1, '#a8a8b8');
  R(x, y - h - 2, 12, 2, '#d8342c'); R(x, y - 1, 12, 1, '#5a5a6a');
}
function showFoundPhoto(p, n, total, after) {
  setPolaroid(p.src, T({ jp: `${n} / ${total}`, en: '' }));
  polEl.classList.remove('hidden'); polEl.style.transform = 'translate(-50%,-50%) rotate(2deg) scale(.2)';
  requestAnimationFrame(() => { polEl.style.transition = 'transform .35s cubic-bezier(.2,1.4,.4,1)'; polEl.style.transform = 'translate(-50%,-50%) rotate(2deg)'; });
  const line = (p.jp || p.en) ? { who: 'me', jp: p.jp, en: p.en } : { jp: '[写真|しゃしん]を[見|み]つけた！', en: 'Found a photo!' };
  say([line], () => { polEl.classList.add('hidden'); polEl.style.transition = ''; after && after(); });
}


// ================================================================ UI helpers
const hudEl = $('hud'), hudL = $('hud-l'), hudR = $('hud-r'), centerEl = $('center'), promptEl = $('prompt'), signEl = $('sign'), polEl = $('polaroid'), fadeEl = $('fade');
const hudCache = ['', ''];
function setHud(l, r) { if (l !== hudCache[0]) { hudL.innerHTML = l; hudCache[0] = l; } if (r !== hudCache[1]) { hudR.innerHTML = r; hudCache[1] = r; } hudEl.classList.toggle('hidden', !l && !r); }
function showCenter(html, cls = '') { centerEl.className = cls; centerEl.innerHTML = html; }
function hideCenter() { centerEl.className = 'hidden'; centerEl.innerHTML = ''; }
let promptCache = null;
function setPrompt(html) { if (html === promptCache) return; promptCache = html; promptEl.innerHTML = html; }
function clearUI() { setHud('', ''); setPrompt(''); hideCenter(); signEl.classList.add('hidden'); polEl.classList.add('hidden'); $('labels').innerHTML = ''; $('qpanel').classList.add('hidden'); closeDialog(); }

// language
const LANGS = ['both', 'jp', 'en']; let lang = 'both';
try { lang = localStorage.getItem('gr_lang') || 'both'; } catch (e) { }
function applyLang() { ui.className = 'lang-' + lang; $('langbadge').textContent = { both: 'JP+EN  [L]', jp: 'JP  [L]', en: 'EN  [L]' }[lang]; try { localStorage.setItem('gr_lang', lang); } catch (e) { } }
applyLang();

// ---------------------------------------------------------------- dialog
const dlg = { active: false, lines: [], i: 0, n: 0, len: 0, tk: null, en: '', done: null, lastN: -1 };
const dEl = $('dialog'), dWho = dEl.querySelector('.who'), dJp = dEl.querySelector('.jp'), dEn = dEl.querySelector('.en'), dNext = dEl.querySelector('.next');
function say(lines, done) {
  lines = (lines || []).filter(Boolean);
  if (!lines.length) { done && done(); return; }
  Object.assign(dlg, { active: true, lines, i: 0, done }); dEl.classList.remove('hidden'); showLine();
}
function showLine() {
  const L = dlg.lines[dlg.i]; dlg.tk = rubyTokens(L.jp || ''); dlg.en = L.en || '';
  dlg.len = Math.max(dlg.tk.length, Math.ceil(dlg.en.length / 2.2), 1); dlg.n = 0; dlg.lastN = -1;
  const pc = $('portrait'); pc.classList.toggle('hidden', L.who !== 'pibble' && L.who !== 'boss');
  if (L.who === 'pibble' || L.who === 'boss') withCtx(pc.getContext('2d'), () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 80, 64); if (L.who === 'pibble') drawPibble(8, 26, 1, G.t, 3.2); else { ctx.scale(4, 4); drawBoss(-1, 17, -1, 0, 0); ctx.setTransform(1, 0, 0, 1, 0, 0); } });
  const who = S.characters[L.who]; dWho.innerHTML = who ? T(who).replace(/class="en"/, 'class="en" style="display:inline;margin-left:.4em"') : '';
  // your own simple lines ("me"): the English stays blurred until you read the Japanese and ask for it (▲ or tap)
  enTip.style.visibility = 'hidden';
  dlg.hide = lang === 'both' && L.jp && L.en && (L.hideEn != null ? L.hideEn : !PIVOTAL.has(L));
  dJp.className = 'jp' + (L.en ? '' : ' only'); dEn.className = 'en' + (L.jp ? '' : ' only') + (dlg.hide ? ' blur' : '');
  renderLine();
}
function renderLine() {
  const n = Math.floor(dlg.n); if (n === dlg.lastN) return; dlg.lastN = n;
  const p = Math.min(1, n / dlg.len);
  dJp.innerHTML = tokensHTML(dlg.tk, Math.ceil(p * dlg.tk.length)); dEn.textContent = dlg.en.slice(0, Math.ceil(p * dlg.en.length));
  dNext.style.visibility = p >= 1 ? 'visible' : 'hidden';
  enTip.style.visibility = dlg.hide && p >= 1 ? 'visible' : 'hidden';
}
const enTip = dEl.querySelector('.entip');
// story lines that explain the mission show their English right away; every other line
// keeps it blurred until you press ▲ (or tap). Set hideEn: true/false on a line to choose yourself.
const PIVOTAL = new Set();
(() => {
  const plain = o => String(o.jp || '').replace(/\[([^|\]]+)\|[^\]]+\]/g, '$1');
  const walk = v => { if (!v || typeof v !== 'object') return; if (Array.isArray(v)) return v.forEach(walk);
    if (typeof v.jp === 'string' && typeof v.en === 'string') { if (plain(v).length >= 14) PIVOTAL.add(v); return; }
    Object.values(v).forEach(walk); };
  walk([S.opening, S.chase, S.ending, S.ending2]); S.stations.forEach(st => { walk(st.whale); walk(st.stadium); });
})();
function revealEn() { if (dlg.active && dlg.hide) { dlg.hide = false; dEn.classList.remove('blur'); enTip.style.visibility = 'hidden'; sfx.blip(); } }
enTip.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); revealEn(); });
dEn.addEventListener('pointerdown', e => { if (dlg.hide) { e.preventDefault(); e.stopPropagation(); revealEn(); } });
function updateDialog(dt) {
  if (hit('up')) revealEn();
  if (dlg.n < dlg.len) {
    const before = Math.floor(dlg.n); dlg.n = Math.min(dlg.len, dlg.n + dt * 28);
    if (Math.floor(dlg.n) !== before && Math.floor(dlg.n) % 2 === 0) sfx.blip();
    if (hit('a')) dlg.n = dlg.len; renderLine();
  } else if (hit('a')) {
    dlg.i++; if (dlg.i >= dlg.lines.length) { const cb = dlg.done; closeDialog(); cb && cb(); } else showLine();
  }
}
function closeDialog() { dlg.active = false; dlg.done = null; dEl.classList.add('hidden'); }

// ---------------------------------------------------------------- fades
const fade = { a: 0, phase: null, t: 0, dur: 0.4, cb: null };
function transition(color, dur, mid) { if (fade.phase === 'out') return false; fadeEl.style.background = color; Object.assign(fade, { phase: 'out', t: fade.a * dur, dur, cb: mid }); return true; }
function updateFade(dt) {
  if (!fade.phase) return; fade.t += dt;
  if (fade.phase === 'out') { fade.a = Math.min(1, fade.t / fade.dur); if (fade.a >= 1) { const cb = fade.cb; fade.cb = null; fade.phase = 'in'; fade.t = 0; cb && cb(); } }
  else { fade.a = Math.max(0, 1 - fade.t / fade.dur); if (fade.a <= 0) fade.phase = null; }
  fadeEl.style.opacity = fade.a;
}

// ---------------------------------------------------------------- polaroid (DOM, real photo resolution)
function setPolaroid(src, capHTML) {
  const holder = $('photo'), o = photoImg(src); holder.innerHTML = '';
  let w = 10, h = 10;
  if (o && o.ok) {
    const r = o.img.naturalWidth / o.img.naturalHeight;
    if (r > 1.15) { w = 13; h = 13 / r; } else if (r < 0.87) { h = 11.5; w = 11.5 * r; } else { w = h = 10.5; }
    h = Math.max(h, 7); w = Math.max(w, 7);
    holder.appendChild(o.img.cloneNode());
  } else {
    const tag = document.createElement('div'); tag.className = 'ph-tag'; tag.innerHTML = T({ jp: '写真', en: src || 'photo' }); holder.appendChild(tag);
  }
  holder.style.width = w + 'em'; holder.style.height = h + 'em';
  $('cap').innerHTML = capHTML || '';
}
function buildPolaroid(i) { const st = S.stations[i]; setPolaroid((st.photos && st.photos[0] || {}).src, T(st.age)); }

// ---------------------------------------------------------------- kintsugi bowl
const bowlCv = document.createElement('canvas'); bowlCv.width = 100; bowlCv.height = 56; const bctx = bowlCv.getContext('2d'); let bowlKey = '';
function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
const BC = { lt: hex('#e8dccb'), md: hex('#cdb9a2'), dk: hex('#a88c74'), rim: hex('#6a5040'), gold: hex('#f2c14e'), gold2: hex('#fff0a0'), ghost: hex('#2a2436'), ghost2: hex('#3a3248'), foot: hex('#8a6a58') };
function renderBowl(filled, glow) {
  const key = filled + '|' + glow; if (key === bowlKey) return; bowlKey = key;
  const img = bctx.createImageData(100, 56), d = img.data, cx = 50, cy = 4, r = 44;
  for (let y = 0; y < 56; y++) for (let x = 0; x < 100; x++) {
    const dx = x - cx, dy = y - cy, dist = Math.sqrt(dx * dx + dy * dy); let col = null;
    if (dy >= 0 && dist <= r) {
      const ang = Math.atan2(dy, dx); const jag = Math.sin(dist * 0.32) * 0.16 + Math.sin(dist * 0.9 + 1) * 0.05;
      const f = clamp(ang / Math.PI * N + jag, 0, N - 0.001); const pi = Math.floor(f);
      const nearest = Math.round(f); const seam = nearest > 0 && nearest < N && Math.abs(f - nearest) * Math.PI / N * dist < 0.9;
      if (pi < filled) {
        col = dist > r - 1.5 ? BC.rim : dx < -r * 0.35 ? BC.lt : dx > r * 0.35 ? BC.dk : BC.md;
        if (dy < 2) col = BC.rim;
        if (seam && nearest - 1 < filled && nearest < filled) col = (glow === nearest || glow === nearest - 1) ? BC.gold2 : BC.gold;
        if (glow === pi && dist > r - 1.5) col = BC.gold2;
      } else if (dist > r - 1.2 || dy < 1 || ((x + y) % 7 === 0)) col = (dist > r - 1.2 || dy < 1) ? BC.ghost2 : BC.ghost;
    } else if (y >= cy + r - 1 && y < cy + r + 5 && Math.abs(dx) < 13 && filled > 0) col = BC.foot;
    if (col) { const o = (y * 100 + x) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; }
  }
  bctx.putImageData(img, 0, 0);
}
function goldDust(t) { for (let k = 0; k < 60; k++) { const x = h1(k) * W, y = (h1(k + 60) * H - t * (4 + h1(k) * 6)) % H; R(x, (y + H) % H, 1, 1, Math.sin(t * 3 + k) > 0.6 ? '#f2c14e' : '#4a3a20'); } }

// ---------------------------------------------------------------- train
function rails(ry, off) { R(0, ry, W, 1, '#9aa0d8'); repeat(off, 8, x => R(x, ry + 1, 4, 2, '#4a4f8a')); for (let k = 0; k < 20; k++) R(((h1(k) * W - off * 0.5) % W + W) % W, ry + 4 + h1(k + 5) * 6, 1, 1, '#6a70c0'); }
function drawTrain(x, ry, t, moving, steam) {
  x = Math.round(x);
  for (let c = 0; c < 3; c++) {
    const cx = x + c * 58;
    R(cx, ry - 27, 54, 21, '#23305e'); R(cx - 1, ry - 29, 56, 3, '#141c3a'); R(cx, ry - 9, 54, 2, '#d4a84a');
    for (let w = 0; w < 4; w++) { R(cx + 5 + w * 12, ry - 23, 8, 8, '#ffe08a'); if (h1(c * 4 + w) > 0.45) { R(cx + 8 + w * 12, ry - 20, 3, 5, '#2a2030'); R(cx + 8 + w * 12, ry - 21, 3, 1, '#2a2030'); } }
    circ(cx + 10, ry - 4, 3, '#141414'); circ(cx + 44, ry - 4, 3, '#141414'); R(cx + 54, ry - 11, 4, 2, '#555');
  }
  const lx = x + 3 * 58;
  R(lx, ry - 23, 44, 16, '#4a3a5e'); R(lx, ry - 22, 44, 3, '#6a5a82'); R(lx, ry - 23, 44, 1, '#d4a84a'); R(lx + 14, ry - 23, 2, 16, '#d4a84a'); R(lx + 30, ry - 23, 2, 16, '#d4a84a'); R(lx, ry - 8, 44, 1, '#d4a84a');
  R(lx - 2, ry - 35, 18, 28, '#7a2a3a'); R(lx - 2, ry - 35, 2, 28, '#9a3a4a'); R(lx + 3, ry - 31, 8, 7, '#ffe08a'); R(lx - 4, ry - 37, 22, 3, '#2a1a2a'); R(lx - 4, ry - 37, 22, 1, '#d4a84a');
  R(lx + 34, ry - 35, 6, 12, '#2a1a2a'); R(lx + 32, ry - 37, 10, 3, '#d4a84a');
  R(lx + 44, ry - 20, 3, 6, '#fff6c0'); R(lx + 47, ry - 18, 1, 2, '#fff6c0');
  for (let k = 0; k < 30; k++) if (h1(k + Math.floor(t * 10)) > 0.55) R(lx + 49 + k * 1.6, ry - 17 + (h1(k * 3) - 0.5) * k * 0.4, 1, 1, '#fff6c0');
  for (let k = 0; k < 6; k++) R(lx + 44, ry - 7 + k, 6 - k, 1, '#a83a3a');
  for (const wx of [lx + 8, lx + 22]) { circ(wx, ry - 5, 5, '#a83a3a'); circ(wx, ry - 5, 2, '#1a1a1a'); }
  circ(lx + 38, ry - 4, 3, '#a83a3a');
  const a = t * (moving ? 9 : 0); R(lx + 8 + Math.cos(a) * 3, ry - 5 + Math.sin(a) * 3, 15, 1, '#d8d8e8');
  if (steam) for (const s of steam) alpha(clamp(s.life, 0, 1) * 0.8, () => circ(s.x, s.y, s.r, '#e0e4ff'));
}
function steamTick(steam, sx, sy, dt, rate) {
  if (rnd() < rate) steam.push({ x: sx, y: sy, vx: -20 - rnd() * 20, vy: -18 - rnd() * 10, r: 2, life: 1.4 });
  for (let k = steam.length - 1; k >= 0; k--) { const s = steam[k]; s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += dt * 4; if (s.life <= 0) steam.splice(k, 1); }
}

// ================================================================ SCENES
const G = { scene: null, t: 0, shake: 0 };
function setScene(s) { if (G.scene && G.scene.exit) G.scene.exit(); clearUI(); parts.length = 0; G.scene = s; s.enter && s.enter(); }

// ---------------------------------------------------------------- the hero-montage intro (original, not any studio's)
function drawHero(hero, x, y, s, before) {
  const b = pibBox(x, y, s), k = HK, L = b.left * k, T0 = b.top * k, w = b.w * k, h = b.h * k, g = hctx;
  g.save();
  if (before) {
    if (hero === 'cape') { g.fillStyle = '#d8303a'; g.beginPath(); g.moveTo(L + .22 * w, T0 + .55 * h); g.lineTo(L + .7 * w, T0 + .55 * h); g.lineTo(L + 1.02 * w, T0 + 1.25 * h); g.lineTo(L - .1 * w, T0 + 1.25 * h); g.closePath(); g.fill(); }
    g.restore(); return;
  }
  if (hero === 'cape') { g.fillStyle = '#ffd04a'; star(g, L + .43 * w, T0 + .86 * h, .07 * w); }
  else if (hero === 'mask') { g.fillStyle = 'rgba(20,20,40,0.92)'; g.beginPath(); g.roundRect(L + .2 * w, T0 + .26 * h, .52 * w, .16 * h, .06 * h); g.moveTo(L + .385 * w, T0 + .34 * h); g.ellipse(L + .34 * w, T0 + .34 * h, .045 * w, .05 * h, 0, 0, 7); g.moveTo(L + .635 * w, T0 + .34 * h); g.ellipse(L + .59 * w, T0 + .34 * h, .045 * w, .05 * h, 0, 0, 7); g.fill('evenodd'); g.fillStyle = '#20202e'; g.fillRect(L + .7 * w, T0 + .3 * h, .14 * w, .03 * h); }
  else if (hero === 'astro') { g.strokeStyle = 'rgba(230,250,255,0.9)'; g.lineWidth = Math.max(2, w * .012); g.fillStyle = 'rgba(170,230,255,0.16)'; g.beginPath(); g.ellipse(L + .46 * w, T0 + .38 * h, .4 * w, .5 * h, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(L + .3 * w, T0 + .16 * h, .05 * w, .1 * h, -.5, 0, 7); g.fill(); }
  else if (hero === 'ninja') { g.fillStyle = '#d8303a'; g.fillRect(L + .2 * w, T0 + .14 * h, .52 * w, .07 * h); g.fillRect(L + .7 * w, T0 + .16 * h, .16 * w, .04 * h); g.fillRect(L + .72 * w, T0 + .2 * h, .12 * w, .03 * h); g.fillStyle = '#fff'; g.fillRect(L + .43 * w, T0 + .15 * h, .05 * w, .05 * h); }
  else if (hero === 'wizard') { g.fillStyle = '#6a3ac8'; g.beginPath(); g.moveTo(L + .18 * w, T0 + .1 * h); g.lineTo(L + .74 * w, T0 + .1 * h); g.lineTo(L + .5 * w, T0 - .55 * h); g.closePath(); g.fill(); g.fillStyle = '#ffd04a'; star(g, L + .47 * w, T0 - .12 * h, .05 * w); star(g, L + .55 * w, T0 - .3 * h, .03 * w); }
  else if (hero === 'crown') { g.fillStyle = '#ffd04a'; g.beginPath(); g.moveTo(L + .26 * w, T0 + .06 * h); g.lineTo(L + .26 * w, T0 - .16 * h); g.lineTo(L + .36 * w, T0 - .04 * h); g.lineTo(L + .46 * w, T0 - .22 * h); g.lineTo(L + .56 * w, T0 - .04 * h); g.lineTo(L + .66 * w, T0 - .16 * h); g.lineTo(L + .66 * w, T0 + .06 * h); g.closePath(); g.fill(); g.fillStyle = '#d8303a'; g.fillRect(L + .44 * w, T0 - .06 * h, .04 * w, .04 * h); }
  g.restore();
}
function star(g, cx, cy, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); }
function BootScene() {
  return { tapOK: true, enter() { showCenter(`<div class="blink">▶ Space / tap</div>`); }, update() { if (hit('a')) { audioInit(); setScene(IntroScene()); } for (let d = 0; d <= 9; d++) if (hit('d' + d)) { const k = d === 0 ? 9 : d - 1; if (k < N) startAt(k); } }, draw() { R(0, 0, W, H, '#000'); } };
}
function IntroScene() {
  const srcs = []; S.stations.forEach(st => (st.photos || []).forEach(p => srcs.push(p.src)));
  for (let i = srcs.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [srcs[i], srcs[j]] = [srcs[j], srcs[i]]; }
  const heroes = ['cape', 'mask', 'astro', 'ninja', 'wizard', 'crown'], tints = ['#d8303a', '#3a6ae0', '#ffd04a', '#8a3ad8', '#3ac0a0'];
  let t = 0, next = 0.2, k = 0, ph = 'flip', slam = false; const panels = [];
  const end = () => { if (ph === 'x') return; ph = 'x'; setScene(TitleScene(true)); };
  const poly = (shape, dir, off) => { // slanted comic panels
    const sl = 40 * dir;
    if (shape === 0) return [[off - 20, 0], [W + off + 20, 0], [W + off - 20, H], [off - 60, H]];
    if (shape === 1) return [[off + 20 + sl, 0], [W + off, 0], [W + off, H], [off + 20 - sl, H]];
    if (shape === 2) return [[off, 10], [W + off, -10], [W + off, H + 10], [off, H - 10]];
    return [[off - 30, 0], [W * 0.7 + off, 0], [W + off + 30, H], [off, H]];
  };
  const clipPoly = (g, pts, sc) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * sc, y * sc) : g.moveTo(x * sc, y * sc)); g.closePath(); g.clip(); };
  return {
    tapOK: true,
    enter() { setMusic(null); hideCenter(); },
    update(dt) {
      t += dt;
      if (hit('a') || hit('skip')) { end(); return; }
      if (ph === 'flip' && t >= next) {
        next = t + Math.max(0.13, 0.36 - t * 0.06);
        panels.push({ pib: k % 3 === 1, src: srcs[k % srcs.length], hero: heroes[Math.floor(k / 3) % heroes.length], born: t, dir: k % 2 ? 1 : -1, shape: k % 4, tint: tints[k % tints.length] });
        if (panels.length > 3) panels.shift(); k++;
        tone(140 + (k % 5) * 40, 0.12, 'sawtooth', 0.035, 500); tone(70, 0.08, 'square', 0.05, -20);
        if (t > 4.3) { ph = 'zoom'; t = 0; }
      }
      if (ph === 'zoom' && t > 1.3 && !slam) { slam = true; G.shake = 8; G.flash = 0.15; [48, 55, 60, 64, 67].forEach((m, i) => tone(midi(m), 1.4, 'square', 0.04, 0, i * 0.02)); tone(55, 1.2, 'sawtooth', 0.08, -20);
        showCenter(`<div class="title gt slam">${esc(S.gameTitle || 'Saving Pibble')}</div>`); }
      if (ph === 'zoom' && t > 3.4) end();
    },
    draw() {
      R(0, 0, W, H, '#05060f');
      for (let i = 0; i < 70; i++) { const y = h1(i) * H, sp = 200 + h1(i + 3) * 500, x = ((h1(i + 7) * W * 3 - G.t * sp) % (W + 60) + W + 60) % (W + 60) - 30; R(x, y, 6 + h1(i) * 18, 1, h1(i + 2) > 0.5 ? '#4af0ff' : '#8a7ad8'); }
      if (ph === 'flip') {
        for (const p of panels) {
          const a = clamp((t - p.born) / 0.16, 0, 1), e = 1 - (1 - a) * (1 - a), off = p.dir * (1 - e) * W * 1.1;
          const pts = poly(p.shape, p.dir, off), zoom = 1 + (t - p.born) * 0.12;
          ctx.save(); clipPoly(ctx, pts, 1);
          if (!p.pib) { const th = thumb(p.src, 96, 54); if (th) ctx.drawImage(th, off - (zoom - 1) * 160, -(zoom - 1) * 90, W * zoom, H * zoom); else R(0, 0, W, H, '#222'); alpha(0.22, () => R(0, 0, W, H, p.tint)); }
          else { R(0, 0, W, H, p.tint); for (let r = 0; r < 14; r++) { const a2 = r / 14 * Math.PI * 2 + t; alpha(0.25, () => line(160 + off, 90, 160 + off + Math.cos(a2) * 300, 90 + Math.sin(a2) * 300, '#ffffff')); } }
          ctx.restore();
          R(0, 0, 0, 0, '#000');
          if (p.pib && p === panels[panels.length - 1]) {
            hctx.save(); clipPoly(hctx, pts, HK);
            const s = 6.4 * zoom, x = 160 + off - 8 * s, y = 196 - 11 * s;
            drawHero(p.hero, x, y, s, true); drawPibble(x, y, 1, G.t, s); drawHero(p.hero, x, y, s, false);
            hctx.restore();
          }
          // panel edges
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.stroke();
        }
      } else {
        // zoom out into a collage of everything
        const z = 1 + Math.max(0, 1 - t / 1.2) ** 2 * 3, cw = 64 * z, ch = 36 * z, cols = 7, rows = 7;
        const ox = 160 - cols * cw / 2, oy = 90 - rows * ch / 2;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const i = (r * cols + c), src = srcs[i % srcs.length], th = thumb(src, 64, 36), x = ox + c * cw, y = oy + r * ch;
          if (th) ctx.drawImage(th, x + 1, y + 1, cw - 2, ch - 2);
          alpha(0.25, () => R(x, y, cw, ch, tints[i % tints.length]));
        }
        if (slam) { alpha(0.55, () => R(0, 0, W, H, '#05060f')); drawPibble(160 - 8 * 2.2, 18 + Math.sin(G.t * 2) * 2, 1, G.t, 2.2); }
      }
    },
  };
}

function TitleScene(fromIntro) {
  let t = 0, tx = -260, step = 0; const steam = [];
  const show = () => {
    if (step === 0) showCenter(`<div class="title gt ${fromIntro ? '' : 'fadein'}">${esc(S.gameTitle || 'Saving Pibble')}</div><div class="blink">▶ Space / tap</div><div class="quizchip">🎮 Class Quiz <small>[Q]</small></div>`);
    else if (step === 3) {
      const box = (k, jp, en) => `<div class="cbox"><div class="ck">${k}</div>${esc(en)}</div>`;
      showCenter(`<div class="sub">Controls</div><div class="cgrid fadein">` +
        box(isTouch ? '◀ ▶' : '← → / A D', 'いどう', 'move') + box(isTouch ? 'A' : 'Space', 'ジャンプ（2回でダブル）', 'jump (twice = double jump)') + box(isTouch ? '🍔' : 'X', 'うつ', 'shoot') +
        box(isTouch ? '▲' : '▲ / W', 'えらぶ・えいご', 'choose / show English') + box(isTouch ? '言/A' : 'L', '言語', 'Japanese / English') + `</div><div class="blink">▶</div>`);
    }
    else if (step === 2) { const e = centerEl.querySelector('.sub'); if (e) { e.style.visibility = 'visible'; e.classList.add('fadein'); } }
    else showCenter(`<div class="title fadein">${ruby(S.subtitle.jp)}</div><div class="sub" style="visibility:hidden">${esc(S.subtitle.en)}</div><div class="blink">▶</div>`);
  };
  return {
    tapOK: true,
    enter() { setMusic('train'); show(); },
    update(dt) {
      t += dt; tx += 34 * dt; if (tx > W + 20) tx = -260; steamTick(steam, tx + 3 * 58 + 37, 108, dt, 0.4);
      if (hit('a')) { audioInit(); step++; if (step < 4) { sfx.blip(); show(); } else { resetRun(); transition('#000', 0.6, () => setScene(OpeningScene())); } }
      for (let d = 0; d <= 9; d++) if (hit('d' + d)) { const k = d === 0 ? 9 : d - 1; if (k < N) transition('#000', 0.4, () => startAt(k)); }
    },
    draw() { THEMES.space.bg(t * 12, t); if (step < 3) { rails(145, t * 34); drawTrain(tx, 145, t, true, steam); } if (step === 0) drawPibble(146, 18 + Math.sin(t * 2) * 2, 1, t, 2.2); },
  };
}
function resetRun() { resetLook(); G.weapon = null; G.taughtFire = false; }
// start at station i (also used by the number keys): rebuild what you've become so far
function startAt(i, keep) {
  G.shards = i;
  if (!keep) {
    resetLook(); G.weapon = i > 0 ? 'burger' : null;
    for (let k = 0; k < i; k++) { const st = S.stations[k]; (st.photos || []).forEach(p => { applyLook(p.look); if (p.weapon) G.weapon = p.weapon; }); if (st.raid && st.raid.weapon) G.weapon = st.raid.weapon === 'all' ? 'combo' : st.raid.weapon; if (st.stadium) G.weapon = 'shake'; }
    LOOK.ride = null; LOOK.fx = null;
  }
  setScene(TrainScene(i));
}

function TrainScene(i) {
  const st = S.stations[i]; let t = 0, x = -280, stopped = false, signShown = false, leaving = false; const steam = []; const target = 20;
  return {
    tapOK: true,
    enter() { setMusic('train'); },
    update(dt) {
      t += dt;
      if (!stopped) { x += Math.max(18, (target - x) * 2.0) * dt; if (x >= target - 0.5 || hit('a')) { x = target; stopped = true; sfx.door(); } }
      steamTick(steam, x + 3 * 58 + 37, 96, dt, stopped ? 0.12 : 0.5);
      if (stopped && !signShown) {
        signShown = true;
        const go = () => { showSign(i); setPrompt(T({ jp: 'Space ▶ おりる', en: 'Space ▶ Get off' })); this.ready = true; };
        go();
      }
      if (this.ready && !leaving && hit('a')) { leaving = true; transition('#fff', 0.45, () => setScene(PhotoScene(i))); }
    },
    draw() { THEMES.space.bg(t * 6 + i * 80, t); rails(132, stopped ? 0 : t * 60); drawTrain(x, 132, t, !stopped, steam); },
  };
}
function showSign(i) {
  const st = S.stations[i], prev = S.stations[i - 1], next = S.stations[i + 1];
  signEl.innerHTML = `<div class="sg-when">${T(st.when)}</div><div class="sg-kana">${esc(st.era.kana || '')}</div><div class="sg-name">${ruby(st.era.jp)}</div><div class="sg-en">${esc(st.era.en || '')}</div>
    <div class="sg-bar"><span>◀ ${prev ? esc(plain(prev.era.jp)) : 'しゅっぱつ'}</span><span>${i + 1} / ${N}</span><span>${next ? esc(plain(next.era.jp)) : 'しゅうてん'} ▶</span></div>`;
  signEl.classList.remove('hidden');
}

function PhotoScene(i) {
  const st = S.stations[i]; let t = 0, phase = 'develop', went = false;
  return {
    tapOK: true,
    enter() { buildPolaroid(i); polEl.classList.remove('hidden'); polEl.style.transform = 'translate(-50%,-50%) rotate(-3deg)'; applyDevelop(0); },
    update(dt) {
      t += dt;
      if (phase === 'develop') {
        if (hit('a')) t = 2.6; const p = Math.min(1, t / 2.6); applyDevelop(p);
        if (p >= 1) { phase = 'talk'; say(st.memory, () => { phase = 'ready'; setPrompt(T({ jp: 'Space ▶ 写真の中へ', en: 'Space ▶ Step into the photo' })); }); }
      } else if (phase === 'ready' && hit('a')) { phase = 'zoom'; t = 0; setPrompt(''); sfx.warp(); }
      else if (phase === 'zoom') {
        const z = Math.min(1, t / 1.1), e = z * z * z;
        polEl.style.transform = `translate(-50%,-50%) rotate(${(1 - z) * -3}deg) scale(${1 + e * 9})`;
        if (z >= 0.75 && !went) { went = true; transition('#fff', 0.35, () => setScene(StageScene(i))); }
      }
    },
    draw() { R(0, 0, W, H, '#120e18'); alpha(0.5, () => circ(160, 66, 90, '#221a2c')); for (let k = 0; k < 40; k++) R(h1(k) * W, (h1(k + 40) * H + G.t * (2 + h1(k) * 4)) % H, 1, 1, '#4a3e5a'); },
    exit() { polEl.style.transform = ''; },
  };
}
function applyDevelop(p) {
  const holder = $('photo').firstChild; if (!holder) return;
  holder.style.filter = `brightness(${(3 - 2 * p).toFixed(2)}) sepia(${(1 - p).toFixed(2)}) contrast(${(0.5 + 0.5 * p).toFixed(2)}) blur(${((1 - p) * 2).toFixed(1)}px)`;
}

function StageScene(i, part) {
  const st = S.stations[i]; let th = THEMES[st.theme]; let mode = null, phase = 'intro', t = 0, banner = 0;
  const cfg = {};
  if (st.whale && !part) { // Edo, outside: only the whale photo, on the lake. Grabbing it ends this part.
    cfg.photos = [st.photos[1]]; cfg.noGate = true; cfg.waterAt = 1; cfg.raid = null;
    cfg.onPhoto = (p, M) => { M.done = true; M.result = 'whale'; return true; };
  } else if (part === 'inside') {
    th = THEMES.whale; cfg.part = 'in'; cfg.photos = st.photos.slice(2); cfg.raid = { count: (st.whale.raid || {}).count || 16, start: 'enter' };
  } else if (st.stadium) {
    cfg.onPhoto = (p, M) => { if (M.pics.every(pc => pc.got)) { M.done = true; M.result = 'stadium'; return true; } return false; };
    cfg.noGate = true;
  }
  return {
    enter() {
      setMusic(part === 'inside' ? 'whale' : st.theme);
      if (!part) applyLook((st.photos[0] || {}).look);
      mode = MODES.explore(st, th, i, cfg); G.mode = mode;
      setHud(`<span class="inl">${T(st.era)}</span>`, mode.hud());
      const n = (cfg.photos || (st.photos || []).slice(1)).length;
      let lines;
      if (part === 'inside') lines = st.whale.inside;
      else {
        const hint = n ? { who: 'pibble', jp: `かくれた[写真|しゃしん]を${n}まい[見|み]つけて、とりいへ[行|い]こう！`, en: `Find the ${n} hidden photo${n > 1 ? 's' : ''}, then go to the torii gate!` }
                       : { who: 'pibble', jp: 'とりいまで[行|い]こう！', en: 'Explore, then head to the torii gate!' };
        if (st.whale) Object.assign(hint, { jp: '[湖|みずうみ]に[写真|しゃしん]があります！[泳|およ]いで！', en: "There's a photo on the lake! Swim for it!" });
        if (st.stadium) Object.assign(hint, { jp: `かくれた[写真|しゃしん]を${n}まい[見|み]つけよう！`, en: `Find the ${n} hidden photos!` });
        lines = [...(st.intro || []), hint];
        if (!G.taughtJump) { G.taughtJump = true; lines.push({ who: 'pibble', jp: 'スペースでジャンプ。[空中|くうちゅう]でもう[一回|いっかい]スペース！', en: 'Space to jump — press Space again in the air to double jump!' }); }
        if (LOOK.back === 'guitar' && !G.taughtGuitar) { G.taughtGuitar = true; lines.push({ who: 'pibble', jp: 'ギターは▼（またはS）！', en: 'Guitar: press ▼ (or S)!' }); }
      }
      say(lines, () => { phase = 'play'; });
    },
    update(dt) {
      t += dt;
      if (phase === 'play') {
        mode.update(dt, t);
        if (hit('skip')) { mode.done = true; if (st.whale && !part) mode.result = 'whale'; if (st.stadium) mode.result = 'stadium'; }
        setHud(`<span class="inl">${T(st.era)}</span>`, mode.hud());
        if (mode.done && !dlg.active) {
          mode.dispose && mode.dispose();
          if (mode.result === 'whale') { phase = 'x'; transition('#000', 0.4, () => setScene(WhaleScene(i))); return; }
          if (mode.result === 'stadium') { phase = 'x'; transition('#fff', 0.6, () => setScene(StadiumScene(i))); return; }
          if (part === 'inside') { phase = 'x'; transition('#000', 0.5, () => setScene(HQScene(i))); return; }
          phase = 'clear'; banner = 0; sfx.ok(); setPrompt(''); showCenter(`<div class="banner">${T({ jp: 'クリア！', en: 'Clear!' })}</div>`);
        }
      } else if (phase === 'clear') {
        banner += dt; if (banner > 1.7) { phase = 'out'; transition('#000', 0.5, () => setScene(ShardScene(i))); }
      }
    },
    draw() { mode && mode.draw(t); },
    exit() { mode && mode.dispose && mode.dispose(); },
  };
}

function ShardScene(i) {
  const st = S.stations[i]; let t = 0, phase = 'fly', landed = false;
  return {
    tapOK: true,
    enter() { setMusic('train'); renderBowl(i, -1); showCenter(`<div class="shardtxt">${T({ jp: `[金継|きんつ]ぎのかけら ${i + 1} / ${N}`, en: `Kintsugi shard ${i + 1} / ${N}` })}</div>`, 'top'); },
    update(dt) {
      t += dt;
      if (!landed && (t > 1.2 || hit('a'))) { landed = true; t = Math.max(t, 1.2); renderBowl(i + 1, i); sfx.ok(); burst(160, 90, 30, ['#f2c14e', '#fff0a0', '#fff'], 80, 0.9, 30); }
      if (landed && phase === 'fly' && t > 1.9) { phase = 'talk'; say(st.outro, () => { phase = 'done'; nextFrom(i); }); }
    },
    draw() {
      R(0, 0, W, H, '#0e0a14'); goldDust(t); ctx.drawImage(bowlCv, 110, 70);
      if (!landed) { const p = t / 1.2, y = -10 + p * p * 100; const ang = Math.PI * (i + 0.5) / N; tri(160, y + 6, 5, 10, '#cdb9a2'); R(155, y + 5, 11, 1, '#f2c14e'); void ang; }
      drawParts(0);
    },
  };
}
function nextFrom(i) {
  const st = S.stations[i];
  if (i + 1 >= N) { transition('#000', 0.8, () => setScene(GalleryScene())); return; }
  if (st.exit === 'tamatebako') transition('#000', 0.5, () => setScene(TamatebakoScene(i + 1)));
  else transition('#000', 0.5, () => setScene(TrainScene(i + 1)));
}

function TamatebakoScene(nextI) {
  let t = 0, opened = false, went = false; const smoke = [];
  return {
    tapOK: true,
    enter() { setMusic(null); showCenter(`<div class="inl">${T({ jp: '[浦島太郎|うらしまたろう]の[玉手箱|たまてばこ]…', en: "Urashima Tarō's treasure box…" })}</div>`, 'top'); setPrompt(T({ jp: 'Space ▶ あける', en: 'Space ▶ Open it' })); },
    update(dt) {
      t += dt;
      if (!opened && (hit('a') || t > 6)) { opened = true; t = 0; sfx.warp(); setPrompt(''); }
      if (opened) {
        for (let k = 0; k < 4; k++) smoke.push({ x: 160 + (rnd() - 0.5) * 30, y: 98, vx: (rnd() - 0.5) * 70, vy: -20 - rnd() * 50, r: 3 + rnd() * 3 });
        for (const s of smoke) { s.x += s.vx * dt; s.y += s.vy * dt; s.r += dt * 16; }
        if (t > 2.4 && !went) { went = true; transition('#fff', 0.7, () => setScene(TrainScene(nextI))); }
      }
    },
    draw() {
      sky(['#050814', '#0a1028', '#101a3c'], 120); starfield(0, t, 110);
      R(0, 120, W, 60, '#0c2244'); for (let k = 0; k < 24; k++) R(((h1(k) * W + Math.sin(t + k) * 8) % W), 124 + h1(k + 3) * 52, 8, 1, '#2a4a7a');
      const lid = opened ? Math.min(t * 40, 30) : Math.sin(t * 6) * 0.6;
      if (opened) alpha(0.4, () => { for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.25; line(160, 100, 160 + Math.cos(a) * 120, 100 + Math.sin(a) * 120, '#fff6c0'); } });
      R(134, 102, 52, 32, '#1a1018'); R(134, 102, 52, 1, '#d4a84a'); R(134, 133, 52, 1, '#d4a84a'); R(134, 102, 1, 32, '#d4a84a'); R(185, 102, 1, 32, '#d4a84a');
      R(158, 102, 4, 32, '#c8343c'); R(134, 116, 52, 4, '#c8343c');
      const ly = Math.round(94 - lid); R(131, ly, 58, 9, '#22141e'); R(131, ly, 58, 1, '#d4a84a'); R(131, ly + 8, 58, 1, '#d4a84a'); R(158, ly, 4, 9, '#c8343c');
      if (!opened) { R(154, 98, 12, 4, '#c8343c'); R(156, 102, 3, 6, '#c8343c'); R(161, 102, 3, 6, '#c8343c'); }
      for (const s of smoke) alpha(0.75, () => circ(s.x, s.y, s.r, '#eef0fa'));
      if (opened) alpha(clamp((t - 1) / 1.4, 0, 1), () => R(0, 0, W, H, '#ffffff'));
    },
  };
}

function GalleryScene() {
  // walk past every photo of the journey, hung on a string like a timeline
  const items = []; let x = 200;
  S.stations.forEach((st, si) => {
    items.push({ x, sign: st, si }); x += 70;
    (st.photos || []).forEach(p => { items.push({ x, p, st }); x += 74; });
    x += 20;
  });
  const end = x + 120; let t = 0, cam = 0, px = 40, done = false, shown = -1;
  const P = newPlayer(3); P.y = 150 - P.h;
  return {
    tapOK: false,
    enter() { setMusic('end'); setPrompt(T({ jp: 'Space ▶ はやく', en: 'hold Space ▶ faster' })); },
    update(dt) {
      t += dt; const sp = keys.a || keys.right ? 220 : 60; px += sp * dt; P.x = px; P.onGround = true; P.vx = sp; P.at += dt * sp / 9; P.face = 1; trailPush(P);
      cam = clamp(px - W * 0.35, 0, end - W);
      let cur = -1; for (let k = 0; k < items.length; k++) if (items[k].sign && items[k].x - 20 <= px) cur = k;
      if (cur !== shown && cur >= 0) { shown = cur; const st = items[cur].sign; showCenter(`<div class="gal">${T(st.era)}<div class="gal-age inl">${T(st.age)}</div></div>`, 'galpos'); }
      if (!done && px > end - 60) { done = true; transition('#000', 0.9, () => setScene(EndingScene())); }
    },
    draw() {
      sky(['#06061a', '#0c0c2a', '#141438', '#1c1c48']); starfield(cam * 0.1, t, 150);
      R(0, 150, W, 30, '#2a2036'); R(0, 150, W, 2, '#4a3a5a');
      // string
      for (let sx = 0; sx < W; sx++) { const wx = sx + cam; R(sx, 40 + Math.round(Math.sin(wx / 31) * 3), 1, 1, '#8a7a6a'); }
      for (const it of items) {
        const sx = Math.round(it.x - cam); if (sx < -60 || sx > W + 60) continue;
        if (it.sign) { R(sx - 1, 96, 2, 54, '#5a4a3a'); R(sx - 18, 92, 36, 18, '#f6f6f0'); R(sx - 18, 106, 36, 4, '#2a7a3a'); ptext(String(it.si + 1), sx - (it.si >= 9 ? 4 : 2), 96, '#1a1a1a'); continue; }
        const y = 40 + Math.round(Math.sin(it.x / 31) * 3), sway = Math.sin(t * 1.5 + it.x) * 1;
        const tw = 58, thh = 50; const th = thumb(it.p.src, tw, thh);
        R(sx - tw / 2 - 3 + sway, y + 4, tw + 6, thh + 11, '#f4f1e8'); R(sx - tw / 2 - 3 + sway, y + thh + 15, tw + 6, 1, '#9a9080');
        if (th) ctx.drawImage(th, Math.round(sx - tw / 2 + sway), y + 7); else R(sx - tw / 2, y + 7, tw, thh, '#3a3a4a');
        R(sx - 1, y - 1, 3, 6, '#c8a060');
      }
      drawCompanions(P, cam, 0, t); drawPlayer(P, cam, '#2a2a3a'); drawParts(cam);
    },
  };
}
// ---------------------------------------------------------------- opening: Pibble + the mission
function nightStation(t) {
  sky(['#05061a', '#0a0c26', '#12143a', '#1a1c48']); starfield(t * 2, t, 120); milkyWay(t);
  circ(262, 30, 10, '#fff4d0');
  for (let k = 0; k < 12; k++) { const x = k * 30 - 10; tri(x + 15, 128, 30, 12 + h1(k) * 14, '#0c0e24'); }
}
function OpeningScene() {
  let t = 0, ph = 'appear'; const steam = [], dogs = [];
  const P = newPlayer(3); P.x = 118; P.y = 152 - P.h; P.face = 1; P.onGround = true;
  return {
    tapOK: true, dlgTop: true,
    enter() { setMusic('train'); },
    update(dt) {
      t += dt; steamTick(steam, 20 + 3 * 58 + 37, 104, dt, 0.12);
      if (hit('skip')) { ph = 'x'; G.weapon = G.weapon || 'burger'; transition('#000', 0.4, () => startAt(0, true)); return; }
      if (ph === 'appear' && (t > 1.8 || hit('a'))) { ph = 'talk'; say(S.opening, () => { ph = 'dogs'; t = 0; sfx.bad(); G.shake = 4; }); }
      if (ph === 'dogs' || ph === 'alarm') {
        if (rnd() < 0.7) dogs.push({ x: -10 - rnd() * 20, y: 126 + rnd() * 6, v: 40 + rnd() * 40, col: PUP_COLS[Math.floor(rnd() * 5)], t: rnd() });
        for (const d of dogs) { d.x += d.v * dt; d.t += dt; }
        if (ph === 'dogs' && t > 1.4) { ph = 'alarm'; say(S.chase.alarm, () => { ph = 'go'; transition('#000', 0.5, () => setScene(ChaseScene())); }); }
      }
    },
    draw() {
      nightStation(t);
      for (const d of dogs) drawPuppy(d.x, d.y, 1, d.t, d.col);
      rails(146, 0); drawTrain(20, 146, t, false, steam);
      R(0, 152, W, 28, '#4a4a5e'); R(0, 152, W, 2, '#8a8aa0'); R(0, 154, W, 1, '#e8d070');
      R(210, 112, 2, 40, '#2a2a3a'); R(196, 104, 40, 12, '#f6f6f0'); R(196, 112, 40, 4, '#2a7a3a');
      drawPerson(P.x, 152, 1, 0, 3, '#2a2a3a');
      const a = clamp(t / 1.8, 0, 1);
      alpha(ph === 'appear' ? a : 1, () => drawPibble(140, 128 + Math.sin(t * 2.5) * 2, -1, t));
      if (ph === 'appear') alpha(1 - a, () => { for (let k = 0; k < 10; k++) R(140 + rnd() * 16, 128 + rnd() * 12, 3, 1, '#4af0ff'); });
      if (ph !== 'appear') for (let k = 0; k < 6; k++) { // the broken kintsugi pieces floating around Pibble
        const ang = t * 1.2 + k * Math.PI / 3, x = 148 + Math.cos(ang) * 24, y = 110 + Math.sin(ang) * 8;
        tri(x, y + 4, 3, 5, '#cdb9a2'); R(x - 3, y + 3, 7, 1, '#f2c14e');
      }
    },
  };
}

// ---------------------------------------------------------------- run on top of the train!
function ChaseScene() {
  const C = S.chase || {}; const RY = 128, carW = 150, gap = 18, nCars = 7, SPD = 260;
  const plats = [], vents = [], notes = [];
  let x = 0;
  for (let c = 0; c < nCars; c++) {
    plats.push({ x, y: RY, w: carW, h: 30, ground: true });
    if (c > 0 && c % 2 === 0) { const v = { x: x + 70, y: RY - 9, w: 16, h: 9, ground: true }; plats.push(v); vents.push(v); }
    plats.push({ x: x + carW - 4, y: RY + 18, w: gap + 8, h: 4 });
    if (c === 2 || c === 4 || c === 6) notes.push({ x: x + 110, y: RY - 8, got: false, k: notes.length });
    x += carW + gap;
  }
  const loco = { x, y: RY - 8, w: 230, h: 40, ground: true }; plats.push(loco);
  const endX = x + 230;
  const signs = (C.choices || []).map((c, k) => ({ ...c, x: loco.x + 46 + k * 66 }));
  const P = newPlayer(3); P.x = 30; P.y = RY - P.h;
  let crate = { x: carW + gap + 60, y: RY, kind: 'burger' };
  const pups = [], shots = []; let t = 0, camX = 0, swarmX = -160, spawnT = 1.2, killed = 0, ph = 'run', portal = 0, warn = 0;
  const foes = () => pups;
  function labels() {
    $('labels').innerHTML = signs.map((s, k) => `<div class="qlabel" id="sg${k}">${T(s)}</div>`).join('');
  }
  return {
    P, get signs() { return signs; }, enter() { setMusic('dino'); labels(); setPrompt(T({ jp: '→ [走|はし]れ！', en: '→ Run!' })); setTimeout(() => setPrompt(''), 2500); },
    update(dt) {
      t += dt;
      if (hit('skip')) { ph = 'x'; transition('#fff', 0.5, () => startAt(0, true)); return; }
      if (ph === 'x') return;
      physStep(P, plats, dt, { dbl: true, speed: 100 }); P.x = clamp(P.x, -30, endX - 8); trailPush(P);
      if (P.y > 200) { P.y = RY - 40; P.vy = 0; P.inv = 1; sfx.hurt(); }
      P.fcd -= dt;
      if (keys.b && G.weapon && P.fcd <= 0) { fireWeapon(P, shots, foes()); P.fcd = WEAPONS[G.weapon].cd; }
      updShots(shots, dt, plats, foes(), () => killed++, s => {
        if (s.x < swarmX + 34 && s.y > RY - 30) { swarmX -= 26; killed += 2; explode(s.x, s.y, 10, [], null); return true; } return false;
      });
      // the swarm keeps coming
      if (ph === 'run' || ph === 'choose') {
        const ramp = Math.min(1, t / 30); // slow at first so everyone can learn the controls
        swarmX += (28 + ramp * 57) * dt; swarmX = Math.max(swarmX, camX - 150);
        if (ph === 'choose') swarmX = Math.min(swarmX, loco.x - 70); // the swarm can't climb onto the engine
        spawnT -= dt;
        if (spawnT <= 0 && pups.filter(d => d.alive).length < (G.weapon ? 10 : 4)) { spawnT = (G.weapon ? 0.45 : 1.1) * (2 - ramp); pups.push(newPuppy(swarmX + 30, RY, 45 + ramp * 45 + rnd() * 25)); }
        if (P.x < swarmX + 30 && P.inv <= 0) { P.vx = 160; P.vy = -200; P.onGround = false; P.inv = 1; P.x = swarmX + 32; sfx.hurt(); G.shake = 4; swarmX -= 20; }
      }
      for (const d of pups) if (d.alive) {
        puppyStep(d, P, plats, dt, 260);
        // the engine is a safe zone: puppies stay off it, so you can pick a sign in peace
        if (d.x > loco.x - 14) { d.x = loco.x - 14; d.vx = Math.min(0, d.vx); }
        if (ph === 'run' && P.x < loco.x - 20) puppyBite(d, P);
      }
      for (let k = pups.length - 1; k >= 0; k--) if (!pups[k].alive) pups.splice(k, 1);
      if (crate && aabb(P, { x: crate.x - 4, y: crate.y - 60, w: 21, h: 60 })) {
        burst(crate.x + 6, crate.y - 6, 20, ['#d8303a', '#ffd04a', '#fff'], 80, 0.6, 60); crate = null; G.weapon = 'burger'; sfx.ok(); weaponBanner('burger');
        say(C.weapon || []);
      }
      for (const n of notes) if (!n.got && aabb(P, { x: n.x - 7, y: n.y - 60, w: 14, h: 60 })) { n.got = true; sfx.coin(); say([C.hints[n.k]]); }
      // pick where to go
      if (ph === 'run' && P.x > loco.x + 10 && P.onGround) { ph = 'choose'; say([C.question]); }
      if (ph === 'choose') {
        const sg = signs.find(s => Math.abs(P.x + 3 - s.x) < 14 && P.onGround);
        setPrompt(sg ? T({ jp: '▲ これにする', en: '▲ choose this' }) : '');
        if (sg && hit('up')) {
          if (sg.right) {
            ph = 'portal'; portal = 0; setPrompt(''); sfx.warp(); for (const d of pups) d.alive = false;
            say(C.right || [], () => { ph = 'warp'; });
          } else { sfx.bad(); swarmX += 40; const el = $('sg' + signs.indexOf(sg)); if (el) el.classList.add('wrong'); say([C.wrong]); }
        }
      }
      if (ph === 'portal' || ph === 'warp') { portal = Math.min(1, portal + dt * 0.6); swarmX -= 80 * dt; }
      if (ph === 'warp') { P.vx = 0; if (portal >= 1) { ph = 'x'; G.openingDone = true; transition('#fff', 0.8, () => startAt(0, true)); } }
      const tx = clamp(P.x - W * 0.4, -40, endX - W + 10); camX += (tx - camX) * Math.min(1, dt * 6);
      signs.forEach((s, k) => { const el = $('sg' + k); if (el) { el.style.left = ((s.x - camX) / W * 100) + '%'; el.style.top = ((loco.y - 20) / H * 100) + '%'; } });
      setHud(`<span class="inl">${T({ jp: '[銀河鉄道|ぎんがてつどう]の[上|うえ]', en: 'On the train roof' })}</span>`, `<span class="bonus">🐶${Math.max(1, 100 - killed)}</span>`);
    },
    draw() {
      const cx = Math.round(camX), off = t * SPD;
      sky(['#04051a', '#080a26', '#0e1036', '#161848']); starfield(off * 0.02 + cx * 0.05, t, 110); milkyWay(off * 0.01);
      circ(250, 26, 9, '#fff4d0');
      repeat(off * 0.08 + cx * 0.1, 90, (x, k) => tri(x + 45, 150, 50, 20 + h1(k) * 24, '#121432'));
      repeat(off * 0.3 + cx * 0.3, 60, (x, k) => { if (h1(k + 3) > 0.5) { R(x + 10, 134, 6, 18, '#1a1c3a'); for (let j = 0; j < 3; j++) if (h1(k * 3 + j) > 0.4) R(x + 11 + (j % 2) * 3, 136 + j * 5, 2, 2, '#ffd880'); } });
      R(0, 160, W, 20, '#0a0b1c');
      repeat(off + cx, 8, x => R(x, 162, 4, 2, '#3a3e70')); R(0, 161, W, 1, '#9aa0d8');
      // cars
      for (const p of plats) {
        const sx = Math.round(p.x - cx);
        if (p.h === 30) {
          R(sx, RY, p.w, 30, '#23305e'); R(sx - 1, RY - 1, p.w + 2, 3, '#4a5a98'); R(sx, RY, p.w, 1, '#7a8ad0'); R(sx, RY + 24, p.w, 2, '#d4a84a');
          for (let w = 0; w < 9; w++) R(sx + 8 + w * 16, RY + 8, 9, 9, '#ffe08a');
          circ(sx + 20, RY + 30, 4, '#141414'); circ(sx + p.w - 20, RY + 30, 4, '#141414');
        } else if (p === loco) {
          R(sx, RY - 8, p.w, 38, '#4a3a5e'); R(sx, RY - 8, p.w, 2, '#d4a84a'); R(sx, RY + 22, p.w, 2, '#d4a84a');
          R(sx + p.w - 26, RY - 30, 14, 22, '#2a1a2a'); R(sx + p.w - 28, RY - 32, 18, 3, '#d4a84a'); R(sx + p.w, RY + 2, 6, 10, '#fff6c0');
          for (const wx of [30, 80, 130, 180]) { circ(sx + wx, RY + 28, 7, '#a83a3a'); circ(sx + wx, RY + 28, 2, '#1a1a1a'); }
          for (let k = 0; k < 6; k++) { const a = (t * 2 + k * 0.4) % 2; alpha(clamp(1 - a / 2, 0, 1) * 0.7, () => circ(sx + p.w - 20 - a * 50, RY - 36 - a * 12, 3 + a * 4, '#c8ccec')); }
        } else if (p.h === 4) R(sx, p.y, p.w, 3, '#5a5a6a');
      }
      for (const v of vents) { const sx = Math.round(v.x - cx); R(sx, v.y, v.w, v.h, '#5a5a74'); R(sx, v.y, v.w, 2, '#8a8aa4'); }
      for (const sg of signs) { const sx = Math.round(sg.x - cx); R(sx - 1, loco.y - 16, 2, 16, '#c8c8d0'); R(sx - 14, loco.y - 22, 28, 8, '#f6f6f0'); }
      for (const n of notes) if (!n.got) { const sx = Math.round(n.x - cx), b = Math.round(Math.sin(t * 4 + n.k) * 1.5); alpha(0.4, () => circ(sx, n.y - 5 + b, 7, '#fff6c0')); R(sx - 4, n.y - 9 + b, 8, 7, '#f4ecd0'); R(sx - 3, n.y - 7 + b, 6, 1, '#8a7a6a'); R(sx - 3, n.y - 5 + b, 5, 1, '#8a7a6a'); }
      if (crate) drawCrate(crate.x - cx, crate.y, t, 'burger');
      // the giant swarm
      const bx = Math.round(swarmX - cx);
      for (let k = 0; k < 46; k++) { const px = bx - 60 + h1(k) * 90 + Math.sin(t * 9 + k) * 3, py = RY - (h1(k + 50) * 34) + Math.abs(Math.sin(t * 10 + k)) * -4; drawPuppy(px, py, 1, t + k, PUP_COLS[k % 5]); }
      alpha(0.35, () => { for (let k = 0; k < 8; k++) circ(bx - 40 + k * 10, RY - 4 + Math.sin(t * 7 + k) * 2, 6, '#c8b8a0'); });
      for (const d of pups) drawPuppy(d.x - cx, d.y, d.face, d.t, d.col);
      drawCompanions(P, cx, 0, t, true);
      drawPlayer(P, cx, '#2a2a3a'); drawShots(shots, cx, 0, t); drawParts(cx);
      if (portal > 0) { const r = portal * 46; for (let k = 0; k < 3; k++) alpha(0.5, () => circ(250, 70, r - k * 10, ['#8a6af0', '#4af0ff', '#ffffff'][k])); for (let k = 0; k < 16; k++) { const a = t * 4 + k * 0.4; R(250 + Math.cos(a) * r, 70 + Math.sin(a) * r * 0.9, 2, 2, '#fff6c0'); } }
    },
    exit() { $('labels').innerHTML = ''; },
  };
}

// ---------------------------------------------------------------- the whale rises out of the lake
function drawWhale(x, y, mouth, t) {
  x = Math.round(x); y = Math.round(y);
  for (let k = 0; k < 7; k++) circ(x + 20 + k * 18, y + 18 + Math.sin(k * 0.6) * 3, 26 - Math.abs(k - 3) * 3, '#2a4a78');
  R(x - 2, y + 22, 150, 24, '#2a4a78'); R(x + 2, y + 34, 130, 12, '#c8d8e8');
  for (let k = 0; k < 9; k++) R(x + 8 + k * 14, y + 36, 1, 10, '#8aa0b8');
  tri(x + 150, y + 30, 14, 26, '#2a4a78');
  R(x + 24, y + 14, 4, 4, '#fff'); R(x + 25, y + 15, 2, 2, '#111');
  if (mouth > 0) { R(x - 4, y + 26, 40, Math.round(mouth * 16), '#5a0a1a'); for (let k = 0; k < 6; k++) R(x + k * 6, y + 26, 2, 3, '#f4f4f4'); }
  for (let k = 0; k < 5; k++) { const a = (t * 1.5 + k * 0.2) % 1; R(x + 60 + (k - 2) * 3 * a * 4, y - 8 - a * 26, 2, 3, '#cfefff'); }
}
function poly(pts, c) { ctx.fillStyle = c; ctx.beginPath(); pts.forEach((q, k) => k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); }
// the whale bursting straight up out of the lake, jaws wide open. (0,0) = the jaw hinge.
function drawBreach(cx, ty, open, t, ang = 0) {
  const lerp = (a, b, u) => a + (b - a) * u;
  ctx.save(); ctx.translate(Math.round(cx), Math.round(ty)); ctx.rotate(ang);
  for (let k = 0; k < 11; k++) circ(0, 8 + k * 14, 31 - k * 0.9, '#2a4a78');
  R(6, 2, 20, 150, '#c8d8e8'); for (let k = 0; k < 5; k++) R(9 + k * 4, 6, 1, 144, '#8aa0b8');
  for (const [bx, by] of [[-22, 30], [-18, 52], [-25, 70], [-14, 88]]) { R(bx, by, 3, 2, '#9aa8b8'); R(bx + 1, by - 1, 1, 1, '#c8d0d8'); }
  const L = [lerp(-3, -52, open), lerp(-30, -40, open)], Rt = [lerp(3, 52, open), lerp(-30, -40, open)];
  if (open < 0.6) circ(0, 0, 26, '#2a4a78');
  if (open > 0.05) {
    poly([[-24, 6], L, [0, -20 * open], Rt, [24, 6]], '#4a0614');
    circ(0, 2, Math.round(10 * open + 2), '#c84a5a');
    for (let k = 1; k < 8; k++) { const u = k / 8; R(lerp(-20, L[0], u) + 2, lerp(4, L[1], u), 3, 2, '#f4f4f4'); R(lerp(20, Rt[0], u) - 4, lerp(4, Rt[1], u), 3, 2, '#f4f4f4'); }
  }
  poly([[-31, 14], L, [-18, 6]], '#2a4a78'); poly([[31, 14], Rt, [18, 6]], '#c8d8e8');
  poly([[-31, 14], [-31, 4], L], '#2a4a78'); poly([[31, 14], [31, 4], Rt], '#2a4a78');
  R(-24, 16, 6, 6, '#fff'); R(-22, 17, 3, 3, '#111');
  ctx.restore();
}
function WhaleScene(i) {
  // calm lake → a shadow under you → the whale EXPLODES out of the water, mouth open → CHOMP → it dives.
  const st = S.stations[i], W8 = st.whale, WY = 118; let t = 0, ph = 'calm', T0 = 0;
  let by = 230, open = 1, ang = 0, bx = 170, vy = 0, eaten = false, wy = 200, raftOn = true;
  const P = newPlayer(ageOf(i, st)); fitRide(P); P.x = 166; P.y = WY - P.h + 2; P.onGround = true; P.face = 1;
  const pib = { x: P.x - 22, y: P.y - 18, s: 1 };
  const go = n => { ph = n; T0 = t; };
  const splash = (x, n, sp) => { burst(x, WY, n, ['#ffffff', '#cfefff', '#8ac8ff', '#ffffff'], sp, 1.2, 220, 2); burst(x, WY, n / 2, ['#ffffff', '#cfefff'], sp * 0.6, 0.9, 160, 1); };
  return {
    P, enter() { setMusic(st.theme); },
    update(dt) {
      t += dt; const u = t - T0;
      if (ph === 'calm' && u > 1.8) { go('shadow'); setMusic(null); tone(1400, 0.12, 'square', 0.04); }
      else if (ph === 'shadow') { G.shake = Math.max(G.shake, u * 2.2); if (Math.random() < dt * 8) tone(45 + Math.random() * 20, 0.25, 'sawtooth', 0.05, 10); if (Math.random() < dt * 20) burst(P.x + (Math.random() - 0.5) * 60, WY + 1, 1, ['#cfefff'], 10, 0.5, -20); if (u > 1.3) { go('breach'); sfx.boom(); G.flash = 0.2; G.shake = 10; splash(bx, 70, 190); raftOn = false; burst(P.x, WY, 14, ['#8a5a2a', '#6a3a1a'], 120, 1, 300, 2); tone(70, 0.6, 'sawtooth', 0.08, -40); } }
      else if (ph === 'breach') {
        by = 230 - 190 * (1 - Math.pow(1 - Math.min(1, u / 0.45), 3));
        if (u < 0.45 && Math.random() < 0.6) splash(bx + (Math.random() - 0.5) * 50, 4, 120);
        P.y += (by - 30 - P.h - P.y) * Math.min(1, dt * 14); P.x += (bx - 3 - P.x) * Math.min(1, dt * 10); P.onGround = false;
        pib.x += (bx - 8 - pib.x) * dt * 5; pib.y += (by - 40 - pib.y) * dt * 5;
        if (u > 0.95) { go('chomp'); }
      }
      else if (ph === 'chomp') { open = Math.max(0, 1 - u / 0.1); if (open < 0.5 && !eaten) { eaten = true; G.shake = 12; G.flash = 0.25; tone(120, 0.08, 'square', 0.09, -60); tone(60, 0.3, 'sawtooth', 0.09, -30, 0.05); burst(bx, by - 40, 20, ['#fff', '#cfefff'], 100, 0.6, 200, 2); } if (u > 0.55) { go('dive'); vy = -60; } }
      else if (ph === 'dive') { vy += 240 * dt; by += vy * dt; bx += 55 * dt; ang = Math.min(1.6, ang + dt * 1.5); if (by > 140 && !this.dove) { this.dove = true; splash(bx + 30, 90, 220); sfx.boom(); G.shake = 9; } if (by > 330) { go('quiet'); } }
      else if (ph === 'quiet' && u > 1.4) { go('surface'); setMusic('dino'); tone(60, 1.2, 'sine', 0.06, 30); }
      else if (ph === 'surface') { wy = Math.max(84, wy - 45 * dt); if (wy <= 84 && !this.said) { this.said = true; say(W8.appear, () => { go('sink'); sfx.warp(); }); } }
      else if (ph === 'sink') { wy += 40 * dt; if (u > 1.6 && !this.left) { this.left = true; transition('#000', 0.8, () => setScene(StageScene(i, 'inside'))); } }
    },
    draw() {
      const u = t - T0;
      THEMES.edo.bg(0, t);
      R(0, WY, W, 62, '#1a3a6a'); for (let k = 0; k < 30; k++) R((h1(k) * W + Math.sin(t + k) * 6) % W, WY + 4 + h1(k + 3) * 56, 8, 1, '#3a6aaa');
      R(0, WY, 70, 62, '#4a3a2a'); R(0, WY, 70, 2, '#7a9a4a');
      if (ph === 'shadow') { // something HUGE is coming up under you
        alpha(Math.min(0.7, u * 0.6), () => { ctx.fillStyle = '#05101e'; ctx.beginPath(); ctx.ellipse(bx, WY + 22, 14 + u * 40, 6 + u * 12, 0, 0, Math.PI * 2); ctx.fill(); });
        for (let k = 0; k < 3; k++) { const r = ((u * 40 + k * 18) % 54); alpha(0.5 * (1 - r / 54), () => { ctx.strokeStyle = '#cfefff'; ctx.beginPath(); ctx.ellipse(bx, WY + 1, r, r * 0.22, 0, 0, Math.PI * 2); ctx.stroke(); }); }
      }
      if (ph === 'surface' || ph === 'sink') {
        drawWhale(96, wy, 0, t);
        drawPuppy(150, wy + 2, -1, t, PUP_COLS[3], 2); R(156, wy - 12, 8, 3, '#ffd04a'); R(156, wy - 14, 2, 2, '#ffd04a'); R(159, wy - 14, 2, 2, '#ffd04a'); R(162, wy - 14, 2, 2, '#ffd04a');
      }
      if (raftOn) { R(P.x - 8, WY, 22, 3, '#8a5a2a'); R(P.x - 8, WY, 22, 1, '#b08040'); }
      if (!eaten && (ph === 'calm' || ph === 'shadow')) { drawPlayer(P, 0, '#3a5a8a'); drawPibble(pib.x, pib.y + Math.sin(t * 3) * 2, 1, t); }
      if (ph === 'shadow' && u < 0.9) { const bob = Math.abs(Math.sin(u * 14)) * 2; R(pib.x + 6, pib.y - 14 - bob, 2, 6, '#ffd04a'); R(pib.x + 6, pib.y - 6 - bob, 2, 2, '#ffd04a'); }
      if (ph === 'breach' || ph === 'chomp' || ph === 'dive') {
        if (!eaten) { drawPlayer(P, 0, '#3a5a8a'); drawPibble(pib.x, pib.y, 1, t); }
        drawBreach(bx, by, open, t, ang);
        if (ph === 'breach') for (let k = 0; k < 7; k++) { const h = (1 - Math.min(1, u / 0.9)) * (30 + h1(k) * 40); alpha(0.8, () => tri(bx - 48 + k * 16, WY + 2, 5, h, '#e8f8ff')); }
      }
      alpha(0.82, () => R(0, WY + 3, W, 62, '#1a3a6a'));
      alpha(0.55, () => R(0, WY, W, 3, '#cfefff'));
      R(0, WY, 70, 62, '#4a3a2a'); R(0, WY, 70, 2, '#7a9a4a');
      drawParts(0);
      if (ph === 'chomp' && u < 0.3) { alpha(1 - u / 0.3, () => R(0, 0, W, H, '#fff')); }
      if (ph === 'chomp' || (ph === 'dive' && u < 0.6)) {
        const k = ph === 'chomp' ? Math.min(1, u * 6) : 1; // big CHOMP!! text
        ctx.save(); ctx.translate(W / 2, 40); ctx.scale(k * 1.6, k * 1.6); ctx.rotate(-0.08);
        ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#5a0a1a'; ctx.fillText('ガブッ!!', 1, 1); ctx.fillStyle = '#ffd04a'; ctx.fillText('ガブッ!!', 0, 0); ctx.restore();
      }
    },
  };
}

// ---------------------------------------------------------------- the puppy HQ in the whale's brain: pick a door, then the boss
function drawBoss(x, by, face, t, flash) {
  drawPuppy(x, by, face, t, flash > 0 && Math.floor(t * 30) % 2 ? { c: '#ffffff', e: '#ffffff' } : PUP_COLS[3], 3);
  const cx = Math.round(x + (face > 0 ? 18 : 3)); R(cx, by - 21, 9, 3, '#ffd04a'); R(cx, by - 24, 2, 3, '#ffd04a'); R(cx + 3, by - 24, 3, 3, '#ffd04a'); R(cx + 7, by - 24, 2, 3, '#ffd04a');
}
function HQScene(i) {
  const st = S.stations[i], W8 = st.whale, FY = 160; let t = 0, ph = 'note';
  const plats = [{ x: 0, y: FY, w: W, h: 20, ground: true }, { x: 20, y: 122, w: 70, h: 6 }, { x: 230, y: 122, w: 70, h: 6 }, { x: 125, y: 96, w: 70, h: 6 }];
  const doors = W8.doors.map((d, k) => ({ ...d, x: 60 + k * 100 }));
  const P = newPlayer(ageOf(i, st)); fitRide(P); P.x = 20; P.y = FY - P.h;
  const pups = [], shots = []; let spawnT = 3, portal = 0;
  const boss = { x: 200, y: FY, w: 30, h: 15, vx: 0, vy: 0, alive: false, boss: true, hp: 24, max: 24, flash: 0, face: -1, t: 0, onG: true, jt: 2,
    hit(s) { if (ph !== 'boss') return; this.hp -= s.boom ? 2 : 1; this.flash = 0.15; tone(160, 0.08, 'square', 0.05, -60); burst(this.x + 15, this.y - 10, 6, ['#ff2a2a', '#fff'], 60, 0.4, 100); } };
  const foes = () => pups.concat(boss.alive ? [boss] : []);
  return {
    P, get boss() { return boss; }, get doors() { return doors; },
    enter() {
      setMusic('whale');
      $('labels').innerHTML = doors.map((d, k) => `<div class="qlabel" id="dr${k}" style="left:${d.x / W * 100}%;top:${(FY - 34) / H * 100}%">${T(d)}</div>`).join('');
      say([W8.hint, W8.question], () => { ph = 'doors'; });
    },
    update(dt) {
      t += dt;
      if (hit('skip') && ph !== 'x') { ph = 'x'; transition('#000', 0.5, () => setScene(ShardScene(i))); return; }
      physStep(P, plats, dt, { dbl: true, ...rideOpts() }); P.x = clamp(P.x, 0, W - P.w); trailPush(P);
      P.fcd -= dt; if (keys.b && G.weapon && P.fcd <= 0 && ph === 'boss') { fireWeapon(P, shots, foes()); P.fcd = WEAPONS[G.weapon].cd; }
      if (hit('down') && LOOK.back === 'guitar') strum(P, pups);
      updShots(shots, dt, plats, foes(), null);
      if (ph === 'doors') {
        const d = doors.find(d => Math.abs(P.x + 3 - d.x) < 12 && P.onGround);
        setPrompt(d ? T({ jp: '▲ あける', en: '▲ open' }) : '');
        if (d && hit('up')) {
          if (d.right) { ph = 'bossin'; setPrompt(''); sfx.door(); $('labels').innerHTML = ''; boss.alive = true; boss.x = d.x - 15; G.shake = 5; say(W8.bossStart, () => { ph = 'boss'; }); }
          else { sfx.bad(); const el = $('dr' + doors.indexOf(d)); if (el) el.classList.add('wrong'); say([W8.wrong]); }
        }
      }
      if (ph === 'boss') {
        boss.t += dt; boss.flash -= dt; boss.face = Math.sign(P.x - boss.x - 15) || 1;
        boss.vx += (boss.face * 60 - boss.vx) * dt * 2; boss.x = clamp(boss.x + boss.vx * dt, 0, W - 30);
        boss.jt -= dt; if (boss.jt <= 0 && boss.onG) { boss.vy = -300; boss.onG = false; boss.jt = 1.6 + rnd() * 1.5; }
        boss.vy += 720 * dt; boss.y += boss.vy * dt; if (boss.y >= FY) { if (!boss.onG) { G.shake = 3; burst(boss.x + 15, FY, 10, ['#c8b8a0'], 60, 0.4, 100); } boss.y = FY; boss.vy = 0; boss.onG = true; }
        if (P.inv <= 0 && aabb(P, { x: boss.x + 2, y: boss.y - 14, w: 26, h: 14 })) { P.vx = (P.x < boss.x + 15 ? -1 : 1) * 160; P.vy = -180; P.inv = 1.2; sfx.hurt(); G.shake = 3; }
        spawnT -= dt; if (spawnT <= 0 && pups.filter(d => d.alive).length < 5) { spawnT = 2.6; pups.push(newPuppy(boss.x + 10, boss.y - 10, 55 + rnd() * 20)); }
        if (boss.hp <= 6) { ph = 'escape'; for (const d of pups) d.alive = false; sfx.warp(); say(W8.bossEscape, () => { ph = 'gone'; }); }
      }
      if (ph === 'escape' || ph === 'gone') { portal = Math.min(1, portal + dt); if (ph === 'gone') { boss.x += 120 * dt; boss.y -= 40 * dt; if (boss.x > 300) { boss.alive = false; ph = 'x'; transition('#000', 0.6, () => setScene(ShardScene(i))); } } }
      for (const d of pups) if (d.alive) { puppyStep(d, P, plats, dt, 300); puppyBite(d, P); }
      setHud(`<span class="inl">${T({ jp: 'ボスのHQ', en: "Boss's HQ" })}</span>`, '');
    },
    draw() {
      sky(['#2a0a2e', '#3a0e3a', '#4e1448']);
      for (let k = 0; k < 9; k++) { const y = 20 + k * 16; for (let x = 0; x < W; x += 4) R(x, y + Math.round(Math.sin(x * 0.08 + k + t) * 3), 3, 1, '#6a2a6a'); }
      R(0, FY, W, 20, '#5a2a4a'); R(0, FY, W, 2, '#c86aa0');
      for (const p of plats.slice(1)) { R(p.x, p.y, p.w, p.h, '#8a3a6a'); R(p.x, p.y, p.w, 2, '#e88ac0'); }
      for (const d of doors) { R(d.x - 11, FY - 26, 22, 26, '#3a3a4a'); R(d.x - 9, FY - 24, 18, 24, '#6a5a4a'); R(d.x + 4, FY - 12, 2, 2, '#ffd04a'); }
      R(140, 30, 40, 10, '#d8303a'); ptext('HQ', 154, 33, '#fff');
      if (portal > 0) for (let k = 0; k < 3; k++) alpha(0.5, () => circ(290, 110, portal * 26 - k * 7, ['#8a6af0', '#4af0ff', '#fff'][k]));
      for (const d of pups) drawPuppy(d.x, d.y, d.face, d.t, d.col);
      if (boss.alive) { drawBoss(boss.x, boss.y, boss.face, boss.t, boss.flash); if (ph === 'boss') { R(100, 12, 120, 5, '#1a1a1a'); R(101, 13, Math.round(118 * Math.max(0, boss.hp - 6) / (boss.max - 6)), 3, '#ff2a2a'); } }
      drawCompanions(P, 0, 0, t); drawPlayer(P, 0, '#3a5a8a'); drawShots(shots, 0, 0, t); drawParts(0);
    },
    exit() { $('labels').innerHTML = ''; },
  };
}

// ---------------------------------------------------------------- the soccer match at the Tokyo stadium (rigged!)
function StadiumScene(i) {
  const st = S.stations[i], SD = st.stadium, FY = 158;
  let Wd = W, t = 0, ph = 'intro', camX = 0, killed = 0, shotsOnGoal = 0, goalT = 0, crate = null, portalX = 0, msgT = 0;
  const plats = [{ x: -200, y: FY, w: 2000, h: 22, ground: true }];
  const P = newPlayer(ageOf(i, st)); fitRide(P); P.x = 100; P.y = FY - P.h;
  const ball = { x: 160, y: FY - 3, vx: 0, vy: 0 }; const score = [0, 0];
  const dogs = []; for (let k = 0; k < 4; k++) dogs.push({ ...newPuppy(180 + k * 26, FY, 40), home: 170 + k * 30 });
  const keeper = { ...newPuppy(296, FY, 0), keeper: true };
  const pups = [], shots = [];
  const foes = () => pups.concat(dogs);
  const kickoff = toDogs => { ball.x = 160; ball.y = FY - 3; ball.vx = toDogs ? 20 : -20; ball.vy = 0; P.x = 110; dogs.forEach(d => { d.x = d.home; }); };
  function msg(html, dur = 1.4) { showCenter(`<div class="banner">${html}</div>`); msgT = dur; }
  return {
    P, ball, get ph() { return ph; }, enter() { setMusic('meiji'); say(SD.arrive, () => { ph = 'play'; t = 0; setPrompt(T({ jp: 'X でシュート！', en: 'X to shoot!' })); setTimeout(() => setPrompt(''), 3000); }); },
    update(dt) {
      t += dt; if (msgT > 0) { msgT -= dt; if (msgT <= 0) hideCenter(); }
      if (hit('skip') && ph !== 'x') { ph = 'x'; transition('#000', 0.5, () => setScene(ShardScene(i))); return; }
      const running = ph === 'army';
      physStep(P, plats, dt, { dbl: true, ...rideOpts() }); P.x = clamp(P.x, running ? camX : 2, (running ? Wd : W) - 8); trailPush(P);
      if (goalT > 0) goalT -= dt;
      if (ph === 'lose' && goalT <= 0 && !dlg.active) { ph = 'losetalk'; say(SD.lose, () => { ph = 'crate'; crate = { x: 150, y: -20, vy: 0 }; }); }
      const match = (ph === 'play' || ph === 'zone') && goalT <= 0;
      if (match) {
        // ball physics
        ball.vy += 500 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.y >= FY - 3) { ball.y = FY - 3; ball.vy *= -0.45; ball.vx *= 1 - dt * 0.9; }
        const inMouth = ball.y > FY - 30;
        if (ball.x < 14) { if (ph === 'zone' && inMouth) { score[1]++; sfx.bad(); msg(T({ jp: 'ゴール！！', en: 'GOAL!!' })); G.shake = 4; goalT = 1.6; if (score[1] >= 3) { ph = 'lose'; } else kickoff(false); } else { ball.x = 14; ball.vx = Math.abs(ball.vx) * 0.8; } }
        if (ball.x > 306) {
          if (inMouth && ph === 'play') {
            shotsOnGoal++;
            if (shotsOnGoal === 1) { ball.x = 305; ball.vx = -Math.abs(ball.vx) * 0.7; ball.vy = -120; sfx.bad(); msg(T({ jp: 'おしい！ポストです！', en: 'So close! Hit the post!' })); }
            else { keeper.y = ball.y + 3; ball.x = 296; ball.vx = -220; ball.vy = -140; sfx.bad(); msg(T({ jp: 'スーパーセーブ！？', en: 'Super save!?' })); }
          } else { ball.x = 306; ball.vx = -Math.abs(ball.vx) * 0.8; }
        }
        // you kick
        if (Math.abs(P.x + 3 - ball.x) < 7 && Math.abs(P.y + P.h - 3 - ball.y) < 10) {
          if (keys.b || hit('b')) { ball.vx = P.face * 290; ball.vy = -110; tone(220, 0.1, 'square', 0.06, 200); }
          else if (Math.abs(ball.vx - P.vx) > 20 || Math.abs(ball.vx) < 30) { ball.vx = P.face * 120 + P.vx * 0.6; ball.vy = -50; }
        }
        // the puppies
        const zone = ph === 'zone';
        for (const d of dogs) {
          d.t += dt; const tx = zone ? ball.x - 3 : (Math.abs(ball.x - d.home) < 70 ? ball.x - 3 : d.home); const dir = Math.sign(tx - d.x) || 1; d.face = dir;
          d.x += dir * Math.min(Math.abs(tx - d.x), (zone ? 150 : 38) * dt);
          if (Math.abs(d.x + 5 - ball.x) < 7 && ball.y > FY - 12) { ball.vx = zone ? -170 : -70 - rnd() * 40; ball.vy = zone ? 0 : -60; }
          if (zone && P.inv <= 0 && aabb(P, { x: d.x, y: FY - 5, w: 10, h: 5 })) { P.vx = 170; P.vy = -200; P.inv = 0.8; sfx.hurt(); }
        }
        keeper.t += dt; keeper.y += (FY - keeper.y) * dt * 4; keeper.x = 296;
        if (ph === 'play' && (shotsOnGoal >= 2 || t > 28)) { ph = 'zonetalk'; G.shake = 6; say([SD.zone], () => { ph = 'zone'; G.flash = 0.3; }); }
      }
      if (ph === 'crate' && crate) {
        crate.vy += 400 * dt; crate.y = Math.min(FY, crate.y + crate.vy * dt);
        if (aabb(P, { x: crate.x, y: crate.y - 11, w: 13, h: 11 })) { crate = null; G.weapon = 'shake'; sfx.ok(); weaponBanner('shake'); say(SD.weapon, () => { ph = 'boom'; for (let k = 0; k < 6; k++) pups.push(newPuppy(200 + rnd() * 100, FY - 40, 35 + rnd() * 20)); }); }
      }
      P.fcd -= dt;
      if ((ph === 'boom' || ph === 'army') && keys.b && G.weapon && P.fcd <= 0) { fireWeapon(P, shots, foes()); P.fcd = WEAPONS[G.weapon].cd; }
      if (hit('down') && LOOK.back === 'guitar') strum(P, pups);
      updShots(shots, dt, plats, foes(), () => killed++);
      if (ph === 'boom') {
        for (const d of dogs) { if (d.alive) { d.x += Math.sin(t * 3 + d.home) * 20 * dt; } }
        if (pups.filter(d => d.alive).length < 4 && killed < 12) pups.push(newPuppy(rnd() < 0.5 ? 10 : 300, FY - 60, 35 + rnd() * 20));
        if (killed >= 12) { ph = 'sad'; for (const d of pups) d.alive = false; for (const d of dogs) d.alive = true, d.sad = true;
          say(SD.sad, () => { ph = 'army'; Wd = 1500; portalX = 1440; dogs.length = 0; }); }
      }
      if (ph === 'army') {
        if (pups.filter(d => d.alive).length < 14 && rnd() < dt * 6) { const d = newPuppy(camX - 20 - rnd() * 30, FY, 85 + rnd() * 25); d.army = true; pups.push(d); }
        if (P.x > portalX - 10) { ph = 'x'; sfx.warp(); transition('#fff', 0.8, () => setScene(ShardScene(i))); }
      }
      for (const d of pups) if (d.alive) { puppyStep(d, P, plats, dt, 300); if (ph === 'boom' || ph === 'army') puppyBite(d, P); }
      for (let k = pups.length - 1; k >= 0; k--) if (!pups[k].alive && pups[k].army) pups.splice(k, 1);
      const tx = running ? clamp(P.x - W * 0.35, 0, Wd - W) : 0; camX += (tx - camX) * Math.min(1, dt * 6);
      setHud(`<span class="inl">${T({ jp: '[東京|とうきょう]スタジアム', en: 'Tokyo Stadium' })}</span>`, ph === 'boom' ? `<span class="bonus">💥${killed}/12</span>` : '');
    },
    draw() {
      const cx = Math.round(camX);
      sky(['#0a1430', '#14204a', '#1e2c5a']);
      for (let k = 0; k < 4; k++) { const lx = ((k * 110 - cx * 0.3) % 440 + 440) % 440 - 40; R(lx, 4, 3, 30, '#5a5a6a'); R(lx - 8, 0, 20, 6, '#fffbe0'); alpha(0.12, () => tri(lx + 2, 130, 40, 120, '#fffbe0')); }
      for (let r = 0; r < 6; r++) { R(0, 40 + r * 12, W, 12, r % 2 ? '#2a2a3e' : '#323248'); for (let k = 0; k < 64; k++) { const x = ((k * 5 + r * 3 - cx * 0.5) % W + W) % W; R(x, 42 + r * 12 + (Math.sin(t * 8 + k + r) > 0.6 ? -1 : 0), 2, 3, ['#d8303a', '#f4f4f4', '#3a6ae0', '#ffd04a', '#8a6af0'][(k + r) % 5]); } }
      R(0, 112, W, 6, '#d8303a'); ptext('TOKYO', 140 - cx * 0.5 % 200, 113, '#fff');
      for (let k = 0; k < 11; k++) R(k * 40 - (cx % 80), 118, 40, 62, k % 2 ? '#3a9a4a' : '#43a852');
      R(0, FY, W, 1, '#f4f4f4');
      if (ph !== 'army' && ph !== 'x') { R(160, 118, 1, 40, '#f4f4f4');
        for (const gx of [0, 306]) { R(gx, FY - 30, 14, 2, '#f4f4f4'); R(gx + (gx ? 13 : 0), FY - 30, 1, 30, '#f4f4f4'); alpha(0.3, () => { for (let y = FY - 28; y < FY; y += 3) R(gx, y, 14, 1, '#fff'); }); }
        ptext(`${score[0]}-${score[1]}`, 150, 20, '#ffe066', 2);
      }
      if (portalX) { const px = portalX - cx; for (let k = 0; k < 3; k++) alpha(0.55, () => circ(px, FY - 24, 22 - k * 6, ['#8a6af0', '#4af0ff', '#fff'][k])); }
      const zone = ph === 'zone';
      for (const d of dogs) { if (!d.alive) continue; drawPuppy(d.x - cx, FY, d.face, d.t, d.col); if (zone) R(d.x - cx + (d.face > 0 ? 7 : 2), FY - 4, 1, 1, '#ff2020'); if (d.sad) R(d.x - cx + (d.face > 0 ? 7 : 2), FY - 3, 1, 2, '#8ad0ff'); }
      if (ph !== 'army' && ph !== 'x' && ph !== 'boom' && ph !== 'sad') drawPuppy(keeper.x - cx, keeper.y, -1, keeper.t, PUP_COLS[2], 1);
      if (ph === 'sad') { drawBoss(250, FY, -1, t, 0); R(256, FY - 9, 1, 3, '#8ad0ff'); }
      for (const d of pups) { if (!d.alive) continue; drawPuppy(d.x - cx, d.y, d.face, d.t, d.col); if (d.army) R(d.x - cx + (d.face > 0 ? 5 : 1), d.y - 7, 5, 2, '#4a6a2a'); }
      if (ph === 'play' || ph === 'zone' || ph === 'zonetalk') { R(ball.x - 2 - cx, ball.y - 2, 4, 4, '#fff'); R(ball.x - 1 - cx + (Math.floor(ball.x / 3) % 2), ball.y - 1, 1, 1, '#222'); }
      if (crate) drawCrate(crate.x - cx, crate.y, t, 'shake');
      drawCompanions(P, cx, 0, t); drawPlayer(P, cx, '#d8303a');
      if (ph === 'lose' || ph === 'losetalk' || ph === 'crate') { const { legH, bodyH } = bodyDims(P.age); R(P.x - cx + (P.face > 0 ? 4 : 1), P.y + P.h - legH - bodyH - 3 - (RIDE_H[LOOK.ride] || 0), 1, 2 + Math.floor(t * 3) % 2, '#8ad0ff'); }
      drawShots(shots, cx, 0, t); drawParts(cx);
    },
  };
}

// ---------------------------------------------------------------- ending: the bowl is whole, and Pibble eats the hundred puppies
function EndingScene() {
  let t = 0, ph = 'talk', s = 2, chomp = 0; const pups = [];
  const MX = 50, MY = 58;
  return {
    tapOK: true,
    enter() {
      setMusic('end'); renderBowl(N, -1);
      say(S.ending || [], () => {
        ph = 'eat'; t = 0;
        for (let k = 0; k < 100; k++) { const a = rnd() * Math.PI * 2, r = 200 + rnd() * 260; pups.push({ x: MX + Math.cos(a) * r, y: MY + Math.sin(a) * r * 0.6, sp: 0.6 + rnd() * 0.8, col: PUP_COLS[k % 5], t: rnd() * 5, alive: true }); }
      });
    },
    update(dt) {
      t += dt; if (Math.random() < 0.2) burst(190 + rnd() * 80, 50 + rnd() * 40, 1, ['#f2c14e', '#fff0a0'], 10, 1.2, -10);
      if (ph === 'eat') {
        let left = 0;
        for (const d of pups) {
          if (!d.alive) continue; left++; d.t += dt;
          const pm = pibMouth(MX, MY - (s - 2) * 10, s), mx = pm.x, my = pm.y, dx = mx - d.x, dy = my - d.y, dd = Math.hypot(dx, dy), sp = (60 + t * 60) * d.sp;
          if (dd < 6) { d.alive = false; s = Math.min(3.4, s + 0.014); chomp = 0.12; if (Math.random() < 0.4) tone(200 + rnd() * 60, 0.06, 'square', 0.05, -80); }
          else { d.x += dx / dd * sp * dt; d.y += dy / dd * sp * dt; }
        }
        if (chomp > 0) chomp -= dt;
        if (left === 0 || t > 9) { ph = 'burp'; t = 0; tone(90, 0.7, 'sawtooth', 0.09, -30); G.shake = 6; burst(pibMouth(MX, MY - (s - 2) * 10, s).x, pibMouth(MX, MY - (s - 2) * 10, s).y, 30, ['#f2c14e', '#fff', '#ff9ad0'], 100, 0.8, 20); }
      }
      if (ph === 'burp' && t > 1.1) { ph = 'talk2'; say(S.ending2 || [], () => { ph = 'done'; showCenter(`<div class="title">${T({ jp: 'おわり', en: 'The End' })}</div><div class="quizchip">🎮 ${T({ jp: 'クラス・クイズ', en: 'Class Quiz' })} <small>[Q]</small></div>`, 'top'); setPrompt(T({ jp: 'Space ▶ もう一度', en: 'Space ▶ Play again' })); }); }
      if (ph === 'done' && hit('a')) { ph = 'x'; transition('#000', 0.6, () => setScene(TitleScene())); }
    },
    draw() {
      THEMES.space.bg(t * 4, t); alpha(0.35, () => circ(230, 70, 50, '#f2c14e')); ctx.drawImage(bowlCv, 180, 44);
      for (const d of pups) if (d.alive) drawPuppy(d.x, d.y, d.x < MX ? 1 : -1, d.t, d.col);
      drawPibble(MX, MY - (s - 2) * 10, 1, t, s, false, chomp > 0 ? 0.2 : 1);
      drawParts(0);
    },
  };
}

// ================================================================ main loop
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  frame(dt);
  requestAnimationFrame(loop);
}
function frame(dt) {
  G.t += dt;
  if (hit('lang')) { lang = LANGS[(LANGS.indexOf(lang) + 1) % 3]; applyLang(); }
  if (hit('mute')) { AC.muted = !AC.muted; }
  updateFade(dt); updParts(dt);
  dEl.classList.toggle('top', !!G.scene.dlgTop);
  if (G.paused) { for (const k in pressed) pressed[k] = false; }
  else if (!fade.phase || fade.phase === 'in') { if (dlg.active) updateDialog(dt); else G.scene.update(dt); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); R(0, 0, W, H, '#000'); hctx.clearRect(0, 0, hiCv.width, hiCv.height);
  if (G.shake > 0) { G.shake = Math.max(0, G.shake - dt * 14); ctx.setTransform(1, 0, 0, 1, Math.round((rnd() - 0.5) * G.shake * 2), Math.round((rnd() - 0.5) * G.shake * 2)); }
  G.scene.draw();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (G.flash > 0) { G.flash -= dt; alpha(0.35, () => R(0, 0, W, H, '#ff2020')); }
  if (G.weapon) fireBtn.classList.remove('hidden'); else fireBtn.classList.add('hidden');
  musicTick();
  for (const k in pressed) pressed[k] = false;
}
const qs = new URLSearchParams(location.search);
if (qs.has('station')) startAt(clamp((parseInt(qs.get('station')) || 1) - 1, 0, N - 1)); else setScene(BootScene());
requestAnimationFrame(loop);
window.__Q = { G, tone, sfx, audioInit, setMusic, ruby, esc, setScene, TitleScene, transition };
window.__G = { G, IntroScene, TitleScene, startAt, setScene, StageScene, OpeningScene, ChaseScene, WhaleScene, HQScene, StadiumScene, get LOOK() { return LOOK; }, ShardScene, TamatebakoScene, EndingScene, GalleryScene, keys, press, release, dlg, frame };
})();

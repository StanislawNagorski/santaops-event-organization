/* ---------- WORLD: one day, dawn to night, one continuous panorama ---------- */
const W = 1920, H = 1080, STEP = 1300, STOPS = 8;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join()})`; };
const at = (list, p) => { p = clamp(p, 0, list.length - 1); const i = Math.min(list.length - 2, Math.floor(p)); return mix(list[i], list[i + 1], p - i); };
const SKY = {
  top: ['#6f7fa6', '#5fa6ad', '#3f9bb5', '#6aaea9', '#d58455', '#b2383f', '#4a1f4c', '#06201f'],
  mid: ['#c792a3', '#b4d2bf', '#8fcdd4', '#bfdcc9', '#eeb06f', '#dd6a4f', '#98406a', '#0e423d'],
  low: ['#f5bd97', '#f8d7a2', '#dff0e6', '#f3e2b4', '#fae0a4', '#f4a66c', '#e57e6c', '#3a8a72'],
};
const LAY = {
  far:  ['#b394b0', '#9fb9b8', '#8fc3cd', '#a5c6bd', '#d79b74', '#c25850', '#7a3767', '#134a47'],
  mid:  ['#8d7f9e', '#6f9a9c', '#5da0ae', '#74a49d', '#b4704f', '#973a40', '#55275a', '#0c3a39'],
  wood: ['#4f5a72', '#356a6b', '#2c6f7d', '#36716a', '#6f3d30', '#5c1d2b', '#331640', '#062a2a'],
  snow: ['#dcc4cf', '#eef0e3', '#f3fafa', '#f3f4e8', '#fbe2c0', '#eda48b', '#9b5a80', '#256a5f'],
  shade:['#b59ab6', '#b9cfca', '#b5dbe3', '#bfd9cf', '#dfa985', '#c2625c', '#6a3568', '#154d48'],
};
let SOLO = -1;
function grad(c, list, par, w) { if (SOLO >= 0) return list[SOLO]; const g = c.createLinearGradient(0, 0, w, 0); list.forEach((h, i) => g.addColorStop(clamp((i * STEP * par + W / 2) / w), h)); return g; }
function strip(par, h, draw) {
  const w = Math.ceil(W + (STOPS - 1) * STEP * par) + 2, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h); grain(cv.getContext('2d'), w, h); const tiles = [], TW = 2048;
  for (let x = 0; x < w; x += TW) { const t = document.createElement('canvas'); t.width = Math.min(TW, w - x); t.height = h; t.getContext('2d').drawImage(cv, -x, 0); tiles.push([x, t]); }
  cv.width = cv.height = 0; return { par, h, tiles };
}
const grainTile = (() => { const k = document.createElement('canvas'); k.width = k.height = 256; const c = k.getContext('2d'), d = c.createImageData(256, 256), r = rng(44); for (let i = 0; i < d.data.length; i += 4) { const v = r(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 0; d.data[i + 3] = Math.pow(r(), 3) * 46; } c.putImageData(d, 0, 0); return k; })();
function grain(c, w, h) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = c.createPattern(grainTile, 'repeat'); c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
/* distant layers barely move, so they are baked once per stop and cross-faded while the camera travels */
function tinted(par, h, draw) { const w = Math.ceil(W + (STOPS - 1) * STEP * par) + 2, sets = []; for (let i = 0; i < STOPS; i++) { const x0 = Math.max(0, Math.floor((i - 1) * STEP * par)), x1 = Math.min(w, Math.ceil((i + 1) * STEP * par) + W + 2), t = document.createElement('canvas'); t.width = x1 - x0; t.height = h; const c = t.getContext('2d'); c.translate(-x0, 0); SOLO = i; draw(c, w, h); SOLO = -1; c.setTransform(1, 0, 0, 1, 0, 0); grain(c, t.width, h); sets.push([x0, t]); } return { par, sets }; }
function putTinted(c, s, cam, y) { const p = clamp(cam / STEP, 0, STOPS - 1), i = Math.floor(p), k = p - i, ox = cam * s.par, d = j => { const [x, t] = s.sets[j]; c.drawImage(t, Math.round(x - ox), y); }; d(i); if (k > .004) { c.globalAlpha = k; d(i + 1); c.globalAlpha = 1; } }
function putStrip(c, s, cam, y) { const ox = Math.round(cam * s.par); for (const [x, t] of s.tiles) { const X = x - ox; if (X < W && X + t.width > 0) c.drawImage(t, X, y); } }
function ridge(c, w, h, r, base, amp, step) { const pts = []; let x = -80; while (x < w + 160) { pts.push([x, base - r() * amp]); x += step * (.55 + r() * .9); } return pts; }
function mountains(c, w, h) {
  const r = rng(11), g = grad(c, LAY.far, .16, w), sn = grad(c, SKY.low, .16, w);
  for (let k = 0; k < 2; k++) {
    let x = -200; c.globalAlpha = k ? 1 : .6;
    while (x < w + 200) {
      const pw = 340 + r() * 320, ph = (k ? 170 : 250) + r() * 170, px = x + pw / 2, py = h - ph;
      const L = [], R = []; for (let i = 1; i < 7; i++) { const t = i / 7; L.push([px - pw * .62 * t + (r() - .5) * 26, py + ph * t + (r() - .5) * 16]); R.push([px + pw * .62 * t + (r() - .5) * 26, py + ph * t + (r() - .5) * 16]); }
      c.fillStyle = g; c.beginPath(); c.moveTo(px, py); L.forEach(p => c.lineTo(...p)); c.lineTo(px - pw * .7, h + 5); c.lineTo(px + pw * .7, h + 5); R.slice().reverse().forEach(p => c.lineTo(...p)); c.closePath(); c.fill();
      /* lit snow on the left faces, jagged lower edge */
      c.save(); c.globalAlpha *= .8; c.fillStyle = sn; c.beginPath(); c.moveTo(px, py); L.slice(0, 4).forEach(p => c.lineTo(...p)); const b = L[3]; c.lineTo(b[0] + 26, b[1] - 26); c.lineTo(b[0] + 44, b[1] + 4); c.lineTo(px - pw * .12, py + ph * .34); c.lineTo(px - pw * .09, py + ph * .52); c.lineTo(px - pw * .02, py + ph * .3); c.lineTo(px + pw * .03, py + ph * .4); c.closePath(); c.fill(); c.restore();
      x += pw * (.55 + r() * .3);
    }
  }
  c.globalAlpha = 1;
}
function spruce(c, x, y, h, body, snow, r) {
  const n = Math.max(4, Math.round(h / 26)), w = h * .23; c.fillStyle = body; c.fillRect(x - h * .02, y - h * .08, h * .04, h * .09); c.beginPath(); c.moveTo(x, y - h);
  const R = [], L = []; for (let i = 1; i <= n; i++) { const t = i / n, ww = w * Math.pow(t, .85) * (.86 + r() * .28), yy = y - h + h * .95 * t; R.push([x + ww, yy + h * .02], [x + ww * .58, yy - h * .012]); L.push([x - ww, yy + h * .02], [x - ww * .58, yy - h * .012]); }
  R.forEach(p => c.lineTo(...p)); c.lineTo(x, y - h * .03); L.reverse().forEach(p => c.lineTo(...p)); c.closePath(); c.fill();
  if (snow) { c.fillStyle = snow; for (let i = 1; i <= n; i++) { const t = i / n, ww = w * Math.pow(t, .85), yy = y - h + h * .95 * t; c.beginPath(); c.moveTo(x - ww * .95, yy + h * .012); c.quadraticCurveTo(x - ww * .7, yy - h * .045, x - ww * .05, yy - h * .075); c.quadraticCurveTo(x - ww * .15, yy - h * .02, x - ww * .42, yy - h * .02); c.closePath(); c.fill(); if (i % 2) { c.beginPath(); c.moveTo(x + ww * .9, yy + h * .01); c.quadraticCurveTo(x + ww * .6, yy - h * .035, x + ww * .25, yy - h * .05); c.quadraticCurveTo(x + ww * .4, yy - h * .015, x + ww * .9, yy + h * .01); c.fill(); } } }
}
const hillY = (x, b, a) => b + Math.sin(x * .0021) * a + Math.sin(x * .0053 + 2) * a * .45 + Math.sin(x * .013 + 1) * a * .12;
function hillPath(c, w, h, b, a) { c.beginPath(); c.moveTo(0, h + 5); for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, hillY(x, b, a)); c.lineTo(w + 20, h + 5); c.closePath(); }
function midHills(c, w, h) { const r = rng(5), g = grad(c, LAY.mid, .36, w), s = grad(c, LAY.shade, .36, w); for (let x = 0; x < w; x += 10 + r() * 34) { if (Math.sin(x * .006) + r() * .9 > -.1) spruce(c, x, hillY(x, 120, 36) + 14, 40 + r() * 66, g, null, r); } c.fillStyle = s; hillPath(c, w, h, 120, 36); c.fill(); c.fillStyle = g; for (let x = 0; x < w; x += 16 + r() * 60) if (r() > .35) spruce(c, x, 190 + r() * 90, 46 + r() * 50, g, null, r); }
function woodLayer(c, w, h) {
  const r = rng(21), g = grad(c, LAY.wood, .66, w), s = grad(c, LAY.snow, .66, w), sh = grad(c, LAY.shade, .66, w);
  c.fillStyle = sh; hillPath(c, w, h, 280, 30); c.fill();
  for (let x = -20; x < w + 60; x += 34 + r() * 60) { const d = Math.sin(x * .0037 + 1.2) + (r() - .5) * 1.1; if (d > -.25) spruce(c, x, hillY(x, 280, 30) + 10 + r() * 40, 110 + r() * 170, g, s, r); }
}
const CHIM = [];   // {x,y} in ground-world coords
const WIN = [];    // windows to light after tint
function house(c, x, y, w, h, o) {
  o = o || {}; const rh = o.rh || h * .95, wall = o.wall || '#8c3b2c', t = 16, dark = 'rgba(0,0,0,.18)';
  const ch = o.chim;
  if (ch) { const cx = x + w * ch[0], cw = 58, top = y - h - rh * ch[1] - 78; c.fillStyle = '#7a4a42'; c.fillRect(cx, top, cw, 190); c.fillStyle = 'rgba(0,0,0,.25)'; for (let yy = top + 10, k = 0; yy < top + 180; yy += 16, k++) { c.fillRect(cx, yy, cw, 2.5); for (let q = 0; q < 3; q++) c.fillRect(cx + (q * 22 + (k % 2) * 11), yy, 2.5, 16); } c.fillStyle = '#5d352f'; c.fillRect(cx - 7, top - 4, cw + 14, 18); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(cx + cw / 2, top - 4, cw / 2 + 12, 12, 0, 0, TAU); c.fill(); c.fillStyle = '#2b1714'; c.beginPath(); c.ellipse(cx + cw / 2, top - 5, cw / 2 - 6, 6, 0, 0, TAU); c.fill(); CHIM.push({ x: cx + cw / 2, y: top - 8, big: ch[2] || 1 }); }
  c.fillStyle = wall; c.beginPath(); c.moveTo(x, y + 60); c.lineTo(x, y - h); c.lineTo(x + w / 2, y - h - rh); c.lineTo(x + w, y - h); c.lineTo(x + w, y + 60); c.closePath(); c.fill();
  c.fillStyle = dark; for (let yy = y - h - rh + 30; yy < y + 50; yy += t) { const half = yy < y - h ? (yy - (y - h - rh)) / rh * w / 2 : w / 2; c.fillRect(x + w / 2 - half, yy, half * 2, 2.6); }
  c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.moveTo(x + w / 2, y - h - rh); c.lineTo(x + w, y - h); c.lineTo(x + w, y + 60); c.lineTo(x + w * .72, y + 60); c.lineTo(x + w * .72, y - h * .9); c.closePath(); c.fill();
  /* trim */
  const trim = '#f3e6da'; c.fillStyle = trim; c.fillRect(x, y - h, 12, h + 60); c.fillRect(x + w - 12, y - h, 12, h + 60);
  /* door + wreath */
  const dw = w * .2, dh = h * .78, dx = x + w * .4; c.fillStyle = '#1f4f49'; c.fillRect(dx, y - dh, dw, dh + 40); c.strokeStyle = trim; c.lineWidth = 7; c.strokeRect(dx, y - dh, dw, dh + 60); c.strokeStyle = '#3f8f58'; c.lineWidth = 9; c.beginPath(); c.arc(dx + dw / 2, y - dh * .64, dw * .24, 0, TAU); c.stroke(); c.fillStyle = '#d63027'; c.fillRect(dx + dw / 2 - 6, y - dh * .64 + dw * .2, 12, 12);
  const ws = w * .17, wy = y - h * .8;[[.12], [.71]].forEach(([f]) => WIN.push([x + w * f, wy, ws, ws * 1.2])); WIN.push([x + w / 2 - ws * .4, y - h - rh * .48, ws * .8, ws * .95]);
  /* snowy roof: two thick slabs with a soft lower edge */
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#5d2a22'; c.lineWidth = 22; c.beginPath(); c.moveTo(x - 34, y - h + 30); c.lineTo(x + w / 2, y - h - rh); c.lineTo(x + w + 34, y - h + 30); c.stroke();
  c.strokeStyle = '#ffffff'; c.lineWidth = 34; c.beginPath(); c.moveTo(x - 30, y - h + 10); c.lineTo(x + w / 2, y - h - rh - 18); c.lineTo(x + w + 30, y - h + 10); c.stroke();
  c.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const f = i / 8, sx = x - 30 + (w / 2 + 30) * f, sy = y - h + 18 - (rh + 24) * f; c.beginPath(); c.ellipse(sx, sy + 6, 17, 12, -.5, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + w + 30 - (w / 2 + 30) * f, sy + 6, 17, 12, .5, 0, TAU); c.fill(); }
  c.strokeStyle = 'rgba(120,150,170,.35)'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 20, y - h + 26); c.lineTo(x + w / 2, y - h - rh + 6); c.lineTo(x + w + 20, y - h + 26); c.stroke();
}
function fence(c, x, y, n) { c.fillStyle = '#6d4636'; for (let i = 0; i < n; i++) c.fillRect(x + i * 46, y - 54 + (i % 3) * 3, 12, 70); c.fillRect(x - 10, y - 40, n * 46, 8); c.fillStyle = '#fff'; for (let i = 0; i < n; i++) { c.beginPath(); c.ellipse(x + i * 46 + 6, y - 54 + (i % 3) * 3, 10, 6, 0, 0, TAU); c.fill(); } }
function lamp(c, x, y) { c.fillStyle = '#2a2326'; c.fillRect(x - 4, y - 170, 8, 180); c.fillRect(x - 20, y - 172, 40, 6); c.fillRect(x - 16, y - 208, 32, 5); WIN.push([x - 12, y - 203, 24, 30]); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y - 209, 20, 8, 0, 0, TAU); c.fill(); }
const GH = 780, GBASE = 560;           // ground strip is drawn at y = H - GH
const gY = x => hillY(x, GBASE, 26);
function ground(c, w, h) {
  const r = rng(77), g = grad(c, LAY.wood, 1, w), s = grad(c, LAY.snow, 1, w), sh = grad(c, LAY.shade, 1, w);
  const Wh = (x, dy) => gY(x) + (dy || 0);
  // trees behind buildings
  const gap = [[700, 1300], [2640, 3240], [5230, 5860], [7850, 8400], [10380, 11020]];
  for (let x = -20; x < w + 40; x += 50 + r() * 120) { const inGap = gap.some(([a, b]) => x > a && x < b); if (!inGap && r() > .25) spruce(c, x, Wh(x, 22), 200 + r() * 210, g, s, r); }
  c.save();
  house(c, 800, Wh(960, 6), 300, 150, { wall: '#9c3d2f', chim: [.66, .42, 1.2] }); house(c, 1150, Wh(1250, 20), 190, 100, { wall: '#2f6a68', chim: [.2, .4, .7] }); house(c, 560, Wh(640, 24), 180, 96, { wall: '#b5763a', chim: [.66, .4, .7] });
  house(c, 2730, Wh(2900, 4), 330, 170, { wall: '#9c3d2f', chim: [.64, .42, 1.6] }); lamp(c, 2655, Wh(2655, 20)); fence(c, 3090, Wh(3150, 30), 5);
  house(c, 5200, Wh(5280, 2), 170, 100, { wall: '#b5763a', chim: [.66, .4, .9] }); house(c, 5520, Wh(5620, 4), 200, 110, { wall: '#2f6a68', chim: [.18, .42, 1] }); house(c, 5370, Wh(5440, 40), 170, 96, { wall: '#9c3d2f', chim: [.66, .42, 1.1] }); house(c, 5700, Wh(5760, 44), 150, 84, { wall: '#7c5a86', chim: [.66, .4, .7] });
  house(c, 8300, Wh(8400, 0), 170, 92, { wall: '#9c3d2f', chim: [.66, .4, .8] });
  house(c, 10500, Wh(10640, 4), 260, 130, { wall: '#9c3d2f', chim: [.64, .42, 1.2] }); lamp(c, 10850, Wh(10850, 24)); fence(c, 10220, Wh(10300, 26), 6);
  c.restore();
  /* time-of-day tint on everything drawn so far */
  c.globalCompositeOperation = 'source-atop'; const amb = ['rgba(90,70,120,.22)', 'rgba(255,220,160,.04)', 'rgba(220,245,255,.05)', 'rgba(230,245,230,.02)', 'rgba(190,90,30,.16)', 'rgba(150,20,40,.3)', 'rgba(60,10,70,.5)', 'rgba(0,32,32,.68)']; const tg = c.createLinearGradient(0, 0, w, 0); amb.forEach((a, i) => tg.addColorStop(clamp((i * STEP + W / 2) / w), a)); c.fillStyle = tg; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
  for (const [x, y, ww, hh] of WIN) { const gl = c.createRadialGradient(x + ww / 2, y + hh / 2, 2, x + ww / 2, y + hh / 2, ww * 2.2); gl.addColorStop(0, 'rgba(255,200,90,.5)'); gl.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = gl; c.fillRect(x - ww * 2, y - hh * 2, ww * 5, hh * 5); c.fillStyle = '#ffdc82'; c.fillRect(x, y, ww, hh); c.strokeStyle = '#5d2a22'; c.lineWidth = Math.max(3, ww * .09); c.strokeRect(x, y, ww, hh); c.beginPath(); c.moveTo(x + ww / 2, y); c.lineTo(x + ww / 2, y + hh); c.moveTo(x, y + hh / 2); c.lineTo(x + ww, y + hh / 2); c.stroke(); }
  /* snow ground with drifts */
  c.fillStyle = sh; hillPath(c, w, h, GBASE + 10, 26); c.fill();
  c.fillStyle = s; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, hillY(x + 700, GBASE + 46, 24)); c.lineTo(w, h); c.closePath(); c.fill();
  c.fillStyle = sh; c.globalAlpha = .5; for (let i = 0; i < 260; i++) { const x = r() * w, y = GBASE + 100 + r() * 120; c.beginPath(); c.ellipse(x, y, 30 + r() * 110, 3 + r() * 5, 0, 0, TAU); c.fill(); } c.globalAlpha = 1;
}
/* sprites */
function blob(sz, col, hard) { const k = document.createElement('canvas'); k.width = k.height = sz; const c = k.getContext('2d'), g = c.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2); g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(hard, `rgba(${col},.85)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, 0, sz, sz); return k; }
function starSprite(sz, col) { const k = document.createElement('canvas'); k.width = k.height = sz; const c = k.getContext('2d'), h = sz / 2; c.translate(h, h); c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, rr = i % 2 ? h * .16 : h * (i % 4 ? .6 : 1); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); return k; }
function letterSprite(i) { const k = document.createElement('canvas'); k.width = 96; k.height = 68; const c = k.getContext('2d'), col = ['#fbfcfa', '#f4cfc9', '#cfe4ec', '#d8ecd6'][i % 4]; c.fillStyle = col; c.fillRect(3, 3, 90, 62); c.strokeStyle = '#4b3a3a'; c.lineWidth = 2.5; c.strokeRect(3, 3, 90, 62); c.beginPath(); c.moveTo(3, 4); c.lineTo(48, 40); c.lineTo(93, 4); c.stroke(); c.fillStyle = '#b3201c'; c.beginPath(); c.arc(48, 39, 8.5, 0, TAU); c.fill(); return k; }

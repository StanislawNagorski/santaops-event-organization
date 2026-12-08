/* ---------- ENGINE ---------- */
(() => {
const $ = (s, e) => (e || document).querySelector(s), $$ = (s, e) => [...(e || document).querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]still/.test(location.search);
const stage = $('#stage'), back = $('#back'), front = $('#front'), B = back.getContext('2d', { alpha: false }), F = front.getContext('2d');
const slides = $$('.slide'), LAST = slides.length - 1;
function fit() { const k = Math.min(innerWidth / W, innerHeight / H); stage.style.transform = `translate(${(innerWidth - W * k) / 2}px,${(innerHeight - H * k) / 2}px) scale(${k})`; }
addEventListener('resize', fit); fit();

/* layers */
const L = { far: tinted(.16, 520, mountains), mid: tinted(.36, 420, midHills), wood: strip(.66, 560, woodLayer), ground: strip(1, GH, ground) };
const spr = { flake: [blob(10, '255,255,255', .35), blob(18, '255,255,255', .3), blob(34, '255,255,255', .12)], smoke: blob(128, '246,244,246', .1), smokeN: blob(128, '120,168,156', .1), powder: blob(64, '255,255,255', .1), star: starSprite(40, '#fff6d8'), star2: starSprite(40, '#ffd76a'), letters: [0, 1, 2, 3].map(letterSprite) };
/* reindeer sprite sheets: 24 gallop frames, near and far animal */
const FR = 24, DS = 1.0, DW = 340, DH = 380, OX = 130, OY = 264, deerSheet = [false, true].map(far => Array.from({ length: FR }, (_, i) => { const k = document.createElement('canvas'); k.width = DW * DS; k.height = DH * DS; const c = k.getContext('2d'); c.scale(DS, DS); c.translate(OX, OY); drawDeer(c, i / FR, far); return k; }));

/* state */
let cur = 0, cam = 0, camFrom = 0, camTo = 0, camT = 1, camDur = 1, T = 0, busy = false, hist = [];
const flights = [], parts = [], letters = [], smoke = [], prints = [];
const R = rng(3);
let NF = 380; const flakes = Array.from({ length: NF }, () => { const z = Math.pow(R(), 1.8); return { x: R() * W, y: R() * H, z, vx: 0, vy: 0, s: z < .45 ? 0 : z < .85 ? 1 : 2, ph: R() * 9, sz: 5 + z * 16 }; });
const stars = Array.from({ length: 170 }, () => [R() * W, R() * 620, .6 + R() * 1.6, R() * 9]);

/* flight: a sleigh and eight reindeer following y = path(x) */
const PATHS = {
  rise: x => 620 - x * .22 + Math.sin(x * .0042) * 70, swoop: x => 330 + Math.sin(x * .0031 + .2) * 190, dip: x => 250 + Math.pow((x - 960) / 960, 2) * -90 + 260,
  high: x => 250 + Math.sin(x * .004) * 60, fall: x => 240 + x * .2 + Math.sin(x * .005) * 50, wave: x => 470 + Math.sin(x * .0052) * 120, moon: x => 520 - 250 * Math.sin(clamp((x + 300) / 2600) * Math.PI) + Math.sin(x * .006) * 18, tiny: x => 300 + Math.sin(x * .003) * 40,
};
function fly(o) { flights.push(Object.assign({ t: 0, dur: 1.75, path: PATHS.wave, scale: .5, dir: 1, night: 0, back: false, trail: 1, spill: 0, drop: null }, o)); }
const TEAM = 1400;
function flightX(f, u) { const span = W + TEAM * f.scale + 500 * f.scale; return -TEAM * f.scale - 30 + u * span + 230 * f.scale; }
const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const TC = tmp.getContext('2d');
function node(f, x) { const y = f.path(x), y2 = f.path(x + 8); return { x, y, a: Math.atan2(y2 - y, 8) }; }
function drawFlight(ctx, f) {
  const u = f.linear ? f.t / f.dur : f.t / f.dur, s = f.scale, x0 = flightX(f, u); let c = ctx; if (f.night) { TC.clearRect(0, 0, W, H); c = TC; }
  c.save(); if (f.dir < 0) { c.translate(W, 0); c.scale(-1, 1); }
  const sl = node(f, x0), bob = Math.sin(T * 7) * 3 * s, pairs = [];
  for (let k = 0; k < 4; k++) { const n = node(f, x0 + (395 + k * 235) * s); n.y += Math.sin(T * 8 - k * 1.1) * 5 * s; pairs.push(n); }
  const put = (n, far, k) => { c.save(); c.translate(n.x + (far ? 26 * s : 0), n.y - (far ? 17 * s : 0)); c.rotate(n.a); c.scale(s, s); const i = Math.floor(((T * 1.9 + k * .27 + (far ? .42 : 0)) % 1) * FR); c.drawImage(deerSheet[far ? 1 : 0][i], -OX, -OY, DW, DH); c.restore(); };
  const col = n => [n.x + 60 * s * Math.cos(n.a) + 10 * s * Math.sin(n.a), n.y - 6 * s + 60 * s * Math.sin(n.a)];
  const prow = [sl.x + 190 * s * Math.cos(sl.a), sl.y + 40 * s + 190 * s * Math.sin(sl.a)], hand = [sl.x + 114 * s * Math.cos(sl.a), sl.y + bob - 44 * s + 114 * s * Math.sin(sl.a)];
  const line = (p, q, sag, w, st) => { c.strokeStyle = st; c.lineWidth = w * s; c.beginPath(); c.moveTo(...p); c.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + sag * s, ...q); c.stroke(); };
  c.lineCap = 'round';
  for (let k = 3; k >= 0; k--) put(pairs[k], true, k + .5);
  /* traces: prow to each collar, sagging and alive */
  let prev = prow; for (let k = 0; k < 4; k++) { const q = col(pairs[k]); line(prev, q, 14 + Math.sin(T * 11 + k) * 6, 6, '#2c1710'); prev = q; }
  for (let k = 3; k >= 0; k--) put(pairs[k], false, k);
  /* reins over the backs */
  prev = hand; for (let k = 0; k < 4; k++) { const n = pairs[k], q = [n.x + 148 * s * Math.cos(n.a) + 84 * s * Math.sin(n.a), n.y - 84 * s + 148 * s * Math.sin(n.a)], m = [n.x + 10 * s, n.y - 46 * s]; line(prev, m, 16 + Math.sin(T * 10 + k * 2) * 10, 4.5, '#8f1d1a'); line(m, q, 12 + Math.sin(T * 10 + k * 2 + 1) * 8, 4.5, '#8f1d1a'); prev = m; }
  c.save(); c.translate(sl.x, sl.y + 100 * s + bob); c.rotate(sl.a); c.scale(s, s); drawSleigh(c, T); c.restore();
  c.restore();
  if (f.night) { TC.globalCompositeOperation = 'source-atop'; TC.fillStyle = `rgba(3,20,20,${f.night})`; TC.fillRect(0, 0, W, H); TC.globalCompositeOperation = 'source-over'; ctx.drawImage(tmp, 0, 0); }
  const lx = f.dir < 0 ? W - sl.x : sl.x; f.pos = { x: lx, y: sl.y, v: f.dir * 1500 * s / .5, r: 420 * s }; f.prow = { x: f.dir < 0 ? W - prow[0] : prow[0], y: prow[1] };
  f.sack = { x: lx - f.dir * 110 * s, y: sl.y - 110 * s }; f.tail = { x: lx - f.dir * 200 * s, y: sl.y + 92 * s };
}
function emit(f, dt) {
  if (!f.tail || !f.trail) return; const n = Math.min(14, Math.round(340 * dt * f.trail * (.4 + f.scale)));
  for (let i = 0; i < n && parts.length < 700; i++) { const st = R() < .34; parts.push({ b: f.back, x: f.tail.x + f.dir * R() * 360 * f.scale, y: f.tail.y + (R() - .5) * 14, vx: -f.dir * (30 + R() * 160), vy: (R() - .35) * 70, g: st ? 24 : 46, l: 0, m: st ? .8 + R() * 1.3 : .5 + R() * .9, s: (st ? 12 + R() * 26 : 16 + R() * 60) * (.4 + f.scale), k: st ? (R() < .5 ? 1 : 2) : 0, r: R() * 3 }); }
}
function spill(f, dt) { if (!f.spill || !f.sack || f.sack.x < -50 || f.sack.x > W + 50) return; f.acc = (f.acc || 0) + dt * f.spill; while (f.acc > 1) { f.acc--; letters.push({ x: f.sack.x + (R() - .5) * 30, y: f.sack.y - 10, vx: f.dir * (180 + R() * 420), vy: -320 - R() * 300, a: R() * 6, va: (R() - .5) * 9, f: R() * 6, vf: 4 + R() * 7, i: R() * 4 | 0, s: .6 + R() * .75, l: 0 }); } }

/* drawing */
let skyGrain;
function sky(p) {
  const g = B.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, at(SKY.top, p)); g.addColorStop(.55, at(SKY.mid, p)); g.addColorStop(1, at(SKY.low, p)); B.fillStyle = g; B.fillRect(0, 0, W, H); B.fillStyle = skyGrain || (skyGrain = B.createPattern(grainTile, 'repeat')); B.globalAlpha = .5; B.fillRect(0, 0, W, 900); B.globalAlpha = 1;
  const night = clamp(p - 5.4, 0, 1.2) / 1.2;
  if (night > 0) { B.fillStyle = '#eafff4'; for (const [x, y, r, ph] of stars) { B.globalAlpha = night * (.45 + .4 * Math.sin(T * 1.3 + ph)); B.beginPath(); B.arc(x, y, r, 0, TAU); B.fill(); } B.globalAlpha = 1; }
  /* sun: an arc across the day, sets between stop 4 and 6 */
  if (p < 6.2) { const t = p / 5.6, sx = lerp(250, 1700, t) , sy = 640 - Math.sin(clamp(t) * Math.PI) * 420 + (t > 1 ? 160 * (t - 1) * 5 : 0) + (p > 4 ? (p - 4) * 60 : 0), c = p > 3.6 ? at(['#fff1c9', '#fff1c9', '#fff1c9', '#fff1c9', '#ffe9b0', '#ffd27e', '#ffb07a', '#ffb07a'], p) : '#fff4d6'; const gl = B.createRadialGradient(sx, sy, 40, sx, sy, 420); gl.addColorStop(0, 'rgba(255,244,214,.75)'); gl.addColorStop(1, 'rgba(255,244,214,0)'); B.fillStyle = gl; B.fillRect(sx - 420, sy - 420, 840, 840); B.fillStyle = c; B.beginPath(); B.arc(sx, sy, 74, 0, TAU); B.fill(); }
  if (p > 5.6) aurora(night);
  if (p > 5.5) moon(p);
}
const moonTex = (() => { const k = document.createElement('canvas'); k.width = k.height = 860; const c = k.getContext('2d'); const g = c.createRadialGradient(350, 350, 60, 430, 430, 430); g.addColorStop(0, '#fffdf3'); g.addColorStop(.7, '#f4efd8'); g.addColorStop(1, '#d9dcc2'); c.beginPath(); c.arc(430, 430, 420, 0, TAU); c.fillStyle = g; c.fill(); c.clip(); const r = rng(9); c.fillStyle = 'rgba(150,168,146,.28)';[[300, 300, 110, 80], [380, 220, 80, 60], [560, 360, 130, 110], [620, 250, 60, 50], [360, 560, 120, 70], [250, 450, 60, 80], [520, 600, 90, 60]].forEach(([x, y, a, b]) => { c.beginPath(); for (let i = 0; i <= 26; i++) { const t = i / 26 * TAU, q = 1 + Math.sin(t * 3 + x) * .12 + Math.sin(t * 7 + y) * .06; c.lineTo(x + Math.cos(t) * a * q, y + Math.sin(t) * b * q); } c.fill(); }); for (let i = 0; i < 46; i++) { const x = r() * 860, y = r() * 860, q = 4 + r() * 18; c.fillStyle = 'rgba(130,148,128,.22)'; c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,245,.5)'; c.beginPath(); c.arc(x - q * .2, y - q * .2, q * .75, 0, TAU); c.fill(); } return k; })();
const MOON = { x: 1440, y: 400, r: 395 };
function moon(p) { const u = clamp((p - 5.5) / 1.5), y = lerp(1500, MOON.y, easeOut(u)); const g = B.createRadialGradient(MOON.x, y, 300, MOON.x, y, 760); g.addColorStop(0, `rgba(214,240,206,${.5 * u})`); g.addColorStop(1, 'rgba(214,240,206,0)'); B.fillStyle = g; B.fillRect(MOON.x - 760, y - 760, 1520, 1520); B.drawImage(moonTex, MOON.x - 403, y - 403, 806, 806); }
function aurora(n) { B.save(); B.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { for (let x = -40; x < W; x += 48) { const q = Math.sin(x * .004 + T * .25 + k * 2) * 60 + Math.sin(x * .011 - T * .18 + k) * 26, y = 110 + k * 90 + q, h = 210 + Math.sin(x * .009 + T * .4 + k * 3) * 80, a = n * (.07 + .06 * Math.sin(x * .006 + T * .5 + k * 1.7)); if (a <= 0) continue; B.globalAlpha = a; B.drawImage(auroraTex[k], x, y, 96, h); } } B.restore(); }
const auroraTex = ['90,255,170', '70,220,200', '200,120,220'].map(col => { const k = document.createElement('canvas'); k.width = 96; k.height = 256; const c = k.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.75, `rgba(${col},.9)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, 0, 96, 256); c.globalCompositeOperation = 'destination-in'; const m = c.createLinearGradient(0, 0, 96, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.5, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = m; c.fillRect(0, 0, 96, 256); return k; });

/* Grinch trail: long-toed prints that appear one after another at stop 5 */
const footP = P('M0 14C-9 14-13 6-10 -4C-8 -12-4 -14 0 -14C5 -14 9 -10 10 -3C12 7 8 14 0 14ZM-9 -12C-14 -18-18 -28-15 -36C-11 -32-7 -22-5 -15ZM-3 -16C-6 -26-5 -38 0 -44C4 -38 5 -26 3 -16ZM6 -14C9 -24 14 -32 20 -34C20 -26 15 -16 10 -10Z');
let dash = 9;
function grinch() {
  if (!prints.length) return; B.fillStyle = '#155b12';
  for (const p of prints) { if (T < p.at) continue; const x = p.x - cam; if (x < -60 || x > W + 60) continue; const k = clamp((T - p.at) * 8); B.save(); B.globalAlpha = k; B.translate(x, p.y); B.scale(p.s, p.s * .62); B.rotate(p.a); B.fill(footP); B.restore(); }
}
function placePrints(instant) { if (prints.length) return; const x0 = 5 * STEP + 1290; for (let i = 0; i < 15; i++) { const u = i / 14, side = i % 2 ? 1 : -1; prints.push({ x: x0 + 20 + u * 560 + side * 4, y: 1044 - u * 150 - Math.sin(u * 3) * 24 + side * 13 * (1 - u * .6), s: 1.75 - u * 1.25, a: 1.05, at: instant ? -1 : T + .9 + i * .075 }); } dash = instant ? 9 : 0; }
function drawDash(dt) { if (dash > 1.25) return; dash += dt; if (dash < .35) return; const u = (dash - .35) / .8; if (u > 1.1) return; for (let i = 0; i < 9; i++) { const q = u - i * .028; if (q < 0 || q > 1) continue; const x = 1250 + q * 640, y = 1010 - q * 190 - Math.abs(Math.sin(q * 18)) * 46, s = 1.5 - q * .9; B.globalAlpha = .5 - i * .05; B.fillStyle = i ? '#4f9a2c' : '#2c6b16'; B.beginPath(); B.ellipse(x, y - 60 * s, 34 * s, 62 * s, .5, 0, TAU); B.fill(); if (!i) { B.beginPath(); B.ellipse(x + 24 * s, y - 120 * s, 24 * s, 26 * s, .3, 0, TAU); B.fill(); B.beginPath(); B.moveTo(x - 20 * s, y - 20 * s); B.lineTo(x - 70 * s, y + 10 * s); B.lineTo(x - 10 * s, y); B.lineTo(x + 34 * s, y + 8 * s); B.lineTo(x + 10 * s, y - 24 * s); B.fill(); } } B.globalAlpha = 1; }

function frame(dt) {
  T += dt; const pPrev = cam;
  if (camT < 1) { camT = Math.min(1, camT + dt / camDur); cam = lerp(camFrom, camTo, ease(camT)); }
  const dcam = cam - pPrev, p = cam / STEP;
  sky(p); putTinted(B, L.far, cam, 330); 
  for (const f of flights) if (f.tiny) drawFlight(B, f);
  putTinted(B, L.mid, cam, 620); putStrip(B, L.wood, cam, 520); putStrip(B, L.ground, cam, H - GH);
  grinch(); drawDash(dt);
  /* smoke */
  for (const ch of CHIM) { const x = ch.x - cam; if (x < -100 || x > W + 100) continue; ch.acc = (ch.acc || R()) + dt * 5; if (ch.acc > 1 && smoke.length < 150 && dt) { ch.acc -= 1; smoke.push({ x: ch.x + (R() - .5) * 14, y: H - GH + ch.y, vx: 8 + R() * 14, vy: -50 - R() * 26, l: 0, m: 4 + R() * 2, s: (24 + R() * 14) * ch.big, ph: R() * 9 }); } }
  const smk = p > 6.3 ? spr.smokeN : spr.smoke;
  for (let i = smoke.length; i--;) { const s = smoke[i]; s.l += dt; if (s.l > s.m) { smoke.splice(i, 1); continue; } s.vx += dt * 7 + Math.sin(T * 1.4 + s.ph) * dt * 12; for (const f of flights) if (f.pos && Math.hypot(f.pos.x - s.x + cam, f.pos.y - s.y) < 260) s.vx += f.dir * dt * 700; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - dt * .5; const u = s.l / s.m, z = s.s * (1 + u * 3.2); B.globalAlpha = .5 * (1 - u) * Math.min(1, u * 8); B.drawImage(smk, s.x - cam - z / 2, s.y - z / 2, z, z); } B.globalAlpha = 1;
  for (const f of flights) if (f.back && !f.tiny) drawFlight(B, f);
  drawParts(B, true, dt);
  /* snow: three depths, pushed by the sleigh */
  for (let i = 0; i < NF; i++) { const f = flakes[i], d = .25 + f.z * .75;
    for (const q of flights) { if (!q.pos) continue; const dx = f.x - q.pos.x, dy = f.y - q.pos.y, r = q.pos.r * .9; if (dx * dx + dy * dy < r * r) { const k = (1 - Math.hypot(dx, dy) / r) * dt * (q.back ? .6 : 1); f.vx += q.dir * 1500 * k; f.vy += (dy > 0 ? 1 : -1) * 1100 * k + Math.sin(dx * .03 + f.ph) * 900 * k; } }
    f.vx *= 1 - Math.min(1, dt * 1.6); f.vy *= 1 - Math.min(1, dt * 1.6);
    f.x += (14 + Math.sin(T * .8 + f.ph) * 22) * d * dt + f.vx * dt - dcam * d * .55; f.y += (34 + 92 * d) * dt + f.vy * dt;
    if (f.y > H + 20) { f.y = -20; f.x = R() * W; } if (f.y < -30) f.y = H + 10; if (f.x > W + 20) f.x -= W + 40; if (f.x < -20) f.x += W + 40;
    B.globalAlpha = .45 + .5 * d; if (f.s === 2) B.globalAlpha = .7; B.drawImage(spr.flake[f.s], f.x, f.y, f.sz, f.sz); } B.globalAlpha = 1;
  /* front canvas only when something is there */
  const live = flights.some(f => !f.back) || letters.length || parts.some(q => !q.b);
  if (live || front._dirty) { F.clearRect(0, 0, W, H); front._dirty = live; if (live) { drawParts(F, false, dt); for (const f of flights) if (!f.back) drawFlight(F, f); drawLetters(dt); } }
  for (let i = flights.length; i--;) { const f = flights[i]; f.t += dt; emit(f, dt); spill(f, dt); if (f.drop && !f.dropped && f.t / f.dur > f.dropAt) { f.dropped = 1; f.drop(f); } if (f.t > f.dur) { flights.splice(i, 1); f.end && f.end(); } }
}
function drawParts(c, b, dt) { for (let i = parts.length; i--;) { const q = parts[i]; if (q.b !== b) continue; q.l += dt; if (q.l > q.m) { parts.splice(i, 1); continue; } q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; const u = q.l / q.m; let z = q.s; if (q.k) { z *= 1 - u * .7; c.globalAlpha = (1 - u) * (.65 + .35 * Math.sin(T * 16 + q.r * 9)); c.drawImage(q.k === 1 ? spr.star : spr.star2, q.x - z / 2, q.y - z / 2, z, z); } else { z *= .5 + u * 1.3; c.globalAlpha = .55 * (1 - u); c.drawImage(spr.powder, q.x - z / 2, q.y - z / 2, z, z); } } c.globalAlpha = 1; }
function drawLetters(dt) { for (let i = letters.length; i--;) { const l = letters[i]; l.l += dt; if (l.to) { const u = clamp(l.l / l.m); l.x = lerp(l.x0, l.to[0], u); l.y = lerp(l.y0, l.to[1], u) - Math.sin(u * Math.PI) * l.h; if (u >= 1) { letters.splice(i, 1); puff(l.to[0] + cam, l.to[1]); continue; } if (u > .85) l.s *= 1 - dt * 5; } else { l.vy += 900 * dt; l.vx *= 1 - dt * .7; if (l.vy > 420) l.vy = 420; l.x += (l.vx + Math.sin(T * 4 + l.f) * 70) * dt; l.y += l.vy * dt; if (l.y > H + 80) { letters.splice(i, 1); continue; } } l.a += l.va * dt; l.f += l.vf * dt; F.save(); F.translate(l.x, l.y); F.rotate(l.a); F.scale(l.s, l.s * (.25 + .75 * Math.abs(Math.cos(l.f * .5)))); F.drawImage(spr.letters[l.i], -48, -34); F.restore(); } }
function puff(x, y) { for (let i = 0; i < 12; i++) smoke.push({ x: x + (R() - .5) * 30, y: y, vx: (R() - .5) * 90, vy: -60 - R() * 120, l: 0, m: 1.6 + R(), s: 40 + R() * 24, ph: R() * 9 }); }

/* loop + fps meter */
let last = 0; const fps = window.__fps = { on: false, d: [] }; let slow = 0;
function loop(t) { const raw = (t - last) / 1000; last = t; if (fps.on) fps.d.push(raw * 1000); const dt = clamp(raw, 0, .05); if (raw > .03 && raw < .3) { if (++slow > 60 && NF > 160) { NF = 160; slow = 0; } } else slow = Math.max(0, slow - .2); frame(dt); requestAnimationFrame(loop); }

/* ---------- document choreography (WAAPI, all finishable) ---------- */
let anims = [], timers = [];
const A = (el, kf, dur, delay, easing) => { if (!el) return; const a = el.animate(kf, { duration: dur, delay: delay || 0, easing: easing || 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }); anims.push(a); return a; };
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const wipe = (el, dur, delay, e) => A(el, [{ clipPath: 'inset(-20% 100% -20% -2%)' }, { clipPath: 'inset(-20% -4% -20% -2%)' }], dur, delay, e || 'linear');
const ENTER = {
  1(s, d) { // letter comes out of the workshop, seal cracks, the sheet rises from the envelope
    const env = $('.env', s), doc = $('.doc', s); env.style.display = 'block';
    A(env, [{ transform: 'translate(1010px,180px) scale(.05) rotate(40deg)', opacity: 0 }, { transform: 'translate(980px,120px) scale(.08) rotate(30deg)', opacity: 1, offset: .08 }, { transform: 'translate(400px,-160px) scale(.55) rotate(-9deg)', offset: .55 }, { transform: 'none', opacity: 1 }], 820, d, 'ease-in-out');
    A($('.sealL', env), [{ transform: 'none' }, { transform: 'translate(-70px,120px) rotate(-70deg)', opacity: 0 }], 420, d + 960, 'ease-in'); A($('.sealR', env), [{ transform: 'none' }, { transform: 'translate(80px,130px) rotate(80deg)', opacity: 0 }], 420, d + 960, 'ease-in');
    A($('.flap', env), [{ transform: 'scaleY(1)' }, { transform: 'scaleY(-.9)' }], 360, d + 1060, 'ease-in-out');
    A(doc, [{ transform: 'translateY(260px) scale(.72,.1)', opacity: 0 }, { transform: 'translateY(240px) scale(.74,.12)', opacity: 1, offset: .1 }, { transform: 'translateY(-60px) scale(.86,.9)', offset: .6 }, { transform: 'none', opacity: 1 }], 760, d + 1300, 'cubic-bezier(.3,.7,.2,1)');
    A(env, [{ opacity: 1 }, { opacity: 0 }], 260, d + 1640, 'linear'); },
  2(s, d) { A($('.printer', s), [{ transform: 'translateY(-260px)' }, { transform: 'none' }], 420, d); A($('.doc', s), [{ transform: 'translateY(-102%)' }, { transform: 'none' }], 1500, d + 380, 'steps(17,end)'); A($('.head', s), [{ transform: 'translateX(0)' }, { transform: 'translateX(1010px)' }, { transform: 'translateX(60px)' }, { transform: 'translateX(1060px)' }, { transform: 'translateX(0)' }], 1500, d + 380, 'linear'); },
  3(s, d) { A($('.doc', s), [{ transform: 'perspective(2400px) translate(-380px,-1000px) rotateX(70deg) rotate(-38deg) scale(.5)' }, { transform: 'perspective(2400px) translate(60px,-320px) rotateX(-42deg) rotate(13deg) scale(.8)', offset: .5 }, { transform: 'perspective(2400px) translate(-14px,-30px) rotateX(16deg) rotate(-4deg)', offset: .8 }, { transform: 'none' }], 1150, d, 'ease-in-out'); $$('.box path', s).forEach((b, i) => A(b, [{ strokeDashoffset: 170 }, { strokeDashoffset: 0 }], 320, d + 1000 + i * 150, 'ease-out')); A($('.comment', s), [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], 320, d + 1450); },
  4(s, d) { A($('.doc', s), [{ transform: 'translateY(1080px) rotate(5deg)' }, { transform: 'none' }], 620, d); $$('.row,.foot', s).forEach((r, i) => wipe(r, 420, d + 480 + i * 190, 'steps(22,end)')); A($('.qr', s), [{ transform: 'scale(2.1) rotate(9deg)', opacity: 0 }, { transform: 'scale(.95)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], 340, d + 1350, 'ease-in'); },
  5(s, d) { A($('.doc', s), [{ transform: 'translate(-1500px,60px) rotate(-12deg)' }, { transform: 'none' }], 700, d); later(() => placePrints(false), d + 300); const paw = $('.paw', s); A(paw, [{ transform: 'translateY(190px)' }, { transform: 'translateY(8px)', offset: .3 }, { transform: 'translateY(0)', offset: .68 }, { transform: 'translateY(200px)' }], 1300, d + 1650, 'ease-in-out'); A($('.smear', s), [{ opacity: 0 }, { opacity: 1 }], 160, d + 2350, 'linear'); $$('.hand .ln', s).forEach((l, i) => wipe(l, 480, d + 1000 + i * 430)); A($('.ul', s), [{ strokeDashoffset: 700 }, { strokeDashoffset: 0 }], 420, d + 1950, 'ease-out'); },
  6(s, d) { const doc = $('.doc', s); A(doc, [{ clipPath: 'inset(0 0 100% 0)', transform: 'translateY(60px)' }, { clipPath: 'inset(0 0 66% 0)', offset: .3 }, { clipPath: 'inset(0 0 66% 0)', offset: .4 }, { clipPath: 'inset(0 0 33% 0)', offset: .65 }, { clipPath: 'inset(0 0 33% 0)', offset: .72 }, { clipPath: 'inset(0 0 -5% 0)', transform: 'none' }], 1000, d, 'ease-out'); $$('.fill', s).forEach((f, i) => wipe(f, 300, d + 850 + i * 210)); wipe($('.sig', s), 620, d + 1800); },
  7(s, d) { const f = d > 0 ? 1 : 0; A($('.doc', s), [{ transform: 'translateY(1150px) rotate(-7deg)' }, { transform: 'none' }], 700, f ? 3600 : 0); A($('.pin', s), [{ transform: 'translate(60px,-260px) scale(2)', opacity: 0 }, { transform: 'none', opacity: 1 }], 240, f ? 4250 : 600, 'ease-in'); $$('.tr', s).forEach((r, i) => A(r, [{ opacity: 0 }, { opacity: 1 }], 220, (f ? 4050 : 400) + i * 80, 'linear')); },
  9(s, d) { A($('header', s), [{ transform: 'translateY(-260px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 500, d); $$('.card', s).forEach((c, i) => A(c, [{ transform: 'translateY(1150px) rotate(-7deg)' }, { transform: 'none' }], 650, d + 250 + i * 140)); },
};
const ROUTE = [null, { path: PATHS.fall, scale: .5 }, { path: PATHS.high, scale: .56 }, { path: PATHS.wave, scale: .56, spill: 34, dur: 1.9 }, { path: PATHS.rise, scale: .5 }, { path: PATHS.swoop, scale: .5 }, { path: PATHS.dip, scale: .6 }, { path: PATHS.moon, scale: .84, night: .76, back: true, dur: 4, trail: 1.5 }];
function settle() { anims.forEach(a => { try { a.finish(); a.cancel(); } catch (e) { } }); anims = []; timers.forEach(clearTimeout); timers = []; flights.length = 0; letters.length = 0; parts.length = 0; cam = camTo; camT = 1; slides.forEach((s, i) => { s.classList.toggle('on', i === cur); const e = $('.env', s); if (e) e.style.display = 'none'; }); if (cur === 5) placePrints(true); busy = false; warm(); }
/* pre-raster the neighbouring sheet so its first frame costs nothing */
function warm() { if (!RM) slides.forEach((s, i) => s.classList.toggle('warm', i === cur + 1)); }
function finishSoon(ms) { later(() => { busy = false; warm(); }, ms); }
function go(n, instant) {
  n = clamp(n, 0, LAST); if (busy) { settle(); return; }
  const prev = cur; if (n === prev && !instant) { if (n === LAST) finale(); return; }
  anims.forEach(a => a.cancel()); anims = []; timers.forEach(clearTimeout); timers = []; flights.length = 0;
  cur = n; prints.length = 0; camFrom = cam; camTo = Math.min(n, 7) * STEP; history.replaceState(null, '', '#' + n); num.textContent = n || ''; num.style.visibility = n ? 'visible' : 'hidden'; sync();
  if (RM || instant) { cam = camTo; settle(); if (RM) still(); return; }
  busy = true; const dir = n > prev ? 1 : -1, out = slides[prev], inn = slides[n], far = Math.abs(n - prev) > 1;
  camT = 0; camDur = n === 7 && dir > 0 ? 2.6 : 2.0;
  const back = dir < 0, rt = ROUTE[n] || { path: PATHS.high };
  fly(Object.assign({}, rt, back ? { dir: -1, night: 0, back: false, spill: 0, scale: .5, dur: 1.75, path: PATHS.high } : {}));
  const f = flights[flights.length - 1];
  if (n >= 6) f.night = f.night || (n === 6 ? .28 : .6);
  /* the wake takes the old sheet with it */
  if (out && prev) { const at = n === 7 && !back ? 500 : 620; $$('.doc,.mount', out).forEach(d => A(d, [{ transform: 'none', opacity: 1 }, { transform: `translate(${dir * 60}px,-24px) rotate(${dir * 3}deg)`, offset: .25, opacity: 1 }, { transform: `translate(${dir * 2100}px,-420px) rotate(${dir * 34}deg)`, opacity: 1 }], 620, at, 'ease-in')); later(() => out.classList.remove('on'), at + 630); }
  else if (out) out.classList.remove('on');
  const start = back ? 900 : n === 1 ? 1650 : n === 7 ? 1 : 1050;
  if (n === 1 && !back) { f.drop = fl => { for (let i = 0; i < 4; i++) letters.push({ x: fl.sack.x, y: fl.sack.y, x0: fl.sack.x, y0: fl.sack.y, to: [2730 + 330 * .64 + 29 - STEP, H - GH + (CHIM_WORK().y)], h: 130 + i * 40, m: .55 + i * .12, l: -i * .07, a: 0, va: 9 - i * 4, f: 0, vf: 9, i, s: .8 }); }; f.dropAt = .56; }
  inn.classList.add('on'); if (back) A($('.doc', inn), [{ transform: 'translateX(-1900px) rotate(-14deg)' }, { transform: 'none' }], 700, start), $('.printer', inn) && A($('.printer', inn), [{ opacity: 0 }, { opacity: 1 }], 200, start), n === 5 && later(() => placePrints(true), start);
  else if (ENTER[n]) ENTER[n](inn, start);
  finishSoon(back ? 1750 : n === 7 ? 5100 : n === 1 ? 4100 : n === 5 ? 4100 : n === 6 ? 3600 : n === 9 ? 2600 : n === 0 ? 1750 : 3000);
}
const CHIM_WORK = () => CHIM.find(c => c.x > 2730 && c.x < 3070);
function finale() { if (RM) return; fly({ path: PATHS.moon, scale: .84, night: .76, back: true, dur: 4, trail: 1.5 }); }
/* ambient: waiting scene and the closing slide */
setInterval(() => { if (RM || busy || document.hidden || flights.length) return; if (cur === 0) fly({ path: PATHS.tiny, scale: .2, back: true, tiny: true, dur: 8, trail: .12 }); if (cur >= 7) fly({ path: x => 300 + Math.sin(x * .004) * 46, scale: .3, night: .84, back: true, dur: 7, trail: .5 }); }, 9000);
function still() { flights.length = 0; if (cur === 0) fly({ path: PATHS.high, scale: .5, back: true, t: 1.75 * .55, trail: 0 }); if (cur >= 7) fly({ path: () => 330, scale: .5, back: true, night: .76, t: 1.75 * .80, trail: 0 }); frame(0); F.clearRect(0, 0, W, H); }
/* test hook: deterministic frames */
window.__deck = { go, settle, frame, get cur() { return cur; }, get busy() { return busy; } };

/* ---------- navigation ---------- */
const num = $('#num'); const next = () => go(cur + 1), prev = () => go(cur - 1);
const back1 = () => { if (busy) settle(); else if (cur > 0) go(cur - 1); };
function key(e) { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { if (k === 'Enter' && document.activeElement && document.activeElement.tagName === 'A') return; next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) back1();
  else if (k === 'Home') { settle(); go(0, true); } else if (k === 'End') { settle(); go(LAST, true); }
  else if (k === 'f' || k === 'F') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => { }); }
  else if (k === 'n' || k === 'N') notes(); else if (/^[0-9]$/.test(k)) { settle(); go(+k, true); } else return; e.preventDefault(); }
addEventListener('keydown', key);
let px = null, moved = false; addEventListener('pointerdown', e => { px = [e.clientX, e.clientY]; moved = false; });
addEventListener('pointerup', e => { if (!px) return; const dx = e.clientX - px[0], dy = e.clientY - px[1]; px = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { moved = true; dx < 0 ? next() : back1(); } });
addEventListener('click', e => { if (moved) { moved = false; return; } const a = e.target.closest && e.target.closest('a'); if (a) { setTimeout(() => a.blur(), 0); return; } if (String(getSelection())) return; next(); });
addEventListener('dragstart', e => e.preventDefault());
addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1)); if (n >= 0 && n !== cur) { settle(); go(n, true); } });

/* ---------- presenter window ---------- */
let pw = null, t0 = null; const noteOf = i => ($('.note', slides[i]) || {}).textContent || '';
function notes() {
  if (pw && !pw.closed) { pw.focus(); return; } pw = open('', 'santaops-notes', 'width=1280,height=820'); if (!pw) return; const d = pw.document; d.open(); d.write('<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>Notatki prowadzącego</title></head><body></body></html>'); d.close();
  const st = d.createElement('style'); st.textContent = $('#css').textContent + `\nhtml,body{overflow:auto!important;background:#12302d!important;margin:0}body{color:#f4fffa;font:400 30px/1.45 Grenze,serif;padding:26px 34px;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:22px 36px;min-height:100vh;align-content:start;cursor:default}#bar{grid-column:1/-1;display:flex;gap:48px;align-items:baseline;font:700 46px 'Courier Prime',monospace}#bar small{font:400 24px Grenze}#nt{white-space:pre-wrap;font-size:32px}.pv{width:100%;aspect-ratio:16/9;position:relative;overflow:hidden;background:#8fcdd4}.pv .slide{display:block!important;transform-origin:0 0;visibility:visible!important}.pv .env,.pv .note{display:none!important}.cap{font-size:24px;margin:0 0 6px}button{font:700 24px Grenze;background:#f4fffa;color:#12302d;border:0;padding:8px 18px}`; d.head.append(st);
  d.body.innerHTML = '<div id="bar"><span id="ck"></span><span id="el">00:00</span><span id="ix"></span><button id="rs" tabindex="-1">Zeruj czas</button></div><div id="nt"></div><div><p class="cap">Teraz</p><div class="pv" id="pn"></div><p class="cap" style="margin-top:18px">Następny</p><div class="pv" id="px"></div></div>';
  d.getElementById('rs').onclick = e => { t0 = Date.now(); e.target.blur(); }; pw.addEventListener('keydown', key); pw.addEventListener('resize', sync); if (!t0) t0 = Date.now(); sync();
  const iv = setInterval(() => { if (!pw || pw.closed) { clearInterval(iv); return; } const n = new Date(), e = Math.floor((Date.now() - t0) / 1000), z = v => String(v).padStart(2, '0'); pw.document.getElementById('ck').textContent = n.toLocaleTimeString('pl-PL'); pw.document.getElementById('el').textContent = z(Math.floor(e / 60)) + ':' + z(e % 60); }, 250);
}
function sync() { if (!pw || pw.closed) return; const d = pw.document; d.getElementById('nt').textContent = noteOf(cur); d.getElementById('ix').textContent = cur + ' / ' + LAST; [['pn', cur], ['px', cur + 1]].forEach(([id, i]) => { const b = d.getElementById(id); b.innerHTML = ''; b.style.background = SKY.mid[Math.min(i, 7)]; b.style.visibility = i > LAST ? 'hidden' : 'visible'; if (i > LAST) return; const c = d.importNode(slides[i], true); c.classList.remove('warm'); c.classList.add('on'); $$('[style]', c).forEach(q => q.classList.contains('env') && (q.style.display = 'none')); b.append(c); c.style.transform = `scale(${b.clientWidth / W})`; }); }

/* start: touch every baked bitmap once so the first pass does not wait for uploads */
for (const s of [L.far, L.mid]) s.sets.forEach(q => B.drawImage(q[1], 0, 0)); for (const s of [L.wood, L.ground]) s.tiles.forEach(q => B.drawImage(q[1], 0, 0)); deerSheet.flat().concat(spr.letters, spr.smoke, spr.smokeN, spr.powder, spr.star, spr.star2, moonTex, auroraTex).forEach(q => B.drawImage(q, 0, 0)); F.drawImage(spr.letters[0], 0, 0); F.clearRect(0, 0, W, H);

const h0 = parseInt(location.hash.slice(1)); cur = -1; go(h0 >= 0 ? clamp(h0, 0, LAST) : 0, true);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (RM) still(); });
if (RM) still(); else { last = performance.now(); requestAnimationFrame(loop); }
})();

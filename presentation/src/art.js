/* ---------- ART: deer, sleigh, Santa (vector, drawn from SVG path data) ---------- */
const P = d => new Path2D(d);
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const DEER = {
  body: P('M-84 -20C-86 -38-66 -46-42 -41C-14 -36 14 -37 40 -47C62 -55 82 -40 84 -10C86 18 66 38 42 37C14 35-8 20-34 18C-52 20-66 22-76 10C-82 2-84 -8-84 -20Z'),
  shade: P('M-80 -4C-66 4-40 2-14 6C14 10 46 20 80 4C78 26 60 38 42 37C14 35-8 20-34 18C-52 20-66 22-76 10C-79 6-80 2-80 -4Z'),
  rump: P('M-84 -20C-85 -34-74 -42-62 -42C-70 -30-70 -10-64 4C-68 14-74 14-78 6C-82 0-84 -10-84 -20Z'),
  neck: P('M30 -44C56 -60 72 -84 92 -100C106 -108 122 -100 128 -84C122 -62 110 -44 100 -18C94 4 86 16 74 20C56 10 38 -14 30 -44Z'),
  ruff: P('M122 -74C120 -56 112 -44 108 -30L112 -22L102 -16L104 -4L94 0L92 16L82 14L72 30L66 18C72 -8 84 -38 98 -60C104 -70 114 -78 122 -74Z'),
  head: P('M92 -100C98 -116 116 -122 130 -114C142 -108 152 -98 166 -92C178 -88 186 -80 182 -70C178 -62 166 -62 154 -64C142 -66 134 -66 122 -70C106 -72 90 -86 92 -100Z'),
  muzzle: P('M160 -94C176 -90 187 -82 182 -71C178 -62 164 -63 155 -65C158 -74 156 -84 160 -94Z'),
  nose: P('M172 -89C182 -86 187 -80 183 -74C178 -72 172 -78 172 -89Z'),
  ear: P('M104 -110C92 -116 82 -126 78 -134C92 -134 106 -128 112 -116Z'),
  earIn: P('M103 -113C94 -118 88 -124 84 -130C94 -129 102 -124 107 -117Z'),
  tail: P('M-80 -34C-94 -42-102 -36-104 -24C-96 -26-90 -22-82 -18Z'),
  eye: P('M128 -101C132 -105 138 -103 139 -98C135 -95 130 -96 128 -101Z'),
  /* antler: beam sweeping back then up and forward, with tines */
  beam: P('M110 -114C98 -136 74 -150 64 -174C54 -198 64 -222 86 -236C76 -220 72 -200 78 -182C86 -160 108 -142 118 -116Z'),
  tines: [P('M66 -190C52 -196 42 -208 38 -224C50 -212 60 -206 70 -204Z'), P('M76 -216C64 -224 60 -236 62 -250C70 -238 76 -230 84 -226Z'), P('M76 -186C92 -190 104 -202 108 -218C112 -198 102 -180 82 -172Z'), P('M100 -140C118 -142 130 -152 138 -168C140 -148 128 -132 108 -130Z'), P('M72 -158C58 -158 46 -166 40 -178C54 -174 64 -172 70 -172Z')],
  collar: P('M44 -48C58 -20 74 2 92 14L84 24C62 12 44 -14 34 -44Z'),
  girth: P('M-4 -41C0 -18 2 8 -2 28L10 33C14 10 12 -18 8 -41Z'),
  blanket: P('M-34 -42C-14 -38 14 -38 34 -45C38 -28 38 -14 34 -2C14 2-14 0-36 -6C-38 -18-37 -32-34 -42Z'),
};
function limb(c, x, y, a1, l1, a2, l2, w0, w1, w2, col, hoofCol, sock) {
  const kx = x + Math.sin(a1) * l1, ky = y + Math.cos(a1) * l1;
  const ex = kx + Math.sin(a2) * l2, ey = ky + Math.cos(a2) * l2;
  const n1x = Math.cos(a1), n1y = -Math.sin(a1), n2x = Math.cos(a2), n2y = -Math.sin(a2);
  c.fillStyle = col; c.beginPath();
  c.moveTo(x - n1x * w0, y - n1y * w0); c.quadraticCurveTo(lerp(x, kx, .5) - n1x * w0 * .9, lerp(y, ky, .5) - n1y * w0 * .9, kx - n1x * w1, ky - n1y * w1);
  c.lineTo(ex - n2x * w2, ey - n2y * w2); c.lineTo(ex + n2x * w2, ey + n2y * w2); c.lineTo(kx + n1x * w1, ky + n1y * w1);
  c.quadraticCurveTo(lerp(x, kx, .5) + n1x * w0 * .9, lerp(y, ky, .5) + n1y * w0 * .9, x + n1x * w0, y + n1y * w0); c.closePath(); c.fill();
  c.beginPath(); c.arc(kx, ky, w1 * 1.05, 0, TAU); c.fill();
  if (sock) { const sx = lerp(kx, ex, .6), sy = lerp(ky, ey, .6); c.strokeStyle = sock; c.lineWidth = w2 * 2; c.lineCap = 'butt'; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke(); }
  c.save(); c.translate(ex, ey); c.rotate(-a2 + .35); c.fillStyle = hoofCol; c.beginPath(); c.moveTo(-w2 - .5, -3); c.lineTo(w2 + 1, -3); c.lineTo(w2 + 7, 11); c.lineTo(-w2 - 2, 11); c.closePath(); c.fill(); c.restore();
}
/* ph 0..1 gallop. Hind pair and front pair out of phase; each leg slightly offset. */
function drawDeer(c, ph, far, tone) {
  const k = ['#5b2f1e', '#7b4527'], coat = far ? k[0] : k[1], dark = far ? '#42200f' : '#57301b', pale = far ? '#a98e78' : '#e5d2b8', hoof = '#24120c';
  const red = far ? '#8f1d1a' : '#c62a22', bell = far ? '#b98520' : '#f0b53a';
  const s = Math.sin, p = ph * TAU;
  const hind = o => { const sw = s(p + o); const a1 = .15 + sw * .85; const bend = .25 + .75 * Math.max(0, s(p + o + 1.25)); return [a1, a1 - bend - .25]; };
  const front = o => { const sw = s(p + o + Math.PI * .9); const a1 = .35 + sw * .9; const bend = .12 + 1.25 * Math.max(0, s(p + o + Math.PI * .9 + 1.1)); return [a1, a1 - bend]; };
  c.save();
  c.translate(0, s(p + .6) * 4); c.rotate(s(p + 2) * .035);
  let l = hind(.55); limb(c, -60, 2, l[0], 46, l[1], 50, 17, 7.5, 5, dark, hoof);
  l = front(.5); limb(c, 54, 18, l[0], 40, l[1], 46, 13, 6.5, 4.6, dark, hoof);
  c.save(); c.translate(-82, -28); c.rotate(s(p * 1) * .25); c.translate(82, 28); c.fillStyle = pale; c.fill(DEER.tail); c.restore();
  l = hind(0); limb(c, -60, 4, l[0], 48, l[1], 52, 21, 8, 5.4, coat, hoof, pale);
  c.fillStyle = coat; c.fill(DEER.body);
  c.fillStyle = dark; c.globalAlpha = .55; c.fill(DEER.shade); c.globalAlpha = 1;
  c.fillStyle = pale; c.globalAlpha = .85; c.fill(DEER.rump); c.globalAlpha = 1;
  c.fillStyle = red; c.fill(DEER.blanket); c.strokeStyle = bell; c.lineWidth = 3; c.beginPath(); c.moveTo(-36, -9); c.quadraticCurveTo(0, 0, 34, -6); c.stroke();
  for (let i = 0; i < 5; i++) { c.fillStyle = bell; c.beginPath(); c.arc(-30 + i * 14.5, -3 + (i % 2) * 2, 3.6, 0, TAU); c.fill(); }
  c.fillStyle = '#2c1710'; c.fill(DEER.girth);
  l = front(0); limb(c, 56, 18, l[0], 42, l[1], 48, 15, 7, 5, coat, hoof, pale);
  /* neck + head bob */
  c.save(); c.translate(50, -20); c.rotate(s(p + 2.6) * .06 + .06); c.translate(-50, 20);
  c.save(); c.translate(10, 5); c.rotate(.06); c.fillStyle = far ? '#7b6148' : '#9a7a58'; c.fill(DEER.beam); DEER.tines.forEach(t => c.fill(t)); c.restore();
  c.fillStyle = coat; c.fill(DEER.neck); c.fillStyle = pale; c.fill(DEER.ruff);
  c.fillStyle = coat; c.fill(DEER.head); c.fillStyle = pale; c.globalAlpha = .9; c.fill(DEER.muzzle); c.globalAlpha = 1; c.fillStyle = '#1d0e0a'; c.fill(DEER.nose); c.fill(DEER.eye);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(135, -101, 1.3, 0, TAU); c.fill();
  c.fillStyle = dark; c.fill(DEER.ear); c.fillStyle = pale; c.fill(DEER.earIn);
  c.fillStyle = far ? '#a98a64' : '#dcc196'; c.fill(DEER.beam); DEER.tines.forEach(t => c.fill(t));
  /* bridle */
  c.strokeStyle = red; c.lineWidth = 4; c.beginPath(); c.moveTo(152, -101); c.quadraticCurveTo(148, -82, 150, -66); c.moveTo(150, -84); c.lineTo(108, -104); c.stroke();
  c.restore();
  c.fillStyle = red; c.fill(DEER.collar); c.fillStyle = bell;[[48, -32], [58, -14], [70, 2], [83, 14]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 4.2, 0, TAU); c.fill(); });
  c.restore();
}

/* sleigh origin: middle of runners; faces right */
const SL = {
  hull: P('M-214 -112C-232 -150-216 -186-184 -188C-160 -188-150 -166-160 -150C-168 -140-182 -146-180 -156C-192 -148-190 -122-168 -112C-128 -96-74 -110-30 -104C22 -98 52 -92 92 -100C126 -108 150 -132 166 -166C174 -184 196 -186 204 -170C210 -156 198 -146 188 -152C186 -116 168 -70 130 -50C100 -34 40 -30-40 -30C-110 -30-190 -46-214 -112Z'),
  hullLow: P('M-198 -78C-150 -44-70 -56 20 -58C86 -60 130 -70 172 -100C162 -76 148 -60 130 -50C100 -34 40 -30-40 -30C-104 -30-170 -42-198 -78Z'),
  trim: P('M-214 -112C-196 -92-160 -90-120 -92C-60 -94 0 -86 60 -86C120 -88 160 -110 190 -148'),
  runner: P('M-206 0L120 0C172 0 214 -22 226 -56C232 -78 214 -96 198 -84C188 -76 192 -62 204 -62'),
  struts: P('M-150 0C-146 -18-150 -30-146 -42M-60 0C-58 -14-60 -22-58 -34M40 0C38 -14 40 -22 40 -34M124 0C118 -18 122 -32 118 -48'),
  sack: P('M-176 -108C-214 -150-206 -226-166 -258C-150 -270-130 -272-118 -284C-110 -294-92 -294-86 -284C-82 -276-90 -268-84 -258C-52 -236-30 -180-44 -104C-84 -92-136 -92-176 -108Z'),
  sackShade: P('M-176 -108C-214 -150-206 -226-166 -258C-178 -216-172 -160-120 -104C-140 -100-160 -102-176 -108Z'),
  coat: P('M-46 -104C-54 -150-34 -206 14 -212C50 -214 74 -186 80 -150C84 -128 82 -108 78 -98C40 -92-10 -96-46 -104Z'),
  coatShade: P('M-46 -104C-54 -150-34 -206 4 -211C-16 -180-18 -136-2 -100C-18 -100-34 -102-46 -104Z'),
  lap: P('M4 -108C30 -128 80 -128 104 -108C112 -100 110 -92 100 -92C70 -86 30 -90 4 -94Z'),
  face: P('M26 -250C44 -256 64 -250 70 -236C74 -224 72 -212 62 -206C46 -198 28 -206 24 -222Z'),
  nose: P('M66 -236C78 -236 82 -226 74 -222C68 -220 64 -226 66 -236Z'),
  hat: P('M20 -240C16 -266 34 -288 58 -280C72 -274 76 -260 74 -244C56 -252 38 -250 20 -240Z'),
};
function drawSleigh(c, t, o) {
  const wob = Math.sin(t * 5) * 2; const A = o || {};
  c.save();
  /* far runner */
  c.lineCap = 'round'; c.strokeStyle = '#6b4712'; c.lineWidth = 8; c.save(); c.translate(12, -10); c.stroke(SL.runner); c.restore();
  /* sack and gifts */
  c.save(); c.translate(-110, -110); c.rotate(Math.sin(t * 4) * .02); c.translate(110, 110);
  c.fillStyle = '#2f7f70'; c.save(); c.translate(-40, -226); c.rotate(.25); c.fillRect(-32, -30, 58, 52); c.fillStyle = '#f2e4c8'; c.fillRect(-8, -30, 10, 52); c.restore();
  c.fillStyle = '#8a5a34'; c.fill(SL.sack); c.fillStyle = '#6a4125'; c.fill(SL.sackShade);
  c.strokeStyle = '#5a351c'; c.lineWidth = 3; c.stroke(P('M-100 -262C-90 -220-86 -170-92 -112M-120 -262C-134 -220-140 -180-132 -120M-84 -250C-66 -210-58 -170-62 -120'));
  c.strokeStyle = '#f0b53a'; c.lineWidth = 8; c.stroke(P('M-134 -268C-114 -256-96 -256-78 -262'));
  c.fillStyle = '#7d4a22'; c.save(); c.translate(-104, -190); c.rotate(-.12); c.fillRect(-26, -24, 52, 46); c.strokeStyle = '#caa46f'; c.lineWidth = 2.5; c.setLineDash([6, 5]); c.strokeRect(-26, -24, 52, 46); c.setLineDash([]); c.restore();
  c.restore();
  /* Santa */
  c.save(); c.translate(0, wob);
  c.fillStyle = '#c4251d'; c.fill(SL.coat); c.fillStyle = '#8e1515'; c.fill(SL.coatShade);
  /* hat tail flutter */
  const f = Math.sin(t * 9), g = Math.sin(t * 9 - 1);
  c.fillStyle = '#a81a18'; c.beginPath(); c.moveTo(36, -282); c.bezierCurveTo(0, -304 + f * 5, -26, -300 + g * 9, -58, -282 + g * 12); c.bezierCurveTo(-30, -280 + g * 8, -4, -276 + f * 5, 24, -254); c.closePath(); c.fill();
  c.fillStyle = '#c4251d'; c.fill(SL.hat);
  c.fillStyle = '#fff6ea'; c.beginPath(); c.arc(-62, -280 + g * 12, 14, 0, TAU); c.fill(); c.fillStyle = '#e1d3c8'; c.beginPath(); c.arc(-59, -275 + g * 12, 8, 0, TAU); c.fill(); c.fillStyle = '#fff6ea'; c.beginPath(); c.arc(-64, -283 + g * 12, 10, 0, TAU); c.fill();
  c.fillStyle = '#e8a786'; c.fill(SL.face); c.fillStyle = '#d27a5f'; c.beginPath(); c.arc(58, -222, 7, 0, TAU); c.fill(); c.fillStyle = '#d98a6e'; c.fill(SL.nose);
  c.fillStyle = '#2a1512'; c.beginPath(); c.ellipse(60, -235, 2.6, 3.4, 0, 0, TAU); c.fill();
  c.strokeStyle = '#fff6ea'; c.lineWidth = 5; c.beginPath(); c.moveTo(52, -244); c.quadraticCurveTo(60, -248, 67, -243); c.stroke();
  /* beard, blown back */
  c.fillStyle = '#fff6ea'; c.beginPath(); c.moveTo(72, -222); c.bezierCurveTo(84, -208, 80, -188, 66, -176); c.bezierCurveTo(60, -164 + f * 2, 46, -164, 38, -168 + g * 2); c.bezierCurveTo(24, -166 + g * 3, 10, -170 + f * 3, -2, -164 + g * 4); c.bezierCurveTo(4, -178, 6, -184, 4, -190); c.bezierCurveTo(8, -206, 16, -226, 24, -238); c.bezierCurveTo(32, -230, 36, -220, 50, -216); c.bezierCurveTo(58, -220, 66, -222, 72, -222); c.fill();
  c.strokeStyle = '#dccdc0'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(60, -206); c.quadraticCurveTo(52, -186, 34, -176); c.moveTo(44, -206); c.quadraticCurveTo(34, -188, 16, -178); c.moveTo(28, -212); c.quadraticCurveTo(24, -196, 12, -186); c.stroke();
  c.fillStyle = '#fff6ea'; c.beginPath(); c.moveTo(80, -220); c.bezierCurveTo(70, -206, 54, -206, 44, -212); c.bezierCurveTo(54, -216, 66, -222, 80, -220); c.fill();
  /* hat band */
  c.strokeStyle = '#fff6ea'; c.lineWidth = 17; c.beginPath(); c.moveTo(22, -240); c.quadraticCurveTo(46, -258, 74, -247); c.stroke();
  c.strokeStyle = '#e1d3c8'; c.lineWidth = 4; c.beginPath(); c.moveTo(20, -233); c.quadraticCurveTo(46, -250, 74, -240); c.stroke();
  /* lap blanket and arm */
  c.fillStyle = '#23584f'; c.fill(SL.lap);
  c.lineCap = 'round'; c.lineJoin = 'round'; const hy = -146 + Math.sin(t * 6) * 5;
  c.strokeStyle = '#8e1515'; c.lineWidth = 40; c.beginPath(); c.moveTo(26, -178); c.quadraticCurveTo(44, -138, 92, hy + 4); c.stroke();
  c.strokeStyle = '#d63027'; c.lineWidth = 32; c.beginPath(); c.moveTo(26, -181); c.quadraticCurveTo(46, -144, 92, hy); c.stroke();
  c.strokeStyle = '#fff6ea'; c.lineWidth = 17; c.beginPath(); c.moveTo(94, hy - 16); c.lineTo(99, hy + 16); c.stroke();
  c.fillStyle = '#2a1a15'; c.beginPath(); c.ellipse(114, hy, 16, 13, .2, 0, TAU); c.fill();
  c.restore();
  /* hull */
  c.fillStyle = '#b3201c'; c.fill(SL.hull); c.fillStyle = '#7d1214'; c.fill(SL.hullLow);
  c.lineWidth = 6; c.strokeStyle = '#f0b53a'; c.stroke(SL.trim); c.lineWidth = 4; c.stroke(SL.hull);
  /* painted rosemaling on the hull */
  c.strokeStyle = '#f7dca0'; c.lineWidth = 4; c.stroke(P('M-150 -66C-120 -88-96 -62-112 -54C-124 -50-122 -66-108 -70M-92 -62C-66 -86-40 -62-56 -52C-68 -48-66 -64-52 -68M-30 -60C-4 -84 22 -60 6 -50C-6 -46-4 -62 10 -66M36 -60C60 -84 90 -66 72 -52C62 -46 60 -62 74 -68'));
  c.fillStyle = '#f0b53a';[-134, -76, -14, 50, 110].forEach((x, i) => { c.beginPath(); c.arc(x, -78 - (i == 4 ? 4 : 0), 5, 0, TAU); c.fill(); });
  c.strokeStyle = '#c98f22'; c.lineWidth = 8; c.stroke(SL.struts); c.strokeStyle = '#f0b53a'; c.lineWidth = 10; c.stroke(SL.runner); c.strokeStyle = '#fff0c2'; c.lineWidth = 2.5; c.save(); c.translate(0, -3); c.stroke(SL.runner); c.restore();
  /* lantern */
  c.save(); c.translate(204, -164); c.rotate(Math.sin(t * 5) * .2); c.strokeStyle = '#2a1a15'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 14); c.stroke();
  c.fillStyle = '#2a1a15'; c.fillRect(-12, 14, 24, 5); c.fillRect(-12, 42, 24, 5); c.fillStyle = '#ffe08a'; c.fillRect(-9, 19, 18, 23); c.restore();
  c.restore();
}

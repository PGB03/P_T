'use strict';
// ───────── 그림. 외부 이미지 없이 전부 캔버스 벡터로 그립니다. ─────────
const INK = '#1d0a10', BONE = '#f3e7cf', SULFUR = '#ffcc33', BLOOD = '#d5342a';
const TAU = Math.PI * 2;

function P(c, fill, path, lw = 2.4) {
  c.beginPath(); path(c);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
}
const poly = (...p) => c => { for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[0], p[1]); c.closePath(); };
const line = (...p) => c => { for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[0], p[1]); };
const circ = (x, y, r) => c => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
const ell = (x, y, a, b, rot = 0) => c => { c.moveTo(x + a * Math.cos(rot), y + a * Math.sin(rot)); c.ellipse(x, y, a, b, rot, 0, TAU); };
const rr = (x, y, w, h, r) => c => c.roundRect(x, y, w, h, r);
function stroke(c, col, lw, path) { c.beginPath(); path(c); c.lineWidth = lw; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
// 도형 안에서만 오른쪽 그늘과 왼쪽 빛
function shaded(c, fill, path, x, w, lw = 2.4) {
  P(c, fill, path, 0);
  c.save(); c.beginPath(); path(c); c.clip();
  c.fillStyle = 'rgba(20,0,20,.22)'; c.fillRect(x + w * .58, -400, w, 800);
  c.fillStyle = 'rgba(255,240,200,.22)'; c.fillRect(x, -400, w * .16, 800);
  c.restore(); P(c, null, path, lw);
}

// 발끝이 (0,0), 키 약 52
function human(c, o) {
  P(c, o.leg || '#4a3328', rr(-8, -9, 6, 9, 2)); P(c, o.leg || '#4a3328', rr(2, -9, 6, 9, 2));
  if (o.w) weapon(c, o.w);
  const robe = o.robe ? poly(-10, -27, 10, -27, 15, -3, -15, -3) : poly(-10, -27, 10, -27, 12, -7, -12, -7);
  shaded(c, o.body, robe, -14, 28);
  if (o.trim) P(c, o.trim, rr(-3, -26, 6, o.robe ? 22 : 18, 1), 1.4);
  P(c, o.sleeve || o.body, ell(12, -19, 4.5, 6, -.5)); P(c, o.skin || '#eec19a', circ(15, -15, 3.4), 2);
  if (o.shield) P(c, o.shield, poly(-20, -27, -4, -27, -5, -13, -12, -6, -19, -13));
  head(c, o);
}
function head(c, o) {
  const s = o.skin || '#eec19a';
  if (o.ears) { P(c, s, poly(-9, -40, -23, -46, -9, -32), 2); P(c, s, poly(9, -40, 23, -46, 9, -32), 2); }
  if (o.long) P(c, o.hair, rr(-14, -45, 28, 26, 9));
  shaded(c, s, circ(0, -37, 11.5), -11, 23);
  c.fillStyle = INK; c.beginPath(); c.arc(1, -36, 1.8, 0, TAU); c.arc(8, -36, 1.8, 0, TAU); c.fill();
  stroke(c, INK, 1.8, line(-2, -41, 3, -39.5)); stroke(c, INK, 1.8, line(10, -41, 6, -39.5));
  if (o.beard) P(c, o.beard, c => { c.moveTo(-8, -33); c.quadraticCurveTo(4, -30, 11, -33); c.quadraticCurveTo(9, -19, 3, -18); c.quadraticCurveTo(-7, -21, -8, -33); }, 2);
  switch (o.head) {
    case 'straw': P(c, '#e5bd5b', ell(0, -44, 19, 4.5)); P(c, '#e5bd5b', c => { c.moveTo(-9, -45); c.quadraticCurveTo(-7, -56, 0, -56); c.quadraticCurveTo(7, -56, 9, -45); c.closePath(); }); stroke(c, BLOOD, 2.5, line(-8, -46.5, 8, -46.5)); break;
    case 'pot': shaded(c, '#8d949c', c => { c.arc(0, -40, 12.5, Math.PI, 0); c.closePath(); }, -12, 25); stroke(c, INK, 2.6, line(-15, -40, 15, -40)); break;
    case 'helm': shaded(c, o.metal || '#b7c1c9', rr(-12, -50, 25, 24, 8), -12, 25); P(c, INK, rr(-2, -40, 14, 4, 1), 0); P(c, INK, rr(4, -40, 2.5, 11, 1), 0); if (o.plume) P(c, o.plume, c => { c.moveTo(0, -50); c.quadraticCurveTo(-4, -64, -18, -58); c.quadraticCurveTo(-13, -50, 0, -50); }); break;
    case 'hood': P(c, o.body, c => { c.moveTo(-13, -26); c.quadraticCurveTo(-17, -52, 2, -53); c.quadraticCurveTo(12, -51, 12, -43); c.quadraticCurveTo(-4, -46, -6, -27); c.closePath(); }); break;
    case 'mitre': P(c, BONE, poly(-10, -45, -8, -60, 1, -70, 10, -60, 12, -45)); P(c, SULFUR, rr(-1, -64, 4, 16, 1), 0); P(c, SULFUR, rr(-6, -58, 14, 4, 1), 0); break;
    case 'hair': P(c, o.hair, c => { c.moveTo(-12, -35); c.quadraticCurveTo(-15, -52, 2, -51); c.quadraticCurveTo(14, -50, 12, -39); c.quadraticCurveTo(4, -45, -5, -43); c.closePath(); }); break;
    case 'crown': P(c, o.hair, c => { c.moveTo(-12, -35); c.quadraticCurveTo(-14, -50, 2, -50); c.quadraticCurveTo(14, -49, 12, -39); c.quadraticCurveTo(2, -45, -5, -42); c.closePath(); }); P(c, SULFUR, poly(-10, -47, -12, -58, -5, -52, 1, -61, 6, -52, 13, -58, 11, -46)); break;
    case 'wiz': P(c, o.body, ell(0, -45, 18, 4)); P(c, o.body, poly(-10, -46, -5, -66, -13, -73, 3, -68, 10, -46)); break;
  }
}
function weapon(c, w) {
  const wood = '#9a6a3c', steel = '#dfe5e8';
  if (w === 'fork') { stroke(c, INK, 5, line(17, 0, 17, -44)); stroke(c, wood, 2.6, line(17, 0, 17, -44)); stroke(c, INK, 3, c => { line(10, -56, 10, -46, 24, -46, 24, -56)(c); c.moveTo(17, -46); c.lineTo(17, -57); }); }
  if (w === 'spear') { stroke(c, INK, 5, line(17, 0, 17, -46)); stroke(c, wood, 2.6, line(17, 0, 17, -46)); P(c, steel, poly(12, -46, 17, -60, 22, -46), 2); }
  if (w === 'sword') { P(c, steel, poly(14, -18, 24, -50, 29, -52, 28, -46, 19, -16), 2); stroke(c, INK, 4, line(11, -20, 23, -15)); stroke(c, SULFUR, 2, line(11, -20, 23, -15)); }
  if (w === 'mace') { stroke(c, INK, 5, line(15, -12, 21, -40)); stroke(c, wood, 2.6, line(15, -12, 21, -40)); P(c, steel, circ(22, -44, 7)); }
  if (w === 'axe') { stroke(c, INK, 5, line(15, -4, 21, -48)); stroke(c, wood, 2.6, line(15, -4, 21, -48)); P(c, steel, c => { c.moveTo(20, -50); c.quadraticCurveTo(38, -52, 36, -34); c.quadraticCurveTo(28, -40, 18, -38); c.closePath(); }, 2); }
  if (w === 'staff') { stroke(c, INK, 5, line(18, 0, 18, -48)); stroke(c, wood, 2.6, line(18, 0, 18, -48)); P(c, SULFUR, circ(18, -51, 5.5), 2); }
  if (w === 'bow') { stroke(c, INK, 5, c => c.arc(12, -18, 17, -1.35, 1.35)); stroke(c, wood, 2.6, c => c.arc(12, -18, 17, -1.35, 1.35)); stroke(c, BONE, 1.2, line(15.5, -34.5, 15.5, -1.5)); }
}

// 광신이. mood: normal / dumb / pray
function cultist(c, sex, mood) {
  const robe = '#8e1f2b', dark = '#64131f', skin = '#f4cfae', hair = sex === 'f' ? '#e9e0d0' : '#3b2a3e';
  P(c, '#3a2230', rr(-8, -7, 6, 7, 2)); P(c, '#3a2230', rr(2, -7, 6, 7, 2));
  // 뒤쪽 뿔 장식 두건
  if (sex === 'f') { // 양갈래 땋은 머리
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P(c, hair, ell(s * (12 + i * .6), -28 + i * 5, 4.4 - i * .4, 3.8), 1.8);
  }
  shaded(c, robe, c => { c.moveTo(-9, -27); c.lineTo(9, -27); c.quadraticCurveTo(12, -14, 17, -3); c.quadraticCurveTo(0, 0, -17, -3); c.quadraticCurveTo(-12, -14, -9, -27); }, -16, 32);
  stroke(c, SULFUR, 1.8, line(-14.5, -6.5, -5, -5, 5, -5, 14.5, -6.5));
  // 거꾸로 된 별 문장
  stroke(c, SULFUR, 1.3, c => { for (let i = 0; i <= 5; i++) { const a = Math.PI / 2 + i * TAU * 2 / 5; c.lineTo(Math.cos(a) * 5, -15 + Math.sin(a) * 5); } });
  if (mood === 'pray') { P(c, robe, ell(-5, -20, 5, 3.6, .5)); P(c, robe, ell(7, -20, 5, 3.6, -.5)); P(c, skin, rr(-1, -26, 5, 9, 2), 1.8); }
  else {
    P(c, robe, ell(-12, -19, 4.4, 6, .5)); P(c, robe, ell(12, -19, 4.4, 6, -.5));
    // 낡은 성서와 제물칼
    P(c, '#3b1a48', rr(-20, -21, 10, 12, 1.5), 2); P(c, SULFUR, circ(-15, -15, 1.8), 0);
    P(c, '#dfe5e8', c => { c.moveTo(14, -17); c.quadraticCurveTo(24, -24, 20, -34); c.quadraticCurveTo(28, -24, 18, -13); c.closePath(); }, 1.8); P(c, skin, circ(15, -15, 3.2), 1.8);
  }
  // 두건
  P(c, dark, c => { c.moveTo(-14, -25); c.quadraticCurveTo(-19, -55, 0, -56); c.quadraticCurveTo(19, -55, 14, -25); c.quadraticCurveTo(0, -20, -14, -25); });
  P(c, BONE, c => { c.moveTo(-12, -48); c.quadraticCurveTo(-22, -52, -18, -64); c.quadraticCurveTo(-14, -56, -5, -54); c.closePath(); }, 2);
  P(c, BONE, c => { c.moveTo(12, -48); c.quadraticCurveTo(24, -50, 25, -57); c.quadraticCurveTo(15, -57, 5, -54); c.closePath(); }, 2); // 한쪽 뿔은 휘었다
  shaded(c, skin, ell(1, -36, 11, 10.5), -10, 23, 2);
  if (sex === 'f') P(c, hair, c => { c.moveTo(-10, -36); c.quadraticCurveTo(-11, -48, 2, -48); c.quadraticCurveTo(13, -47, 12, -36); c.quadraticCurveTo(9, -42, 4, -42); c.quadraticCurveTo(-4, -43, -10, -36); }, 1.8);
  else P(c, hair, poly(-10, -37, -11, -45, -3, -48, 4, -48, 11, -45, 12, -38, 8, -42, 5, -38, 2, -43, -2, -38, -5, -42), 1.8);
  // 눈
  if (mood === 'dumb') { for (const x of [-3, 6]) { P(c, '#fff', circ(x, -34, 3.9), 1.4); stroke(c, INK, 1.1, c => { for (let i = 0; i < 14; i++) c.lineTo(x + Math.cos(i * .8) * i * .2, -34 + Math.sin(i * .8) * i * .2); }); } P(c, '#7c1d28', ell(2, -28, 2.8, 2), 1); }
  else if (mood === 'pray') { stroke(c, INK, 1.7, c => { c.arc(-3, -35, 2.8, .2, 2.9); c.moveTo(8.8, -34.5); c.arc(6, -35, 2.8, .2, 2.9); }); }
  else {
    for (const x of [-3, 6]) { P(c, '#fff', ell(x, -34.5, 3.4, 4.1), 1.4); P(c, BLOOD, circ(x + .8, -34, 2), 0); P(c, INK, circ(x + .9, -34, 1), 0); }
    stroke(c, INK, 1.5, c => c.arc(2, -30, 2.6, .3, 2.8));
  }
  P(c, 'rgba(224,90,80,.4)', ell(-7, -30.5, 2.2, 1.3), 0); P(c, 'rgba(224,90,80,.4)', ell(10, -30.5, 2, 1.3), 0);
}

function beast(c, col, belly, o = {}) { // 네발짐승
  for (const x of [-12, -6, 7, 12]) P(c, col, rr(x - 2, -9, 5, 9, 2), 2);
  P(c, col, c => { c.moveTo(-14, -18); c.quadraticCurveTo(-26, -20, -25, -31); c.quadraticCurveTo(-18, -26, -12, -22); c.closePath(); }, 2);
  shaded(c, col, ell(0, -15, 17, 8.5), -17, 34); P(c, belly, ell(1, -10.5, 10, 3), 0);
  P(c, col, poly(9, -30, 11, -40, 17, -32), 2); P(c, col, poly(17, -31, 22, -39, 24, -29), 2);
  P(c, col, ell(16, -25, 9, 8)); P(c, belly, ell(23, -22, 6, 4), 2); P(c, INK, circ(28, -23.5, 1.8), 0);
  P(c, o.eye || INK, circ(17, -27, 2), 0); if (o.fire) for (const x of [-10, -3, 4]) P(c, '#ff8a2b', c => { c.moveTo(x - 4, -21); c.quadraticCurveTo(x - 5, -28, x + 1, -34); c.quadraticCurveTo(x + 5, -27, x + 4, -21); c.closePath(); }, 1.8);
}
function skull(c, x, y, s, col = BONE, eye = INK) {
  P(c, col, c => { c.moveTo(x - 8 * s, y + 3 * s); c.quadraticCurveTo(x - 11 * s, y - 10 * s, x, y - 10 * s); c.quadraticCurveTo(x + 11 * s, y - 10 * s, x + 8 * s, y + 3 * s); c.lineTo(x + 5 * s, y + 4 * s); c.lineTo(x + 5 * s, y + 9 * s); c.lineTo(x - 5 * s, y + 9 * s); c.lineTo(x - 5 * s, y + 4 * s); c.closePath(); }, 2);
  P(c, eye, c => { circ(x - 4 * s, y - 1 * s, 2.7 * s)(c); circ(x + 4 * s, y - 1 * s, 2.7 * s)(c); }, 0);
  stroke(c, INK, 1.1, c => { c.moveTo(x - 1.7 * s, y + 5 * s); c.lineTo(x - 1.7 * s, y + 9 * s); c.moveTo(x + 1.7 * s, y + 5 * s); c.lineTo(x + 1.7 * s, y + 9 * s); });
}
function treeTop(c, x, y, r, col) {
  P(c, col, c => { for (let i = 0; i < 7; i++) { const a = i * TAU / 7; circ(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .45, r * .58)(c); } }, 4);
  P(c, col, c => { for (let i = 0; i < 7; i++) { const a = i * TAU / 7; circ(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .45, r * .56)(c); } }, 0);
  P(c, 'rgba(255,245,190,.2)', ell(x - r * .3, y - r * .4, r * .45, r * .3, -.4), 0);
}
function windowLit(c, x, y, w = 11, h = 13) { P(c, '#ffd76a', rr(x, y, w, h, 2), 2.2); stroke(c, INK, 1.4, c => { c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h / 2); c.lineTo(x + w, y + h / 2); }); }

const flame = (x, y, s) => c => { c.moveTo(x - 12 * s, y); c.bezierCurveTo(x - 22 * s, y - 20 * s, x - 6 * s, y - 24 * s, x - 5 * s, y - 42 * s); c.bezierCurveTo(x + 6 * s, y - 34 * s, x + 6 * s, y - 28 * s, x + 8 * s, y - 24 * s); c.bezierCurveTo(x + 22 * s, y - 16 * s, x + 16 * s, y, x + 10 * s, y); c.closePath(); };
const DRAW = { // 이름: [너비, 높이, 발 아래 여백, 그리기]
  farmer: [72, 72, 6, c => human(c, { body: '#5b86a8', head: 'straw', w: 'fork', trim: '#8a5a34' })],
  militia: [72, 72, 6, c => human(c, { body: '#a2703d', head: 'pot', w: 'spear', shield: '#c39a55' })],
  hunter: [72, 72, 6, c => human(c, { body: '#5a6b34', head: 'hood', w: 'bow' })],
  dog: [72, 52, 6, c => beast(c, '#c98d4f', '#f0d9b0')],
  wolf: [72, 52, 6, c => beast(c, '#77838a', '#d5dcdc', { eye: SULFUR })],
  hound: [72, 52, 6, c => beast(c, '#4d1a22', '#8e2b2b', { eye: SULFUR, fire: 1 })],
  slime: [52, 46, 6, c => { shaded(c, '#6fcfc0', c => { c.moveTo(-18, -2); c.quadraticCurveTo(-21, -30, 0, -31); c.quadraticCurveTo(21, -30, 18, -2); c.quadraticCurveTo(0, 3, -18, -2); }, -19, 38); P(c, '#fff', ell(-8, -23, 4, 2.4, -.6), 0); P(c, INK, c => { circ(0, -14, 2.3)(c); circ(9, -14, 2.3)(c); }, 0); stroke(c, INK, 1.8, c => c.arc(4.5, -10, 2.6, .2, 2.9)); }],
  goblin: [72, 72, 6, c => human(c, { body: '#7a5236', skin: '#7fae4a', ears: 1, w: 'mace', leg: '#7fae4a' })],
  spear: [72, 72, 6, c => human(c, { body: '#93414a', skin: '#93b84f', ears: 1, w: 'spear', leg: '#93b84f' })],
  bat: [64, 46, 6, c => { for (const s of [-1, 1]) P(c, '#6b4a6e', c => { c.moveTo(s * 5, -20); c.quadraticCurveTo(s * 15, -38, s * 28, -30); c.quadraticCurveTo(s * 25, -20, s * 23, -14); c.quadraticCurveTo(s * 18, -20, s * 14, -12); c.quadraticCurveTo(s * 9, -17, s * 4, -10); c.closePath(); }); P(c, '#5a3a5e', poly(-7, -24, -7, -34, -1, -26), 2); P(c, '#5a3a5e', poly(7, -24, 7, -34, 1, -26), 2); P(c, '#5a3a5e', circ(0, -18, 9)); P(c, SULFUR, c => { circ(-3, -19, 2)(c); circ(4, -19, 2)(c); }, 0); P(c, '#fff', poly(-2, -14, 0, -10, 2, -14), 0); }],
  novice: [72, 72, 6, c => human(c, { body: '#8a6746', robe: 1, head: 'hood', w: 'mace' })],
  priest: [72, 80, 6, c => human(c, { body: '#f1ead8', trim: SULFUR, robe: 1, head: 'hair', hair: '#c7a15a', w: 'staff' })],
  paladin: [72, 80, 6, c => human(c, { body: '#dfe4e6', trim: '#3f7fb5', head: 'helm', plume: '#3f7fb5', w: 'mace', shield: '#e9e4d2' })],
  elf: [72, 72, 6, c => human(c, { body: '#4f9360', ears: 1, long: 1, head: 'hair', hair: '#f0d989', w: 'bow' })],
  treant: [84, 92, 6, c => { P(c, '#6d4a2f', rr(-15, -12, 11, 12, 3)); P(c, '#6d4a2f', rr(4, -12, 11, 12, 3)); stroke(c, INK, 11, line(-14, -32, -28, -20, -31, -34)); stroke(c, '#6d4a2f', 7, line(-14, -32, -28, -20, -31, -34)); stroke(c, INK, 11, line(14, -32, 28, -24, 33, -38)); stroke(c, '#6d4a2f', 7, line(14, -32, 28, -24, 33, -38)); shaded(c, '#7d5736', rr(-16, -48, 32, 40, 8), -16, 32); treeTop(c, 0, -60, 23, '#5d8f3f'); P(c, SULFUR, c => { circ(-3, -34, 3.4)(c); circ(8, -34, 3.4)(c); }, 2); P(c, INK, ell(3, -23, 6, 3), 0); }],
  soldier: [72, 72, 6, c => human(c, { body: '#b5423c', trim: BONE, head: 'pot', w: 'spear' })],
  knight: [72, 80, 6, c => human(c, { body: '#929da8', trim: BLOOD, head: 'helm', plume: BLOOD, w: 'sword', shield: BLOOD })],
  mage: [72, 88, 6, c => human(c, { body: '#3d5fa3', robe: 1, trim: SULFUR, head: 'wiz', beard: '#e8e6e0', w: 'staff' })],
  chief: [80, 80, 6, c => human(c, { body: '#77503a', trim: '#d5a24a', head: 'straw', beard: '#e4ddd0', w: 'axe', leg: '#3f2c22' })],
  mino: [84, 84, 6, c => { human(c, { body: '#7a4630', skin: '#8f5638', w: 'axe', leg: '#5e3524', sleeve: '#8f5638' }); P(c, BONE, c => { c.moveTo(-9, -44); c.quadraticCurveTo(-25, -44, -23, -60); c.quadraticCurveTo(-15, -52, -5, -49); c.closePath(); }); P(c, BONE, c => { c.moveTo(9, -44); c.quadraticCurveTo(25, -44, 25, -60); c.quadraticCurveTo(15, -52, 5, -49); c.closePath(); }); P(c, '#d9a98a', ell(6, -31, 9, 6)); P(c, INK, c => { circ(3, -31, 1.6)(c); circ(9, -31, 1.6)(c); }, 0); stroke(c, SULFUR, 2, c => c.arc(6, -26, 3.4, .1, 3)); }],
  bishop: [80, 92, 6, c => human(c, { body: '#f1ead8', trim: BLOOD, robe: 1, head: 'mitre', beard: '#dcdad4', w: 'staff' })],
  queen: [80, 84, 6, c => { P(c, 'rgba(170,220,150,.9)', c => { c.moveTo(-6, -24); c.quadraticCurveTo(-34, -52, -32, -20); c.quadraticCurveTo(-26, -8, -6, -16); c.closePath(); }); human(c, { body: '#2f7a55', trim: SULFUR, robe: 1, ears: 1, long: 1, hair: '#e6f0c8', head: 'crown', w: 'staff' }); }],
  hero: [84, 84, 6, c => { P(c, '#2f6cb0', c => { c.moveTo(-6, -27); c.quadraticCurveTo(-28, -16, -27, -2); c.lineTo(-8, -4); c.closePath(); }); human(c, { body: '#e8edf0', trim: '#2f6cb0', head: 'crown', hair: '#e9b44a', w: 'sword', shield: '#2f6cb0' }); }],
  skel: [64, 68, 6, c => { stroke(c, INK, 5, line(-4, 0, -4, -11)); stroke(c, BONE, 2.6, line(-4, 0, -4, -11)); stroke(c, INK, 5, line(5, 0, 5, -11)); stroke(c, BONE, 2.6, line(5, 0, 5, -11)); weapon(c, 'sword'); P(c, BONE, rr(-8, -26, 16, 15, 4)); stroke(c, INK, 1.6, c => { for (const y of [-22, -18, -14]) { c.moveTo(-5, y); c.lineTo(5, y); } }); P(c, BONE, circ(14, -16, 3), 1.8); skull(c, 1, -37, 1.15, BONE, BLOOD); }],
  golem: [96, 88, 6, c => { P(c, '#5d5560', rr(-20, -16, 15, 16, 4)); P(c, '#5d5560', rr(5, -16, 15, 16, 4)); shaded(c, '#776e78', rr(-24, -54, 48, 42, 11), -24, 48, 3); P(c, '#8a808a', circ(-31, -30, 11)); P(c, '#8a808a', circ(32, -26, 13)); P(c, '#6b626d', rr(-12, -70, 26, 22, 7), 3); P(c, SULFUR, c => { circ(-3, -59, 3)(c); circ(8, -59, 3)(c); }, 2); stroke(c, BLOOD, 2.6, line(-12, -42, -4, -34, -9, -26, 2, -20)); }],
  lich: [76, 88, 6, c => { P(c, '#31425c', c => { c.moveTo(-10, -34); c.lineTo(10, -34); c.quadraticCurveTo(15, -14, 20, 0); c.lineTo(10, -5); c.lineTo(4, 1); c.lineTo(-3, -5); c.lineTo(-10, 1); c.lineTo(-18, -4); c.quadraticCurveTo(-13, -18, -10, -34); }); P(c, SULFUR, rr(-3, -33, 6, 20, 1), 1.4); weapon(c, 'staff'); P(c, BONE, circ(17, -20, 3.2), 1.8); skull(c, 1, -46, 1.25, BONE, '#4fb9d6'); P(c, SULFUR, poly(-11, -55, -14, -69, -6, -61, 1, -72, 7, -61, 15, -69, 12, -55)); }],
  doll: [68, 72, 6, c => { stroke(c, INK, 6, line(0, 0, 0, -26)); stroke(c, '#9a6a3c', 3, line(0, 0, 0, -26)); stroke(c, INK, 6, line(-17, -23, 17, -23)); stroke(c, '#9a6a3c', 3, line(-17, -23, 17, -23)); P(c, '#8e1f2b', poly(-10, -28, 10, -28, 13, -9, -13, -9)); P(c, '#d9bb84', circ(0, -39, 12)); stroke(c, INK, 2, c => { line(-7, -43, -2, -38)(c); c.moveTo(-2, -43); c.lineTo(-7, -38); c.moveTo(3, -43); c.lineTo(8, -38); c.moveTo(8, -43); c.lineTo(3, -38); }); stroke(c, BLOOD, 2, line(-5, -32, -2, -34, 1, -32, 4, -34, 7, -32)); P(c, BONE, poly(-9, -49, -14, -61, -3, -51), 2); P(c, BONE, poly(9, -49, 14, -61, 3, -51), 2); }],
  bonewall: [52, 68, 6, c => { for (const [x, h] of [[-13, 40], [0, 54], [13, 44]]) { P(c, BONE, poly(x - 6, 0, x - 5, -h + 12, x, -h, x + 5, -h + 12, x + 6, 0)); stroke(c, '#c5b393', 1.6, line(x - 1, -5, x, -h + 14)); } skull(c, 0, -14, .85); }],
  // 건물
  house: [150, 140, 10, c => { shaded(c, '#ecd9b3', rr(-52, -62, 104, 62, 3), -52, 104, 3.5); stroke(c, '#8a5a34', 6, c => { line(-50, -30, 50, -30)(c); c.moveTo(-22, -60); c.lineTo(-22, 0); c.moveTo(22, -60); c.lineTo(22, 0); }); P(c, '#7a4a2a', rr(-13, -36, 26, 36, 4), 3); windowLit(c, -44, -52, 16, 17); windowLit(c, 28, -52, 16, 17); P(c, '#8a7468', rr(26, -118, 15, 34, 2), 3); shaded(c, '#b34b34', poly(-66, -56, -40, -108, 40, -108, 66, -56), -66, 132, 3.5); stroke(c, 'rgba(60,10,10,.35)', 2.5, c => { c.moveTo(-54, -73); c.lineTo(54, -73); c.moveTo(-46, -90); c.lineTo(46, -90); }); }],
  mill: [150, 170, 10, c => { shaded(c, '#e8dcc2', poly(-34, 0, -24, -88, 24, -88, 34, 0), -34, 68, 3.5); P(c, '#7a4a2a', rr(-11, -32, 22, 32, 10), 3); windowLit(c, -8, -62, 16, 16); P(c, '#9b4a38', c => { c.moveTo(-30, -86); c.quadraticCurveTo(0, -134, 30, -86); c.closePath(); }, 3.5); c.save(); c.translate(0, -92); c.rotate(.45); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); P(c, BONE, rr(3, -58, 15, 48, 2), 2.6); stroke(c, INK, 4, line(0, 0, 0, -60)); } P(c, '#7a4a2a', circ(0, 0, 6), 3); c.restore(); }],
  barn: [150, 130, 10, c => { shaded(c, '#a84434', poly(-50, 0, -50, -52, -36, -86, 0, -104, 36, -86, 50, -52, 50, 0), -50, 100, 3.5); P(c, BONE, rr(-22, -44, 44, 44, 2), 3); stroke(c, '#a84434', 5, c => { line(-20, -42, 20, -2)(c); c.moveTo(20, -42); c.lineTo(-20, -2); }); P(c, '#4a1d18', circ(0, -70, 10), 3); stroke(c, INK, 11, line(-56, -48, -38, -90, 0, -110, 38, -90, 56, -48)); stroke(c, '#6d5a50', 6, line(-56, -48, -38, -90, 0, -110, 38, -90, 56, -48)); P(c, '#e2b84c', ell(54, -9, 15, 10), 3); }],
  chest: [130, 110, 10, c => { P(c, SULFUR, c => { for (let i = 0; i < 8; i++) circ(-34 + i * 10, -58 - (i % 3) * 7, 9)(c); }, 3); shaded(c, '#8a5530', rr(-48, -50, 96, 50, 5), -48, 96, 3.5); P(c, '#d9a834', rr(-34, -50, 9, 50, 0), 2.5); P(c, '#d9a834', rr(25, -50, 9, 50, 0), 2.5); P(c, '#d9a834', rr(-10, -42, 20, 20, 4), 2.6); P(c, INK, circ(0, -33, 3.6), 0); shaded(c, '#8a5530', c => { c.moveTo(-50, -68); c.quadraticCurveTo(-46, -98, 0, -98); c.quadraticCurveTo(46, -98, 50, -68); c.closePath(); }, -50, 100, 3.5); }],
  tent: [140, 130, 10, c => { stroke(c, INK, 6, line(-10, -96, 6, -114)); stroke(c, INK, 6, line(8, -96, -8, -114)); shaded(c, '#a9834f', c => { c.moveTo(0, -102); c.quadraticCurveTo(20, -40, 56, 0); c.lineTo(-56, 0); c.quadraticCurveTo(-20, -40, 0, -102); }, -56, 112, 3.5); P(c, '#3a2420', c => { c.moveTo(0, -58); c.quadraticCurveTo(8, -24, 20, 0); c.lineTo(-20, 0); c.quadraticCurveTo(-8, -24, 0, -58); }, 3); stroke(c, BLOOD, 5, line(-34, -26, -28, -36, -22, -26, -30, -22)); skull(c, 0, -74, 1.1); }],
  crystal: [120, 130, 10, c => { for (const [x, w, h, k] of [[-24, 26, 58, -.25], [26, 28, 66, .28], [0, 36, 104, 0]]) { c.save(); c.translate(x, 0); c.rotate(k); P(c, '#58c3c9', poly(-w / 2, 0, -w / 2, -h + 22, 0, -h, w / 2, -h + 22, w / 2, 0), 3.4); P(c, '#a4ebe6', poly(-w / 2 + 2, -2, -w / 2 + 2, -h + 23, -2, -h + 6, -w * .12, -2), 0); P(c, 'rgba(10,50,80,.3)', poly(w * .2, -2, 2, -h + 6, w / 2 - 2, -h + 23, w / 2 - 2, -2), 0); c.restore(); } P(c, '#5a5f66', c => { ell(-26, -4, 20, 9)(c); ell(22, -3, 24, 10)(c); }, 3); }],
  chapel: [140, 180, 10, c => { shaded(c, '#dad4c7', rr(-46, -66, 92, 66, 2), -46, 92, 3.5); shaded(c, '#4a627c', poly(-56, -62, -30, -98, 30, -98, 56, -62), -56, 112, 3.5); shaded(c, '#e6e0d3', rr(-18, -112, 36, 112, 2), -18, 36, 3.5); shaded(c, '#4a627c', poly(-24, -108, 0, -150, 24, -108), -24, 48, 3.5); stroke(c, INK, 7, c => { line(0, -170, 0, -148)(c); c.moveTo(-7, -163); c.lineTo(7, -163); }); stroke(c, SULFUR, 3.4, c => { line(0, -170, 0, -148)(c); c.moveTo(-7, -163); c.lineTo(7, -163); }); P(c, '#ffd76a', circ(0, -86, 9), 3); P(c, '#6a3f2a', rr(-10, -34, 20, 34, 10), 3); windowLit(c, -39, -48, 13, 22); windowLit(c, 26, -48, 13, 22); }],
  statue: [100, 150, 10, c => { shaded(c, '#8f979b', rr(-32, -20, 64, 20, 3), -32, 64, 3.5); shaded(c, '#a3abae', rr(-25, -34, 50, 16, 2), -25, 50, 3); for (const s of [-1, 1]) P(c, '#c3cacb', c => { c.moveTo(s * 9, -84); c.quadraticCurveTo(s * 44, -124, s * 40, -72); c.quadraticCurveTo(s * 28, -58, s * 10, -62); c.closePath(); }, 3); shaded(c, '#cfd5d5', c => { c.moveTo(-10, -92); c.lineTo(10, -92); c.lineTo(17, -34); c.lineTo(-17, -34); c.closePath(); }, -17, 34, 3); shaded(c, '#cfd5d5', circ(0, -102, 11), -11, 22, 3); stroke(c, SULFUR, 3.2, ell(0, -122, 12, 4)); }],
  bell: [130, 140, 10, c => { for (const x of [-40, 40]) shaded(c, '#8a6242', rr(x - 6, -92, 12, 92, 2), x - 6, 12, 3); shaded(c, '#7d3e36', poly(-56, -88, 0, -122, 56, -88), -56, 112, 3.5); stroke(c, INK, 5, line(0, -88, 0, -72)); shaded(c, '#e0ab35', c => { c.moveTo(-24, -22); c.quadraticCurveTo(-17, -30, -16, -52); c.quadraticCurveTo(-14, -74, 0, -74); c.quadraticCurveTo(14, -74, 16, -52); c.quadraticCurveTo(17, -30, 24, -22); c.closePath(); }, -24, 48, 3.5); P(c, '#8a6242', circ(0, -17, 6), 3); }],
  treehouse: [160, 180, 10, c => { shaded(c, '#7a5434', c => { c.moveTo(-30, 0); c.quadraticCurveTo(-15, -20, -17, -92); c.lineTo(17, -92); c.quadraticCurveTo(15, -20, 32, 0); c.closePath(); }, -28, 58, 3.5); treeTop(c, 0, -118, 50, '#5c9a51'); shaded(c, '#d8bd86', rr(-26, -98, 52, 38, 4), -26, 52, 3); P(c, '#a65a3a', poly(-34, -94, 0, -122, 34, -94), 3); windowLit(c, -17, -86, 12, 14); P(c, '#6d4a2f', rr(5, -88, 14, 28, 6), 2.6); stroke(c, INK, 3, c => { c.moveTo(-8, -60); c.lineTo(-10, 0); c.moveTo(6, -60); c.lineTo(8, 0); for (let y = -50; y < 0; y += 11) { c.moveTo(-9, y); c.lineTo(7, y); } }); }],
  mushroom: [130, 130, 10, c => { shaded(c, '#f0e3c6', c => { c.moveTo(-25, 0); c.quadraticCurveTo(-18, -36, -23, -60); c.lineTo(23, -60); c.quadraticCurveTo(18, -36, 27, 0); c.closePath(); }, -25, 50, 3.5); P(c, '#7a4a2a', rr(-10, -32, 20, 32, 9), 3); shaded(c, '#cf4a3c', c => { c.moveTo(-54, -52); c.quadraticCurveTo(-48, -112, 0, -114); c.quadraticCurveTo(48, -112, 54, -52); c.quadraticCurveTo(0, -38, -54, -52); }, -54, 108, 3.5); P(c, BONE, c => { ell(-22, -80, 10, 8)(c); ell(18, -92, 9, 7)(c); ell(34, -64, 7, 6)(c); ell(-2, -62, 6, 5)(c); }, 2.4); }],
  tower: [130, 190, 10, c => { shaded(c, '#b3a99c', poly(-38, 0, -31, -118, 31, -118, 38, 0), -38, 76, 3.5); stroke(c, 'rgba(60,40,40,.35)', 2.4, c => { for (const [x, y] of [[-20, -96], [6, -82], [-14, -58], [12, -46], [-24, -30], [14, -16]]) { c.moveTo(x, y); c.lineTo(x + 13, y); } }); P(c, '#6a3f2a', rr(-12, -34, 24, 34, 11), 3); windowLit(c, -7, -88, 14, 20); shaded(c, '#c2b8aa', poly(-40, -114, -40, -146, -24, -146, -24, -134, -8, -134, -8, -146, 8, -146, 8, -134, 24, -134, 24, -146, 40, -146, 40, -114), -40, 80, 3.5); stroke(c, INK, 4, line(0, -134, 0, -178)); P(c, BLOOD, poly(2, -177, 32, -167, 2, -157), 2.6); }],
  rubble: [140, 70, 10, c => { P(c, '#2b1a1c', ell(0, -4, 54, 17), 0); for (const [x, y, w, h, a] of [[-32, -10, 26, 16, .3], [6, -14, 32, 18, -.2], [32, -7, 20, 13, .5], [-8, -5, 22, 12, .1]]) { c.save(); c.translate(x, y); c.rotate(a); P(c, '#5a4644', rr(-w / 2, -h / 2, w, h, 2), 2.6); c.restore(); } stroke(c, INK, 8, line(-20, -6, -30, -40)); stroke(c, '#4a2c22', 4.5, line(-20, -6, -30, -40)); stroke(c, INK, 8, line(18, -8, 24, -46)); stroke(c, '#4a2c22', 4.5, line(18, -8, 24, -46)); }],
  // 장식
  flower: [30, 24, 4, c => { stroke(c, '#5f7030', 2, c => { line(-5, 0, -6, -9)(c); c.moveTo(5, 0); c.lineTo(6, -6); }); P(c, BONE, circ(-6, -11, 4), 0); P(c, SULFUR, circ(-6, -11, 1.6), 0); P(c, '#d9694f', circ(6, -8, 3.4), 0); }],
  bone: [36, 26, 4, c => { stroke(c, INK, 6, line(-9, -3, 9, -8)); stroke(c, BONE, 3, line(-9, -3, 9, -8)); skull(c, 0, -13, .6); }],
  pine: [56, 76, 6, c => { P(c, '#5d4230', rr(-4, -12, 8, 12, 1)); for (const [y, w] of [[-10, 22], [-26, 18], [-42, 13]]) { P(c, '#3f6b62', poly(-w, y, 0, y - 24, w, y)); P(c, '#eef4f4', poly(-w * .5, y - 12, 0, y - 24, w * .5, y - 12, 0, y - 9), 0); } }],
  fern: [44, 34, 4, c => { for (const a of [-1.1, -.55, 0, .55, 1.1]) P(c, '#2c5236', c => { c.moveTo(0, 0); c.quadraticCurveTo(Math.sin(a) * 12 - 4, -16, Math.sin(a) * 19, -Math.cos(a) * 25); c.quadraticCurveTo(Math.sin(a) * 12 + 5, -10, 0, 0); }, 1.8); }],
  flag: [40, 74, 5, c => { stroke(c, INK, 5, line(-8, 0, -8, -66)); stroke(c, '#d5b06a', 2.4, line(-8, 0, -8, -66)); P(c, BLOOD, poly(-6, -64, 14, -64, 14, -32, 4, -40, -6, -32)); P(c, SULFUR, circ(4, -52, 4), 0); }],
  // 부서지는 소품
  crate: [40, 44, 5, c => { shaded(c, '#b07f45', rr(-15, -28, 30, 28, 2), -15, 30); stroke(c, '#7a5028', 3, line(-12, -25, 12, -3)); stroke(c, INK, 1.6, rr(-11, -24, 22, 20, 1)); }],
  barrel: [38, 46, 5, c => { shaded(c, '#96602f', c => { c.moveTo(-11, 0); c.quadraticCurveTo(-17, -16, -11, -32); c.lineTo(11, -32); c.quadraticCurveTo(17, -16, 11, 0); c.closePath(); }, -14, 28); stroke(c, '#c9ced0', 3, c => { c.moveTo(-13, -9); c.lineTo(13, -9); c.moveTo(-13, -23); c.lineTo(13, -23); }); P(c, '#c08a4c', ell(0, -32, 11, 4)); }],
  pot: [32, 36, 5, c => { shaded(c, '#c56a45', c => { c.moveTo(-5, -26); c.quadraticCurveTo(-17, -14, -7, 0); c.lineTo(7, 0); c.quadraticCurveTo(17, -14, 5, -26); c.closePath(); }, -12, 24); P(c, '#d98a62', ell(0, -26, 8, 3)); stroke(c, BONE, 2, line(-9, -13, -4, -9, 0, -13, 4, -9, 9, -13)); }],
  hay: [50, 40, 5, c => { shaded(c, '#e2b84c', c => { c.moveTo(-20, 0); c.quadraticCurveTo(-22, -28, 0, -30); c.quadraticCurveTo(22, -28, 20, 0); c.closePath(); }, -20, 40); stroke(c, '#b88a28', 2, c => { c.moveTo(-10, -4); c.lineTo(-5, -20); c.moveTo(2, -3); c.lineTo(2, -24); c.moveTo(12, -5); c.lineTo(8, -18); }); }],
  crop: [34, 38, 5, c => { P(c, '#6d4a2f', ell(0, -2, 13, 4.5), 1.8); for (const a of [-.8, 0, .8]) P(c, '#5d9440', c => { c.moveTo(0, -3); c.quadraticCurveTo(a * 12 - 5, -18, a * 15, -27); c.quadraticCurveTo(a * 14 + 6, -14, 0, -3); }, 2); P(c, '#d9a86a', ell(6, -3, 4, 3), 1.8); }],
  grave: [40, 50, 5, c => { P(c, '#6d5a48', ell(0, -1, 17, 5), 2); shaded(c, '#a0a6a8', rr(-12, -36, 24, 35, 11), -12, 24); stroke(c, INK, 2.4, c => { c.moveTo(0, -29); c.lineTo(0, -14); c.moveTo(-5, -24); c.lineTo(5, -24); }); }],
  bench: [56, 34, 5, c => { shaded(c, '#9a6536', rr(-23, -24, 46, 10, 2), -23, 46); P(c, '#b57b45', rr(-24, -13, 48, 6, 1)); P(c, '#7a4a2a', rr(-21, -8, 6, 8, 1), 2); P(c, '#7a4a2a', rr(15, -8, 6, 8, 1), 2); }],
  table: [60, 48, 5, c => { P(c, '#7a4a2a', rr(-19, -14, 6, 14, 1), 2); P(c, '#7a4a2a', rr(13, -14, 6, 14, 1), 2); shaded(c, '#b57b45', ell(0, -20, 25, 11), -25, 50); P(c, BONE, ell(-8, -22, 7, 3), 1.8); P(c, '#b5533a', ell(-8, -24, 4, 3), 1.6); P(c, SULFUR, rr(7, -33, 7, 11, 1), 1.8); }],
  shelf: [56, 74, 5, c => { shaded(c, '#7d5230', rr(-22, -62, 44, 62, 2), -22, 44); for (const y of [-57, -38, -19]) { P(c, '#43281a', rr(-18, y, 36, 15, 0), 0); ['#b5423c', '#3f7fb5', SULFUR, '#5d8f3f', BONE, '#8e3a68'].forEach((k, i) => P(c, k, rr(-17 + i * 5.8, y + 2 + i * 7 % 3, 5, 13 - i * 7 % 3, 0), 1.2)); } }],
  rack: [52, 60, 5, c => { stroke(c, INK, 6, line(-19, 0, -19, -34, 19, -34, 19, 0)); stroke(c, '#9a6a3c', 3, line(-19, 0, -19, -34, 19, -34, 19, 0)); for (const x of [-9, 0, 9]) { stroke(c, INK, 4, line(x, -2, x, -40)); stroke(c, '#c9a871', 2, line(x, -2, x, -40)); P(c, '#dfe5e8', poly(x - 4, -40, x, -52, x + 4, -40), 1.8); } }],
  cage: [48, 60, 5, c => { P(c, 'rgba(29,10,16,.55)', rr(-18, -44, 36, 44, 2), 0); skull(c, 0, -12, .85); stroke(c, INK, 5, c => { for (const x of [-17, -6, 6, 17]) { c.moveTo(x, 0); c.lineTo(x, -44); } }); stroke(c, '#8d949c', 2.4, c => { for (const x of [-17, -6, 6, 17]) { c.moveTo(x, 0); c.lineTo(x, -44); } }); P(c, '#6b7278', rr(-21, -50, 42, 7, 2)); P(c, '#6b7278', rr(-21, -4, 42, 5, 1)); }],
  shroom: [38, 40, 5, c => { P(c, BONE, rr(-4, -16, 8, 16, 3)); P(c, '#7f6ac2', c => { c.moveTo(-15, -14); c.quadraticCurveTo(-12, -32, 0, -32); c.quadraticCurveTo(12, -32, 15, -14); c.quadraticCurveTo(0, -9, -15, -14); }); P(c, '#d9e8ff', c => { circ(-5, -23, 3)(c); circ(5, -19, 2.4)(c); }, 0); }],
  torch: [34, 56, 5, c => { stroke(c, INK, 6, c => { c.moveTo(-8, 0); c.lineTo(0, -12); c.lineTo(8, 0); c.moveTo(0, -5); c.lineTo(0, -30); }); stroke(c, '#8d949c', 3, c => { c.moveTo(-8, 0); c.lineTo(0, -12); c.lineTo(8, 0); c.moveTo(0, -5); c.lineTo(0, -30); }); P(c, '#4a3a40', poly(-10, -36, 10, -36, 6, -27, -6, -27)); P(c, '#ff7a24', flame(0, -34, .42), 1.6); }],
  sign: [46, 52, 5, c => { stroke(c, INK, 7, line(0, 0, 0, -30)); stroke(c, '#9a6a3c', 4, line(0, 0, 0, -30)); shaded(c, '#c99a5a', poly(-18, -42, 12, -42, 20, -34, 12, -26, -18, -26), -18, 38); stroke(c, INK, 2, c => { c.moveTo(-12, -36); c.lineTo(8, -36); c.moveTo(-12, -31); c.lineTo(3, -31); }); }],
  altar: [120, 80, 20, c => { shaded(c, '#8f979b', ell(0, 0, 52, 18), -52, 104, 3); shaded(c, '#dfe3e0', rr(-28, -34, 56, 32, 3), -28, 56, 3); P(c, SULFUR, rr(-32, -40, 64, 8, 2)); stroke(c, SULFUR, 3, c => { c.moveTo(0, -28); c.lineTo(0, -10); c.moveTo(-6, -22); c.lineTo(6, -22); }); }],
  altarX: [120, 100, 20, c => { P(c, '#3a1430', ell(0, 0, 52, 18), 3); shaded(c, '#54202a', rr(-28, -34, 56, 32, 3), -28, 56, 3); P(c, '#b3141f', c => { c.rect(-32, -40, 64, 8); c.rect(-24, -34, 7, 17); c.rect(6, -34, 6, 24); }, 2); P(c, '#ff7a24', flame(0, -38, .9), 2.4); P(c, SULFUR, flame(0, -38, .5), 0); }],
  box: [56, 56, 6, c => { shaded(c, '#8a5530', rr(-21, -22, 42, 22, 2), -21, 42, 3); shaded(c, '#a86a3c', c => { c.moveTo(-22, -21); c.quadraticCurveTo(-21, -38, 0, -38); c.quadraticCurveTo(21, -38, 22, -21); c.closePath(); }, -22, 44, 3); P(c, SULFUR, rr(-5, -27, 10, 12, 2), 2.4); P(c, INK, circ(0, -21, 1.8), 0); }],
  boxO: [56, 56, 6, c => { shaded(c, '#8a5530', rr(-21, -22, 42, 22, 2), -21, 42, 3); P(c, '#3a2420', ell(0, -22, 20, 5), 2.4); P(c, '#a86a3c', rr(-21, -42, 42, 12, 4), 3); }],
  door: [60, 72, 2, c => { shaded(c, '#6d4a34', rr(-24, -58, 48, 58, 2), -24, 48, 3); stroke(c, INK, 2, c => { for (const x of [-12, 0, 12]) { c.moveTo(x, -56); c.lineTo(x, -2); } }); P(c, '#8d949c', c => { c.rect(-24, -48, 48, 7); c.rect(-24, -17, 48, 7); }, 2); P(c, SULFUR, circ(0, -29, 8)); P(c, INK, rr(-1.8, -32, 3.6, 8, 1), 0); }],
  key: [34, 34, 17, c => { stroke(c, INK, 8, c => { circ(-5, 0, 5)(c); c.moveTo(1, 0); c.lineTo(13, 0); c.lineTo(13, 5); }); stroke(c, SULFUR, 4, c => { circ(-5, 0, 5)(c); c.moveTo(1, 0); c.lineTo(13, 0); c.lineTo(13, 5); }); }],
  ember: [26, 22, 11, c => { P(c, '#ff7a24', c => { c.moveTo(-11, 0); c.quadraticCurveTo(-2, -9, 5, -6); c.quadraticCurveTo(11, 0, 5, 6); c.quadraticCurveTo(-2, 9, -11, 0); }, 2); P(c, SULFUR, circ(3, 0, 3), 0); }],
  // 새 소환수
  zombie: [72, 72, 6, c => human(c, { body: '#5c6b58', skin: '#9fb87a', head: 'hair', hair: '#4a3a30', sleeve: '#9fb87a', leg: '#4a4438' })],
  imp: [60, 60, 6, c => { stroke(c, INK, 5, c => { c.moveTo(-8, -10); c.quadraticCurveTo(-24, -8, -20, -24); }); stroke(c, BLOOD, 2.4, c => { c.moveTo(-8, -10); c.quadraticCurveTo(-24, -8, -20, -24); }); P(c, '#a3283a', rr(-7, -8, 5, 8, 2), 2); P(c, '#a3283a', rr(2, -8, 5, 8, 2), 2); shaded(c, BLOOD, ell(0, -13, 9, 9), -9, 18); P(c, '#5a1520', poly(-9, -33, -15, -45, -3, -39), 2); P(c, '#5a1520', poly(9, -33, 15, -45, 3, -39), 2); shaded(c, '#e0453a', circ(0, -28, 12), -12, 24); P(c, SULFUR, c => { circ(-3, -29, 3)(c); circ(6, -29, 3)(c); }, 1.4); P(c, INK, c => { circ(-2, -29, 1.2)(c); circ(7, -29, 1.2)(c); }, 0); P(c, '#fff', poly(-3, -22, 7, -22, 4, -19, 2, -22, 0, -19), 1); P(c, '#ff8a2b', flame(15, -10, .36), 1.6); }],
  archer: [68, 68, 6, c => { stroke(c, INK, 5, c => { c.moveTo(-4, 0); c.lineTo(-4, -11); c.moveTo(5, 0); c.lineTo(5, -11); }); stroke(c, BONE, 2.6, c => { c.moveTo(-4, 0); c.lineTo(-4, -11); c.moveTo(5, 0); c.lineTo(5, -11); }); weapon(c, 'bow'); P(c, '#3f5a63', rr(-9, -27, 18, 17, 4)); P(c, '#3f5a63', c => { c.moveTo(-12, -26); c.quadraticCurveTo(-16, -53, 2, -53); c.quadraticCurveTo(14, -52, 12, -40); c.quadraticCurveTo(-4, -44, -5, -26); c.closePath(); }); skull(c, 3, -36, 1, BONE, BLOOD); }],
  bknight: [80, 80, 6, c => { human(c, { body: '#4a5560', head: 'helm', metal: '#77828c', plume: '#5a3a5e', w: 'sword', leg: '#38404a' }); P(c, '#54465e', poly(-27, -34, -3, -34, -4, -12, -15, -2, -26, -12), 3); skull(c, -15, -20, .8); }],
  bomber: [56, 62, 6, c => { P(c, '#dcebe8', c => { c.moveTo(-14, -4); c.quadraticCurveTo(-18, -44, 0, -45); c.quadraticCurveTo(18, -44, 14, -4); c.lineTo(8, -10); c.lineTo(2, -3); c.lineTo(-4, -10); c.lineTo(-9, -3); c.closePath(); }); P(c, INK, c => { ell(-4, -30, 3, 4.4)(c); ell(6, -30, 3, 4.4)(c); ell(1, -20, 3, 4)(c); }, 0); P(c, '#3a3038', circ(13, -14, 8)); stroke(c, '#c99a5a', 2.4, line(16, -21, 20, -27)); P(c, SULFUR, circ(21, -28, 3), 1.4); }],
  vamp: [80, 76, 6, c => { P(c, '#2b1622', c => { c.moveTo(-6, -29); c.lineTo(-26, -34); c.quadraticCurveTo(-30, -10, -24, -1); c.lineTo(-15, -6); c.lineTo(-8, -1); c.closePath(); }); human(c, { body: '#3a2230', trim: BLOOD, skin: '#e3d6e0', head: 'hair', hair: '#1d0a10', w: 'sword' }); P(c, BLOOD, poly(-12, -29, 0, -24, 12, -29, 8, -22, -8, -22), 2); P(c, '#fff', c => { poly(2, -30, 4, -25, 5, -30)(c); poly(7, -30, 8, -25, 10, -30)(c); }, 1); }],
  necro: [76, 80, 6, c => { human(c, { body: '#3f5f4d', robe: 1, trim: BONE, head: 'hood', skin: '#cfd6b8', beard: '#e4ddd0' }); stroke(c, INK, 5, line(18, 0, 18, -46)); stroke(c, '#9a6a3c', 2.6, line(18, 0, 18, -46)); skull(c, 18, -50, .8, BONE, '#7fd08a'); }],
  spider: [92, 60, 6, c => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const f = c => { c.moveTo(s * 8, -20); c.quadraticCurveTo(s * (20 + i * 3), -46 + i * 9, s * (24 + i * 5), -2 - i * 5 + (i > 1 ? 6 : 0)); }; stroke(c, INK, 5.5, f); stroke(c, '#5a3a5e', 2.6, f); } shaded(c, '#6b3f66', ell(-10, -26, 18, 15), -28, 36, 3); P(c, BLOOD, poly(-16, -36, -4, -36, -10, -27, -4, -18, -16, -18, -10, -27), 1.6); P(c, '#7d4f78', circ(14, -19, 11)); P(c, SULFUR, c => { circ(12, -22, 2.6)(c); circ(19, -21, 2.6)(c); circ(16, -16, 1.8)(c); }, 1); P(c, SULFUR, poly(7, -29, 6, -37, 11, -33, 14, -39, 17, -33, 22, -37, 21, -29), 1.8); }],
  reaper: [100, 92, 6, c => { P(c, '#2a2230', c => { c.moveTo(-9, -36); c.lineTo(10, -36); c.quadraticCurveTo(16, -16, 18, -2); c.lineTo(9, -8); c.lineTo(3, 0); c.lineTo(-4, -8); c.lineTo(-11, 0); c.lineTo(-17, -6); c.closePath(); }); P(c, '#2a2230', c => { c.moveTo(-13, -30); c.quadraticCurveTo(-18, -66, 3, -66); c.quadraticCurveTo(18, -64, 14, -40); c.closePath(); }); skull(c, 3, -46, 1.1, BONE, BLOOD); stroke(c, INK, 6, line(20, -2, 24, -72)); stroke(c, '#9a6a3c', 3, line(20, -2, 24, -72)); P(c, '#dfe5e8', c => { c.moveTo(26, -74); c.quadraticCurveTo(-4, -92, -28, -62); c.quadraticCurveTo(0, -78, 25, -62); c.closePath(); }, 2.6); P(c, BONE, circ(21, -26, 3.4), 1.8); }],
  gate: [120, 116, 8, c => { shaded(c, '#4a3a48', c => { c.moveTo(-44, 0); c.lineTo(-44, -58); c.quadraticCurveTo(-40, -100, 0, -100); c.quadraticCurveTo(40, -100, 44, -58); c.lineTo(44, 0); c.closePath(); }, -44, 88, 3.5); P(c, '#d5342a', c => { c.moveTo(-29, 0); c.lineTo(-29, -54); c.quadraticCurveTo(-26, -82, 0, -82); c.quadraticCurveTo(26, -82, 29, -54); c.lineTo(29, 0); c.closePath(); }, 3); P(c, '#ff8a2b', ell(0, -36, 20, 30), 0); P(c, SULFUR, ell(0, -32, 11, 20), 0); skull(c, 0, -92, 1.3); P(c, BONE, poly(-40, -70, -56, -92, -32, -84), 2.4); P(c, BONE, poly(40, -70, 56, -92, 32, -84), 2.4); }],
  dragon: [150, 110, 6, c => { for (const s of [-1, 1]) { P(c, 'rgba(120,50,70,.95)', c => { c.moveTo(-4, -48); c.quadraticCurveTo(s * 34 - 6, -100, s * 66 - 6, -82); c.quadraticCurveTo(s * 52 - 6, -66, s * 52 - 6, -50); c.quadraticCurveTo(s * 38 - 6, -60, s * 32 - 6, -42); c.quadraticCurveTo(s * 18, -52, -4, -36); c.closePath(); }, 3); stroke(c, BONE, 3.4, c => { c.moveTo(-4, -46); c.quadraticCurveTo(s * 34 - 6, -92, s * 62 - 6, -80); }); } const f = c => { c.moveTo(-50, -10); c.quadraticCurveTo(-26, -8, -14, -30); c.quadraticCurveTo(2, -54, 22, -44); c.quadraticCurveTo(34, -38, 36, -54); }; stroke(c, INK, 19, f); stroke(c, BONE, 13, f); stroke(c, '#c5b393', 2.4, c => { for (const [x, y] of [[-30, -16], [-18, -28], [-6, -39], [8, -44], [22, -43]]) { c.moveTo(x - 3, y - 6); c.lineTo(x + 3, y + 6); } }); P(c, BONE, poly(28, -70, 20, -86, 36, -76), 2.4); P(c, BONE, c => { c.moveTo(26, -72); c.lineTo(46, -74); c.lineTo(66, -62); c.lineTo(62, -54); c.lineTo(44, -52); c.lineTo(28, -54); c.closePath(); }, 3); P(c, BLOOD, circ(42, -65, 3.6), 1.6); P(c, INK, circ(60, -62, 1.8), 0); }],
  rally: [70, 100, 6, c => { stroke(c, INK, 7, line(-14, 0, -14, -88)); stroke(c, '#9a6a3c', 3.6, line(-14, 0, -14, -88)); P(c, BLOOD, c => { c.moveTo(-12, -86); c.quadraticCurveTo(10, -94, 32, -82); c.lineTo(24, -66); c.lineTo(32, -50); c.quadraticCurveTo(10, -60, -12, -50); c.closePath(); }, 3); skull(c, 7, -70, 1.05); }],
  // 투사체·줍는 것
  curse: [30, 30, 15, c => { P(c, '#d5342a', circ(0, 0, 9), 2); P(c, SULFUR, circ(1, 0, 5), 0); P(c, '#fff', circ(2, -1, 2), 0); }],
  arrow: [36, 14, 7, c => { stroke(c, INK, 4.5, line(-13, 0, 11, 0)); stroke(c, '#e7d2a4', 2, line(-13, 0, 11, 0)); P(c, '#e8eef0', poly(8, -4, 16, 0, 8, 4), 1.6); }],
  orb: [28, 28, 14, c => { P(c, '#3f9fd8', circ(0, 0, 9), 2.4); P(c, '#e6f8ff', circ(-1, -1, 4.6), 0); }],
  soulfire: [40, 30, 15, c => { P(c, '#4fb9d6', c => { c.moveTo(-16, 0); c.quadraticCurveTo(-6, -13, 6, -10); c.quadraticCurveTo(15, 0, 6, 10); c.quadraticCurveTo(-6, 13, -16, 0); }, 2); skull(c, 3, 0, .7); }],
  gem: [18, 22, 11, c => { P(c, '#4fd0c0', poly(0, -8, 6, 0, 0, 8, -6, 0), 2); P(c, '#d5fff7', poly(0, -6, 0, 5, -4, 0), 0); }],
  gem2: [24, 28, 14, c => { P(c, '#ff6a4a', poly(0, -11, 8, 0, 0, 11, -8, 0), 2.2); P(c, '#ffe0c0', poly(0, -8, 0, 7, -5, 0), 0); }],
  coin: [22, 22, 11, c => { P(c, SULFUR, circ(0, 0, 7), 2); P(c, '#c98a17', rr(-1.4, -4, 2.8, 8, 1), 0); }],
  meat: [38, 30, 15, c => { stroke(c, INK, 7, line(4, 2, 13, 7)); stroke(c, BONE, 4, line(4, 2, 13, 7)); P(c, '#b5533a', ell(-4, -2, 10, 8, .4)); P(c, '#e39a72', ell(-7, -5, 4, 2.4, .4), 0); }],
  dagger: [38, 18, 9, c => { P(c, '#e4eaec', poly(-4, -4, 16, 0, -4, 4), 2); P(c, SULFUR, rr(-7, -7, 4, 14, 1), 1.8); P(c, '#6b2a22', rr(-15, -2.5, 9, 5, 1), 1.8); }],
  rock: [130, 130, 65, c => { P(c, '#5a3a38', poly(-42, -20, -20, -46, 18, -44, 44, -14, 38, 24, 8, 46, -30, 36, -46, 8), 5); P(c, '#8a5a4c', poly(-38, -18, -18, -40, 14, -38, 0, -14, -26, -4), 0); P(c, '#2f1a1c', circ(14, 12, 11), 0); P(c, '#2f1a1c', circ(-14, 20, 7), 0); stroke(c, '#ff8a2b', 4, line(-40, 8, -20, 6, -8, 30)); stroke(c, '#ff8a2b', 4, line(6, -38, 14, -18, 38, -8)); }],
  tentacle: [70, 130, 8, c => { P(c, '#a3426b', c => { c.moveTo(-16, 0); c.bezierCurveTo(-22, -50, 14, -62, -4, -104); c.bezierCurveTo(-10, -116, 8, -120, 12, -104); c.bezierCurveTo(26, -58, 6, -46, 18, 0); c.closePath(); }, 3.4); P(c, '#f0b8c0', c => { circ(-8, -14, 4)(c); circ(-5, -32, 3.6)(c); circ(3, -52, 3.2)(c); circ(5, -72, 2.8)(c); circ(4, -90, 2.2)(c); }, 1.4); }],
};
for (const s of ['f', 'm']) for (const m of ['normal', 'dumb', 'pray']) DRAW[`cult_${s}_${m}`] = [72, 78, 6, c => cultist(c, s, m)];

// 스프라이트 캐시(보통 / 흰색 번쩍임 / 얼음)
const SPR = {}, SS = 2.5;
function spr(name) {
  let s = SPR[name]; if (s) return s;
  const [w, h, b, f] = DRAW[name];
  const mk = () => { const k = document.createElement('canvas'); k.width = w * SS; k.height = h * SS; return k; };
  const n = mk(), c = n.getContext('2d'); c.scale(SS, SS); c.translate(w / 2, h - b); f(c);
  const tint = col => { const k = mk(), q = k.getContext('2d'); q.drawImage(n, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = col; q.fillRect(0, 0, k.width, k.height); return k; };
  return SPR[name] = { w, h, b, n, white: tint('rgba(255,255,255,.8)'), ice: tint('rgba(120,205,240,.62)') };
}

// ───────── 카드 그림 (100×100) ─────────
const at = (c, x, y, s, f, rot = 0) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); f(c); c.restore(); };
const hand = c => { for (const [x, y, a, l] of [[-19, -14, -.5, 24], [-8, -22, -.18, 31], [5, -23, .08, 32], [17, -17, .32, 27]]) at(c, x, y, 1, c => { P(c, '#a3283a', rr(-5.5, -l, 11, l + 8, 5), 3); P(c, INK, poly(-4, -l + 4, 0, -l - 9, 4, -l + 4), 1.5); }, a); at(c, 25, 6, 1, c => P(c, '#a3283a', rr(-6, -24, 12, 28, 6), 3), 1); shaded(c, '#a3283a', rr(-25, -20, 50, 44, 15), -25, 50, 3); P(c, '#c9475a', rr(-23, -14, 46, 14, 6), 0); };
const zig = (x, y, s) => poly(x + 6 * s, y - 34 * s, x - 14 * s, y + 4 * s, x - 1 * s, y + 4 * s, x - 9 * s, y + 34 * s, x + 16 * s, y - 8 * s, x + 2 * s, y - 8 * s, x + 14 * s, y - 34 * s);
const ART = {
  vine: ['#6f8a3c', c => { for (const [x, k] of [[24, 1], [52, -1], [78, 1]]) { stroke(c, INK, 13, c => { c.moveTo(x, 104); c.bezierCurveTo(x + 24 * k, 72, x - 24 * k, 48, x + 8 * k, 14); }); stroke(c, '#33582f', 8, c => { c.moveTo(x, 104); c.bezierCurveTo(x + 24 * k, 72, x - 24 * k, 48, x + 8 * k, 14); }); for (const y of [30, 50, 70, 86]) P(c, BONE, poly(x - 4, y - 4, x + 14 * k, y - 9, x + 4, y + 5), 2); } P(c, BLOOD, circ(58, 18, 9), 2.6); }],
  skel: ['#5d6b86', c => { at(c, 22, 92, 1, DRAW.skel[3]); at(c, 78, 92, 1, DRAW.skel[3]); at(c, 48, 98, 1.45, DRAW.skel[3]); }],
  fire: ['#7a2018', c => { P(c, '#ff7a24', flame(50, 88, 1.75), 3.4); P(c, SULFUR, flame(51, 86, 1), 0); skull(c, 50, 70, 1.3, '#fff3c8'); }],
  heal: ['#a9485a', c => { P(c, SULFUR, c => { c.moveTo(24, 26); c.lineTo(76, 26); c.quadraticCurveTo(76, 60, 55, 64); c.lineTo(55, 78); c.lineTo(68, 88); c.lineTo(32, 88); c.lineTo(45, 78); c.lineTo(45, 64); c.quadraticCurveTo(24, 60, 24, 26); }, 3.4); P(c, '#b3141f', ell(50, 27, 26, 7), 3); P(c, '#b3141f', c => { c.moveTo(66, 30); c.quadraticCurveTo(65, 48, 69, 50); c.quadraticCurveTo(74, 48, 72, 28); }, 0); P(c, BONE, ell(38, 44, 3.4, 9, .2), 0); }],
  slap: ['#e2a33a', c => { stroke(c, BONE, 4, c => { for (let i = 0; i < 9; i++) { const a = i * TAU / 9; c.moveTo(50 + Math.cos(a) * 42, 52 + Math.sin(a) * 42); c.lineTo(50 + Math.cos(a) * 60, 52 + Math.sin(a) * 60); } }); at(c, 50, 64, 1.05, hand); }],
  whip: ['#c9b48c', c => { stroke(c, INK, 10, c => { c.moveTo(14, 92); c.lineTo(30, 72); c.bezierCurveTo(70, 20, 20, 6, 54, 14); c.bezierCurveTo(96, 24, 70, 58, 88, 50); }); stroke(c, '#7a3b22', 5.5, c => { c.moveTo(14, 92); c.lineTo(30, 72); c.bezierCurveTo(70, 20, 20, 6, 54, 14); c.bezierCurveTo(96, 24, 70, 58, 88, 50); }); stroke(c, INK, 13, line(12, 95, 28, 74)); stroke(c, BLOOD, 7, line(12, 95, 28, 74)); P(c, BLOOD, poly(80, 60, 88, 68, 98, 62, 93, 73, 99, 82, 87, 79, 80, 90, 78, 77, 67, 74, 77, 69), 2.6); }],
  wall: ['#7c5a50', c => { for (const x of [18, 50, 82]) at(c, x, x === 50 ? 96 : 90, 1.25, DRAW.bonewall[3]); }],
  fear: ['#4a2646', c => { P(c, BONE, c => { c.moveTo(8, 50); c.quadraticCurveTo(50, 8, 92, 50); c.quadraticCurveTo(50, 92, 8, 50); }, 3.6); P(c, BLOOD, circ(50, 50, 21), 3); P(c, INK, ell(50, 50, 5, 17), 0); P(c, '#fff', circ(42, 41, 4), 0); }],
  poison: ['#4b5a2c', c => { P(c, '#a9c24a', c => { circ(26, 62, 20)(c); circ(50, 48, 25)(c); circ(76, 62, 19)(c); circ(50, 72, 22)(c); }, 5); P(c, '#a9c24a', c => { circ(26, 62, 19)(c); circ(50, 48, 24)(c); circ(76, 62, 18)(c); circ(50, 72, 21)(c); }, 0); skull(c, 50, 58, 1.9, '#eef2c8'); }],
  bolt: ['#2f4a72', c => { P(c, '#8fa6bd', c => { circ(28, 20, 16)(c); circ(52, 14, 19)(c); circ(76, 20, 15)(c); }, 4); P(c, SULFUR, zig(48, 60, 1.05), 3.4); }],
  hound: ['#d06a2c', c => at(c, 44, 88, 1.7, DRAW.hound[3])],
  blink: ['#33475a', c => { P(c, '#16202c', ell(50, 82, 38, 11), 0); c.save(); c.globalAlpha = .35; at(c, 24, 84, .95, DRAW.cult_m_normal[3]); c.restore(); at(c, 66, 88, 1.15, DRAW.cult_f_dumb[3]); stroke(c, SULFUR, 3.4, line(26, 22, 48, 22, 42, 15)); }],
  doll: ['#b7a06c', c => at(c, 50, 94, 1.45, DRAW.doll[3])],
  frost: ['#2f7fa6', c => { for (const w of [[INK, 12], ['#e6fbff', 6.5]]) stroke(c, w[0], w[1], c => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6, x = Math.cos(a), y = Math.sin(a); c.moveTo(50, 50); c.lineTo(50 + x * 38, 50 + y * 38); for (const s of [-.6, .6]) { c.moveTo(50 + x * 23, 50 + y * 23); c.lineTo(50 + x * 23 + Math.cos(a + s) * 13, 50 + y * 23 + Math.sin(a + s) * 13); } } }); }],
  hole: ['#6d3a62', c => { for (let i = 5; i > 0; i--) P(c, ['', INK, '#4f1f45', '#8e3a68', '#c95f6a', '#efa05a'][i], ell(50, 52, i * 8.4, i * 6.4, -.35), i === 5 ? 3.4 : 0); P(c, BONE, c => { circ(18, 28, 3)(c); circ(80, 34, 4)(c); circ(74, 80, 3)(c); }, 0); }],
  corpse: ['#8b2a22', c => { P(c, SULFUR, c => { for (let i = 0; i < 20; i++) { const a = i * TAU / 20, r = i % 2 ? 26 : 46; c.lineTo(50 + Math.cos(a) * r, 50 + Math.sin(a) * r); } c.closePath(); }, 3.4); skull(c, 50, 50, 2.1); stroke(c, INK, 2.6, line(46, 30, 52, 38, 47, 43)); }],
  shield: ['#54202a', c => { shaded(c, '#cf3540', c => { c.moveTo(50, 10); c.quadraticCurveTo(68, 22, 86, 22); c.quadraticCurveTo(86, 68, 50, 92); c.quadraticCurveTo(14, 68, 14, 22); c.quadraticCurveTo(32, 22, 50, 10); }, 14, 72, 4); stroke(c, SULFUR, 3.6, c => { for (let i = 0; i <= 5; i++) { const a = Math.PI / 2 + i * TAU * 2 / 5; c.lineTo(50 + Math.cos(a) * 20, 48 + Math.sin(a) * 20); } }); }],
  golem: ['#8f7f4c', c => at(c, 48, 92, 1.15, DRAW.golem[3])],
  meteor: ['#3b1420', c => { P(c, '#ff7a24', c => { c.moveTo(98, -6); c.quadraticCurveTo(50, 10, 14, 58); c.lineTo(44, 88); c.quadraticCurveTo(84, 50, 104, 4); c.closePath(); }, 0); P(c, SULFUR, c => { c.moveTo(92, 6); c.quadraticCurveTo(56, 24, 28, 58); c.lineTo(42, 72); c.quadraticCurveTo(76, 44, 92, 6); }, 0); at(c, 34, 66, .66, DRAW.rock[3]); }],
  tent: ['#28505a', c => { at(c, 22, 100, .72, DRAW.tentacle[3]); at(c, 80, 100, .78, DRAW.tentacle[3], .12); at(c, 50, 104, .92, DRAW.tentacle[3]); }],
  lich: ['#5a7f8c', c => at(c, 46, 95, 1.18, DRAW.lich[3])],
  doom: ['#d5342a', c => { stroke(c, BONE, 3.4, c => { for (const r of [24, 34, 44]) { c.moveTo(78 + r * .1, 34 - r); c.arc(66, 36, r, -1.1, .9); } }); P(c, SULFUR, c => { c.moveTo(10, 82); c.lineTo(48, 46); c.quadraticCurveTo(54, 30, 62, 16); c.quadraticCurveTo(82, 34, 78, 58); c.quadraticCurveTo(66, 56, 56, 58); c.lineTo(18, 90); c.closePath(); }, 3.4); P(c, '#7a4a12', ell(70, 37, 9, 22, -.4), 2.6); }],
  zombie: ['#7c6a86', c => { at(c, 30, 90, 1.15, DRAW.zombie[3]); at(c, 66, 97, 1.45, DRAW.zombie[3]); }],
  imp: ['#e2a33a', c => { at(c, 22, 66, 1.05, DRAW.imp[3]); at(c, 80, 68, 1.05, DRAW.imp[3]); at(c, 48, 96, 1.6, DRAW.imp[3]); }],
  swarm: ['#5f7a8c', c => { for (const [x, y, s] of [[24, 40, .8], [76, 34, .85], [50, 62, 1.15], [20, 92, .9], [80, 90, .95]]) at(c, x, y, s, DRAW.bat[3]); }],
  rally: ['#d9b26a', c => at(c, 45, 98, 1.02, DRAW.rally[3])],
  archer: ['#a4574a', c => { at(c, 26, 84, 1.1, DRAW.archer[3]); at(c, 62, 97, 1.45, DRAW.archer[3]); }],
  bknight: ['#8fa3a8', c => at(c, 52, 96, 1.5, DRAW.bknight[3])],
  bomber: ['#4a4a72', c => { at(c, 24, 62, 1, DRAW.bomber[3], -.2); at(c, 78, 66, 1, DRAW.bomber[3], .2); at(c, 48, 98, 1.5, DRAW.bomber[3]); }],
  vamp: ['#a8323a', c => at(c, 50, 97, 1.55, DRAW.vamp[3])],
  necro: ['#9fae8c', c => at(c, 45, 97, 1.5, DRAW.necro[3])],
  spider: ['#c9b48c', c => { stroke(c, BONE, 2.4, c => { for (let i = 0; i < 8; i++) { c.moveTo(50, 40); c.lineTo(50 + Math.cos(i * TAU / 8) * 80, 40 + Math.sin(i * TAU / 8) * 80); } for (const r of [22, 40, 58]) for (let i = 0; i <= 8; i++) { const a = i * TAU / 8; i ? c.lineTo(50 + Math.cos(a) * r, 40 + Math.sin(a) * r) : c.moveTo(50 + r, 40); } }); at(c, 50, 88, 1.35, DRAW.spider[3]); }],
  reaper: ['#6f8f9c', c => at(c, 48, 98, 1.14, DRAW.reaper[3])],
  gate: ['#d98a3a', c => at(c, 50, 101, .92, DRAW.gate[3])],
  dragon: ['#c4452e', c => at(c, 46, 98, .95, DRAW.dragon[3])],
  shot: ['#5a2030', c => { for (const [x, y, s] of [[28, 66, 1.7], [54, 40, 2.1], [78, 70, 1.5]]) at(c, x, y, s, DRAW.curse[3]); }],
  orbit: ['#7a6a5a', c => { stroke(c, BONE, 3, ell(50, 50, 32, 32)); for (let i = 0; i < 4; i++) at(c, 50 + Math.cos(i * TAU / 4) * 32, 50 + Math.sin(i * TAU / 4) * 32, 1.25, DRAW.dagger[3], i * TAU / 4 + Math.PI / 2); }],
  bats: ['#c9803a', c => { at(c, 34, 60, 1, DRAW.bat[3]); at(c, 66, 92, 1.25, DRAW.bat[3]); }],
  chg: ['#a3283a', c => { P(c, SULFUR, c => { for (let i = 0; i < 3; i++) poly(22, 90 - i * 25, 50, 62 - i * 25, 78, 90 - i * 25, 78, 78 - i * 25, 50, 50 - i * 25, 22, 78 - i * 25)(c); }, 3); }],
  atk: ['#3b1420', c => at(c, 48, 92, 1.4, DRAW.cult_m_pray[3])],
  spd: ['#6f8a3c', c => { stroke(c, BONE, 4, c => { for (const y of [40, 56, 72]) { c.moveTo(4, y); c.lineTo(26, y); } }); at(c, 60, 92, 1.35, DRAW.cult_f_dumb[3], .28); }],
  mag: ['#33475a', c => { for (const [x, y] of [[26, 30], [74, 30], [50, 18]]) at(c, x, y, 1.6, DRAW.gem[3]); at(c, 50, 66, 3, DRAW.coin[3]); }],
};
const ARTURL = {};
function artURL(id) {
  if (ARTURL[id]) return ARTURL[id];
  const k = document.createElement('canvas'); k.width = k.height = 200; const c = k.getContext('2d'); c.scale(2, 2);
  c.fillStyle = ART[id][0]; c.fillRect(0, 0, 100, 100);
  c.fillStyle = 'rgba(255,240,200,.14)'; c.beginPath(); c.arc(34, 34, 52, 0, TAU); c.fill();
  ART[id][1](c);
  return ARTURL[id] = k.toDataURL();
}

// ───────── 악마(플레이어)와 타이틀 그림 ─────────
function demon(c, t, glow = 1) { // 중심(0,0), 너비 약 400
  const body = '#2a0812', rim = '#6b1622';
  P(c, body, c => { c.moveTo(-300, 330); c.bezierCurveTo(-280, 90, -150, 90, -88, 60); c.lineTo(88, 60); c.bezierCurveTo(150, 90, 280, 90, 300, 330); c.closePath(); }, 0);
  for (const s of [-1, 1]) {
    P(c, body, c => { c.moveTo(s * 58, -72); c.bezierCurveTo(s * 170, -84, s * 196, -170, s * 142, -244); c.bezierCurveTo(s * 146, -172, s * 96, -146, s * 22, -112); c.closePath(); }, 0);
    P(c, rim, c => { c.moveTo(s * 100, -91); c.bezierCurveTo(s * 172, -110, s * 184, -178, s * 142, -244); c.bezierCurveTo(s * 164, -176, s * 142, -126, s * 86, -100); c.closePath(); }, 0);
    P(c, body, poly(s * 78, -40, s * 134, -62, s * 82, 4), 0);
  }
  P(c, body, c => { c.moveTo(-88, -52); c.bezierCurveTo(-84, -134, 84, -134, 88, -52); c.bezierCurveTo(90, 24, 52, 84, 0, 110); c.bezierCurveTo(-52, 84, -90, 24, -88, -52); }, 0);
  const blink = (t % 5.2) > 5.05 ? .1 : 1;
  for (const s of [-1, 1]) { P(c, SULFUR, c => { c.moveTo(s * 16, -20); c.quadraticCurveTo(s * 40, -20 - 34 * blink, s * 68, -44); c.quadraticCurveTo(s * 58, -20 + 26 * blink - 10, s * 16, -20); }, 0); if (blink === 1) P(c, body, ell(s * 42 + Math.sin(t * .6) * 5, -30, 4, 9), 0); }
  P(c, SULFUR, c => { c.moveTo(-50, 32); c.quadraticCurveTo(0, 62, 50, 32); c.quadraticCurveTo(0, 84, -50, 32); }, 0);
  P(c, body, c => { for (let i = -3; i <= 3; i++) poly(i * 13 - 5, 36 + (9 - i * i) * 1.4, i * 13, 53 + (9 - i * i) * 1.5, i * 13 + 5, 36 + (9 - i * i) * 1.4)(c); }, 0);
}
function drawTitle(c, w, h, t, sex) {
  const land = w > h, u = land ? h / 660 : Math.min(w / 460, h / 700), cx = land ? w * .33 : w / 2, base = h * (land ? .7 : .66);
  const g = c.createLinearGradient(0, 0, 0, base); g.addColorStop(0, '#a91f22'); g.addColorStop(1, '#ee6a2c');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  P(c, '#f9b13a', circ(cx, base - 220 * u, 200 * u), 0);
  c.save(); c.translate(cx, base - 175 * u + Math.sin(t * .8) * 4 * u); c.scale(u * .92, u * .92); demon(c, t); c.restore();
  // 불타는 마을 실루엣
  c.fillStyle = '#5a1018'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, base - 18 * u);
  const n = Math.ceil(w / (62 * u)) + 1;
  for (let i = 0; i < n; i++) { const x = i * 62 * u, k = [34, 20, 58, 26, 40][i % 5] * u; c.lineTo(x + 4 * u, base - k); c.lineTo(x + 24 * u, base - k - 24 * u); c.lineTo(x + 44 * u, base - k); c.lineTo(x + 44 * u, base - 8 * u); c.lineTo(x + 62 * u, base - 8 * u); }
  c.lineTo(w, h); c.fill();
  for (let i = 0; i < n; i++) if (i % 2 === 0) { const x = (i * 62 + 24) * u, f = 1 + Math.sin(t * 7 + i * 2) * .14; P(c, '#ff8a2b', flame(x, base - 14 * u, u * .95 * f), 0); P(c, SULFUR, flame(x, base - 12 * u, u * .5 * f), 0); }
  // 언덕
  P(c, '#2a0a10', c => { c.moveTo(0, h); c.lineTo(0, base + 22 * u); c.quadraticCurveTo(cx, base - 34 * u, w, base + 22 * u); c.lineTo(w, h); c.closePath(); }, 0);
  // 거대한 손톱이 언덕을 짚는다
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) at(c, cx + s * (118 + i * 21) * u, base + (8 + i * 3) * u, u * .95, c => { P(c, '#43101b', rr(-9, -34, 18, 44, 9), 0); P(c, '#f0c27a', poly(-6, 2, 6, 2, 0, 20), 0); }, s * -.08);
  c.save(); c.translate(cx, base + 26 * u); P(c, 'rgba(0,0,0,.4)', ell(0, 0, 40 * u, 9 * u), 0);
  c.scale(2.15 * u, 2.15 * u * (1 + Math.sin(t * 3) * .012)); cultist(c, sex, (t % 7) > 5.6 ? 'dumb' : 'normal'); c.restore();
  for (let i = 0; i < 26; i++) { const p = (t * (.06 + i % 5 * .018) + i * .137) % 1; c.globalAlpha = 1 - p; c.fillStyle = i % 3 ? SULFUR : '#fff0c0'; c.beginPath(); c.arc((i * 97 % 100) / 100 * w + Math.sin(t + i) * 14, base - p * h * .6, (1.4 + i % 3) * u * .8, 0, TAU); c.fill(); } c.globalAlpha = 1;
}

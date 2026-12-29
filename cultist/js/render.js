'use strict';
// ───────── 전투 화면 그리기 ─────────
let cv, cx, VW = 0, VH = 0, DPR = 1, ZOOM = 1, HANDH = 150, aim = null; // aim: {id,x,y}
function setupCanvas() { cv = document.getElementById('cv'); cx = cv.getContext('2d'); addEventListener('resize', resize); resize(); }
function resize() { VW = innerWidth; VH = innerHeight; DPR = Math.min(2, devicePixelRatio || 1); cv.width = VW * DPR; cv.height = VH * DPR; ZOOM = Math.sqrt(VW * VH / 470000); }
const toWorld = (sx, sy) => ({ x: (sx - VW / 2) / ZOOM + g.cam.x, y: (sy - (VH - HANDH) / 2) / ZOOM + g.cam.y });
function put(name, x, y, o = {}) {
  const s = spr(name), z = o.s || 1; cx.save(); cx.translate(x, y); if (o.rot) cx.rotate(o.rot); cx.scale((o.flip < 0 ? -1 : 1) * z * (o.sx || 1), z * (o.sy || 1)); if (o.a !== undefined) cx.globalAlpha = o.a;
  cx.drawImage(o.flash > 0 ? s.white : o.ice ? s.ice : s.n, -s.w / 2, -s.h + s.b, s.w, s.h); cx.restore();
}
function shadow(x, y, r) { cx.fillStyle = 'rgba(25,8,20,.28)'; cx.beginPath(); cx.ellipse(x, y, r, r * .42, 0, 0, TAU); cx.fill(); }
function bar(x, y, w, p, col) { cx.fillStyle = INK; cx.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, 7); cx.fillStyle = col; cx.fillRect(x - w / 2, y, w * clamp(p, 0, 1), 4); }

function render(now) {
  const c = g.c, k = g.cam; g.view.w = VW / ZOOM; g.view.h = VH / ZOOM;
  k.x += (c.x - k.x) * .1; k.y += (c.y - k.y) * .1; const hw = g.view.w / 2, hh = (VH - HANDH) / 2 / ZOOM; if (g.view.w < MAPW) k.x = clamp(k.x, hw - 60, MAPW - hw + 60); k.y = clamp(k.y, hh - 90, MAPH - hh + 60);
  cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.fillStyle = g.st.cap; cx.fillRect(0, 0, VW, VH);
  const sh = reduced ? 0 : g.shake; cx.translate(VW / 2 + rnd(-sh, sh), (VH - HANDH) / 2 + rnd(-sh, sh)); cx.scale(ZOOM, ZOOM); cx.translate(-k.x, -k.y);
  const L = k.x - g.view.w / 2 - 90, R = k.x + g.view.w / 2 + 90, T = k.y - g.view.h / 2 - 90, D = k.y + g.view.h / 2 + 200, vis = o => o.x > L && o.x < R && o.y > T && o.y < D;
  drawMap(L + 90, T + 90, R - 90, D - 200); cx.save();
  for (const q of g.spikes) { const e = q.p > 2.7 ? 1 : q.p > 2.35 ? .3 : 0; P(cx, 'rgba(29,10,16,.45)', rr(q.x - 44, q.y - 44, 88, 88, 5), 2.4); for (let i = 0; i < 9; i++) { const x = q.x - 28 + i % 3 * 28, y = q.y - 20 + (i / 3 | 0) * 28; P(cx, INK, ell(x, y, 7, 3.4), 0); if (e) P(cx, '#dfe5e8', poly(x - 6, y, x, y - 26 * e, x + 6, y), 2); } }
  for (const a of g.altars) if (!a.done) { P(cx, a.on ? 'rgba(213,52,42,.3)' : 'rgba(29,10,16,.22)', circ(a.x, a.y, 92), 0); stroke(cx, a.on ? '#ff5a44' : SULFUR, 3.4, circ(a.x, a.y, 92)); stroke(cx, BLOOD, 9, q => q.arc(a.x, a.y, 84, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, a.p / a.need))); }
  for (const q of g.decals) { cx.globalAlpha = Math.min(.45, q.t * .1); cx.fillStyle = '#23101a'; cx.beginPath(); cx.ellipse(q.x, q.y, q.r, q.r * .7, 0, 0, TAU); cx.fill(); } cx.globalAlpha = 1;
  for (const q of g.corpses) if (vis(q)) { cx.globalAlpha = Math.min(.8, q.t * .3); cx.fillStyle = '#7c1420'; cx.beginPath(); cx.ellipse(q.x, q.y, 13, 6, 0, 0, TAU); cx.fill(); cx.fillStyle = BONE; cx.fillRect(q.x - 5, q.y - 3, 9, 2.4); } cx.globalAlpha = 1;
  cx.restore();
  for (const z of g.zones) drawZone(z, now);
  for (const q of g.tele) { const p = 1 - q.t / q.m; cx.fillStyle = 'rgba(213,52,42,.28)'; cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, TAU); cx.fill(); cx.fillStyle = 'rgba(213,52,42,.45)'; cx.beginPath(); cx.arc(q.x, q.y, q.r * p, 0, TAU); cx.fill(); stroke(cx, '#ff5a44', 3, circ(q.x, q.y, q.r)); }
  if (g.boss && g.boss.wind > 0) { const b = g.boss; cx.save(); cx.translate(b.x, b.y); cx.rotate(b.da); cx.fillStyle = 'rgba(213,52,42,.38)'; cx.fillRect(0, -b.def.r, 290, b.def.r * 2); cx.restore(); }
  if (aim) drawAim(now);
  if (B('aura')) { cx.fillStyle = 'rgba(169,194,74,.2)'; cx.beginPath(); cx.arc(c.x, c.y, 62 + 11 * B('aura') + Math.sin(now * 5) * 3, 0, TAU); cx.fill(); stroke(cx, 'rgba(169,194,74,.5)', 2, circ(c.x, c.y, 62 + 11 * B('aura'))); }
  for (const d of g.drops) if (vis(d)) { const y = d.y + Math.sin(d.t * 4) * 2; shadow(d.x, d.y + 10, 6); put(d.k, d.x, y); }

  // 깊이 정렬
  const list = [];
  for (const o of g.props) if (vis(o)) list.push([o.y, 0, o]);
  for (const o of g.altars) if (vis(o)) list.push([o.y, 7, o]);
  for (const o of g.chests) if (vis(o)) list.push([o.y, 0, { k: o.open ? 'boxO' : 'box', x: o.x, y: o.y }]);
  if (M.doors) for (const [x, y] of M.doors) list.push([y * TS + 40, 0, { k: 'door', x: x * TS + 24, y: y * TS + 44 }]);
  if (g.rally) list.push([g.rally.y, 0, { k: 'rally', x: g.rally.x + 14, y: g.rally.y }]);
  for (const o of g.things) if (o.x > L - 80 && o.x < R + 80 && o.y > T && o.y < D + 100) list.push([o.y, 1, o]);
  for (const o of g.foes) if (vis(o)) list.push([o.y, 2, o]);
  for (const o of g.minions) if (vis(o)) list.push([o.y, 3, o]);
  for (const o of g.walls) if (vis(o)) list.push([o.y, 4, o]);
  for (const z of g.zones) if (z.k === 'tent') for (const a of z.arms) list.push([a.y, 5, a, z]);
  list.push([c.y, 6, c]); list.sort((a, b) => a[0] - b[0]);
  for (const [, k, o, z] of list) {
    if (k === 0) { shadow(o.x + 3, o.y - 1, 15); put(o.k, o.x, o.y); if (o.k === 'torch') P(cx, 'rgba(255,170,60,.16)', circ(o.x, o.y - 34, 40 + Math.sin(now * 7 + o.x) * 4), 0); }
    else if (k === 7) { put(o.done ? 'altarX' : 'altar', o.x, o.y); if (!o.done && o.p > 0) bar(o.x, o.y - 56, 70, o.p / o.need, BLOOD); }
    else if (k === 1) {
      cx.fillStyle = 'rgba(25,8,20,.25)'; cx.beginPath(); cx.ellipse(o.x + 14, o.y - 2, 68, 18, 0, 0, TAU); cx.fill();
      if (o.dead) { put('rubble', o.x, o.y); for (let i = 0; i < 3; i++) { const f = 1 + Math.sin(now * 9 + i * 2 + o.x) * .16; P(cx, '#ff7a24', flame(o.x - 30 + i * 30, o.y - 8, .85 * f), 0); P(cx, SULFUR, flame(o.x - 30 + i * 30, o.y - 8, .45 * f), 0); } }
      else { put(o.k, o.x + (o.flash > 0 ? rnd(-2, 2) : 0), o.y, { flash: o.flash }); if (o.goal) mark(o.x, o.y - spr(o.k).h + 4, now); if (o.hp < o.max) { const p = o.hp / o.max; bar(o.x, o.y + 8, 66, p, '#ff8a2b'); if (p < .55) { const f = 1 + Math.sin(now * 9 + o.x) * .2; P(cx, '#ff7a24', flame(o.x + 24, o.y - 54, .6 * f), 0); P(cx, SULFUR, flame(o.x + 24, o.y - 54, .3 * f), 0); } } }
    }
    else if (k === 2) {
      const s = o.size, w = Math.sin(o.walk), fr = o.frz > 0, hop = o.hop > 0 ? Math.sin(o.hop / .18 * Math.PI) : 0, fy = o.def.fly ? 16 + Math.sin(now * 8 + o.walk) * 4 : 0;
      shadow(o.x, o.y, o.def.r * (o.def.boss ? 1.1 : s * 1.05)); if (o.elite) stroke(cx, SULFUR, 3, ell(o.x, o.y, o.def.r * s * 1.25, o.def.r * s * .55));
      put(o.k, o.x + (o.wind > 0 ? rnd(-2, 2) : 0) + hop * 7 * o.face, o.y - Math.abs(fr ? 0 : w) * 3 * s - fy, { s, flip: o.face, rot: fr ? 0 : w * .07 + hop * .2 * o.face, flash: o.flash, ice: fr });
      if (o.fear > 0 && !g.over) { cx.fillStyle = '#9fe3f5'; for (const q of [-1, 1]) { cx.beginPath(); cx.ellipse(o.x + q * 12, o.y - 50 * s - (now * 30 + q * 5) % 9, 2, 3.4, 0, 0, TAU); cx.fill(); } }
      if (o.key) { put('key', o.x, o.y - 82 + Math.sin(now * 4) * 3, { s: 1.1 }); } if (warded(o)) { stroke(cx, '#8fd3f0', 4, circ(o.x, o.y - 34, 62 + Math.sin(now * 4) * 3)); P(cx, 'rgba(143,211,240,.16)', circ(o.x, o.y - 34, 62), 0); }
      if (o.zz && !o.def.boss) { cx.font = '14px "Black Han Sans",sans-serif'; cx.textAlign = 'center'; cx.fillStyle = 'rgba(243,231,207,.75)'; if (o.walk > 6) cx.fillText('…', o.x + 12, o.y - 48 * s - (now * 6 + o.walk) % 8); }
      if (!o.def.boss && o.hp < o.max) bar(o.x, o.y + 6, 22 * s, o.hp / o.max, BLOOD);
    }
    else if (k === 3) { const w = Math.sin(o.walk), hop = o.hop > 0 ? Math.sin(o.hop / .18 * Math.PI) : 0, b = o.born > 0 ? 1 - o.born / .35 : 1; const fy = o.fly ? 14 + Math.sin(now * 7 + o.walk) * 4 : 0; shadow(o.x, o.y, o.r); if (g.rally && !o.open) stroke(cx, BLOOD, 2, ell(o.x, o.y, o.r + 4, o.r * .5)); if (o.k === 'dragon') cx.globalAlpha = 1; put(o.spr || o.k, o.x + hop * 7 * o.face, o.y - Math.abs(w) * 3 - fy, { s: o.sz || 1, flip: o.face, rot: w * .07 + hop * .25 * o.face, sy: b, flash: o.flash, a: o.life < 1 ? o.life : 1 }); if (o.hp < o.max) bar(o.x, o.y + 6, 24, o.hp / o.max, '#8fd3c8'); }
    else if (k === 4) put('bonewall', o.x, o.y, { sy: o.m > 0 ? 1 - o.m / .25 : Math.min(1, o.t * 3) });
    else if (k === 5) { const up = Math.min(1, (z.max - z.t) * 3, z.t * 3), h = o.hit > 0 ? o.hit / .25 : 0; shadow(o.x, o.y, 20); put('tentacle', o.x, o.y, { sy: up * (1 - h * .25), rot: Math.sin(now * 3 + o.s) * .16 + h * 1.15 * (o.dir || 1), flip: o.s > 4.5 ? 1 : -1 }); }
    else drawCult(o, now);
  }
  for (const b of g.bolts) put(b.spr, b.x, b.spr === 'bat' ? b.y + 14 : b.y, { rot: b.spr === 'bat' ? 0 : Math.atan2(b.vy, b.vx), flip: b.spr === 'bat' ? b.vx : 1, s: b.spr === 'bat' ? .7 : 1 });
  for (const s of g.shots) put(s.spr, s.x, s.y, { rot: s.rot });
  if (B('orbit')) { const n = 1 + B('orbit'); for (let i = 0; i < n; i++) { const a = c.orbA + i * TAU / n; put('dagger', c.x + Math.cos(a) * 66, c.y - 16 + Math.sin(a) * 58, { rot: a + Math.PI / 2, s: 1.1 }); } }
  for (const f of g.fx) drawFx(f);
  cx.textAlign = 'center'; cx.lineJoin = 'round';
  for (const n of g.nums) { cx.globalAlpha = Math.min(1, n.t * 3); cx.font = `${n.s}px "Black Han Sans",sans-serif`; cx.lineWidth = 4; cx.strokeStyle = INK; cx.strokeText(n.txt, n.x, n.y); cx.fillStyle = n.col; cx.fillText(n.txt, n.x, n.y); } cx.globalAlpha = 1;
  if (g.st.dim) { const r = Math.max(g.view.w, g.view.h) * .62, q = cx.createRadialGradient(c.x, c.y, 130, c.x, c.y, r); q.addColorStop(0, 'rgba(18,6,22,0)'); q.addColorStop(1, `rgba(18,6,22,${g.st.dim})`); cx.fillStyle = q; cx.fillRect(k.x - g.view.w, k.y - g.view.h, g.view.w * 2, g.view.h * 2); }
  drawBubble(c); drawPointers();
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const fl = g.fx.find(f => f.k === 'flash'); if (fl && !reduced) { cx.fillStyle = `rgba(213,52,42,${fl.t / fl.m * .45})`; cx.fillRect(0, 0, VW, VH); }
}
function drawCult(c, now) {
  const k = c.dumb && c.dumb.k, w = c.moving ? Math.sin(c.walk) : 0, dead = c.hp <= 0, mood = dead || (c.dumb && k !== 'pray') ? 'dumb' : k === 'pray' ? 'pray' : 'normal';
  stroke(cx, SULFUR, 2.6, ell(c.x, c.y, 21, 9)); shadow(c.x, c.y, 17);
  if (c.whip > 0) { cx.globalAlpha = .5; for (let i = 0; i < 3; i++) stroke(cx, SULFUR, 2.6, line(c.x - c.vx * .12 - 10, c.y - 12 - i * 14, c.x - c.vx * .3 - 10, c.y - 12 - i * 14)); cx.globalAlpha = 1; }
  const lie = dead || k === 'trip';
  put(`cult_${g.sex}_${mood}`, c.x, c.y - (lie ? 8 : Math.abs(w) * 4), { flip: c.face, rot: lie ? 1.45 * c.face : w * .09 + (c.omen > 0 ? Math.sin(now * 38) * .14 : 0), flash: c.flash, a: c.inv > .3 && Math.sin(now * 40) > 0 ? .55 : 1 });
  if (c.shield > 0) { cx.fillStyle = 'rgba(213,52,42,.25)'; cx.beginPath(); cx.arc(c.x, c.y - 26, 38, 0, TAU); cx.fill(); stroke(cx, '#ff6a5a', 3, circ(c.x, c.y - 26, 38)); }
  bar(c.x, c.y + 11, 44, c.hp / maxHp(), c.hp < maxHp() * .3 ? '#ff5a44' : '#8fe07a');
  if (c.omen > 0) { P(cx, BLOOD, rr(c.x - 30, c.y + 20, 60, 19, 5), 2); cx.font = '13px "Black Han Sans",sans-serif'; cx.textAlign = 'center'; cx.fillStyle = BONE; cx.fillText('불길하다', c.x, c.y + 34); }
  if (c.dumb) { const y = c.y - (lie ? 34 : 72); cx.font = '13px "Black Han Sans",sans-serif'; cx.textAlign = 'center'; const t = DUMB[k].n, W = cx.measureText(t).width + 14; if (c.sayT <= 0 || lie || true) { P(cx, SULFUR, rr(c.x - W / 2, c.y + 20, W, 19, 5), 2); cx.fillStyle = INK; cx.fillText(t, c.x, c.y + 34); } }
}
function mark(x, y, now) { P(cx, SULFUR, poly(x - 11, y - 20 + Math.sin(now * 4) * 4, x + 11, y - 20 + Math.sin(now * 4) * 4, x, y - 4 + Math.sin(now * 4) * 4), 2.6); }
function drawBubble(c) {
  if (c.sayT <= 0 || !c.say) return;
  cx.font = '14px "IBM Plex Sans KR",sans-serif'; const w = cx.measureText(c.say).width + 20, y = c.y - 104; cx.globalAlpha = Math.min(1, c.sayT * 4);
  P(cx, BONE, q => { q.roundRect(c.x - w / 2, y, w, 27, 8); }, 2.4); P(cx, BONE, poly(c.x - 6, y + 26, c.x + 6, y + 26, c.x, y + 35), 0); stroke(cx, INK, 2.4, line(c.x - 6, y + 27, c.x, y + 35, c.x + 6, y + 27));
  cx.fillStyle = INK; cx.textAlign = 'center'; cx.fillText(c.say, c.x, y + 18.5); cx.globalAlpha = 1;
}
function drawPointers() { // 화면 밖 목표
  const hw = g.view.w / 2 - 26, top = -(VH - HANDH) / 2 / ZOOM + 92 / ZOOM, bot = (VH - HANDH) / 2 / ZOOM - 22; const l = goals().slice().sort((a, b) => d2(a, g.c) - d2(b, g.c)).slice(0, 2);
  for (const o of l) { const dx = o.x - g.cam.x, dy = o.y - g.cam.y - 20; if (Math.abs(dx) < hw && dy > top && dy < bot) continue; const s = Math.min(hw / Math.abs(dx || 1), (dy < 0 ? -top : bot) / Math.abs(dy || 1)); cx.save(); cx.translate(g.cam.x + dx * s, g.cam.y + dy * s); cx.rotate(Math.atan2(dy, dx)); P(cx, g.boss ? BLOOD : SULFUR, poly(14, 0, -9, -10, -4, 0, -9, 10), 2.6); cx.restore(); }
}
function drawAim(now) {
  const d = CARDS[aim.id], self = d.aim === 'self', x = self ? g.c.x : aim.x, y = self ? g.c.y : aim.y; let r = self ? 46 : areaOf(aim.id) || 46;
  if (aim.x === null && !self) return;
  cx.fillStyle = 'rgba(255,204,51,.2)'; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill(); cx.save(); cx.setLineDash([12, 8]); cx.lineDashOffset = -now * 40; stroke(cx, INK, 6, circ(x, y, r)); stroke(cx, SULFUR, 3, circ(x, y, r)); cx.restore(); P(cx, SULFUR, circ(x, y, 4), 2);
}
function drawZone(z, now) {
  const a = Math.min(1, z.t * 2, (z.max - z.t) * 5); cx.save(); cx.translate(z.x, z.y); cx.globalAlpha = a;
  if (z.k === 'vine') { cx.fillStyle = 'rgba(35,60,30,.5)'; cx.beginPath(); cx.arc(0, 0, z.r, 0, TAU); cx.fill(); for (let i = 0; i < 9; i++) { const q = i * TAU / 9 + z.seed, rr1 = z.r * (.35 + (i % 3) * .28); const x = Math.cos(q) * rr1, y = Math.sin(q) * rr1, s = Math.sin(now * 3 + i) * 3; stroke(cx, INK, 7, c => { c.moveTo(x - 20, y + 6); c.quadraticCurveTo(x + s, y - 26, x + 20, y + 4); }); stroke(cx, '#4f7d3a', 4, c => { c.moveTo(x - 20, y + 6); c.quadraticCurveTo(x + s, y - 26, x + 20, y + 4); }); P(cx, BONE, poly(x - 6, y - 7, x - 2, y - 19, x + 3, y - 9), 1.6); } }
  if (z.k === 'poison') { cx.globalAlpha = a * .5; for (let i = 0; i < 9; i++) { const q = i * 2.4 + z.seed, R = z.r * (i ? .58 : 0); cx.fillStyle = i % 2 ? '#a9c24a' : '#7f9a34'; cx.beginPath(); cx.arc(Math.cos(q + now * .3) * R, Math.sin(q + now * .3) * R, z.r * .42 + Math.sin(now * 2 + i) * 5, 0, TAU); cx.fill(); } }
  if (z.k === 'frost') { cx.fillStyle = 'rgba(190,235,250,.45)'; cx.beginPath(); cx.arc(0, 0, z.r, 0, TAU); cx.fill(); stroke(cx, '#e6fbff', 3, c => { for (let i = 0; i < 6; i++) { const q = i * TAU / 6 + z.seed; c.moveTo(0, 0); c.lineTo(Math.cos(q) * z.r * .9, Math.sin(q) * z.r * .9); } }); }
  if (z.k === 'hole') { for (let i = 5; i > 0; i--) { cx.fillStyle = ['', INK, '#3a1430', '#6d2a54', '#a84a5e', '#e08a54'][i]; cx.globalAlpha = a * (i > 3 ? .5 : .95); cx.beginPath(); cx.ellipse(0, 0, z.r * i / 5 * .62, z.r * i / 5 * .5, now * 2 + i * .5, 0, TAU); cx.fill(); } for (let i = 0; i < 8; i++) { const p = (now * .9 + i / 8) % 1, q = i * TAU / 8 + p * 4, R = z.r * (1 - p); cx.globalAlpha = a * p; cx.fillStyle = BONE; cx.beginPath(); cx.arc(Math.cos(q) * R, Math.sin(q) * R * .8, 3, 0, TAU); cx.fill(); } }
  if (z.k === 'tent') { cx.fillStyle = 'rgba(40,14,34,.55)'; cx.beginPath(); cx.ellipse(0, 0, z.r, z.r * .85, 0, 0, TAU); cx.fill(); stroke(cx, '#a3426b', 3, ell(0, 0, z.r, z.r * .85)); }
  cx.restore();
}
function drawFx(f) {
  const p = 1 - f.t / f.m;
  if (f.k === 'p') { cx.globalAlpha = Math.min(1, f.t / f.m * 1.6); cx.fillStyle = f.col; const r = f.r; cx.fillRect(f.x - r, f.y - r, r * 2, r * 2); }
  else if (f.k === 'ring') { cx.globalAlpha = 1 - p; stroke(cx, f.col, f.w * (1 - p) + 1, circ(f.x, f.y, Math.max(1, f.r * (1 - (1 - p) ** 3)))); }
  else if (f.k === 'ball') { cx.globalAlpha = 1 - p; const r = f.r * (.5 + p * .45); cx.fillStyle = '#ff7a24'; cx.beginPath(); cx.arc(f.x, f.y, r, 0, TAU); cx.fill(); cx.fillStyle = SULFUR; cx.beginPath(); cx.arc(f.x, f.y, r * .65, 0, TAU); cx.fill(); }
  else if (f.k === 'zap') { stroke(cx, '#ff9a3a', 8 * (1 - p) + 1, line(...f.pts)); stroke(cx, '#fff6c8', 3.4 * (1 - p) + .6, line(...f.pts)); }
  else if (f.k === 'hand') { const y = f.y - 190 * Math.max(0, 1 - p * 5); cx.globalAlpha = p > .6 ? (1 - p) * 2.5 : 1; at(cx, f.x, y + 14, f.r / 42, hand); if (p > .2) stroke(cx, BONE, 5, c => { for (let i = 0; i < 10; i++) { const a = i * TAU / 10; c.moveTo(f.x + Math.cos(a) * f.r * .9, f.y + Math.sin(a) * f.r * .9); c.lineTo(f.x + Math.cos(a) * f.r * 1.15, f.y + Math.sin(a) * f.r * 1.15); } }); }
  else if (f.k === 'whip') { cx.globalAlpha = 1 - p; const x = f.x, y = f.y; for (const w of [[INK, 9], ['#7a3b22', 5]]) stroke(cx, w[0], w[1], c => { c.moveTo(x - 130, y - 150); c.quadraticCurveTo(x + 60 - p * 90, y - 130, x, y); }); P(cx, SULFUR, c => { for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 2 ? 9 : 24; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); }, 2.4); }
  else if (f.k === 'jet') { stroke(cx, '#ff7a24', 22 * (1 - p), line(f.x, f.y, f.x2, f.y2)); stroke(cx, SULFUR, 11 * (1 - p), line(f.x, f.y, f.x2, f.y2)); }
  else if (f.k === 'key') put('key', f.x, f.y - 50 - p * 40, { s: 1.6 + p, a: 1 - p * p });
  else if (f.k === 'eye') { cx.globalAlpha = Math.min(1, f.t * 4); at(cx, f.x - 50, f.y - 62, 1, c => { P(c, BONE, c => { c.moveTo(8, 50); c.quadraticCurveTo(50, 12, 92, 50); c.quadraticCurveTo(50, 88, 8, 50); }, 3.6); P(c, BLOOD, circ(50, 50, 18), 3); P(c, INK, ell(50, 50, 4.5, 14), 0); }); }
  else if (f.k === 'meteor') { cx.fillStyle = `rgba(20,6,14,${.15 + p * .4})`; cx.beginPath(); cx.ellipse(f.x, f.y, f.r * (.25 + p * .6), f.r * (.15 + p * .4), 0, 0, TAU); cx.fill(); stroke(cx, '#ff8a2b', 3, circ(f.x, f.y, f.r)); const q = 1 - p * p, x = f.x + q * 330, y = f.y - q * 760, s = f.r / 95; cx.save(); cx.translate(x, y); cx.rotate(-1.16); P(cx, 'rgba(255,122,36,.8)', c => { c.moveTo(0, -52 * s); c.quadraticCurveTo(150 * s, -34 * s, 300 * s, 0); c.quadraticCurveTo(150 * s, 34 * s, 0, 52 * s); c.closePath(); }, 0); P(cx, SULFUR, c => { c.moveTo(0, -32 * s); c.quadraticCurveTo(90 * s, -20 * s, 180 * s, 0); c.quadraticCurveTo(90 * s, 20 * s, 0, 32 * s); c.closePath(); }, 0); cx.restore(); put('rock', x, y, { rot: p * 6, s }); }
  cx.globalAlpha = 1;
}

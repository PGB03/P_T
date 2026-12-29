'use strict';
// ───────── 던전: 방과 복도 생성, 길찾기, 바닥과 벽 그리기 ─────────
const TS = 48, SLOTX = 17, SLOTY = 15, COLS = 3, ROWS = 4, MW = COLS * SLOTX + 2, MH = ROWS * SLOTY + 2;
const MAPW = MW * TS, MAPH = MH * TS;
let M = null; // { t: 타일(0 바닥, 1 벽, 3 잠긴 문), occ: 건물이 막은 칸, rid: 방 번호(-1 복도), rooms, cf: 광신이까지의 거리 }
const ti = (x, y) => (y / TS | 0) * MW + (x / TS | 0);
const solidT = (tx, ty) => tx < 0 || ty < 0 || tx >= MW || ty >= MH || M.t[ty * MW + tx] !== 0;
const solid = (x, y) => x < 0 || y < 0 || solidT(x / TS | 0, y / TS | 0);
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 982451653 + M.seed) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ri = (a, b) => Math.floor(rnd(a, b + 1));

function genMap(st) {
  M = { t: new Uint8Array(MW * MH).fill(1), occ: new Uint8Array(MW * MH), rid: new Int8Array(MW * MH).fill(-1), cf: new Int16Array(MW * MH), rooms: [], seed: ri(1, 1e6), chunks: new Map(), st };
  const n = COLS * ROWS, adj = Array.from({ length: n }, () => new Set()), nb = i => { const c = i % COLS, r = i / COLS | 0, o = []; if (c) o.push(i - 1); if (c < COLS - 1) o.push(i + 1); if (r) o.push(i - COLS); if (r < ROWS - 1) o.push(i + COLS); return o; };
  const start = (ROWS - 1) * COLS + ri(0, COLS - 1), seen = new Set([start]), stack = [start];
  while (stack.length) { const i = stack[stack.length - 1], o = nb(i).filter(k => !seen.has(k)); if (!o.length) { stack.pop(); continue; } const k = pick(o); adj[i].add(k); adj[k].add(i); seen.add(k); stack.push(k); }
  for (let i = 0; i < n; i++) for (const k of nb(i)) if (k > i && rnd() < .3) { adj[i].add(k); adj[k].add(i); }
  const dep = Array(n).fill(-1), q = [start]; dep[start] = 0; for (const i of q) for (const k of adj[i]) if (dep[k] < 0) { dep[k] = dep[i] + 1; q.push(k); }
  const last = q[q.length - 1], maxD = dep[last], put = (x, y, id) => { if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1) return; const k = y * MW + x; M.t[k] = 0; if (id >= 0) M.rid[k] = id; };
  const kinds = st.rooms.slice().sort(() => rnd() - .5);
  for (let i = 0; i < n; i++) {
    const big = i === last, w = big ? 15 : ri(11, 14), h = big ? 13 : ri(9, 12), cx0 = 1 + (i % COLS) * SLOTX + SLOTX / 2, cy0 = 1 + (i / COLS | 0) * SLOTY + SLOTY / 2;
    const x0 = Math.round(cx0 - w / 2 + (big ? 0 : rnd(-1, 1))), y0 = Math.round(cy0 - h / 2 + (big ? 0 : rnd(-1, 1)));
    const r = { i, x0, y0, w, h, x: (x0 + w / 2) * TS, y: (y0 + h / 2) * TS, depth: dep[i] / maxD, start: i === start, boss: big, awake: false, seen: false, kind: i === start ? st.gate : big ? st.lair : kinds[i % kinds.length] }; M.rooms.push(r);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (st.blob) { const a = Math.abs((x + .5) / w * 2 - 1), b = Math.abs((y + .5) / h * 2 - 1); if (a ** 4 + b ** 4 > 1.08 + rnd(-.16, .16)) continue; } put(x0 + x, y0 + y, i); }
  }
  for (let i = 0; i < n; i++) for (const k of adj[i]) if (k > i) { // 폭 3칸 복도
    const A = M.rooms[i], B2 = M.rooms[k], a = [A.x / TS | 0, A.y / TS | 0], b = [B2.x / TS | 0, B2.y / TS | 0], dot = (x, y) => { for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) put(x + u, y + v); };
    if (k === i + 1) { const m = Math.round((A.x0 + A.w + B2.x0) / 2); for (let x = a[0]; x <= m; x++) dot(x, a[1]); for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++) dot(m, y); for (let x = m; x <= b[0]; x++) dot(x, b[1]); }
    else { const m = Math.round((A.y0 + A.h + B2.y0) / 2); for (let y = a[1]; y <= m; y++) dot(a[0], y); for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++) dot(x, m); for (let y = m; y <= b[1]; y++) dot(b[0], y); }
  }
  return M;
}
const roomAt = (x, y) => { const k = M.rid[ti(x, y)]; return k >= 0 ? M.rooms[k] : null; };
function lockRoom(r) { M.doors = []; for (let y = r.y0 - 1; y <= r.y0 + r.h; y++) for (let x = r.x0 - 1; x <= r.x0 + r.w; x++) if ((x < r.x0 || y < r.y0 || x === r.x0 + r.w || y === r.y0 + r.h) && !solidT(x, y)) { M.t[y * MW + x] = 3; M.doors.push([x, y]); } M.locked = r; }
function unlock() { for (const [x, y] of M.doors) M.t[y * MW + x] = 0; M.doors = []; M.locked = null; }
function occupy(o, v) { for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) { const tx = (o.x / TS | 0) + x, ty = ((o.y - 14) / TS | 0) + y; if (hyp((tx + .5) * TS - o.x, (ty + .5) * TS - o.y + 14) < o.r + 8) M.occ[ty * MW + tx] = v; } }
// 벽 속이거나 잠긴 방이면 가까운 바닥으로
function snap(x, y) { const bad = (tx, ty) => solidT(tx, ty) || (M.locked && M.rid[ty * MW + tx] === M.locked.i); const cx0 = clamp(x / TS | 0, 0, MW - 1), cy0 = clamp(y / TS | 0, 0, MH - 1); if (!bad(cx0, cy0)) return [x, y]; let b = null, m = 1e9; for (let r = 1; r < 14 && !b; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (!bad(cx0 + u, cy0 + v)) { const px = (cx0 + u + .5) * TS, py = (cy0 + v + .5) * TS, d = (px - x) ** 2 + (py - y) ** 2; if (d < m) { m = d; b = [px, py]; } } return b || [g.c.x, g.c.y]; }
function collide(u, r = 13) {
  const tx = Math.floor(u.x / TS), ty = Math.floor(u.y / TS); if (solidT(tx, ty)) { const p = snap(u.x, u.y); u.x = p[0]; u.y = p[1]; return true; } let hit = false;
  for (let v = -1; v < 2; v++) for (let w = -1; w < 2; w++) { if (!solidT(tx + w, ty + v)) continue; const x0 = (tx + w) * TS, y0 = (ty + v) * TS, px = clamp(u.x, x0, x0 + TS), py = clamp(u.y, y0, y0 + TS), dx = u.x - px, dy = u.y - py, d = hyp(dx, dy); if (d < r && d > .001) { u.x = px + dx / d * r; u.y = py + dy / d * r; hit = true; } } return hit;
}
function los(x1, y1, x2, y2) { const d = hyp(x2 - x1, y2 - y1), n = Math.ceil(d / 20); for (let i = 1; i < n; i++) if (solid(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n)) return false; return true; }
function clearWay(x1, y1, x2, y2, r = 13) { const d = hyp(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / d * r, ny = (x2 - x1) / d * r, n = Math.ceil(d / 20); for (let i = 1; i <= n; i++) { const x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n; if (solid(x + nx, y + ny) || solid(x - nx, y - ny) || M.occ[ti(x, y)]) return false; } return true; }
const Q = new Int32Array(MW * MH);
function flood(x, y) { // 광신이 위치에서 모든 바닥까지의 거리
  const f = M.cf.fill(9999); let h = 0, t = 0; const s = ti(x, y); f[s] = 0; Q[t++] = s;
  while (h < t) { const k = Q[h++], d = f[k] + 1; for (const o of [1, -1, MW, -MW]) { const n = k + o; if (f[n] > d && M.t[n] === 0 && !M.occ[n]) { f[n] = d; Q[t++] = n; } } }
}
const N8 = [1, -1, MW, -MW, MW + 1, MW - 1, -MW + 1, -MW - 1];
function downhill(k) { let b = -1, m = M.cf[k]; for (let i = 0; i < 8; i++) { const n = k + N8[i]; if (M.cf[n] >= m) continue; if (i > 3) { const h = i % 2 ? -1 : 1; if (M.cf[k + h] > 9000 || M.cf[n - h] > 9000) continue; } m = M.cf[n]; b = n; } return b; }
function chaseDir(x, y) { let k = ti(x, y); if (M.cf[k] > 9000) for (const o of N8) if (M.cf[k + o] < 9000) { k += o; return Math.atan2(((k / MW | 0) + .5) * TS - y, (k % MW + .5) * TS - x); } const n = downhill(k); return n < 0 ? Math.atan2(g.c.y - y, g.c.x - x) : Math.atan2(((n / MW | 0) + .5) * TS - y, (n % MW + .5) * TS - x); }
const sees = (n, o) => los((n % MW + .5) * TS, ((n / MW | 0) + .5) * TS, o.x, o.y); // 벽 너머 칸은 옆자리로 치지 않는다
function distTo(o) { const k = ti(o.x, o.y); let m = M.cf[k]; if (m > 9000) for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const n = k + v * MW + u; if (M.cf[n] < m && sees(n, o)) m = M.cf[n]; } return m; }
function pathTo(o) { // 목표에서 거꾸로 내려와 광신이가 곧장 갈 수 있는 지점의 방향
  const c = g.c; if (clearWay(c.x, c.y, o.x, o.y)) return Math.atan2(o.y - c.y, o.x - c.x);
  if (o.r === 44 && hyp(o.x - c.x, o.y - c.y) < 300 && los(c.x, c.y, o.x, o.y)) return Math.atan2(o.y - c.y, o.x - c.x);
  let k = ti(o.x, o.y); if (M.cf[k] > 9000) { let m = 9000, b = -1; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const n = k + v * MW + u; if (M.cf[n] < m && sees(n, o)) { m = M.cf[n]; b = n; } } if (b < 0) return null; k = b; }
  while (k >= 0) { const x = (k % MW + .5) * TS, y = ((k / MW | 0) + .5) * TS; if (M.cf[k] < 16 && clearWay(c.x, c.y, x, y)) return Math.atan2(y - c.y, x - c.x); if (M.cf[k] <= 1) return Math.atan2(y - c.y, x - c.x); k = downhill(k); } return null;
}
function spotIn(r, pad = 1.4) { for (let i = 0; i < 40; i++) { const x = rnd(r.x0 + pad, r.x0 + r.w - pad) * TS, y = rnd(r.y0 + pad, r.y0 + r.h - pad) * TS; if (!solid(x, y) && !M.occ[ti(x, y)]) return [x, y]; } return [r.x, r.y]; }

// 방 꾸미기. 소품은 밟거나 때리면 부서진다
function furnish(r) {
  const out = [], [, set, how] = r.kind, P1 = (k, x, y) => { if (!solid(x, y) && !solid(x, y - 20) && !g.things.some(o => hyp(o.x - x, o.y - 20 - y) < 84) && !(g.altars || []).some(a => hyp(a.x - x, a.y - y) < 80) && !out.some(o => hyp(o.x - x, o.y - y) < 26)) out.push({ k, x, y }); };
  const X = u => (r.x0 + u) * TS, Y = v => (r.y0 + v) * TS, gap = u => Math.abs(X(u) - r.x) > 80;
  if (how === 'rows') for (let v = 2.6; v < r.h - 1; v += 1.55) for (let u = 1.7; u < r.w - 1; u += 1.25) if (gap(u)) P1(set[0], X(u), Y(v));
  if (how === 'grid') for (let v = 2.8; v < r.h - 1; v += 2.6) for (let u = 2.2; u < r.w - 1; u += 2.7) if (gap(u)) P1(set[0], X(u), Y(v));
  if (how === 'ring') for (let i = 0; i < 9; i++) P1(set[0], r.x + Math.cos(i * TAU / 9) * r.w * TS * .31, r.y + Math.sin(i * TAU / 9) * r.h * TS * .31);
  for (let u = 1; u < r.w; u += 1.05) { if (rnd() < .5 && gap(u)) P1(pick(set), X(u), Y(1.15)); if (rnd() < .3 && gap(u)) P1(pick(set), X(u), Y(r.h - .35)); }
  for (let v = 2; v < r.h - 1; v += 1.1) if (Math.abs(Y(v) - r.y) > 90) { if (rnd() < .45) P1(pick(set), X(.7), Y(v)); if (rnd() < .45) P1(pick(set), X(r.w - .7), Y(v)); }
  for (let i = 0; i < 5; i++) { const [x, y] = spotIn(r); P1(pick(set), x, y); }
  return out;
}

// ───────── 타일 그림. 512짜리 조각으로 한 번만 그려두고 재사용 ─────────
const CH = 512, CS = 1.5;
function chunk(ix, iy) {
  const key = ix * 100 + iy; let k = M.chunks.get(key); if (k) return k;
  if (M.chunks.size > 26) M.chunks.delete(M.chunks.keys().next().value);
  k = document.createElement('canvas'); k.width = k.height = CH * CS; const c = k.getContext('2d'); c.scale(CS, CS); c.translate(-ix * CH, -iy * CH);
  const x0 = Math.floor(ix * CH / TS) - 2, y0 = Math.floor(iy * CH / TS) - 2, n = Math.ceil(CH / TS) + 4, st = M.st, each = f => { for (let y = y0; y < y0 + n; y++) for (let x = x0; x < x0 + n; x++) f(x, y, x * TS, y * TS, solidT(x, y) && !(M.t[y * MW + x] === 3)); };
  const wall = (x, y) => solidT(x, y) && M.t[y * MW + x] !== 3, rid = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH ? -1 : M.rid[y * MW + x];
  c.fillStyle = st.ground; c.fillRect(ix * CH, iy * CH, CH, CH);
  // 바닥
  if (st.floor === 'slab') each((x, y, X, Y, w) => { if (w) return; const h = hash(x, y); c.fillStyle = rid(x, y) < 0 ? st.path : h < .2 ? st.dark : h > .84 ? st.light : st.ground; c.fillRect(X, Y, TS, TS); c.strokeStyle = 'rgba(25,10,20,.2)'; c.lineWidth = 2; c.strokeRect(X + 1, Y + 1, TS - 2, TS - 2); if (h > .5 && h < .62) stroke(c, 'rgba(25,10,20,.3)', 2, line(X + 8, Y + 12, X + 22, Y + 24, X + 18, Y + 38)); if (h > .3 && h < .36) { c.fillStyle = 'rgba(95,140,60,.5)'; c.beginPath(); c.ellipse(X + 20, Y + 28, 17, 9, h * 9, 0, TAU); c.fill(); } });
  else {
    each((x, y, X, Y, w) => { if (w) return; const h = hash(x, y); if (h < .5) { c.globalAlpha = .4; c.fillStyle = h < .25 ? st.dark : st.light; c.beginPath(); c.ellipse(X + h * 60, Y + 24, 20 + h * 40, 12 + h * 14, 0, 0, TAU); c.fill(); c.globalAlpha = 1; } });
    each((x, y, X, Y, w) => { if (!w && rid(x, y) < 0) { c.fillStyle = st.dark; c.beginPath(); c.arc(X + 24, Y + 27, 37, 0, TAU); c.fill(); } });
    for (const r of M.rooms) { c.fillStyle = st.dark; c.beginPath(); c.ellipse(r.x, r.y + 3, r.w * TS * .27, r.h * TS * .25, 0, 0, TAU); c.fill(); }
    each((x, y, X, Y, w) => { if (!w && rid(x, y) < 0) { c.fillStyle = st.path; c.beginPath(); c.arc(X + 24, Y + 24, 35, 0, TAU); c.fill(); } });
    for (const r of M.rooms) { c.fillStyle = st.path; c.beginPath(); c.ellipse(r.x, r.y, r.w * TS * .26, r.h * TS * .24, 0, 0, TAU); c.fill(); }
    each((x, y, X, Y, w) => { if (w) return; const h = hash(x, y, 2); if (h > .45) stroke(c, h > .75 ? st.light : st.dark, 2.2, q => { const a = X + h * 40, b = Y + hash(x, y, 3) * 40; q.moveTo(a - 4, b); q.lineTo(a - 5, b - 5); q.moveTo(a, b); q.lineTo(a, b - 7); q.moveTo(a + 4, b); q.lineTo(a + 5, b - 5); }); else if (h < .1) P(c, 'rgba(60,40,50,.35)', ell(X + 24, Y + 20, 5, 3.4), 0); });
  }
  for (const r of M.rooms) { // 방 한가운데 깔개나 문양
    if (st.floor === 'slab' && (r.i % 2 === 0 || r.boss)) { const w = r.w * TS * .4, h = r.h * TS * .4; P(c, r.boss ? '#7c1d2b' : st.rug, rr(r.x - w / 2, r.y - h / 2, w, h, 4), 2.4); stroke(c, SULFUR, 2, rr(r.x - w / 2 + 8, r.y - h / 2 + 8, w - 16, h - 16, 3)); }
    if (r.boss) { stroke(c, 'rgba(255,204,51,.7)', 3.5, circ(r.x, r.y, 78)); stroke(c, 'rgba(255,204,51,.7)', 3, q => { for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * TAU * 2 / 5; q.lineTo(r.x + Math.cos(a) * 78, r.y + Math.sin(a) * 78); } }); }
  }
  // 벽
  if (st.wall === 'leaf') {
    each((x, y, X, Y, w) => { if (w) { c.fillStyle = st.cap; c.fillRect(X - 1, Y - 1, TS + 2, TS + 2); } });
    const edge = (x, y) => { for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (!wall(x + u, y + v)) return true; return false; }, pos = (x, y) => [x * TS + 24 + (hash(x, y, 5) - .5) * 10, y * TS + 18 + (hash(x, y, 6) - .5) * 8, 27 + hash(x, y, 7) * 6];
    each((x, y, X, Y, w) => { if (w && !wall(x, y + 1)) P(c, 'rgba(20,8,20,.28)', ell(X + 26, Y + 50, 30, 11), 0); });
    each((x, y, X, Y, w) => { if (!w || !edge(x, y)) return; const [a, b, r] = pos(x, y); if (!wall(x, y + 1)) P(c, '#6d4a2f', rr(a - 5, b + 12, 10, 22, 2), 2.4); P(c, INK, circ(a, b, r + 2.6), 0); });
    each((x, y, X, Y, w) => { if (!w || !edge(x, y)) return; const [a, b, r] = pos(x, y); P(c, st.capL, circ(a, b, r), 0); });
    each((x, y, X, Y, w) => { if (!w) return; const [a, b, r] = pos(x, y), e = edge(x, y); if (!e && hash(x, y) < .4) return; P(c, st.capH, ell(a - 7, b - 9, r * .45, r * .3, -.4), 0); if (e && hash(x, y, 9) > .82) for (const [u, v] of [[6, 4], [-8, 6], [2, -8]]) P(c, '#d9503c', circ(a + u, b + v, 3.2), 1.4); });
  } else {
    each((x, y, X, Y, w) => {
      if (!w) return;
      if (!wall(x, y + 1)) { // 정면이 보이는 벽
        P(c, st.face, c => c.rect(X, Y, TS + .5, TS), 0); c.fillStyle = 'rgba(20,5,20,.25)'; c.fillRect(X, Y + TS - 12, TS + .5, 12);
        stroke(c, 'rgba(25,10,20,.35)', 2, q => { for (let i = 0; i < 3; i++) { const yy = Y + 4 + i * 15; q.moveTo(X, yy); q.lineTo(X + TS, yy); for (const u of i % 2 ? [12, 36] : [24, 47]) { q.moveTo(X + u, yy); q.lineTo(X + u, yy + 15); } } });
        P(c, st.capL, c => c.rect(X, Y - 7, TS + .5, 11), 0); stroke(c, INK, 3, line(X, Y + 4, X + TS, Y + 4)); stroke(c, INK, 3.4, line(X, Y + TS, X + TS, Y + TS));
        c.fillStyle = 'rgba(20,8,20,.26)'; c.fillRect(X, Y + TS + 1.5, TS + .5, 14);
        const h = hash(x, y, 4), a = X + 24, b = Y; if (h < .1 && st.id === 'castle') { P(c, BLOOD, poly(a - 11, b + 4, a + 11, b + 4, a + 11, b + 42, a, b + 33, a - 11, b + 42), 2.4); P(c, SULFUR, circ(a, b + 19, 5), 0); } else if (h < .12 && st.id === 'abbey') { P(c, '#4f9fc9', rr(a - 9, b + 8, 18, 30, 9), 2.6); P(c, SULFUR, c => c.rect(a - 9, b + 23, 18, 4), 0); stroke(c, INK, 2, line(a, b + 8, a, b + 38)); } else if (h < .12) { skull(c, a, b + 22, .95); } else if (h < .2) stroke(c, '#4f7d3a', 4, c => { c.moveTo(a - 8, b + 4); c.quadraticCurveTo(a - 2, b + 18, a - 9, b + 34); c.moveTo(a + 6, b + 4); c.quadraticCurveTo(a + 12, b + 14, a + 5, b + 24); });
      } else { c.fillStyle = st.cap; c.fillRect(X, Y, TS + .5, TS + .5); if (hash(x, y) < .3) { c.fillStyle = st.capL; c.globalAlpha = .5; c.fillRect(X + 7, Y + 9, 27, 16); c.globalAlpha = 1; } }
    });
    each((x, y, X, Y, w) => { if (!w) return; const f = !wall(x, y + 1), b = f ? Y - 6 : Y + TS; stroke(c, INK, 3.4, q => { if (!wall(x, y - 1)) { q.moveTo(X, Y); q.lineTo(X + TS, Y); } if (!wall(x - 1, y)) { q.moveTo(X, Y); q.lineTo(X, Y + TS); } if (!wall(x + 1, y)) { q.moveTo(X + TS, Y); q.lineTo(X + TS, Y + TS); } }); if (f && wall(x, y - 1) && b) stroke(c, INK, 2.4, line(X, Y - 7, X + TS, Y - 7)); });
  }
  M.chunks.set(key, k); return k;
}
function drawMap(L, T, R, D) { for (let y = Math.max(0, Math.floor(T / CH)); y * CH < Math.min(D, MAPH); y++) for (let x = Math.max(0, Math.floor(L / CH)); x * CH < Math.min(R, MAPW); x++) cx.drawImage(chunk(x, y), x * CH, y * CH, CH + .6, CH + .6); }
function miniBase() { const k = document.createElement('canvas'); k.width = MW; k.height = MH; const c = k.getContext('2d'); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (!solidT(x, y) || M.t[y * MW + x] === 3) { c.fillStyle = M.rid[y * MW + x] === M.rooms.length ? '#fff' : '#b9a08c'; c.fillRect(x, y, 1, 1); } return k; }
function drawMini(k) {
  const c = k.getContext('2d'), z = k.width / MW; M.mini ??= miniBase(); c.imageSmoothingEnabled = false; c.clearRect(0, 0, k.width, k.height); c.drawImage(M.mini, 0, 0, k.width, k.height);
  const dot = (o, col, r) => { c.fillStyle = col; c.beginPath(); c.arc(o.x / TS * z, o.y / TS * z, r * z, 0, TAU); c.fill(); };
  for (const e of g.foes) dot(e, '#c4242a', .55); for (const m of g.minions) dot(m, '#2f8f86', .55); if (g.goal.k !== 'purge') for (const o of goals()) { dot(o, INK, 1.9); dot(o, SULFUR, 1.35); } dot(g.c, INK, 2.1); dot(g.c, '#fff', 1.5);
}

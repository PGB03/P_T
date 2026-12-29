'use strict';
// ───────── 전투. step(dt)은 화면과 무관해서 테스트에서 단독으로 돌릴 수 있습니다. ─────────
const CELL = 56, MAX_MINIONS = 36;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const hyp = Math.hypot;
function weighted(list, w) { let s = 0; for (const x of list) s += w(x); s *= Math.random(); for (const x of list) if ((s -= w(x)) < 0) return x; return list[list.length - 1]; }

let g = null; // 현재 판

function newRaid(stage, threat, S) {
  const st = STAGES[stage], tm = threatMul(threat), v = {};
  for (const k in STATS) v[k] = statVal(k, S.stats[k].g, S.stats[k].l);
  genMap(st);
  g = {
    st, stage, threat, goal: goalOf(stage, threat), t: 0, over: null, endT: 0, paused: false,
    hpM: st.hp * tm, dmgM: st.dmg * Math.pow(1.13, threat), rew: st.rew * (1 + .25 * threat),
    foes: [], bolts: [], shots: [], zones: [], minions: [], walls: [], drops: [], fx: [], nums: [], later: [], tele: [], corpses: [], decals: [], things: [], props: [], altars: [], chests: [], spikes: [],
    b: {}, lv: 1, xp: 0, need: 6, gold: 0, kills: 0, total: 0, falls: 0, dumbs: 0, casts: 0, broken: 0, smashed: 0, keys: 0, pending: 0, raised: 0,
    boss: null, rally: null, shake: 0, cards: S.cards, sex: S.sex, cfT: 0, room: null, roomT: 0,
    cam: { x: 0, y: 0 }, view: { w: 480, h: 900 }, hand: [], queue: [], msg: null, cardP: 1,
  };
  const R = M.rooms, start = R.find(r => r.start), lair = R.find(r => r.boss), mid = R.filter(r => !r.start && !r.boss).sort(() => rnd() - .5);
  g.c = { x: start.x, y: start.y, r: 13, base: v, hp: v.hp, vx: 0, vy: 0, kx: 0, ky: 0, face: 1, think: 0, dir: null, atkT: .5, inv: 0, walk: 0, dumb: null, dumbT: 5, omen: 0, whip: 0, shield: 0, shieldT: 0, batT: 1, thunT: 1, auraT: 0, orbA: 0, say: null, sayT: 0, lowT: 0, flash: 0 };
  g.cam.x = start.x; g.cam.y = start.y;
  // 건물. 조건에 걸린 것은 goal 표시
  const thing = (k, r, u, v2, mul, goal) => { const hp = Math.round(110 * g.hpM * mul), o = { k, x: (r.x0 + r.w * u) * TS, y: (r.y0 + r.h * v2) * TS, r: 44, hp, max: hp, flash: 0, dead: false, goal, room: r }; g.things.push(o); occupy(o, 1); return o; };
  const G = g.goal.k; let n = 0;
  if (G === 'burn') for (const r of [...mid.slice(0, 5), lair]) thing(st.things[n++ % 3], r, r === lair ? .5 : pick([.24, .76]), r === lair ? .36 : .42, 1.2, true);
  if (G === 'ward') for (const r of mid.slice(0, 4)) thing('crystal', r, pick([.25, .75]), .42, 1.1, true);
  if (G === 'altar') for (const r of mid.slice(0, 3)) g.altars.push({ x: r.x, y: r.y, p: 0, need: 11, waves: 0, done: false, room: r });
  for (const r of mid) if (!g.things.some(o => o.room === r) && !g.altars.some(a => a.room === r) && rnd() < .6) thing(st.things[n++ % 3], r, pick([.23, .77]), pick([.36, .78]), .8, false);
  for (const r of mid.slice(-3)) { const a = pick([.2, .8]), x = (r.x0 + r.w * a) * TS, y = (r.y0 + r.h * .7) * TS; const p = solid(x, y) || M.occ[ti(x, y)] ? spotIn(r) : [x, y]; g.chests.push({ x: p[0], y: p[1], open: false }); }
  if (st.floor === 'slab') for (const r of mid) if (rnd() < .5) { const [x, y] = spotIn(r, 3); if (hyp(x - r.x, y - r.y) > 110) g.spikes.push({ x: (x / TS | 0) * TS + TS, y: (y / TS | 0) * TS + TS, r: 44, o: rnd(3), up: 0 }); }
  for (const r of R) g.props.push(...furnish(r));
  // 적은 정해진 수만. 방마다 무리를 지어 있다가 들키면 깨어난다
  for (const r of R) { if (r.start) continue; const cnt = st.pack + ri(0, 3) + Math.round(r.depth * 3) + Math.floor(threat * .5); for (let i = 0; i < cnt; i++) { const [x, y] = spotIn(r); addFoe(foeKind(r.depth), x, y, { zz: r, hpm: 1 + r.depth * .45 }); } if (!r.boss && rnd() < .3 && G !== 'keys') { const [x, y] = spotIn(r); addFoe(foeKind(r.depth), x, y, { zz: r, elite: 1 }); } }
  if (G === 'keys') { lockRoom(lair); for (const r of mid.slice(0, 3)) addFoe(foeKind(1), r.x, r.y, { zz: r, elite: 1, key: 1 }); }
  g.boss = null; g.lord = addFoe(st.boss, lair.x, lair.y + 30, { zz: lair }); g.total = g.foes.length;
  g.queue = S.deck.slice().sort(() => Math.random() - .5);
  for (let i = 0; i < HAND; i++) g.hand.push({ id: g.queue.shift(), t: 0, need: 0, ready: false });
  g.hand.forEach((h, i) => { h.need = CARDS[h.id].need; h.t = h.need * (i < 3 ? 1 : .5); h.ready = h.t >= h.need; });
  flood(g.c.x, g.c.y); g.msg = { t: 3.2, a: g.goal.n, b: g.goal.d }; speak('start'); return g;
}
const foeKind = d => weighted(g.st.foes.filter(f => f[1] <= d * 100 + 1), f => f[2])[0];
// 지금 노려야 할 목표들
function goals() {
  const G = g.goal.k, t = g.things.filter(o => o.goal && !o.dead); if (G === 'burn') return t;
  if (G === 'ward') return t.length ? t : [g.lord]; if (G === 'altar') { const a = g.altars.filter(a => !a.done); return a.length ? a : [g.lord]; }
  if (G === 'keys') return g.keys < 3 ? g.foes.filter(e => e.key) : [g.lord];
  return g.foes;
}
function progress() { const G = g.goal.k; if (g.over === 'win') return 1; const A = G === 'burn' ? [g.things.filter(o => o.goal && o.dead).length, 6] : G === 'ward' ? [g.things.filter(o => o.goal && o.dead).length, 5] : G === 'altar' ? [g.altars.reduce((s, a) => s + Math.min(1, a.p / a.need), 0), 4] : G === 'keys' ? [g.keys, 4] : [Math.max(0, g.total - g.foes.length), g.total]; return clamp(A[0] / A[1], 0, 1); }
function goalText() { const G = g.goal.k, dn = g.things.filter(o => o.goal && o.dead).length; if (g.boss && !(G === 'burn' || G === 'purge')) return g.boss.def.n + (warded(g.boss) ? ' (무적)' : ''); return { burn: `불태운 건물 ${dn} / 6`, ward: dn < 4 ? `부순 수호석 ${dn} / 4` : '보스를 처치하라', altar: g.altars.every(a => a.done) ? '보스를 처치하라' : `오염된 제단 ${g.altars.filter(a => a.done).length} / 3`, keys: g.keys < 3 ? `열쇠 ${g.keys} / 3` : '보스 방으로', purge: `남은 적 ${g.foes.length}` }[G]; }
const warded = e => e.def.boss && g.goal.k === 'ward' && g.things.some(o => o.goal && !o.dead);
function winRaid(x, y) { if (g.over) return; g.over = 'win'; g.endT = 2.6; shake(16); sfx('boom'); for (let i = 0; i < 8; i++) later(i * .18, () => { spark(x + rnd(-40, 40), y - rnd(60), 16, pick([SULFUR, BLOOD, BONE]), 240, 5, .8); ring(x + rnd(-40, 40), y - rnd(60), 60, SULFUR); }); speak('win', true); }
function wake(e) { if (!e.zz) return; const r = e.zz; r.awake = true; for (const q of g.foes) if (q.zz === r && !warded(q)) { q.zz = null; q.cd = rnd(.3, 1); q.reT = rnd(.3); if (q.def.boss) { g.boss = q; g.msg = { t: 2.6, a: q.def.n, b: '이곳의 주인이 깨어났다' }; speak('boss', true); sfx('horn'); } } num(e.x, e.y - 56, '!', '#ff6a4a', 28); }
function smash(p) { if (p.dead) return; p.dead = true; g.smashed++; spark(p.x, p.y - 12, 7, pick(['#b07f45', '#8a6242', BONE]), 150, 4, .5); sfx('hit'); const q = rnd(); if (q < .13) g.drops.push({ k: 'coin', v: Math.ceil(2 * g.rew), x: p.x, y: p.y, t: 0 }); else if (q < .15) g.drops.push({ k: 'meat', v: 1, x: p.x, y: p.y, t: 0 }); }
const B = k => g.b[k] || 0;
const wis = () => clamp(g.c.base.wis + B('wis') * .12, 0, 1);
const atkOf = () => g.c.base.atk * (1 + .22 * B('atk')) * (g.c.dumb && g.c.dumb.k === 'brave' ? 1.6 : 1);
const maxHp = () => Math.round(g.c.base.hp * (1 + .25 * B('hp')));
const spdOf = () => g.c.base.spd * (1 + .09 * B('spd')) * (g.c.whip > 0 ? 1.45 : 1);
const magnet = () => 58 * Math.sqrt(g.c.base.luk) * (1 + .4 * B('mag'));

function speak(key, force) { const c = g.c; if (c.sayT > .6 && !force) return; c.say = pick(LINES[key] || [key]); c.sayT = 2.3; }
function num(x, y, txt, col, s = 13) { if (g.nums.length < 70) g.nums.push({ x: x + rnd(-8, 8), y, txt, col, s, t: .7 }); }
function spark(x, y, n, col, sp = 120, r = 3, life = .5) { for (let i = 0; i < n && g.fx.length < 420; i++) { const a = rnd(TAU), v = rnd(.3, 1) * sp; g.fx.push({ k: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .3, col, r: rnd(.5, 1.3) * r, t: life * rnd(.6, 1.2), m: life }); } }
const ring = (x, y, r, col, t = .35, w = 8) => g.fx.push({ k: 'ring', x, y, r, col, t, m: t, w });
const later = (t, fn) => g.later.push({ t, fn });
const sfx = n => { if (typeof Sound !== 'undefined') Sound.play(n); };
const shake = v => { g.shake = Math.min(16, Math.max(g.shake, v)); };

// ───────── 피해 ─────────
function hurt(e, d, o = {}) {
  if (e.dead) return;
  if (warded(e)) { if (!o.quiet && (e.wT || 0) < g.t) { e.wT = g.t + .6; num(e.x, e.y - 80, '무적', '#8fd3f0', 18); } wake(e); return; }
  if (e.zz) wake(e); if (e.frz > 0) d *= 1.4;
  e.hp -= d; e.flash = .1;
  if (o.kb) { const a = Math.atan2(e.y - o.y, e.x - o.x), k = o.kb * (e.def.boss ? .08 : 1) * (e.elite ? .5 : 1) / (e.def.r / 13); e.kx += Math.cos(a) * k; e.ky += Math.sin(a) * k; }
  if (d >= 1 && !o.quiet) num(e.x, e.y - e.def.r * 2.6, Math.round(d), o.card ? SULFUR : BONE, clamp(11 + Math.sqrt(d) * .7, 12, 26));
  if (e.hp <= 0) kill(e, o.by);
}
function kill(e, by) {
  e.dead = true; g.kills++;
  g.corpses.push({ x: e.x, y: e.y, t: 9, hp: e.max }); if (g.corpses.length > 60) g.corpses.shift();
  spark(e.x, e.y - 14, 6, '#b3141f', 130, 3.4); sfx('hit');
  const D = (k, v) => g.drops.push({ k, v, x: e.x + rnd(-10, 10), y: e.y + rnd(-10, 10), t: 0 });
  D(e.def.xp >= 3 || e.elite ? 'gem2' : 'gem', e.def.xp * (e.elite ? 6 : 1));
  if (rnd() < .09 || e.elite) D('coin', Math.ceil((e.elite ? 12 : 3) * g.rew));
  if (rnd() < .008 || e.elite) D('meat', 1);
  if (g.drops.length > 260) g.drops.splice(0, 20);
  if (B('vamp')) heal(g.c, B('vamp') * .35, true);
  if (e.key) { g.keys++; g.fx.push({ k: 'key', x: e.x, y: e.y, t: 1.2, m: 1.2 }); num(e.x, e.y - 60, `열쇠 ${g.keys} / 3`, SULFUR, 22); sfx('rare'); if (g.keys === 3) { unlock(); M.chunks.clear(); M.mini = null; g.cfT = 0; g.msg = { t: 2.8, a: '봉인이 풀렸다', b: '보스 방으로 간다' }; } }
  if (by && by.infect && g.minions.length < MAX_MINIONS) { g.raised++; g.minions.push(clone(by, e.x, e.y, .6, 18)); num(e.x, e.y - 40, '감염', '#b5d48a', 15); }
  if (e.def.boss) { g.boss = null; if (g.goal.k !== 'purge' && g.goal.k !== 'burn') winRaid(e.x, e.y); }
  if (g.goal.k === 'purge') { const l = g.foes.filter(q => !q.dead).length; if (!l) winRaid(e.x, e.y); else if (l === 12) { g.msg = { t: 2.4, a: '열두 놈 남았다', b: '남은 놈들이 제 발로 찾아온다' }; for (const q of g.foes) wake(q); } }
}
function heal(u, v, quiet) { const m = u === g.c ? maxHp() : u.max; const b = u.hp; u.hp = Math.min(m, u.hp + v); if (!quiet && u.hp - b >= 1) num(u.x, u.y - 50, '+' + Math.round(u.hp - b), '#8fe07a', 16); }
function hurtThing(o, d, card) {
  if (o.dead) return; o.hp -= d; o.flash = .09; if (d >= 1) num(o.x, o.y - 60, Math.round(d), card ? SULFUR : BONE, 13);
  if (o.hp > 0) return;
  o.dead = true; g.broken++; shake(9); sfx('crash'); speak('smash');
  spark(o.x, o.y - 40, 26, '#ff8a2b', 220, 5, .8); spark(o.x, o.y - 30, 14, '#5a4644', 200, 6, .8); ring(o.x, o.y, 90, SULFUR);
  for (let i = 0; i < 6; i++) g.drops.push({ k: 'coin', v: Math.ceil(5 * g.rew), x: o.x + rnd(-50, 50), y: o.y + rnd(10, 55), t: 0 });
  for (let i = 0; i < 3; i++) g.drops.push({ k: 'gem2', v: 3, x: o.x + rnd(-50, 50), y: o.y + rnd(10, 55), t: 0 });
  if (rnd() < .4) g.drops.push({ k: 'meat', v: 1, x: o.x, y: o.y + 50, t: 0 });
  occupy(o, 0); g.cfT = 0;
  if (o.goal && !g.things.some(q => q.goal && !q.dead)) { if (g.goal.k === 'burn') winRaid(o.x, o.y); else wake(g.lord); }
}
function hurtCult(d, x, y) {
  const c = g.c; if (c.inv > 0 || g.over) return;
  c.inv = .22;
  if (c.shield > 0) { c.shield -= d; spark(c.x, c.y - 24, 4, BLOOD, 120); if (c.shield <= 0) popShield(); return; }
  c.hp -= d; c.flash = .12; num(c.x, c.y - 54, '-' + Math.round(d), '#ff6a4a', 17); shake(3); sfx('ouch');
  if (c.hp < maxHp() * .3 && c.lowT <= 0) { c.lowT = 8; speak('low', true); }
  if (c.hp <= 0) { c.hp = 0; g.over = 'lose'; g.endT = 2.2; speak('dead', true); sfx('lose'); spark(c.x, c.y - 20, 24, '#b3141f', 180, 4, .9); }
}
function popShield() { const c = g.c; c.shield = 0; c.shieldT = 0; ring(c.x, c.y, 120, BLOOD, .4, 12); for (const e of near(c.x, c.y, 120)) hurt(e, 10 * g.cardP, { kb: 420, x: c.x, y: c.y }); }
function hitUnit(u, d) { if (u === g.c) return hurtCult(d); if (g.over) return; u.hp -= d; u.flash = .1; if (u.hp <= 0) u.dead = true; }

// ───────── 공간 격자 ─────────
let grid = new Map();
function regrid() { grid.clear(); for (const e of g.foes) { const k = (e.x / CELL | 0) * 1000 + (e.y / CELL | 0); const a = grid.get(k); a ? a.push(e) : grid.set(k, [e]); } }
function near(x, y, r) { const out = []; for (const e of g.foes) { const R = r + e.def.r * (e.size || 1) * .7; if (!e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 < R * R) out.push(e); } return out; }
const seen = (e, x, y) => e.def.fly || los(x, y, e.x, e.y);
function nearestSeen(x, y, r) { let b = null, m = r * r; for (const e of g.foes) { if (e.dead) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < m && seen(e, x, y)) { m = d; b = e; } } return b; }
function nearest(x, y, r, skip) { let b = null, m = r * r; for (const e of g.foes) { if (e.dead || (skip && skip.has(e))) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < m) { m = d; b = e; } } return b; }

function blast(x, y, r, d, o = {}) {
  for (const e of near(x, y, r)) hurt(e, d, { kb: o.kb ?? 180, x, y, card: 1 });
  for (const t of g.things) if (!t.dead && hyp(t.x - x, t.y - 22 - y) < r + 38) hurtThing(t, d * (o.thing ?? 1), 1);
  for (const p of g.props) if (!p.dead && hyp(p.x - x, p.y - y) < r) smash(p);
  if (o.fire) for (const z of g.zones) if ((z.k === 'vine' || z.k === 'poison') && z.t > 0 && hyp(z.x - x, z.y - y) < r + z.r * .8) { // 연계
    z.t = 0; num(z.x, z.y - 40, '연계 폭발!', '#ff9a3a', 20); later(.12, () => { boomFx(z.x, z.y, z.r); blast(z.x, z.y, z.r * 1.1, z.d * 5, { fire: 1 }); });
  }
}
function boomFx(x, y, r) { ring(x, y, r, '#ff8a2b', .35, 12); g.fx.push({ k: 'ball', x, y, r, t: .28, m: .28 }); spark(x, y, 14, SULFUR, r * 2.6, 4, .5); g.decals.push({ x, y, r: r * .8, t: 14 }); if (g.decals.length > 24) g.decals.shift(); }

// ───────── 카드 ─────────
function castSlot(i, x, y) {
  const h = g.hand[i]; if (!h || !h.ready || g.over) return false;
  x = clamp(x, 0, MAPW); y = clamp(y, 0, MAPH);
  const id = h.id, lv = (g.cards[id] || { l: 1 }).l;
  g.cardP = cardPow(lv) * (1 + .18 * B('pow')); // 카드 위력
  CAST[id](x, y, g.cardP, areaOf(id)); g.casts++; sfx('cast');
  g.queue.push(id); h.id = g.queue.shift(); h.t = 0; h.need = CARDS[h.id].need; h.ready = false;
  return true;
}
const areaOf = id => CARDS[id].area * (1 + .1 * B('area'));
const inMe = (x, y, r) => hyp(g.c.x - x, g.c.y - y) < r + 14;
function shoveMe(x, y, k) { const c = g.c, a = d2(c, { x, y }) < 9 ? rnd(TAU) : Math.atan2(c.y - y, c.x - x); c.kx += Math.cos(a) * k; c.ky += Math.sin(a) * k; c.inv = Math.max(c.inv, .5); }
function summon(k, x, y, o) {
  const m = 1 + .3 * B('army'), hp = o.hp * g.cardP * m; [x, y] = snap(x, y);
  g.minions.push({ k, x, y, hp, max: hp, r: 13, range: 30, rate: .7, spd: 90, ...o, d: (o.d || 0) * g.cardP * m, life: o.life * (1 + .3 * B('long')), cd: rnd(.4), sp: rnd(1, 2), kx: 0, ky: 0, face: 1, walk: rnd(9), flash: 0, born: .35, p: g.cardP }); spark(x, y, 8, '#8fd3c8', 110);
  while (g.minions.length > MAX_MINIONS) { const i = g.minions.findIndex(q => q.max < 100); g.minions.splice(Math.max(0, i), 1); }
}
const clone = (m, x, y, f, life) => ({ ...m, x, y, hp: m.max * f, max: m.max * f, d: m.d * .8, life, born: .35, dead: false });
const pack = (k, n, x, y, o) => { n += B('more'); for (let i = 0; i < n; i++) summon(k, x + Math.cos(i * TAU / n) * 28, y + Math.sin(i * TAU / n) * 28, o); };
const KIT = { // 소환수 능력치. d 공격력, rate 공격 간격, life 지속(초)
  skel: { hp: 56, d: 10, spd: 96, life: 30 }, zombie: { hp: 120, d: 12, spd: 58, rate: .9, life: 40, infect: 1 },
  imp: { hp: 30, d: 9, spd: 104, range: 190, rate: .85, life: 28, shoot: 'ember', burn: 1 }, swarm: { hp: 16, d: 6, spd: 165, rate: .4, life: 14, fly: 1, spr: 'bat', sz: .75, r: 9 },
  archer: { hp: 42, d: 17, spd: 86, range: 290, rate: 1.1, life: 32, shoot: 'arrow' }, bknight: { hp: 300, d: 13, spd: 82, rate: .8, life: 34, taunt: 130, r: 16 },
  bomber: { hp: 24, d: 34, spd: 150, range: 18, life: 14, fly: 1, bomb: 66 }, hound: { hp: 82, d: 15, spd: 172, rate: .45, life: 26 },
  vamp: { hp: 170, d: 19, spd: 138, rate: .5, life: 30, drain: .16 }, necro: { hp: 100, d: 11, spd: 80, range: 240, rate: 1, life: 30, shoot: 'soulfire', raise: 1 },
  spider: { hp: 220, d: 15, spd: 92, rate: .7, life: 32, r: 18, web: 1, brood: 1 }, spiderling: { hp: 24, d: 6, spd: 130, rate: .5, life: 14, spr: 'spider', sz: .45, r: 8, web: 1 },
  golem: { hp: 400, d: 26, spd: 60, r: 24, range: 46, rate: 1.3, life: 45, slam: 80 }, lich: { hp: 200, d: 22, spd: 78, range: 280, rate: .6, life: 30, shoot: 'soulfire', pierce: 1 },
  reaper: { hp: 260, d: 40, spd: 118, range: 48, rate: 1.05, life: 28, slam: 78, exec: .3, fly: 1, r: 16 }, gate: { hp: 340, spd: 0, rate: 9, life: 14, open: 1, r: 26 },
  dragon: { hp: 460, d: 30, spd: 132, range: 185, rate: .95, life: 26, fly: 1, breath: 72, r: 26 }, doll: { hp: 170, spd: 0, rate: 9, life: 12, taunt: 260 },
};
const zone = o => g.zones.push({ tick: 0, max: o.t, seed: rnd(99), ...o });

const CAST = {
  vine: (x, y, p, r) => { zone({ k: 'vine', x, y, r, t: 6, d: 6 * p }); spark(x, y, 10, '#5d8f3f', 150); },
  poison: (x, y, p, r) => zone({ k: 'poison', x, y, r, t: 8, d: 5.5 * p }),
  skel: (x, y) => pack('skel', 3, x, y, KIT.skel),
  fire: (x, y, p, r) => { boomFx(x, y, r); blast(x, y, r, 30 * p, { fire: 1 }); for (const e of near(x, y, r)) { e.burn = 3; e.burnD = 6 * p; } shake(4); sfx('boom'); },
  heal: (x, y, p, r) => { ring(x, y, r, '#ff6a7a', .5, 10); if (inMe(x, y, r)) { heal(g.c, 32 * p); speak('heal'); } for (const m of g.minions) if (hyp(m.x - x, m.y - y) < r) heal(m, 40 * p); spark(x, y, 16, '#ff6a7a', 130); },
  slap: (x, y, p, r) => { g.fx.push({ k: 'hand', x, y, r, t: .4, m: .4 }); for (const e of near(x, y, r)) hurt(e, 11 * p, { kb: 620, x, y, card: 1 }); for (const t of g.things) if (!t.dead && hyp(t.x - x, t.y - y) < r) hurtThing(t, 20 * p, 1); if (inMe(x, y, r)) { shoveMe(x, y, 430); speak('slap', true); } shake(6); sfx('slap'); },
  whip: (x, y, p) => { const c = g.c; c.dumb = null; c.omen = 0; c.dumbT = Math.max(c.dumbT, c.whip + 1); c.whip = 5 + p; c.think = 0; g.fx.push({ k: 'whip', x: c.x, y: c.y - 26, t: .3, m: .3 }); speak('whip', true); sfx('slap'); },
  wall: (x, y, p, r) => { const c = g.c, a = d2(c, { x, y }) < 100 ? 0 : Math.atan2(y - c.y, x - c.x); const n = Math.round(r * 2 / 28); for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2) * 28, b = -Math.abs(k) * .16; g.walls.push({ x: x - Math.sin(a) * k + Math.cos(a) * b, y: y + Math.cos(a) * k + Math.sin(a) * b, r: 19, t: 6.5 + p, m: .25 }); } for (const e of near(x, y, r * .5)) hurt(e, 14 * p, { kb: 260, x: c.x, y: c.y, card: 1 }); },
  fear: (x, y, p, r) => { ring(x, y, r, BONE, .5, 6); g.fx.push({ k: 'eye', x, y, t: .7, m: .7 }); for (const e of near(x, y, r)) { hurt(e, 9 * p, { kb: 0, x, y, card: 1 }); e.fear = 3 * (e.def.boss ? .2 : 1); } },
  bolt: (x, y, p) => { let px = x, py = y - 420, cur = nearest(x, y, 130); const seen = new Set(); if (!cur) { zap(px, py, x, y); blast(x, y, 40, 30 * p); } for (let i = 0; cur && i < 8; i++) { zap(px, py, cur.x, cur.y - 14); seen.add(cur); px = cur.x; py = cur.y - 14; hurt(cur, 34 * p * (1 - i * .05), { kb: 60, x: px, y: py, card: 1 }); cur = nearest(px, py, 135, seen); } for (const t of g.things) if (!t.dead && hyp(t.x - x, t.y - y) < 80) hurtThing(t, 40 * p, 1); shake(5); sfx('zap'); },
  hound: (x, y) => pack('hound', 2, x, y, KIT.hound),
  blink: (x, y, p) => { const c = g.c; boomFx(c.x, c.y, 85); blast(c.x, c.y, 85, 26 * p); [c.x, c.y] = snap(x, y); g.cfT = 0; c.kx = c.ky = 0; c.inv = 1; c.think = .3; c.dir = null; ring(c.x, c.y, 45, '#33475a', .4); speak('blink', true); },
  doll: (x, y) => { g.minions = g.minions.filter(m => m.k !== 'doll'); summon('doll', x, y, { ...KIT.doll, taunt: areaOf('doll') }); },
  frost: (x, y, p, r) => { ring(x, y, r, '#9fe3f5', .5, 14); for (const e of near(x, y, r)) { hurt(e, 16 * p, { kb: 0, x, y, card: 1 }); e.frz = 3 * (e.def.boss ? .3 : 1); } spark(x, y, 24, '#d5f5ff', r * 2, 4); zone({ k: 'frost', x, y, r, t: 3, d: 0 }); sfx('zap'); },
  hole: (x, y, p, r) => zone({ k: 'hole', x, y, r, t: 3.6, d: 8 * p }),
  corpse: (x, y, p, r) => { const cs = g.corpses.filter(k => hyp(k.x - x, k.y - y) < r); g.corpses = g.corpses.filter(k => !cs.includes(k)); if (!cs.length) { num(x, y, '시체가 없다', BONE, 16); blast(x, y, 60, 14 * p); return; } cs.slice(0, 16).forEach((k, i) => later(i * .05, () => { boomFx(k.x, k.y, 62); blast(k.x, k.y, 62, 20 * p + Math.min(k.hp, 80 * p) * .3, { kb: 120, fire: 1 }); sfx('boom'); })); },
  shield: (x, y, p) => { g.c.shield = 60 * p; g.c.shieldT = 8; ring(g.c.x, g.c.y - 20, 50, BLOOD); },
  golem: (x, y) => { summon('golem', x, y, KIT.golem); shake(5); },
  meteor: (x, y, p, r) => { g.fx.push({ k: 'meteor', x, y, r, t: .95, m: .95 }); later(.95, () => { boomFx(x, y, r); boomFx(x, y, r * .6); blast(x, y, r, 190 * p, { fire: 1, kb: 420, thing: 1.6 }); if (inMe(x, y, r)) { shoveMe(x, y, 460); speak('meteor', true); } spark(x, y, 34, '#ff8a2b', 380, 6, .9); shake(16); sfx('boom'); }); },
  tent: (x, y, p, r) => zone({ k: 'tent', x, y, r, t: 7, d: 30 * p, arms: Array.from({ length: 5 }, (_, i) => ({ x: x + Math.cos(i * TAU / 5) * r * .55 * (i % 2 ? 1 : .6), y: y + Math.sin(i * TAU / 5) * r * .5, hit: 0, s: rnd(9) })) }),
  lich: (x, y) => { summon('lich', x, y, KIT.lich); shake(5); },
  zombie: (x, y) => pack('zombie', 2, x, y, KIT.zombie),
  imp: (x, y) => pack('imp', 3, x, y, KIT.imp),
  swarm: (x, y) => pack('swarm', 7, x, y, KIT.swarm),
  archer: (x, y) => pack('archer', 2, x, y, KIT.archer),
  bknight: (x, y) => { summon('bknight', x, y, { ...KIT.bknight, taunt: areaOf('bknight') }); ring(x, y, areaOf('bknight'), '#8fa3a8'); },
  bomber: (x, y) => pack('bomber', 4, x, y, KIT.bomber),
  vamp: (x, y) => summon('vamp', x, y, KIT.vamp),
  necro: (x, y) => summon('necro', x, y, KIT.necro),
  spider: (x, y) => { summon('spider', x, y, KIT.spider); for (const e of near(x, y, 90)) e.slow = 2; },
  reaper: (x, y) => { summon('reaper', x, y, KIT.reaper); shake(7); sfx('horn'); },
  gate: (x, y) => { summon('gate', x, y, KIT.gate); shake(9); sfx('horn'); },
  dragon: (x, y) => { summon('dragon', x, y, KIT.dragon); shake(9); sfx('horn'); },
  rally: (x, y) => { [x, y] = snap(x, y); g.rally = { x, y, t: 8 }; ring(x, y, areaOf('rally'), BLOOD, .5, 10); for (const m of g.minions) heal(m, m.max * .2, true); sfx('horn'); },
  doom: (x, y, p) => { const v = g.view; g.fx.push({ k: 'flash', t: .4, m: .4 }); ring(g.cam.x, g.cam.y, Math.max(v.w, v.h) * .7, BLOOD, .7, 26); for (const e of g.foes) if (Math.abs(e.x - g.cam.x) < v.w / 2 + 30 && Math.abs(e.y - g.cam.y) < v.h / 2 + 30) { hurt(e, 95 * p, { kb: 0, x, y, card: 1 }); e.frz = Math.max(e.frz, e.def.boss ? .3 : 1); } shake(14); sfx('horn'); },
};
function zap(x1, y1, x2, y2) { const pts = [x1, y1]; for (let i = 1; i < 6; i++) pts.push(x1 + (x2 - x1) * i / 6 + rnd(-14, 14), y1 + (y2 - y1) * i / 6 + rnd(-8, 8)); pts.push(x2, y2); g.fx.push({ k: 'zap', pts, t: .22, m: .22 }); spark(x2, y2, 5, SULFUR, 140); }

// ───────── 적 등장 ─────────
function addFoe(k, x, y, o = {}) {
  const def = FOES[k], hp = def.hp * g.hpM * (o.hpm || 1) * (def.boss ? 1 : 1.25) * (o.elite ? 6 : 1);
  const e = { k, def, x, y, hp, max: hp, dmg: def.dmg * g.dmgM * (o.elite ? 1.4 : 1), size: (def.size || 1) * (o.elite ? 1.5 : 1), elite: o.elite, key: o.key, zz: o.zz || null, kx: 0, ky: 0, cd: rnd(.6), tgt: null, reT: rnd(.4), slow: 0, fear: 0, frz: 0, burn: 0, burnD: 0, burnT: 0, orbCd: 0, flash: 0, face: rnd() < .5 ? 1 : -1, walk: rnd(9), dash: 0, wind: 0, dead: false, patT: 2.5, pi: 0 };
  g.foes.push(e); return e;
}
function reinforce(a, n) { // 제단 의식을 막으러 오는 증원. 복도에서 뛰어온다
  const l = []; for (let k = 0; k < MW * MH; k++) if (M.cf[k] >= 11 && M.cf[k] <= 16) l.push(k); if (!l.length) return; const s = pick(l);
  for (let i = 0; i < n; i++) { const [x, y] = snap((s % MW + .5) * TS + rnd(-40, 40), ((s / MW | 0) + .5) * TS + rnd(-40, 40)); addFoe(foeKind(.8), x, y); spark(x, y, 5, BONE, 90); } g.total += n;
}
function dungeon(dt) {
  const c = g.c; if ((g.cfT -= dt) <= 0) { g.cfT = .22; flood(c.x, c.y); }
  const r = roomAt(c.x, c.y); if (r && r !== g.room) { g.room = r; g.roomT = 2.2; r.seen = true; } g.roomT -= dt;
  for (const e of g.foes) if (e.zz && !e.dead) { const d = d2(e, c); if (d < 250 ** 2 && los(e.x, e.y, c.x, c.y)) wake(e); }
  for (const a of g.altars) { if (a.done) continue; a.on = c.hp > 0 && hyp(c.x - a.x, c.y - a.y) < 92 && !(c.dumb && c.dumb.k === 'trip'); if (a.on && !g.over) { a.p += dt; const w = [.3, 3.8, 7.3][a.waves]; if (w !== undefined && a.p > w) { a.waves++; reinforce(a, 5 + g.stage + Math.floor(g.threat * .4)); if (a.waves === 1) g.msg = { t: 2.2, a: '의식 시작', b: '끝날 때까지 광신이를 지켜라' }; } if (a.p >= a.need) { a.done = true; shake(10); sfx('horn'); boomFx(a.x, a.y, 120); blast(a.x, a.y, 150, 40, { kb: 300 }); if (g.altars.every(q => q.done)) wake(g.lord); } } }
  for (const b of g.chests) if (!b.open && hyp(b.x - c.x, b.y - c.y) < 34) { b.open = true; g.pending++; sfx('rare'); spark(b.x, b.y - 20, 20, SULFUR, 200, 4, .8); num(b.x, b.y - 50, '축복 하나 더', SULFUR, 18); for (let i = 0; i < 6; i++) g.drops.push({ k: 'coin', v: Math.ceil(4 * g.rew), x: b.x + rnd(-40, 40), y: b.y + rnd(0, 40), t: 0 }); }
  for (const q of g.spikes) { const p = (g.t + q.o) % 3.4, up = p > 2.7; if (up && !q.up) { for (const e of near(q.x, q.y, 38)) if (!e.zz && !e.def.fly) hurt(e, 16 * g.hpM); if (hyp(c.x - q.x, c.y - q.y) < 46) hurtCult(9 * g.dmgM); } q.up = up; q.p = p; }
  for (const p of g.props) if (!p.dead) { if (Math.abs(p.x - c.x) < 20 && Math.abs(p.y - c.y) < 16) smash(p); }
  if (g.rally && (g.rally.t -= dt) <= 0) g.rally = null;
}

// ───────── 광신이의 뇌 ─────────
function cultBrain(dt) {
  const c = g.c, j = wis();
  c.lowT -= dt; c.whip = Math.max(0, c.whip - dt); c.inv -= dt; c.flash -= dt; c.sayT -= dt;
  if (c.shieldT > 0 && (c.shieldT -= dt) <= 0 && c.shield > 0) popShield();
  // 바보짓: 위급할수록 잘 터진다. 터지기 직전에 전조가 있어서 '정신 차려!'로 막을 수 있다
  c.dumbT -= dt;
  if (c.dumb) { if ((c.dumb.t -= dt) <= 0) { c.dumb = null; c.think = 0; } }
  else if (c.whip > 0) c.omen = 0;
  else if (c.omen > 0) { if ((c.omen -= dt) <= 0) {
    const k = weighted(Object.keys(DUMB), k => DUMB[k].w); c.dumb = { k, t: DUMB[k].t * (1 - j * .35) }; c.dumbT = rnd(7, 11) * (1 + j * 2.4); g.dumbs++; if (k === 'trip') g.falls++;
    c.say = pick(DUMB[k].say); c.sayT = 2; c.think = 0; sfx('dumb'); if (k === 'brave') c.dumb.goal = nearestSeen(c.x, c.y, 500);
  } }
  else if (c.dumbT <= 0 && danger() >= .75) { if (rnd() < 1 - j * .6) { c.omen = .6; c.say = pick(OMEN); c.sayT = .8; } else c.dumbT = 4; }
  // 이동 판단
  let sp = spdOf(), dir = c.dir;
  const dk = c.dumb && c.dumb.k;
  if (dk === 'trip' || dk === 'pray') dir = null;
  else if (dk === 'brave') { const t = c.dumb.goal && !c.dumb.goal.dead ? c.dumb.goal : null; dir = t && d2(t, c) > 300 ? Math.atan2(t.y - c.y, t.x - c.x) : null; sp *= 1.15; }
  else if ((c.think -= dt) <= 0) { c.think = .13; dir = c.dir = decide(); }
  c.moving = dir !== null;
  if (dir !== null) { c.vx += (Math.cos(dir) * sp - c.vx) * Math.min(1, dt * 10); c.vy += (Math.sin(dir) * sp - c.vy) * Math.min(1, dt * 10); c.walk += dt * sp * .1; }
  else { c.vx *= 1 - Math.min(1, dt * 12); c.vy *= 1 - Math.min(1, dt * 12); }
  c.x += (c.vx + c.kx) * dt; c.y += (c.vy + c.ky) * dt; const f = Math.exp(-5 * dt); c.kx *= f; c.ky *= f;
  for (const o of g.things) if (!o.dead) push(c, o.x, o.y - 14, o.r);
  collide(c, 12);
  if (dk !== 'trip' && dk !== 'pray') cultAttack(dt, j);
  if (dk === 'pray') c.praying = true; else c.praying = false;
  passives(dt);
}
function push(u, x, y, r) { const dx = u.x - x, dy = u.y - y, R = r + (u.r || 13), d = hyp(dx, dy); if (d < R && d > .01) { u.x = x + dx / d * R; u.y = y + dy / d * R; return true; } }

// 지금이 얼마나 위급한가. 1을 넘으면 사고 치기 좋은 순간이다
function danger() {
  const c = g.c; let v = 0; for (const e of g.foes) if (!e.zz) { const d = d2(e, c); if (d < 125 ** 2) v += e.def.boss ? .8 : e.elite ? .4 : .2; else if (d < 260 ** 2 && e.wind > 0) v += e.def.boss ? 1 : .3; }
  for (const q of g.tele) if (hyp(q.x - c.x, q.y - c.y) < q.r + 40) v += .9;
  if (v > .15 && c.hp < maxHp() * .35) v += .5; if (v > .3 && g.altars.some(a => a.on && !a.done && a.p > a.need * .7)) v += .4; return v;
}
// 평소의 광신이는 제법 똑똑하다: 넓게 보고, 거리를 재며 싸우고, 목표까지 길을 찾는다
function decide() {
  const c = g.c, look = 74, low = c.hp / maxHp() < .4;
  const foes = g.foes.filter(e => !e.dead && !e.zz && d2(e, c) < 330 ** 2 && (e.los ?? true));
  const shots = g.shots.filter(s => d2(s, c) < 170 ** 2), altar = g.altars.find(a => !a.done && hyp(a.x - c.x, a.y - c.y) < 130), foe = foes.reduce((b, e) => !b || d2(e, c) < d2(b, c) ? e : b, null), fd = foe ? hyp(foe.x - c.x, foe.y - c.y) : 1e9;
  let goal = null, ga = null, stop = 0;
  if (low) { let m = 26; for (const d of g.drops) if (d.k === 'meat') { const q = distTo(d); if (q < m) { m = q; goal = d; } } }
  if (!goal && altar && !low) { goal = altar; stop = 55; }
  if (!goal && !(foe && fd < 280)) { let m = 11; for (const d of g.drops) { const q = M.cf[ti(d.x, d.y)]; if (q < m && (d.k !== 'meat' || c.hp < maxHp() * .85)) { m = q; goal = d; } } for (const b of g.chests) if (!b.open) { const q = distTo(b); if (q < 14) { goal = b; stop = 0; break; } } }
  if (!goal && !(foe && fd < 280)) { let m = 9000; for (const o of goals()) { const q = distTo(o); if (q < m) { m = q; goal = o; stop = o.goal ? 150 : o.need ? 40 : 190; } } if (goal && stop > 60 && hyp(goal.x - c.x, goal.y - c.y) < stop && !los(c.x, c.y, goal.x, goal.y + (goal.goal ? 30 : 0))) stop = 0; }
  if (goal && hyp(goal.x - c.x, goal.y - c.y) > stop) ga = pathTo(goal);
  let bestA = null, bestS = -1e9;
  for (let i = -1; i < 16; i++) {
    const a = i * TAU / 16, x = i < 0 ? c.x : c.x + Math.cos(a) * look, y = i < 0 ? c.y : c.y + Math.sin(a) * look; let s = i < 0 ? .06 : 0;
    if (i >= 0) { if (solid(c.x + Math.cos(a) * 26, c.y + Math.sin(a) * 26)) s -= 2; else if (!clearWay(c.x, c.y, x, y, 9)) s -= .7; }
    if (ga !== null && i >= 0) s += Math.cos(a - ga) * (foe && fd < 200 ? .5 : 1);
    if (foe && ga === null && !altar) { const d = hyp(foe.x - x, foe.y - y); s -= Math.abs(d - 185) / 185 * .7; }
    if (altar && !low) { const d = hyp(altar.x - x, altar.y - y); if (d > 80) s -= .8 + (d - 80) / 60; }
    for (const e of foes) { const d = hyp(e.x - x, e.y - y), R = e.def.boss ? 200 : 135; if (d < R) s -= (1 - d / R) ** 1.6 * (e.def.boss || e.elite ? 2.4 : 1) * (low ? 1.7 : 1); if (e.wind > 0 && e.def.boss) { const u = Math.cos(e.da) * (x - e.x) + Math.sin(e.da) * (y - e.y), w = Math.abs(-Math.sin(e.da) * (x - e.x) + Math.cos(e.da) * (y - e.y)); if (u > 0 && u < 330 && w < 62) s -= 2.5; } }
    for (const q of shots) { const px = q.x + q.vx * .28, py = q.y + q.vy * .28 + 18; if (hyp(px - x, py - y) < 40) s -= .8; }
    for (const q of g.tele) { const d = hyp(q.x - x, q.y - y); if (d < q.r + 18) s -= 3 - d / q.r; }
    for (const q of g.spikes) if (q.p > 1.9 && hyp(q.x - x, q.y - y) < 60) s -= .8;
    if (c.dir !== null && i >= 0) s += Math.cos(a - c.dir) * .12;
    s += rnd(.08); if (s > bestS) { bestS = s; bestA = i < 0 ? null : a; }
  }
  return bestA;
}
function fire(x, y, a, sp, d, o = {}) { g.bolts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, d, r: 9, life: 1.1, spr: 'curse', hit: null, ...o }); }
function cultAttack(dt, j) {
  const c = g.c; c.atkT -= dt * c.base.has * (1 + .16 * B('has')) * (c.whip > 0 ? 1.5 : 1);
  if (c.atkT > 0) return;
  let t = nearestSeen(c.x, c.y, 285), ty = t ? t.y - 12 : 0;
  if (!t || rnd() < .3) { for (const o of g.things) if (!o.dead && (o.goal || !t) && d2(o, c) < 215 ** 2 && los(c.x, c.y, o.x, o.y + 34)) { t = o; ty = o.y - 26; } }
  if (!t) { c.atkT = .1; return; }
  c.atkT = 1; c.face = t.x > c.x ? 1 : -1; c.cast = .16;
  let a = Math.atan2(ty - (c.y - 20), t.x - c.x) + rnd(-.05, .05);
  if (c.dumb && c.dumb.k === 'aim') { a += Math.PI * rnd(.6, 1.4); c.face *= -1; }
  const n = 1 + B('shot'); for (let i = 0; i < n; i++) fire(c.x + c.face * 10, c.y - 20, a + (i - (n - 1) / 2) * .17, 330, atkOf());
  sfx('shoot');
}
function passives(dt) {
  const c = g.c, A = atkOf();
  if (B('orbit')) { c.orbA += dt * 3.1; const n = 1 + B('orbit'); for (let i = 0; i < n; i++) { const a = c.orbA + i * TAU / n, x = c.x + Math.cos(a) * 66, y = c.y - 16 + Math.sin(a) * 58; for (const e of near(x, y, 13)) if (e.orbCd <= 0) { e.orbCd = .45; hurt(e, A * .75, { kb: 130, x: c.x, y: c.y }); } for (const o of g.things) if (!o.dead && hyp(o.x - x, o.y - 25 - y) < o.r + 8 && rnd() < dt * 4) hurtThing(o, A * .75); } }
  if (B('bats') && (c.batT -= dt) <= 0) { c.batT = 2.3; for (let i = 0; i <= B('bats'); i++) fire(c.x, c.y - 24, rnd(TAU), 210, A * 1.15, { spr: 'bat', home: 1, life: 2.6, r: 12 }); }
  if (B('aura') && (c.auraT -= dt) <= 0) { c.auraT = .5; for (const e of near(c.x, c.y, 62 + 11 * B('aura'))) hurt(e, A * (.22 + .1 * B('aura')), { quiet: 1 }); }
  if (B('thun') && (c.thunT -= dt) <= 0) { c.thunT = 2.7; const l = g.foes.filter(e => d2(e, c) < 330 ** 2); for (let i = 0; i < B('thun') && l.length; i++) { const e = l.splice(Math.floor(rnd(l.length)), 1)[0]; zap(e.x + 20, e.y - 380, e.x, e.y - 12); hurt(e, A * 2.6, { kb: 40, x: e.x - 1, y: e.y }); } sfx('zap'); }
}

// ───────── 한 프레임 ─────────
function step(dt) {
  if (!g || g.paused) return;
  g.t += dt; g.shake *= Math.exp(-7 * dt); if (g.msg && (g.msg.t -= dt) <= 0) g.msg = null;
  if (g.over) { g.endT -= dt; if (g.over === 'win') for (const e of g.foes) e.fear = 1; }
  const c = g.c;
  for (const l of g.later) if ((l.t -= dt) <= 0) { l.done = 1; l.fn(); } g.later = g.later.filter(l => !l.done);
  dungeon(dt); regrid();
  if (c.hp > 0) cultBrain(dt);
  // 손패: 전부 동시에 차오른다. 기도 중이면 두 배.
  const cr = dt * (1 + .12 * B('chg')) * (c.praying ? 2 : 1);
  for (const h of g.hand) if (!h.ready && (h.t += cr) >= h.need) { h.ready = true; sfx('ready'); }
  stepFoes(dt); stepMinions(dt); stepShots(dt); stepZones(dt); stepTele(dt); stepDrops(dt);
  for (const w of g.walls) { w.t -= dt; w.m -= dt; }
  for (const o of g.things) o.flash -= dt;
  for (const k of g.corpses) k.t -= dt; for (const k of g.decals) k.t -= dt;
  for (const f of g.fx) { f.t -= dt; if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 260 * dt; f.vx *= 1 - 2 * dt; } }
  for (const n of g.nums) { n.t -= dt; n.y -= 34 * dt; }
  const alive = o => o.t > 0;
  g.walls = g.walls.filter(alive); g.corpses = g.corpses.filter(alive); g.decals = g.decals.filter(alive); g.fx = g.fx.filter(alive); g.nums = g.nums.filter(alive); g.zones = g.zones.filter(alive); g.tele = g.tele.filter(alive);
  g.foes = g.foes.filter(e => !e.dead); g.minions = g.minions.filter(m => !m.dead); g.props = g.props.filter(p => !p.dead);
}
function stepFoes(dt) {
  for (const e of g.foes) if (!e.dead) { foeStep(e, dt); if (!e.def.fly && !e.dead) collide(e, Math.min(18, e.def.r * e.size * .8)); }
}
function foeStep(e, dt) {
  const calm = g.over === 'lose'; {
    e.flash -= dt; e.orbCd -= dt; e.slow -= dt; e.fear -= dt; e.frz -= dt;
    if (e.burn > 0) { e.burn -= dt; if ((e.burnT -= dt) <= 0) { e.burnT = .5; hurt(e, e.burnD * .5, { quiet: 1 }); spark(e.x, e.y - 20, 1, '#ff8a2b', 60); if (e.dead) return; } }
    e.x += e.kx * dt; e.y += e.ky * dt; const f = Math.exp(-6 * dt); e.kx *= f; e.ky *= f;
    if (e.frz > 0 || e.zz) return;
    if ((e.reT -= dt) <= 0 || !e.tgt || e.tgt.dead) { e.reT = rnd(.3, .5); e.tgt = foeTarget(e); e.los = e.def.fly || clearWay(e.x, e.y, e.tgt.x, e.tgt.y, 9); }
    const t = e.tgt, dx = t.x - e.x, dy = t.y - e.y, d = hyp(dx, dy) || 1, reach = e.def.r * e.size + (t.r || 13) + 3;
    let sp = e.def.spd * (e.slow > 0 ? .4 : 1) * (e.elite ? .85 : 1), mx = dx / d, my = dy / d;
    if (!e.los) { const a = chaseDir(e.x, e.y); mx = Math.cos(a); my = Math.sin(a); }
    if (e.fear > 0) { mx = -mx; my = -my; sp *= 1.3; }
    else if (calm) sp = 0;
    else if (e.def.boss) { if ((e.los || e.dash > 0 || e.wind > 0) && bossAct(e, dt, t, d)) return; if (d < reach) sp = 0; }
    else if (e.def.ai === 'shoot') { if (e.los && d < e.def.range) { sp = d < e.def.range * .5 ? -sp * .6 : 0; if ((e.cd -= dt) <= 0 && d > 1) { e.cd = 2.3; const a = Math.atan2(dy - 14, dx); g.shots.push({ x: e.x, y: e.y - 18, vx: Math.cos(a) * 175, vy: Math.sin(a) * 175, d: e.dmg, r: 7, life: 2.6, spr: e.k === 'mage' ? 'orb' : 'arrow', rot: a }); } } }
    else if (e.def.ai === 'heal') { if (e.los && d < 170) sp = -sp * .5; if ((e.cd -= dt) <= 0) { e.cd = 2.6; ring(e.x, e.y, 100, '#9be08a', .4, 5); for (const q of near(e.x, e.y, 100)) if (q !== e && !q.def.boss) q.hp = Math.min(q.max, q.hp + q.max * (q.elite ? .05 : .22)); } }
    else if (e.def.ai === 'charge') {
      if (e.dash > 0) { e.dash -= dt; mx = Math.cos(e.da); my = Math.sin(e.da); sp = 270; }
      else if (e.wind > 0) { e.wind -= dt; sp = 0; if (e.wind <= 0) { e.dash = .55; e.da = Math.atan2(dy, dx); } }
      else if (e.los && d < 190 && d > 70 && (e.cd2 = (e.cd2 ?? rnd(2)) - dt) <= 0) { e.cd2 = 4.5; e.wind = .6; }
    }
    e.x += mx * sp * dt; e.y += my * sp * dt; e.walk += dt * Math.abs(sp) * .12; if (Math.abs(mx) > .1) e.face = (e.fear > 0 ? mx : dx) > 0 ? 1 : -1;
    e.cd -= e.def.ai === 'shoot' || e.def.ai === 'heal' ? 0 : dt;
    if (!calm && e.fear <= 0 && d < reach && (e.mel = (e.mel ?? 0) - dt) <= 0) { e.mel = .85; e.hop = .18; hitUnit(t, e.dmg); }
    e.hop = (e.hop || 0) - dt;
    // 서로 밀어내기
    if (!e.def.boss) { const gx = e.x / CELL | 0, gy = e.y / CELL | 0; for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) { const a = grid.get((gx + i) * 1000 + gy + k); if (a) for (const o of a) if (o !== e && !o.zz) { const ax = e.x - o.x, ay = e.y - o.y, R = (e.def.r + o.def.r) * .82, q = ax * ax + ay * ay; if (q < R * R && q > .01) { const s = Math.sqrt(q), m = (R - s) * .22; e.x += ax / s * m; e.y += ay / s * m; } } } }
    if (!e.def.fly) { for (const w of g.walls) if (e.def.boss) { if (hyp(e.x - w.x, e.y - w.y) < w.r + e.def.r) w.t -= dt * 5; } else push(e, w.x, w.y, w.r * .7); if (!e.def.boss) for (const o of g.things) if (!o.dead) push(e, o.x, o.y - 14, o.r * .85); }
  }
}
function foeTarget(e) {
  const c = g.c; let b = c, m = hyp(c.x - e.x, c.y - e.y);
  for (const k of g.minions) { if (k.dead) continue; const d = hyp(k.x - e.x, k.y - e.y); if (k.taunt && d < k.taunt) return k; if (d < 115 && d < m * .8) { m = d; b = k; } }
  return b;
}
function bossAct(e, dt, t, d) {
  const c = g.c;
  if (e.dash > 0) { e.dash -= dt; e.x += Math.cos(e.da) * 430 * dt; e.y += Math.sin(e.da) * 430 * dt; for (const p of g.props) if (!p.dead && hyp(p.x - e.x, p.y - e.y) < 46) smash(p); e.walk += dt * 30; if (hyp(c.x - e.x, c.y - e.y) < e.def.r + 24) { hurtCult(e.dmg * 1.5); shoveMe(e.x, e.y, 260); } for (const m of g.minions) if (hyp(m.x - e.x, m.y - e.y) < e.def.r + 18) hitUnit(m, e.dmg * 4 * dt); return true; }
  if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { e.dash = .62; sfx('boom'); } return true; }
  if ((e.patT -= dt) > 0) return false;
  e.patT = e.hp < e.max * .4 ? 2.3 : 3.3; const k = e.def.pat[e.pi++ % e.def.pat.length];
  if (k === 'charge') { e.wind = .85; e.da = Math.atan2(c.y - e.y, c.x - e.x); e.face = c.x > e.x ? 1 : -1; return true; }
  if (k === 'slam') g.tele.push({ x: c.x, y: c.y, r: 92, t: 1.25, m: 1.25, d: e.dmg * 1.9 });
  if (k === 'rain') for (let i = 0; i < 6; i++) g.tele.push({ x: c.x + (i ? rnd(-170, 170) : 0), y: c.y + (i ? rnd(-170, 170) : 0), r: 56, t: 1.1 + i * .16, m: 1.1 + i * .16, d: e.dmg * 1.4 });
  if (k === 'volley') { const a0 = rnd(TAU); for (let i = 0; i < 14; i++) { const a = a0 + i * TAU / 14; g.shots.push({ x: e.x, y: e.y - 30, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, d: e.dmg * .8, r: 8, life: 3.6, spr: 'orb', rot: a }); } }
  if (k === 'summon') for (let i = 0; i < 5; i++) { const a = i * TAU / 5; const [x, y] = snap(e.x + Math.cos(a) * 60, e.y + Math.sin(a) * 60); addFoe(foeKind(1), x, y); g.total++; }
  return false;
}
function minionDie(m) { m.dead = true; spark(m.x, m.y - 14, 8, BONE, 110); if (B('pop') && !m.bomb) { boomFx(m.x, m.y, 58); blast(m.x, m.y, 58, (10 + 9 * B('pop')) * m.p, { kb: 120 }); } }
function stepMinions(dt) {
  const c = g.c, born = [];
  for (const m of g.minions) {
    m.flash -= dt; m.born -= dt; m.life -= dt; m.hop = (m.hop || 0) - dt;
    if (m.life <= 0 || m.hp <= 0) { minionDie(m); continue; }
    if (m.open && (m.sp -= dt) <= 0) { m.sp = 1.7; const k = rnd() < .4 ? 'hound' : 'imp', o = KIT[k], h = o.hp * m.p; born.push({ ...m, open: 0, slam: 0, k, ...o, hp: h, max: h, d: o.d * m.p, y: m.y + 26, x: m.x + rnd(-14, 14), life: 13, born: .35, cd: .3, rate: o.rate }); ring(m.x, m.y - 30, 46, '#ff8a2b', .3); }
    if (m.spd === 0) continue;
    const ral = g.rally, R = ral && hyp(ral.x - m.x, ral.y - m.y) < 700 ? ral : null, sp = m.spd * (R ? 1.45 : 1); m.cd -= dt * (R ? 1.6 : 1);
    if (m.raise && (m.sp -= dt) <= 0) { m.sp = 2; const i = g.corpses.findIndex(q => hyp(q.x - m.x, q.y - m.y) < 270); if (i >= 0 && g.minions.length + born.length < MAX_MINIONS) { const q = g.corpses.splice(i, 1)[0], h = 50 * m.p; g.raised++; ring(q.x, q.y, 34, '#7fd08a', .4); born.push({ ...KIT.skel, k: 'skel', x: q.x, y: q.y, r: 13, range: 30, rate: .7, hp: h, max: h, d: 9 * m.p, p: m.p, life: 20, cd: .3, sp: 1, kx: 0, ky: 0, face: 1, walk: 0, flash: 0, born: .35 }); } }
    if (m.brood && (m.sp -= dt) <= 0) { m.sp = 4.5; const o = KIT.spiderling, h = o.hp * m.p; for (const u of [-1, 1]) if (g.minions.length + born.length < MAX_MINIONS) born.push({ ...m, brood: 0, k: 'spiderling', ...o, hp: h, max: h, d: o.d * m.p, x: m.x + u * 16, born: .35 }); }
    // 표적: 깃발이 있으면 깃발 주변, 없으면 눈에 보이는 가까운 적. 자는 적은 광신이가 다가갈 때까지 두고 본다
    if ((m.reT = (m.reT ?? 0) - dt) <= 0 || (m.tg && m.tg.dead)) {
      m.reT = rnd(.2, .35); const O = R || m, rad = R ? areaOf('rally') + 40 : Math.max(300, m.range + 40); let b = null, q = 1e9;
      for (const e of g.foes) { if (e.dead) continue; const d = hyp(e.x - O.x, e.y - O.y); if (d > rad || (e.zz && !R && d2(e, c) > 300 ** 2)) continue; const w = hyp(e.x - m.x, e.y - m.y); if (w < q && (m.fly || seen(e, m.x, m.y))) { q = w; b = e; } }
      if (!b) for (const o of g.things) if (!o.dead && (o.goal || R) && hyp(o.x - O.x, o.y - O.y) < 240 && (m.fly || los(m.x, m.y, o.x, o.y + 34))) b = o; m.tg = b;
    }
    const t = m.tg; let gx = R ? R.x : c.x, gy = R ? R.y : c.y, stop = R ? 40 : 62, a = null; const far = hyp(m.x - c.x, m.y - c.y);
    if (t && (R || far < 460)) { gx = t.x; gy = t.y; stop = t.def ? m.range + t.def.r * t.size * .8 : t.r + m.range * .8; }
    else if (!R && far > 900) { [m.x, m.y] = snap(c.x + rnd(-40, 40), c.y + rnd(-40, 40)); m.born = .35; continue; }
    const dx = gx - m.x, dy = gy - m.y, d = hyp(dx, dy) || 1, atk = t && (gx === t.x) && d <= stop;
    if (Math.abs(dx) > 4) m.face = dx > 0 ? 1 : -1;
    if (d > stop) { a = m.fly || clearWay(m.x, m.y, gx, gy, 8) || t ? Math.atan2(dy, dx) : chaseDir(m.x, m.y); m.x += Math.cos(a) * sp * dt; m.y += Math.sin(a) * sp * dt; m.walk += dt * sp * .12; }
    else if (atk && m.cd <= 0) {
      m.cd = m.rate; m.hop = .18; const ref = { kb: 60, x: m.x, y: m.y, card: 1, by: m };
      if (m.bomb) { m.dead = true; boomFx(m.x, m.y, m.bomb); blast(m.x, m.y, m.bomb, m.d, { fire: 1 }); sfx('boom'); continue; }
      if (m.breath) { boomFx(t.x, t.y, m.breath); g.fx.push({ k: 'jet', x: m.x + m.face * 58, y: m.y - 90, x2: t.x, y2: t.y - 10, t: .3, m: .3 }); blast(t.x, t.y, m.breath, m.d, { fire: 1, kb: 90 }); for (const e of near(t.x, t.y, m.breath)) { e.burn = 2; e.burnD = m.d * .25; } sfx('boom'); }
      else if (m.shoot) fire(m.x, m.y - 24, Math.atan2(t.y - 14 - m.y + 24, dx), m.shoot === 'arrow' ? 430 : 300, m.d, { spr: m.shoot, pierce: m.pierce, card: 1, life: 1.2, r: m.pierce ? 13 : 9, burn: m.burn, by: m });
      else if (m.slam) { ring(m.exec ? m.x : t.x, m.exec ? m.y : t.y, m.slam, m.exec ? BONE : '#8a808a', .3, 8); if (!m.exec) shake(3); for (const e of near(m.exec ? m.x : t.x, m.exec ? m.y : t.y, m.slam)) { hurt(e, m.d, { ...ref, kb: m.exec ? 60 : 220 }); if (m.exec && !e.dead && !e.def.boss && e.hp < e.max * m.exec) { num(e.x, e.y - 50, '처형', '#ff6a4a', 18); hurt(e, e.hp + 1, { quiet: 1 }); } } if (!t.def) hurtThing(t, m.d, 1); }
      else if (t.def) { hurt(t, m.d, ref); if (m.web) t.slow = 1.2; if (m.drain && c.hp > 0) heal(c, m.d * m.drain); } else hurtThing(t, m.d, 1);
    }
    for (const o of g.minions) if (o !== m && d2(o, m) < 480) { const a = Math.atan2(m.y - o.y, m.x - o.x + .01); m.x += Math.cos(a) * 24 * dt; m.y += Math.sin(a) * 24 * dt; }
    if (!m.fly) { for (const o of g.things) if (!o.dead) push(m, o.x, o.y - 14, o.r * .85); collide(m, Math.min(15, m.r)); }
  }
  g.minions.push(...born);
}
function stepShots(dt) {
  for (const b of g.bolts) {
    b.life -= dt;
    if (b.home) { const t = nearest(b.x, b.y, 280, b.hit); if (t) { const a = Math.atan2(t.y - 12 - b.y, t.x - b.x), s = 250; b.vx += (Math.cos(a) * s - b.vx) * dt * 5; b.vy += (Math.sin(a) * s - b.vy) * dt * 5; } }
    b.x += b.vx * dt; b.y += b.vy * dt; if (!b.home && solid(b.x, b.y + 16)) { b.life = 0; spark(b.x, b.y, 2, BONE, 70); continue; }
    for (const p of g.props) if (!p.dead && Math.abs(p.x - b.x) < 13 && Math.abs(p.y - 12 - b.y) < 13) smash(p);
    for (const e of g.foes) { if (e.dead || (b.hit && b.hit.has(e))) continue; const R = b.r + e.def.r * e.size; if ((e.x - b.x) ** 2 + (e.y - 12 * e.size - b.y) ** 2 < R * R) { hurt(e, b.d, { kb: 70, x: b.x - b.vx * .1, y: b.y - b.vy * .1, card: b.card, by: b.by }); if (b.burn) { e.burn = 2; e.burnD = b.d * .4; } if (b.pierce) (b.hit ??= new Set()).add(e); else { b.life = 0; spark(b.x, b.y, 3, BLOOD, 90); break; } } }
    if (b.life > 0) for (const o of g.things) if (!o.dead && hyp(o.x - b.x, o.y - 26 - b.y) < o.r) { hurtThing(o, b.d, b.card); b.life = 0; spark(b.x, b.y, 3, BLOOD, 90); break; }
  }
  g.bolts = g.bolts.filter(b => b.life > 0);
  const c = g.c;
  for (const s of g.shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (solid(s.x, s.y + 16)) { s.life = 0; continue; }
    if (!g.over && hyp(c.x - s.x, c.y - 18 - s.y) < s.r + 13) { hurtCult(s.d); s.life = 0; continue; }
    for (const m of g.minions) if (hyp(m.x - s.x, m.y - 16 - s.y) < s.r + m.r) { hitUnit(m, s.d); s.life = 0; break; }
    for (const w of g.walls) if (hyp(w.x - s.x, w.y - 16 - s.y) < s.r + 18) s.life = 0;
  }
  g.shots = g.shots.filter(s => s.life > 0);
}
function stepZones(dt) {
  for (const z of g.zones) {
    z.t -= dt; const tk = (z.tick -= dt) <= 0;
    if (z.k === 'vine') { if (tk) z.tick = .4; for (const e of near(z.x, z.y, z.r)) if (!e.def.fly) { e.slow = .25; if (tk) hurt(e, z.d, { card: 1 }); } }
    if (z.k === 'poison' && tk) { z.tick = .5; for (const e of near(z.x, z.y, z.r)) hurt(e, z.d, { card: 1 }); }
    if (z.k === 'hole') { for (const e of near(z.x, z.y, z.r)) { const d = hyp(z.x - e.x, z.y - e.y) || 1, p = (e.def.boss ? 14 : 210) * dt * Math.min(1, d / 18); e.x += (z.x - e.x) / d * p; e.y += (z.y - e.y) / d * p; e.slow = .2; } if (tk) { z.tick = .3; for (const e of near(z.x, z.y, z.r * .6)) hurt(e, z.d, { quiet: 1 }); } }
    if (z.k === 'tent') { for (const a of z.arms) a.hit -= dt; if (tk) { z.tick = .28; const l = near(z.x, z.y, z.r); let t = l.length ? pick(l) : null; const arm = pick(z.arms); if (!t) { t = g.things.find(o => !o.dead && hyp(o.x - z.x, o.y - z.y) < z.r + 30); if (t) { arm.hit = .25; hurtThing(t, z.d, 1); } } else { arm.hit = .25; arm.dir = t.x > arm.x ? 1 : -1; ring(t.x, t.y, 34, '#c95f8a', .22, 5); for (const e of near(t.x, t.y, 34)) hurt(e, z.d, { kb: 120, x: arm.x, y: arm.y, card: 1 }); } } }
  }
}
function stepTele(dt) {
  for (const q of g.tele) if ((q.t -= dt) <= 0) { ring(q.x, q.y, q.r, BLOOD, .3, 12); spark(q.x, q.y, 12, '#5a4644', 200, 5); shake(6); sfx('boom'); if (inMe(q.x, q.y, q.r - 8)) { hurtCult(q.d); shoveMe(q.x, q.y, 180); } for (const m of g.minions) if (hyp(m.x - q.x, m.y - q.y) < q.r) hitUnit(m, q.d); }
}
function stepDrops(dt) {
  const c = g.c, R = magnet();
  for (const d of g.drops) {
    if (!d.t && solid(d.x, d.y)) [d.x, d.y] = snap(d.x, d.y); d.t += dt; const q = hyp(c.x - d.x, c.y - 10 - d.y);
    if (d.pull || (q < R && c.hp > 0 && (d.k !== 'meat' || c.hp < maxHp())) || g.over === 'win') { d.pull = (d.pull || 120) + 700 * dt; d.x += (c.x - d.x) / q * d.pull * dt; d.y += (c.y - 10 - d.y) / q * d.pull * dt; }
    if (q < 20 && c.hp > 0) { d.done = 1; if (d.k === 'coin') { const v = Math.max(1, Math.round(d.v * c.base.luk)); g.gold += v; sfx('coin'); } else if (d.k === 'meat') heal(c, maxHp() * .3); else { g.xp += d.v * 1.5; sfx('gem'); while (g.xp >= g.need) { g.xp -= g.need; g.lv++; g.need = Math.round(6 + g.lv * 3); g.pending++; } } }
  }
  g.drops = g.drops.filter(d => !d.done);
}
function blessChoices() { const l = Object.keys(BLESS).filter(k => B(k) < BLESS[k].max), out = []; while (out.length < 3 && l.length) out.push(l.splice(Math.floor(rnd(l.length)), 1)[0]); return out; }
function takeBless(k) { const m = maxHp(); g.b[k] = B(k) + 1; if (k === 'hp') g.c.hp += maxHp() - m; g.pending--; }
function rewards() {
  const win = g.over === 'win', p = progress();
  return { win, souls: Math.round((20 + 60 * p + Math.min(g.kills, 250) * .5 + (win ? 90 : 0)) * g.rew), gold: Math.round(g.gold + g.smashed * .5 * g.rew + (win ? 160 : 20) * g.rew) };
}

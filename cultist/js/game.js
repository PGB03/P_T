'use strict';
// ───────── 전투. step(dt)은 화면과 무관해서 테스트에서 단독으로 돌릴 수 있습니다. ─────────
const MAP = 1900, CELL = 56, MAX_FOES = 130;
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
  g = {
    st, stage, threat, t: 0, over: null, endT: 0, paused: false,
    hpM: st.hp * tm, dmgM: st.dmg * Math.pow(1.13, threat), rew: st.rew * (1 + .25 * threat),
    foes: [], bolts: [], shots: [], zones: [], minions: [], walls: [], drops: [], fx: [], nums: [], later: [], tele: [], corpses: [], decals: [], things: [], deco: [], paths: [],
    b: {}, lv: 1, xp: 0, need: 6, gold: 0, kills: 0, falls: 0, dumbs: 0, casts: 0, broken: 0, pending: 0,
    spawnT: 1.5, eliteT: 75, boss: null, bossWait: 0, shake: 0, cards: S.cards, sex: S.sex,
    cam: { x: MAP / 2, y: MAP / 2 }, view: { w: 480, h: 900 },
    hand: [], queue: [], msg: null, cardP: 1,
  };
  g.c = { x: MAP / 2, y: MAP / 2, r: 13, base: v, hp: v.hp, vx: 0, vy: 0, kx: 0, ky: 0, face: 1, think: 0, dir: null, atkT: .5, inv: 0, walk: 0, dumb: null, dumbT: 6, whip: 0, shield: 0, shieldT: 0, batT: 1, thunT: 1, auraT: 0, orbA: 0, say: null, sayT: 0, lowT: 0, stuck: 0, flash: 0 };
  // 습격 목표 배치: 마을 중앙을 비운 고리 두 개
  const N = 7 + Math.min(2, stage >> 1);
  for (let i = 0; i < N; i++) {
    const inner = i < 3, a = inner ? i * TAU / 3 + rnd(.5) : (i - 3) * TAU / (N - 3) + rnd(.35) + .5, r = inner ? rnd(300, 370) : rnd(600, 730);
    const hp = Math.round(100 * g.hpM * (inner ? .8 : 1.1));
    g.things.push({ k: st.things[i % st.things.length], x: MAP / 2 + Math.cos(a) * r, y: MAP / 2 + Math.sin(a) * r, r: 44, hp, max: hp, flash: 0, dead: false });
  }
  for (const o of g.things) g.paths.push([MAP / 2, MAP / 2, (MAP / 2 + o.x) / 2 + rnd(-70, 70), (MAP / 2 + o.y) / 2 + rnd(-70, 70), o.x, o.y]);
  for (let i = 0; i < 110; i++) { const p = { k: st.deco, x: rnd(20, MAP - 20), y: rnd(20, MAP - 20), s: rnd(.8, 1.25) }; if (!g.things.some(o => d2(o, p) < 9000) && hyp(p.x - MAP / 2, p.y - MAP / 2) > 90) g.deco.push(p); }
  g.queue = S.deck.slice().sort(() => Math.random() - .5);
  for (let i = 0; i < HAND; i++) g.hand.push({ id: g.queue.shift(), t: 0, need: 0, ready: false });
  g.hand.forEach((h, i) => { h.need = CARDS[h.id].need; h.t = h.need * (i < 2 ? 1 : .55 - i * .06); h.ready = h.t >= h.need; });
  speak('start'); return g;
}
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
  if (e.frz > 0) d *= 1.4;
  e.hp -= d; e.flash = .1;
  if (o.kb) { const a = Math.atan2(e.y - o.y, e.x - o.x), k = o.kb * (e.def.boss ? .08 : 1) * (e.elite ? .5 : 1) / (e.def.r / 13); e.kx += Math.cos(a) * k; e.ky += Math.sin(a) * k; }
  if (d >= 1 && !o.quiet) num(e.x, e.y - e.def.r * 2.6, Math.round(d), o.card ? SULFUR : BONE, clamp(11 + Math.sqrt(d) * .7, 12, 26));
  if (e.hp <= 0) kill(e);
}
function kill(e) {
  e.dead = true; g.kills++;
  g.corpses.push({ x: e.x, y: e.y, t: 9, hp: e.max }); if (g.corpses.length > 60) g.corpses.shift();
  spark(e.x, e.y - 14, 6, '#b3141f', 130, 3.4); sfx('hit');
  const D = (k, v) => g.drops.push({ k, v, x: e.x + rnd(-10, 10), y: e.y + rnd(-10, 10), t: 0 });
  D(e.def.xp >= 3 || e.elite ? 'gem2' : 'gem', e.def.xp * (e.elite ? 6 : 1));
  if (rnd() < .09 || e.elite) D('coin', Math.ceil((e.elite ? 12 : 3) * g.rew));
  if (rnd() < .008 || e.elite) D('meat', 1);
  if (g.drops.length > 260) g.drops.splice(0, 20);
  if (B('vamp')) heal(g.c, B('vamp') * .35, true);
  if (e.def.boss && !g.over) { g.boss = null; g.over = 'win'; g.endT = 2.6; shake(16); sfx('boom'); for (let i = 0; i < 8; i++) later(i * .18, () => { spark(e.x + rnd(-40, 40), e.y - rnd(60), 16, pick([SULFUR, BLOOD, BONE]), 240, 5, .8); ring(e.x + rnd(-40, 40), e.y - rnd(60), 60, SULFUR); }); speak('win', true); }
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
  if (g.broken === g.things.length) { g.bossWait = 3; g.msg = { t: 3, a: '모조리 불탔다', b: '…누군가 화가 많이 났다' }; }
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
function hitUnit(u, d) { if (u === g.c) return hurtCult(d); u.hp -= d; u.flash = .1; if (u.hp <= 0) u.dead = true; }

// ───────── 공간 격자 ─────────
let grid = new Map();
function regrid() { grid.clear(); for (const e of g.foes) { const k = (e.x / CELL | 0) * 1000 + (e.y / CELL | 0); const a = grid.get(k); a ? a.push(e) : grid.set(k, [e]); } }
function near(x, y, r) { const out = []; for (const e of g.foes) { const R = r + e.def.r * (e.size || 1) * .7; if (!e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 < R * R) out.push(e); } return out; }
function nearest(x, y, r, skip) { let b = null, m = r * r; for (const e of g.foes) { if (e.dead || (skip && skip.has(e))) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < m) { m = d; b = e; } } return b; }

function blast(x, y, r, d, o = {}) {
  for (const e of near(x, y, r)) hurt(e, d, { kb: o.kb ?? 180, x, y, card: 1 });
  for (const t of g.things) if (!t.dead && hyp(t.x - x, t.y - 22 - y) < r + 38) hurtThing(t, d * (o.thing ?? 1), 1);
  if (o.fire) for (const z of g.zones) if ((z.k === 'vine' || z.k === 'poison') && z.t > 0 && hyp(z.x - x, z.y - y) < r + z.r * .8) { // 연계
    z.t = 0; num(z.x, z.y - 40, '연계 폭발!', '#ff9a3a', 20); later(.12, () => { boomFx(z.x, z.y, z.r); blast(z.x, z.y, z.r * 1.1, z.d * 5, { fire: 1 }); });
  }
}
function boomFx(x, y, r) { ring(x, y, r, '#ff8a2b', .35, 12); g.fx.push({ k: 'ball', x, y, r, t: .28, m: .28 }); spark(x, y, 14, SULFUR, r * 2.6, 4, .5); g.decals.push({ x, y, r: r * .8, t: 14 }); if (g.decals.length > 24) g.decals.shift(); }

// ───────── 카드 ─────────
function castSlot(i, x, y) {
  const h = g.hand[i]; if (!h || !h.ready || g.over) return false;
  x = clamp(x, 0, MAP); y = clamp(y, 0, MAP);
  const id = h.id, lv = (g.cards[id] || { l: 1 }).l;
  g.cardP = cardPow(lv) * (1 + .18 * B('pow')); // 카드 위력
  CAST[id](x, y, g.cardP, areaOf(id)); g.casts++; sfx('cast');
  g.queue.push(id); h.id = g.queue.shift(); h.t = 0; h.need = CARDS[h.id].need; h.ready = false;
  return true;
}
const areaOf = id => CARDS[id].area * (1 + .1 * B('area'));
const inMe = (x, y, r) => hyp(g.c.x - x, g.c.y - y) < r + 14;
function shoveMe(x, y, k) { const c = g.c, a = d2(c, { x, y }) < 9 ? rnd(TAU) : Math.atan2(c.y - y, c.x - x); c.kx += Math.cos(a) * k; c.ky += Math.sin(a) * k; c.inv = Math.max(c.inv, .5); }
function summon(k, x, y, o) { const m = 1 + .3 * B('army'); const hp = o.hp * g.cardP * m; g.minions.push({ k, x: clamp(x, 10, MAP - 10), y: clamp(y, 10, MAP - 10), hp, max: hp, d: o.d * g.cardP * m, spd: o.spd, r: o.r || 13, range: o.range || 30, cd: rnd(.4), rate: o.rate, life: o.life, kx: 0, ky: 0, face: 1, walk: rnd(9), shoot: o.shoot, slam: o.slam, taunt: o.taunt, flash: 0, born: .35 }); spark(x, y, 8, '#8fd3c8', 110); if (g.minions.length > 34) g.minions.splice(0, 1); }
const zone = o => g.zones.push({ tick: 0, max: o.t, seed: rnd(99), ...o });

const CAST = {
  vine: (x, y, p, r) => { zone({ k: 'vine', x, y, r, t: 6, d: 6 * p }); spark(x, y, 10, '#5d8f3f', 150); },
  poison: (x, y, p, r) => zone({ k: 'poison', x, y, r, t: 8, d: 5.5 * p }),
  skel: (x, y) => { for (let i = 0; i < 3; i++) summon('skel', x + Math.cos(i * TAU / 3) * 28, y + Math.sin(i * TAU / 3) * 28, { hp: 46, d: 9, spd: 88, rate: .7, life: 16 }); },
  fire: (x, y, p, r) => { boomFx(x, y, r); blast(x, y, r, 30 * p, { fire: 1 }); for (const e of near(x, y, r)) { e.burn = 3; e.burnD = 6 * p; } shake(4); sfx('boom'); },
  heal: (x, y, p, r) => { ring(x, y, r, '#ff6a7a', .5, 10); if (inMe(x, y, r)) { heal(g.c, 32 * p); speak('heal'); } for (const m of g.minions) if (hyp(m.x - x, m.y - y) < r) heal(m, 40 * p); spark(x, y, 16, '#ff6a7a', 130); },
  slap: (x, y, p, r) => { g.fx.push({ k: 'hand', x, y, r, t: .4, m: .4 }); for (const e of near(x, y, r)) hurt(e, 11 * p, { kb: 620, x, y, card: 1 }); for (const t of g.things) if (!t.dead && hyp(t.x - x, t.y - y) < r) hurtThing(t, 20 * p, 1); if (inMe(x, y, r)) { shoveMe(x, y, 430); speak('slap', true); } shake(6); sfx('slap'); },
  whip: (x, y, p) => { const c = g.c; c.dumb = null; c.dumbT = Math.max(c.dumbT, 9); c.whip = 5 + p; c.think = 0; g.fx.push({ k: 'whip', x: c.x, y: c.y - 26, t: .3, m: .3 }); speak('whip', true); sfx('slap'); },
  wall: (x, y, p, r) => { const c = g.c, a = d2(c, { x, y }) < 100 ? 0 : Math.atan2(y - c.y, x - c.x); const n = Math.round(r * 2 / 28); for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2) * 28, b = -Math.abs(k) * .16; g.walls.push({ x: x - Math.sin(a) * k + Math.cos(a) * b, y: y + Math.cos(a) * k + Math.sin(a) * b, r: 19, t: 6.5 + p, m: .25 }); } for (const e of near(x, y, r * .5)) hurt(e, 14 * p, { kb: 260, x: c.x, y: c.y, card: 1 }); },
  fear: (x, y, p, r) => { ring(x, y, r, BONE, .5, 6); g.fx.push({ k: 'eye', x, y, t: .7, m: .7 }); for (const e of near(x, y, r)) { hurt(e, 9 * p, { kb: 0, x, y, card: 1 }); e.fear = 3 * (e.def.boss ? .2 : 1); } },
  bolt: (x, y, p) => { let px = x, py = y - 420, cur = nearest(x, y, 130); const seen = new Set(); if (!cur) { zap(px, py, x, y); blast(x, y, 40, 30 * p); } for (let i = 0; cur && i < 8; i++) { zap(px, py, cur.x, cur.y - 14); seen.add(cur); px = cur.x; py = cur.y - 14; hurt(cur, 34 * p * (1 - i * .05), { kb: 60, x: px, y: py, card: 1 }); cur = nearest(px, py, 135, seen); } for (const t of g.things) if (!t.dead && hyp(t.x - x, t.y - y) < 80) hurtThing(t, 40 * p, 1); shake(5); sfx('zap'); },
  hound: (x, y) => { for (const s of [-1, 1]) summon('hound', x + s * 18, y, { hp: 70, d: 13, spd: 168, rate: .45, life: 15 }); },
  blink: (x, y, p) => { const c = g.c; boomFx(c.x, c.y, 85); blast(c.x, c.y, 85, 26 * p); c.x = clamp(x, 20, MAP - 20); c.y = clamp(y, 20, MAP - 20); c.kx = c.ky = 0; c.inv = 1; c.think = .3; c.dir = null; ring(c.x, c.y, 45, '#33475a', .4); speak('blink', true); },
  doll: (x, y, p) => { g.minions = g.minions.filter(m => m.k !== 'doll'); summon('doll', x, y, { hp: 150, d: 0, spd: 0, rate: 9, life: 9, taunt: areaOf('doll') }); },
  frost: (x, y, p, r) => { ring(x, y, r, '#9fe3f5', .5, 14); for (const e of near(x, y, r)) { hurt(e, 16 * p, { kb: 0, x, y, card: 1 }); e.frz = 3 * (e.def.boss ? .3 : 1); } spark(x, y, 24, '#d5f5ff', r * 2, 4); zone({ k: 'frost', x, y, r, t: 3, d: 0 }); sfx('zap'); },
  hole: (x, y, p, r) => zone({ k: 'hole', x, y, r, t: 3.6, d: 8 * p }),
  corpse: (x, y, p, r) => { const cs = g.corpses.filter(k => hyp(k.x - x, k.y - y) < r); g.corpses = g.corpses.filter(k => !cs.includes(k)); if (!cs.length) { num(x, y, '시체가 없다', BONE, 16); blast(x, y, 60, 14 * p); return; } cs.slice(0, 16).forEach((k, i) => later(i * .05, () => { boomFx(k.x, k.y, 62); blast(k.x, k.y, 62, 20 * p + Math.min(k.hp, 80 * p) * .3, { kb: 120, fire: 1 }); sfx('boom'); })); },
  shield: (x, y, p) => { g.c.shield = 60 * p; g.c.shieldT = 8; ring(g.c.x, g.c.y - 20, 50, BLOOD); },
  golem: (x, y) => { summon('golem', x, y, { hp: 330, d: 24, spd: 46, r: 24, range: 46, rate: 1.3, life: 26, slam: 80 }); shake(5); },
  meteor: (x, y, p, r) => { g.fx.push({ k: 'meteor', x, y, r, t: .95, m: .95 }); later(.95, () => { boomFx(x, y, r); boomFx(x, y, r * .6); blast(x, y, r, 190 * p, { fire: 1, kb: 420, thing: 1.6 }); if (inMe(x, y, r)) { shoveMe(x, y, 460); speak('meteor', true); } spark(x, y, 34, '#ff8a2b', 380, 6, .9); shake(16); sfx('boom'); }); },
  tent: (x, y, p, r) => zone({ k: 'tent', x, y, r, t: 7, d: 30 * p, arms: Array.from({ length: 5 }, (_, i) => ({ x: x + Math.cos(i * TAU / 5) * r * .55 * (i % 2 ? 1 : .6), y: y + Math.sin(i * TAU / 5) * r * .5, hit: 0, s: rnd(9) })) }),
  lich: (x, y) => { summon('lich', x, y, { hp: 180, d: 20, spd: 60, range: 280, rate: .6, life: 18, shoot: 1 }); shake(5); },
  doom: (x, y, p) => { const v = g.view; g.fx.push({ k: 'flash', t: .4, m: .4 }); ring(g.cam.x, g.cam.y, Math.max(v.w, v.h) * .7, BLOOD, .7, 26); for (const e of g.foes) if (Math.abs(e.x - g.cam.x) < v.w / 2 + 30 && Math.abs(e.y - g.cam.y) < v.h / 2 + 30) { hurt(e, 95 * p, { kb: 0, x, y, card: 1 }); e.frz = Math.max(e.frz, e.def.boss ? .3 : 1); } shake(14); sfx('horn'); },
};
function zap(x1, y1, x2, y2) { const pts = [x1, y1]; for (let i = 1; i < 6; i++) pts.push(x1 + (x2 - x1) * i / 6 + rnd(-14, 14), y1 + (y2 - y1) * i / 6 + rnd(-8, 8)); pts.push(x2, y2); g.fx.push({ k: 'zap', pts, t: .22, m: .22 }); spark(x2, y2, 5, SULFUR, 140); }

// ───────── 적 등장 ─────────
function addFoe(k, x, y, o = {}) {
  const def = FOES[k], hp = def.hp * g.hpM * (1 + g.t / 210) * (o.elite ? 7 : 1);
  const e = { k, def, x, y, hp, max: hp, dmg: def.dmg * g.dmgM * (1 + g.t / 480) * (o.elite ? 1.5 : 1), size: (def.size || 1) * (o.elite ? 1.5 : 1), elite: o.elite, kx: 0, ky: 0, cd: rnd(.6), aim: 0, tgt: null, reT: rnd(.4), slow: 0, fear: 0, frz: 0, burn: 0, burnD: 0, burnT: 0, orbCd: 0, flash: 0, face: 1, walk: rnd(9), dash: 0, wind: 0, dead: false, patT: 2.5, pi: 0 };
  g.foes.push(e); return e;
}
function edgePoint() { const { w, h } = g.view, c = g.cam; for (let i = 0; i < 12; i++) { const a = rnd(TAU), R = hyp(w, h) / 2 + 40; const x = c.x + clamp(Math.cos(a) * R, -w / 2 - 36, w / 2 + 36), y = c.y + clamp(Math.sin(a) * R, -h / 2 - 36, h / 2 + 60); if (x > -60 && y > -60 && x < MAP + 60 && y < MAP + 60) return [x, y]; } return [c.x + w / 2 + 40, c.y]; }
function spawner(dt) {
  if (g.over) return;
  if (g.bossWait > 0 && (g.bossWait -= dt) <= 0) {
    const [x, y] = edgePoint(); g.boss = addFoe(g.st.boss, clamp(x, 40, MAP - 40), clamp(y, 40, MAP - 40)); g.boss.max = g.boss.hp = g.boss.def.hp * g.hpM * (1 + g.t / 420);
    g.msg = { t: 3, a: g.boss.def.n, b: '저것만 치우면 끝이다' }; speak('boss', true); sfx('horn'); shake(8);
  }
  if ((g.eliteT -= dt) <= 0) { g.eliteT = 55; const list = g.st.foes.filter(f => f[1] <= g.t), f = pick(list); const [x, y] = edgePoint(); addFoe(f[0], x, y, { elite: 1 }); }
  if ((g.spawnT -= dt) > 0) return;
  const k = Math.min(1, g.t / 240);
  g.spawnT = (1.45 - .7 * k) * (g.boss ? 1.7 : 1);
  if (g.foes.length > MAX_FOES) return;
  const n = 1 + Math.floor(rnd(1.2) + g.t / 95 + g.threat * .1), list = g.st.foes.filter(f => f[1] <= g.t), f = weighted(list, f => f[2]), [x, y] = edgePoint();
  for (let i = 0; i < n; i++) addFoe((i % 2 ? weighted(list, f => f[2]) : f)[0], x + rnd(-34, 34), y + rnd(-34, 34));
}

// ───────── 광신이의 뇌 ─────────
function cultBrain(dt) {
  const c = g.c, j = wis();
  c.lowT -= dt; c.whip = Math.max(0, c.whip - dt); c.inv -= dt; c.flash -= dt; c.sayT -= dt;
  if (c.shieldT > 0 && (c.shieldT -= dt) <= 0 && c.shield > 0) popShield();
  // 바보짓
  if (c.dumb) { if ((c.dumb.t -= dt) <= 0) { c.dumb = null; c.think = 0; } }
  else if (c.whip <= 0 && (c.dumbT -= dt) <= 0) {
    const crowd = near(c.x, c.y, 110).length, ks = Object.keys(DUMB), k = weighted(ks, k => DUMB[k].w * (k === 'panic' ? (crowd > 3 ? 2 : 0) : 1));
    c.dumb = { k, t: DUMB[k].t * (1 - j * .35), a: rnd(TAU) }; c.dumbT = rnd(7, 12) * (1 + j * 3.2); g.dumbs++; if (k === 'trip') g.falls++;
    speak('', false); c.say = pick(DUMB[k].say); c.sayT = 2.2; c.think = 0; sfx('dumb');
    if (k === 'shiny') { const ds = g.drops.filter(d => d2(d, c) > 14000); c.dumb.goal = ds.length ? pick(ds) : { x: clamp(c.x + rnd(-300, 300), 60, MAP - 60), y: clamp(c.y + rnd(-300, 300), 60, MAP - 60) }; }
    if (k === 'brave') c.dumb.goal = nearest(c.x, c.y, 600);
  }
  // 이동 판단
  let sp = spdOf(), dir = c.dir;
  const dk = c.dumb && c.dumb.k;
  if (dk === 'trip' || dk === 'pray') { dir = null; }
  else if (dk === 'shiny' || dk === 'brave') { const t = c.dumb.goal && !c.dumb.goal.dead ? c.dumb.goal : null; dir = t && d2(t, c) > 300 ? Math.atan2(t.y - c.y, t.x - c.x) : null; sp *= 1.1; }
  else if (dk === 'panic') { if (rnd() < dt * 4) c.dumb.a = rnd(TAU); dir = c.dumb.a; sp *= 1.35; }
  else if ((c.think -= dt) <= 0) { c.think = .55 - .4 * j; dir = c.dir = decide(j); }
  c.moving = dir !== null;
  if (dir !== null) { c.vx += (Math.cos(dir) * sp - c.vx) * Math.min(1, dt * 10); c.vy += (Math.sin(dir) * sp - c.vy) * Math.min(1, dt * 10); c.walk += dt * sp * .1; }
  else { c.vx *= 1 - Math.min(1, dt * 12); c.vy *= 1 - Math.min(1, dt * 12); }
  c.x += (c.vx + c.kx) * dt; c.y += (c.vy + c.ky) * dt; const f = Math.exp(-5 * dt); c.kx *= f; c.ky *= f;
  for (const o of g.things) if (!o.dead) push(c, o.x, o.y - 14, o.r);
  c.x = clamp(c.x, 24, MAP - 24); c.y = clamp(c.y, 40, MAP - 24);
  if (dk !== 'trip' && dk !== 'pray') cultAttack(dt, j);
  if (dk === 'pray') c.praying = true; else c.praying = false;
  passives(dt);
}
function push(u, x, y, r) { const dx = u.x - x, dy = u.y - y, R = r + (u.r || 13), d = hyp(dx, dy); if (d < R && d > .01) { u.x = x + dx / d * R; u.y = y + dy / d * R; return true; } }

// 16방향을 따져 가장 나아 보이는 쪽으로. 판단력이 낮으면 시야가 좁고 채점이 엉망이다.
function decide(j) {
  const c = g.c, see = 90 + 130 * j, look = 42 + 60 * j, hurtR = 1 - c.hp / maxHp();
  const near2 = g.foes.filter(e => !e.dead && d2(e, c) < (see + look) ** 2 && e.frz <= 0);
  const shots = j > .25 ? g.shots.filter(s => d2(s, c) < 150 ** 2) : [];
  const tele = g.tele.filter(() => rnd() < .15 + j);
  let goal = null, stop = 0, meat = null;
  if (hurtR > .4) { let m = 520 ** 2; for (const d of g.drops) if (d.k === 'meat' && d2(d, c) < m) { m = d2(d, c); meat = d; } }
  if (meat) goal = meat;
  else {
    let best = 1e9; for (const d of g.drops) { const q = hyp(d.x - c.x, d.y - c.y); if (q < 230 && q > magnet() * .7) { const v = q - (d.k === 'gem2' ? 60 : d.k === 'coin' ? 40 * c.base.luk : 0); if (v < best) { best = v; goal = d; } } }
    if (g.boss) { if (!goal || rnd() < .6) { goal = g.boss; stop = 175; } }
    else if (!goal || best > 150) { let m = 1e9; for (const o of g.things) if (!o.dead) { const q = d2(o, c); if (q < m) { m = q; goal = o; stop = 135; } } }
  }
  let bestA = null, bestS = -1e9;
  const gd = goal ? hyp(goal.x - c.x, goal.y - c.y) : 0, ga = goal ? Math.atan2(goal.y - c.y, goal.x - c.x) : 0;
  for (let i = -1; i < 16; i++) {
    const a = i * TAU / 16, x = i < 0 ? c.x : c.x + Math.cos(a) * look, y = i < 0 ? c.y : c.y + Math.sin(a) * look;
    let s = 0;
    if (goal) { const al = i < 0 ? 0 : Math.cos(a - ga); s += gd > stop ? al * .85 : gd < stop * .7 && goal === g.boss ? -al * .8 : (i < 0 ? .35 : 0); }
    for (const e of near2) { const d = hyp(e.x - x, e.y - y), R = see * (e.def.boss ? 1.35 : 1); if (d < R) s -= (1 - d / R) ** 2 * (1.1 + hurtR * 1.3) * (e.def.boss || e.elite ? 2.2 : 1); }
    for (const q of shots) { const px = q.x + q.vx * .3, py = q.y + q.vy * .3; if (hyp(px - x, py - y) < 38) s -= 1.2 * j; }
    for (const q of tele) if (hyp(q.x - x, q.y - y) < q.r + 16) s -= 3;
    for (const o of g.things) if (!o.dead && hyp(o.x - x, o.y - 14 - y) < o.r + 12) s -= 1.5;
    const M = 90; if (x < M || y < M || x > MAP - M || y > MAP - M) s -= 1.4;
    if (c.dir !== null && i >= 0) s += Math.cos(a - c.dir) * .16; // 갈팡질팡 방지
    s += rnd(-1, 1) * (1 - j) * .55;
    if (s > bestS) { bestS = s; bestA = i < 0 ? null : a; }
  }
  return bestA;
}
function fire(x, y, a, sp, d, o = {}) { g.bolts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, d, r: 9, life: 1.1, spr: 'curse', hit: null, ...o }); }
function cultAttack(dt, j) {
  const c = g.c; c.atkT -= dt * c.base.has * (1 + .16 * B('has')) * (c.whip > 0 ? 1.5 : 1);
  if (c.atkT > 0) return;
  let t = nearest(c.x, c.y, 265), ty = t ? t.y - 12 : 0;
  if (!t || rnd() < .35) { for (const o of g.things) if (!o.dead && d2(o, c) < 215 ** 2) { t = o; ty = o.y - 30; } }
  if (!t) { c.atkT = .1; return; }
  c.atkT = 1; c.face = t.x > c.x ? 1 : -1; c.cast = .16;
  let a = Math.atan2(ty - (c.y - 20), t.x - c.x) + rnd(-1, 1) * (1 - j) * .16;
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
  spawner(dt); regrid();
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
  g.foes = g.foes.filter(e => !e.dead); g.minions = g.minions.filter(m => !m.dead);
}
function stepFoes(dt) {
  const c = g.c, calm = g.over === 'lose';
  for (const e of g.foes) {
    if (e.dead) continue;
    e.flash -= dt; e.orbCd -= dt; e.slow -= dt; e.fear -= dt; e.frz -= dt;
    if (e.burn > 0) { e.burn -= dt; if ((e.burnT -= dt) <= 0) { e.burnT = .5; hurt(e, e.burnD * .5, { quiet: 1 }); spark(e.x, e.y - 20, 1, '#ff8a2b', 60); if (e.dead) continue; } }
    e.x += e.kx * dt; e.y += e.ky * dt; const f = Math.exp(-6 * dt); e.kx *= f; e.ky *= f;
    if (e.frz > 0) continue;
    if ((e.reT -= dt) <= 0 || !e.tgt || e.tgt.dead) { e.reT = rnd(.3, .5); e.tgt = foeTarget(e); }
    const t = e.tgt, dx = t.x - e.x, dy = t.y - e.y, d = hyp(dx, dy) || 1, reach = e.def.r * e.size + (t.r || 13) + 3;
    let sp = e.def.spd * (e.slow > 0 ? .4 : 1) * (e.elite ? .85 : 1), mx = dx / d, my = dy / d;
    if (e.fear > 0) { mx = -mx; my = -my; sp *= 1.3; }
    else if (calm) sp = 0;
    else if (e.def.boss) { if (bossAct(e, dt, t, d)) continue; if (d < reach) sp = 0; }
    else if (e.def.ai === 'shoot') { if (d < e.def.range) { sp = d < e.def.range * .5 ? -sp * .6 : 0; if ((e.cd -= dt) <= 0 && d > 1) { e.cd = 2.3; const a = Math.atan2(dy - 14, dx); g.shots.push({ x: e.x, y: e.y - 18, vx: Math.cos(a) * 175, vy: Math.sin(a) * 175, d: e.dmg, r: 7, life: 2.6, spr: e.k === 'mage' ? 'orb' : 'arrow', rot: a }); } } }
    else if (e.def.ai === 'heal') { if (d < 170) sp = -sp * .5; if ((e.cd -= dt) <= 0) { e.cd = 2.6; ring(e.x, e.y, 100, '#9be08a', .4, 5); for (const q of near(e.x, e.y, 100)) if (q !== e && !q.def.boss) q.hp = Math.min(q.max, q.hp + q.max * (q.elite ? .05 : .22)); } }
    else if (e.def.ai === 'charge') {
      if (e.dash > 0) { e.dash -= dt; mx = Math.cos(e.da); my = Math.sin(e.da); sp = 270; }
      else if (e.wind > 0) { e.wind -= dt; sp = 0; if (e.wind <= 0) { e.dash = .55; e.da = Math.atan2(dy, dx); } }
      else if (d < 190 && d > 70 && (e.cd2 = (e.cd2 ?? rnd(2)) - dt) <= 0) { e.cd2 = 4.5; e.wind = .6; }
    }
    e.x += mx * sp * dt; e.y += my * sp * dt; e.walk += dt * Math.abs(sp) * .12; if (Math.abs(mx) > .1) e.face = (e.fear > 0 ? mx : dx) > 0 ? 1 : -1;
    e.cd -= e.def.ai === 'shoot' || e.def.ai === 'heal' ? 0 : dt;
    if (!calm && e.fear <= 0 && d < reach && (e.mel = (e.mel ?? 0) - dt) <= 0) { e.mel = .85; e.hop = .18; hitUnit(t, e.dmg); }
    e.hop = (e.hop || 0) - dt;
    // 서로 밀어내기
    if (!e.def.boss) { const gx = e.x / CELL | 0, gy = e.y / CELL | 0; for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) { const a = grid.get((gx + i) * 1000 + gy + k); if (a) for (const o of a) if (o !== e) { const ax = e.x - o.x, ay = e.y - o.y, R = (e.def.r + o.def.r) * .82, q = ax * ax + ay * ay; if (q < R * R && q > .01) { const s = Math.sqrt(q), m = (R - s) * .22; e.x += ax / s * m; e.y += ay / s * m; } } } }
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
  if (e.dash > 0) { e.dash -= dt; e.x += Math.cos(e.da) * 430 * dt; e.y += Math.sin(e.da) * 430 * dt; e.x = clamp(e.x, 30, MAP - 30); e.y = clamp(e.y, 30, MAP - 30); e.walk += dt * 30; if (hyp(c.x - e.x, c.y - e.y) < e.def.r + 24) { hurtCult(e.dmg * 1.5); shoveMe(e.x, e.y, 260); } for (const m of g.minions) if (hyp(m.x - e.x, m.y - e.y) < e.def.r + 18) hitUnit(m, e.dmg * 4 * dt); return true; }
  if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { e.dash = .62; sfx('boom'); } return true; }
  if ((e.patT -= dt) > 0) return false;
  e.patT = e.hp < e.max * .4 ? 2.3 : 3.3; const k = e.def.pat[e.pi++ % e.def.pat.length];
  if (k === 'charge') { e.wind = .85; e.da = Math.atan2(c.y - e.y, c.x - e.x); e.face = c.x > e.x ? 1 : -1; return true; }
  if (k === 'slam') g.tele.push({ x: c.x, y: c.y, r: 92, t: 1.25, m: 1.25, d: e.dmg * 1.9 });
  if (k === 'rain') for (let i = 0; i < 6; i++) g.tele.push({ x: c.x + (i ? rnd(-170, 170) : 0), y: c.y + (i ? rnd(-170, 170) : 0), r: 56, t: 1.1 + i * .16, m: 1.1 + i * .16, d: e.dmg * 1.4 });
  if (k === 'volley') { const a0 = rnd(TAU); for (let i = 0; i < 14; i++) { const a = a0 + i * TAU / 14; g.shots.push({ x: e.x, y: e.y - 30, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, d: e.dmg * .8, r: 8, life: 3.6, spr: 'orb', rot: a }); } }
  if (k === 'summon') for (let i = 0; i < 5; i++) { const a = i * TAU / 5; addFoe(pick(g.st.foes)[0], e.x + Math.cos(a) * 60, e.y + Math.sin(a) * 60); }
  return false;
}
function stepMinions(dt) {
  const c = g.c;
  for (const m of g.minions) {
    m.flash -= dt; m.born -= dt; if ((m.life -= dt) <= 0) { m.dead = true; spark(m.x, m.y - 14, 8, BONE, 90); continue; }
    if (m.hp <= 0) { m.dead = true; spark(m.x, m.y - 14, 8, BONE, 120); continue; }
    if (!m.rate || m.spd === 0) continue;
    m.cd -= dt; let t = nearest(m.x, m.y, m.shoot ? 330 : 300), gx = c.x, gy = c.y, stop = 60;
    if (!t && !g.boss) for (const o of g.things) if (!o.dead && d2(o, m) < 200 ** 2) t = o;
    if (t && d2(m, c) < 430 ** 2) { gx = t.x; gy = t.y; stop = t.max && t.k && !t.def ? t.r + m.range * .8 : m.range + t.def.r * t.size * .8; }
    const dx = gx - m.x, dy = gy - m.y, d = hyp(dx, dy) || 1;
    if (Math.abs(dx) > 4) m.face = dx > 0 ? 1 : -1;
    if (d > stop) { m.x += dx / d * m.spd * dt; m.y += dy / d * m.spd * dt; m.walk += dt * m.spd * .12; }
    else if (t && m.cd <= 0) {
      m.cd = m.rate; m.hop = .18;
      if (m.shoot) fire(m.x, m.y - 24, Math.atan2(t.y - 14 - m.y + 24, dx), 300, m.d, { spr: 'soulfire', pierce: 1, card: 1, life: 1.3, r: 13 });
      else if (m.slam) { ring(t.x, t.y, m.slam, '#8a808a', .3, 8); shake(3); for (const e of near(t.x, t.y, m.slam)) hurt(e, m.d, { kb: 220, x: m.x, y: m.y, card: 1 }); if (!t.def) hurtThing(t, m.d, 1); }
      else t.def ? hurt(t, m.d, { kb: 60, x: m.x, y: m.y, card: 1 }) : hurtThing(t, m.d, 1);
    }
    m.hop = (m.hop || 0) - dt;
    for (const o of g.minions) if (o !== m && d2(o, m) < 500) { const a = Math.atan2(m.y - o.y, m.x - o.x + .01); m.x += Math.cos(a) * 24 * dt; m.y += Math.sin(a) * 24 * dt; }
    for (const o of g.things) if (!o.dead) push(m, o.x, o.y - 14, o.r * .85);
  }
}
function stepShots(dt) {
  for (const b of g.bolts) {
    b.life -= dt;
    if (b.home) { const t = nearest(b.x, b.y, 280, b.hit); if (t) { const a = Math.atan2(t.y - 12 - b.y, t.x - b.x), s = 250; b.vx += (Math.cos(a) * s - b.vx) * dt * 5; b.vy += (Math.sin(a) * s - b.vy) * dt * 5; } }
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (const e of g.foes) { if (e.dead || (b.hit && b.hit.has(e))) continue; const R = b.r + e.def.r * e.size; if ((e.x - b.x) ** 2 + (e.y - 12 * e.size - b.y) ** 2 < R * R) { hurt(e, b.d, { kb: 70, x: b.x - b.vx * .1, y: b.y - b.vy * .1, card: b.card }); if (b.pierce) (b.hit ??= new Set()).add(e); else { b.life = 0; spark(b.x, b.y, 3, BLOOD, 90); break; } } }
    if (b.life > 0) for (const o of g.things) if (!o.dead && hyp(o.x - b.x, o.y - 26 - b.y) < o.r) { hurtThing(o, b.d, b.card); b.life = 0; spark(b.x, b.y, 3, BLOOD, 90); break; }
  }
  g.bolts = g.bolts.filter(b => b.life > 0);
  const c = g.c;
  for (const s of g.shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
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
    d.t += dt; const q = hyp(c.x - d.x, c.y - 10 - d.y);
    if (d.pull || (q < R && c.hp > 0 && (d.k !== 'meat' || c.hp < maxHp())) || g.over === 'win') { d.pull = (d.pull || 120) + 700 * dt; d.x += (c.x - d.x) / q * d.pull * dt; d.y += (c.y - 10 - d.y) / q * d.pull * dt; }
    if (q < 20 && c.hp > 0) { d.done = 1; if (d.k === 'coin') { const v = Math.max(1, Math.round(d.v * c.base.luk)); g.gold += v; sfx('coin'); } else if (d.k === 'meat') heal(c, maxHp() * .3); else { g.xp += d.v; sfx('gem'); while (g.xp >= g.need) { g.xp -= g.need; g.lv++; g.need = Math.round(6 + g.lv * 4.2 + g.lv * g.lv * .22); g.pending++; } } }
  }
  g.drops = g.drops.filter(d => !d.done);
}
function blessChoices() { const l = Object.keys(BLESS).filter(k => B(k) < BLESS[k].max), out = []; while (out.length < 3 && l.length) out.push(l.splice(Math.floor(rnd(l.length)), 1)[0]); return out; }
function takeBless(k) { const m = maxHp(); g.b[k] = B(k) + 1; if (k === 'hp') g.c.hp += maxHp() - m; g.pending--; }
function rewards() {
  const win = g.over === 'win', p = g.broken / g.things.length;
  return { win, souls: Math.round((25 + 60 * p + Math.min(g.kills, 500) * .22 + (win ? 90 : 0)) * g.rew), gold: Math.round(g.gold + (win ? 120 : 20) * g.rew) };
}

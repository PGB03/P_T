'use strict';
// ───────── 저장, 메뉴, 상점, 입력, 메인 루프 ─────────
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, KEY = 'gwangsin-save-v1';
let S, screen = 'title', tab = 'raid', selStage = 0, selThreat = 0, armed = -1, raf = 0, last = 0, acc = 0, rolled = null, locks = new Set(), levelOpen = false;

function fresh() { const s = { v: 1, sex: '', name: '광신이', gold: 100, souls: 300, cards: {}, deck: START_DECK.slice(), stats: {}, clear: STAGES.map(() => -1), pity: 0, pulls: 0, mute: false, runs: 0 }; for (const c of START_DECK) s.cards[c] = { l: 1, n: 0 }; for (const k in STATS) s.stats[k] = { g: k === 'hp' || k === 'spd' ? 1 : 0, l: 1 }; return s; }
function clean(o) { // 불러온 값은 아는 항목만, 숫자로만 받아들인다
  const s = fresh(); if (!o || typeof o !== 'object') return s; const N = (v, a, b, d) => Number.isFinite(+v) ? clamp(Math.floor(+v), a, b) : d;
  s.sex = o.sex === 'f' || o.sex === 'm' ? o.sex : ''; s.name = String(o.name || '광신이').slice(0, 8); s.mute = !!o.mute;
  for (const k of ['gold', 'souls', 'pity', 'pulls', 'runs']) s[k] = N(o[k], 0, 1e9, s[k]);
  for (const k in CARDS) if (o.cards?.[k]) s.cards[k] = { l: N(o.cards[k].l, 1, CARD_MAX, 1), n: N(o.cards[k].n, 0, 1e6, 0) };
  for (const k in STATS) if (o.stats?.[k]) s.stats[k] = { g: N(o.stats[k].g, 0, GRADES.length - 1, 0), l: N(o.stats[k].l, 1, STAT_MAX, 1) };
  s.clear = STAGES.map((_, i) => N(o.clear?.[i], -1, THREAT_MAX, -1));
  if (Array.isArray(o.deck)) { const d = [...new Set(o.deck)].filter(k => Object.hasOwn(s.cards, k)).slice(0, DECK); if (d.length) s.deck = d; }
  return s;
}
function load() { try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch { S = fresh(); } Sound.mute = S.mute; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } }
const encode = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
const decode = t => clean(JSON.parse(decodeURIComponent(escape(atob(t.trim())))));

const ico = { gold: '<i class="ic gold" aria-hidden="true"></i>', souls: '<i class="ic soul" aria-hidden="true"></i>' };
const fmt = n => n.toLocaleString('ko-KR');
const cardHTML = (id, extra = '', cls = '') => `<span class="card r${CARDS[id].r} ${cls}"><img src="${artURL(id)}" alt="" draggable="false"><b>${CARDS[id].n}</b>${extra}</span>`;
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1900); }
function show(id) { screen = id; document.body.dataset.screen = id; closeSheet(); }

// ───────── 타이틀 ─────────
function title() { show('title'); pickSex(S.sex || 'f', true); $('#nm').value = S.name; $('#go').textContent = S.sex ? '이어서 섬기기' : '계약한다'; }
function pickSex(x) { S.sex2 = x; document.querySelectorAll('[data-sex]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sex === x)); }

// ───────── 본거지 ─────────
function hub(t = tab) {
  tab = t; show('hub'); $('#gold').textContent = fmt(S.gold); $('#souls').textContent = fmt(S.souls);
  document.querySelectorAll('nav button').forEach(b => b.toggleAttribute('aria-current', b.dataset.tab === t));
  $('#page').innerHTML = PAGES[t](); if (t === 'raid') paintStage(); if (t === 'body') paintBody();
}
const unlocked = i => i === 0 || S.clear[i - 1] >= 0;
const PAGES = {
  raid() {
    if (!unlocked(selStage)) selStage = 0; const st = STAGES[selStage], mx = Math.min(THREAT_MAX, S.clear[selStage] + 1); selThreat = clamp(selThreat, 0, mx);
    return `<section class="raid"><div class="pic"><canvas id="scene" aria-label="${st.n}"></canvas></div><div class="info"><h2>${st.n}</h2><p>${st.d}</p>
      <p class="goal"><b>${goalOf(selStage, selThreat).n}</b><span>${goalOf(selStage, selThreat).d}</span></p>
      <div class="pips" role="group" aria-label="습격지 선택">${STAGES.map((s, i) => `<button data-stage="${i}" ${unlocked(i) ? '' : 'disabled'} aria-pressed="${i === selStage}"><b>${i + 1}</b><span>${unlocked(i) ? s.n : '잠김'}</span></button>`).join('')}</div>
      <div class="threat"><button data-th="-1" aria-label="악명 낮추기" ${selThreat ? '' : 'disabled'}>−</button><div><b>악명 ${selThreat}단계</b><span>적 체력 ×${(st.hp * threatMul(selThreat)).toFixed(1)}, 보상 ×${(st.rew * (1 + .25 * selThreat)).toFixed(1)}</span></div><button data-th="1" aria-label="악명 올리기" ${selThreat < mx ? '' : 'disabled'}>+</button></div>
      <button class="big hot" id="start">습격한다</button></div></section>`;
  },
  gacha() {
    return `<section class="gacha"><div class="altar">${['lich', 'dragon', 'reaper'].map((k, i) => cardHTML(k, '', 'fan f' + i)).join('')}</div>
      <h2>심연에서 카드 꺼내기</h2><p>전설 확정까지 <b>${PITY - S.pity}장</b>. 10장을 꺼내면 희귀 이상이 하나는 나온다.</p>
      <div class="two"><button class="big" data-pull="1">한 장<span>${ico.souls}${COST.card1}</span></button><button class="big hot" data-pull="10">열 장<span>${ico.souls}${COST.card10}</span></button></div>
      <dl class="rates">${RARITY.map((r, i) => `<div class="r${i}"><dt>${r.name}</dt><dd>${r.rate}%</dd></div>`).join('')}</dl>
      <p class="small">영혼은 습격으로만 모은다. 같은 카드가 또 나오면 강화 재료가 된다.</p></section>`;
  },
  body() {
    const cost = COST.stat + locks.size * COST.statLock;
    return `<section class="body"><div class="who"><canvas id="me" aria-hidden="true"></canvas><div><h2>${esc(S.name)}</h2><p class="speech">${rolled ? '느, 느낌이 이상해요…' : pick(['저 많이 나아졌죠?', '이번엔 뭘 바꾸시게요?', '아프지 않게 해주세요…', '재능은 노력으로 어떻게 안 되나요?'])}</p></div></div>
      <ul class="stats">${Object.keys(STATS).map(k => { const s = S.stats[k], n = rolled?.[k], can = s.l < STAT_MAX, up = n === undefined ? 0 : Math.sign(n - s.g);
        return `<li class="${locks.has(k) ? 'locked' : ''}"><span class="gr g${n ?? s.g}">${GRADES[n ?? s.g]}</span><div><b>${STATS[k].n}</b> <small>${STATS[k].d}</small><br>${rolled ? `<span class="${up > 0 ? 'up' : up < 0 ? 'down' : ''}">${GRADES[s.g]} → ${GRADES[n]}, ${statText(k, statVal(k, n, s.l))}</span>` : `<span>${statText(k, statVal(k, s.g, s.l))}</span>`}</div>
        ${rolled ? '' : `<button class="lock" data-lock="${k}" aria-pressed="${locks.has(k)}">${locks.has(k) ? '고정됨' : '고정'}</button><button class="train" data-train="${k}" ${can ? '' : 'disabled'}>${can ? `훈련 ${s.l}<span>${ico.gold}${fmt(trainGold(s.l))}</span>` : '훈련 끝'}</button>`}</li>`; }).join('')}</ul>
      ${rolled ? `<div class="two"><button class="big" id="no">되돌린다</button><button class="big hot" id="yes">받아들인다</button></div>` : `<button class="big hot" id="reroll">재능 다시 빚기<span>${ico.souls}${cost}</span></button><p class="small">고정하지 않은 재능의 등급을 전부 다시 뽑는다. 결과가 나쁘면 되돌릴 수 있지만 영혼은 돌아오지 않는다. 확률: ${GRADES.map((x, i) => `${x} ${GRADE_W[i]}%`).join(', ')}</p>`}</section>`;
  },
  deck() {
    const all = Object.keys(CARDS).sort((a, b) => (!!S.cards[b] - !!S.cards[a]) || CARDS[b].r - CARDS[a].r);
    return `<section class="deck"><h2>오늘 쓸 카드 <small>${S.deck.length} / ${DECK}, 소환수 ${S.deck.filter(k => SUMMONS.includes(k)).length}장</small></h2><div class="grid">${Array.from({ length: DECK }, (_, i) => S.deck[i] ? `<button data-card="${S.deck[i]}">${cardHTML(S.deck[i], lvTag(S.deck[i]))}</button>` : '<span class="empty">빈자리</span>').join('')}</div>
      <h2>가진 카드 <small>${Object.keys(S.cards).length} / ${all.length}</small></h2><div class="grid">${all.map(k => S.cards[k] ? `<button data-card="${k}" class="${S.deck.includes(k) ? 'in' : ''}">${cardHTML(k, lvTag(k))}</button>` : `<button data-card="${k}" class="no">${cardHTML(k)}</button>`).join('')}</div></section>`;
  },
};
const canUp = k => { const c = S.cards[k]; return c && c.l < CARD_MAX && c.n >= cardDup(k, c.l) && S.gold >= cardGold(c.l); };
const lvTag = k => `<em class="${canUp(k) ? 'can' : ''}">${canUp(k) ? '강화 가능' : 'Lv.' + S.cards[k].l}</em>`;
function fit(cv) { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = r.width * d; cv.height = r.height * d; const c = cv.getContext('2d'); c.scale(d, d); return [c, r.width, r.height]; }
function paintStage() {
  const e = $('#scene'); if (!e) return; const [c, w, h] = fit(e), st = STAGES[selStage], u = h / 260;
  c.fillStyle = '#e8743a'; c.fillRect(0, 0, w, h); P(c, '#f9b13a', circ(w * .72, h * .36, 78 * u), 0);
  P(c, st.dark, c => { c.moveTo(0, h * .52); c.quadraticCurveTo(w * .3, h * .3, w * .6, h * .5); c.quadraticCurveTo(w * .82, h * .4, w, h * .54); c.lineTo(w, h); c.lineTo(0, h); }, 0);
  P(c, st.ground, c => { c.moveTo(0, h * .68); c.quadraticCurveTo(w * .5, h * .54, w, h * .68); c.lineTo(w, h); c.lineTo(0, h); }, 0);
  P(c, st.path, c => { c.moveTo(w * .36, h); c.quadraticCurveTo(w * .52, h * .78, w * .5, h * .62); c.lineTo(w * .54, h * .62); c.quadraticCurveTo(w * .62, h * .8, w * .62, h); }, 0);
  const D = (k, x, y, s, f = 1) => { c.save(); c.translate(x * w, y * h); c.scale(s * u * f, s * u); DRAW[k][3](c); c.restore(); }, q = st.things, wide = w > 520;
  D(st.deco, .06, .7, 1.1); D(q[1], .3, .72, .86); D(q[0], .74, .75, 1); if (wide) { D(q[2], .92, .78, .9); D(q[2], .12, .77, .9); } D(st.deco, .52, .68, .9); D(st.deco, .9, .97, 1.3);
  st.foes.slice(0, 4).forEach((f, i) => D(f[0], .56 + i * .115, .93 + (i % 2) * .03, 1.02, -1)); D(st.boss, wide ? .84 : .87, .86, 1.45, -1);
  D(`cult_${S.sex}_normal`, .17, .97, 1.7);
}
function paintBody() { const e = $('#me'); if (!e) return; const [c, w, h] = fit(e); c.translate(w / 2, h - 8); const s = (h - 14) / 68; c.scale(s, s); cultist(c, S.sex, rolled ? 'dumb' : 'normal'); }

// ───────── 뽑기와 강화 ─────────
function pull1(min) { let r; if (++S.pity >= PITY) r = 3; else r = weighted([0, 1, 2, 3].filter(i => i >= min), i => RARITY[i].rate); if (r === 3) S.pity = 0; const id = pick(Object.keys(CARDS).filter(k => CARDS[k].r === r)), isNew = !S.cards[id]; if (isNew) S.cards[id] = { l: 1, n: 0 }; else S.cards[id].n++; S.pulls++; return { id, isNew, r }; }
function pullCards(n) {
  const cost = n === 10 ? COST.card10 : COST.card1; if (S.souls < cost) { Sound.play('no'); return toast(`영혼이 ${fmt(cost - S.souls)} 모자란다`); }
  S.souls -= cost; const res = []; for (let i = 0; i < n; i++) res.push(pull1(n === 10 && i === 9 && !res.some(x => x.r > 0) ? 1 : 0)); save(); Sound.play('roll');
  const best = Math.max(...res.map(r => r.r)), line = ['…재고 떨이인가.', '쓸 만하군.', '호오. 제법이다.', '하하하! 이거다!'][best];
  modal(`<div class="reveal n${n}">${res.map((x, i) => `<div class="flip" style="--i:${i}">${cardHTML(x.id, x.isNew ? '<em class="new">새 카드</em>' : '<em>재료 +1</em>')}</div>`).join('')}</div><p class="dem">“${line}”</p><div class="two"><button class="big" data-close>닫기</button><button class="big hot" data-pull="${n}">한 번 더<span>${ico.souls}${cost}</span></button></div>`, '꺼낸 카드');
  if (best > 1) setTimeout(() => Sound.play('rare'), 350); const y = $('#page').scrollTop; const m = $('#modal').innerHTML; $('#gold').textContent = fmt(S.gold); $('#souls').textContent = fmt(S.souls); $('#page').innerHTML = PAGES[tab](); $('#page').scrollTop = y;
}
function reroll() {
  const cost = COST.stat + locks.size * COST.statLock; if (locks.size === 6) return toast('전부 고정하면 빚을 게 없다'); if (S.souls < cost) { Sound.play('no'); return toast(`영혼이 ${fmt(cost - S.souls)} 모자란다`); }
  S.souls -= cost; rolled = {}; const ix = GRADES.map((_, i) => i); for (const k in STATS) rolled[k] = locks.has(k) ? S.stats[k].g : weighted(ix, i => GRADE_W[i]); save(); Sound.play(Object.keys(rolled).some(k => rolled[k] > 5 && !locks.has(k)) ? 'rare' : 'roll'); hub('body');
}
function train(k) { const s = S.stats[k], c = trainGold(s.l); if (s.l >= STAT_MAX) return; if (S.gold < c) { Sound.play('no'); return toast(`금화가 ${fmt(c - S.gold)} 모자란다`); } S.gold -= c; s.l++; save(); Sound.play('lv'); const y = $('#page').scrollTop; hub('body'); $('#page').scrollTop = y; $(`[data-train=${k}]`)?.focus({ preventScroll: true }); }
function sheet(id) {
  const d = CARDS[id], c = S.cards[id], inD = S.deck.includes(id); let up = '';
  if (c) { if (c.l >= CARD_MAX) up = '<p class="small">더 강화할 수 없다.</p>'; else { const n = cardDup(id, c.l), gl = cardGold(c.l); up = `<div class="need"><span>강화 재료 ${c.n} / ${n}</span><i style="--p:${Math.min(1, c.n / n)}"></i></div><button class="big hot" data-up="${id}" ${c.n >= n && S.gold >= gl ? '' : 'disabled'}>강화<span>${ico.gold}${fmt(gl)}</span></button>`; } }
  modal(`<div class="detail">${cardHTML(id)}<div><p class="tag r${d.r}">${RARITY[d.r].name}${SUMMONS.includes(id) ? ' 소환수' : ''}${c ? ', Lv.' + c.l : ', 아직 없음'}</p><h3>${d.n}</h3><p>${d.d}</p><p class="small">${d.need}초마다 차오른다. ${c ? `위력 ${Math.round(cardPow(c.l) * 100)}%${c.l < CARD_MAX ? ` → ${Math.round(cardPow(c.l + 1) * 100)}%` : ''}` : '소환에서 나온다.'}</p></div></div>${up}<div class="two"><button class="big" data-close>닫기</button>${c ? `<button class="big" data-deck="${id}">${inD ? '덱에서 빼기' : '덱에 넣기'}</button>` : ''}</div>`, d.n);
}
function upCard(id) { const c = S.cards[id]; if (!canUp(id)) return; S.gold -= cardGold(c.l); c.n -= cardDup(id, c.l); c.l++; save(); Sound.play('rare'); hub('deck'); sheet(id); }
function toggleDeck(id) { const i = S.deck.indexOf(id); if (i >= 0) S.deck.splice(i, 1); else if (S.deck.length >= DECK) return toast('덱이 가득 찼다. 먼저 한 장을 빼라'); else S.deck.push(id); save(); Sound.play('ui'); const y = $('#page').scrollTop; hub('deck'); $('#page').scrollTop = y; }

// ───────── 대화상자 ─────────
let backTo = null;
function modal(html, label, cls = '') { const m = $('#modal'); if (m.hidden) backTo = document.activeElement; m.className = cls; m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}" tabindex="-1">${html}</div>`; m.hidden = false; m.firstChild.focus({ preventScroll: true }); }
function closeSheet() { const m = $('#modal'); if (!m.hidden) { m.hidden = true; m.innerHTML = ''; backTo?.isConnected && backTo.focus({ preventScroll: true }); } }
function options() { modal(`<h3>설정</h3><button class="big" id="mute">소리 ${S.mute ? '켜기' : '끄기'}</button><p class="small">진행 상황은 이 브라우저에만 저장된다. 다른 기기로 옮기려면 저장 코드를 복사해 그쪽에서 붙여 넣는다.</p><div class="two"><button class="big" id="copy">저장 코드 복사</button><button class="big" id="paste">붙여 넣은 코드 적용</button></div><label class="code">저장 코드<textarea id="code" rows="3" spellcheck="false"></textarea></label><button class="link" id="wipe">처음부터 다시 시작</button><button class="big" data-close>닫기</button>`, '설정'); }

// ───────── 습격 ─────────
function startRaid() {
  if (S.deck.length < DECK) { Sound.play('no'); hub('deck'); return toast(`카드를 ${DECK}장 채워야 한다`); }
  S.runs++; save(); newRaid(selStage, selThreat, S); armed = -1; aim = null; levelOpen = false; show('raid'); buildHand(); layoutHand(); acc = 0;
}
function buildHand() { $('#hand').innerHTML = g.hand.map((h, i) => `<button data-slot="${i}"><span class="card"><img alt="" draggable="false"><b></b><i></i></span><kbd>${i + 1}</kbd></button>`).join(''); g.hand.forEach(h => h.el = 0); handEls = [...document.querySelectorAll('[data-slot]')]; }
let handEls = [], syncN = 0; function layoutHand() { HANDH = $('#hand').offsetHeight || 150; }
function syncHand() {
  g.hand.forEach((h, i) => { const e = handEls[i], q = e.firstChild; if (h.el !== h.id) { h.el = h.id; q.className = 'card r' + CARDS[h.id].r; q.children[0].src = artURL(h.id); q.children[1].textContent = CARDS[h.id].n; e.setAttribute('aria-label', CARDS[h.id].n); }
    q.children[2].style.transform = `scaleY(${h.ready ? 0 : 1 - h.t / h.need})`; if (h.was !== h.ready) { h.was = h.ready; e.classList.toggle('ready', h.ready); } e.classList.toggle('armed', armed === i); });
  const c = g.c, p = progress(); $('#xp').style.transform = `scaleX(${g.xp / g.need})`; $('#lv').textContent = 'Lv.' + g.lv; const m = g.t | 0; $('#clock').textContent = `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`; $('#coins').textContent = fmt(g.gold); $('#kills').textContent = fmt(g.kills);
  $('#goal').firstElementChild.textContent = goalText(); $('#goal i').style.transform = `scaleX(${g.boss ? Math.max(0, g.boss.hp / g.boss.max) : p})`; $('#goal').classList.toggle('boss', !!g.boss); $('#room').textContent = g.room?.kind?.[0] || '복도'; $('#left').textContent = g.foes.length; if ((syncN = (syncN + 1) % 12) === 0) drawMini($('#mini'));
  const b = $('#banner'); b.classList.toggle('on', !!g.msg); if (g.msg && b.dataset.m !== g.msg.a) { b.dataset.m = g.msg.a; b.innerHTML = `<b>${g.msg.a}</b><span>${g.msg.b}</span>`; }
  $('#tip').hidden = !(S.runs <= 2 && g.casts < 3 && !g.over); if (g.casts < 3) $('#tip').textContent = armed < 0 ? '차오른 카드를 누르고' : CARDS[g.hand[armed].id].aim === 'self' ? '아무 데나 누르면 광신이에게 쓴다' : '쓸 자리를 누른다';
}
function arm(i) { if (g.paused || g.over || levelOpen) return; const h = g.hand[i]; if (!h.ready) { Sound.play('no'); handEls[i].animate?.([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 140); return false; } armed = armed === i ? -1 : i; aim = armed < 0 ? null : { id: h.id, x: null, y: null }; Sound.play('ui'); return true; }
function aimAt(e) { if (armed >= 0 && aim) { const w = toWorld(e.clientX, e.clientY - (e.pointerType === 'touch' && drag?.moved ? 36 : 0)); aim.x = w.x; aim.y = w.y; } }
function castAim() { if (armed < 0 || !aim || aim.x === null) return; const i = armed, a = aim; armed = -1; aim = null; castSlot(i, a.x, a.y); }
let drag = null;
function input() {
  $('#hand').addEventListener('pointerdown', e => { const b = e.target.closest('[data-slot]'); if (!b) return; e.preventDefault(); const i = +b.dataset.slot, was = armed === i; if (was) { drag = { i, x: e.clientX, y: e.clientY, was: true }; return; } if (arm(i)) drag = { i, x: e.clientX, y: e.clientY }; });
  $('#hand').addEventListener('click', e => { const b = e.target.closest('[data-slot]'); if (b && e.detail === 0) arm(+b.dataset.slot); });
  cv.addEventListener('pointerdown', e => { if (screen !== 'raid' || armed < 0) return; e.preventDefault(); drag = { field: true }; aimAt(e); });
  addEventListener('pointermove', e => { if (screen !== 'raid' || armed < 0) return; if (drag && !drag.field && hyp(e.clientX - drag.x, e.clientY - drag.y) > 14) drag.moved = true; if (e.pointerType === 'mouse' || drag) { if (e.clientY < VH - HANDH) aimAt(e); else if (aim) aim.x = null; } });
  addEventListener('pointerup', e => { const d = drag; if (!d || screen !== 'raid') { drag = null; return; } if (d.field || (d.moved && e.clientY < VH - HANDH)) { aimAt(e); drag = null; castAim(); return; } drag = null; if (d.was) { armed = -1; aim = null; } });
  addEventListener('pointercancel', () => { drag = null; armed = -1; aim = null; });
  addEventListener('keydown', e => {
    if (e.target.matches('input,textarea')) return;
    if (screen === 'raid') { if (levelOpen) { const b = document.querySelectorAll('[data-bless]')[+e.key - 1]; if (b) b.click(); return; } if (e.key >= '1' && e.key <= '5') arm(+e.key - 1); if (e.key === 'Escape' || e.key === 'p') $('#modal').hidden ? pause() : resume(); }
    else if (e.key === 'Escape' && !rolled) closeSheet();
  });
}
function pause() { if (!g || g.over || levelOpen || screen !== 'raid' || !$('#modal').hidden) return; g.paused = true; armed = -1; aim = null; modal(`<h3>잠시 멈춤</h3><div class="mine">${Object.keys(g.b).map(k => `<span><img src="${artURL(BLESS[k].i)}" alt="">${BLESS[k].n} ${g.b[k]}</span>`).join('') || '<p>아직 받은 축복이 없다.</p>'}</div><button class="big hot" id="resume">계속한다</button><button class="big" id="mute">소리 ${S.mute ? '켜기' : '끄기'}</button><button class="big" id="flee">광신이를 데리고 도망친다</button>`, '일시정지'); }
function resume() { closeSheet(); if (g) g.paused = false; last = performance.now(); }
function levelUp() {
  const l = blessChoices(); if (!l.length) { g.pending = 0; return; } levelOpen = true; g.paused = true; armed = -1; aim = null; drag = null; Sound.play('lv');
  modal(`<h3>무엇을 내려줄까</h3><div class="bless">${l.map(k => `<button data-bless="${k}"><img src="${artURL(BLESS[k].i)}" alt=""><span><b>${BLESS[k].n}</b>${BLESS[k].d}</span><em>${B(k) ? B(k) + ' → ' + (B(k) + 1) : '새 축복'}</em></button>`).join('')}</div>`, '축복 선택', 'lvl'); levelAt = performance.now();
}
let levelAt = 0;
function finish() {
  const r = rewards(), i = g.stage, first = r.win && S.clear[i] < 0, up = r.win && g.threat > S.clear[i]; if (first) r.souls += 300; else if (up) r.souls += 100;
  S.souls += r.souls; S.gold += r.gold; if (up) S.clear[i] = g.threat; save(); g.done = true; Sound.play(r.win ? 'win' : 'lose');
  const nx = first && STAGES[i + 1];
  modal(`<canvas id="end" aria-hidden="true"></canvas><h3>${r.win ? `${g.st.n}, 무너지다` : `${esc(S.name)}, 쓰러지다`}</h3><p class="dem">“${pick(DEMON[r.win ? 'win' : 'lose'])}”</p>
    <dl class="res"><div><dt>처치</dt><dd>${fmt(g.kills)}</dd></div><div><dt>되살린 시체</dt><dd>${g.raised}</dd></div><div><dt>바보짓</dt><dd>${g.dumbs}번</dd></div><div><dt>쓴 카드</dt><dd>${g.casts}장</dd></div></dl>
    <p class="gain">${ico.souls}<b>+${fmt(r.souls)}</b> ${ico.gold}<b>+${fmt(r.gold)}</b></p>${first ? `<p class="small">첫 파괴 보상으로 영혼 300을 더 받았다.${nx ? ` 이제 ${nx.n}도 습격할 수 있다.` : ''}</p>` : ''}
    <div class="two"><button class="big" id="home">본거지로</button><button class="big hot" id="again">다시 습격</button></div>`, '습격 결과', 'end');
  const [c, w, h] = fit($('#end')); c.fillStyle = r.win ? '#e8743a' : '#5a1520'; c.fillRect(0, 0, w, h); P(c, r.win ? '#f9b13a' : '#7c1d2b', circ(w / 2, h * .55, h * .5), 0); P(c, '#2a0a10', ell(w / 2, h + 14, w * .7, 44), 0); for (const [x, s] of [[.14, .8], [.27, .6], [.76, .65], [.9, .85]]) { if (r.win) { P(c, '#ff7a24', flame(w * x, h - 14, s * 1.5), 0); P(c, SULFUR, flame(w * x, h - 14, s * .8), 0); } }
  c.translate(w / 2, h - 16); const s = h / 92; c.scale(s, s); if (!r.win) { c.translate(-22, -8); c.rotate(1.45); } cultist(c, S.sex, r.win ? 'normal' : 'dumb');
}

// ───────── 클릭 분배 ─────────
function clicks() {
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; Sound.init(); const d = b.dataset;
    if (d.sex) { pickSex(d.sex); Sound.play('ui'); }
    else if (d.tab) { if (rolled) return toast('먼저 재능을 받아들일지 정해라'); Sound.play('ui'); hub(d.tab); $('#page').scrollTop = 0; }
    else if (d.stage) { selStage = +d.stage; selThreat = Math.min(THREAT_MAX, Math.max(0, S.clear[selStage])); Sound.play('ui'); hub('raid'); }
    else if (d.th) { selThreat += +d.th; Sound.play('ui'); hub('raid'); }
    else if (d.pull) pullCards(+d.pull);
    else if (d.card) { Sound.play('ui'); sheet(d.card); }
    else if (d.up) upCard(d.up);
    else if (d.deck) toggleDeck(d.deck);
    else if (d.lock) { locks.has(d.lock) ? locks.delete(d.lock) : locks.add(d.lock); const y = $('#page').scrollTop; hub('body'); $('#page').scrollTop = y; }
    else if (d.train) train(d.train);
    else if (d.bless) { if (performance.now() - levelAt < 350) return; takeBless(d.bless); levelOpen = false; Sound.play('cast'); if (g.pending > 0) { $('#modal').hidden = true; levelUp(); } else resume(); }
    else if ('close' in d) closeSheet();
    else ({
      go() { const s = S.sex2, n = $('#nm').value.trim(); S.sex = s; delete S.sex2; S.name = (n || '광신이').slice(0, 8); save(); Sound.play('horn'); hub('raid'); },
      start: startRaid, again() { startRaid(); }, home() { hub('raid'); }, pause, resume, reroll, opt: options, back: title,
      yes() { for (const k in rolled) S.stats[k].g = rolled[k]; rolled = null; save(); Sound.play('lv'); hub('body'); }, no() { rolled = null; Sound.play('ui'); hub('body'); },
      flee() { closeSheet(); g.paused = false; g.over = 'lose'; g.endT = .1; },
      mute() { S.mute = Sound.mute = !S.mute; save(); b.textContent = '소리 ' + (S.mute ? '켜기' : '끄기'); },
      copy() { const c = encode(); $('#code').value = c; navigator.clipboard?.writeText(c).then(() => toast('저장 코드를 복사했다'), () => { $('#code').select(); toast('아래 코드를 직접 복사하면 된다'); }); },
      paste() { const v = $('#code').value; if (!v.trim()) return toast('먼저 코드를 붙여 넣어라'); try { const n = decode(v); if (!n.sex) throw 0; S = n; save(); toast('불러왔다'); hub('raid'); } catch { toast('읽을 수 없는 코드다'); } },
      wipe() { if (b.dataset.sure) { S = fresh(); locks.clear(); rolled = null; save(); title(); } else { b.dataset.sure = 1; b.textContent = '정말 전부 지울까? 한 번 더 누르면 지운다'; } },
    })[b.id]?.();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
}

// ───────── 루프 ─────────
function frame(now) {
  raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (screen === 'title') { cx.setTransform(DPR, 0, 0, DPR, 0, 0); drawTitle(cx, VW, VH, reduced ? 1 : now / 1000, S.sex2 || S.sex || 'f'); }
  if (screen !== 'raid' || !g) return;
  if (!g.paused) { acc += dt * (g.over ? .55 : 1); while (acc >= 1 / 60) { acc -= 1 / 60; step(1 / 60); } if (g.over && g.endT <= 0 && !g.done) { g.paused = true; finish(); } else if (g.pending > 0 && !g.over && !levelOpen) levelUp(); }
  render(now / 1000); syncHand();
}
load(); setupCanvas(); addEventListener('resize', () => { layoutHand(); if (screen === 'hub') { if (tab === 'raid') paintStage(); if (tab === 'body') paintBody(); } });
input(); clicks(); if (S.sex) { selStage = Math.max(0, STAGES.findLastIndex((_, i) => unlocked(i))); selThreat = 0; } title(); Sound.music(true); raf = requestAnimationFrame(frame);
document.fonts?.load('16px "Black Han Sans"', '가').catch(() => {});

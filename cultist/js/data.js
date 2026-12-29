'use strict';
// ───────── 게임 데이터 전부. 밸런스는 대부분 이 파일만 고치면 됩니다. ─────────

const RARITY = [
  { name: '일반', rate: 60, dup: 1 },
  { name: '희귀', rate: 28, dup: .8 },
  { name: '영웅', rate: 10, dup: .5 },
  { name: '전설', rate: 2, dup: .35 },
];
const PITY = 40;            // 이 횟수 안에 전설 확정
const DECK = 8, HAND = 5;
const CARD_MAX = 10;
const CARD_DUPS = [1, 2, 3, 4, 5, 6, 8, 10, 12]; // 다음 레벨에 필요한 중복 장수(희귀도로 할인)
const COST = { card1: 100, card10: 900, stat: 60, statLock: 30 };

// aim: enemy(적 위) / self(어디를 눌러도 광신이) / near(광신이 근처) / escape(안전한 곳)
// need: 차오르는 데 걸리는 초, r: 범위
const CARDS = {
  vine:   { n: '가시덩굴', r: 0, need: 5, area: 82, aim: 'enemy', d: '땅에 가시덩굴을 깐다. 밟은 놈은 느려지고 계속 찔린다. 불이 붙으면 폭발한다.' },
  skel:   { n: '해골병사', r: 0, need: 7, area: 50, aim: 'near', d: '해골병사 셋을 일으킨다. 광신이보다 훨씬 쓸모 있다.' },
  fire:   { n: '지옥불 구슬', r: 0, need: 4, area: 72, aim: 'enemy', d: '작은 폭발을 일으키고 불을 붙인다. 덩굴과 독안개를 터뜨린다.' },
  heal:   { n: '피의 성찬', r: 0, need: 9, area: 110, aim: 'near', d: '범위 안의 광신이와 소환수를 회복한다. 재료는 묻지 말 것.' },
  slap:   { n: '악마의 따귀', r: 0, need: 4, area: 105, aim: 'near', d: '냅다 후려쳐 전부 날려버린다. 광신이도 날아가지만 다치진 않는다.' },
  whip:   { n: '정신 차려!', r: 0, need: 6, area: 0, aim: 'self', d: '광신이의 바보짓을 즉시 멈추고, 6초간 이동과 공격을 재촉한다.' },
  wall:   { n: '뼈 방벽', r: 0, need: 6, area: 105, aim: 'near', d: '광신이를 등지고 뼈 벽을 세워 적의 길을 막는다.' },
  fear:   { n: '공포의 시선', r: 1, need: 8, area: 135, aim: 'enemy', d: '범위 안의 적이 3초간 비명을 지르며 도망친다.' },
  poison: { n: '역병 안개', r: 1, need: 7, area: 115, aim: 'enemy', d: '넓게 퍼지는 독안개. 오래 남는다. 불이 붙으면 폭발한다.' },
  bolt:   { n: '연쇄 낙뢰', r: 1, need: 6, area: 90, aim: 'enemy', d: '벼락이 떨어져 가까운 적 여덟에게 차례로 튄다.' },
  hound:  { n: '지옥견', r: 1, need: 8, area: 40, aim: 'enemy', d: '빠르고 사나운 개 두 마리를 푼다. 물기만 하고 놓지 않는다.' },
  blink:  { n: '그림자 납치', r: 1, need: 8, area: 45, aim: 'escape', d: '광신이의 멱살을 잡아 누른 곳으로 옮긴다. 사라진 자리는 폭발한다.' },
  doll:   { n: '미끼 인형', r: 1, need: 9, area: 260, aim: 'near', d: '광신이를 닮은 인형. 주변의 적이 전부 인형을 때린다.' },
  frost:  { n: '빙결 저주', r: 2, need: 10, area: 125, aim: 'enemy', d: '범위 안의 적을 3초간 얼린다. 언 적은 피해를 40% 더 받는다.' },
  hole:   { n: '심연의 구멍', r: 2, need: 11, area: 150, aim: 'enemy', d: '주변의 적을 한 점으로 빨아들인다. 여기에 운석을 떨어뜨리면 기분이 좋다.' },
  corpse: { n: '시체 폭발', r: 2, need: 7, area: 150, aim: 'enemy', d: '범위 안의 최근 시체를 모두 터뜨린다. 많이 죽었을수록 강하다.' },
  shield: { n: '피의 장막', r: 2, need: 10, area: 0, aim: 'self', d: '광신이에게 8초짜리 보호막. 깨질 때 주변을 밀쳐낸다.' },
  golem:  { n: '저주받은 골렘', r: 2, need: 14, area: 50, aim: 'near', d: '느리고 튼튼한 골렘. 때릴 때마다 땅이 울린다.' },
  meteor: { n: '운석', r: 3, need: 14, area: 155, aim: 'enemy', d: '냅다 하늘에서 바위를 처박는다. 건물도 한 방이다.' },
  tent:   { n: '심연의 촉수', r: 3, need: 13, area: 140, aim: 'enemy', d: '땅에서 촉수가 솟아 7초간 닥치는 대로 내려친다.' },
  lich:   { n: '리치 강림', r: 3, need: 16, area: 50, aim: 'near', d: '저승에서 리치를 부른다. 관통하는 해골불을 쉴 새 없이 쏜다.' },
  doom:   { n: '종말의 나팔', r: 3, need: 18, area: 0, aim: 'any', d: '화면 안의 모든 적에게 피해를 주고 잠시 얼어붙게 한다.' },
};
const START_DECK = ['vine', 'skel', 'fire', 'heal', 'slap', 'whip', 'wall', 'meteor'];
const cardPow = lv => 1 + .2 * (lv - 1);
const cardGold = lv => Math.round(60 * Math.pow(1.45, lv - 1));
const cardDup = (id, lv) => Math.max(1, Math.ceil(CARD_DUPS[lv - 1] * RARITY[CARDS[id].r].dup));

// 광신이 능력치: 등급(가챠) × 훈련 레벨(금화)
const GRADES = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'];
const GRADE_W = [22, 24, 20, 15, 10, 6, 2.5, .5];
const STAT_MAX = 25;
const STATS = {
  hp:   { n: '맷집', d: '최대 체력' },
  atk:  { n: '신앙심', d: '저주의 위력' },
  has:  { n: '암송', d: '저주를 거는 속도' },
  spd:  { n: '발재간', d: '이동 속도' },
  wis:  { n: '판단력', d: '반응, 회피, 바보짓 빈도' },
  luk:  { n: '탐욕', d: '금화 획득량과 줍는 범위' },
};
const trainGold = lv => Math.round(35 * Math.pow(1.24, lv - 1));
function statVal(k, g, lv) {
  const l = lv - 1, p = (1 + .24 * g) * (1 + .07 * l);
  switch (k) {
    case 'hp': return Math.round(90 * p);
    case 'atk': return +(9 * p).toFixed(1);
    case 'has': return +(.95 * (1 + .09 * g + .03 * l)).toFixed(2);
    case 'spd': return Math.round(84 * (1 + .045 * g + .013 * l));
    case 'wis': return Math.min(1, +(.03 + .07 * g + .02 * l).toFixed(2));
    case 'luk': return +(1 + .12 * g + .04 * l).toFixed(2);
  }
}
const statText = (k, v) => k === 'wis' ? Math.round(v * 100) + '%' : k === 'luk' ? '×' + v.toFixed(2) : k === 'has' ? '초당 ' + v.toFixed(2) + '회' : String(v);

// 레벨업 축복
const BLESS = {
  shot:  { n: '저주탄 증식', d: '저주탄이 한 발 늘어난다', max: 4, i: 'shot' },
  orbit: { n: '맴도는 제물칼', d: '칼이 광신이 주위를 돈다', max: 5, i: 'orbit' },
  bats:  { n: '박쥐 떼', d: '적을 쫓는 박쥐를 주기적으로 날린다', max: 5, i: 'bats' },
  aura:  { n: '씻지 않은 자의 기운', d: '가까운 적이 계속 피해를 입는다', max: 5, i: 'poison' },
  thun:  { n: '벼락 기도', d: '무작위 적에게 벼락이 떨어진다', max: 5, i: 'bolt' },
  chg:   { n: '악마의 조급함', d: '카드가 12% 빨리 차오른다', max: 5, i: 'chg' },
  pow:   { n: '악마의 분노', d: '카드 위력 +18%', max: 5, i: 'meteor' },
  area:  { n: '악마의 손 크기', d: '카드 범위 +10%', max: 4, i: 'slap' },
  army:  { n: '망자의 행군', d: '소환수의 체력과 공격력 +30%', max: 4, i: 'skel' },
  hp:    { n: '두꺼운 살가죽', d: '최대 체력 +25%, 그만큼 회복', max: 5, i: 'heal' },
  atk:   { n: '맹신', d: '광신이의 공격력 +22%', max: 5, i: 'atk' },
  has:   { n: '속사포 암송', d: '광신이의 공격 속도 +16%', max: 5, i: 'fear' },
  spd:   { n: '도망의 달인', d: '이동 속도 +9%', max: 4, i: 'spd' },
  wis:   { n: '회초리 교육', d: '판단력 +12%p, 바보짓이 줄어든다', max: 4, i: 'whip' },
  mag:   { n: '줍는 버릇', d: '줍는 범위 +40%', max: 3, i: 'mag' },
  vamp:  { n: '피 맛', d: '적이 죽을 때마다 체력을 조금 회복한다', max: 4, i: 'shield' },
};

// 적. ai: melee / shoot / charge / heal
const FOES = {
  farmer:  { n: '농부', hp: 20, dmg: 6, spd: 48, r: 13, xp: 1 },
  dog:     { n: '마을 개', hp: 12, dmg: 5, spd: 98, r: 11, xp: 1 },
  militia: { n: '민병대', hp: 44, dmg: 9, spd: 44, r: 14, xp: 2 },
  hunter:  { n: '사냥꾼', hp: 22, dmg: 8, spd: 46, r: 13, xp: 2, ai: 'shoot', range: 230 },
  slime:   { n: '슬라임', hp: 26, dmg: 6, spd: 42, r: 14, xp: 1 },
  goblin:  { n: '고블린', hp: 20, dmg: 7, spd: 76, r: 12, xp: 1 },
  bat:     { n: '동굴박쥐', hp: 10, dmg: 5, spd: 104, r: 10, xp: 1, fly: 1 },
  spear:   { n: '투창 고블린', hp: 24, dmg: 9, spd: 52, r: 12, xp: 2, ai: 'shoot', range: 220 },
  novice:  { n: '수련 수사', hp: 24, dmg: 7, spd: 50, r: 13, xp: 1 },
  priest:  { n: '사제', hp: 30, dmg: 6, spd: 44, r: 13, xp: 3, ai: 'heal' },
  paladin: { n: '성기사', hp: 74, dmg: 11, spd: 42, r: 16, xp: 3, ai: 'charge' },
  elf:     { n: '엘프 궁수', hp: 24, dmg: 9, spd: 60, r: 12, xp: 2, ai: 'shoot', range: 260 },
  wolf:    { n: '숲늑대', hp: 24, dmg: 8, spd: 108, r: 13, xp: 1 },
  treant:  { n: '나무정령', hp: 105, dmg: 13, spd: 32, r: 19, xp: 4 },
  soldier: { n: '왕국병', hp: 36, dmg: 8, spd: 52, r: 13, xp: 1 },
  knight:  { n: '기사', hp: 82, dmg: 12, spd: 48, r: 16, xp: 3, ai: 'charge' },
  mage:    { n: '궁정 마법사', hp: 26, dmg: 12, spd: 44, r: 13, xp: 3, ai: 'shoot', range: 250 },
  // 보스
  chief:   { n: '촌장 곰바우', hp: 720, dmg: 14, spd: 50, r: 30, boss: 1, size: 2, pat: ['slam', 'charge', 'summon'] },
  mino:    { n: '던전 주인 미노타우로스', hp: 1000, dmg: 16, spd: 56, r: 34, boss: 1, size: 2.1, pat: ['charge', 'slam', 'charge', 'rain'] },
  bishop:  { n: '대주교 베네딕토', hp: 950, dmg: 15, spd: 46, r: 28, boss: 1, size: 2, pat: ['volley', 'rain', 'summon'] },
  queen:   { n: '숲의 여왕', hp: 1000, dmg: 15, spd: 62, r: 26, boss: 1, size: 1.9, pat: ['volley', 'summon', 'charge', 'rain'] },
  hero:    { n: '예언된 용사', hp: 1200, dmg: 17, spd: 70, r: 26, boss: 1, size: 1.9, pat: ['charge', 'volley', 'slam', 'charge', 'summon', 'rain'] },
};

// foes: [종류, 등장 시작(초), 비중]
const STAGES = [
  { id: 'village', n: '변두리 마을', d: '감자가 유명한 평화로운 마을. 오늘까지만.', hp: 1, dmg: .85, rew: 1, boss: 'chief',
    ground: '#8a9a4b', dark: '#75853c', light: '#a3b05c', path: '#c9a871', things: ['house', 'mill', 'barn'], deco: 'flower',
    foes: [['farmer', 0, 6], ['dog', 25, 3], ['militia', 60, 3], ['hunter', 90, 2]] },
  { id: 'dungeon', n: '초보자 던전', d: '모험가가 오기 전에 먼저 턴다. 상도덕은 없다.', hp: 1.7, dmg: 1.15, rew: 1.6, boss: 'mino',
    ground: '#4d6a70', dark: '#3f5960', light: '#628288', path: '#7d8f8a', things: ['chest', 'tent', 'crystal'], deco: 'bone',
    foes: [['slime', 0, 5], ['goblin', 0, 4], ['bat', 35, 4], ['spear', 60, 3]] },
  { id: 'abbey', n: '설산 수도원', d: '기도 소리가 거슬린다. 우리 쪽 기도가 더 정성스럽다.', hp: 2.4, dmg: 1.35, rew: 2.4, boss: 'bishop',
    ground: '#c5d3da', dark: '#aebfc9', light: '#dde7ea', path: '#a9a59d', things: ['chapel', 'statue', 'bell'], deco: 'pine',
    foes: [['novice', 0, 6], ['paladin', 30, 3], ['priest', 45, 2], ['hunter', 70, 2]] },
  { id: 'forest', n: '엘프의 숲', d: '자연을 사랑하는 자들. 그런데 자연은 불에 잘 탄다.', hp: 3.6, dmg: 1.65, rew: 3.5, boss: 'queen',
    ground: '#3f6b4a', dark: '#33593d', light: '#54835c', path: '#7b7a4e', things: ['treehouse', 'mushroom', 'statue'], deco: 'fern',
    foes: [['wolf', 0, 5], ['elf', 0, 3], ['treant', 40, 2], ['bat', 60, 2]] },
  { id: 'castle', n: '왕도', d: '여기만 무너뜨리면 세상은 끝이다. 물론 시작이기도 하다.', hp: 5.2, dmg: 2, rew: 5, boss: 'hero',
    ground: '#a88f7a', dark: '#957c68', light: '#bda58f', path: '#a13f38', things: ['tower', 'chapel', 'house'], deco: 'flag',
    foes: [['soldier', 0, 6], ['knight', 30, 3], ['mage', 45, 3], ['priest', 80, 1], ['elf', 100, 2]] },
];
const THREAT_MAX = 15;
const threatMul = t => Math.pow(1.24, t);

// 바보짓. w: 비중, t: 지속(초)
const DUMB = {
  trip:  { n: '넘어짐', w: 3, t: 1.4, say: ['으악!', '돌이! 돌이 있었어요!', '로브가 길어서…'] },
  pray:  { n: '기도 중', w: 3, t: 2.3, say: ['지금은 기도 시간이라…', '악마님 악마님 악마님…', '잠깐만요, 기도 좀 하고'] },
  shiny: { n: '정신 팔림', w: 2, t: 2.4, say: ['저기 뭐가 반짝였어요!', '앗, 동전이다!', '나비다…'] },
  brave: { n: '객기', w: 2, t: 2, say: ['나는 선택받은 몸이다!', '다 덤벼라!', '악마님이 보고 계신다!'] },
  aim:   { n: '헛다리', w: 2, t: 2.4, say: ['저쪽이다!', '맞은 것 같은데요?', '눈 감고 쏘는 중입니다'] },
  panic: { n: '공황', w: 2, t: 1.6, say: ['으아아아아!', '살려주세요 악마님!', '집에 갈래요!'] },
};
const LINES = {
  start: ['악마님, 오늘은 자신 있어요!', '저만 믿으세요!', '이번엔 안 넘어질게요!'],
  whip: ['아야! 정신 차렸습니다!', '네! 네! 갑니다!', '맞을 짓을 했습니다!'],
  heal: ['살 것 같아요!', '이거 무슨 맛이죠?', '한 잔만 더요'],
  meteor: ['저도 여기 있는데요?!', '일부러 그러신 거죠?!', '아슬아슬했잖아요!'],
  slap: ['왜 저까지!', '으어어어억', '날아간다아아'],
  blink: ['멱살은 좀…', '어라? 여기 어디지?', '속이 안 좋아요'],
  low: ['악마님… 저 죽어요…', '피가 나요 피가!', '유언 남겨도 돼요?'],
  smash: ['봤어요? 제가 했어요!', '활활 타네요!', '속이 다 시원하다!'],
  boss: ['저건 좀 크지 않아요?', '악마님, 저거 치워주세요'],
  win: ['제가 해냈어요, 악마님!'],
  dead: ['다음 생엔… 고양이로…'],
};
const DEMON = {
  idle: ['저 덜떨어진 걸로 세상을 멸망시켜야 한다니.', '신도는 하나인데 손은 백 배로 간다.', '판단력부터 좀 어떻게 해봐라.', '오늘은 어디를 태워볼까.', '돌부리에 걸려 넘어지는 사도는 네가 처음이다.'],
  win: ['그래, 네가 했다고 치자.', '내가 했지. 전부 내가 했지.', '잘했다. 넘어진 횟수만 빼면.'],
  lose: ['…다시 주워 와야겠군.', '죽는 건 잘하는구나.', '살려주마. 이자는 비싸다.'],
};

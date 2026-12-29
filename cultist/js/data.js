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
  zombie: { n: '썩은 시종', r: 0, need: 7, area: 45, aim: 'near', d: '느리지만 튼튼한 좀비 둘. 물어 죽인 적은 좀비로 되살아난다.' },
  imp:    { n: '꼬마 악마', r: 0, need: 6, area: 45, aim: 'near', d: '뒤에서 불씨를 던지는 꼬마 셋. 맞은 적은 불이 붙는다.' },
  swarm:  { n: '박쥐 소환', r: 0, need: 5, area: 45, aim: 'enemy', d: '벽을 넘어 날아가는 박쥐 일곱 마리. 오래 살지는 못한다.' },
  rally:  { n: '돌격 깃발', r: 0, need: 7, area: 150, aim: 'enemy', d: '깃발을 꽂는다. 8초간 모든 소환수가 그곳으로 몰려가 훨씬 빠르게 싸운다.' },
  archer: { n: '해골 궁수', r: 1, need: 8, area: 45, aim: 'near', d: '먼 거리에서 활을 쏘는 해골 궁수 둘.' },
  bknight:{ n: '무덤 기사', r: 1, need: 9, area: 130, aim: 'near', d: '방패를 두드려 주변 적의 공격을 전부 자기에게 끌어온다.' },
  bomber: { n: '자폭 유령', r: 1, need: 7, area: 60, aim: 'enemy', d: '벽을 통과해 달려들어 터지는 유령 넷. 덩굴과 독안개도 터뜨린다.' },
  vamp:   { n: '흡혈 집사', r: 2, need: 11, area: 45, aim: 'near', d: '빠르게 베고, 빨아들인 피를 광신이에게 먹인다.' },
  necro:  { n: '무덤지기', r: 2, need: 12, area: 45, aim: 'near', d: '2초마다 가까운 시체를 해골병사로 일으킨다. 시체 폭발과 재료를 두고 다툰다.' },
  spider: { n: '거미 여왕', r: 2, need: 12, area: 45, aim: 'enemy', d: '거미줄로 적을 느리게 하고, 새끼 거미를 계속 낳는다.' },
  reaper: { n: '사신', r: 3, need: 16, area: 60, aim: 'enemy', d: '큰 낫으로 주변을 벤다. 체력이 30% 아래인 적은 즉시 죽는다. 보스는 예외.' },
  gate:   { n: '지옥문', r: 3, need: 18, area: 60, aim: 'near', d: '문을 연다. 14초 동안 지옥견과 꼬마 악마가 계속 쏟아져 나온다.' },
  dragon: { n: '뼈 용', r: 3, need: 18, area: 70, aim: 'enemy', d: '벽을 넘나들며 불을 뿜는 용. 부르고 나면 광신이는 필요 없어 보인다.' },
  lich:   { n: '리치 강림', r: 3, need: 16, area: 50, aim: 'near', d: '저승에서 리치를 부른다. 관통하는 해골불을 쉴 새 없이 쏜다.' },
  doom:   { n: '종말의 나팔', r: 3, need: 18, area: 0, aim: 'any', d: '화면 안의 모든 적에게 피해를 주고 잠시 얼어붙게 한다.' },
};
const START_DECK = ['skel', 'zombie', 'imp', 'rally', 'vine', 'heal', 'whip', 'meteor'];
const SUMMONS = ['skel', 'zombie', 'imp', 'swarm', 'archer', 'bknight', 'bomber', 'hound', 'doll', 'vamp', 'necro', 'spider', 'golem', 'lich', 'reaper', 'gate', 'dragon'];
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
  wis:  { n: '판단력', d: '중요한 순간에 바보짓을 참는 힘' },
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
  more:  { n: '덤으로 하나 더', d: '무리로 나오는 소환수가 하나 늘어난다', max: 2, i: 'zombie' },
  long:  { n: '퇴근 없는 저승', d: '소환수가 30% 오래 버틴다', max: 3, i: 'necro' },
  pop:   { n: '마지막 봉사', d: '소환수가 쓰러질 때 폭발한다', max: 3, i: 'corpse' },
  hp:    { n: '두꺼운 살가죽', d: '최대 체력 +25%, 그만큼 회복', max: 5, i: 'heal' },
  atk:   { n: '맹신', d: '광신이의 공격력 +22%', max: 5, i: 'atk' },
  has:   { n: '속사포 암송', d: '광신이의 공격 속도 +16%', max: 5, i: 'fear' },
  spd:   { n: '도망의 달인', d: '이동 속도 +9%', max: 4, i: 'spd' },
  wis:   { n: '회초리 교육', d: '판단력 +12%p, 중요한 순간에 덜 넘어진다', max: 4, i: 'whip' },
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
// 방: [이름, 소품들, 배치]. floor: grass / slab, wall: leaf / stone
const STAGES = [
  { id: 'village', n: '변두리 마을', d: '감자가 유명한 평화로운 마을. 오늘까지만.', hp: 1.15, dmg: 1.25, rew: 1, boss: 'chief', pack: 8,
    ground: '#8a9a4b', dark: '#75853c', light: '#a3b05c', path: '#c9a871', rug: '#a2703d', floor: 'grass', wall: 'leaf', cap: '#3f5c2c', capL: '#567a39', capH: '#7c9c4d', blob: 1, dim: .12, things: ['house', 'mill', 'barn'], deco: 'flower',
    gate: ['마을 어귀', ['flower', 'crate', 'sign'], ''], lair: ['촌장네 마당', ['barrel', 'crate', 'hay'], 'ring'],
    rooms: [['감자밭', ['crop', 'flower'], 'rows'], ['헛간 뒤', ['hay', 'barrel'], 'grid'], ['장터', ['crate', 'pot', 'barrel'], 'grid'], ['공동묘지', ['grave', 'flower'], 'grid'], ['양조장', ['barrel', 'pot'], ''], ['빨래터', ['pot', 'flower', 'bench'], 'ring']],
    foes: [['farmer', 0, 6], ['dog', 20, 3], ['militia', 35, 3], ['hunter', 50, 2]] },
  { id: 'dungeon', n: '초보자 던전', d: '모험가가 오기 전에 먼저 턴다. 상도덕은 없다.', hp: 2.7, dmg: 2.3, rew: 1.6, boss: 'mino', pack: 9,
    ground: '#5b767a', dark: '#4d676c', light: '#6b878a', path: '#6f7b78', rug: '#7a4a3a', floor: 'slab', wall: 'stone', cap: '#1f2b33', capL: '#34454d', face: '#7b8c8c', dim: .5, things: ['chest', 'tent', 'crystal'], deco: 'bone',
    gate: ['던전 입구', ['crate', 'torch', 'bone'], ''], lair: ['미노타우로스의 방', ['bone', 'torch', 'cage'], 'ring'],
    rooms: [['고블린 식당', ['table', 'pot', 'barrel'], 'grid'], ['감옥', ['cage', 'bone'], 'grid'], ['버섯 동굴', ['shroom', 'bone'], 'rows'], ['창고', ['crate', 'barrel'], 'grid'], ['훈련장', ['rack', 'crate'], 'ring'], ['잊힌 무덤', ['grave', 'bone', 'torch'], 'grid']],
    foes: [['slime', 0, 5], ['goblin', 0, 4], ['bat', 20, 3], ['spear', 35, 3]] },
  { id: 'abbey', n: '설산 수도원', d: '기도 소리가 거슬린다. 우리 쪽 기도가 더 정성스럽다.', hp: 5, dmg: 3.3, rew: 2.4, boss: 'bishop', pack: 9,
    ground: '#c9c4ba', dark: '#b9b3a8', light: '#d9d5cb', path: '#aebbc4', rug: '#3f6b8c', floor: 'slab', wall: 'stone', cap: '#dfe9ed', capL: '#f6fafa', face: '#8f9aa5', dim: .14, things: ['statue', 'bell', 'chapel'], deco: 'pine',
    gate: ['눈 덮인 정문', ['pine', 'crate', 'torch'], ''], lair: ['대예배당', ['torch', 'bench'], 'rows'],
    rooms: [['예배실', ['bench', 'torch'], 'rows'], ['도서실', ['shelf', 'table'], 'grid'], ['수사들의 무덤', ['grave', 'pine'], 'grid'], ['식당', ['table', 'pot'], 'grid'], ['약초밭', ['crop', 'pot'], 'rows'], ['포도주 창고', ['barrel', 'crate'], 'grid']],
    foes: [['novice', 0, 6], ['paladin', 25, 3], ['priest', 30, 1.6], ['hunter', 40, 2]] },
  { id: 'forest', n: '엘프의 숲', d: '자연을 사랑하는 자들. 그런데 자연은 불에 잘 탄다.', hp: 8, dmg: 4.5, rew: 3.5, boss: 'queen', pack: 10,
    ground: '#4a7a50', dark: '#3d6944', light: '#5f9162', path: '#8a8656', rug: '#7a4a3a', floor: 'grass', wall: 'leaf', cap: '#1d3b2e', capL: '#2b5540', capH: '#447a58', blob: 1, dim: .34, things: ['treehouse', 'mushroom', 'statue'], deco: 'fern',
    gate: ['숲 가장자리', ['fern', 'shroom'], ''], lair: ['여왕의 뜰', ['flower', 'shroom', 'torch'], 'ring'],
    rooms: [['사냥꾼 야영지', ['rack', 'crate', 'torch'], 'ring'], ['버섯 군락', ['shroom', 'fern'], 'rows'], ['고대 석상 터', ['grave', 'fern'], 'grid'], ['엘프 과수원', ['crop', 'flower'], 'rows'], ['늑대 굴', ['bone', 'fern'], ''], ['달빛 샘', ['flower', 'pot', 'fern'], 'ring']],
    foes: [['wolf', 0, 5], ['elf', 0, 3], ['treant', 25, 2], ['bat', 40, 2]] },
  { id: 'castle', n: '왕도', d: '여기만 무너뜨리면 세상은 끝이다. 물론 시작이기도 하다.', hp: 10.5, dmg: 5, rew: 5, boss: 'hero', pack: 11,
    ground: '#a88f7a', dark: '#99806c', light: '#b89f89', path: '#a13f38', rug: '#a13f38', floor: 'slab', wall: 'stone', cap: '#4a3140', capL: '#6d4a58', face: '#b9a48f', dim: .22, things: ['tower', 'statue', 'house'], deco: 'flag',
    gate: ['성문 앞', ['flag', 'crate', 'torch'], ''], lair: ['왕좌의 방', ['flag', 'torch'], 'ring'],
    rooms: [['연회장', ['table', 'pot', 'barrel'], 'grid'], ['무기고', ['rack', 'crate'], 'grid'], ['왕실 서재', ['shelf', 'table'], 'grid'], ['근위대 막사', ['bench', 'rack'], 'rows'], ['왕실 정원', ['flower', 'crop', 'pot'], 'rows'], ['지하 감옥', ['cage', 'bone', 'torch'], 'grid']],
    foes: [['soldier', 0, 6], ['knight', 20, 3], ['mage', 25, 2.5], ['priest', 50, 1], ['elf', 40, 2]] },
];
// 클리어 조건. 스테이지마다 기본 조건이 다르고, 악명을 올릴 때마다 다음 조건으로 바뀐다
const GOALS = [
  { k: 'burn', n: '방화', d: '표시된 건물 6채를 전부 부순다. 보스는 무시해도 된다.' },
  { k: 'keys', n: '열쇠 찾기', d: '열쇠지기 셋을 잡아 잠긴 보스 방을 열고, 보스를 처치한다.' },
  { k: 'altar', n: '제단 오염', d: '광신이가 제단 세 곳에서 의식을 마치게 지킨다. 그러면 보스가 뛰쳐나온다.' },
  { k: 'purge', n: '몰살', d: '맵에 있는 적을 하나도 남기지 않는다.' },
  { k: 'ward', n: '수호석 파괴', d: '수호석 넷이 서 있는 동안 보스는 무적인 채로 잠들어 있다. 전부 부숴 깨우고 처치한다.' },
];
const goalOf = (stage, threat) => GOALS[(stage + threat) % GOALS.length];
const THREAT_MAX = 15;
const threatMul = t => Math.pow(1.24, t);

// 바보짓. 한가할 때는 멀쩡하다가 위급해지면 터진다. w: 비중, t: 지속(초)
const DUMB = {
  trip:  { n: '넘어짐', w: 5, t: 1.6, say: ['으악!', '하필 여기 돌이!', '로브가 길어서…', '잠깐만 잠깐만 잠깐만'] },
  pray:  { n: '기도 중', w: 5, t: 2.2, say: ['지금은 기도 시간이라…', '악마님 악마님 악마님…', '위급할수록 기도를!'] },
  brave: { n: '객기', w: 1.5, t: 1.8, say: ['나는 선택받은 몸이다!', '다 덤벼라!', '악마님이 보고 계신다!'] },
  aim:   { n: '헛다리', w: 1.5, t: 2.2, say: ['저쪽이다!', '맞은 것 같은데요?', '눈 감고 쏘는 중입니다'] },
};
const OMEN = ['어…?', '앗, 발밑이…', '갑자기 신앙심이…', '아 맞다'];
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

// Each row gives a concrete condition and a different use for the reward slot.
// Keep the IDs stable. New rows are appended to their own group.
export const buildPoolVersion = 4;

const routes = {
  run: ['顺子', '↗', [4,8,9]],
  flush: ['同花', '♣', [5,8,9]],
  sets: ['同点组合', '▦', [1,2,3,6,7]],
  bids: ['竞拍银筹', '◉', []],
  cards: ['摸牌取舍', '♧', []],
  rally: ['追分', '✧', [0,1,2,3,4,5,6,7,8,9]],
  guard: ['防守', '⬡', [0,1,2,3,4,5,6,7,8,9]],
  recover: ['恢复', '♥', [0,1,2,3,4,5,6,7,8,9]],
  counter: ['反击', '⚑', [0,1,2,3,4,5,6,7,8,9]],
};

const routeRewards = {
  percent: n => '基础手分加 ' + n + '%',
  points: n => '另得 ' + n + ' 分',
  silver: n => '亮牌后得 ' + n + ' 银',
  shield: n => '亮牌后得 ' + n + ' 盾',
  heal: n => '亮牌后回 ' + n + ' 血',
  attack: n => '亮牌后备好 ' + n + ' 点额外攻击',
  shape: () => '',
};
const requirements = {
  straight: '以普通顺子亮牌', streak: '以同花顺亮牌', royal: '以皇家同花顺亮牌',
  flush: '以普通同花亮牌', pair: '以一对亮牌', pairs: '以两对亮牌', trip: '以三条亮牌',
  house: '以葫芦亮牌', four: '以四条亮牌', highCard: '以高牌亮牌',
  natural: '计分牌都是原点数牌', plain: '只有原点数和原花色的计分牌',
  mixed: '用了改点或复制的计分牌', low: '计分牌最高不超过 8', middle: '计分牌都在 4～10',
  small: '计分牌最高不超过 10', large: '至少一张计分牌为 Q、K 或 A',
  court: '至少两张计分牌为 J、Q 或 K', ace: '计分牌含 A',
  red: '计分牌多数是红色', black: '计分牌多数是黑色', monoRed: '计分牌全是红色',
  monoBlack: '计分牌全是黑色', fourSuits: '计分牌集齐四种花色',
  twoSuits: '计分牌恰好有两种花色', threeSuits: '计分牌恰好有三种花色',
  five: '主手用了五张牌', short: '主手至多用了三张牌',
  noPassengers: '主手每张都计分', passengers: '主手里有陪张',
  highPair: '计分牌里有一对 J 或更高', lowPair: '计分牌里有一对 2～6',
  suitedHigh: '计分牌含 10、J 或 Q 且花色相同', nearAce: '计分牌同时有 A 和 2',
  smallStart: '计分牌至少有一张 2 或 3',
  wonOne: '本战恰好中标一次', wonTwice: '本战中标至少两次',
  wonThree: '本战中标至少三次', noWin: '本战没有中标',
  firstWin: '第一批明牌中标', endWin: '第四批明牌中标',
  alone: '至少一次以 1 银独自拿到明牌', noContest: '两次中标都无人争抢',
  duelWin: '赢过一张有争抢的牌', duelLoss: '本战有竞拍没拿到牌',
  oneGold: '全战恰好出过一次金筹', noGold: '全战全程只花银筹',
  lowBuy: '中标拿过 2～6 的牌', highBuy: '中标拿过 J、Q、K 或 A',
  heartBuy: '中标拿过红桃', clubBuy: '中标拿过梅花',
  allBuySuits: '中标牌至少有三种花色', noLateGold: '最后两批未出金筹',
  thrift: '四批合计花费至多 4 银', spent: '四批合计花费至少 8 银',
  narrowLoss: '至少两次竞拍落标', faceTrade: '中标的人头牌至少两张',
  firstBlind: '第一批选择抽牌', endBlind: '第四批选择抽牌',
  blind: '至少有一批选择抽牌', blindTwice: '至少两批选择抽牌',
  fresh: '正好一批选择抽牌', noBlind: '本战没有盲抽',
  pass: '至少有一批选择跳过', passTwice: '至少两批选择跳过',
  passThree: '至少三批选择跳过', noPass: '四批都主动竞拍或抽牌',
  firstPass: '第一批选择跳过', endPass: '第四批选择跳过',
  blindAndWin: '盲抽之后再中标一张明牌',
  passAndWin: '跳过之后再中标一张明牌',
  lossAndWin: '落标之后再中标一张明牌',
  firstWinThenPass: '先中标，再跳过一次',
  lowCoins: '亮牌时剩余不超过 5 银', savedCoins: '亮牌时至少剩 12 银',
  behind: '本战开始时位于后半区', tail: '本战开始时是末位',
  didNotLead: '上一战牌分未拿第一', changedPlan: '和上一战亮出的牌型不同',
  noHighHand: '亮出的牌型是一对、两对或三条',
  losingRun: '连续两战没有拿到最高牌分', noBackThree: '备牌里至少留三张',
  pairBack: '备牌里有一对', spreadBack: '备牌有两种花色',
  reserveHigh: '备牌含一张 8 或更大的牌', lowHp: '亮牌时只剩 1～3 血',
  halfHp: '亮牌时生命不超过一半', fullHp: '满血亮牌',
  shieldEmpty: '亮牌时没有护盾', attackEmpty: '亮牌时没有待用的额外攻击',
  hitLast: '上一战承受过实伤', nearlyLost: '上一战承受至少 2 点实伤',
  fourFlush: '四张同花且保留原花色，再搭一张异花时可组成普通同花',
  shortRun: '四张原点数牌连号且最高不超过 10 时可组成普通顺子',
  lowGap: '五张原点数牌在 2～9 之间且中间缺一点时可组成普通顺子',
};

const auctionTools = {
  '起锤零钱': ['bid',1,'lowWin',3,'第一批出价时用。竞得 2～6，回 3 银。'],
  '最后一槌': ['bid',4,'contestWin',4,'第四批出价时用。抢赢有竞争的明牌，回 4 银。'],
  '低价记账贴': ['bid',0,'soloSilver',3,'只出 1 银买明牌时用。独自中标得 3 银。'],
  '第三锤小票': ['bid',3,'win',3,'第三批出价时用。中标得 3 银。'],
  '金筹车票': ['bid',0,'goldLoss',3,'出金筹竞拍时用。落标返 3 银。'],
  '放回银袋': ['bid',0,'silverLoss',2,'只出银竞拍时用。落标返 2 银。'],
  '避价收据': ['pass',0,'lowPick',2,'跳过时用。分到 2～6 就得 2 银。'],
  '等牌雨伞': ['pass',1,'highPick',3,'第一批跳过时用。分到 J、Q、K 或 A 就得 3 银。'],
  '吃茶留钱': ['pass',4,'pass',2,'第四批跳过时用。立即回 2 银。'],
  '逆流摸牌票': ['blind',0,'lowPick',3,'抽牌时用。摸到 2～6 就得 3 银。'],
  '提灯进场': ['blind',1,'blind',1,'第一批抽牌时用。返 1 银。'],
  '最后一张空签': ['blind',4,'highPick',3,'第四批抽牌时用。摸到 J、Q、K 或 A 就得 3 银。'],
};
export const auctionMove = {bid:'出价',pass:'跳过',blind:'抽牌'};
export function auctionToolAllowed(item,kind,batch,silver,gold) {
  const detail = item?.auction;
  if (!detail || detail.kind!==kind || (detail.batch && detail.batch!==batch)) return false;
  if (detail.when==='soloSilver') return silver===1 && gold===0;
  if (detail.when==='goldLoss') return gold>0;
  if (detail.when==='silverLoss') return silver>0 && gold===0;
  return true;
}
export function auctionToolPrize({when,amount},won,contenders,card) {
  const result = {
    lowWin: won && card?.rank<=6, contestWin: won && contenders>1,
    soloSilver: won && contenders===1, win: won, goldLoss: !won, silverLoss: !won,
    lowPick: card?.rank<=6, highPick: card?.rank>=11, pass:true, blind:true,
  };
  return result[when] ? amount : 0;
}
const shortChecks = {
  straight:'亮普通顺子',streak:'亮同花顺',royal:'亮皇家同花顺',flush:'亮普通同花',
  pair:'亮一对',pairs:'亮两对',trip:'亮三条',house:'亮葫芦',four:'亮四条',highCard:'亮高牌',
  natural:'原点数牌',plain:'原点数与花色',mixed:'改点或复制牌',
  firstWin:'首批中标',endWin:'末批中标',alone:'1 银独自中标',noContest:'两次独自中标',
  faceTrade:'中标两张 J／Q／K',wonOne:'只中标一次',wonTwice:'至少中标两次',
  wonThree:'至少中标三次',thrift:'一战最多花 4 银',spent:'一战至少花 8 银',
  firstBlind:'首批抽牌',endBlind:'末批抽牌',blindTwice:'至少抽牌两次',
  firstPass:'首批跳过',endPass:'末批跳过',passTwice:'至少跳过两次',
  passThree:'至少跳过三次',
  blindAndWin:'先抽牌再中标',passAndWin:'先跳过再中标',lossAndWin:'落标后再中标',
  behind:'后半区开战',tail:'末位开战',changedPlan:'换一种牌型',didNotLead:'上一战未领先',
  lowHp:'只剩 1～3 血',halfHp:'半血或更少',noBackThree:'留 3 张备牌',pairBack:'备牌有一对',
  noHighHand:'一对、两对或三条',fourFlush:'四同花添一异花',shortRun:'4 张小牌可成顺',lowGap:'小牌顺子可缺一点',
};
function resultShort(reward,n) {
  return {percent:'+'+n+'%',points:'+'+n+' 分',silver:'+'+n+' 银',
    shield:'+'+n+' 盾',heal:'+'+n+' 血',attack:'+'+n+' 攻'}[reward] || '';
}
const routeIcons = {run:'gap',flush:'redFusion',sets:'mirror',bids:'ledger',cards:'peek',
  rally:'lantern',guard:'guardPin',recover:'heal',counter:'fist'};
const groups = [];
function add(family, kind, rows) {
  const [category, glyph, types] = routes[family];
  for (const [index, row] of rows.entries()) {
    const [name, tier, condition, reward, amount] = row;
    const auction = kind==='tool' ? auctionTools[name] : null;
    const checks = condition.split('+');
    if (!checks.every(check => requirements[check]) || !routeRewards[reward])
      throw Error('物品条件有误 ' + name);
    const shape = reward === 'shape';
    const timing = auction ? 'auction' :
      ['silver','heal','shield','attack'].includes(reward) ? 'receipt' : 'hand';
    const desc = auction ? auction[4] : checks.map(check => requirements[check]).join('，') +
      (shape ? '。' : '，' + routeRewards[reward](amount) + '。');
    const main = checks[0];
    const trigger = shortChecks[main] ?? requirements[main];
    const batch = auction?.[1] ? '第 ' + auction[1] + ' 批' : '';
    const short = auction ? batch + auctionMove[auction[0]] + ' · 最多 +' + auction[3] + ' 银' :
      trigger + (shape ? '' : ' · ' + resultShort(reward,amount));
    const id = 'build-' + family + '-' + (kind === 'relic' ? 'r' : 't') + (index + 1);
    groups.push({
      id, name, tier, kind, category, glyph,
      icon: family==='flush' && checks.includes('monoBlack') ? 'darkFusion' : routeIcons[family],
      aim: auction ? 'auction' : kind === 'tool' ? 'self' : 'plan',
      desc, short, extra: false, pool: buildPoolVersion,
      ...(auction ? {auction:{kind:auction[0],batch:auction[1],when:auction[2],amount:auction[3]}} :
        kind==='tool' ? {duration:'battle'} : {}),
      build: { family, types, checks, reward, amount, timing, survival: ['guard','recover','counter'].includes(family) },
    });
  }
}

function occurrences(cards) {
  const counts = new Map();
  for (const card of cards) counts.set(card.rank, (counts.get(card.rank) || 0) + 1);
  return [...counts];
}
export const isOriginalRank = card => !card.copy && /^[shcd](?:[2-9]|1[0-4])$/.test(card.id) &&
  Number(card.id.slice(1)) === card.rank;
export const longStreet = {
  id: 'build-run-r1',
  short: '顺子原点数 4 张 +35% / 5 张 +70%',
  desc: '普通顺子中，4 张原点数牌加基础手分的 35%，5 张加 70%，取高一档。只数参与成顺的牌，复制牌除外。',
  example: '比如用四张搭桥把 4♣、5♥、7♠、8♦ 凑成顺子，四张原点数加 35%。补一张原点数的 6♣，五张一起成顺，加 70%。',
};
const belongs = (cards, predicate) => cards.filter(predicate).length;
const suitCount = cards => new Set(cards.map(card=>card.suit)).size;
const ranksOf = cards => cards.map(card=>card.rank);
const isRed = card => card.suit === 'h' || card.suit === 'd';
const patternTypes = {
  highCard:0,pair:1,pairs:2,trip:3,straight:4,flush:5,house:6,four:7,streak:8,royal:9,
};
const handChecks = {
  ...Object.fromEntries(Object.entries(patternTypes).map(([key,type])=>[key, f=>f.type===type])),
  natural:({counted})=>counted.every(isOriginalRank),
  plain:({counted})=>counted.every(card=>isOriginalRank(card) && card.id[0]===card.suit),
  mixed:({counted})=>counted.some(card=>!isOriginalRank(card)),
  low:({counted})=>Math.max(...ranksOf(counted))<=8,
  middle:({counted})=>counted.every(card=>card.rank>=4 && card.rank<=10),
  small:({counted})=>counted.every(card=>card.rank<=10),
  large:({counted})=>counted.some(card=>card.rank>=12),
  court:({counted})=>belongs(counted,card=>card.rank>=11 && card.rank<=13)>=2,
  ace:({counted})=>counted.some(card=>card.rank===14),
  red:({counted})=>belongs(counted,isRed)>counted.length/2,
  black:({counted})=>belongs(counted,card=>!isRed(card))>counted.length/2,
  monoRed:({counted})=>counted.every(isRed),
  monoBlack:({counted})=>counted.every(card=>!isRed(card)),
  fourSuits:({counted})=>suitCount(counted)===4,
  twoSuits:({counted})=>suitCount(counted)===2,
  threeSuits:({counted})=>suitCount(counted)===3,
  five:({main})=>main.length===5,
  short:({main})=>main.length<=3,
  noPassengers:({main,counted})=>main.length===counted.length,
  passengers:({main,counted})=>main.length>counted.length,
  highPair:({counted})=>occurrences(counted).some(([rank,count])=>rank>=11 && count>=2),
  lowPair:({counted})=>occurrences(counted).some(([rank,count])=>rank<=6 && count>=2),
  suitedHigh:({counted})=>suitCount(counted)===1 && counted.some(card=>[10,11,12].includes(card.rank)),
  nearAce:({counted})=>counted.some(card=>card.rank===14) && counted.some(card=>card.rank===2),
  smallStart:({counted})=>counted.some(card=>card.rank<=3),
  noHighHand:({type})=>[1,2,3].includes(type),
  noBackThree:({backup})=>backup.length>=3,
  pairBack:({backup})=>occurrences(backup).some(([,count])=>count>=2),
  spreadBack:({backup})=>suitCount(backup)>=2,
  reserveHigh:({backup})=>backup.some(card=>card.rank>=8),
};
const count = (rows, predicate) => rows.filter(predicate).length;
const wentThen = (rows, first, second) => {
  const before = rows.findIndex(first);
  return before !== -1 && rows.slice(before+1).some(second);
};
const won = row => row.kind==='bid' && row.won;
const lost = row => row.kind==='bid' && !row.won;
const blind = row => row.kind==='blind';
const pass = row => row.kind==='pass';
const draftChecks = {
  wonOne:rows=>count(rows,won)===1, wonTwice:rows=>count(rows,won)>=2,
  wonThree:rows=>count(rows,won)>=3, noWin:rows=>!rows.some(won),
  firstWin:rows=>rows[0]&&won(rows[0]), endWin:rows=>rows[3]&&won(rows[3]),
  alone:rows=>rows.some(row=>won(row)&&row.contenders===1&&row.silver===1&&!row.gold),
  noContest:rows=>count(rows,won)===2&&rows.every(row=>!won(row)||row.contenders===1),
  duelWin:rows=>rows.some(row=>won(row)&&row.contenders>1),
  duelLoss:rows=>rows.some(lost), oneGold:rows=>rows.reduce((a,row)=>a+row.gold,0)===1,
  noGold:rows=>rows.every(row=>!row.gold),
  lowBuy:rows=>rows.some(row=>won(row)&&row.rank<=6), highBuy:rows=>rows.some(row=>won(row)&&row.rank>=11),
  heartBuy:rows=>rows.some(row=>won(row)&&row.suit==='h'), clubBuy:rows=>rows.some(row=>won(row)&&row.suit==='c'),
  allBuySuits:rows=>new Set(rows.filter(won).map(row=>row.suit)).size>=3,
  noLateGold:rows=>rows.slice(2).every(row=>!row.gold),
  thrift:rows=>rows.reduce((a,row)=>a+row.silver,0)<=4, spent:rows=>rows.reduce((a,row)=>a+row.silver,0)>=8,
  narrowLoss:rows=>count(rows,lost)>=2, faceTrade:rows=>count(rows,row=>won(row)&&[11,12,13].includes(row.rank))>=2,
  firstBlind:rows=>rows[0]&&blind(rows[0]), endBlind:rows=>rows[3]&&blind(rows[3]),
  blind:rows=>rows.some(blind), blindTwice:rows=>count(rows,blind)>=2,
  fresh:rows=>count(rows,blind)===1, noBlind:rows=>!rows.some(blind),
  pass:rows=>rows.some(pass), passTwice:rows=>count(rows,pass)>=2, passThree:rows=>count(rows,pass)>=3,
  noPass:rows=>rows.every(row=>!pass(row)),
  firstPass:rows=>rows[0]&&pass(rows[0]), endPass:rows=>rows[3]&&pass(rows[3]),
  blindAndWin:rows=>wentThen(rows,blind,won), passAndWin:rows=>wentThen(rows,pass,won),
  lossAndWin:rows=>wentThen(rows,lost,won), firstWinThenPass:rows=>wentThen(rows,won,pass),
};
const seatChecks = {
  lowCoins:({silver})=>silver<=5, savedCoins:({silver})=>silver>=12,
  behind:({draftPosition})=>draftPosition?.behind, tail:({draftPosition})=>draftPosition?.tail,
  didNotLead:({draftPosition})=>draftPosition?.oldRank>1,
  changedPlan:({draftPosition,type})=>draftPosition?.oldType!=null && draftPosition.oldType!==type,
  losingRun:({draftPosition})=>draftPosition?.noLead>=2,
  lowHp:({hp})=>hp<=3, halfHp:({hp,maxHp})=>hp*2<=maxHp,
  fullHp:({hp,maxHp})=>hp===maxHp, shieldEmpty:({shield})=>!shield,
  attackEmpty:({attack})=>!attack, hitLast:({draftPosition})=>draftPosition?.oldHit>0,
  nearlyLost:({draftPosition})=>draftPosition?.oldHit>=2,
};

export const buildCheckKind = key => Object.hasOwn(draftChecks,key) ? 'draft' :
  Object.hasOwn(seatChecks,key) ? 'seat' : 'hand';
export function matchesBuildItem(profile, facts) {
  if (profile.types.length && !profile.types.includes(facts.type)) return false;
  return profile.checks.every(check=>Object.hasOwn(draftChecks,check)
    ? facts.draftTrace?.length===4 && draftChecks[check](facts.draftTrace)
    : Object.hasOwn(seatChecks,check) ? seatChecks[check](facts) : handChecks[check]?.(facts));
}
export function handBuildAward(item, facts, basePoints, tieredStreet) {
  const { build } = item;
  let amount = build.amount;
  let name = item.name;
  if (tieredStreet && item.id === longStreet.id) {
    if (facts.type !== patternTypes.straight) return null;
    const originals = facts.counted.filter(isOriginalRank).length;
    if (originals < 4) return null;
    amount = originals === 5 ? 70 : 35;
    name += ' · ' + originals + ' 张原点数 +' + amount + '%';
  } else if (!matchesBuildItem(build, facts)) {
    return null;
  }
  const bonus = build.reward === 'percent' ? Math.floor(basePoints * amount / 100) : amount;
  return { name, bonus };
}
export function buildShape(profile, cards) {
  if (profile.reward!=='shape') return false;
  switch(profile.checks[0]) {
    case 'fourFlush':
      return cards.length===5 && suitCount(cards)===2 &&
        ['s','h','c','d'].some(suit=>belongs(cards,card=>card.suit===suit&&card.id[0]===suit&&!card.copy)===4);
    case 'shortRun':
      return cards.length===4 && cards.every(isOriginalRank) && new Set(ranksOf(cards)).size===4 &&
        Math.max(...ranksOf(cards))<=10 && Math.max(...ranksOf(cards))-Math.min(...ranksOf(cards))===3;
    case 'lowGap':
      return cards.length===5 && cards.every(isOriginalRank) && new Set(ranksOf(cards)).size===5 &&
        Math.min(...ranksOf(cards))>=2 && Math.max(...ranksOf(cards))<=9 &&
        Math.max(...ranksOf(cards))-Math.min(...ranksOf(cards))===5;
  }
  return false;
}

add('run','relic',[
  ['长街顺路',2,'straight+natural+five+noPassengers','percent',70],
  ['矮阶拾级',1,'straight+low','points',890],
  ['中庭折线',1,'straight+middle','points',780],
  ['高塔连梯',2,'straight+large+five+noPassengers','percent',66],
  ['顺水红帆',2,'straight+red','points',460],
  ['暗巷黑梯',1,'straight+black','percent',25],
  ['四门回环',3,'straight+fourSuits','percent',36],
  ['同路有伴',1,'straight+twoSuits','points',640],
  ['回头见 A',2,'straight+nearAce','points',640],
  ['巧笔补线',2,'straight+mixed','points',610],
  ['短街通行',3,'shortRun','shape'],
  ['银钩直路',2,'straight+noPassengers+firstWin','silver',4],
  ['雨夜长沿',2,'streak+plain','percent',23],
  ['王阶礼金',3,'royal+noGold','silver',5],
]);
add('run','tool',[
  ['缺口路标',2,'lowGap','shape'],
  ['石阶头彩',2,'straight+smallStart','points',850],
  ['顶楼车票',2,'straight+ace','percent',35],
  ['双轨印',1,'straight+twoSuits+natural','percent',31],
  ['彩桥票',2,'straight+threeSuits','points',530],
  ['折弯邮笺',1,'straight+mixed+five','points',660],
  ['铺路零钱',2,'straight+passAndWin','silver',4],
  ['买断路证',2,'straight+spent','silver',5],
  ['无客连签',2,'straight+noPassengers+thrift','silver',4],
  ['低阶银条',1,'straight+small+lowCoins','silver',4],
  ['短程快递',1,'straight+short','points',520],
  ['火车窗',3,'streak+large','percent',26],
  ['暗轨灯',2,'streak+monoBlack','percent',23],
  ['红绸车票',2,'streak+monoRed','points',1120],
  ['过站金铃',3,'royal+didNotLead','silver',6],
  ['彩灯首站',3,'straight+fourSuits+noPassengers','percent',55],
]);

add('flush','relic',[
  ['同袍印',2,'flush+plain','percent',30],
  ['织边徽',3,'fourFlush','shape'],
  ['海蓝小帆',1,'flush+low','points',690],
  ['团锦章',1,'flush+large','percent',20],
  ['白织炭纹',2,'flush+monoBlack+twoSuits','percent',31],
  ['朱砂双线',2,'flush+monoRed+twoSuits','percent',32],
  ['珠袖藏锋',2,'flush+court','percent',28],
  ['单色王冠',2,'flush+ace','points',620],
  ['裁云银剪',1,'flush+mixed','points',570],
  ['绸市红利',2,'flush+heartBuy','silver',4],
  ['暮色铺租',1,'flush+clubBuy','silver',3],
  ['顺织法',3,'streak+natural+small','percent',32],
  ['夜宴牌匣',3,'royal+monoBlack','percent',20],
  ['盛装进门',2,'flush+endWin','silver',5],
]);
add('flush','tool',[
  ['染坊头油',1,'flush+plain+small','points',890],
  ['五色去杂',2,'flush+large+twoSuits','percent',29],
  ['绣楼押金',1,'flush+firstPass','silver',4],
  ['花衣新客',2,'flush+blindAndWin','silver',5],
  ['冷缎结绳',1,'flush+monoBlack+large','points',780],
  ['暖缎结绳',1,'flush+monoRed+smallStart','percent',32],
  ['黑绢收据',2,'flush+monoBlack+thrift','silver',4],
  ['晴锦买路钱',2,'flush+monoRed+spent','silver',5],
  ['收针牌',1,'flush+mixed+court','percent',29],
  ['细雨纺轮',1,'flush+middle','points',750],
  ['袖袋小票',1,'flush+noGold+lowCoins','silver',4],
  ['织锦挂坠',3,'streak+plain+small','percent',36],
  ['双影绒线',2,'streak+black+ace','percent',28],
  ['红霞束口',2,'streak+red+smallStart','points',1400],
  ['殿前文书',3,'royal+plain','percent',27],
  ['花房补券',2,'flush+tail','silver',5],
  ['蝴蝶钮扣',2,'flush+twoSuits+small','points',1160],
]);

add('sets','relic',[
  ['巷口双契',1,'pairs+natural','percent',34],
  ['成双补给',2,'pairs+lowPair+firstWin','silver',4],
  ['对席茶钱',1,'pair+short+noPassengers','points',370],
  ['两头成约',1,'pairs+highPair','points',520],
  ['三枝铜印',2,'trip+twoSuits','percent',29],
  ['三点同心',1,'trip+small','points',570],
  ['满屋奉茶',2,'house+plain','percent',32],
  ['小炉葫芦',1,'house+small','points',960],
  ['一门双贵',2,'house+highPair','percent',27],
  ['三色全屋',2,'house+threeSuits','percent',25],
  ['来客清单',2,'house+wonTwice','silver',4],
  ['凑桌谢礼',1,'pairs+passAndWin','silver',3],
  ['四面柜匠',3,'four+natural+fourSuits','percent',30],
  ['清册三印',2,'four+mixed+court','points',580],
  ['对门报喜',1,'pair+ace+blind','silver',3],
]);
add('sets','tool',[
  ['一对快票',1,'pair+lowPair+short','points',470],
  ['双色双牌',1,'pairs+red','percent',34],
  ['黑石合契',1,'pairs+black+noPassengers','points',610],
  ['两对借座',1,'pairs+passengers','points',610],
  ['贵客双牌',2,'pairs+large+fourSuits','percent',36],
  ['三响铃',1,'trip+plain','percent',31],
  ['三枚铜针',1,'trip+middle+noPassengers','points',630],
  ['三角银券',2,'trip+fresh','silver',4],
  ['牌桌迎客',2,'house+five+plain','points',1050],
  ['葫芦养家',2,'house+savedCoins','silver',5],
  ['弯梁喜字',2,'house+smallStart','percent',32],
  ['客厅红帖',2,'house+red+mixed','percent',30],
  ['四角地契',3,'four+plain+large','percent',33],
  ['暗号四印',2,'four+small+fourSuits','percent',32],
  ['花灯连张',2,'trip+large+thrift','silver',4],
  ['两对找零',1,'pairs+duelLoss','silver',4],
  ['干净三张',2,'trip+threeSuits+noPassengers','percent',36],
]);

add('bids','relic',[
  ['首标账簿',1,'firstWin+noGold','silver',2],
  ['尾桌封签',1,'endWin+thrift','silver',3],
  ['冷门拾遗',1,'alone+lowBuy','silver',3],
  ['硬牌行家',2,'duelWin+highBuy','silver',3],
  ['落标再来',2,'lossAndWin','silver',3],
  ['克制出金',2,'oneGold+noLateGold','silver',3],
  ['乡场摊主',1,'lowBuy+noBlind','silver',2],
  ['花色收藏家',3,'allBuySuits','silver',5],
  ['小拍两得',2,'wonTwice+thrift','silver',4],
  ['静桌识货',2,'noContest','percent',32],
  ['双冠买办',3,'faceTrade','points',680],
  ['红摊讲价',1,'heartBuy+duelLoss','silver',3],
  ['暗巷开张',1,'clubBuy+firstPass','silver',3],
  ['一槌退场',2,'wonOne+firstWinThenPass','silver',4],
  ['银市守底',2,'spent+noWin','silver',4],
]);
add('bids','tool',[
  ['起锤零钱',1,'firstWin+fresh','silver',4],
  ['最后一槌',2,'endWin+duelWin','silver',5],
  ['低价记账贴',1,'alone+thrift','silver',4],
  ['避价收据',1,'noContest+noGold','silver',4],
  ['第三锤小票',3,'wonThree','silver',6],
  ['金筹车票',2,'oneGold+duelWin','silver',5],
  ['放回银袋',2,'oneGold+noWin','silver',4],
  ['压袋券',1,'wonOne+savedCoins','silver',4],
  ['袖底省银',1,'noGold+lowCoins+wonTwice','silver',4],
  ['交错花纹',2,'allBuySuits+noGold','silver',6],
  ['人头缴票',2,'faceTrade+spent','silver',6],
  ['梅摊谢礼',1,'clubBuy+lowBuy+noGold','silver',4],
  ['红摊金签',2,'heartBuy+oneGold','silver',5],
  ['来迟手牌',1,'endWin+firstPass','silver',4],
  ['双落凭条',2,'narrowLoss+noWin','silver',5],
  ['省下金筹',1,'noLateGold+wonTwice','silver',4],
  ['零散筹箱',1,'thrift+passTwice','silver',3],
  ['多拍回执',2,'noPass+spent+wonOne','silver',5],
]);

add('cards','relic',[
  ['先摸后买',2,'blindAndWin','silver',3],
  ['晚抽零钱',1,'endBlind+noGold','silver',2],
  ['盲行熟客',2,'blindTwice+noWin','silver',3],
  ['先让再取',1,'passAndWin+lowBuy','silver',3],
  ['三度礼让',2,'passThree+noBlind','silver',3],
  ['不留空回',1,'firstBlind+wonTwice','silver',3],
  ['关灯过门',1,'endPass+wonOne','silver',3],
  ['牌堆旅站',2,'blind+savedCoins','silver',3],
  ['省手银包',1,'fresh+thrift','silver',2],
  ['晚桌回访',2,'noPass+endBlind','silver',3],
  ['封库安静',2,'passTwice+noWin+noBlind','silver',3],
  ['掀牌转路',2,'blindAndWin+didNotLead','silver',4],
]);
add('cards','tool',[
  ['逆流摸牌票',2,'blindTwice+lowCoins','silver',5],
  ['等牌雨伞',1,'firstPass+endBlind','silver',3],
  ['提灯进场',1,'firstBlind+endWin','silver',4],
  ['空椅理由',1,'passTwice+narrowLoss','silver',4],
  ['四更拾牌',1,'endPass+firstBlind','silver',4],
  ['过门借签',2,'passThree+wonOne','silver',5],
  ['挑空发条',1,'noWin+fresh+pass','silver',3],
  ['吃茶留钱',1,'endPass+savedCoins','silver',3],
  ['先让后翻',2,'firstPass+blindTwice','silver',4],
  ['无牌匣折扣',1,'noBlind+noGold+thrift','silver',3],
  ['赌桌回执',2,'blind+duelLoss+lowCoins','silver',5],
  ['最后一张空签',1,'endBlind+wonTwice','silver',4],
  ['三批木牌',2,'wonThree+fresh','silver',5],
  ['换条街小票',2,'passAndWin+highBuy','silver',5],
  ['无声收口',1,'firstWinThenPass+noGold','silver',4],
]);

add('rally','relic',[
  ['尾位折价',2,'tail+duelLoss','silver',4],
  ['追风车',2,'behind+changedPlan','percent',22],
  ['失败榜单',1,'losingRun+wonOne','silver',3],
  ['暗线点灯',2,'didNotLead+noHighHand','silver',3],
  ['护一家',2,'tail+house','percent',40],
  ['三牌过市',1,'trip+short+noPassengers','points',430],
  ['单张灯芯',1,'highCard+ace+noPassengers','points',190],
  ['砾石攒分',1,'highCard+low+noPassengers','points',220],
  ['轻装保底',1,'pair+plain+noPassengers','points',280],
  ['远路不跟',2,'behind+noPass+noWin','silver',4],
  ['落后留钱',1,'behind+thrift+lowCoins','silver',4],
  ['五手回头',2,'behind+straight+natural','percent',38],
]);
add('rally','tool',[
  ['攥住一角',1,'highCard+short+passengers','points',350],
  ['再试一街',1,'changedPlan+fresh','silver',4],
  ['捡回银铃',2,'tail+wonTwice','silver',5],
  ['错过两次',1,'didNotLead+narrowLoss','silver',4],
  ['保住盘缠',1,'behind+passTwice','silver',4],
  ['换路本钱',2,'changedPlan+lossAndWin','silver',5],
  ['两家借光',1,'tail+pairs','points',840],
  ['会合锦手',2,'behind+flush','percent',39],
  ['没逢锦牌',1,'tail+highCard','silver',4],
  ['两战后开张',2,'losingRun+duelWin','silver',5],
  ['短牌灯油',1,'noHighHand+lowCoins','silver',4],
  ['耐心补偿',1,'losingRun+noBlind+thrift','silver',4],
  ['好心搭座',2,'didNotLead+house+noGold','silver',5],
  ['过桥援票',2,'behind+streak','percent',40],
]);

add('guard','relic',[
  ['墙边双木',2,'pairBack+shieldEmpty','shield',1],
  ['闲牌叠砖',1,'noBackThree+spreadBack','shield',1],
  ['边角立盾',2,'reserveHigh+passTwice','shield',1],
  ['谨手迎客',2,'house+pairBack','shield',1],
  ['黑帐挡风',1,'highCard+black+reserveHigh','shield',1],
  ['湿外衣',2,'halfHp+noGold+shieldEmpty','shield',1],
]);
add('guard','tool',[
  ['空墙门栓',1,'noBackThree+lowCoins','shield',1],
  ['备用栏杆',1,'spreadBack+firstPass','shield',1],
  ['独钉备片',2,'reserveHigh+endPass','shield',1],
  ['落标铁牌',2,'narrowLoss+shieldEmpty','shield',1],
  ['四壶围墙',2,'flush+pairBack','shield',1],
  ['早晚插销',2,'endPass+hitLast','shield',1],
  ['留金铁章',1,'noGold+noWin+reserveHigh','shield',1],
]);

add('recover','relic',[
  ['雨檐疗伤',2,'lowHp+didNotLead','heal',1],
  ['双扣绷布',2,'halfHp+pairBack','heal',1],
  ['孤灯暖药',2,'lowHp+blindAndWin','heal',1],
  ['再来一盏',2,'hitLast+changedPlan','heal',1],
]);
add('recover','tool',[
  ['檐角醒神汤',1,'lowHp+noPass','heal',1],
  ['少银药包',2,'halfHp+lowCoins','heal',1],
  ['退场暖酒',2,'hitLast+passThree','heal',1],
  ['回气拴绳',2,'nearlyLost+reserveHigh','heal',1],
  ['围炉散药',2,'halfHp+pairs+natural','heal',1],
]);

add('counter','relic',[
  ['伤处还礼',2,'hitLast+trip','attack',1],
  ['薄墙响鼓',2,'lowHp+twoSuits+attackEmpty','attack',1],
  ['反打一步',2,'nearlyLost+duelWin','attack',1],
  ['静风先手',3,'straight+plain+noBlind','attack',1],
  ['低位回旗',2,'tail+spent+attackEmpty','attack',1],
]);
add('counter','tool',[
  ['城角反号',2,'attackEmpty+duelLoss+house','attack',1],
  ['铜扣回响',1,'hitLast+pairBack','attack',1],
  ['雪夜鸣笛',2,'lowHp+highBuy','attack',1],
  ['露刃竹简',2,'nearlyLost+lossAndWin','attack',1],
  ['袖响石鼓',2,'halfHp+streak','attack',1],
  ['先让后攻',2,'passAndWin+trip','attack',1],
]);

export const buildItems = Object.fromEntries(groups.map(item=>[item.id,item]));

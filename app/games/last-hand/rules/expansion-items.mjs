// This catalogue is independent of the withdrawn generated pool.
export const choicePoolVersion = 9;
const relic = (key, name, family, short, example, options = {}) =>
  ({ key, name, family, kind:'relic', tier:2, short, example, ...options });
const tool = (key, name, family, short, example, options = {}) =>
  ({ key, name, family, kind:'tool', tier:2, short, example, ...options });
const recipe = (size, type, test, adjust) => ({ size, type, test, adjust });
const originalRank = card => !card.copy && !card.rankBy && Number(card.id.slice(1))===card.rank;
const originalSuit = card => !card.copy && !card.suitBy && card.id[0]===card.suit;

const concise = {
  silverLot:'开拍前，让一张明牌只能用银筹拍',
  noBlind:'跳过并点一人，他下批不能暗抽',
  muteSkill:'锁对手一项改牌技能，可花 3 银解',
  lockCard:'对手刚拍到的牌只能防守，可花 4 银解',
  fourLimit:'对手最多亮四张，可花 5 银解',
  spyCard:'封标前，私下看一张对手的手牌',
  releaseMark:'解除自己身上的限制',
  startThree:'起手多看一张，三张留两张',
  skipForSilver:'本批不拿牌，领 5 银',
  tradeDown:'开拍前，用手牌换更小的明牌',
  publicBid:'提前公开银标，同价优先',
  threeFlush:'三张原花色牌算半分同花',
  courtTriplet:'原点数数字三条 + J/Q/K 算葫芦',
  findRank:'弃两张，找一个手里没有的 2～K',
  callHand:'开拍前报牌型，亮中加 25% 牌分',
  coverFriend:'替别人挡 1 伤，领 5 银',
  lookFirst:'花 1 银看暗牌，再花 2 银可拿走',
  cardBid:'手牌抵 3 银，拍赢才弃',
  salvage:'花 4 银，把手牌换成一张漏牌',
  mixedFlush:'同花色红、黑各两张，四点不同算同花',
  farPairs:'两对原点数相差至少 6 点，算葫芦',
  scoreFloor:'高牌或一对补到最高牌分的 1/3',
  silverGuard:'花 4 银挡掉 1 伤',
};

export const choiceRows = [
  tool('silverLot','禁金牌','bids','开拍前选一张明牌。这一批，所有人只能用银筹拍它。',
    '你给 8♥ 挂上禁金牌，想买 8♥ 的人只能出银。'),
  tool('noBlind','截暗抽','bids','前三批跳过时选一人。下一批，他只能出价或跳过。',
    '第二批点一位对手。第三批他仍可拍任何明牌，暂时不能付银抽暗牌。'),
  tool('muteSkill','禁一招','counter','前三批跳过时，选一名对手的一项主动改牌技能。本战锁住这项技能，对手可花 3 银解开。',
    '封住「造 A」后，对手仍能用「微调」。他花 3 银就能恢复「造 A」。'),
  tool('lockCard','锁一张牌','counter','前三批结算后，锁住对手刚拍到的一张牌。本战它只能留作备牌，对手可花 4 银解开。',
    '对手刚拍下 9♣，你可先锁住它。他还能用 9♣ 防守，或者花 4 银解锁后亮出。'),
  tool('fourLimit','限出四张','counter','第三批结算后选一名对手。他本手最多亮四张牌，亮牌前可花 5 银解除。',
    '对手想亮五条。他可以花 5 银保住第五张，也可以亮四条。',{scoreOnly:true}),
  tool('spyCard','偷看一张','bids','前三批封标前，选一名对手，随机看他一张未公开的手牌。只有你看到。',
    '看到对手有 8♥ 后，你可以重新决定要不要跟他争 8♣。'),
  tool('releaseMark','解围券','counter','取消自己身上的一项竞拍或亮牌限制。',
    '用这张券解除压分签，下批照样可以出价。'),
  relic('startThree','起手三选二','cards','每章一次，起手时可以多看一张，三张里留两张。',
    '看到 4♣、6♣、A♦ 时，可以留下两张梅花，第一批就追同花。'),
  relic('skipForSilver','这批不拿牌','bids','每章一次，前三批可放弃这一批拿牌，领 5 银。',
    '这一批没有你需要的牌，先拿 5 银，留到下一批抢。'),
  tool('tradeDown','拿高换低','bids','开拍前，用一张手牌换一张点数更低的明牌。换出的牌照常竞拍，你这批还可以拿一张牌。',
    '用 Q♣ 换 5♥ 接顺子。Q♣ 留在桌上供大家拍。'),
  relic('publicBid','先亮价','bids','每战一次，开拍前公开并锁定纯银报价。同价时公开标优先，公开标同价照常掷骰。',
    '你公开报 4 银，暗报 4 银的人排在你后面，但他可以报 5 银。'),
  relic('threeFlush','三张小同花','flush','三张没改过花色的同花牌可以出手，按普通同花的一半算分。生存赛打 1 伤。',
    '3♥、7♥、J♥ 三张就能出。',{recipe:recipe(3,5,f=>f.suits.size===1 && f.sorted.every(originalSuit),()=>({halfPoints:true,damage:1}))}),
  relic('courtTriplet','三条带人头','sets','三张没改点、没复制的同点数字牌，再带一张 J、Q 或 K，四张算葫芦。',
    '三张 7 等到一张 Q，就能亮四张算葫芦。',{recipe:recipe(4,6,f=>f.groups.length===2 && f.groups[0].length===3 && f.groups[0][0].rank<=10 &&
      f.groups[0].every(originalRank) && f.groups[1][0].rank>=11 && f.groups[1][0].rank<=13)}),
  tool('findRank','弃两张找一点','cards','亮牌前弃两张手牌，指定手里没有的一个点数 2～K。从牌库随机取一张该点数的牌，找不到就随机摸一张。',
    '你有 4、5、6、8 加两张散牌。弃掉散牌找 7，拿到就能亮五张顺子。'),
  relic('callHand','先报牌型','rally','每章一次，第一批明牌翻出前公开报顺子、同花或葫芦。亮出报定牌型，本手牌分加 25%。',
    '起手两张红桃可以先报同花。最后成同花，原本 4,000 分变成 5,000 分。',{scoreOnly:true}),
  relic('coverFriend','替人挡一下','guard','每章一次，别人要受伤时，你可以替他承担 1 伤，拿 5 银。自己只剩 1 血时不能用。',
    '对手本来要掉 2 血。你替他挡后，你们各掉 1 血，你拿 5 银。',{survival:true}),
  relic('lookFirst','先看后买','bids','每战一次，花 1 银先看一张暗牌。可再付 2 银拿走，或跳过本批。',
    '要找 8 时，翻到 8♥ 就再付 2 银，翻到 K♣ 可以跳过。'),
  relic('cardBid','拿牌抵价','bids','每战一次，用一张手牌抵 3 银出价。拍赢才弃掉这张牌。',
    '用 2♣ 抵 3 银抢 8♥。抢到就弃 2♣，没抢到保留它。'),
  relic('salvage','捡回漏牌','cards','亮牌前每战一次，花 4 银，用一张手牌换回本战无人拿走的一张明牌。只能换手里没有的点数。',
    '手里的 5、6、7、9 缺 8，花 4 银把散牌换成无人拿的 8♥。'),
  relic('mixedFlush','红黑拼花','flush','选两张同花色的红牌，再选两张同花色的黑牌。四张点数不同就算同花。',
    '3♥、8♥ 加 5♠、Q♠，四张一起算同花。',{recipe:recipe(4,5,f=>f.unique.length===4 && f.suits.size===2 && f.colors.filter(Boolean).length===2)}),
  relic('farPairs','远距葫芦','sets','亮两对没改点、没复制的 2～K。两对相差至少 6 点，四张算葫芦。',
    '一对 4 加一对 J，四张直接算葫芦。',{recipe:recipe(4,6,f=>f.groups.length===2 && f.groups[0].length===2 && f.top<14 &&
      f.top-f.ranks[0]>=6 && f.sorted.every(originalRank))}),
  relic('scoreFloor','差牌保底','rally','每章一次，亮高牌或一对后，可把本手分数补到本战最高牌分的三分之一。',
    '你这手 1,000 分，本战最高 9,000 分。选择保底后，本手补到 3,000 分。',{scoreOnly:true}),
  relic('silverGuard','银盾','guard','每章一次，受伤时可以花 4 银挡掉 1 伤。',
    '只剩 2 血、要挨 2 伤时，花 4 银可剩 1 血。',{survival:true}),
].map(row=>({...row, expansionChoice:true, hint:concise[row.key], aim:row.recipe?'score':'choice'}));

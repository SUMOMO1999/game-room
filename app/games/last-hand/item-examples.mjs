import { items, longStreetFor, usesBuildRules } from './rules/catalog.mjs';
import { buildExamples } from './rules/build-examples.mjs';

const samples = {
  dealer:'比如开桌设为每战发 20 银，你每战开头拿 23 银。',
  gap:'比如 4、5、7、8、9 可以组顺子，中间缺一个 6。',
  glass:'比如你原本打 2 伤，变成 4 伤。对手原本打你 2 伤，变成 3 伤。',
  loop:'比如 Q、K、A、2、3 可以连成顺子。',
  fist:'比如你的顺子原本打 2 伤，现在打 3 伤。',
  recycle1:'比如先弃 2♣ 摸一张，再弃 4♥ 摸一张，这战的两次机会就用完了。',
  recycle2:'比如你这战已经换过两张，还能再弃一张摸一张。',
  recycle3:'比如你这战已经换过三张，还能再弃一张摸一张。',
  life:'比如你还有 1 血，被打到 0 时，用掉这张并回满生命。',
  rebate:'比如领到时有 0 金，立刻变 1 金。下章开头再领 1 金。',
  bucket:'比如这手原来 1,300 分，亮牌拿 1,800 分。',
  chameleon:'比如点 4♠，再点手里的 Q♥，4♠ 就变成 4♥。',
  mirror:'比如你亮 8♠、8♥、4♥、4♣，四张已经能组成两对，分数按同花档算。',
  charm:'比如你现在 8/10 血，领取后变成 9/11 血。',
  black:'比如点 7♥，选梅花，得到 7♣。',
  red:'比如点 7♠，选方块，得到 7♦。',
  pick:'比如你没打倒对手，他还有 2 银。你只拿他现有的 2 银。',
  ace:'比如主手用一对 A，A 的点数按 14×6 算，再按牌型结算。',
  darkFusion:'比如 2♣、4♠、6♣、9♠、J♠ 一起凑同花。',
  redFusion:'比如 2♥、4♦、6♥、9♦、J♥ 一起凑同花。',
  even:'比如一对 8 的两张 8 都计分，各按 8×4 算。',
  morph:'比如把 Q♣ 变成 K♣，凑一对 K。',
  odd:'比如主手用一对 9，两张 9 各按 9×5 算。',
  prism:'比如计分牌集齐四色，牌型分 2,000 翻到 4,000，再加计分桶的 500，共 4,500 分。',
  royal:'比如主手用一对 K，两张 K 各按 13×4 算。',
  underdog:'比如你只亮 3、3、5、5，计分点数都乘 3。再带一张 K 就失效。',
  hunter:'比如把 J♣ 指定变成 8♣。',
  walker:'比如把 8♣ 指定变成 Q♣。',
  straightBoost:'比如不同花色的 4、5、6、7、8 仍显示顺子，分数用同花顺一档。',
  tweak:'比如点 6♠ 再点 ＋1，变成 7♠。',
  trinity:'比如 4♣、5♥、6♠，三张就能组普通顺子。',
  duplicate:'比如复制 Q♦，手里多一张 Q♦。两张可以同时选进主手。',
  makeAce:'比如点 7♣，它变成 A♣，手里再增加一张 A♣。',
  clone:'比如你还有一张微调片，选它就能再得到一张微调片。',
  mask:'比如在组牌时把 Q♣ 改成 J♣，面具用掉。',
  tail:'比如你出 3 银，唯一最高的朋友出 4 银。落标以后退 2 银。',
  reserve:'比如你选 4♣ 后点跳过。只要没人拍走它，你优先分到它。',
  peek:'比如抽到 4♣ 和 Q♥，点 Q♥ 保留，花费还是 2 银。',
  escrow:'比如你主动跳过，先收起 2 银，下批出价可用，剩下的退回。',
  ledger:'比如你出 1 银独自拿到梅花 4。后来选技能时点「翻账本」，3 选 1 就变成 4 选 1。',
  insure:'比如你押 1 金，对手押 2 金拿走牌，开标后你得 3 银。',
  ruler:'比如 6♥ 和 7♣ 交换花色，变成 6♣ 和 7♥。',
  needle:'比如点一对 7，先点的变成 8，后点的变成 6。',
  guardPin:'比如组牌时选 K♣ 暗扣，它留作备牌，受击时多抵 1 伤。',
  echo:'比如你打出 2 伤，对手把 2 伤全挡掉，你得 2 银。',
  lastStand:'比如剩 1 血时发动，原本 1,000 分变成 1,250 分。备牌这战不抵伤。',
  lantern:'比如现在第 2 个选道具，传灯后得 3 银，换成第 3 个选。',
  scoreBoost:'比如这手原来 1,000 分，发动后亮牌拿 1,500 分。',
  adrenaline:'比如你本战没拿到出手机会。下一战拿到时，多打 1 伤。',
  barrier:'比如这战对手打你 4 伤，发动后这 4 伤全挡掉。',
  shifter:'比如选 9♥ 再选梅花，手里的牌变成 9♣。',
  goldenCoin:'比如选到它时有 0 金，立刻变 1 金。',
};
export function itemExample(id, version) {
  const street = longStreetFor(id, version);
  if (street) return street.example;
  if (buildExamples[id]) return buildExamples[id];
  const item=items[id], effect=item.effect || id;
  if (effect === 'scoreBoost' && usesBuildRules(version)) return '比如牌分 5,500 乘 1.5 得 8,250，再加长街顺路的 3,850，共 12,100 分。';
  if (effect==='makeAce' && version<2) return '比如点 7♣，它变成一张 A♣。';
  if (effect==='heal') return version<2
    ? '比如现在 6/10 血，使用后回到 8/10。' : '比如现在 6/10 血，使用后回到 7/10。';
  if (effect==='recycle1' && item.kind==='tool') return '比如弃掉 2♣，摸到一张新牌，这张券就用掉了。';
  if (item.aim==='receive' && item.silver) return '比如原有 10 银，领完变成 '+(10+item.silver)+' 银。';
  return item.example || samples[effect] || '';
}

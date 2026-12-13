import { choicePoolVersion, choiceRows } from './expansion-items.mjs';
import { openExamples } from './open-examples.mjs';
import { openHandRows } from './open-hands.mjs';
import { openWorkshopRows } from './open-workshop.mjs';
import { openMarketRows } from './open-market.mjs';
import { openLedgerRows } from './open-ledgers.mjs';
import { openPoolVersion } from './handcraft.mjs';
import { trickRows } from './auction-tricks.mjs';
import { pressureRows } from './auction-pressure.mjs';
import { handcraftRows, handcraftPoolVersion, usesHandcraft } from './handcraft.mjs';
import {patternRows} from './pattern-skills.mjs';
import {workshopRows} from './workshop.mjs';
import {styleRows} from './score-styles.mjs';
import {marketRows} from './market-skills.mjs';
import {survivalRows} from './survival-skills.mjs';

export const expandedPoolVersion=6, expandedPointsVersion=11, expandedSurvivalVersion=12;
export const usesExpandedPool=v=>v===expandedPointsVersion || v===expandedSurvivalVersion || usesHandcraft(v);
const emblems={
  run:['顺子','gap','↗'],flush:['同花','chameleon','♣'],sets:['同点组合','mirror','▦'],
  cards:['取舍','peek','◉'],rally:['换路追分','lantern','✧'],bids:['竞拍','reserve','⚐'],
  guard:['防守','guardPin','⬡'],recover:['恢复','heal','✚'],counter:['攻防','fist','⚔']
};
const optional=new Set(['backupBid','keep','routeLedger','tailDraw','luckyDie','bloodInk']);
const hints={
  tripod:'三花邻点成三条',
  twins:'点差最多 3 的两对成葫芦',
  lanternflush:'三同花搭异色人头',
  hops:'跨三点的三张成顺',
  checker:'五点红黑交替成花',
  hinge:'对子接左右邻点成顺',
  fourwinds:'四花一对成同花',
  rankSwap:'交换两张异花牌的点数',
  share:'高牌让低牌一点',
  dyePair:'一对换同花，一张降点',
  half:'偶数对半',
  fountain:'相邻两牌向外各走一步',
  spareAce:'A 借原数字牌点数和花色',
  sidePot:'亮对子，备牌最高点加分',
  routeLedger:'顺、花、葫芦换型加分',
  bidStencil:'竞得的计分牌按银标加分',
  twinBack:'顺或花配备牌对子加分',
  keep:'每章留一张备牌给下战',
  backupBid:'落标优先拿备选明牌',
  suitFan:'抽牌优先找指定花色',
  silversmith:'8 银当 1 金竞价',
  edgePick:'跳过优先补连续段两端',
  luckyDie:'平标掷两骰取大',
  tailDraw:'落标改为摸二留一',
  lowWall:'两张小备牌多挡 1 伤',
  puncture:'两对或三条穿 1 备牌防',
  bounty:'打中高血量对手回 1 血',
  riposte:'全挡后存 1 攻',
  fieldKit:'花 4 银回 2 血',
  bloodInk:'花 1 血存 2 攻',
  shieldCrack:'出手先移去 1 盾'
};
export const expandedItems=Object.create(null);
function register(row, pool) {
  const id='guild-'+row.key, tool=row.kind==='tool', [category,icon,glyph]=emblems[row.family];
  const battle=tool && (row.recipe || row.award || (row.tactic && row.tactic!=='active'));
  const timing=tool ? (battle?'发动后仅本战。':'用后消耗。') :
    row.workshop || row.marketAction || row.tactic==='active'?'每战一次。':'';
  const stacking=row.award?'高牌至葫芦有效，和其他构筑加分取最高。':'';
  expandedItems[id]={...row,id,pool,example:row.example || openExamples[row.key],extra:Boolean(row.pressure || row.trick) || optional.has(row.key),category,icon:row.icon || icon,glyph,
    aim:battle?'self':row.aim || 'score',...(battle?{duration:'battle'}:{}),
    short:row.hint || hints[row.key],desc:timing+row.short+stacking};
}
for (const row of [...patternRows, ...workshopRows, ...styleRows, ...marketRows, ...survivalRows]) register(row, expandedPoolVersion);
for (const row of [...handcraftRows, ...pressureRows, ...trickRows]) register(row, handcraftPoolVersion);

for (const row of [...openHandRows, ...openWorkshopRows, ...openMarketRows, ...openLedgerRows]) register(row, openPoolVersion);

for (const row of choiceRows) register(row, choicePoolVersion);

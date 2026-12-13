// A scoring contract competes for the existing single construction bonus.
// It pays on the unboosted hand and cannot multiply a five-of-a-kind.
const won=t=>t.won;
const publicWin=(f,c)=>f.trace.find(t=>won(t) && t.cardId===c.id);
const from=(f,kind)=>f.used.filter(c=>f.trace.some(t=>t.kind===kind && t.cardId===c.id));
const rankPair=cards=>cards.some((c,i)=>cards.slice(i+1).some(x=>x.rank===c.rank));
const colors=c=>['h','d'].includes(c.suit);
const low=c=>c.rank<=7;
const court=c=>c.rank>=11 && c.rank<=13;
const entries=[
 ['twoBaskets','双篮结账','亮两张跳过拿的牌，再配一张抽牌',f=>from(f,'pass').length>=2 && from(f,'blind').length>0,0.60,'两次跳过拿 6、7，抽到 8。三张都计分就兑现。'],
 ['singleBid','孤注入账','只出一次价并赢标，那张牌和两张起手牌一起计分',f=>f.trace.filter(t=>t.kind==='bid').length===1 && f.used.some(c=>publicWin(f,c)) && f.used.filter(c=>!f.trace.some(t=>t.cardId===c.id)).length>=2,0.55,'起手有两张 8，本战只竞拍一次。把拍下的 9 和它们一起计分。'],
 ['buyLow','小牌挑梁','竞得的小牌是计分牌中唯一最低点',f=>f.used.length>=3 && f.used.some(c=>low(c) && publicWin(f,c) && f.used.every(x=>x===c || x.rank>c.rank)),0.50,'用拍来的 4 当 4、5、6、7、8 的最低牌。'],
 ['bidAndBank','一明一藏','有争标的赢牌计分，另一张竞得牌留在备牌',f=>f.used.some(c=>publicWin(f,c)?.contenders>=2) && f.back.some(c=>publicWin(f,c)),0.70,'抢来的 9 入顺子，独自拍的 K 留在备牌。'],
 ['fixMiss','落标开花','落标后拿的两张，至少一张计分、一张留手',f=>from(f,'bid').some(c=>f.trace.some(t=>!t.won && t.cardId===c.id)) && f.back.some(c=>f.trace.some(t=>t.kind==='bid' && !t.won && t.cardId===c.id)),0.65,'两次落标拿到 6 和 Q。用 6 成牌，Q 留手。'],
 ['bookends','首尾双收','本战第一批和最后一批拿到的两张都计分',f=>f.trace.length===4 && [f.trace[0],f.trace[3]].every(t=>f.used.some(c=>c.id===t.cardId)),0.45,'第一批拿 5，第四批拿 8，都进了顺子。'],
 ['hiddenPair','暗手亮对','抽牌拿到的牌与另一张计分牌成对',f=>from(f,'blind').some(c=>f.used.some(x=>x!==c && x.rank===c.rank)),0.55,'抽到的 8♣ 和手里 8♥ 一起亮。'],
 ['lateTurn','换桌脚','上一战顺子或同花，这战改亮两对、三条或葫芦',f=>[4,5].includes(f.pos.oldType) && [2,3,6].includes(f.type),0.65,'上一战同花，这战打出两对。'],
 ['turnRun','散点归队','上一战对子系，这战的顺子须用一张跳过拿的牌',f=>[1,2,3,6,7].includes(f.pos.oldType) && f.type===4 && from(f,'pass').length>0,0.65,'上一战三条，本战用跳过捡的 8 接顺。'],
 ['splitColor','分色收箱','计分牌同色，备牌至少两张且全是另一色',f=>f.used.length>=3 && f.back.length>=2 && f.used.every(c=>colors(c)===colors(f.used[0])) && f.back.every(c=>colors(c)!==colors(f.used[0])),0.55,'亮三张红牌，手里只留两张黑牌。'],
 ['hiddenCrown','礼帽留底','计分牌全是数字，留下两种不同点数的人头',f=>f.used.length>=3 && f.used.every(c=>c.rank<=10) && new Set(f.back.filter(court).map(c=>c.rank)).size>=2,0.75,'用 4、5、6 成牌，把 J 和 K 都留在手里。'],
 ['aceInPocket','王牌压箱','留一张 A，亮牌凑成两对或三条且含抽到的牌',f=>f.back.some(c=>c.rank===14) && [2,3].includes(f.type) && from(f,'blind').length>0,0.70,'抽到第二张 7，亮两对，A 留在备牌。'],
 ['tailBalance','后排起势','上战在末位，这战计分牌至少三花且保留对子',f=>f.pos.tail && new Set(f.used.map(c=>c.suit)).size>=3 && rankPair(f.back),0.85,'上一战末位，用三种花色成三条，余牌有对子。'],
 ['splitBid','双价同台','计分牌里有独拍的牌，也有争拍赢的牌',f=>f.used.some(c=>publicWin(f,c)?.contenders===1) && f.used.some(c=>publicWin(f,c)?.contenders>=2),0.60,'独得的 6 和争来的 8 都计分。'],
 ['rainCheck','雨票','全战没赢过标，亮至少三张，且有一张落标剩牌',f=>!f.trace.some(won) && f.used.length>=3 && from(f,'bid').length>0,0.65,'全战竞拍未中，剩下的 7 帮你成顺。'],
 ['coinSeal','金戳','花金竞得的牌进两对、三条或葫芦',f=>[2,3,6].includes(f.type) && f.used.some(c=>publicWin(f,c)?.gold>0),0.75,'押金抢 9，这张 9 最后进葫芦。'],
 ['silentMarket','闭市券','四批都没出价，跳过与抽牌各有一张计分',f=>f.trace.length===4 && !f.trace.some(t=>t.kind==='bid') && from(f,'pass').length && from(f,'blind').length,0.60,'只用跳过和抽牌，一张剩牌和一张暗牌都记入主手。'],
 ['twoFlags','两面旗','两张竞得的牌进主手，一红一黑',f=>new Set(f.used.filter(c=>publicWin(f,c)).map(colors)).size===2,0.55,'竞得 9♥ 和 Q♣，两张都用上。'],
 ['reverseTop','留大取小','留下至少两张，每张都比全部计分牌大',f=>f.used.length>=3 && f.back.length>=2 && Math.max(...f.used.map(c=>c.rank))<Math.min(...f.back.map(c=>c.rank)),0.65,'亮 5、6、7，备牌都在 8 以上。'],
 ['gapSeal','夹页签','两张计分牌相差二，手里正好留着中间点',f=>f.used.length>=3 && f.back.some(x=>f.used.some(c=>c.rank===x.rank-1) && f.used.some(c=>c.rank===x.rank+1)),0.55,'5 和 7 入主手，6 故意留作备牌。'],
 ['twoEnds','双端签','顺子两端一张来自竞得，另一张来自跳过',f=>{
   if (f.type!==4) return false;
   const end=[...f.used].sort((a,b)=>(a.rank===14 && f.lowAce?1:a.rank)-(b.rank===14 && f.lowAce?1:b.rank));
   return [[end[0],end.at(-1)],[end.at(-1),end[0]]].some(([a,b])=>publicWin(f,a) && from(f,'pass').includes(b));
 },0.85,'5 是拍下的，9 是捡来的，刚好接在顺子两头。'],
 ['blindSpare','两暗分账','两张抽牌中，一张计分，一张当备牌',f=>from(f,'blind').length>0 && f.back.some(c=>f.trace.some(t=>t.kind==='blind' && t.cardId===c.id)),0.60,'抽来的 8 用了，抽来的 J 留手。'],
 ['newPaint','借墨票','用改过花色的牌成同花，留下同点搭档',f=>f.type===5 && f.used.some(c=>c.suitBy && f.back.some(x=>x.rank===c.rank)),0.75,'把 8♣ 染红桃成花，另一张 8 留在手里。'],
 ['plainRoad','原点路签','四张或五张原点数牌成顺，留一张改点牌',f=>f.type===4 && f.used.length>=4 && f.used.every(c=>!c.rankBy && !c.copy) && f.back.some(c=>c.rankBy),0.70,'亮原点数 6～10，把改过点数的牌留作备牌。'],
 ['shortReceipt','小票换手','亮三张以内且三张备牌花色各异',f=>f.used.length>=2 && f.used.length<=3 && new Set(f.back.map(c=>c.suit)).size>=3,0.60,'两张 9 计分，另外三张备牌占三门。'],
];
const contractHints=['两张剩牌配一张暗牌','独拍一批，两起手入账','竞得小牌垫底','争得入手，另拍留底','两次落标，一用一留','首批末批都入主手','暗牌配成对子','顺花转对子系','对子系转剩牌顺子','主手备牌分红黑','亮数字，留双人头','亮对子系，A 留底','末位留对，亮三花','独拍争拍各亮一张','全战未中，剩牌取分','金标进对子系','混用跳过抽牌','亮红黑两张竞得牌','大牌全留，小牌入手','隔点入手，中点留底','顺两头一拍一捡','两暗牌一用一留','染花计分，留同点','原点成顺，改点留底','短主手配三花备牌'];
export const openLedgerRows=entries.map(([key,name,condition,check,rate,example],i)=>({
  key:'ledger-'+key,name,kind:i<14?'relic':'tool',scoreOnly:true,family:i<7?'bids':'rally',tier:i%3+1,
  opening:'ledger-'+key,routeTags:['rally',i<7?'bids':'reserve'],hint:contractHints[i],short:condition+'，加基础手分的 '+Math.round(rate*100)+'%。',
  example,award:f=>check(f)?Math.floor(f.bare*rate):0,
}));

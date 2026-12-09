const rows=[
  ['lowWall','矮墙','guard',1,'relic','guard','受击时，留了至少两张备牌且都不超过 6，额外挡 1 伤。','留 2 和 5，就能多挡 1 伤。'],
  ['puncture','破阵枪','counter',2,'relic','combat','用两对或三条赢得攻击时，穿过对手 1 点备牌抵挡。护盾仍生效。','对手靠备牌对子挡 1，你用三条出手可打穿。'],
  ['bounty','以战养战','recover',2,'relic','combat','命中开打时比你至少多 3 血的玩家，自己回复 1 血。','你 4 血，击中 7 血的对手后回到 5。'],
  ['riposte','蓄势反击','counter',2,'relic','combat','完全挡住一次攻击，储存 1 攻，留给下次出手。上限 2。','这次挨打无伤，下次得到攻击机会可多打 1。'],
  ['fieldKit','军医包','recover',2,'tool','active','支付 4 银，回复 2 血。','还缺 3 血，花 4 银回 2。'],
  ['bloodInk','血墨','counter',2,'tool','active','支付 1 血存 2 攻，最多 2，剩 1 血不能付。','3 血、0 攻变成 2 血、2 攻。'],
  ['shieldCrack','碎盾锥','counter',2,'tool','combat','本战出手时先移走对方 1 个储存盾，再结算伤害。','对方原有 2 盾，先剩 1 盾，再抵伤。'],
];
export const survivalRows=rows.map(([key,name,family,tier,kind,tactic,short,example])=>({
  key,name,family,tier,short,example,survival:true,tactic,kind,aim:tactic==='active'?'self':'combat'
}));
export function canPayTactic(key,p) {
  if(key==='fieldKit') return p.silver>=4 && p.hp<p.maxHp;
  if(key==='bloodInk') return p.hp>1 && (p.eventAttack||0)<2;
  return false;
}
export function spendTactic(key,p) {
  if(key==='fieldKit'){p.silver-=4;p.hp=Math.min(p.maxHp,p.hp+2);}
  if(key==='bloodInk'){p.hp--;p.eventAttack=2;}
}

import { handDamage, handTypes, handScoreRow, rankPointWeight, scoringVersion, hasWeightedRanks, usesBuildRules, usesRouteRules, usesLongStreetTiers } from './catalog.mjs';
import { buildItems, buildShape, isOriginalRank, handBuildAward } from './build-items.mjs';

import { canCarry } from './effects.mjs';
import { usesBestPoints, usesHandType, usesOpenRoutes, openPoolVersion, handcraftPoolVersion } from './handcraft.mjs';
import { patternFacts } from './pattern-skills.mjs';
import { expandedItems, usesExpandedPool } from './expanded-pool.mjs';
import { items, battleToolFor } from './catalog.mjs';
import { routeStraight, wovenFlush, routeHouse } from './route-items.mjs';

export function combinations(values, count) {
  const result = [];
  function visit(start, prefix) {
    if (prefix.length === count) {
      result.push(prefix);
      return;
    }
    for (let i = start; i <= values.length - count + prefix.length; i++)
      visit(i + 1, [...prefix, values[i]]);
  }
  visit(0, []);
  return result;
}
export function compareKey(left, right) {
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const delta = (left[i] || 0) - (right[i] || 0);
    if (delta) return delta;
  }
  return 0;
}
function straight(cards, allowed) {
  const n = cards.length,
    ranks = [...new Set(cards.map((c) => c.rank))];
  if (ranks.length !== n) return null;
  const span = n - 1 + (allowed.has('gap') ? 1 : 0);
  const lowAceRanks = ranks.map((v) => (v === 14 ? 1 : v));
  const sequences = [ranks, lowAceRanks];
  if (allowed.has('loop'))
    for (let cut = 3; cut <= 14; cut++) sequences.push(ranks.map((v) => (v < cut ? v + 13 : v)));
  let best = null;
  for (const seq of sequences) {
    const hi = Math.max(...seq);
    if (hi - Math.min(...seq) > span) continue;
    const high = hi > 14 ? hi - 13 : hi;
    if (!best || high > best.high) best = { high, lowAce: seq === lowAceRanks };
  }
  return best;
}
export function evaluate(cards, owned = [], vow = false, version = scoringVersion, seat = null, withReceipt = 'current') {
  const set = new Set(owned),
    best = { type: 0, key: [], counted: [], points: 0, damage: 0, label: '尚未组牌', lines: [] };
  if (!cards.length) return best;
  const ranks = new Map();
  for (const c of cards) {
    if (!ranks.has(c.rank)) ranks.set(c.rank, []);
    ranks.get(c.rank).push(c);
  }
  const groups = [...ranks.values()].sort((a, b) => b.length - a.length || b[0].rank - a[0].rank);
  const modern = usesBuildRules(version);
  const routeRules = usesRouteRules(version);
  const tieredStreet = usesLongStreetTiers(version);
  const routeRun = routeRules && (set.has('route-run-window') || set.has('route-run-split'));
  const routeFlush = routeRules && (set.has('route-flush-weave') || set.has('route-flush-four'));
  const weightedRanks = hasWeightedRanks(version);
  const plans = modern ? [...set].map(id=>buildItems[id]).filter(Boolean) : [];
  const handPlans = plans.filter(item=>item.build.timing==='hand' && item.build.reward!=='shape');
  const shapePlans = plans.filter(item=>item.build.reward==='shape');
  const expanded = usesExpandedPool(version), explain = withReceipt===true || expanded && withReceipt==='current';
  const scoreFirst = usesBestPoints(version);
  const typeFirst = usesHandType(version);
  const extras = expanded ? owned.map(id=>expandedItems[id]).filter(item=>item && (item.pool !== openPoolVersion || usesOpenRoutes(version)) && (item.pool !== handcraftPoolVersion || scoreFirst || typeFirst)) : [];
  const recipes = extras.filter(item=>item.recipe);
  const styles = extras.filter(item=>item.award);
  const needsReserve = styles.length || recipes.some(item => item.recipe.needsReserve);
  const back = needsReserve ? (seat?.hand || []).filter(c=>!cards.some(main=>main.id===c.id)) : [];
  const weight = weightedRanks ? rankPointWeight : 1;
  function candidate(type, used, key, lowAce = false, source = [], recipe = null) {
    const triggered = new Set(source);
    const virtual = recipe?.ranks;
    const assisted = Boolean(recipe);
    const usedIds = new Set(used.map((c) => c.id));
    key = [
      ...key,
      ...cards
        .filter((c) => !usedIds.has(c.id))
        .map((c) => c.rank)
        .sort((a, b) => b - a),
    ];
    const flushRanks = routeRules && type === 5 && set.has('route-flush-crown') &&
      used.every(c => c.rank !== 14) ? new Set(used.map(c => c.rank)).size : 0;
    const houseSuits = routeRules && type === 6 && used.length===5 && set.has('route-house-fair') &&
      used.every(c => !c.copy && c.rank !== 14) ? new Set(used.map(c => c.suit)).size : 0;
    const ordinaryScale = flushRanks === 5 ? 9 : flushRanks === 4 ? 8 :
      type === 2 && set.has('mirror') ? 5 : type === 4 && set.has('straightBoost') ? 8 : type;
    const scale = Math.max(ordinaryScale,recipe?.scale ?? type);
    if (scale===ordinaryScale) {
      if (flushRanks>=4) triggered.add('route-flush-crown');
      if (type===2 && set.has('mirror')) triggered.add('mirror');
      if (type===4 && set.has('straightBoost')) triggered.add('straightBoost');
    }
    const grouped = modern && (type === 7 || type === 10);
    const madeFour = grouped && type === 7 && used.filter(isOriginalRank).length < 3;
    let sum = 0, plain = 0;
    for (let index=0; index<used.length; index++) {
      const c=used[index], rank=virtual?.[index] ?? c.rank;
      let p = weightedRanks && lowAce && rank === 14 ? 1 : rank;
      plain += p;
      if (grouped && !isOriginalRank(c)) {
        sum += p;
        continue;
      }
      if (rank === 14 && set.has('ace')) {p *= 6; triggered.add('ace');}
      if (rank <= 10 && rank % 2 === 0 && set.has('even')) {p *= 4; triggered.add('even');}
      if ([3, 5, 7, 9].includes(rank) && set.has('odd')) {p *= 5; triggered.add('odd');}
      if (rank >= 11 && rank <= 13 && set.has('royal')) {p *= 4; triggered.add('royal');}
      if (cards.every((v) => v.rank <= 10) && set.has('underdog')) {p *= 3; triggered.add('underdog');}
      sum += p;
    }
    const [base, baseMultiplier] = handScoreRow(scale, version);
    if (houseSuits>=3) triggered.add('route-house-fair');
    const multiplier = houseSuits === 4 ? 50 : houseSuits === 3 ? 40 : baseMultiplier;
    const bare = Math.floor((base + plain * weight) * multiplier);
    let points = base + sum * weight;
    const lines = [
      [flushRanks === 5 ? '杂点花冠 · 皇家同花顺底分' : flushRanks === 4 ? '杂点花冠 · 同花顺底分' : '牌型底分', base],
      [weightedRanks ? '计分牌点数（×' + weight + '）' : '计分牌点数', plain * weight],
    ];
    if (sum !== plain) lines.push(['单牌增益', (sum - plain) * weight]);
    if (multiplier > 1) {
      lines.push([(houseSuits >= 3 ? '三色满堂 · 牌型倍率 ×' : '牌型倍率 ×') + multiplier, points * (multiplier - 1)]);
      points *= multiplier;
    }
    const afterMultiplier = lines.length;
    const suitedFive = modern && type === 10 && used.every(card=>card.suit===used[0].suit);
    if (suitedFive) {
      const suited = Math.floor(bare * .1);
      points += suited;
      lines.push(['同花五条 · 基础手分加 10%',suited]);
    }
    if (vow) {
      triggered.add('lastStand');
      const v = Math.floor(points / 4);
      points += v;
      lines.push(['背水徽', v]);
    }
    if (set.has('prism') && new Set(used.map((c) => c.suit)).size === 4) {
      triggered.add('prism');
      lines.push(['四色棱镜', points]);
      points *= 2;
    }
    if (set.has('bucket')) {
      triggered.add('bucket');
      points += 500;
      lines.push(['计分桶', 500]);
    }
    if (set.has('scoreBoost')) {
      triggered.add('scoreBoost');
      const bonus = Math.floor(points / 2);
      lines.push(['分数增幅 ×1.5', bonus]);
      points += bonus;
    }
    let bestPlan = null;
    const facts = handPlans.length ? {
      type,main:cards,counted:used,
      ...(seat ? {draftTrace:seat.draftTrace,draftPosition:seat.draftPosition,silver:seat.silver,
        hp:seat.hp,maxHp:seat.maxHp,shield:seat.eventShield,attack:seat.eventAttack} : {}),
    } : null;
    for (const item of handPlans) {
      const award = handBuildAward(item, facts, bare, tieredStreet);
      if (award && award.bonus > (bestPlan?.bonus ?? 0)) bestPlan = {...award,id:item.id};
    }
    if (type<=6 && styles.length) {
      const styleFacts={type,used,back,lowAce,bare,pos:seat?.draftPosition||{},trace:seat?.draftTrace||[]};
      for (const item of styles) {
        const bonus=item.award(styleFacts);
        if (bonus>(bestPlan?.bonus || 0)) bestPlan={id:item.id,name:item.name,bonus};
      }
    }
    if (bestPlan) {
      triggered.add(bestPlan.id);
      points += bestPlan.bonus;
      lines.push([bestPlan.name,bestPlan.bonus]);
    }
    if ((modern && type===10 || madeFour) && points > bare*2) {
      lines.push([type===10 ? '五条加成上限' : '造牌四条加成上限',bare*2-points]);
      points = bare*2;
    }
    if (recipe?.halfPoints) {
      const half = Math.floor(points / 2);
      lines.push(['三张小同花 · 半分', half - points]);
      points = half;
    }
    if (seat?.declaredType === type) {
      const bonus = Math.floor(points / 4);
      if (bonus) {
        points += bonus;
        lines.push(['先报牌型 · 加 25%',bonus]);
        triggered.add('guild-callHand');
      }
    }
    const rounded = !Number.isInteger(points);
    if (rounded) {
      const whole = Math.floor(points);
      lines.push(['取整', whole - points]);
      points = whole;
    }
    if (scoreFirst && seat?.scoreLien && !seat.scoreLien.cleared) {
      const withheld = Math.floor(points / 10);
      if (withheld) {
        lines.push(['压分签 · 本手扣一成',-withheld]);
        triggered.add('guild-scoreLien');
        points -= withheld;
      }
    }
    // Old rooms keep the ordering they opened with, including the original assisted recipes.
    let better;
    if (scoreFirst) better = points - best.points || type - best.type || compareKey(key, best.key);
    else if (typeFirst) better = type - best.type || points - best.points || compareKey(key, best.key);
    else better = Number((assisted ? points > best.points : type > best.type) ||
      (type === best.type && (points > best.points || (points === best.points && compareKey(key, best.key) > 0))));
    if (!best.counted.length || better > 0) {
      Object.assign(best, {
        type,
        key,
        counted: used.map((c) => c.id),
        points,
        damage: recipe?.damage ?? handDamage(type,version),
        label: suitedFive ? '同花五条' : handTypes[type],
        lines,
        ...(explain ? {receipt: {
          base, plain, weight, single:(sum-plain)*weight, multiplier,
          extra:lines.slice(afterMultiplier).filter(([name])=>name!=='取整'),
          rounded, triggers:[...new Set([...triggered,...used.flatMap(c=>[c.rankBy,c.suitBy,c.copyBy]).filter(Boolean)]
            .map(id=>seat?.boosts?.includes(id) && !seat?.relics?.includes(id) ? battleToolFor(id)?.id || id : id)
            .filter(id=>items[id]))],
        }} : {}),
      });
    }
  }
  const byRank = [...cards].sort((a, b) => b.rank - a.rank);
  const subsets = (group, count) => scoreFirst && group.length > count ? combinations(group, count) : [group.slice(0, count)];
  for (const c of scoreFirst ? byRank : byRank.slice(0, 1)) candidate(0, [c], [c.rank]);
  for (const group of groups) {
    const k = group[0].rank;
    if (modern) group.sort((a,b)=>Number(isOriginalRank(b))-Number(isOriginalRank(a)));
    for (const [count,type] of [[2,1], [3,3], [4,7]]) {
      if (group.length >= count) for (const used of subsets(group, count)) candidate(type, used, [k]);
    }
    if (group.length >= 5) {
      const counted = group.slice(0,5);
      const real = modern ? counted.filter(isOriginalRank).length : 3;
      if (real>=3) candidate(10,counted,[k]);
      else best.missingNaturalForFive = 3-real;
    }
  }
  for (const [a, b] of combinations(
    groups.filter((g) => g.length >= 2),
    2,
  )) {
    for (const pairA of subsets(a, 2)) for (const pairB of subsets(b, 2)) {
      candidate(2, [...pairA, ...pairB], [a[0].rank, b[0].rank].sort((x, y) => y - x));
    }
    if (a.length >= 3) candidate(6, [...a.slice(0, 3), ...b.slice(0, 2)], [a[0].rank, b[0].rank]);
    if (b.length >= 3) candidate(6, [...b.slice(0, 3), ...a.slice(0, 2)], [b[0].rank, a[0].rank]);
  }
  if (routeRules && cards.length === 5) {
    const key = routeHouse(groups, set);
    if (key) candidate(6, cards, key,false,[groups.length===4?'route-house-table':'route-house-bridge']);
  }
  function flushKey(c) {
    if (set.has('darkFusion') && ['s', 'c'].includes(c.suit)) return 'black';
    if (set.has('redFusion') && ['d', 'h'].includes(c.suit)) return 'red';
    return c.suit;
  }
  const lengths = [5];
  if (routeRules && (set.has('route-run-window') || set.has('route-flush-four'))) lengths.push(4);
  if (set.has('trinity')) lengths.push(3);
  for (const len of lengths) {
    for (const group of combinations(cards, len)) {
      const flush = group.every((c) => flushKey(c) === flushKey(group[0]));
      // Four-card route assists award an ordinary hand. They cannot create a straight flush.
      const run = len !== 4 && straight(group, set);
      if (routeRun && !run) {
        const assisted = routeStraight(group, set);
        if (assisted) candidate(4, group, [assisted.high], assisted.lowAce,[len===4?'route-run-window':'route-run-split']);
      }
      const highCards = group.map((c) => c.rank).sort((a, b) => b - a);
      const flushSource = flush && group.some(c=>c.suit!==group[0].suit) ?
        [flushKey(group[0])==='black'?'darkFusion':'redFusion'] : [];
      const flushPlan=len===5 && !flush && shapePlans.find(item=>item.build.family==='flush' && buildShape(item.build,group));
      if (len===5 && (flush || flushPlan))
        candidate(5,group,highCards,false,flush ? flushSource : [flushPlan.id]);
      if (routeFlush && wovenFlush(group,set)) candidate(5,group,highCards,false,[len===4?'route-flush-four':'route-flush-weave']);
      const runPlan=!run && len===5 && shapePlans.find(item=>item.build.family==='run' && buildShape(item.build,group));
      if (runPlan) candidate(4,group,[highCards[0]],false,[runPlan.id]);
      if (run) {
        const runSource=len===3?['trinity']:[];
        if (explain && !straight(group,new Set())) {
          const gap=set.has('gap') && straight(group,new Set(['gap']));
          const loop=set.has('loop') && straight(group,new Set(['loop']));
          if (gap || !loop && set.has('gap')) runSource.push('gap');
          if (!gap && set.has('loop')) runSource.push('loop');
        }
        if (scoreFirst && flush) candidate(4, group, [run.high], run.lowAce, runSource);
        candidate(
          flush ? (len === 5 && highCards.join(',') === '14,13,12,11,10' ? 9 : 8) : 4,
          group,
          [run.high],
          run.lowAce,
          flush ? [...runSource,...flushSource] : runSource,
        );
      }
    }
  }
  if (cards.length>=4 && shapePlans.some(item=>item.build.checks[0]==='shortRun'))
    for (const group of combinations(cards,4))
      {
        const plan=shapePlans.find(item=>item.build.checks[0]==='shortRun' && buildShape(item.build,group));
        if (plan) candidate(4,group,[Math.max(...group.map(card=>card.rank))],false,[plan.id]);
      }
  for (const size of new Set(recipes.flatMap(item => item.recipe.sizes || [item.recipe.size]))) {
    const available = recipes.filter(item => (item.recipe.sizes || [item.recipe.size]).includes(size));
    for (const group of combinations(cards,size)) {
      const facts=patternFacts(group);
      for (const item of available) {
        const rule=item.recipe;
        const match = rule.test(facts, back, seat);
        if (match) {
          const interpretation = rule.adjust?.(facts) || (typeof match === 'object' ? match : {});
          const source = match.rankSource ? [item.id, match.rankSource] : [item.id];
          candidate(interpretation.type ?? rule.type, group, [...facts.ranks].reverse(), false, source, interpretation);
        }
      }
    }
  }
  return best;
}
export function bestSelection(
  hand,
  items = [],
  vow = false,
  guard = null,
  version = scoringVersion,
  scoreOnly = false,
  seat = null,
) {
  const mark=seat?.expansionMark;
  const playable = hand.filter((c) => c.id !== guard && (mark?.kind!=='lockCard' || mark.card!==c.id));
  const keep = usesExpandedPool(version) && items.includes('guild-keep') && seat?.carryMark;
  const possible = keep && playable.length > 1 ? playable.filter(c => c.id !== keep || !canCarry(c)) : playable;
  let top = null;
  for (let n = 1; n <= Math.min(mark?.kind==='fourLimit'?4:5, possible.length); n++) {
    for (const group of combinations(possible, n)) {
      const e = evaluate(group, items, vow, version, seat, false),
        ids = group.map((c) => c.id);
      const priority = [e.points];
      if (!scoreOnly) {
        const def = blockValue(hand.filter((c) => !ids.includes(c.id)), guard, vow,items);
        priority.push(def.pair + def.pin + (def.lowWall || 0));
      }
      priority.push(e.type, ...e.key);
      if (!top || compareKey(priority, top.priority) > 0) top = { ...e, ids, priority };
    }
  }
  if (top && usesExpandedPool(version)) Object.assign(top,evaluate(hand.filter(c=>top.ids.includes(c.id)),items,vow,version,seat));
  return top || { ...evaluate([]), ids: [] };
}
export function blockValue(backup, guard, vow, effects = []) {
  if (vow) return { pair: 0, pin: 0 };
  const other = backup.filter((c) => c.id !== guard);
  return {
    ...(effects.includes('guild-lowWall') && backup.length>=2 && backup.every(c=>c.rank<=6) ? {lowWall:1} : {}),
    pair: Number(new Set(other.map((c) => c.rank)).size < other.length),
    pin: Number(backup.some((c) => c.id === guard && c.rank >= 8)),
  };
}

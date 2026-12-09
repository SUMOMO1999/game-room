import { bestPointsVersion } from './handcraft.mjs';
import {expandedPointsVersion} from './expanded-pool.mjs';
import { doubleCoinPointsVersion, longStreetPointsVersion } from './catalog.mjs';
import { buildItems, matchesBuildItem } from './build-items.mjs';

export function startBuildBattle(game, seat) {
  const previous = game.lastBattle?.showdown.find(row=>row.id===seat.id);
  const rank = 1 + game.players.filter(other=>!other.out && other.score>seat.score).length;
  seat.draftTrace = [];
  seat.draftPosition = {
    ...(game.itemPoolVersion>=6 ? {oldPoints:previous?.points || 0} : {}),
    behind:rank>Math.floor(game.players.filter(other=>!other.out).length/2),
    tail:game.players.some(other=>!other.out && other.score>seat.score) &&
      game.players.every(other=>other.out || other.score>=seat.score),
    oldRank:previous?.rank ?? null,
    oldType:previous?.type ?? null,
    oldHit:game.lastBattle?.hit?.target===seat.id ? game.lastBattle.hit.actual : 0,
    noLead:previous && previous.rank!==1 ? 1+(seat.draftPosition?.noLead ?? 0) : 0,
  };
}

export function planRewards(seat, ids, result, main, backup) {
  const byId = new Map(main.map(card=>[card.id,card]));
  const facts = { type:result.type,main,backup,counted:result.counted.map(id=>byId.get(id)),
    draftTrace:seat.draftTrace,draftPosition:seat.draftPosition,silver:seat.silver,hp:seat.hp,maxHp:seat.maxHp,
    shield:seat.eventShield || 0,attack:seat.eventAttack || 0 };
  let coins, tactic;
  for (const id of new Set(ids)) {
    const item = buildItems[id], profile=item?.build;
    if (profile?.timing!=='receipt' || !matchesBuildItem(profile,facts)) continue;
    const {reward,amount} = profile;
    const change = {id,name:item.name,reward,amount};
    if (reward==='silver') {
      if (amount>(coins?.amount??0)) coins = change;
      continue;
    }
    const priority = reward==='heal' ? (facts.hp<facts.maxHp ? (facts.hp<=3 ? 4 : 2) : 0) :
      reward==='shield' ? (facts.shield<2 ? 3 : 0) :
      reward==='attack' ? (facts.attack<2 ? 1 : 0) : 0;
    if (priority>(tactic?.priority??0)) tactic = {...change,priority};
  }
  return [coins,tactic].filter(Boolean).map(({id,name,reward,amount})=>({id,name,reward,amount}));
}

export function payBuildRewards(seat, awards) {
  for (const {amount,reward} of awards) {
    switch (reward) {
      case 'silver': seat.silver += amount; break;
      case 'shield': seat.eventShield = Math.min(2,(seat.eventShield||0)+amount); break;
      case 'attack': seat.eventAttack = Math.min(2,(seat.eventAttack||0)+amount); break;
      case 'heal': seat.hp = Math.min(seat.maxHp,seat.hp+amount); break;
    }
  }
}
const originalCoinRates = Object.freeze({ silver: 5, gold: 50, cap: 800 });
const doubledCoinRates = Object.freeze({ silver: 10, gold: 100, cap: 1600 });

export function coinRates(version) {
  return version === doubleCoinPointsVersion || version === longStreetPointsVersion || version === expandedPointsVersion || version === bestPointsVersion ? doubledCoinRates : originalCoinRates;
}

export function coinAward(silver, gold, handPointsTotal, seats, version) {
  const rates = coinRates(version);
  const basisPoints = Math.min(rates.cap, silver * rates.silver + gold * rates.gold);
  return {silver,gold,basisPoints,points:Math.floor(handPointsTotal*basisPoints/(10000*seats))};
}

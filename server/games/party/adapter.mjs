import {selectionProblem,relayDuration,configureRelay,relayView,relayRematch,relayHostChanged,relaySchema,relayStateProblem,dealFor} from './relay-content.mjs'
import {randomInt} from 'node:crypto'
import {problem} from '../adapter-contract.mjs'
import {rules, version, createMatch, project, gameProblem, perform, advanceClock, ALIGNMENT_COUNTS} from '../../../app/games/party/match.mjs'
import {INK_LIMIT} from '../../../app/games/party/ink.mjs'

const schema=Object.freeze({bull:36,'sketch-relay':37,avalon:38})
const badConfig=()=>problem(400,'CONFIG_UNSUPPORTED','本游戏没有可更改的设置。')
const invalid=()=>problem(400,'INVALID_ACTION','提交内容有误，请刷新后重试。')
const opaque=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)
function checkRoom(room,hasRoles,type) {
  const {players,matchParticipants:list,game,phase}=room
  if(!hasRoles||players.length>rules[type].max||players.length===0||
    new Set([...players,...room.spectators].map(p=>p.id)).size!==players.length+room.spectators.length)return '席位记录不符。'
  if(phase==='waiting')return game===null&&!room.matchId&&room.turnClock===null?null:'等待室仍有进行中的对局。'
  if(!game||game.matchId!==room.matchId||!opaque(room.matchId)||!Number.isSafeInteger(room.matchStartedAt)
    ||!Array.isArray(list)||list.length!==game.players.length||
    list.some((entry,i)=>entry.playerId!==game.players[i].id||entry.name!==game.players[i].name||
      !opaque(entry.playerId)||entry.userKey!==undefined&&!/^[a-f0-9]{64}$/.test(entry.userKey))
    ||new Set(list.map(p=>p.userKey).filter(Boolean)).size!==list.filter(p=>p.userKey).length||
    players.some(p=>!list.some(m=>m.playerId===p.id&&m.name===p.name&&m.userKey===p.userKey)))return '比赛归属不符。'
  const ended=phase==='finished'||phase==='aborted'
  if(ended? !Number.isSafeInteger(room.matchEndedAt)||room.matchEndedAt<room.matchStartedAt : room.matchEndedAt!==undefined||players.length!==list.length)return '比赛时间不符。'
  const r=room.abortedResult
  if(phase==='aborted'? !r?.aborted||r.tie!==false||r.scores?.length!==0||r.winnerIds?.length!==0||typeof r.reason!=='string' : r!==undefined)return '中止对局不能结算胜负。'
  return null
}
const leafIndex=k=>Number.isInteger(k)&&k>=0&&k<110
const mark=k=>Number.isInteger(k)&&k>=1&&k<=4
function actionCheck(actions,a){
  if(!Object.hasOwn(actions,a.type))return null
  if(!opaque(a.matchId)||!Number.isSafeInteger(a.step)||a.step<1)return invalid()
  switch(a.type){
    case 'commit-number': return Number.isInteger(a.number)&&a.number>=1&&a.number<=104?null:invalid()
    case 'take-row':return Number.isInteger(a.row)&&a.row>=0&&a.row<4?null:invalid()
    case 'send-page':return typeof a.page==='string'&&a.page.length<=INK_LIMIT?null:invalid()
    case 'flip-book':return Number.isInteger(a.at)&&a.at>=0&&a.at<110?null:invalid()
    case 'stash-ink':return opaque(a.forSeat)&&Number.isSafeInteger(a.serial)&&a.serial>0&&typeof a.ink==='string'&&a.ink.length<=INK_LIMIT?null:invalid()
    case 'reply-page':return Number.isInteger(a.turn)&&a.turn>=0&&a.turn<10&&mark(a.mark)?null:invalid()
    case 'react-book':return leafIndex(a.at)&&mark(a.mark)?null:invalid()
    case 'vote-awards':return [a.best,a.fun].every(at=>at===null||leafIndex(at))?null:invalid()
    case 'open-vote':
    case 'end-books':return null
    case 'nominate':return Array.isArray(a.team)&&a.team.length<=5&&a.team.every(opaque)?null:invalid()
    case 'team-vote':return typeof a.approve==='boolean'?null:invalid()
    case 'quest-vote':return typeof a.fail==='boolean'?null:invalid()
    case 'identify':return opaque(a.target)?null:invalid()
    default:return invalid()
  }
}
export function createPartyAdapter(type) {
  const rule=rules[type], actionTypes=Object.keys(rule.actions), versionId=version(type)
  const relay=type==='sketch-relay'
  return Object.freeze({
    gameType:type,minPlayers:rule.min,maxPlayers:rule.max,ruleVersions:Object.freeze([versionId]),
    usesActionIntents:true,businessCasAttempts:24,maxSnapshotBytes:(relay?2:1)*1024*1024,
    actionTypes:Object.freeze(actionTypes),configurationFields:relay?['relayPacks','relayTimes']:[],
    actionFields: t=>Object.hasOwn(rule.actions,t)?['matchId','step',...rule.actions[t]]:null,
    validateAction:a=>actionCheck(rule.actions,a),
    concurrentActionTypes:actionTypes.filter(t=>['commit-number','send-page','team-vote','quest-vote','stash-ink','reply-page','react-book','vote-awards','open-vote','flip-book','end-books'].includes(t)),
    actionConcurrencyProblem(room,id,input){
      return input.expectedRevision<room.revision&&input.matchId===room.matchId&&input.step===room.game?.round
        &&room.phase==='playing'&&room.players.some(p=>p.id===id)?null:problem(409,'REVISION_CONFLICT','这一步已经结束。')
    },
    createGame:(players,options)=>createMatch(type,players,options),
    privateView:project,spectatorView:game=>project(game,null),stateProblem:g=>gameProblem(type,g),
    applyGameAction:perform,configurationSupportProblem:relay?selectionProblem:badConfig,configure:relay?configureRelay:()=>({problem:badConfig()}),
    roomDefaults:()=>({turnClock:null}),roomView:relay?relayView:()=>({}),
    ...(relay?{rematchRoomUpdates:relayRematch,onHostChanged:relayHostChanged,
      stageDurationMs:relayDuration,privateCheckpoint:'stash-ink'}:{}),
    gameOptions:(room,options)=>({matchId:options.matchId,randomInt:options.serverRandomInt??randomInt,
      ...(relay?{relayDeal:dealFor(room,options)}:{})}),
    playersChanged(room){ if(room.phase==='waiting')for(const p of room.players)p.ready=false },
    playerSummary:()=>({}),
    playerResult:(r,id)=>({outcome:!r?'unscored':relay?'draw':r.winnerIds.includes(id)?'win':'loss',remainingPoints:null}),
    describeAction:({action,player})=>relay&&action.type==='configure'?player.name+(action.relayTimes?'设置了时长，请重新准备。':'更换了题包，请重新准备。'):null,
    turnTimeoutMs:ms=>Math.min(ms||Infinity,rule.seconds*1000),
    supportsTimeout:g=>g?.ruleVersion===versionId,
    applyTimeout:(g,id)=>g.turnPlayerId===id?advanceClock(g):{ok:false,error:'时钟已更新。'},
    describeTimeout:()=> '时间到，已处理未完成的操作。',
    snapshotSchema:relay?relaySchema:()=>schema[type],
    snapshotProblem:data=>!data||data.schemaVersion!==(relay?relaySchema(data):schema[type])||data.gameType!==type||
      !Object.hasOwn(data,'turnClock')||data.game!==null&&data.game?.ruleVersion!==versionId,
    roomStateProblem:(room,hasRoles)=>checkRoom(room,hasRoles,type)??(relay?relayStateProblem(room):null),
    historyPlayerProblem:(status,p)=>p.remainingPoints!==null||(status==='completed'?relay?p.outcome!=='draw':
      !['win','loss'].includes(p.outcome):p.outcome!=='unscored'),
    historyOutcomeProblem:(wins,draws,n)=>!Number.isInteger(n)||n<rule.min||n>rule.max||
      (relay?draws!==n||wins!==0:draws!==0||wins<1||wins>n||
        type==='avalon'&&!Object.values(ALIGNMENT_COUNTS[n]).includes(wins))
  })
}
export const partyAdapters=Object.keys(schema).map(createPartyAdapter)

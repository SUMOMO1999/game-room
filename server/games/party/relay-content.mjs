import { createHash,randomInt } from 'node:crypto'
import { RoomError } from '../../../app/rooms.mjs'
import { drawPacks, remember, classicPrompts, prompts,defaultTimes,legalTimes,graceMs } from '../../../app/games/party/match.mjs'
import { normalizeDrawAndGuessAnswer,normalizeDrawAndGuessGuess } from '../../../app/games/draw-and-guess/matcher.mjs'
import { relayPackId } from '../../content/relay-wordbank.mjs'
import { relayEntries,WordbankError } from '../../content/draw-and-guess-wordbank.mjs'
import { problem } from '../adapter-contract.mjs'

const fallback=['relay-base']
const historyLimit=8000 // Up to four selected packs of 2,000 each.
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
const keyFor=word=>digest(normalizeDrawAndGuessGuess(word)).slice(0,32)
const validSeat=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)
const keysValid=ids=>Array.isArray(ids)&&ids.length>0&&ids.length<=4&&ids.every(relayPackId)&&new Set(ids).size===ids.length
const fail=(status,code,message)=>{throw new RoomError(status,code,message)}
const auth = userKey=>({member:true,userKey,displayName:'伙伴'})
const promptList = game=>game.data.chains.map(chain=>chain[0][1])
const signature=(words,sources)=>digest([words,sources.map(({packId,version,wordId})=>[packId,version,wordId])])
const currentPacks=room=>room.relayPacks&&room.relayOwner===room.hostId&&room.relaySince===room.hostSinceAt?room.relayPacks:fallback

export function relayDuration(room){
  // The countdown shown to a painter lasts the requested time. Reserve the
  // last two seconds on the server for the final stroke in flight.
  if(!room.game?.data?.social)return undefined
  const [paint,guess]=room.relayTimes??defaultTimes
  if(room.game.stage==='paint')return paint?paint*1000+graceMs:0
  if(room.game.stage==='guess')return guess*1000
  return 120000
}
export function selectionProblem(room,input){
  if(!room.hostId)return problem(400,'INVALID_CONFIG','请先进入房间再选题包。')
  if(input.relayTimes!==undefined)return input.relayPacks===undefined&&legalTimes(input.relayTimes)?null:problem(400,'INVALID_CONFIG','时长请填 1 到 3600 秒，或选不限时。')
  if(!keysValid(input.relayPacks))return problem(400,'INVALID_CONFIG','请选择 1～4 个不同的题包。')
  return null
}
export function configureRelay(room,input){
  const issue=selectionProblem(room,input)
  if(issue)return {problem:issue}
  if(input.relayTimes)return {updates:{relayTimes:[...input.relayTimes]}}
  return {updates:{relayPacks:[...input.relayPacks].sort(),relayOwner:room.hostId,relaySince:room.hostSinceAt}}
}
export function relayView(room,{viewerId}){
  if(room.phase!=='waiting')return {}
  const packs=currentPacks(room)
  const relayMode=packs.length>1?'mixed':packs[0]==='relay-base'?'default':'custom'
  return {relayMode,relayTimes:[...(room.relayTimes??defaultTimes)],...(viewerId===room.hostId?{relayPacks:[...packs]}:{})}
}
// A new host must not inherit private access, even if two handovers share the same timestamp.
// Leave issued metadata intact while the old book is in play; clean up on return to the lobby.
export function relayHostChanged(room){
  if(!room.relayPacks||room.phase!=='waiting')return
  if(room.relayPacks.some(id=>id!=='relay-base'))for(const player of room.players)player.ready=false
  delete room.relayPacks
  delete room.relayOwner
  delete room.relaySince
}
export function relayRematch(room,options,previous){
  if(currentPacks(room)===fallback)relayHostChanged(room)
  const keys=promptList(previous).map(keyFor)
  return {relayHistory:remember(room.relayHistory??[],keys,historyLimit)}
}
export function relaySchema(room){
  return room.relayTimes!==undefined||room.relayPacks!==undefined||room.relayHistory!==undefined||room.game?.data?.issued!==undefined?39:37
}
export function relayStateProblem(room){
  if(room.relayTimes!==undefined&&!legalTimes(room.relayTimes))return '传话时长不符。'
  if(room.game&&['playing','paused'].includes(room.phase)&&room.game.data.social&&
      (room.turnClock?.durationMs??0)!==relayDuration(room))return '传话倒计时与房间设置不符。'
  const history=room.relayHistory??[]
  if(room.relayHistory===null||!Array.isArray(history)||history.length>historyLimit||!history.every(validSeat)||new Set(history).size!==history.length)
    return '已抽题目记录不完整。'
  if(room.relayPacks!==undefined || room.relayOwner!==undefined || room.relaySince!==undefined){
    if(!keysValid(room.relayPacks)||!validSeat(room.relayOwner)||!Number.isSafeInteger(room.relaySince)||room.relaySince<0)return '题包选择记录不符。'
  }
  if(!room.game)return null
  try{
    const words=promptList(room.game), issued=room.game.data.issued
    if(!issued){
      return room.schemaVersion===37&&!room.game.data.social&&words.every(word=>classicPrompts.includes(word))?null:'旧版题目不符。'
    }
    // Issued questions live by value. Deactivating or pruning a release cannot change an old book.
    if(!Array.isArray(issued.sources)||issued.sources.length!==words.length||
      issued.sources.some(s=>!s||!relayPackId(s.packId)||!(room.relayPacks??fallback).includes(s.packId)&&s.packId!=='relay-base'||
        !Number.isSafeInteger(s.version)||s.version<1||typeof s.wordId!=='string'||!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(s.wordId)||s.wordId.length>80)||
      words.some(w=>normalizeDrawAndGuessAnswer(w)!==w||!normalizeDrawAndGuessGuess(w))||
      new Set(words.map(keyFor)).size!==words.length||signature(words,issued.sources)!==issued.digest)return '开局题目与版本不符。'
  }catch{return '无法确认题目版本。'}
  return null
}

function freeze(items){
  const words=items.map(item=>item.answer)
  const sources=items.map(({packId,version,wordId})=>({packId,version,wordId}))
  return {words,issued:{sources,digest:signature(words,sources)}}
}

export function prepareRelay({bank,ready,random=randomInt}){
  async function published(actor,packId){
    try{
      const pack=await bank.get(actor,packId)
      if(!pack.publishedHead||pack.retired)fail(409,'PACK_UNAVAILABLE','题包未发布或已停用，请重新选题包。')
      const version=pack.publishedHead
      const release=await bank.getRelease(actor,packId,version)
      return relayEntries(release).map(({id,answer})=>({key:keyFor(answer),wordId:id,packId,version,answer}))
    }catch(error){
      if(error instanceof WordbankError && [403,404,409].includes(error.status))
        fail(409,'PACK_UNAVAILABLE','题包无法使用，请重新选题包。')
      throw error
    }
  }
  return async function prepareAction(room,userKey,input){
    if(!['configure','start'].includes(input.type))return {}
    const member=room.players.find(p=>p.userKey===userKey)
    if(member?.requests?.some(([id])=>id===input.requestId))return {}
    if(!member||member.id!==room.hostId)fail(403,'HOST_REQUIRED','只有房主可以选择题包或开始游戏。')
    if(room.phase!=='waiting')fail(409,'ROOM_LOCKED','这局已开始，下一局再选题包。')
    if(input.expectedRevision!==room.revision)fail(409,'REVISION_CONFLICT','房间已更新，请确认人数和题包。')
    const start=input.type==='start'
    if(start&&(room.players.length<4||room.players.some(p=>!p.ready)))return {}
    if(!start){
      const issue=selectionProblem(room,input)
      if(issue)fail(issue.status,issue.code,issue.message)
      if(input.relayTimes)return {}
    }
    await ready
    const ids=start?currentPacks(room):input.relayPacks
    const pools=await Promise.all(ids.map(id=>published(auth(userKey),id)))
    const count=new Set(pools.flat().map(item=>item.key)).size
    const needed=Math.max(4,room.players.length)
    if(count<needed)fail(400,'WORD_POOL_SMALL',`去重后只有 ${count} 道题，需要 ${needed} 道。请多选一个题包。`)
    if(!start)return {}
    return {relayDraw:{pools,history:room.relayHistory??[],random}}
  }
}
export function dealFor(room,options){
  if(!options.relayDraw){
    if(currentPacks(room).some(id=>id!=='relay-base'))fail(409,'PACK_UNAVAILABLE','请重新选择题包。')
    // Isolated room-store users have no catalog, but still get recency and immutable titles.
    const rows=prompts.map((answer,i)=>({key:keyFor(answer),answer,packId:'relay-base',version:1,wordId:'built-in-'+i}))
    return freeze(drawPacks([rows],room.players.length,room.relayHistory??[],options.serverRandomInt??randomInt))
  }
  const {pools,history,random}=options.relayDraw
  return freeze(drawPacks(pools,room.players.length,history,random))
}

import { promptGroups } from '../../app/games/party/match.mjs'
import { createDrawAndGuessWordbank } from './draw-and-guess-wordbank.mjs'

// Same transactional editor, separate encrypted records (including quota and receipts).
export const relayScopes = Object.freeze({
  'wordbank-packs':'relay-packs', 'wordbank-releases':'relay-releases', 'wordbank-index':'relay-index'
})
export const relayPackId = id => typeof id==='string' && /^(?:relay-base|relay-pack-[a-f0-9]{24})$/.test(id)

function partition(storage) {
  const map=scope=>{
    if(!Object.hasOwn(relayScopes,scope)) throw new TypeError('Unsupported relay bank scope')
    return relayScopes[scope]
  }
  const move=row=>({...row,scope:map(row.scope)})
  return {
    read:(scope,id)=>storage.read(map(scope),id),
    compareAndSwapMany:({changes,guards=[],...options})=>storage.compareAndSwapMany({
      ...options, changes:changes.map(move),guards:guards.map(move)
    })
  }
}

const initial = {
  categories:promptGroups.map(({id,name})=>({id,name,status:'active'})),
  words:promptGroups.flatMap(({id,items})=>items.map((answer,i)=>({
    id:`relay-${id}-${i+1}`, packId:'relay-base', category:id, answer, aliases:[], tags:[],
    status:'reviewed',definitionVersion:1, language:'zh',source:'画画传话',
    hintLength:[...answer].length,difficulty:id==='classic'?'easy':'normal'
  })))
}
export function createRelayWordbank({storage,now}) {
  return createDrawAndGuessWordbank({storage:partition(storage), now, relaySeed:initial,
    limits:{privateWords:2000,sharedWords:2000,sharedBytes:2097152}})
}

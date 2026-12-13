import {validCheckpoint} from './checkpoint.mjs'
const slot = 'outpost-1.saves'
const hash = async text => {
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))
  return [...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('')
}
const validVersion = n=>Number.isSafeInteger(n)&&n>=0
const matches = (a,b)=>JSON.stringify(a)===JSON.stringify(b)

// A single local write commits the checkpoint and its upload intent. A lost
// response can be resolved by comparing the received cloud version and digest.
export function journal({owner,key,account,active,notify,choose,restore,problem,changedAccount}){
  let data=localStorage.getItem(key)
  let record=data===null?{version:0,save:null,dirty:false,backups:[]}:JSON.parse(data)
  if(!validVersion(record.version)||record.save!==null&&!validCheckpoint(record.save)||
    !Array.isArray(record.backups)||!record.backups.every(validCheckpoint))throw Error('无法读取这份存档，已保留原件。')
  let closed=false,pending,queued=false,again=false,timer,unsafe=false,blocked=false
  const alive=()=>!closed&&active()
  const online=()=>navigator.onLine!==false&&account().authenticated&&account().userKey===owner
  function commit(next){
    if(!alive())return false
    if(localStorage.getItem(key)!==data){closed=true;problem('另一页更新了存档，已保留最新进度。请重新打开。',true);return false}
    record=next
    try{
      const nextData=JSON.stringify(record)
      localStorage.setItem(key,nextData)
      data=nextData
      unsafe=false
      return true
    }catch{
      if(!unsafe){unsafe=true;problem('本机空间不足。请先腾出空间，再重试保存。')}
      return false
    }
  }
  const later=ms=>{
    clearTimeout(timer)
    if(alive()&&online()&&!blocked)timer=setTimeout(()=>void sync(),ms)
  }
  function notifyState(){
    if(!alive())return
    notify(unsafe?'未保存':blocked?'选择进度':record.dirty?online()?'待同步':'已存本机':
      !record.save?'':online()?'已同步':'已存本机',record.dirty||unsafe||blocked)
  }
  function backup(other){
    if(!other||record.backups.some(c=>matches(c,other)))return record.backups
    return [other,...record.backups]
  }
  async function request(method,body){
    if(!alive()||!online())throw Error('offline')
    const headers={'X-Game-Save-Owner':owner}
    if(body)Object.assign(headers,{'Content-Type':'application/json','X-CSRF-Token':account().csrf})
    const ctl=new AbortController(), timeout=setTimeout(()=>ctl.abort(),5000)
    try{
      const res=await fetch('./api/outpost/save',{method,cache:'no-store',credentials:'same-origin',headers,body,
        keepalive:!!body&&new Blob([body]).size<48000,signal:ctl.signal})
      if(!res.ok)throw Object.assign(Error('save'),{status:res.status})
      const result=await res.json()
      if(!validVersion(result.version))throw Error('version')
      return result
    }finally{clearTimeout(timeout)}
  }
  async function reconcile(){
    const remote=await request('GET')
    if(!alive())return false
    const {version,save}=remote
    if(!save&&version===0&&record.version===0)return true
    const other=save?.key===slot&&JSON.parse(save.data)
    if(!validCheckpoint(other)||version<record.version){blocked=true;problem('云端存档版本异常。本机进度已保留，请稍后重试。');return false}
    const receipt=record.intent
    const accepted=receipt&&receipt.version+1===version&&receipt.hash===await hash(save.data)
    if(!alive())return false
    if(matches(record.save,other)){
      return commit({...record,dirty:false,version,intent:null})
    }
    if(accepted||record.version===version&&record.dirty){
      return commit({...record,version,intent:null})
    }
    // Both continued from the same checkpoint. Never choose by wall clock.
    if(record.dirty&&record.save){
      blocked=true
      const local=record.save
      const pick=await choose(local,other)
      if(!alive()||pick===null)return false
      blocked=false
      if(pick==='local')return commit({...record,version,intent:null,dirty:true,backups:backup(other)})
      if(!commit({...record,save:other,version,intent:null,dirty:false,backups:backup(record.save)}))return false
    }else if(!commit({...record,save:other,version,intent:null,dirty:false}))return false
    restore(other)
    return true
  }
  async function upload(){
    const {save,version}=record
    if(!save||!record.dirty||blocked||unsafe)return
    const value=JSON.stringify(save)
    const intent={version,hash:await hash(value)}
    if(!alive()||!commit({...record,intent}))return
    const result=await request('PUT',JSON.stringify({version,save:{key:slot,data:value}}))
    if(!alive())return
    if(result.version!==version+1){again=true;return}
    commit({...record,version:result.version,dirty:record.save!==save,intent:null})
  }
  async function sync(compare=false){
    if(!alive()||blocked||unsafe)return
    if(!online()){notifyState();return false}
    if(pending){queued=true;again||=compare;return pending}
    if(!compare&&!record.dirty)return true
    clearTimeout(timer)
    pending=(async()=>{
      try{
        if((compare||record.intent)&&!await reconcile())return false
        if(alive())await upload()
        return !unsafe
      }catch(error){
        if(!alive())return false
        if([401,403].includes(error.status)){changedAccount();return false}
        if(error.status===409){queued=true;again=true;return false}
        if(error.status===400||error.status===413){blocked=true;problem('这份存档暂时无法同步，已保留在本机。');return false}
        later(12000)
        return false
      }
    })()
    const result=await pending
    pending=null
    notifyState()
    if(queued||again){const compareNext=again;queued=again=false;return sync(compareNext)}
    return result
  }
  function save(c,urgent=false){
    if(!alive())return
    if(!validCheckpoint(c)){problem('进度发生异常，已保留上次存档。');return}
    const wrote=commit({...record,save:c,dirty:true})
    notifyState()
    if(wrote&&!blocked){
      if(urgent)void sync()
      else later(800)
    }
  }
  return {get current(){return record.save},get copies(){return record.backups},get blocked(){return blocked},
    save,sync,notifyState, retry(){blocked=false;if(commit(record))void sync(true)},
    beforeReset(){return !record.save||commit({...record,backups:backup(record.save)})},
    select(c){
      if(!alive()||!record.backups.includes(c)||blocked)return
      const backups=backup(record.save).filter(b=>b!==c)
      const copy={...c,time:Date.now()}
      if(commit({...record,backups,save:copy,dirty:true})){restore(copy);notifyState();void sync(true)}
    },
    close(){closed=true;clearTimeout(timer)}}
}


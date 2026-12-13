import {entryStorageKey} from '../../entry-path.mjs'
import {OUTPOST_OWNER_KEY,accountState,loadAccount,loginHref,lockOutpost,onAccountChange,outpostKey} from '../../account-client.mjs'
import {journal} from './journal.mjs'
const $=id=>document.getElementById(id)
const home=$('entry'),screen=$('outpost'),dialog=$('saves'),list=$('save-list')
let owner,run,book,release,locked=false,inFlight=false,validating=null,preparing,needsChoice=null
const who=()=>{try{return localStorage.getItem(OUTPOST_OWNER_KEY)}catch{return null}}
const active=()=>!locked&&who()===owner
const online=()=>navigator.onLine!==false
const when=c=>new Date(c.time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
const summary=c=>`第 ${c.wave} 波 · ${c.state===3?'已结束':c.state===2?'待选强化':Math.floor(c.totalTime)+' 秒'} · ${when(c)}`
const create=(parent,tag,text,click)=>{
  const el=document.createElement(tag)
  el.textContent=text
  if(click)el.addEventListener('click',click)
  parent.append(el)
  return el
}
const button=(label,action)=>create(list,'button',label,action)
const reload=()=>location.reload()
const login=()=>location.replace(loginHref('/outpost.html'))
function explain(text,choices=[]){
  screen.hidden=true
  home.hidden=false
  $('entry-text').textContent=text
  const buttons=$('entry-actions')
  buttons.replaceChildren()
  for(const [label,action] of choices)create(buttons,'button',label,action)
}
function stop(text){
  if(locked)return
  locked=true
  run?.stop();book?.close();release?.()
  needsChoice?.(null);needsChoice=null
  dialog.close()
  explain(text,[['重新进入',reload]])
}
function checkAccount(state){
  if(locked||!owner)return
  if(!active()||state.authenticated&&state.userKey!==owner)stop('账号已切换，请重新进入。')
}
function sheet(title,message){
  run?.pause()
  $('save-label').textContent=title
  list.replaceChildren()
  create(list,'p',message)
  if(!dialog.open)dialog.showModal()
}
function problem(message,fatal=false){
  if(fatal){stop(message);return}
  sheet('保存遇到问题',message)
  button('重试保存',()=>{dialog.close();book.retry()})
  button('留在本机',()=>dialog.close())
}
function choose(local,cloud){
  sheet('接着玩哪一份？','两边都有新进度。选一份继续，另一份会保留在本机存档里。')
  return new Promise(resolve=>{
    needsChoice=resolve
    const pick=which=>{dialog.close();needsChoice=null;resolve(which)}
    button('本机 · '+summary(local),()=>pick('local'))
    button('云端 · '+summary(cloud),()=>pick('cloud'))
  })
}
dialog.addEventListener('cancel',e=>{if(needsChoice)e.preventDefault()})
function manage(){
  if(!run||!active()||needsChoice)return
  sheet('战斗存档',book.current?summary(book.current):'部署后自动保存。')
  create(list,'p',[$('sync').textContent,$('prepared').textContent].filter(Boolean).join(' · '))
  button('返回游戏',()=>dialog.close())
  if(!accountState().authenticated&&online())button('登录同步',login)
  if(!$('prepared').dataset.ready)button('重新准备离线游戏',()=>{dialog.close();void prepare()})
  if(book.blocked){button('核对云端存档',()=>{dialog.close();book.retry()});return}
  if(book.current?.state<3)button('重新部署',()=>{
    sheet('从第一波重新开始？','当前进度会留在这台设备的存档里。')
    button('继续原进度',()=>dialog.close())
    button('重新部署',()=>{if(book.beforeReset()){dialog.close();run.newGame()}})
  })
  if(book.copies.length)create(list,'p','本机保留的其他进度')
  for(const c of book.copies)button(summary(c),()=>{
    sheet('恢复这份进度？',summary(c)+'。当前进度会保留在本机。')
    button('恢复并同步',()=>{dialog.close();book.select(c)})
    button('取消',manage)
  })
}
function message(worker){
  return new Promise((resolve,reject)=>{
    const ch=new MessageChannel()
    const timeout=setTimeout(()=>{ch.port1.close();reject(Error('timeout'))},12000)
    ch.port1.onmessage=({data})=>{clearTimeout(timeout);ch.port1.close();resolve(data?.ready)}
    worker.postMessage({kind:'prepare-outpost'},[ch.port2])
  })
}
async function prepareFiles(){
  const sw=navigator.serviceWorker
  if(!sw||!isSecureContext)return false
  let worker=sw.controller
  if(!worker||online()){
    const registration=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>null)
    worker=registration?.installing||registration?.waiting||registration?.active||worker
    if(!worker)return false
    if(worker.state!=='activated'){
      await Promise.race([sw.ready,new Promise(resolve=>setTimeout(resolve,3500))])
    }
  }
  return worker&&message(worker)
}
async function prepare(){
  if(preparing||!active())return
  $('prepared').textContent='准备中'
  preparing=prepareFiles()
  const ready=await preparing.catch(()=>false)
  preparing=null
  if(!active())return
  $('prepared').textContent=ready?'可离线':'修复离线包'
  if(ready){
    $('prepared').dataset.ready='1'
    if(online())navigator.storage?.persist?.().catch(()=>{})
  }else delete $('prepared').dataset.ready
}
async function reserve(key){
  if(navigator.locks?.request)return new Promise((resolve,reject)=>{
    navigator.locks.request(key,{ifAvailable:true},lock=>{
      if(!lock){resolve(false);return}
      return new Promise(unlock=>{release=unlock;resolve(true)})
    }).catch(reject)
  })
  // On older engines a write still compares the complete previous journal.
  return true
}
async function verify(){
  if(!online()||locked)return
  validating??=loadAccount().catch(()=>null).finally(()=>{validating=null})
  return validating
}
async function reconnect(){
  if(locked||document.hidden||!book)return
  if(!active()){stop('请用原账号重新进入。');return}
  if(!online()){book.notifyState();return}
  await verify()
  if(!active())return
  if(!$('prepared').dataset.ready)void prepare()
  if(!needsChoice)void book.sync(true)
  book.notifyState()
}
function suspend(){
  if(!active())return
  run?.pause()
  if(!needsChoice)void book?.sync()
}
async function open(){
  if(locked||inFlight||!active())return
  inFlight=true
  try{
    const {mount}=await import('./game.mjs')
    if(!active())return
    screen.hidden=false
    home.hidden=true
    run=mount(book.current,(c,urgent)=>book.save(c,urgent))
    book.notifyState()
    if(document.hidden)suspend()
  }catch{explain('游戏文件未载入。请联网重试，原存档会保留。',[['重试',reload]])}
  finally{inFlight=false}
}
async function begin(){
  const local=who()
  const verifyNow=verify()
  const state=local?await Promise.race([verifyNow,new Promise(resolve=>setTimeout(resolve,1200))]):await verifyNow
  const key=state?.authenticated?state.userKey:who()
  if(!key||!/^[a-f0-9]{64}$/.test(key)){
    if(state?.loginReady&&online()){login();return}
    explain('首次需要联网登录。打开一次后就能离线继续。',[['重新连接',reload]])
    return
  }
  const journalKey=outpostKey(key)
  if(!await reserve(journalKey)){explain('荒原哨站已在另一页打开。请先关掉那一页。',[['重新进入',reload]]);return}
  if(state?.authenticated&&accountState().userKey!==key||!state?.authenticated&&who()!==key){stop('账号已变更。');return}
  owner=key
  try{
    localStorage.setItem(OUTPOST_OWNER_KEY,key)
    const probe=entryStorageKey('outpost.storage-probe')
    localStorage.setItem(probe,'1')
    if(localStorage.getItem(probe)!=='1')throw Error()
    localStorage.removeItem(probe)
  }catch{
    stop('本机无法保存。请允许浏览器保存数据或清理空间后重试。');return
  }
  book=journal({owner,key:journalKey,account:accountState,active,choose,restore:c=>run?.restore(c),problem,
    changedAccount:()=>{void verify().then(state=>{
      if(state?.authenticated&&state.userKey===owner&&active())book.retry()
      else if(state&&!state.authenticated)book.notifyState()
    })},
    notify:(text,dirty)=>{$('sync').textContent=text;$('progress').toggleAttribute('data-dirty',dirty)}})
  void prepare()
  const synced=state?.authenticated?await book.sync(true):false
  if(!active())return
  if(!synced&&!book.current&&online()){
    explain('暂时没读到云端进度。可以先玩，本机不会覆盖已有云档。',[
      ['重试读取',reload],['先在本机玩',()=>void open()]])
  }else await open()
  if(!state&&online())void verifyNow.then(()=>reconnect())
}
$('progress').onclick=manage
$('home').onclick=e=>{
  e.preventDefault()
  suspend()
  const exit=()=>location.assign('./')
  if(!active()||!online()){exit();return}
  void Promise.race([book.sync(),new Promise(resolve=>setTimeout(resolve,650))]).then(()=>{if(!dialog.open)exit()})
}
onAccountChange(checkAccount)
window.addEventListener('storage',e=>{if(owner&&(!e.key||e.key===OUTPOST_OWNER_KEY)&&!active())stop('当前账号已退出。')})
window.addEventListener('offline',()=>book?.notifyState())
window.addEventListener('online',reconnect)
window.addEventListener('pagehide',e=>{suspend();if(!e.persisted)release?.()})
window.addEventListener('pageshow',e=>{if(e.persisted)void reconnect()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else void reconnect()})
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false})
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false})
void begin().catch(()=>stop('无法读取存档，已保留原件。请稍后重试。'))


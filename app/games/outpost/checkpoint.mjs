// Version one records simulation state, not the DOM, cosmetic particles or identity.
// Server and browser share this allowlist. References into the field are integer indices.
const stats = 'x y maxHP currentHP attack attackSpeed attackRange critRate critDamage lifeSteal damageTakenMult hpRegen multiShot spreadAngle splitCount splitDamage splitTimes pierceCount burnDuration slowPower chainCount bulletSize trailLength xp level attackTimer targetAngle currentAngle'.split(' ')
const mover = 'x y hp speed hitFlash wobble'.split(' ')
const flight = 'x y damage splitGeneration pierceLeft size trailLength angle vx vy'.split(' ')
const letters = ['NORMAL','TANK','FAST','BOSS']
const elements = [null,'fire','poison','lightning','ice','chaos']
const kinds = ['slow','stun','burn','poison']
const integer = (x,min,max)=> Number.isSafeInteger(x)&&x>=min&&x<=max
const flag = v=>typeof v==='boolean'
const num = x=>Number.isFinite(x)&&Math.abs(x)<1e100
const card = x=>typeof x==='string'&&/^C(?:0[1-9]|1\d|2[0-8])$/.test(x)
const list = (a,max,ok)=>Array.isArray(a)&&a.length<=max&&a.every(ok)
const values = (a,fields)=>Array.isArray(a)&&a.length===fields.length&&a.every(num)
const pack = (fields,object)=>fields.map(k=>object[k])
const unpack = (fields,data,object)=>fields.forEach((k,i)=>{object[k]=data[i]})
const effect = a=>Array.isArray(a)&&a.length===3&&kinds.includes(a[0])&&num(a[1])&&num(a[2])
function validEnemy(e){
  return Array.isArray(e)&&e.length===3&&letters.includes(e[0])&&values(e[1],mover)&&list(e[2],8192,effect)
}
function validFlight(f,size){
  return Array.isArray(f)&&f.length===7&&values(f[0],flight)&&elements.includes(f[1])&&
    flag(f[2])&&flag(f[3])&&flag(f[4])&&integer(f[5],-1,size-1)&&list(f[6],size,n=>integer(n,0,size-1))
}
export function validCheckpoint(c){
  return !!c&&Object.keys(c).length===16&&c.schema===1&&integer(c.time,0,8640000000000000)&&integer(c.state,1,3)&&
    integer(c.wave,1,100000)&&integer(c.kills,0,Number.MAX_SAFE_INTEGER)&&num(c.totalTime)&&c.totalTime>=0&&
    num(c.spawnTimer)&&num(c.spawnInterval)&&c.spawnInterval>0&&flag(c.waveBreak)&&num(c.waveBreakTimer)&&
    list(c.spawnQueue,300000,x=>letters.includes(x))&&list(c.modules,50000,card)&&
    list(c.choices,3,card)&&(c.state===2?c.choices.length===3:c.choices.length===0)&&
    list(c.enemies,4096,validEnemy)&&list(c.flights,8192,p=>validFlight(p,c.enemies.length))&&
    Array.isArray(c.tower)&&c.tower.length===4&&values(c.tower[0],stats)&&
    flag(c.tower[1])&&flag(c.tower[2])&&elements.includes(c.tower[3])&&
    ['multiShot','splitCount','splitTimes','chainCount','pierceCount','trailLength'].every(k=>integer(c.tower[0][stats.indexOf(k)],0,k==='multiShot'?10000:128))&&
    Math.abs(c.tower[0][26])<1e6&&Math.abs(c.tower[0][27])<1e6&&c.tower[0][23]<1e7&&c.tower[0][23]>=0&&
    c.tower[0][2]>0&&c.tower[0][5]>0&&integer(c.tower[0][stats.indexOf('level')],1,50001)
}
export function toCheckpoint(g,time){
  const t=g.tower
  const index=new Map(g.enemies.map((e,i)=>[e,i]))
  return {schema:1,time,state:g.state,wave:g.wave,kills:g.kills,totalTime:g.totalTime,
    spawnTimer:g.spawnTimer,spawnInterval:g.spawnInterval,waveBreak:g.waveBreak,waveBreakTimer:g.waveBreakTimer,
    spawnQueue:g.spawnQueue.slice(),modules:g.modules.map(c=>c.id),choices:g.state===2?g.cardCandidates.map(c=>c.id):[],
    tower:[pack(stats,t),t.hasSplash,t.hasInstantKill,t.elementType],
    enemies:g.enemies.map(e=>[e.type,pack(mover,e),e.debuffs.map(d=>[d.type,d.duration,d.damage??d.power])]),
    flights:g.projectiles.map(p=>[pack(flight,p),p.element,p.isCrit,p.isSplit,p.homing,index.get(p.target)??-1,
      [...p.hitEnemies].filter(e=>index.has(e)).map(e=>index.get(e))])}
}

export function restoreCheckpoint(g,c,{Tower,Enemy,Projectile,CARDS}){
  if(!validCheckpoint(c))throw Error('存档版本不兼容')
  const cards=new Map(CARDS.map(c=>[c.id,c]))
  const tower=new Tower()
  unpack(stats,c.tower[0],tower)
  tower.hasSplash=c.tower[1]
  tower.hasInstantKill=c.tower[2]
  tower.elementType=c.tower[3]
  const enemies=c.enemies.map(([type,motion,status])=>{
    const e=new Enemy(type,c.wave)
    unpack(mover,motion,e)
    e.debuffs=status.map(([type,duration,n])=>({type,duration,[type==='slow'||type==='stun'?'power':'damage']:n}))
    return e
  })
  const projectiles=c.flights.map(([track,element,crit,split,homing,target,hit])=>{
    const p=new Projectile(track[0],track[1],enemies[target]??null,track[2],crit,tower,{angle:track[7],isSplit:split})
    unpack(flight,track,p)
    p.element=element
    p.color=p.getElementColor()
    p.homing=homing
    p.hitEnemies=new Set(hit.map(i=>enemies[i]))
    return p
  })
  for(const key of ['state','wave','kills','totalTime','spawnTimer','spawnInterval','waveBreak','waveBreakTimer'])g[key]=c[key]
  Object.assign(g,{tower,enemies,projectiles,spawnQueue:c.spawnQueue.slice(),modules:c.modules.map(id=>cards.get(id)),
    cardCandidates:c.choices.map(id=>cards.get(id)),particles:[],dmgTexts:[],lightningEffects:[],screenShake:0,
    paused:c.state===1,helpOpen:false})
}

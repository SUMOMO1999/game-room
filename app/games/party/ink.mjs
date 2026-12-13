// Paper coordinates are 512 × 384. Old brushes including #7 (eraser) retain their wire IDs.
// Long vectors start with ~. Extremely dense pages use ! and bounded palette runs.
const SHORT=5400, widths=[256,192,140]
export const INK_LIMIT = 15000
export const COLORS = ['#242c43','#e04c48','#eb9524','#ffcd36','#178967','#2768c4','#8958b8','#fffcf2',
  '#ffffff','#c6ccd2','#707882','#472f2c','#995832','#cb8554','#e7aa78','#ffdbb5',
  '#ff949b','#eb4c96','#ad2046','#ffefa1','#9fce4c','#144673','#41bceb','#68dace','#c899ed']
export const WIDTHS = [3,7,15,29]
const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
const smaller = (x, max) => Math.min(max, Math.max(0, Math.round(x)))
export const startStroke = (color,size) => color<8?'.'+alphabet[color*4+size]:'.:'+alphabet[color]+size
export function point(x, y) {
  const v = smaller(x,511) * 384 + smaller(y,383)
  return alphabet[v >> 12]+alphabet[(v >> 6)&63]+alphabet[v&63]
}
export function undo(ink) { return ink.slice(0, Math.max(0, ink.lastIndexOf('.'))) }
function vectors(ink, visit,hasBackground=false) {
  if (typeof ink !== 'string' || ink.length<5 || ink[0]!=='.') return false
  let hasMark=hasBackground
  for(let i=0; i<ink.length;){
    if (ink[i++]!=='.') return false
    let color,size
    if(ink[i]===':'){
      i++
      color=alphabet.indexOf(ink[i++]);size=alphabet.indexOf(ink[i++])
      if(color<8||color>=COLORS.length||size<0||size>=WIDTHS.length)return false
    }else{
      const c=alphabet.indexOf(ink[i++])
      if(c<0||c>=32)return false
      color=c>>2;size=c&3
    }
    if (color!==7) hasMark=true
    let first=true
    while(i<ink.length && ink[i]!=='.'){
      const a = alphabet.indexOf(ink[i++]), b = alphabet.indexOf(ink[i++]), d = alphabet.indexOf(ink[i++])
      if (a<0 || a>47 || b<0 || d<0) return false
      const p=(a<<12)|(b<<6)|d
      visit?.(Math.floor(p/384), p%384, color, size, first)
      first=false
    }
    if(first) return false
  }
  return hasMark
}
// Palette IDs are single pixels. Higher codes extend the previous colour by 1..39 pixels.
// Reject malformed lengths before any browser allocation; only fixed sizes are accepted.
function bitmap(ink,paintRun){
  const w=widths[ink[1]]
  if(!w||ink.length>INK_LIMIT)return false
  const total=w*w*3/4
  let marked=false,at=0,last=-1
  for(let j=2;j<ink.length;j++){
    const id=alphabet.indexOf(ink[j])
    if(id<0)return false
    const run=id<COLORS.length?1:id-COLORS.length+1
    if(id<COLORS.length)last=id
    if(last<0||at+run>total)return false
    if(last!==7)marked=true
    paintRun?.(at,last,run)
    at+=run
  }
  return marked&&at===total
}
const baseLayer=raw=>raw.split('.',1)[0]
export function readInk(ink,visit) {
  if(typeof ink!=='string'||ink.length>INK_LIMIT)return false
  if(ink[0]==='!')return bitmap(ink)
  if(ink[0]==='~')return vectors(ink.slice(1),visit)
  return ink.length<=SHORT&&vectors(ink,visit)
}
// Stroke headers 0..27 are real inks, 28..31 are erasers.
export const hasPaint=ink=>ink.startsWith('!')||/\.[0-9A-R:]/.test(ink)
export function usableSketch(ink) {
  if(typeof ink!=='string')return false
  if(ink[0]==='!'){
    const base=baseLayer(ink)
    return bitmap(base)&&(ink.length===base.length||vectors(ink.slice(base.length),null,true))
  }
  return vectors(ink)
}
export const editInk=ink=>ink?.startsWith('~')?ink.slice(1):ink
export function brush(ctx,x,y,color,size,first) {
  if (first) {
    ctx.beginPath()
    ctx.fillStyle=ctx.strokeStyle=COLORS[color]
    ctx.lineWidth=WIDTHS[size]
    ctx.lineCap=ctx.lineJoin='round'
    ctx.arc(x,y,WIDTHS[size]/2,0,Math.PI*2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(x,y)
  } else {
    ctx.lineTo(x,y)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x,y)
  }
}
export function paint(canvas, ink) {
  const ctx = canvas.getContext('2d')
  ctx.setTransform(canvas.width/512,0,0,canvas.height/384,0,0)
  ctx.fillStyle=COLORS[7]
  ctx.fillRect(0,0,512,384)
  if(!ink)return
  let raw=editInk(ink)
  if(raw[0]==='!'){
    const base=baseLayer(raw),w=widths[base[1]]
    if(!w)return
    const layer=canvas.ownerDocument.createElement('canvas')
    layer.width=w;layer.height=w*3/4
    const c=layer.getContext('2d'),pixels=c.createImageData(w,layer.height)
    if(!bitmap(base,(at,id,count)=>{
      for(let j=at;j<at+count;j++)pixels.data.set(palette[id],j*4)
    }))return
    c.putImageData(pixels,0,0)
    ctx.drawImage(layer,0,0,512,384)
    raw=raw.slice(base.length)
  }
  vectors(raw,(...p)=>brush(ctx,...p))
}


const palette=COLORS.map(color=>[1,3,5].map(k=>parseInt(color.slice(k,k+2),16)).concat(255))
function flatten(canvas) {
  const layer=canvas.ownerDocument.createElement('canvas')
  for(const [index,w] of widths.entries()){
    layer.width=w;layer.height=w*3/4
    const ctx=layer.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(canvas,0,0,w,layer.height)
    const {data}=ctx.getImageData(0,0,w,layer.height)
    let result='!'+index,last=-1,repeat=0
    for(let p=0;p<data.length&&result.length<=INK_LIMIT;p+=4) {
      let nearest=0,best=Infinity
      for(let i=0;i<palette.length;i++){
        const rgb=palette[i]
        const d=(data[p]-rgb[0])**2+(data[p+1]-rgb[1])**2+(data[p+2]-rgb[2])**2
        if(d<best){best=d;nearest=i;if(!best)break}
      }
      if(nearest===last&&repeat<alphabet.length-palette.length){repeat++;continue}
      if(repeat)result+=alphabet[palette.length+repeat-1]
      repeat=0;last=nearest;result+=alphabet[nearest]
    }
    if(repeat)result+=alphabet[palette.length+repeat-1]
    if(result.length<=INK_LIMIT)return bitmap(result)?result:''
  }
  // 140 × 105 always fits even if no adjacent pixels share a colour.
  throw new Error('画稿编码超出范围。')
}
// Simplify each stroke independently in small windows so even scribbles with
// thousands of sharp corners cannot turn the last second into a quadratic job.
function simplify(ink,tolerance) {
  let out='',points=[],header=''
  function emit(a,b) {
    const [x,y]=points[a],dx=points[b][0]-x,dy=points[b][1]-y
    const norm=dx*dx+dy*dy||1
    let furthest=-1,max=tolerance*tolerance
    for(let i=a+1;i<b;i++){
      const rx=points[i][0]-x,ry=points[i][1]-y
      const u=Math.min(1,Math.max(0,(rx*dx+ry*dy)/norm))
      const d=(rx-u*dx)**2+(ry-u*dy)**2
      if(d>max){max=d;furthest=i}
    }
    if(furthest<0)out+=point(...points[b])
    else {emit(a,furthest);emit(furthest,b)}
  }
  function flush(){
    if(!points.length)return
    out+=header+point(...points[0])
    for(let i=0;i<points.length-1;i+=64)emit(i,Math.min(i+64,points.length-1))
    points=[]
  }
  vectors(ink,(x,y,color,size,first)=>{
    if(first){flush();header=startStroke(color,size)}
    points.push([x,y])
  })
  flush()
  return out
}
export function packSketch(ink,canvas) {
  if(!ink||!usableSketch(ink))return ''
  if(ink[0]==='!')return ink.includes('.')?flatten(canvas):ink
  if(ink.length<=SHORT)return ink
  for(const tolerance of [.45,.9,1.4,2]){
    const compact=simplify(ink,tolerance)
    if(compact.length<=SHORT)return compact
    if(compact.length<INK_LIMIT)return '~'+compact
  }
  return flatten(canvas)
}

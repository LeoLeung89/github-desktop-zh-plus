const fs=require('fs'),path=require('path'),crypto=require('crypto')
const core=require('./core.cjs'),games=require('./games.cjs').catalog,catalog=require('./catalog.json').concat(games)
const curated=new Map(catalog.map(x=>[x.id.toLowerCase(),x]))
const dir=path.join(core.data,'previews-v1')
const allowed=new Set(['raw.githubusercontent.com','user-images.githubusercontent.com','private-user-images.githubusercontent.com','github.com','github-production-user-asset-6210df.s3.amazonaws.com','www.openhasp.com','iina.io','cdn.mac-stats.com'])
const gamePhotos=new Set(games.flatMap(g=>g.photos))
function safe(s){
 if(gamePhotos.has(s))return true
 try{let u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&allowed.has(u.hostname)&&!u.search&&
 (u.hostname!=='github.com'||/^\/(?:user-attachments\/assets|[\w.-]+\/[\w.-]+\/assets)\//.test(u.pathname))}catch{return false}
}
function extract(text,id,branch='HEAD',file='README.md'){
 core.valid(id)
 const result=new Map(),base='https://raw.githubusercontent.com/'+id+'/'+branch+'/'
 const src=text.slice(0,350000).replace(/<!--[\s\S]*?-->|\x60\x60\x60[\s\S]*?\x60\x60\x60/g,'')
 const refs=new Map([...src.matchAll(/^\s*\[([^\]]+)\]:\s*<?([^\s>]+)/gm)].map(m=>[m[1].toLowerCase(),m[2]]))
 for(const m of src.matchAll(/!\[([^\]]*)\](?:\(\s*<?([^\s)>]+)|\[([^\]]+)\])|<img\b[^>]{0,1500}>/ig)){
  const alt=m[1]||m[0].match(/\balt=["']([^"']*)/i)?.[1]||''
  let s=m[2]||refs.get(m[3]?.toLowerCase())||m[0].match(/\bsrc\s*=\s*["']([^"']+)/i)?.[1]
  if(!s||s.length>700||/^(data:|\/\/)|shields\.io|badge|sponsor|donate|avatar|logo|icon[-_.\/]|paypal|qrcode|qr-code|\.svg|\.ico|workflows\/|build status|wechat|赞赏|二维码/i.test(s+' '+alt))continue
  try{
   s=s.replace(/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/(?:blob|raw)\//,'https://raw.githubusercontent.com/$1/').replace(/\?(raw=true|raw=1)$/,'')
   const u=new URL(s.startsWith('/')?base+s.slice(1):s,base+file)
   if(!safe(u.href)||!(/\.(png|jpe?g|gif|webp|bmp)$/i.test(u.pathname)||/\/assets\/|user-images\./.test(u.href)))continue
   const rank=/screen|preview|screenshot|界面|截图|演示|demo|showcase|overview|example|dashboard|window|ui[.\/_-]/i.test(alt+' '+s)?2:/diagram|architecture|schematic|graph|chart|wiring/i.test(alt+s)?-1:0
   result.set(u.href,rank)
  }catch{}
 }
 return [...result].sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,8)
}
const lists=new Map(),inflight=new Map(),pending=[]
let active=0
function queue(fn){return new Promise((ok,no)=>{pending.push(()=>{active++;fn().then(ok,no).finally(()=>{active--;pending.shift()?.()})});if(active<4)pending.shift()()})}
async function urls(id){
 core.valid(id)
 const rec=curated.get(id.toLowerCase())
 if(rec)return rec.photos
 if(!lists.has(id)){
  if(lists.size>220)lists.clear()
  lists.set(id,queue(async()=>{
   const r=await core.api('repos/'+id+'/readme')
   return extract(Buffer.from(r.content||'','base64').toString('utf8'),id,'HEAD',r.path)
  }).catch(()=>{lists.delete(id);return []}))
 }
 return lists.get(id)
}
const key=s=>crypto.createHash('sha256').update(s).digest('hex')
const pinned=new Set(catalog.flatMap(r=>r.photos).map(key))
function mime(buf){
 const h=buf.subarray(0,12).toString('hex')
 if(h.startsWith('89504e470d0a1a0a'))return 'png'
 if(h.startsWith('ffd8ff'))return 'jpeg'
 if(h.startsWith('47494638'))return 'gif'
 if(h.startsWith('424d'))return 'bmp'
 if(h.startsWith('52494646')&&h.endsWith('57454250'))return 'webp'
}
async function download(url){
 const net=process.versions.electron?require("electron").net:globalThis
 const max=8*1024*1024
 let dest=url
 for(let n=0;n<4;n++){
  let u=new URL(dest)
  if(u.protocol!=='https:'||(!allowed.has(u.hostname)&&!gamePhotos.has(dest))||u.username||u.password||u.port)throw Error('图片来源未验证')
  let r=await net.fetch(dest,{credentials:"omit",redirect:"manual",signal:AbortSignal.timeout(12000)})
  if(r.status>=300&&r.status<400&&r.headers.has('location')){dest=new URL(r.headers.get('location'),u).href;continue}
  if(!r.ok||Number(r.headers.get('content-length'))>max)throw Error('无法加载项目图片')
  const bytes=[];let size=0
  for await(const chunk of r.body){size+=chunk.length;if(size>max)throw Error('图片过大');bytes.push(chunk)}
  const b=Buffer.concat(bytes)
  if(!mime(b))throw Error('未识别图片')
  return b
 }
 throw Error('重定向过多')
}
async function load(url){
 if(!safe(url))throw Error('图片来源未验证')
 const f=path.join(dir,key(url))
 let b
 try{if(fs.statSync(f).size<=8388608)b=fs.readFileSync(f)}catch{}
 if(!b||!mime(b)){
  b=await download(url)
  try{
   fs.mkdirSync(dir,{recursive:true})
   const files=fs.readdirSync(dir).filter(k=>/^[a-f0-9]{64}$/.test(k)).map(k=>({k,...fs.statSync(path.join(dir,k))})).sort((a,b)=>a.mtimeMs-b.mtimeMs)
   let sum=files.reduce((v,x)=>v+x.size,b.length)
   for(const x of files){if(sum<=64*1024*1024)break;if(pinned.has(x.k))continue;fs.unlinkSync(path.join(dir,x.k));sum-=x.size}
   if(sum>64*1024*1024)return 'data:image/'+mime(b)+';base64,'+b.toString('base64')
   fs.writeFileSync(f,b,{flag:'wx'})
  }catch{}
 }
 return 'data:image/'+mime(b)+';base64,'+b.toString('base64')
}
async function photo(id,index){
 const arr=await urls(id)
 if(!Number.isInteger(index)||index<0||index>=arr.length)return {count:arr.length}
 let src=arr[index]
 if(!inflight.has(src))inflight.set(src,queue(()=>load(src)).finally(()=>inflight.delete(src)))
 try{return {count:arr.length,data:await inflight.get(src),url:src}}catch{return {count:arr.length}}
}
module.exports={catalog,photo,urls,extract,key,mime}

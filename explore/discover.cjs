const c=require('./core.cjs'),fs=require('fs'),path=require('path')
const file=path.join(c.data,'esp-feed-v2.json')
const sources=['topic:esp32','esp32 camera','esp32 audio','esp32 display','esp32 home-assistant','esp32 robotics','esp32 firmware','esp32-s3 stars:>5','esp32 stars:>10']
let data={parts:{}},busy=false,message=''
try{const saved=JSON.parse(fs.readFileSync(file,'utf8'));if(saved.parts&&typeof saved.parts==='object')data=saved}catch{}
function snapshot(){
 const map=new Map()
 for(const list of Object.values(data.parts))for(const r of list)map.set(r.id.toLowerCase(),r)
 return {variants:data.variants||[],items:[...map.values()],time:data.time,busy,message:message||data.message||''}
}
async function refresh(send){
 if(busy)return snapshot()
 busy=true;message='正在同步 GitHub…';send('feed',snapshot())
 let good=0
 try{
 const parts={...data.parts}
 const variants=c.release('78/xiaozhi-esp32',0).then(a=>a.assets.map(f=>f.name).filter(n=>/\.zip$/i.test(n)).slice(0,240)).catch(()=>null)
 for(let i=0;i<sources.length;i+=3){
 await Promise.all(sources.slice(i,i+3).map(async(q,k)=>{
 try{
 const query=q+' is:public archived:false fork:false'
 const key='search/repositories?'+new URLSearchParams({q:query,sort:i+k>=7?'updated':'stars',order:'desc',per_page:24})
 const res=await c.api(key,0)
 const rows=res.items.filter(r=>r.private===false&&!r.archived&&!r.fork&&!r.disabled).map(r=>({...c.summary(r),desc:(r.description||'').slice(0,300),topics:(r.topics||[]).slice(0,18)}))
 if(rows.length){parts[q]=rows;good++}
 }catch{}
 }))
 }
 const names=await variants
 if(good){
 message=good===sources.length?'已更新':good+'/'+sources.length+' 路成功，保留其余缓存'
 data={time:Date.now(),parts,message,variants:names||data.variants}
 fs.mkdirSync(c.data,{recursive:true})
 fs.writeFileSync(file+'.tmp',JSON.stringify(data),{mode:0o600})
 fs.renameSync(file+'.tmp',file)
 }else message='刷新失败，显示已有项目'
 }catch{message='缓存写入失败，暂用内存数据'}
 finally{busy=false;send('feed',snapshot())}
 return snapshot()
}
module.exports={refresh,snapshot}

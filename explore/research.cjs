'use strict'
const c=require('./core.cjs')
const hints=[
 [/唤醒|wake/i,'wake_word wakeword'],[/音频|录音|声音|语音/,'audio codec'],[/摄像|拍照/,'camera'],[/屏幕|显示/,'display lcd'],[/按键|按钮/,'button'],[/引脚|接线|管脚|gpio/i,'config.h pins gpio'],[/板型|开发板|硬件/,'board'],[/升级|固件更新/,'ota'],[/网络|联网/,'network wifi'],[/协议/,'protocol'],[/表情/,'emoji'],[/蓝牙/,'bluetooth ble'],[/界面/,'ui app'],[/编译|构建/,'build cmakelists'],[/电路|原理图/,'schematic pinout']
]
const opt=async(fn,fallback)=>{try{return await fn()}catch{return fallback}}
function rankFiles(tree,question){
 const words=new Set((question.toLowerCase().match(/[a-z][a-z0-9_+-]{2,}(?:\.[a-z]+)?/g)||[]).filter(t=>!['github','https','cpp','com','zip'].includes(t)))
 for(const [match,t] of hints)if(match.test(question))t.split(' ').forEach(w=>words.add(w))
 const normal=s=>s.toLowerCase().replace(/[-_. ]/g,'')
 const paths=tree.map(t=>t.path.split('/').slice(0,-1))
 const specific=new Set([...words].filter(w=>w.length>=5&&/\d/.test(w)).map(normal))
 const boards=new Set(paths.filter(parts=>parts.includes('boards')).flat().map(normal).filter(s=>specific.has(s)))
 function score(p){
  const f=p.toLowerCase(),name=f.split('/').pop()
  let n=12-f.split('/').length+(f.includes('_zh.')?3:0)+(/^(src|main|docs)\//.test(f)?3:0)
  const parts=f.split('/').map(normal)
  if(boards.size&&parts.includes('boards')&&!parts.some(piece=>boards.has(piece))&&!parts.includes('common'))return -1000
  if(parts.some(piece=>specific.has(piece)))n+=90
  if(/^(app|main|index|application)\./.test(name))n+=6
  if(/(\/test[s]?\/|\.test\.|vendor\/|\/generated\/)/.test(f))n-=12
  for(const word of words){
   const w=word.replace(/[-_.]/g,'')
   if(w.length<2)continue
   if(f.replace(/[-_.]/g,'').includes(w))n+=Math.min(25,w.length*2)+(name.replace(/[-_.]/g,'').includes(w)?9:0)
  }
  return n
 }
 return tree.filter(t=>t.type==='blob'&&t.mode==='100644'&&t.size>0&&t.size<=1000000&&/^[a-f0-9]{40,64}$/.test(t.sha)&&!/[\x00-\x1f]/.test(t.path)&&!/(^|\/)(\.env|AGENTS\.md|CLAUDE\.md|.*lock\.json|node_modules|dist|\.github)(\/|$)/i.test(t.path))
 .map(t=>({...t,score:score(t.path)})).filter(t=>t.score>-1000).sort((a,b)=>b.score-a.score)
}
function excerpt(text,len,query){
 if(text.length<=len)return text
 const terms=(query.match(/[a-zA-Z_][a-zA-Z0-9_]{2,}/g)||[]).map(w=>w.toLowerCase())
 for(const [re,w] of hints)if(re.test(query))terms.push(...w.split(' '))
 const lower=text.toLowerCase()
 const at=terms.map(t=>lower.indexOf(t)).find(n=>n>len-500)
 return at?text.slice(0,len/3)+'\n…\n'+text.slice(at-450,at+len*2/3-450):text.slice(0,len)+'\n…'
}
async function inspectRepo(id,query,op,count,repo){
 const base='repos/'+id,home='https://github.com/'+id
 const body={files:[],issues:[],similar:[],notes:[]},attachments=[]
 const search=/同类|替代|相似|竞品|类似|alternative/i.test(query)
 const [head,issues,related]=await Promise.all([
  opt(async()=>{
   const latest=await opt(()=>c.api(base+'/commits?per_page=1'),null)
   const rev=latest?.[0]?.sha||'HEAD'
   const result=await c.api(base+'/git/trees/'+rev+'?recursive=1')
   return {...result,rev}
  },null),
  opt(()=>c.api(base+'/issues?state=all&sort=updated&per_page=20'),null),
  search?opt(()=>c.search({q:repo.topics?.length?'topic:'+repo.topics[0]:id.split('/')[1].replace(/[-_]/g,' ')}),null):null
 ])
 if(op.cancelled)throw Error('已停止')
 if(!issues)body.notes.push('未读到 Issues')
 else body.issues=issues.filter(i=>!i.pull_request).slice(0,5).map(i=>({number:i.number,title:i.title,state:i.state,excerpt:(i.body||'').slice(0,350),url:home+'/issues/'+i.number}))
 if(related)body.similar=related.items.filter(r=>r.id!==id).slice(0,4).map(r=>({id:r.id,url:'https://github.com/'+r.id,description:r.desc.slice(0,250)}))
 if(search&&!body.similar.length)body.notes.push('没有获取到相似项目')
 if(!head?.tree){body.notes.push('源码目录不可用');return {body,attachments}}
 if(head.truncated)body.notes.push('仓库目录不完整')
 const files=rankFiles(head.tree,query)
 const docs=files.filter(f=>/\.(md|rst|mdx|txt)$/i.test(f.path)&&!/^readme(\..*)?$/i.test(f.path))
 const code=files.filter(f=>/\.(cc|cpp|c|cxx|h|hpp|ino|rs|swift|java|kt|go|cs|m|mm|dart|py|js|ts|tsx|jsx|vue|rb|php|json|toml|yaml|yml|sh)$/i.test(f.path)&&!/(\.min\.|\.bundle\.)/.test(f.path))
 const chosen=[...docs.slice(0,count===1?2:1),...code.slice(0,count===1?4:2)]
 const pic=/接线图|原理图|电路图|引脚图|schematic|pinout/i.test(query)&&files.find(f=>/(schematic|pinout|wiring|原理图|接线|引脚)/i.test(f.path)&&/\.(png|jpe?g)$/i.test(f.path))
 if(pic)chosen.push(pic)
 body.paths=[...code,...docs].slice(0,14).map(f=>f.path)
 const data=await Promise.all(chosen.map(f=>opt(async()=>{
  const blob=await c.api(base+'/git/blobs/'+f.sha)
  if(blob.encoding!=='base64'||blob.sha!==f.sha)return
  const bytes=Buffer.from(blob.content,'base64'),url=home+'/blob/'+head.rev+'/'+f.path.split('/').map(encodeURIComponent).join('/')
  if(f===pic){
   const mimeType=bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'image/png':bytes.subarray(0,3).toString('hex')==='ffd8ff'?'image/jpeg':null
   if(!mimeType)return
   attachments.push({type:'blob',mimeType,data:bytes.toString('base64'),displayName:f.path.split('/').pop()})
   return {path:f.path,url,kind:'图片'}
  }
  if(bytes.includes(0))return
  const text=bytes.toString('utf8'),part=excerpt(text,count===1?5200:2700,query)
  return {path:f.path,url,kind:docs.includes(f)?'文档':'源码',partial:part!==text,text:part}
 })))
 body.files=data.filter(Boolean)
 if(body.files.length<chosen.length)body.notes.push('部分文件无法读取')
 if(!body.files.some(f=>f.kind==='源码'))body.notes.push('未读到源码')
 if(/原理图|接线图|电路图|引脚图/i.test(query)&&!attachments.length)body.notes.push('未找到可读的接线图或原理图')
 return {body,attachments}
}
module.exports={inspectRepo,rankFiles,excerpt}

'use strict'
const recentChats=new Map()
let pendingAsk=null
function provider(){return $('#assistant').value}
function refreshReport(){
 $('#report').textContent=provider()==='Codex'?(currentJob.running?'分析中…':'Codex 结果'):(pendingAsk?.provider===provider()?'回答中…':'最近问答')
}
function setupAssist(){
 const select=$('#assistant')
 if(db.provider&&[...select.options].some(o=>o.value===db.provider))select.value=db.provider
 select.onchange=async()=>{
  for(const b of document.querySelectorAll('[data-assist]'))labelAI(b)
  refreshReport()
  try{await call('chooseAssistant',{provider:provider()})}catch(e){toast(error(e))}
 }
 refreshReport()
}
function labelAI(b){
 const codex=provider()==='Codex'
 b.textContent=codex?'交给 Codex':provider()==='WorkBuddy'?'问 WorkBuddy':'问 Copilot'
 b.title=codex?'立即使用当前 Codex 账号额度，发送公开项目地址和所选板型，开始只读分析':'使用 '+provider()+' 提问，确认发送后才会调用服务'
}
function aiButton(parent,items){
 const b=btn(parent,'',()=>{
  if(provider()==='Codex')return handoff(items)
  const target=view==='explore'&&topic==='esp'&&items.some(isBoard)?[board,$('#chip').value].filter(Boolean):[]
  return askPanel({provider:provider(),ids:items.map(r=>r.id),target})
 },'primary')
 b.dataset.assist='';labelAI(b)
}
function recentAnswer(){
 if(provider()==='Codex')return jobPanel()
 const x=recentChats.get(provider())
 if(x)return askPanel(x)
 toast('请先在项目卡片或对比页点击「问 '+(provider()==='WorkBuddy'?'WorkBuddy':'Copilot')+'」')
}
function sameChat(a,b){return a&&b&&a.provider===b.provider&&a.ids.join()===b.ids.join()&&a.target.join()===b.target.join()}
async function askPanel(x){
 const wb=x.provider==='WorkBuddy'
 if(sameChat(recentChats.get(x.provider),x))x=recentChats.get(x.provider)
 if(sameChat(pendingAsk,x))x=pendingAsk
 recentChats.set(x.provider,x)
 const body=panelBody(x.provider+' · 项目问答')
 const box=node('div',null,'chatBox',body)
 node('strong',[...x.ids,...x.target].join('  ·  '),'',box)
 node('p','发送后，'+x.provider+' 将收到问题、公开项目简介、README 节选、最新发布附件名和最近四轮问答，可能消耗账号额度。请勿输入密钥或私人资料。','hint',box)
 const log=node('div',null,'chatLog',box)
 const compose=node('div',null,'compose',box)
 const notice=node('div',null,'chatNotice',compose);notice.setAttribute('role','status')
 const input=node('textarea',null,'',compose);input.id='question';input.rows=2;input.maxLength=1500
 input.placeholder='想了解这个项目的哪一部分？  ⌘ Enter 发送'
 input.setAttribute('aria-label','项目问题')
 const line=node('div',null,'actions',compose)
 const send=btn(line,'发送问题',async()=>{
  if(pendingAsk){notice.textContent='请等待上一条回答完成';return}
  x.question=input.value.trim()
  if(!x.question){notice.textContent='请先输入问题';input.focus();return}
  pendingAsk=x;refreshReport();statusLine();$('#deskPanel').scrollTop=$('#deskPanel').scrollHeight
  try{await call('askProject',x);x.question='';x.error=''}
  catch(e){x.error=error(e)}
  finally{
   pendingAsk=null;refreshReport()
   if($('#deskPanel').open&&sameChat(x,recentChats.get(x.provider))&&$('#panelTitle').textContent===x.provider+' · 项目问答')await askPanel(x)
  }
 },'primary')
 send.id='askSend'
 const stop=btn(line,'停止',async()=>{await call('stopQuestion');notice.textContent='正在停止…'})
 const copy=btn(line,wb?'复制并打开 WorkBuddy ↗':'复制并打开 Copilot 网页 ↗',async()=>{
  try{await call('copyForAI',{...x,question:input.value});notice.textContent='已复制项目链接和问题，请在新对话中按 ⌘V 粘贴并发送。'}
  catch(e){notice.textContent=error(e)}
 })
 copy.id='copyAI'
 if(wb)node('small','直接问答需要 WorkBuddy 附带的 CodeBuddy CLI 登录。也可复制到桌面端，在新任务中粘贴发送。','',compose)
 function statusLine(){
  const busy=sameChat(pendingAsk,x)
  stop.hidden=!busy;send.hidden=busy;copy.disabled=input.disabled=!!busy
  notice.textContent=busy?'正在读取公开资料并等待 '+x.provider+' 回答…':x.error||''
 }
 input.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();send.click()}}
 input.oninput=()=>{x.question=input.value}
 const history=await call('history',x)
 if(!box.isConnected)return
 if(!history.length){
  const sample=node('div',null,'actions',log)
  for(const s of ['这个项目能做什么？','需要哪些硬件？','有能直接使用的安装包或固件吗？']){
   btn(sample,s,()=>{if(!input.disabled){input.value=x.question=s;input.focus()}})
  }
 }
 for(const t of history){
  node('div',t.q,'userQuery',log)
  const answer=node('div',null,'panel',log)
  node('small',x.provider,'',answer)
  node('div',t.a,'chatAnswer',answer)
  node('small',t.refs.join(' ／ '),'',answer)
 }
 if(history.length){
  const refs=node('div',null,'actions',log)
  for(const id of x.ids)btn(refs,'核对发布页 · '+id+' ↗',()=>call('external',{id,releases:true}))
 }
 input.value=x.question??(x.ids.length>1?'请比较这些项目的用途、上手难度和适用条件，建议先试哪一个？':'')
 statusLine()
 if(!input.disabled)input.focus({preventScroll:true})
 $('#deskPanel').scrollTop=$('#deskPanel').scrollHeight
}

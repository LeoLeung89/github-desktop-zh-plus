'use strict'
const discussions=new Map()
let recentChat,pendingAsk
function chatFor(items){
 const ids=items.map(r=>r.id)
 const target=items.some(r=>r.scope==='games')?['Apple Silicon Mac ARM64']:view==='explore'&&topic==='esp'&&items.some(isBoard)?[board,$('#chip').value].filter(Boolean):[]
 const key=JSON.stringify(ids.map(s=>s.toLowerCase()).sort())
 if(!discussions.has(key))discussions.set(key,{ids,target,mode:'quick',goal:''})
 const x=discussions.get(key)
 if(x!==pendingAsk)x.target=target
 return x
}
function aiButton(parent,items){
 btn(parent,'问 Copilot',()=>askPanel(chatFor(items)),'primary')
 btn(parent,'二次开发',()=>develop(chatFor(items)),'develop')
}
function recentAnswer(){
 if(pendingAsk||recentChat)return askPanel(pendingAsk||recentChat)
 toast('请先在卡片上点「问 Copilot」')
}
function payload(x){return {ids:x.ids,target:x.target,mode:x.mode}}
function askStatus(){$('#report').textContent=pendingAsk?'回答中…':'最近问答'}
async function develop(x){
 if(x===pendingAsk)return askPanel(x)
 const body=panelBody('二次开发')
 const box=node('div',null,'chatBox transfer',body)
 node('strong',x.ids.join('  ·  '),'',box)
 const history=await call('history',payload(x))
 if(!box.isConnected)return
 const deep=history.filter(t=>t.mode==='deep').length
 node('p','项目链接  ·  '+(history.length-deep)+' 轮快速问答  ·  '+deep+' 轮深度分析','hint',box)
 node('label','这次想让开发助手做什么？','',box).htmlFor='goal'
 const goal=node('textarea',null,'',box)
 goal.id='goal';goal.rows=3;goal.maxLength=2000
 goal.placeholder='例如：下载源码，在新分支里增加中文设置页，完成后运行测试。'
 goal.value=x.goal
 const actions=node('div',null,'actions',box)
 for(const [name,task] of [
  ['下载源码','请从项目链接下载或复用源码，核对当前版本、依赖和编译方式，告诉我本地目录。'],
  ['获取成品','请根据讨论确定适用的版本和设备，从作者发布页下载对应的安装包或固件，核对文件名及校验值。型号不清时先问我。'],
  ['按讨论开发','请根据下面讨论中我明确提出的需求，获取或复用源码，在独立分支完成修改并运行相关测试。若目标不明确，先列出需要确认的事项。']
 ])btn(actions,name,()=>{goal.value=task;return refresh()})
 const local=db.clones?.some(r=>x.ids.includes(r.id))
 let include
 if(local){
  const label=node('label',null,'',box);include=node('input',null,'',label);include.type='checkbox'
  label.append(' 附上已有本机仓库路径');include.onchange=refresh
 }
 const top=node('div',null,'line',box)
 node('strong','提示词预览','',top)
 const size=node('small','','',top)
 const preview=node('textarea',null,'',box)
 preview.id='draft';preview.readOnly=true;preview.setAttribute('aria-label','提示词预览')
 const row=node('div',null,'actions',box)
 const copy=btn(row,'复制提示词',async()=>{
  try{
   const text=await call('copyTask',{...params(),preview:preview.value})
   if(text!==preview.value)throw Error('请重新检查预览')
   status.textContent='已复制，可直接粘贴给 Codex 或 WorkBuddy。没有自动发送。'
  }catch(e){status.textContent=error(e)}
 },'primary')
 copy.id='copyTask'
 btn(row,'返回问答',()=>askPanel(x))
 const status=node('small','','',box);status.setAttribute('role','status')
 let revision=0
 function params(){return {...payload(x),goal:x.goal,includePath:!!include?.checked}}
 async function refresh(){
  const token=++revision
  x.goal=goal.value;copy.disabled=true
  status.textContent='复制后粘贴到 Codex 或 WorkBuddy 即可。不启动应用，不调用它们的接口。'
  try{
   const draft=await call('previewTask',params())
   if(token!==revision)return
   preview.value=draft;size.textContent=draft.length.toLocaleString()+' 字符';copy.disabled=false
  }catch(e){status.textContent=error(e)}
 }
 goal.oninput=refresh
 await refresh()
}
function renderAnswer(parent,answer){
 const body=node('div',null,'chatAnswer',parent)
 // Keep all untrusted Markdown as text, with only inline emphasis and code.
 for(const chunk of answer.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g)){
  if(chunk.startsWith('**')&&chunk.endsWith('**')&&chunk.length>4)node('strong',chunk.slice(2,-2).replace(/`([^`]+)`/g,'$1'),'',body)
  else if(chunk.startsWith('`')&&chunk.endsWith('`')&&chunk.length>2)node('code',chunk.slice(1,-1),'',body)
  else body.append(chunk)
 }
}
async function askPanel(x){
 recentChat=x
 const body=panelBody('GitHub Copilot · 项目问答')
 const box=node('div',null,'chatBox',body)
 node('strong',[...x.ids,...x.target].join('  ·  '),'',box)
 const log=node('div',null,'chatLog',box)
 const compose=node('div',null,'compose',box)
 const modes=node('div',null,'actions modes',compose)
 for(const [mode,name] of [['quick','快速问答'],['deep','深度分析']]){
  const b=btn(modes,name,()=>{x.mode=mode;statusLine()});b.dataset.askMode=mode
 }
 const info=node('small','','',modes)
 const notice=node('div',null,'chatNotice',compose);notice.setAttribute('role','status')
 const input=node('textarea',null,'',compose);input.id='question';input.rows=2;input.maxLength=1500
 input.placeholder='输入问题，或接着上文追问。⌘ Enter 发送'
 input.setAttribute('aria-label','项目问题')
 const line=node('div',null,'actions',compose)
 const send=btn(line,'发送问题',async()=>{
  if(pendingAsk){notice.textContent='请等待上一条回答完成';return}
  x.question=input.value.trim()
  if(!x.question){notice.textContent='请先输入问题';input.focus();return}
  pendingAsk=x;askStatus();statusLine();$('#deskPanel').scrollTop=$('#deskPanel').scrollHeight
  try{await call('askProject',{...payload(x),question:x.question});x.question='';x.error=''}
  catch(e){x.error=error(e)}
  finally{
   pendingAsk=null;askStatus()
   if($('#deskPanel').open&&x===recentChat&&$('#panelTitle').textContent==='GitHub Copilot · 项目问答')await askPanel(x)
  }
 },'primary')
 send.id='askSend'
 const stop=btn(line,'停止',async()=>{await call('stopQuestion');notice.textContent='正在停止…'})
 const dev=btn(line,'二次开发',()=>develop(x),'develop')
 node('small','发送公开资料及近期问答，可能消耗额度。退出后清空。','',line)
 function statusLine(){
  const busy=pendingAsk===x
  stop.hidden=!busy;send.hidden=busy;dev.disabled=input.disabled=busy
  for(const button of modes.querySelectorAll('button')){
   const active=button.dataset.askMode===x.mode
   button.classList.toggle('on',active);button.setAttribute('aria-pressed',String(active));button.disabled=busy
  }
  const deep=x.mode==='deep'
  info.textContent=deep?'按需查源码、文档与近期反馈，耗时较长':'查看项目介绍与最新发布'
  send.textContent=deep?'开始分析':'发送问题'
  notice.textContent=busy?(deep?'正在查阅公开源码、文档与反馈，等待 Copilot 分析…':'正在核对项目说明与发布，等待 Copilot 回答…'):x.error||''
 }
 input.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();send.click()}}
 input.oninput=()=>{x.question=input.value}
 const history=await call('history',payload(x))
 if(!box.isConnected)return
 if(!history.length){
  node('p','先了解用途，也可以直接查源码。切换模式后能继续追问。','',log)
  const sample=node('div',null,'actions',log)
  for(const [s,m] of [['有可以直接使用的成品吗？','quick'],['需要哪些硬件或环境？','quick'],['从源码看，二次开发应从哪里入手？','deep']]){
   btn(sample,s,()=>{if(!input.disabled){x.mode=m;statusLine();input.value=x.question=s;input.focus()}})
  }
 }
 for(const t of history){
  node('div',t.q,'userQuery',log)
  const answer=node('div',null,'panel',log)
  node('small',(t.mode==='deep'?'深度分析':'快速问答')+(t.target?' · '+t.target:''),'answerType',answer)
  renderAnswer(answer,t.a)
  const refs=node('details',null,'sources',answer)
  node('summary',t.refs.join(' ／ '),'',refs)
  for(const url of t.links){
   const name=decodeURIComponent(url.replace('https://github.com/','').replace(/\/blob\/[\da-f]{40,64}\//,'/'))
   btn(refs,name+' ↗',()=>call('sourceLink',{...payload(x),url}))
  }
 }
 input.value=x.question??(x.ids.length>1?'比较这些项目的用途、上手难度和适用条件，建议先试哪一个？':'')
 statusLine()
 if(!input.disabled)input.focus({preventScroll:true})
 $('#deskPanel').scrollTop=$('#deskPanel').scrollHeight
}

const chosen=new Map()
let mode='推荐',pool=[],board='',currentJob={}
function assessHere(r,a,text){
 const picked=view==='explore'&&topic==='esp'
 return assess(r,a,text,picked?board:'',picked?$('#chip').value:'')
}
function buildPool(){
 const live=new Map((db.feed?.items||[]).map(r=>[r.id.toLowerCase(),r]))
 const curated=db.catalog.filter(r=>r.scope==='esp').map(r=>{
  const k=r.id.toLowerCase(),row=live.get(k);live.delete(k)
  const rec=enrich({...row,...r,stars:row?.stars??r.stars,date:row?.date||r.date})
  if(r.id==='78/xiaozhi-esp32'){
   const names=db.feed?.variants||[]
   rec.boards=[...new Set([...rec.boards,...Object.keys(boardRules).filter(k=>names.some(n=>fit(n,k,'')))])]
  }
  return rec
 })
 const extra=[...live.values()].filter(r=>!/deauth|jammer|marauder|evil-|phishing|wifi.hack|offensive|predatory|red.team|pentest|badusb|brucedevices|cyber-controller|halehound|flipper.zero/i.test([r.id,r.desc,r.topics])).map(r=>enrich({...r,auto:true}))
 const priority=r=>Number(/esp[-_ ]?32/i.test(r.id+' '+r.desc))*50+Number(r.boards.length>0)*10+Number(r.group!=='综合开发')*35+Number(Date.now()-Date.parse(r.date)<180*864e5)*10+Math.log2(r.stars+1)
 extra.sort((a,b)=>priority(b)-priority(a))
 pool=[...curated.slice(0,4),...extra.slice(0,1),...curated.slice(4,7),...extra.slice(1,3),...curated.slice(7),...extra.slice(3)]
}
function setupHub(){
 const area=$('#hub')
 for(const name of ['推荐','最近更新','人工精选','固件中心']){
  const b=btn(area,name,()=>{mode=name;page=1;render()});b.dataset.mode=name
 }
 const select=node('select',null,'',area);select.id='board';select.setAttribute('aria-label','开发板')
 select.add(new Option('全部开发板',''))
 select.onchange=()=>{board=select.value;page=1;render()}
 btn(area,'刷新推荐',()=>call('refresh')).id='reload'
 btn($('#tools'),'对比 0 / 3',compare).id='compare'
 btn($('#tools'),'Codex',()=>jobPanel()).id='report'
 $('#panelClose').onclick=()=>$('#deskPanel').close()
}
function changeFeed(){
 if(!db)return
 const f=db.feed
 $('#reload').disabled=!!f?.busy
 $('#reload').textContent=f?.busy?'刷新中…':'刷新推荐'
 $('#feedTime').textContent=(f?.time?'上次同步 '+new Date(f.time).toLocaleString('zh-CN',{hour12:false})+'　':'')+(f?.message||'等待联网')+'　·　启动时及每 6 小时刷新'
}
function espList(){
 buildPool();changeFeed()
 const select=$('#board'),chipsel=$('#chip').value
 select.length=1
 for(const k of Object.keys(boardRules)){
  const n=pool.filter(r=>r.boards.includes(k)).length
  if(n||k===board)select.add(new Option(k+' ('+n+')',k))
 }
 select.value=board
 for(const b of document.querySelectorAll('[data-mode]'))b.classList.toggle('on',b.dataset.mode===mode)
 let results=pool.filter(r=>(group==='全部'||r.groups.includes(group))&&(!board||r.boards.includes(board))&&(!chipsel||r.chips.includes(chipsel)))
 if(mode==='人工精选')results=results.filter(r=>!r.auto)
 if(mode==='最近更新')results.sort((a,b)=>(b.date||'').localeCompare(a.date||''))
 if(mode==='固件中心')results.sort((a,b)=>Number(/固件|按板/.test(b.stage))-Number(/固件|按板/.test(a.stage)))
 const size=12
 page=Math.max(1,Math.min(page,Math.ceil(results.length/size)))
 $('#title').textContent='ESP32 · '+results.length+' 个项目'
 $('#subtitle').textContent=mode==='固件中心'?'按页核对最新发布 · 文件名匹配不保证兼容':'板型与芯片来自资料线索，使用前请核对硬件版本'
 last=results.slice((page-1)*size,page*size)
 if(mode==='固件中心')firmwareList(last)
 else list(last)
 const p=$('#paging')
 if(page>1)btn(p,'上一页',()=>{page--;render()})
 if(results.length>size)node('small',page+' / '+Math.ceil(results.length/size),'',p)
 if(page*size<results.length)btn(p,'下一页',()=>{page++;render()})
 btn(p,'GitHub 继续搜',()=>{$('#query').value=[board||(chipsel&&chipsel!=='通用库'&&chipsel!=='ESP32'?'esp32-'+chipsel:'esp32'),groups[group]].join(' ').trim();topic='globe';nav('explore')})
}
function fileList(box,r,a){
 const selected=topic==='esp'&&view==='explore'
 const files=a.assets.filter(f=>binary(f.name))
 const matches=files.filter(f=>fit(f.name,selected?board:'',selected?$('#chip').value:''))
 const archives=a.assets.filter(f=>firmwareZip(f.name,r.id)&&fit(f.name,selected?board:'',selected?$('#chip').value:''))
 const hint=archives.length
 node('small',(a.tag||'无正式版')+' · '+matches.length+' 个候选固件 / '+files.length+' 个二进制文件'+(hint?' · '+hint+' 个压缩包待确认':''),'',box)
 if(hint){
  const line=node('div',null,'actions',box),sel=node('select',null,'',line)
  sel.setAttribute('aria-label','候选压缩包')
  for(const f of archives)sel.add(new Option(f.name,f.name))
  btn(line,'保存 ZIP',async()=>{if(await call('firmware',{id:r.id,name:sel.value}))toast('已保存压缩包，内容需自行核实')})
 }
 if(matches.length){
  const line=node('div',null,'actions',box),sel=node('select',null,'',line)
  for(const f of matches)sel.add(new Option(f.name,f.name))
  btn(line,'保存固件',async()=>{if(await call('firmware',{id:r.id,name:sel.value}))toast('已保存，请按作者说明核对烧录地址与板型')})
 }else if(!hint)node('p','未找到文件名匹配的独立固件，请检查发布说明和压缩包。','',box)
}
function firmwareList(items){
 if(!items.length)node('p','没有匹配项目，请放宽筛选。','panel',rows)
 const boxes=items.map(r=>{
  const p=panel();btn(p,r.name||r.id,()=>openRepo(r),'name')
  btn(p,'查看发布 ↗',()=>call('external',{id:r.id,releases:true}))
  return node('div','检查发布中…','',p)
 })
 let idx=0
 async function run(){
  while(idx<items.length){
   const i=idx++,box=boxes[i],r=items[i]
   if(!box.isConnected)return
   try{const a=await call('release',{id:r.id});box.replaceChildren();fileList(box,r,a)}catch(e){box.textContent=error(e)}
  }
 }
 run();run()
}
function toggleCompare(b,r){
 if(chosen.has(r.id))chosen.delete(r.id)
 else if(chosen.size<3)chosen.set(r.id,r)
 else return toast('最多对比 3 个项目，请先移除一个')
 updateChosen()
}
function updateChosen(){
 $('#compare').textContent='对比 '+chosen.size+' / 3'
 for(const b of document.querySelectorAll('[data-compare]')){
  b.classList.toggle('on',chosen.has(b.dataset.compare))
  b.textContent=chosen.has(b.dataset.compare)?'✓ 已选':'+ 对比'
 }
}
function projectButtons(p,r){
 const b=btn(p,chosen.has(r.id)?'✓ 已选':'+ 对比',()=>toggleCompare(b,r))
 b.dataset.compare=r.id;b.classList.toggle('on',chosen.has(r.id))
 const ai=btn(p,'交给 Codex',()=>handoff([r]),'primary')
 ai.title='使用当前账号额度，向 Codex 发送公开项目地址和所选板型，立即开始只读分析'
}
function panelBody(title){
 const d=$('#deskPanel');$('#panelTitle').textContent=title
 const body=$('#panelBody');body.replaceChildren()
 if(!d.open)d.showModal()
 d.scrollTop=0;return body
}
async function inspect(r){
 const [a,t]=await Promise.allSettled([call('release',{id:r.id}),call('readme',{id:r.id})])
 const text=t.value||'',rel=a.value
 return {text,rel,score:a.status==='fulfilled'&&t.status==='fulfilled'?assessHere(r,rel,text):null}
}
function compare(){
 const body=panelBody('项目对比')
 if(!chosen.size){node('p','在卡片上点击「+ 对比」，最多选择三个项目。','',body);return}
 const selected=[...chosen.values()]
 const line=node('div',null,'actions',body)
 btn(line,'交给 Codex 一起评估',()=>handoff(selected),'primary')
 btn(line,'清空',()=>{chosen.clear();updateChosen();compare()})
 const table=node('table',null,'',body),tags=['项目','板型线索','用途','许可','最近更新','最新发布','物料线索','上手难度','可行性参考']
 const tr=tags.map(k=>{const row=node('tr',null,'',table);node('th',k,'',row);return row})
 for(const r of selected){
  const cells=tr.map(row=>node('td','…','',row))
  cells[0].textContent=r.name||r.id;btn(cells[0],'移除',()=>{chosen.delete(r.id);updateChosen();compare()})
  cells[1].textContent=[...(r.boards||[]),...(r.chips||[])].join(' / ')||'未标注'
  cells[2].textContent=r.desc;cells[3].textContent=r.license||'未知';cells[4].textContent=r.date
  inspect(r).then(({rel,text,score})=>{
   cells[5].textContent=rel?rel.tag||'暂无正式版':'查询失败'
   cells[6].textContent=isBoard(r)?parts(text).map(x=>x[0]).join('、')||'待核对':'—'
   cells[7].textContent=score?.difficulty||'资料不足'
   cells[8].textContent=score?score.score+' / 100　'+score.why:'资料不足'
  })
 }
 node('p','分数反映公开资料和可用附件的完整度，不能证明产品质量、商用许可或硬件兼容。','hint',body)
}
function jobPanel(){
 const body=panelBody('Codex 分析')
 const j=currentJob
 if(!j.ids){node('p','点击卡片上的「交给 Codex」，将公开仓库地址和选择的板型交给本机 Codex CLI。使用当前账号额度，按只读模式执行。','',body);return}
 node('h3',j.ids.join(' / '),'',body)
 const line=node('div',null,'actions',body)
 if(j.running)btn(line,'停止分析',()=>call('stopJob'))
 if(j.thread)btn(line,'在 Codex 中打开对话 ↗',()=>call('thread'),'primary')
 btn(line,'复制任务',()=>call('copyTask',j.retry))
 node('pre',j.report,'panel',body)
 node('small','只保留本次运行中最近一项结果。开始分析会使用 Codex 额度。退出应用将停止未完成任务。','',body)
}
async function handoff(items){
 if(currentJob.running)return jobPanel()
 const target=view==='explore'&&topic==='esp'&&items.some(isBoard)?[board,$('#chip').value].filter(Boolean):[]
 const ids=items.map(r=>r.id)
 try{currentJob=await call('handoff',{ids,target})}
 catch(e){if(!currentJob.running)currentJob={ids,report:error(e)+'。可复制任务后在 Codex 中继续。',retry:{ids,target}}}
 jobPanel()
}
function moreTools(r,box,hardware){
 const tools=node('div',null,'actions',box)
 const summary=node('p','查询资料中…','hint',box)
 const evidence=node('div',null,'',box)
 btn(tools,'本机 AI 中文解读',async b=>{
  const out=node('pre','正在阅读项目说明…','',box)
  try{
   const {text,rel}=await inspect(r)
   const v=await call('ai',{mode:'analysis',text:[r.id,r.desc,hardware?'请解释用途、所需开发板、外设、开发环境和固件限制。':'请解释用途和安装条件。',r.note,rel?.tag,rel?.assets?.slice(0,5).map(f=>f.name),clean(text).slice(0,3000)].join('\n')})
   out.textContent='本机 AI 解读，仅供参考\n'+v;b.hidden=true
  }catch(e){out.textContent=error(e)}
 })
 btn(tools,'相似项目',()=>similar(r))
 return function finish(text,rel){
  if(text&&rel){
   const s=assessHere(r,rel,text)
   summary.textContent='可行性参考 '+s.score+' / 100　'+s.difficulty
   node('small',s.why+'。按公开资料打分，未验证兼容性。','',evidence)
  }else summary.textContent='资料不完整，暂不评分'
  if(!hardware)return
  const found=parts(text),all=boards(text)
  const details=node('details',null,'',evidence)
  details.open=true;node('summary','物料清单 · '+found.length+' 类线索，展开看原文','',details)
  node('p','仅提取 README 提到的器件，可能含选配、替代件或板载器件。数量及是否另购请查原文。','',details)
  if(all.length)node('p','提及板型　'+all.join(' / '),'hint',details)
  for(const [key,t] of found){node('b',key,'',details);node('p',t,'',details)}
  if(!found.length)node('p','没有识别到物料，请查看原项目硬件文档。','',details)
 }
}
async function similar(r){
 const body=panelBody('与 '+(r.name||r.id)+' 相似的项目')
 const keys=x=>new Set([...(x.topics||[]).filter(t=>!['esp32','arduino','macos'].includes(t)),...(x.groups||[]),...(x.chips||[]),...(x.boards||[])])
 const source=isBoard(r)?enrich(r):r
 const base=keys(source),seen=new Set([r.id.toLowerCase()])
 function add(t,why){
  if(seen.has(t.id.toLowerCase())||seen.size>8)return
  seen.add(t.id.toLowerCase())
  const p=panel(body);btn(p,t.name||t.id,()=>{$('#deskPanel').close();openRepo(t)},'name')
  node('p',t.desc||'暂无简介','',p);node('small',why,'hint',p)
 }
 buildPool()
 if(isBoard(r))pool.map(t=>[t,[...keys(t)].filter(k=>base.has(k))]).filter(x=>x[1].length).sort((a,b)=>b[1].length-a[1].length).forEach(([t,match])=>add(t,'共同点　'+match.join(' / ')))
 if(seen.size<5){
  const q=(source.topics||[]).find(t=>/^[a-z0-9-]+$/.test(t)&&!['esp32','macos','arduino'].includes(t))
  const status=node('small','正在检索 GitHub…','',body)
  try{
   const term=q?'topic:'+q:(isBoard(r)?'esp32 '+(groups[source.group]||''):r.desc?.split(/\s+/).filter(s=>/^[a-zA-Z]{5,}$/.test(s)).slice(0,2).join(' ')||r.id.split('/')[1])
   const res=await call('search',{q:term})
   res.items.forEach(t=>add(t,'相关搜索　'+term));status.textContent=seen.size===1?'暂无匹配项目':''
  }catch(e){status.textContent=error(e)}
 }
}

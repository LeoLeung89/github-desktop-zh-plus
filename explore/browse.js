'use strict'
const sections={
 mac:{全部:'topic:macos-app',菜单栏:'topic:menubar macos',效率工具:'macos productivity',剪贴板:'macos clipboard',系统监测:'macos system monitor',影音播放:'macos video player',截图录屏:'macos screen capture'},
 ai:{全部:'topic:artificial-intelligence',本地模型:'topic:local-llm',智能助手:'topic:ai-assistant',图像生成:'topic:image-generation',语音识别:'topic:speech-recognition',知识库:'topic:rag',编程助手:'topic:coding-agent'},
 house:{全部:'topic:home-assistant',家庭自动化:'topic:home-automation',智能照明:'topic:smart-lighting',传感器:'topic:esphome',设备互联:'topic:matter',网关:'topic:zigbee',监控:'home assistant camera'},
 camera:{全部:'topic:image-processing',照片管理:'topic:photo-management',图片编辑:'topic:image-editor',视频剪辑:'topic:video-editor',相机控制:'topic:camera',图片压缩:'topic:image-compression',去背景:'topic:background-removal'}
}
let section='全部',period='daily',submitted='',needResult,needText='',finding=false,findMessage='',findError='',showAll=false
const rounds={daily:'今日',weekly:'本周',monthly:'本月',new:'新项目榜'}
const expanded=new Map(),extraESP=new Map(),espPages=new Map()
function resetFilters(){
 for(const k of ['#lang','#sort','#stars'])$(k).selectedIndex=0
}
function filters(){return {lang:$('#lang').value,stars:Number($('#stars').value),sort:$('#sort').value}}
function setFilters(){
 const discovery=view==='explore',esp=discovery&&topic==='esp',category=discovery&&!esp,newest=view==='trend'&&period==='new'
 $('#hub').hidden=$('#feedTime').hidden=!esp
 $('#topics').hidden=!discovery
 $('#filters').hidden=category&&topic==='games'||!discovery&&!newest&&view!=='search'
 $('#quick').hidden=$('#chip').hidden=!esp
 $('#days').hidden=!newest;$('#sort').hidden=esp||newest
 $('#stars').hidden=$('#lang').hidden=esp
 for(const b of $('#topics').children)b.classList.toggle('on',topic===b.dataset.topic)
 for(const b of $('#quick').children)b.classList.toggle('on',group===b.textContent)
 const bar=$('#browse');bar.replaceChildren();bar.hidden=!(category||['trend','search','need'].includes(view))
 if(category&&topic==='games'){
  const titles=db.catalog.filter(r=>r.scope==='games')
  for(const label of new Set(['全部','模拟器','AI 辅助',...titles.map(r=>r.group)])){
   btn(bar,label,()=>{section=label;nav('explore')},label===section?'on':'').dataset.genre=label
  }
  btn(bar,'收录标准',()=>{
   const body=panelBody('Mac 游戏 · 收录标准')
   for(const [label,text] of [
    ['人工精选','公开源码、许可可查、作者有正式 Mac 安装包。星数没有门槛。'],
    ['Apple 芯片','仅匹配 ARM64 或含 ARM64 的通用版。架构匹配不代表已实机试玩。'],
    ['AI 辅助','由作者明确说明用 AI 参与开发，仍需满足相同的收录条件。'],
    ['模拟器','只提供工具，游戏和所需固件请自行合法准备。']
   ]){node('h3',label,'',body);node('p',text,'',body)}
  },'push').dataset.gameRules='true'
 }else if(category){
  for(const label of Object.keys(sections[topic]))btn(bar,label,()=>{section=label;nav('explore')},label===section?'on':'')
 }else if(view==='trend'){
  for(const [key,label] of Object.entries(rounds))btn(bar,label,()=>{period=key;resetFilters();nav('trend')},key===period?'on':'').dataset.period=key
  if(!newest){
   btn(bar,'官方原榜 ↗',()=>call('trendSite',{period})).className='push'
   btn(bar,'刷新',()=>render(true)).id='refreshRank'
  }
 }else if(!bar.hidden){
  btn(bar,'← 返回分类',()=>{$('#query').value='';resetFilters();nav('explore')})
  if(view==='need'){
   btn(bar,'修改需求',()=>needPanel(needText))
   if(finding)btn(bar,'停止搜索',()=>call('cancelFind'))
   else btn(bar,'用普通搜索',()=>plainSearch(needText))
  }else btn(bar,'让 AI 按需求找',()=>needPanel(submitted))
 }
 $('#aiSearch').textContent=finding?'搜索中…':'AI 找项目'
 if((needResult||findError)&&view!=='need'&&!finding)$('#lastFind').hidden=false
 else $('#lastFind').hidden=true
}
async function showTrend(t,force){
 $('#title').textContent='GitHub Trending · '+rounds[period]
 $('#subtitle').textContent='读取 GitHub 官方榜单…'
 try{
  const r=await call('trending',{period,force})
  if(t!==turn)return
  $('#subtitle').textContent=(r.stale?'更新失败，显示缓存 · ':'')+date(r.time)+' · 官方顺序 · '+r.items.length+' 个项目'
  list(last=r.items)
 }catch(e){if(t===turn){$('#subtitle').textContent=error(e);btn(rows,'重新加载',()=>render(true))}}
}
async function showCategory(t){
 if(topic==='games'){
  last=db.catalog.filter(r=>r.scope==='games'&&(section==='全部'||r.group===section||section==='AI 辅助'&&r.aiAssisted))
  $('#title').textContent='Mac 游戏 · '+last.length+' 款'
  $('#subtitle').textContent='Apple 芯片 Mac · 点标题查看介绍和最新安装包'
  list(last)
  return
 }
 const opts=filters(),q=sections[topic][section],key=JSON.stringify([q,opts])
 const curated=topic==='mac'&&section==='全部'&&!opts.lang&&!opts.stars&&opts.sort==='stars'?db.catalog.filter(r=>r.scope==='mac'):[]
 const state=expanded.get(key)||{items:[],pages:0,total:0}
 $('#title').textContent=topics[topic]+' · '+section
 function display(){
  const projects=new Map(curated.map(r=>[r.id.toLowerCase(),r]))
  for(const r of state.items)projects.set(r.id.toLowerCase(),r)
  list(last=[...projects.values()],state.pages>0)
  $('#subtitle').textContent=(state.stale?'缓存 · ':'')+'已显示 '+last.length+' 个'+(state.total?' · GitHub 匹配 '+state.total.toLocaleString()+' 个':'')
  $('#paging').replaceChildren()
  if(state.pages*12<Math.min(996,state.total))btn($('#paging'),'加载更多'+topics[topic],loadMore).id='moreCategory'
 }
 async function loadMore(){
  const old=$('main').scrollTop,wasLoaded=state.pages>0
  $('#subtitle').textContent='正在加载本分类项目…'
  try{
   const r=await call('search',{q,...opts,page:state.pages+1})
   if(t!==turn)return
   state.items.push(...r.items);state.pages++;state.total=r.items.length?r.total:0;state.stale=r.stale;state.time=Date.now()
   if(expanded.size>30)expanded.delete(expanded.keys().next().value)
   expanded.set(key,state);display();$('main').scrollTop=wasLoaded?old:$('main').scrollTop
  }catch(e){
   if(t!==turn)return
   $('#subtitle').textContent=error(e)+(last.length?' · 保留已有项目':'')
   $('#paging').replaceChildren();btn($('#paging'),'重新加载此分类',loadMore)
  }
 }
 if(state.pages&&Date.now()-state.time<1800000)return display()
 state.items=[];state.pages=0;state.total=0
 if(curated.length)display()
 else last=[]
 await loadMore()
}
function moreEsp(results,size){
 if(mode==='人工精选')return
 const chip=$('#chip').value
 const q=[board||(chip&&chip!=='通用库'&&chip!=='ESP32'?'esp32-'+chip:'esp32'),groups[group]].join(' ').trim()
 const key=JSON.stringify([q,chip]),t=turn
 const prev=espPages.get(key)||{page:0,total:996}
 if(prev.page*12>=Math.min(996,prev.total))return
 const b=btn($('#paging'),'扩展当前分类',async()=>{
  b.textContent='正在查找…'
  try{
   const result=await call('search',{q,sort:'best',page:prev.page+1})
   if(t!==turn)return
   espPages.set(key,{page:prev.page+1,total:result.total})
   for(const item of result.items)if(isBoard(item))extraESP.set(item.id.toLowerCase(),item)
   const before=new Set(results.map(r=>r.id.toLowerCase()))
   render()
   const added=espResults.filter(r=>!before.has(r.id.toLowerCase()))
   if(added.length){page=Math.floor(espResults.indexOf(added[0])/size)+1;render()}
   toast(added.length?'当前分类增加了 '+added.length+' 个项目':'这一批没有新增匹配，可继续扩展或放宽筛选。')
  }catch(e){b.textContent='重试扩展';toast(error(e))}
 })
 b.id='moreEsp'
}
let espResults=[]
function plainSearch(q){
 if(!q.trim()){toast('请先输入搜索关键词或仓库地址');$('#query').focus();return}
 submitted=q.trim().slice(0,140);$('#query').value=submitted;resetFilters();nav('search')
}
function needPanel(text){
 if(finding)return nav('need')
 const body=panelBody('AI 找项目')
 const box=node('div',null,'chatBox transfer',body)
 node('strong','告诉我想解决什么问题','',box)
 node('p','可以写使用设备、想实现的功能、是否需要现成安装包。','',box)
 const input=node('textarea',null,'',box)
 input.id='needInput';input.rows=4;input.maxLength=600;input.value=text
 input.placeholder='例如：想在 Mac 上离线批量去掉照片背景，最好有图形界面，不会写代码。'
 input.setAttribute('aria-label','描述项目需求')
 const examples=node('div',null,'actions',box)
 for(const [name,q] of [['Mac 剪贴板','想在 Mac 上找一个能保存剪贴板历史、支持快捷键的开源桌面应用，最好能直接下载安装。'],['ESP32 语音助手','想用 ESP32-S3 做能听能说的中文语音助手，优先找有现成固件的项目。'],['照片管理','想在家里的 NAS 上管理照片，支持手机自动备份和按人物查找。']])btn(examples,name,()=>{input.value=q;input.focus()})
 node('small','Copilot 会收到需求和候选项目的公开资料，GitHub 会收到检索词。可能消耗账号额度，请勿输入私人信息。','',box)
 const go=btn(node('div',null,'actions',box),'开始查找',()=>{
  const q=input.value.trim()
  if(!q){input.focus();return}
  $('#deskPanel').close();startFind(q)
 },'primary')
 go.id='runFind'
 input.onkeydown=e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)&&!e.isComposing){e.preventDefault();go.click()}}
 input.focus()
}
async function startFind(q){
 if(finding)return
 needText=q;$('#query').value=q;needResult=null;finding=true;findError='';showAll=false
 findMessage='Copilot 正在提取需求与搜索关键词…';nav('need')
 try{needResult=await call('find',{need:q})}catch(e){findError=error(e)}
 finally{
  finding=false;$('#aiSearch').textContent='AI 找项目'
  if(view==='need')render()
  else{$('#lastFind').hidden=false;toast('AI 搜索已结束，点顶部「上次搜索」返回。')}
 }
}
function showNeed(){
 $('#title').textContent='AI 找项目'
 $('#subtitle').textContent=needText
 if(finding||findError){
  node('div',findError||findMessage,'panel',rows).id='findStatus'
  if(findError)btn($('#paging'),'重试',()=>startFind(needText))
  return
 }
 const r=needResult
 const info=r.unranked?'Copilot 未完成筛选，显示 GitHub 原始候选':r.ranked?'Copilot 推荐 '+r.ranked+' 个 · 共找到 '+r.items.length+' 个候选':'暂无确认匹配的推荐，以下为检索候选'
 node('small',info+(r.partial?' · 部分检索失败':'')+(r.stale?' · 含缓存结果':'')+'　检索词 '+r.terms.join(' / '),'findSummary',$('#browse'))
 list(last=r.ranked&&!showAll?r.items.slice(0,r.ranked):r.items)
 if(r.ranked&&r.items.length>r.ranked)btn($('#paging'),showAll?'只看推荐':'查看全部 '+r.items.length+' 个候选',()=>{showAll=!showAll;render()})
}

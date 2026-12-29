'use strict'
const $=s=>document.querySelector(s),call=window.desk.call,rows=$('#rows'),dlg=$('dialog'),detail=$('#detail'),names={system:'探源Hub 更新',explore:'探索开源',trend:'热门榜',search:'全站搜索',need:'AI 找项目',stars:'我的收藏',clones:'已克隆项目',downloads:'下载管理',updates:'更新提醒',help:'使用方法与注意事项'}
let detailTurn,db,view='explore',page=1,turn=0,last=[],timer,request=0,modelCache=new Map()
function node(t,text,cl,parent){let el=document.createElement(t);if(text!=null)el.textContent=text;if(cl)el.className=cl;if(parent)parent.append(el);return el}
function toast(msg){const el=$('#toast');(dlg.open?dlg:document.body).append(el);el.hidden=false;el.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,4800)}
function error(e){return String(e.message||e).replace(/^Error invoking remote method.*?Error: /,'').slice(-400)}
function btn(parent,name,fn,cl){let b=node('button',name,cl,parent);b.onclick=async()=>{b.disabled=true;try{await fn(b)}catch(e){toast(error(e))}finally{b.disabled=false}};return b}
function date(t){return new Date(t).toLocaleString('zh-CN',{hour12:false})}
function star(id){return db.stars.find(s=>s.id===id)}
function status(){ $('#badge').textContent=db.stars.filter(s=>s.new).length||'' }
function saveBtn(p,id,icon=false){
 const b=btn(p,'',async()=>{db.stars=await call('star',{id});refresh();if(view==='stars'&&!dlg.open)render();toast(star(id)?'已加入本机收藏':'已取消本机收藏')})
 b.dataset.save=id
 function refresh(){
  for(const el of document.querySelectorAll('[data-save]'))if(el.dataset.save===id){
   el.classList.toggle('fav',!!star(id));el.title=star(id)?'取消收藏':'加入收藏';el.setAttribute('aria-label',el.title)
   if(!el.classList.contains('mark'))el.textContent=star(id)?'★ 已收藏':'☆ 收藏'
  }
 }
 if(icon){b.className='mark';b.append(glyph('bookmark'))}
 refresh()
}
function meta(r){return '★ '+r.stars.toLocaleString()+'　 ·　'+(r.lang||'未标注语言')+'　 ·　'+(r.license==='NOASSERTION'?'请查阅项目许可':r.license||'未标注许可')+(r.date?'　 ·　'+r.date+' 更新':'')}
function invented(v,src,id){
 const words=v.match(/[a-zA-Z][a-zA-Z0-9_-]{3,}/g)||[]
 return words.some(w=>!(src+' '+id).toLowerCase().includes(w.toLowerCase()))
}
let listSession=0
async function localizeList(session){
 for(const el of rows.querySelectorAll('.grow p')){
 if(listSession!==session||!el.isConnected||dlg.open)return
 const id=el.dataset.id
 if(!id||!el.title||/[一-龥]{5}/.test(el.title)||modelCache.has(id))continue
 try{
 const v=await call('ai',{mode:'intro',text:el.title.slice(0,500)})
 if(v&&!invented(v,el.title,id)){modelCache.set(id,v);el.textContent='机译 · '+v}
 }catch{return}
 }
}
function panel(parent=rows){return node('section',null,'panel',parent)}
function empty(text){if(!rows.childElementCount)node('div',text,'panel',rows)}
async function render(force=false){
 let t=++turn;const search=['search','trend'].includes(view)
 $('#crumb').textContent=names[view];setFilters();covers.disconnect();rows.className=''
 document.querySelectorAll('[data-nav]').forEach(e=>e.classList.toggle('on',e.dataset.nav===view))
 for(const button of document.querySelectorAll('aside button')){
  if(button.classList.contains('on'))button.setAttribute('aria-current','page')
  else button.removeAttribute('aria-current')
 }
 $('#title').textContent=names[view];$('#subtitle').textContent='';rows.replaceChildren();$('#paging').replaceChildren();$('main').scrollTop=0
 if(view==='explore')return topic==='esp'?espList():showCategory(t)
 if(view==='need')return showNeed()
 if(view==='trend'&&period!=='new')return showTrend(t,force===true)
 if(search){
 const trend=view==='trend',q=trend?'':submitted,days=trend?Number($('#days').value):0
 $('#title').textContent=trend?'新项目榜 · 按累计星标排序':'搜索结果 · '+q
 $('#subtitle').textContent='正在查询 GitHub…'
 try{
 const r=await call('search',{q,lang:$('#lang').value,stars:Number($('#stars').value),days,page,sort:trend?'stars':$('#sort').value})
 if(t!==turn)return
 $('#subtitle').textContent=(r.stale?'网络不通，以下为缓存结果　':'')+(trend?'近 '+days+' 天新建，按累计星标排序　·　':'')+(q&&q!==r.query?'检索词 '+r.query+'　·　':'')+r.total.toLocaleString()+' 个项目　·　第 '+page+' 页　 ·　机译仅供参考，悬停看原文'
 list(last=r.items)
 if(page>1)btn($('#paging'),'上一页',()=>{page--;return render()})
 if(page*12<Math.min(996,r.total))btn($('#paging'),'下一页',()=>{page++;return render()})
 }catch(e){if(t===turn){$('#subtitle').textContent=error(e);btn(rows,'重新加载',render)}}return
 }
 if(view==='stars'){$('#subtitle').textContent='仅保存在这台 Mac 上，不会给 GitHub 账号公开加星。';list(db.stars)}
 if(view==='downloads'||view==='clones'){
 for(const f of db[view]){
 let a=panel();node('h3',f.id+'　'+(f.tag||''),'',a);node('p',f.path,'',a);node('small',date(f.date)+(f.tag?(f.verified?'　已核对发布者提供的 SHA-256':'　已核对大小，发布页未提供 SHA-256'):' '),'',a)
 const b=node('div',null,'actions',a);btn(b,'访达中显示',()=>call('reveal',f));if(!f.tag)btn(b,'用工作台打开',()=>call('manage',f),'primary')
 }
 empty(view==='downloads'?'下载的安装包会列在这里。':'从项目详情克隆的源代码会列在这里。已有仓库请打开顶部的「本机仓库与同步」。')
 }
 if(view==='updates'){
 $('#subtitle').textContent='跟踪已收藏项目的正式发布版。运行期间每 6 小时检查一次，关闭窗口后仍可检查，退出应用后暂停。'
 btn(rows,'立即检查',async b=>{b.textContent='检查中…';const f=await call('check');if(view==='updates')render();toast(f?'部分项目检查失败，请稍后重试':'已检查收藏项目')},'primary')
 for(const s of db.stars){
 const a=panel();node('h3',(s.new?'● 有更新　':'')+s.id,'',a);node('p',(s.tag||'暂无正式版本')+(s.failed?'　检查失败':s.checked?'　上次检查 '+date(s.checked):''),'',a)
 btn(a,'查看发布内容',async()=>{await call('external',{id:s.id,releases:true});await call('seen',s);render()})
 }
 if(!db.stars.length)node('p','先收藏一个项目，之后就能跟踪它的最新版本。','panel',rows)
 }
 if(view==='system')return systemPanel()
 if(view==='help'){
 const a=panel()
 let guide
 try{guide=await call('guide')}catch{node('p','离线说明文件缺失，请从项目发行页获取完整安装包。','',a);return}
 if(turn!==t)return
 const searchBox=node('input',null,'guide-search',a)
 searchBox.type='search';searchBox.placeholder='搜索说明，例如「推送」或「固件」'
 searchBox.setAttribute('aria-label','搜索说明')
 const sections=guide.split(/^## /m).slice(1).map(part=>{
   const [title,...paragraphs]=part.trim().split(/\n\n+/)
   const section=node('section',null,'guide-topic',a)
   node('h3',title,'',section)
   for(const paragraph of paragraphs)node('p',paragraph,'',section)
   return section
 })
 const none=node('p','没有找到相关说明，请更换关键词。','',a);none.hidden=true
 searchBox.oninput=()=>{
   const needle=searchBox.value.trim().toLowerCase()
   for(const section of sections)section.hidden=!section.textContent.toLowerCase().includes(needle)
   none.hidden=sections.some(section=>!section.hidden)
 }
 node('h3','提醒设置与官方版本记录','',a)
 btn(a,db.notify?'关闭收藏自动检查与通知':'开启收藏自动检查与通知',async()=>{await call('notify',{on:!db.notify});db=await call('state');render()})
 btn(a,'官方版本记录',()=>call('notes'))
 }
}
function clean(s){return s.replace(/<[^>]{1,450}>/g,' ').replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/\s+/g,' ').trim()}
async function openRepo(r){
 detailTurn=turn;let id=r.id,n=++request;detail.replaceChildren();dlg.showModal();dlg.scrollTop=0
 node('h1',r.name||id,'',detail);node('small',(r.name?id+'　·　':'')+meta(r),'',detail)
 gallery(node('div',null,'gallery',detail),r)
 const game=r.scope==='games',hardware=!game&&isBoard(r)
 const actions=node('div',null,'actions',detail);projectButtons(actions,r);saveBtn(actions,id)
 btn(actions,'GitHub 网页 ↗',()=>call('external',{id}))
 btn(actions,'克隆源码',async b=>{b.textContent='正在克隆…';try{const p=await call('clone',{id});if(p){toast('克隆完成，已加入「已克隆项目」');btn(actions,'打开本地项目',()=>call('manage',{path:p}),'primary')}}finally{b.textContent='克隆源码'}})
 const top=panel(detail);node('h3','项目简介','',top);node('p',r.desc||'作者未填写简介','',top)
 if(game){
  node('p',r.note,'',top)
  node('small','适用 Apple 芯片 Mac · '+(r.stage==='ARM64'?'ARM64 专用包':'通用包，包含 ARM64')+' · 具体系统要求请核对发布说明。','hint',top)
 }
 const intro=node('div',game?'':r.note&&[r.stage,r.chips.join(' / '),r.note].join('　·　')||(modelCache.has(id)?'本机 AI 机译 · '+modelCache.get(id):'')||'正在用本机 AI 生成中文简介…','hint',top)
 const extra=panel(detail);const finish=moreTools(r,extra,hardware)
 const asset=panel(detail);node('h3',game?(r.group==='模拟器'?'下载模拟器 · Apple 芯片':'下载游戏 · Apple 芯片'):hardware?'固件与开发资料':'获取 Mac 版本','',asset);const note=node('p','正在查询最新正式版…','',asset)
 if(game)extra.before(asset)
 btn(asset,'查看全部发布 ↗',()=>call('external',{id,releases:true}))
 const more=panel(detail);node('h3','项目说明　/　README','',more);const act=node('div',null,'actions',more),hint=node('small','加载中…','',more),out=node('pre','','',more);out.id='readout'
 let text='',rel=null
 const loadRel=call('release',{id}).then(a=>{
 rel=a;const files=a.assets.filter(f=>f.rank)
 if(hardware){
 note.textContent='核对板号、硬件修订和烧录地址。只保存文件，不自动刷机。'
 fileList(asset,r,a)
 return
 }
 if(game){
  note.textContent=files.length?a.tag+' · '+a.date+' · '+(files.length===1?'已筛选匹配的安装包':'可选完整包或不含动画的 novideos 包'):'最新发布中没有可核实的 Apple 芯片包，已暂停本页下载。'
 }else note.textContent=!a.tag?'暂无正式发布版。可查阅 README 或克隆源码。':a.tag+'　'+a.date+(files.length?'　Mac 候选安装包':'　未找到匹配的 Mac 安装包。请查看发布页。')
 if(files.length){
 const block=node('div',null,'actions',asset),sel=node('select',null,'',block)
 for(let f of files){let op=node('option',f.name+'　'+(f.size/1048576).toFixed(1)+' MB');sel.append(op)}
 let tag=node('small','','',asset);sel.onchange=()=>{const a=files[sel.selectedIndex];if(game){
  tag.textContent=(a.rank>=40?'ARM64 专用版':'通用版 · 包含 ARM64')+(a.digest?' · 下载后核对 SHA-256':' · 发布方未提供摘要')
  return
 }
 tag.textContent=(a.rank<20?'架构未注明，请先核对兼容性':a.rank<40?'通用版候选':'芯片匹配候选')+'　·　请确认来源可信后再安装'};sel.onchange()
 btn(block,'下载安装包',async b=>{b.textContent='下载中…';try{if(await call('download',{id,name:files[sel.selectedIndex].name}))toast('下载完成，请在「下载管理」中查看')}finally{b.textContent='下载安装包'}},'primary')
 }
 }).catch(e=>note.textContent=error(e))
 try{text=await call('readme',{id})}catch(e){hint.textContent='README 不可用 · '+error(e)}
 if(n!==request)return
 loadRel.then(()=>{if(n===request)finish(text,rel)})
 const excerpt=clean(text).slice(0,3200)
 if(!r.note&&!modelCache.has(id)){
 let input=r.desc||excerpt.slice(0,550)
 if(!input)intro.textContent='暂无可供介绍的内容'
 else if(/[一-龥]{5}/.test(r.desc))intro.textContent='原简介已为中文'
 else call('ai',{mode:'intro',text:input}).then(v=>{if(invented(v,input,id)){intro.textContent='译文含未核实的名称，请参考原文。';return}intro.textContent='本机 AI 机译 · '+v;modelCache.set(id,v)}).catch(e=>intro.textContent=error(e))
 }
 let job=0
 function original(){job++;out.textContent=text;if(text)hint.textContent='原文 · '+text.length.toLocaleString()+' 字符'}
 original()
 if(text){
 btn(act,'原文',original)
 btn(act,'翻译为中文',async()=>{
 const mine=++job,parts=text.match(/[\s\S]{1,1450}(?:\n|$)|[\s\S]{1,1450}/g)||[];out.textContent=''
 for(let i=0;i<parts.length;i++){
 if(mine!==job||n!==request)return
 hint.textContent='本机翻译中　'+(i+1)+' / '+parts.length+'　·　切换到原文可停止'
 try{let v=await call('ai',{mode:'translate',text:parts[i]});if(mine!==job||n!==request)return;out.textContent+=v+'\n\n'}catch(e){hint.textContent=error(e);return}
 }hint.textContent='本机 AI 译文 · 安装命令请以原文为准'
 })
 }
 btn(act,'AI 分析',async()=>{const mine=++job;hint.textContent='本机正在分析项目…';out.textContent='';await loadRel
 try{const v=await call('ai',{mode:'analysis',text:[id,r.desc,r.license,hardware?'ESP32 '+(r.chips||[]).join(' '):'Mac '+db.arch,rel?.assets.filter(x=>x.rank).slice(0,3).map(x=>x.name),excerpt].join('\n')});if(mine===job){hint.textContent='基于简介、发布文件与 README 前段生成，仅供参考';out.textContent=v}}catch(e){hint.textContent=error(e)}
 },'primary')
}
$('#close').onclick=()=>dlg.close();dlg.onclose=()=>{request++;$('#toast').hidden=true;document.body.append($('#toast'));if(detailTurn!==turn)return;if(['stars','updates'].includes(view))render();else localizeList(listSession)}
window.desk.listen((k,v)=>{ if(k==='finding'){findMessage=v;if(view==='need'&&$('#findStatus'))$('#findStatus').textContent=v;return}
 if(k==='feed'){if(!db)return;db.feed=v;changeFeed();if(!v.busy&&topic==='esp'&&view==='explore'){const pos=$('main').scrollTop;render();$('main').scrollTop=pos}return}
 if(k==='page'){if($('#deskPanel').open)$('#deskPanel').close();if($('#light').open)$('#light').close();if(dlg.open)dlg.close();switchPage(v);return}if(k==='maintenance'){$('[data-nav=system]').classList.toggle('ready',!!v.pending);if(view==='system')render();return}if(k==='progress')toast(v);else{Object.assign(db,v);status()}})
var viewStarted=false;function nav(v){viewStarted=true;view=v;page=1;if(db)render()}
function switchPage(v){$('#query').value='';section='全部';resetFilters();if(v==='trend')period='daily';if(v==='explore'){topic='esp';group='全部';board='';mode='推荐';$('#chip').value=''}nav(v)}
initTopics();setupHub()
document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>switchPage(b.dataset.nav))
$('#work').onclick=()=>call('desktop')
$('#exploreHome').onclick=()=>switchPage('explore')
const sideToggle=$('#sideToggle')
sideToggle.onclick=()=>{
 const compact=document.body.classList.toggle('compact')
 sideToggle.setAttribute('aria-expanded',String(!compact))
 sideToggle.title=compact?'展开侧边栏':'收起侧边栏'
}
for(const item of document.querySelectorAll('aside button:not(#sideToggle)'))item.title=item.textContent.trim()
const pane=$('main')
pane.addEventListener('scroll',()=>pane.classList.toggle('scrolled',pane.scrollTop>1),{passive:true})
$('form').onsubmit=e=>{e.preventDefault();plainSearch($('#query').value)}
$('#aiSearch').onclick=()=>needPanel($('#query').value)
$('#lastFind').onclick=()=>{$('#query').value=needText;nav('need')}
$('#filters').onchange=()=>nav(view)
document.onkeydown=e=>{
 if($('#light').open){if(e.key==='ArrowLeft')$('#previous')?.click();if(e.key==='ArrowRight')$('#next')?.click();return}
 if(e.metaKey&&e.key==='k'&&!dlg.open){e.preventDefault();$('#query').focus();$('#query').select()}
}
call('state').then(r=>{db=r;$('#arch').textContent=(r.arch==='arm64'?'Apple 芯片':'Intel 芯片')+'　·　本机 AI';status();if(!viewStarted)nav('explore');else render()})

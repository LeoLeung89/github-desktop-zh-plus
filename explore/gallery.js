let topic='esp',group='全部',picTurn=0
const topics={esp:'ESP32 专题',mac:'Mac 应用',ai:'AI 工具',house:'智能家居',globe:'全站搜索'}
const queries={ai:'topic:artificial-intelligence',house:'topic:home-assistant',globe:''}
const groups={'全部':'','语音音频':'audio','相机视觉':'camera','屏幕交互':'display','智能家居':'home-assistant','运动控制':'robot','传感监测':'sensor','综合开发':'development'}
function initTopics(){
 for(const b of document.querySelectorAll('aside button'))b.prepend(glyph(b.dataset.nav||b.dataset.icon))
 for(const [k,v] of Object.entries(topics)){
  const b=btn($('#topics'),v,()=>{topic=k;$('#query').value='';nav('explore')})
  b.dataset.topic=k;b.prepend(glyph(k))
 }
 for(const k of Object.keys(groups))btn($('#quick'),k,()=>{group=k;page=1;render()})
 for(const k of ['S3','S31','S2','H2','P4','C3','C5','C6','ESP32','通用库'])$('#chip').add(new Option(k==='ESP32'?'初代 ESP32':k==='通用库'?k:'ESP32-'+k,k))
 $('#exitPic').append(glyph('close'));$('#exitPic').onclick=()=>$('#light').close()
 $('#light').onclose=()=>{picTurn++;$('#stage').replaceChildren()}
 $('#close').prepend(glyph('back'))
}
function setFilters(){
 const discovery=view==='explore',esp=discovery&&topic==='esp',preset=esp||discovery&&topic==='mac'
 $('#hub').hidden=$('#feedTime').hidden=!esp
 $('#topics').hidden=!discovery
 $('#filters').hidden=!discovery&&view!=='trend'||discovery&&topic==='mac'
 $('#quick').hidden=$('#chip').hidden=!esp
 $('#days').hidden=view!=='trend';$('#sort').hidden=preset||view==='trend'
 $('#stars').hidden=$('#lang').hidden=preset
 for(const b of $('#topics').children)b.classList.toggle('on',topic===b.dataset.topic)
 for(const b of $('#quick').children)b.classList.toggle('on',group===b.textContent)
 return preset
}
function presetList(){
 if(topic==='esp')return espList()
 const chip=$('#chip').value
 last=db.catalog.filter(r=>r.scope===topic&&(topic!=='esp'||(group==='全部'||group===r.group)&&(!chip||r.chips.includes(chip))))
 $('#title').textContent=topics[topic]+' · '+last.length+' 个项目'
 $('#subtitle').textContent='精选于 2026-12-28　·　点图片放大，点标题看详情'
 list(last)
 const q=topic==='mac'?'topic:macos':[chip==='通用库'||!chip||chip==='ESP32'?'esp32':'esp32-'+chip,groups[group]].join(' ').trim()
 btn($('#paging'),'去 GitHub 搜更多 '+q,()=>{$('#query').value=q;topic='globe';nav('explore')})
}
async function preview(r,i){
 const x=await call('photo',{id:r.id,index:i})
 if(x.data){
  const img=new Image();img.alt=r.name||r.id;img.src=x.data
  try{await img.decode();if(img.naturalWidth>=145&&img.naturalHeight>=90)x.img=img}catch{}
 }
 return x
}
async function coverImage(b,r){
 b.append(glyph('image'));const tag=node('span','读取配图…','',b)
 for(let i=0;i<4&&b.isConnected;i++){
  const {img,count}=await preview(r,i).catch(()=>({count:0}))
  if(img){
   const bg=img.cloneNode();bg.className='ghost';bg.alt=''
   b.replaceChildren(bg,img,tag);tag.textContent=r.kind||'README 配图'
   b.onclick=()=>showPic(r,i,count);b.title='放大查看 '+(r.name||r.id);return
  }
  if(i+1>=count)break
 }
 b.classList.add('none');tag.textContent='暂无可用配图'
}
const covers=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){covers.unobserve(e.target);coverImage(e.target,e.target.repo)}
},{root:document.querySelector('main'),rootMargin:'220px'})
function list(items){
 const session=++listSession;setTimeout(()=>localizeList(session),500)
 covers.disconnect();rows.replaceChildren();rows.className=items.length?'grid':''
 if(!items.length)node('div',view==='stars'?'点击项目卡片右上角的书签即可收藏。':'当前组合暂无项目，请放宽筛选或继续全站搜索。','panel',rows)
 for(const item of items){
  const entry=db.catalog.find(x=>x.id.toLowerCase()===item.id.toLowerCase())
  const r=entry?{...entry,...item,name:entry.name,desc:entry.desc}:item
  if(!r.scope&&isBoard(r))Object.assign(r,enrich(r))
  const card=node('div',null,'card',rows)
  const b=btn(card,'',()=>openRepo(r),'cover');b.repo=r;b.setAttribute('aria-label',r.id+' 项目图片');covers.observe(b)
  saveBtn(card,r.id,true)
  const info=node('div',null,'grow',card);info.onclick=e=>{if(!e.target.closest('button'))openRepo(r)}
  const title=btn(info,r.name||(/^(firmware|esp32|examples|arduino)$/i.test(r.id.split('/')[1])?r.id:r.id.split('/')[1]),()=>openRepo(r),'name');title.title=r.id
  const abstract=node('p',entry?r.desc:modelCache.has(r.id)?'机译 · '+modelCache.get(r.id):r.desc||'作者未填写简介','',info)
  abstract.title=r.desc||'';if(!entry)abstract.dataset.id=r.id
  const m=node('div',null,'meta',info)
  node('b',r.stage||r.lang||'源码','',m)
  node('span',r.chips?.join(' / ')||r.group||r.id.split('/')[0],'',m).title=r.chips?.join(' / ')||r.id
  node('small','★ '+r.stars.toLocaleString(),'',m)
  projectButtons(node('div',null,'cardtools',card),r)
 }
}
async function showPic(r,i,count){
 const light=$('#light'),stage=$('#stage'),foot=$('#lightfoot'),turn=++picTurn
 if(!light.open)light.showModal()
 $('#lightbar strong').textContent=(r.name||r.id)+'　·　'+(r.kind||'README 配图')+'　'+(i+1)+' / '+count
 stage.textContent='读取原图…';foot.replaceChildren()
 if(count>1)btn(foot,'上一张',()=>showPic(r,(i+count-1)%count)).id='previous'
 btn(foot,'查看图片来源 ↗',()=>call('source',{id:r.id,index:i}))
 if(count>1)btn(foot,'下一张',()=>showPic(r,(i+1)%count)).id='next'
 const {img}=await preview(r,i).catch(()=>({}))
 if(turn!==picTurn)return
 if(!img){stage.textContent='暂时无法加载这张图';return}
 img.title='点击切换原始大小';img.onclick=()=>img.classList.toggle('zoom');stage.replaceChildren(img)
}
async function gallery(p,r){
 for(let i=0;i<8&&p.isConnected;i++){
  const {img,count}=await preview(r,i).catch(()=>({count:0}))
  if(img)btn(p,'',()=>showPic(r,i,count)).append(img)
  if(i+1>=count)break
 }
 if(!p.childElementCount)p.hidden=true
}

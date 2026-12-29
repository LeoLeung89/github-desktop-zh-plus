let topic='esp',group='全部',picTurn=0
const topics={esp:'ESP32 专题',mac:'Mac 应用',games:'Mac 游戏',ai:'AI 工具',house:'智能家居',camera:'影像工具'}
const groups={'全部':'','语音音频':'audio','相机视觉':'camera','屏幕交互':'display','智能家居':'home-assistant','运动控制':'robot','传感监测':'sensor','综合开发':'development'}
function initTopics(){
 for(const b of document.querySelectorAll('aside button,header [data-icon]'))b.prepend(glyph(b.dataset.nav||b.dataset.icon))
 for(const [k,v] of Object.entries(topics)){
  const b=btn($('#topics'),v,()=>{topic=k;section='全部';resetFilters();$('#query').value='';nav('explore')})
  b.dataset.topic=k;b.prepend(glyph(k))
 }
 for(const k of Object.keys(groups))btn($('#quick'),k,()=>{group=k;page=1;render()})
 for(const k of ['S3','S31','S2','H2','P4','C3','C5','C6','ESP32','通用库'])$('#chip').add(new Option(k==='ESP32'?'初代 ESP32':k==='通用库'?k:'ESP32-'+k,k))
 $('#exitPic').append(glyph('close'));$('#exitPic').onclick=()=>$('#light').close()
 $('#light').onclose=()=>{picTurn++;$('#stage').replaceChildren()}
 $('#close').prepend(glyph('back'))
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
 const tag=b.querySelector('span')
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
function list(items,append=false){
 const session=++listSession;setTimeout(()=>localizeList(session),500)
 const from=append&&items.length>=rows.children.length&&[...rows.children].every((el,i)=>el.querySelector('.cover')?.repo?.id===items[i].id)?rows.children.length:0
 if(!from){covers.disconnect();rows.replaceChildren()}
 rows.className=items.length?'grid':''
 if(!items.length)node('div',view==='stars'?'点击项目卡片右上角的书签即可收藏。':'没有找到匹配项目，请调整关键词或筛选条件。','panel',rows)
 for(const item of items.slice(from)){
  const entry=db.catalog.find(x=>x.id.toLowerCase()===item.id.toLowerCase())
  const r=entry?{...entry,...item,name:entry.name,desc:entry.desc}:item
  if(!r.scope&&isBoard(r))Object.assign(r,enrich(r))
  const card=node('div',null,'card',rows)
  const b=btn(card,'',()=>openRepo(r),'cover');b.repo=r;b.append(glyph('image'));node('span','读取配图…','',b);b.setAttribute('aria-label',r.id+' 项目图片');covers.observe(b)
  if(r.scope==='games')card.classList.add('gameCard')
  if(r.position)node('span','#'+r.position+(r.gain!=null?'  '+rounds[period]+' +'+r.gain.toLocaleString()+' ★':''),'rankTag',card)
  saveBtn(card,r.id,true)
  const info=node('div',null,'grow',card);info.onclick=e=>{if(!e.target.closest('button'))openRepo(r)}
  const title=btn(info,r.name||(/^(firmware|esp32|examples|arduino)$/i.test(r.id.split('/')[1])?r.id:r.id.split('/')[1]),()=>openRepo(r),'name');title.title=r.id
  const abstract=node('p',entry?r.desc:modelCache.has(r.id)?'机译 · '+modelCache.get(r.id):r.desc||'作者未填写简介','',info)
  abstract.title=r.desc||'';if(!entry)abstract.dataset.id=r.id
  if(r.reason)node('div',r.reason,'why',info)
  if(r.builds){
   const build=node('small','发布 '+r.builds.tag+' · '+r.builds.count+' 个附件','buildInfo',info)
   build.title=r.builds.names.join('\n')
  }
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

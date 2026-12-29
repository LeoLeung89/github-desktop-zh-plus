;(()=>{
 const {ipcRenderer}=require('electron')
 if(process.env.LEO_ZH_CHECK==='repo')localStorage.setItem('has-shown-welcome-flow','1')
 const tab=document.createElement('nav')
 tab.id='leoNav'
 tab.setAttribute('aria-label','应用导航')
 const main=document.createElement('div'), shortcuts=document.createElement('div')
 main.className='destinations glass';shortcuts.className='shortcuts glass';tab.append(main,shortcuts)
 const items=[['home','本机仓库与同步'],['explore','探索开源'],['stars','我的收藏'],['system','探源Hub 更新']]
 function highlight(id){
   // Hide covered content so it cannot bleed through the transparent library.
   document.body.classList.toggle('library-open',id!=='home')
   // All library pages share the Explore view. The two shortcuts are actions.
   for(const b of main.children){
     const current=b.dataset.key===(id==='home'?'home':'explore')
     b.classList.toggle('selected',current)
     b.setAttribute('aria-pressed',String(current))
   }
 }
 for(const [id,text] of items){
 const b=document.createElement('button')
 b.dataset.key=id;b.textContent=text;b.type='button';b.onclick=()=>ipcRenderer.send('leo-tab',id)
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
 path.setAttribute('d',({
 home:'M4.5 5h5l2.5 2.5h7.5a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18',
 explore:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2.5 5.5L8 16l2.5-5.5z',
 stars:'M12 2l3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1z',
 system:'M3 11a9 9 0 0 1 15-6l3 3M21 3v5h-5M21 13a9 9 0 0 1-15 6l-3-3m0 5v-5h5'
})[id])
 svg.append(path);b.prepend(svg);b.title=text
 if(id==='home'||id==='explore')main.append(b)
 else shortcuts.append(b)
 }

 const credit=document.createElement('img')
 credit.className='yt-credit'
 credit.alt='中文增强版作者 梁粤Leo'
 credit.src='explore/leo-feibai.png'
 credit.draggable=false
 tab.append(credit)
 document.body.append(tab);highlight('home')
 ipcRenderer.on('leo-active',(_,id)=>highlight(id))
 ipcRenderer.on('leo-ready',()=>{const b=tab.querySelector('[data-key=system]')
   b.lastChild.textContent='更新已就绪 ●';b.title='更新已就绪';b.classList.add('ready')})
})()

;(()=>{
 const {ipcRenderer}=require('electron')
 if(process.env.LEO_ZH_CHECK==='repo')localStorage.setItem('has-shown-welcome-flow','1')
 const tab=document.createElement('nav')
 tab.id='leoNav'
 const items=[['home','本机仓库与同步'],['explore','探索开源'],['stars','我的收藏'],['system','增强版更新']]
 function highlight(id){for(const b of tab.querySelectorAll("button[data-key]"))b.classList.toggle('selected',b.dataset.key===id)}
 for(const [id,text] of items){
 const b=document.createElement('button')
 b.dataset.key=id;b.textContent=text;b.type='button';b.onclick=()=>ipcRenderer.send('leo-tab',id)
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
 path.setAttribute('d',({
 home:'M4 6h6l2 2h9v12H3V6z M3 10h18',
 explore:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2.5 5.5L8 16l2.5-5.5z',
 stars:'M12 2l3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1z',
 system:'M3 11a9 9 0 0 1 15-6l3 3M21 3v5h-5M21 13a9 9 0 0 1-15 6l-3-3m0 5v-5h5'
})[id])
 svg.append(path);b.prepend(svg);tab.append(b)
 }

 const credit=document.createElement('span')
 credit.className='yt-credit'
 credit.setAttribute('aria-label','中文增强版作者 梁粤Leo')
 const label=document.createElement('small'),sign=document.createElement('b')
 label.textContent='中文增强'
 sign.textContent='Leo'
 credit.append(label,'梁粤',sign)
 tab.append(credit)
 document.body.append(tab);highlight('home')
 ipcRenderer.on('leo-active',(_,id)=>highlight(id))
 ipcRenderer.on('leo-ready',()=>{tab.querySelector('button[data-key="system"]').lastChild.textContent='更新已就绪 ●'})
})()

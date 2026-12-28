;(()=>{
 const {ipcRenderer}=require('electron')
 if(process.env.LEO_ZH_CHECK==='repo')localStorage.setItem('has-shown-welcome-flow','1')
 const tab=document.createElement('nav')
 tab.id='leoNav'
 const items=[['home','本机仓库与同步'],['explore','探索开源'],['stars','我的收藏'],['system','增强版更新']]
 function highlight(id){for(const b of tab.children)b.classList.toggle('selected',b.dataset.key===id)}
 for(const [id,text] of items){
 const b=document.createElement('button')
 b.dataset.key=id;b.textContent=text;b.type='button';b.onclick=()=>ipcRenderer.send('leo-tab',id)
 tab.append(b)
 }
 document.body.append(tab);highlight('home')
 ipcRenderer.on('leo-active',(_,id)=>highlight(id))
 ipcRenderer.on('leo-ready',()=>{tab.lastChild.textContent='更新已就绪 ●'})
})()

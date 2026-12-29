const {app,BrowserWindow,Menu,ipcMain,shell,dialog,Notification}=require('electron')
const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process'),c=require('./core.cjs')
const feed=require('./discover.cjs'),match=require('./match.js')
const ai=require('./assistants.cjs')
const smoke=process.env.LEO_ZH_CHECK
if(smoke)require('./selftest.cjs')
app.setName('探源Hub')
if(!smoke)app.setPath('userData',path.join(app.getPath('appData'),'Yuantan'))
const {WebContentsView}=require('electron')
let host
app.on('browser-window-created',(_,w)=>{
 if(host)return
 host=w
 // Let the system supply the backing material under the translucent chrome.
 if(process.platform==='darwin'&&typeof w.setVibrancy==='function'){
  w.setVibrancy('sidebar')
  w.setBackgroundColor('#00000000')
 }
})
require('../main.js')
boot()
function boot(){
let win;const dir=smoke?app.getPath('userData'):path.join(app.getPath('appData'),'Yuantan'),file=path.join(dir,'library.json')
fs.mkdirSync(dir,{recursive:true})
let db={stars:[],downloads:[],clones:[],notify:true};if(fs.existsSync(file))Object.assign(db,JSON.parse(fs.readFileSync(file)))
const save=()=>{fs.writeFileSync(file+'.tmp',JSON.stringify(db),{mode:0o600});fs.renameSync(file+'.tmp',file);send('state',db)}
let visible=false,page='explore',loaded=false
function send(k,v){if(k==='maintenance'&&v.pending)host?.webContents.send('leo-ready');if(win&&!win.webContents.isDestroyed())win.webContents.send('news',k,v)}
function bounds(){if(win&&visible){const [width,height]=host.getContentSize();win.setBounds({x:0,y:0,width,height})}}
function desktop(p){
 if(visible){host.contentView.removeChildView(win);visible=false}
 host.webContents.send('leo-active','home');host.webContents.focus()
 if(p)host.webContents.send('cli-action',{kind:'open-repository',path:p})
}
function tab(id){
 if(id==='home')return desktop()
 if(!['explore','stars','system'].includes(id))return
 page=id
 if(!win){
 win=new WebContentsView({webPreferences:{preload:path.join(__dirname,'preload.cjs'),partition:'leo-explore',sandbox:true,contextIsolation:true,nodeIntegration:false}})
 win.setBackgroundColor('#00000000')
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 win.webContents.on('did-finish-load',()=>{loaded=true;send('page',page);maintenance({action:'status'}).then(s=>send('maintenance',s)).catch(()=>{})})
 win.webContents.loadFile(path.join(__dirname,'index.html'))
 }
 if(!visible){host.contentView.addChildView(win);visible=true}
 bounds();if(loaded)send('page',id)
 host.webContents.send('leo-active',id);win.webContents.focus()
}
ipcMain.on('leo-tab',(e,id)=>{if(host&&e.sender===host.webContents&&e.senderFrame===host.webContents.mainFrame)tab(id)})
const maintenance=smoke?async()=>({version:app.getVersion(),enabled:true}):require('./maintenance.cjs').attach(db,save,send)
let checking=false
async function check(){
 if(checking)return;checking=true;let fail=0
 try{for(let s of [...db.stars]){
 try{const r=await c.release(s.id,0);if(!db.stars.includes(s))continue
 if(r.tag&&s.tag!==r.tag){if(s.tag!==undefined){s.new=true;if(db.notify)new Notification({title:s.id+' 有新版本',body:r.tag}).show()}s.tag=r.tag}
 s.checked=Date.now();s.failed=false
 }catch{fail++;s.failed=true}
 }save();return fail}finally{checking=false}
}
const git=path.resolve(__dirname,'../git/bin/git')
async function download(id,name,firmware=false){
 const r=await c.release(id),a=r.assets.find(x=>x.name===name)
 if(!a||(firmware?!(match.binary(a.name)||match.firmwareZip(a.name,id)):!a.rank)||path.basename(name)!==name)throw Error('无法确认发布文件，请到项目发布页核实')
 const dest=await dialog.showSaveDialog(host,{title:'保存 '+id+' · '+r.tag,defaultPath:path.join(app.getPath('downloads'),name)})
 if(dest.canceled)return false
 const wc=win.webContents
 return new Promise((resolve,reject)=>{
 const listener=(e,item,from)=>{
 if(from!==wc||!item.getURLChain().includes(a.url))return
 clearTimeout(timer);wc.session.off('will-download',listener)
 item.setSavePath(dest.filePath)
 item.on('updated',()=>send('progress',name+'  '+Math.round(item.getReceivedBytes()/Math.max(1,a.size)*100)+'%'))
 item.once('done',async(_,state)=>{
 try{
 if(state!=='completed')throw Error('下载未完成')
 if(fs.statSync(dest.filePath).size!==a.size)throw Error('文件大小不符，请勿打开')
 let verified=false
 if(a.digest?.startsWith('sha256:')){
 let h=require('crypto').createHash('sha256');for await(let part of fs.createReadStream(dest.filePath))h.update(part)
 if('sha256:'+h.digest('hex')!==a.digest)throw Error('校验失败，请勿打开')
 verified=true}
 db.downloads.unshift({id,path:dest.filePath,tag:r.tag,verified,date:Date.now()});save();resolve(true)
 }catch(err){reject(err)}
 })
 }
 const timer=setTimeout(()=>{wc.session.off('will-download',listener);reject(Error('下载未开始，请在发布页重试'))},45000)
 wc.session.on('will-download',listener);wc.downloadURL(a.url)
 })
}
ipcMain.handle('desk',async(e,op,x={})=>{
 if(!win||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('窗口不匹配')
 const id=x.id?c.valid(x.id):null
 switch(op){
 case 'guide':return fs.promises.readFile(path.join(__dirname,'GUIDE.md'),'utf8')
 case 'trending':return require('./finder.cjs').trending(x.period,!!x.force)
 case 'trendSite':return shell.openExternal(require('./finder.cjs').source(x.period))
 case 'find':return ai.find(x.need,message=>send('finding',message))
 case 'cancelFind':return ai.stopFind()
 case 'refresh':if(!smoke)await feed.refresh(send);return
 case 'firmware':return download(id,x.name,true)
 case 'history':return ai.history(x)
 case 'askProject':return ai.ask(x)
 case 'stopQuestion':ai.stop();return
 case 'previewTask':return ai.task(x,db.clones)
 case 'copyTask':{
 const text=ai.task(x,db.clones)
 if(text!==x.preview)throw Error('讨论内容已更新，请刷新预览后复制。')
 if(smoke)return text
 const clip=require('electron').clipboard
 clip.writeText(text)
 if(clip.readText()!==text)throw Error('剪贴板写入失败，可在预览里手动复制。')
 return text
 }
 case 'sourceLink':{
 if(!ai.history(x).some(t=>t.links.includes(x.url))||!/^https:\/\/github\.com\//.test(x.url))throw Error('资料链接无效')
 return shell.openExternal(x.url)
 }
 case 'maintenance':return maintenance(x)
 case 'photo':return require('./media.cjs').photo(id,x.index)
 case 'source':{
 if(!Number.isInteger(x.index))throw Error('无效图片')
 const url=(await require('./media.cjs').urls(id))[x.index]
 if(url)return shell.openExternal(url)
 return
 }
 case 'state':return {...db,feed:feed.snapshot(),catalog:require('./media.cjs').catalog,smoke:!!smoke,arch:os.arch(),version:app.getVersion()}
 case 'desktop':return desktop()
 case 'search':return c.search(x)
 case 'repo':return c.repo(id)
 case 'release':return c.release(id)
 case 'readme':return c.readme(id)
 case 'external':return shell.openExternal('https://github.com/'+id+(x.releases?'/releases':''))
 case 'releasesPage':return shell.openExternal('https://github.com/LeoLeung89/github-desktop-zh-plus/releases')
 case 'notes':return shell.openExternal('https://desktop.github.com/release-notes/')
 case 'ai':if(!['intro','analysis','translate'].includes(x.mode))throw Error('无效操作');return c.ai(x.mode,String(x.text).slice(0,6800))
 case 'star':{
 let s=db.stars.find(z=>z.id===id)
 if(s)db.stars=db.stars.filter(z=>z!==s)
 else {let item=await c.repo(id);try{item.tag=(await c.release(id)).tag}catch{}if(!db.stars.some(z=>z.id===id))db.stars.unshift(item)}
 save();return db.stars}
 case 'notify':db.notify=!!x.on;save();return
 case 'check':return check()
 case 'seen':{let s=db.stars.find(z=>z.id===id);if(s){s.new=false;save()}return}
 case 'download':return download(id,x.name)
 case 'clone':{
 let base=path.join(c.root,'Projects','GitHub');fs.mkdirSync(base,{recursive:true})
 let d=await dialog.showOpenDialog(host,{title:'选择存放源码的上级文件夹',buttonLabel:'克隆到这里',defaultPath:base,properties:['openDirectory','createDirectory']})
 if(d.canceled)return false
 const p=await c.clone(id,d.filePaths[0],git)
 db.clones.unshift({id,path:p,date:Date.now()});save();return p}
 case 'reveal':case 'manage':{
 const v=[...db.clones,...db.downloads].find(z=>z.path===x.path)
 if(!v||!fs.existsSync(v.path))throw Error('文件已移动或不存在')
 if(op==='manage'&&db.clones.includes(v))return desktop(v.path)
 return shell.showItemInFolder(v.path)}
 default:throw Error('未知操作')
 }
})
app.whenReady().then(()=>{
 if(!host)return
 host.on('resize',bounds)
 host.on('closed',()=>{if(win&&!win.webContents.isDestroyed())win.webContents.close()})
 app.on('open-url',()=>{if(visible)desktop()})
 if(smoke)require('./selftest.cjs').run(host,()=>win)
 if(!smoke){
  const refresh=()=>feed.refresh(send)
  setTimeout(refresh,2200)
  setInterval(refresh,6*3600000)
  app.on('before-quit',()=>{ai.stop();ai.stopFind()})
 }
 if(!smoke&&db.notify&&db.stars.length)setTimeout(check,4000)
 setInterval(()=>{if(db.notify&&db.stars.length)check()},6*3600000)
})

}

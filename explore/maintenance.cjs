const {app,net}=require('electron'),fs=require('fs'),path=require('path'),{spawn}=require('child_process')
const root=path.join(path.dirname(path.dirname(path.dirname(process.execPath))),'..','.yuantan-updates')
const file=path.join(root,'state.json'),script=path.join(__dirname,'update.py')
const info=()=>{try{return JSON.parse(fs.readFileSync(file,'utf8'))}catch{return {}}}
const launch=mode=>spawn('/usr/bin/python3',['-I','-B',script,mode],{stdio:'ignore',detached:true,cwd:'/'})
exports.attach=(db,save,send)=>{
 const available=fs.existsSync('/Library/Developer/CommandLineTools/usr/bin/git')||fs.existsSync('/Applications/Xcode.app/Contents/Developer/usr/bin/git')
 let running=false,rollback=false
 function status(){if(!available)return {version:app.getVersion(),manual:true,msg:'自动构建需要 Apple 命令行工具。可从探源Hub发布页获取新的安装助手。'};return {...info(),enabled:db.autoUpdate!==false,running,version:app.getVersion()}}
 function check(force=false){
 const s=status()
 if(!available||running||s.pending||(!force&&(!s.enabled||Date.now()-(s.checked||0)<43200000)))return status()
 running=true
 const job=launch('check')
 job.on('error',()=>{running=false;send('progress','无法启动更新程序')})
 job.on('exit',()=>{running=false;send('maintenance',status());if(info().pending)send('progress','中文新版已就绪，完全退出后安装')})
 return status()
 }
 app.on('will-quit',()=>{
 if(!available)return
 if(rollback||(db.autoUpdate!==false&&info().pending&&!running))launch(rollback?'rollback':'install').unref()
 })
 setTimeout(()=>check(),9000);setInterval(()=>check(),1800000)
 return async x=>{
 switch(x.action){
 case 'switch':db.autoUpdate=!!x.on;save();if(db.autoUpdate)check();break
 case 'check':return check(true)
 case 'rollback':if(!info().backup||running||info().pending)throw Error('暂时不能回退');db.autoUpdate=false;save();rollback=true;setTimeout(()=>app.quit(),250);break
 case 'install':if(!info().pending||running)throw Error('尚未准备完成');db.autoUpdate=true;save();setTimeout(()=>app.quit(),250);break
 case 'network':return Promise.all([
 ['搜索接口','https://api.github.com/search/repositories?q=macos&per_page=1'],
 ['Git 克隆入口','https://github.com/octocat/Hello-World.git/info/refs?service=git-upload-pack'],
 ['发布文件','https://github.com/p0deje/Maccy/releases/download/2.8.0/Maccy.app.zip'],
 ['官方更新包','https://central.github.com/deployments/desktop/desktop/latest/darwin-arm64'],
 ['汉化词典','https://raw.githubusercontent.com/lldwb/github-desktop-zh-cn/HEAD/dictionaries/'+app.getVersion()+'/zh-CN.json']
 ].map(async([name,url])=>{let t=Date.now();try{let r=await net.fetch(url,{headers:{Range:'bytes=0-1023'},credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(20000)});await r.body?.cancel();return name+'　'+(r.ok?'可达':'HTTP '+r.status)+'　'+(Date.now()-t)+' ms'}catch{return name+'　连接失败或超时'}}))
 }
 return status()
 }
}

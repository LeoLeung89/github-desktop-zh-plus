const fs=require('fs'),os=require('os'),path=require('path'),{execFile,spawn}=require('child_process'),{promisify}=require('util'),run=promisify(execFile)
const gh=path.join(os.homedir(),'.local/bin/gh'), root=os.homedir(), data=path.join(root,'Library','Application Support','Yuantan','Data')
const cache=new Map()
async function api(p,ttl=240000){
 if(cache.get(p)?.until>Date.now())return cache.get(p).x
 let x
 try{let {stdout}=await run(gh,['api','--hostname','github.com',p],{timeout:15000,maxBuffer:7e6,env:{...process.env,GH_PROMPT_DISABLED:'1'}});x=JSON.parse(stdout)}
 catch(err){
 if(err.stderr?.includes('404'))throw Error('未找到该项目或内容')
 const url='https://api.github.com/'+p
 const request=async fn=>{let response=await fn(url,{headers:{'User-Agent':'Desktop-ZH-local'},credentials:'omit',signal:AbortSignal.timeout(16000)})
 if(!response.ok)throw Error([403,429].includes(response.status)?'GitHub 限流或权限不足，请稍后重试':'GitHub 请求失败 '+response.status)
 return response.json()}
 const net=process.versions.electron?require('electron').net:null
 try{x=await request(net?net.fetch.bind(net):fetch)}
 catch(first){
 if(/限流|404/.test(first.message))throw first
 await new Promise(resolve=>setTimeout(resolve,1100))
 try{x=await request(fetch)}catch{throw Error('连接 GitHub 失败，请到「探源Hub 更新」检测网络')}
 }
 }
 if(cache.size>180)cache.clear()
 cache.set(p,{x,until:Date.now()+ttl});return x
}
function valid(id){if(!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}\/[a-zA-Z0-9_.-]{1,100}$/.test(id)||id.endsWith('/..')||id.endsWith('/.'))throw Error('请使用 作者/项目名');return id}
function summary(r){if(r.private!==false)throw Error('仅支持公开项目');return {id:valid(r.full_name),desc:r.description||'',stars:r.stargazers_count,lang:r.language,date:r.pushed_at?.slice(0,10),license:r.license?.spdx_id,archived:r.archived,topics:r.topics||[],forks:r.forks_count}}
const reading=new Map()
async function repo(id){
 valid(id)
 if(!reading.has(id))reading.set(id,api('repos/'+id).then(summary).finally(()=>reading.delete(id)))
 return reading.get(id)
}
const terms={'自动去除照片背景':'background removal','抠图':'background removal','去背景':'background removal','硬盘测速':'disk benchmark','磁盘测速':'disk benchmark','硬盘监控':'disk monitor','硬盘检测':'disk health','硬盘':'disk','测速':'benchmark','菜单栏':'menu bar','剪贴板':'clipboard','截图':'screenshot','录屏':'screen recorder','视频下载':'video downloader','视频剪辑':'video editor','播放器':'player','翻译':'translator','记事本':'notes','随手记':'notes','笔记':'notes','待办':'todo','提醒':'reminder','密码管理':'password manager','文件管理':'file manager','图片压缩':'image compression','语音识别':'speech recognition','人工智能':'AI','本地大模型':'llm','大模型':'llm','相机':'camera','照片':'photo','图片':'image','开源':'','软件':'','工具':'','苹果电脑':'macos','苹果':'macos','汉化':'中文','桌面':'desktop','下载器':'downloader','浏览器':'browser','音乐':'music','智能家居':'home automation','效率':'productivity'}
let worker,seq=0,pending=new Map(),idle
function ai(mode,input){
 if(!input)return Promise.resolve('')
 clearTimeout(idle)
 if(!worker){
 const py=path.join(data,'mlx/bin/python')
 if(!fs.existsSync(py))throw Error('本机 AI 为可选组件，尚未安装。可继续使用普通搜索与仓库管理。')
 const child=worker=spawn(py,['-I','-u',path.join(__dirname,'ai.py'),path.join(data,'model')],{env:{...process.env,HF_HUB_OFFLINE:'1',TOKENIZERS_PARALLELISM:'false'},stdio:['pipe','pipe','ignore']})
 function end(){if(child!==worker)return;worker=null;for(const q of pending.values())q.reject(Error('本地模型未能运行，请检查可选模型环境'));pending.clear()}
 child.on('error',end);child.on('exit',end);child.stdin.on('error',end)
 require('readline').createInterface({input:child.stdout}).on('line',l=>{try{let r=JSON.parse(l),q=pending.get(r.id);if(q){pending.delete(r.id);if(!pending.size)idle=setTimeout(()=>{if(worker===child&&!pending.size){worker=null;child.stdin.end()}},120000);r.error?q.reject(Error(r.error)):q.resolve(r.out)}}catch{}})
 }
 return new Promise((resolve,reject)=>{let id=++seq;pending.set(id,{resolve,reject});worker.stdin.write(JSON.stringify({id,mode,input})+'\n')})
}
async function query(q){
 let text=q;for(let [k,v] of Object.entries(terms))text=text.replaceAll(k,' '+v+' ')
 text=text.trim().replace(/\s+/g,' ')
 if(/[一-龥]/.test(text)&&!q.includes('汉化')&&!/^([a-zA-Z0-9.-]+ )*中文$/.test(text))try{const s=(await ai('query',q)).replace(/^[\s*#-]+/,'').split('\n')[0].trim();if(/^[\w +.#-]{2,70}$/.test(s))text=s}catch{}
 return text||q
}
async function search({q='',sort='stars',lang='',days=0,page=1,stars=0}){
 q=q.trim().slice(0,140).replace(/^https:\/\/github.com\//i,'').replace(/\/$/,'')
 if(/^[\w-]+\/[\w.-]+$/.test(q))return {items:[await repo(q.replace(/\.git$/,''))],total:1,query:q}
 let text=await query(q)
 let terms=[text,'is:public','archived:false',lang?'language:'+lang:'',days?'created:>='+new Date(Date.now()-days*86400000).toISOString().slice(0,10):'',stars?'stars:>='+Number(stars):''].join(' ').trim()
 const key='search/repositories?'+new URLSearchParams({q:terms,...(sort==='best'?{}:{sort,order:'desc'}),page,per_page:12})
 let res,stale=false
 try{res=await api(key)}catch(err){const old=cache.get(key);if(!old||Date.now()-old.until>86400000)throw err;res=old.x;stale=true}
 return {stale,items:res.items.filter(r=>!r.private).map(summary),total:res.total_count,query:text}
}
function rank(name,arch=os.arch()){
 const s=name.toLowerCase()
 if(!/\.(dmg|pkg|zip|tar\.gz)$/.test(s)||/windows|win32|win64|linux|android|ios[-_.]|source|symbols|debug|\.exe|\.msi|freebsd|chromebook/.test(s))return 0
 if(!/mac|darwin|osx|\.dmg$|\.pkg$/.test(s))return 0
 const arm=/arm64|aarch64|apple[._ -]?silicon/.test(s),intel=/x86[_-]64|x64|amd64|intel/.test(s)
 const universal=s.includes('universal')||(arm&&intel)
 if(!universal&&(arch==='arm64'?intel:arm))return 0
 return (universal?30:arm||intel?40:10)+(/\.dmg$/.test(s)?4:/\.pkg$/.test(s)?3:2)
}
async function release(id,ttl){
 await repo(id);try{let r=await api('repos/'+id+'/releases/latest',ttl)
 return {tag:r.tag_name,date:r.published_at?.slice(0,10),assets:r.assets.filter(x=>x.state==='uploaded'&&x.browser_download_url.toLowerCase().startsWith('https://github.com/'+id.toLowerCase()+'/releases/download/')).map(x=>({name:x.name,url:x.browser_download_url,size:x.size,digest:x.digest,rank:require('./games.cjs').rank(id,x.name,os.arch(),x.digest)??rank(x.name)})).sort((a,b)=>b.rank-a.rank)}
 }catch(e){if(e.message.includes('未找到')||e.message.includes('404'))return {tag:'',assets:[]};throw e}
}
async function readme(id){await repo(id);let r=await api('repos/'+id+'/readme');if(!r.content)throw Error('说明文件过大，请打开原网页查看');return Buffer.from(r.content,'base64').toString('utf8')}
async function clone(id,base,git){
 await repo(id);let dest=path.join(base,id.replace('/','--'));if(fs.existsSync(dest))throw Error('该目录已经存在，请换一个目录')
 await run(git,['-c','credential.helper=','-c','core.hooksPath=/dev/null','clone','--','https://github.com/'+id+'.git',dest],{timeout:900000,env:{...process.env,GIT_EXEC_PATH:path.resolve(git,'../../libexec/git-core'),GIT_TEMPLATE_DIR:path.resolve(git,'../../share/git-core/templates'),GIT_TERMINAL_PROMPT:'0',GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1',GIT_LFS_SKIP_SMUDGE:'1'}});return dest
}
module.exports={summary,repo,search,release,readme,query,valid,ai,clone,rank,data,root,api}

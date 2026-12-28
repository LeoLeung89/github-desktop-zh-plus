const acorn=require('internal/deps/acorn/acorn/dist/acorn'),fs=require('fs'),dir=process.argv[2],d=JSON.parse(fs.readFileSync(dir+'/explore/dict.json','utf8')),t={...d.common,...d.macos,'Summary (required)':'摘要（必填，简述这次改动）','Publish repository':'发布仓库','Create a Tutorial Repository…':'创建练习仓库…','Clone a Repository from the Internet…':'从网上克隆仓库到本机…','Add an Existing Repository from your Local Drive…':'添加本机已有的仓库…','Create a New Repository on your Local Drive…':'在本机新建仓库…','No local changes':'本地没有待提交的改动','Keep this code private':'设为私有仓库','History':'历史记录','Changes':'改动','Current Repository':'当前仓库','Current Branch':'当前分支','Get started':'新手入门','Clone':'克隆到本机','Skip this step':'跳过这一步'};
for(const file of ['main.js','renderer.js']){
const src=fs.readFileSync(dir+'/'+file,'utf8'),out=dir+'/'+file,edits=[],hit=new Set();
const tree=acorn.parse(src,{ecmaVersion:'latest',allowReturnOutsideFunction:true});
function walk(n,p){
 if(!n||!n.type)return;
 if(n.type==='Literal'&&typeof n.value==='string'||n.type==='TemplateElement'){
 let raw=src.slice(n.start,n.end),tpl=n.type==='TemplateElement',k=tpl?raw:raw.slice(1,-1),v=t[file+'|'+k]??t[k];
 if(typeof v!=='string'||v.length>4000||/[\u0000-\u0008\u202a-\u202e\u2066-\u2069]/.test(v)||v===k||!k||!/[\u3400-\u9fff]/.test(v))return;
 if(['AssignmentExpression','BinaryExpression','SwitchCase','MemberExpression','ImportDeclaration'].includes(p.type)||p.key===n||['id','type','className','role','name','key','value','kind','event','command','action','icon'].includes(p.key?.name)||p.callee?.name==='require')return;
 if(tpl&&/[\x60\\]|\$\{/.test(v))return;
 if(!tpl&&/\\/.test(v))return;
 if(!tpl&&p.type==='CallExpression'&&p.arguments[0]===n&&['on','emit','send','get','set','includes','startsWith','endsWith','has','add','invoke','removeListener'].includes(p.callee?.property?.name))return;
 edits.push([n.start,n.end,tpl?v:JSON.stringify(v)]);hit.add(k);return
 }
 for(const a of Object.values(n))if(Array.isArray(a))a.forEach(x=>walk(x,n));else if(a&&typeof a==='object'&&a.type)walk(a,n)
}
walk(tree,{});let last=0,res='';for(const [a,b,val] of edits.sort((a,b)=>a[0]-b[0])){res+=src.slice(last,a)+val;last=b}res+=src.slice(last);
if(file==='main.js'){
const update=/async checkForUpdates\(([\w$]+)\)\{try\{(?=[\w$]+\(\)\.autoUpdater\.setFeedURL)/g
const proto=/[\w$]+\.forEach\(([\w$]+)=>function\(\1\)\{[\w$]+\(\)\.app\.setAsDefaultProtocolClient\(\1\)\}\(\1\)\),/g
if(res.match(update)?.length!==1||res.match(proto)?.length!==1)throw Error('官方自动更新或登录回调结构已变化')
res=res.replace(update,'async checkForUpdates($1){return;try{').replace(proto,part=>"process.env.LEO_ZH_CHECK||("+part.slice(0,-1)+"),")
res=res.replace(/[\w$]+\(\)\.app\.isInApplicationsFolder\?\.\(\)\?\?null/g,'true').replace(/[\w$]+\(\)\.app\.moveToApplicationsFolder\?\.\(\)/g,'void 0')
if(res.includes('moveToApplicationsFolder')||res.includes('isInApplicationsFolder')||!res.includes('setAsDefaultProtocolClient')||hit.size<75)throw Error('菜单汉化或登录回调校验失败')
}else res=res.replace('?"Committing":"Commit"','?"正在提交":"本地提交"').replace('${e} ${e>1?"files":"file"} ','${e} 个文件 ').replace('ButtonText()}to ','ButtonText()}到 ');
if(file==='renderer.js'&&(hit.size<1200||!['当前仓库','当前分支','历史记录','克隆到本机','发布仓库','跳过这一步'].every(x=>res.includes(x))))throw Error('工作台汉化覆盖不足')
if(file==='renderer.js')res=res.replace(/ changed file\$\{[\w$]+\([\w$]+\.length\)\}/g,' 个改动文件').replace('this.openIntegrationPreferences},"Settings"','this.openIntegrationPreferences},"设置"').replace('选择你的编辑器','选择编辑器').replace('${t} ${this.getFilesToBeCommittedButtonText()}到 ','${t}${this.getFilesToBeCommittedButtonText()}到 ').replace('此仓库中没有未提交的更改。以下是一些建议操作。','文件改动已提交到本机。点击顶部的「获取」检查远端更新，点击「推送」上传已提交的版本。')
acorn.parse(res,{ecmaVersion:'latest'});fs.writeFileSync(out,res);console.log(file,edits.length,hit.size)
}

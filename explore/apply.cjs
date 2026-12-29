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
// Desktop 4 account pane and history. Match display strings only.
if(file==='renderer.js'){
 res=res.replace('id:"preferences",title:"Settings"','id:"preferences",title:"设置"')
   .replace('this.onPreferencesClick},"Settings"','this.onPreferencesClick},"设置"')
   .replace('"Sign in to GitHub.com or GitHub Enterprise to access your repositories."','"登录 GitHub.com 或 GitHub Enterprise 即可访问你的仓库。"')
   .replace('"You are not signed in to any accounts."','"尚未登录任何账户。"')
   .replace('"Add Account"','"添加账户"')
   .replace(/(className:"file-list-header"\},[\w$]+,)" changed ",[\w$]+(?=\))/g,'$1" 个改动文件"')
}
// Respect the current desktop theme on the welcome flow as well as the workbench.
if(file==='renderer.js'){
 res=res.replace(/this\.state\.showWelcomeFlow\?[\w$]+\.SN\.Light:this\.state\.currentTheme\b/g,'this.state.currentTheme')
   .replace(/(className:"theme-value-label"\},)"(?:系统|System)"/g,'$1"跟随系统"')
}
// Apply the product name to UI strings only. Keep OAuth, keychain keys, Git
// configuration, upstream licenses and GitHub's own product names unchanged.
if(file==='main.js'){
 res=res.replace('label:"GitHub Desktop",submenu:', 'label:"探源Hub",submenu:')
        .replace(/label:"(?:关于 |About )GitHub Desktop"(?=,click:[\w$]+\("show-about"\))/, 'label:"关于 探源Hub"')
}else{
 res=res.replace(/(className:"welcome-title"\},"欢迎使用 ",[\w$]+\(\)\.createElement\("span",null,)"GitHub Desktop"/g,'$1"探源Hub"')
   .replaceAll('欢迎使用 GitHub Desktop','欢迎使用 探源Hub')
   .replace(/(id:"start-description",className:"welcome-text"\},)"[^"]*"/,'$1"发现开源项目，管理本机仓库，与 GitHub 同步。"')
   .replaceAll('登录后浏览器会将你重定向回 GitHub Desktop。如果浏览器询问是否允许启动 GitHub Desktop，请允许。','登录完成后，请允许浏览器打开探源Hub。')
   .replaceAll('登录后浏览器会将你重定向回 GitHub Desktop。如果浏览器请求启动 GitHub Desktop 的权限，请允许。','登录完成后，请允许浏览器打开探源Hub。')
   .replaceAll('GitHub Desktop 会发送使用情况指标，用于改进产品并辅助功能决策。','应用会发送使用情况指标，帮助 GitHub 改进产品。')
   .replace(/applicationName:\(0,[\w$]+\.mG\)\(\)/g,'applicationName:"探源Hub"')
   .replace('alt:"GitHub Desktop",width:"64"', 'alt:"探源Hub",width:"64"')
   .replace('className:"selectable-text"},s," ("','className:"selectable-text"},"基于 GitHub Desktop · ",s," ("')
   .replaceAll('添加仓库到 GitHub Desktop','添加仓库到探源Hub')
   .replaceAll('GitHub Desktop 中移除','探源Hub 中移除')
   .replaceAll('在 GitHub Desktop 中处理','在探源Hub中处理')
   .replaceAll('在 GitHub Desktop 中打开','在探源Hub中打开')
   .replaceAll('通过本教程熟悉 Git、GitHub 和 GitHub Desktop。','通过本教程熟悉 Git、GitHub 和探源Hub。')
   .replaceAll('你已掌握 GitHub Desktop 的基本用法','你已掌握探源Hub的基本用法')
   .replace('createElement("strong",null,"GitHub Desktop")," 可帮助你在本机使用 GitHub。"', 'createElement("strong",null,"探源Hub")," 可帮助你在本机使用 GitHub。"')
}

// This fork disables Desktop's stock updater in main.js. Show the active
// updater in About instead of a stale upstream error or an official beta link.
if(file==='renderer.js'){
 res=res.replace(/(id:"about",titleId:[\w$]+,onSubmit:this\.props\.onDismissed,onDismissed:this\.props\.onDismissed\},)this\.renderUpdateErrors\(\),/,'$1')
   .replace(/this\.renderUpdateDetails\(\),this\.renderUpdateButton\(\),this\.renderBetaLink\(\),([\w$]+\(\)\.createElement)\("div",\{className:"terms-and-license-container"\}/,
     '$1("p",null,"非官方中文增强版 · ",$1("button",{type:"button",className:"link-button-component",id:"hub-update",onClick:()=>{this.props.onDismissed();document.querySelector("#leoNav [data-key=system]")?.click()}},"探源Hub 更新")),$1("div",{className:"terms-and-license-container"}')
}

acorn.parse(res,{ecmaVersion:'latest'});fs.writeFileSync(out,res);console.log(file,edits.length,hit.size)
}

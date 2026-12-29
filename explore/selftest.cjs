const {app}=require('electron'),fs=require('fs'),path=require('path'),os=require('os')
const mode=process.env.LEO_ZH_CHECK,tmp=fs.mkdtempSync(path.join(os.tmpdir(),'desktop-zh-smoke-'))
app.setPath('userData',tmp)
app.on('quit',()=>{try{fs.rmSync(tmp,{recursive:true,force:true})}catch{}})
app.on('browser-window-created',(_,w)=>{w.show=()=>{};w.showInactive=()=>{}})
const sleep=n=>new Promise(r=>setTimeout(r,n))
async function wait(wc,fn){
 let text=''
 for(let i=0;i<65;i++){
 await sleep(300)
 text=await wc.executeJavaScript('document.body?.innerText||""')
 if(fn(text))return text
 }
 throw Error('未出现目标内容 '+text.slice(0,320))
}
exports.run=async(host,get)=>{
 const h=host.webContents,js=s=>h.executeJavaScript(s)
 try{
 if(mode==='repo'){
 await wait(h,x=>x.includes('添加本地仓库')&&x.includes('添加仓库'))
 await js('Array.from(document.querySelectorAll("button")).find(b=>b.innerText.trim()==="添加仓库").click()')
 const t=await wait(h,x=>x.includes('Desktop-Demo')&&x.includes('当前仓库')&&x.includes('当前分支')&&x.includes('历史记录'))
 console.log('REPO_OK',t.slice(0,350))
 }else{
 await wait(h,x=>x.includes('跳过这一步')&&x.includes('登录 GitHub.com')&&x.includes('本机仓库与同步'))
 // Exercise the actual renderer and macOS theme notifications in the isolated profile.
 if(mode==='work'){
  const {nativeTheme}=require('electron')
  const original=nativeTheme.themeSource
  try{
   for(const theme of ['light','dark']){
    nativeTheme.themeSource=theme
    let matched=false
    for(let j=0;j<30&&!matched;j++){
     await sleep(100)
     matched=await js(`document.body.classList.contains('theme-${theme}') && getComputedStyle(document.body).colorScheme==='${theme}'`)
    }
    if(!matched)throw Error('登录页未同步外观 '+theme)
   }
   console.log('APPEARANCE_OK')
  }finally{nativeTheme.themeSource=original}
 }
 const menu=require('electron').Menu.getApplicationMenu()
 const title=await js('document.querySelector("#start .welcome-title")?.textContent')
 if(app.getName()!=='探源Hub'||title!=='欢迎使用 探源Hub'||await js('document.title')!=='探源Hub'||menu?.getMenuItemById('about')?.label!=='关于 探源Hub')throw Error('产品名称检查失败 '+JSON.stringify([app.getName(),title,await js('document.title'),menu?.getMenuItemById('about')?.label]))
 console.log('BRAND_OK')
 console.log('WORK_OK')
 }
 if(mode!=='work'){
 await js('document.querySelector("#leoNav [data-key=system]").click()')
 await sleep(800)
 const inner=get().webContents;inner.setBackgroundThrottling(false);h.setBackgroundThrottling(false);console.log('PANEL_TEST')
 await wait(inner,x=>x.includes('检测网络')&&x.includes('自动更新与汉化'))
 await inner.executeJavaScript('document.querySelector("[data-nav=help]").click()')
 await wait(inner,x=>x.includes('使用方法与注意事项')&&x.includes('首次上传')&&x.includes('本地签名'))
 const filtered=await inner.executeJavaScript("(()=>{const el=document.querySelector('.guide-search');el.value='烧录';el.dispatchEvent(new Event('input'));return Array.from(document.querySelectorAll('.guide-topic:not([hidden])')).map(s=>s.innerText)})()")
 if(filtered.length!==1||!filtered[0].includes('固件中心'))throw Error('离线帮助筛选失败')
 console.log('GUIDE_OK')
 console.log('TOPIC_TEST');await js('document.querySelector("#leoNav [data-key=explore]").click()')
 await wait(inner,x=>x.includes('ESP32 专题')&&x.includes('小智 AI'))
 await inner.executeJavaScript('document.querySelector(".cardtools .primary").click()')
 await wait(inner,x=>x.includes('快速问答')&&x.includes('深度分析')&&x.includes('78/xiaozhi-esp32'))
 await inner.executeJavaScript('document.querySelector("[data-ask-mode=deep]").click()')
 await wait(inner,x=>x.includes('开始分析'))
 await inner.executeJavaScript('document.querySelector(".compose .develop").click()')
 await wait(inner,x=>x.includes('复制提示词')&&x.includes('提示词预览'))
 if(!await inner.executeJavaScript('document.querySelector("#draft").value.includes("https://github.com/78/xiaozhi-esp32")'))throw Error('交接缺少仓库地址')
 await inner.executeJavaScript('document.querySelector("#panelClose").click()')
 console.log('ASSISTANTS_OK')
 if(await inner.executeJavaScript('!!document.querySelector("[data-topic=globe]")'))throw Error('分类中仍有全站搜索')
 await inner.executeJavaScript('document.querySelector("#aiSearch").click()')
 await wait(inner,x=>x.includes('开始查找')&&x.includes('Copilot'))
 await inner.executeJavaScript('document.querySelector("#panelClose").click()')
 console.log('SEARCH_UI_OK')
 await inner.executeJavaScript('document.querySelector("[data-topic=games]").click()')
 await wait(inner,x=>x.includes('Mac 游戏 ·')&&x.includes('SuperTux')&&x.includes('Luanti')&&x.includes('通用版'))
 await inner.executeJavaScript('document.querySelector("[data-genre=模拟器]").click()')
 await wait(inner,x=>x.includes('melonDS')&&x.includes('ares')&&!x.includes('SuperTux'))
 await inner.executeJavaScript(`document.querySelector('[data-genre="AI 辅助"]').click()`)
 await wait(inner,x=>x.includes('Highrise')&&x.includes('Logic Games')&&!x.includes('melonDS'))
 await inner.executeJavaScript('document.querySelector("[data-genre=策略经营]").click()')
 await wait(inner,x=>x.includes('Warzone 2100')&&x.includes('Widelands')&&!x.includes('SuperTux'))
 await inner.executeJavaScript('document.querySelector("[data-genre=全部]").click()')
 await inner.executeJavaScript('document.querySelector(".gameCard .develop").click()')
 await wait(inner,x=>x.includes('复制提示词'))
 if(!await inner.executeJavaScript('document.querySelector("#draft").value.includes("Apple Silicon Mac ARM64")'))throw Error('游戏交接未带平台')
 await inner.executeJavaScript('document.querySelector("#panelClose").click()')
 console.log('GAMES_OK')
 await inner.executeJavaScript('document.querySelector("[data-topic=mac]").click()')
 await wait(inner,x=>x.includes('Stats 系统监视'))
 await inner.executeJavaScript('document.querySelector("#work").click()')
 await sleep(550)
 if(!await js('document.querySelector("#leoNav .selected").dataset.key==="home"'))throw Error('未能返回仓库')
 console.log('EXPLORE_OK')
 }
 app.exit(0)
 }catch(e){console.error(e.message);app.exit(1)}
}
setTimeout(()=>app.exit(1),50000)

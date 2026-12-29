async function systemPanel(){
 const box=panel(),title=node('h3','版本检查','',box),msg=node('p','读取中…','',box),stamp=node('small','','',box),actions=node('div',null,'actions',box)
 const act=(action,on)=>call('maintenance',{action,on})
 async function paint(s){
 if(!box.isConnected)return
 title.textContent='探源Hub · 基于 GitHub Desktop '+s.version+'　·　自动更新与汉化'+(s.enabled?'已开启':'已暂停')
 msg.textContent=(s.running?'检查中　':'')+(s.msg||'等待首次检查')
 stamp.textContent=[s.latest?'官方稳定版 '+s.latest:'',s.checked?'上次检查 '+date(s.checked):'',s.backup?'可回退至 '+s.backup:''].filter(Boolean).join('　·　')
 actions.replaceChildren()
 if(s.manual){btn(actions,'探源Hub发布页',()=>call('releasesPage'),'primary');return}
 if(!s.running&&!s.pending)btn(actions,'检查新版',async()=>paint(await act('check')),'primary')
 btn(actions,s.enabled?'暂停自动更新':'开启自动更新',async()=>paint(await act('switch',!s.enabled)))
 if(s.pending&&!s.running)btn(actions,'退出并安装',async()=>{if(confirm('请先完成正在进行的 Git 操作。探源Hub 将退出并切换新版，约十秒后可重新打开。'))await act('install')},'primary')
 if(s.backup&&!s.pending&&!s.running)btn(actions,'回退到上一版',async()=>{if(confirm('请先完成正在进行的 Git 操作。回退会退出探源Hub并暂停自动更新，保留你的收藏和项目。'))await act('rollback')})
 btn(actions,'官方更新说明',()=>call('notes'))
 if(s.running)setTimeout(()=>{if(box.isConnected)act('status').then(paint)},2000)
 }
 await paint(await act('status'))
 if(!box.isConnected)return
 node('p','装有 Apple 命令行工具并启用自动更新时，每 12 小时检查官方稳定版。核对开发者签名，匹配同版词典，保留增强功能并测试两个窗口。新版就绪后，用 ⌘Q 退出探源Hub即可安装。关闭窗口仍会在后台运行。','',box)
 node('small','没有对应词典、网络中断或自检失败时，继续使用当前版。保留上一版程序，可回退。','',box)
 const net=panel();node('h3','网络连接','',net);node('p','分别检查 GitHub 服务。结果只代表当前网络路径，可能经过系统代理或 VPN。','',net)
 const result=node('pre','','',net)
 btn(net,'检测网络',async()=>{result.textContent='正在连接…';result.textContent=(await act('network')).join('\n')})
}

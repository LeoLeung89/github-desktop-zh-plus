import AppKit
let app = NSApplication.shared
app.setActivationPolicy(.regular)
let fm = FileManager.default
let resources = Bundle.main.resourceURL!
let intro = NSAlert()
intro.messageText = "安装探源Hub · Apple 芯片 Mac"
intro.informativeText = """
在本机下载并验证 GitHub Desktop 4.0.1，再生成独立的中文增强版。下载约 556 MB，请预留 5 GB。不会覆盖现有应用。

非官方测试版，采用本地签名。首次启动可能改变 GitHub 登录链接的打开方式。Copilot 需另行登录，本机 AI 需另配模型。
"""
intro.addButton(withTitle:"安装到我的应用程序")
intro.addButton(withTitle:"选择其他位置…")
intro.addButton(withTitle:"取消")
app.activate(ignoringOtherApps:true)
var folder = fm.homeDirectoryForCurrentUser.appendingPathComponent("Applications")
switch intro.runModal() {
case .alertFirstButtonReturn: break
case .alertSecondButtonReturn:
 let panel = NSOpenPanel()
 panel.canChooseDirectories = true
 panel.canChooseFiles = false
 panel.canCreateDirectories = true
 guard panel.runModal() == .OK, let url = panel.url else {exit(0)}
 folder = url
default: exit(0)
}
let target = folder.appendingPathComponent("探源Hub.app")
let window = NSWindow(contentRect:NSRect(x:0,y:0,width:500,height:146),styleMask:[.titled],backing:.buffered,defer:false)
window.title = "探源Hub安装助手"
let label = NSTextField(labelWithString:"正在准备安装…")
label.frame = NSRect(x:25,y:86,width:450,height:26)
let progress = NSProgressIndicator(frame:NSRect(x:25,y:59,width:450,height:18))
progress.isIndeterminate=true
let hint = NSTextField(labelWithString:"网络较慢时可能需要几分钟。完成后将显示安装位置。")
hint.frame = NSRect(x:25,y:20,width:450,height:22)
for view in [label,progress,hint] as [NSView] {window.contentView?.addSubview(view)}
window.center()
window.makeKeyAndOrderFront(nil)
progress.startAnimation(nil)
let task=Process(),pipe=Pipe()
task.executableURL=URL(fileURLWithPath:"/bin/bash")
task.arguments=[resources.appendingPathComponent("install.sh").path,folder.path]
task.environment=["HOME":fm.homeDirectoryForCurrentUser.path,"PATH":"/usr/bin:/bin:/usr/sbin:/sbin","LANG":"en_US.UTF-8","TMPDIR":NSTemporaryDirectory()]
task.standardOutput=pipe
task.standardError=pipe
func finish(_ ok:Bool,_ text:String){
 window.orderOut(nil)
 let result=NSAlert()
 result.messageText=ok ? "探源Hub安装完成" : "安装未完成"
 result.informativeText=ok ? target.path : String(text.suffix(480))
 result.addButton(withTitle:ok ? "在访达中显示" : "关闭")
 if ok {result.addButton(withTitle:"完成")}
 if result.runModal() == .alertFirstButtonReturn && ok {NSWorkspace.shared.activateFileViewerSelecting([target])}
 app.terminate(nil)
}
DispatchQueue.global().async {
 do {
  try task.run()
  var log=""
  while true {
   let bytes=pipe.fileHandleForReading.availableData
   if bytes.isEmpty {break}
   let line=String(decoding:bytes,as:UTF8.self)
   log+=line
   if let message=line.split(separator:"\n").last(where:{$0.hasPrefix("正在")}) {DispatchQueue.main.async{label.stringValue=String(message)}}
  }
  task.waitUntilExit()
  let output=log
  DispatchQueue.main.async{finish(task.terminationStatus==0,output)}
 }catch{DispatchQueue.main.async{finish(false,error.localizedDescription)}}
}
app.run()

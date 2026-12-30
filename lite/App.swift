import SwiftUI

@MainActor final class Library: ObservableObject {
    @Published var tab = "home"
    @Published var query = ""
    @Published var term = ""
    @Published var period = "daily"
    @Published var online = [Project]()
    @Published var busy = false
    @Published var error = ""
    @Published var stars: [Project] = {
        guard let data = UserDefaults.standard.data(forKey:"favorites") else {return []}
        return (try? JSONDecoder().decode([Project].self,from:data)) ?? []
    }()
    private var job: Task<Void,Never>?
    @Published var filter="全部"
    let names = ["home":"精选项目","trending":"GitHub 热门榜","stars":"我的收藏","search":"搜索结果"].merging(Dictionary(uniqueKeysWithValues:Topics.sections.map{($0.0,$0.1)})){_,new in new}
    var results: [Project] {
        let all = Hub.catalog
        switch tab {
        case "home": return Array(all.prefix(2))+all.filter{$0.scope=="mac"}+all.filter{$0.scope=="games"}+all.dropFirst(2).filter{$0.scope != "mac" && $0.scope != "games"}
        case "stars": return stars
        case "trending": return online
        case "search":
            let local = all.filter { ([$0.title,$0.id,$0.intro]+($0.chips ?? [])).joined(separator:" ").localizedCaseInsensitiveContains(term) }
            let known = Set(local.map{$0.id.lowercased()})
            return local+online.filter{!known.contains($0.id.lowercased())}
        default: return all.filter{Topics.matches($0,tab,filter)}
        }
    }
    func saved(_ p:Project) -> Bool { stars.contains{$0.id.lowercased()==p.id.lowercased()} }
    func save(_ p:Project) {
        if saved(p) { stars.removeAll{$0.id.lowercased()==p.id.lowercased()} } else {stars.insert(p,at:0)}
        UserDefaults.standard.set(try? JSONEncoder().encode(stars),forKey:"favorites")
    }
    func show(_ dest:String) {
        let text = query.trimmingCharacters(in:.whitespacesAndNewlines)
        if dest=="search" && text.isEmpty {show("home");return}
        job?.cancel(); filter="全部"; tab=dest; busy=false; error=""; online=[]
        if dest != "search" {query=""}
        guard dest=="search" || dest=="trending" else {return}
        term=text; busy=true
        let range=period
        job=Task {
            do {
                let list = try await (dest=="search" ? Hub.search(text) : Hub.trending(range))
                guard !Task.isCancelled else {return}
                online=list
            } catch {
                guard !Task.isCancelled else {return}
                self.error=error.localizedDescription
            }
            busy=false
        }
    }
}

struct GuideSheet: View {
    @Environment(\.dismiss) private var close
    @State private var query = ""
    private let topics = Hub.guide
    var body: some View {
        VStack(alignment:.leading, spacing:14) {
            HStack {
                Text("使用方法与注意事项").font(.title2.bold())
                Spacer()
                Button("完成") { close() }.keyboardShortcut(.cancelAction)
            }
            TextField("搜索说明，例如「模型」或「收藏」", text:$query).textFieldStyle(.roundedBorder)
            let matched = topics.filter{query.isEmpty || $0.localizedCaseInsensitiveContains(query)}
            ScrollView {
                VStack(alignment:.leading,spacing:14) {
                    if topics.isEmpty {Text("缺少离线说明文件，请从项目主页重新下载安装包。")}
                    else if matched.isEmpty {Text("没有找到相关说明，请更换关键词。")}
                    ForEach(matched,id:\.self) { topic in
                        let lines = topic.components(separatedBy:"\n\n")
                        VStack(alignment:.leading,spacing:9) {
                            Label(lines[0],systemImage:lines[0]=="注意事项" ? "exclamationmark.circle" : "book.closed").font(.headline)
                            ForEach(lines.dropFirst(),id:\.self) { paragraph in
                                Text(paragraph).lineSpacing(4).textSelection(.enabled).fixedSize(horizontal:false,vertical:true)
                            }
                        }.padding(14).frame(maxWidth:.infinity,alignment:.leading)
                        .background(Color.accentColor.opacity(0.06),in:RoundedRectangle(cornerRadius:14))
                    }
                }.frame(maxWidth:.infinity,alignment:.leading)
            }.id(query)
        }.padding(22).frame(width:650,height:526)
    }
}


struct Browser: View {
    @State private var guideOpen=false
    @Environment(\.colorScheme) var scheme
    @StateObject var model = Library()
    @StateObject var chats=Conversations()
    @State private var panel:Consultation?
    @State private var comparison=[Project]()
    @State var selected:Project?
    @State var sidebar:NavigationSplitViewVisibility = .all
    var body: some View {
        NavigationSplitView(columnVisibility:$sidebar) {
            VStack(alignment:.leading,spacing:16) {
                HStack(spacing:6) {
                    if let url=Bundle.main.url(forResource:"Explore",withExtension:"icns"), let symbol=NSImage(contentsOf:url) {
                        Image(nsImage:symbol).resizable().frame(width:44,height:44)
                    }
                    VStack(alignment:.leading) {
                        Text("探源Hub").font(.title3.bold())
                        Text("轻量版").font(.caption).foregroundStyle(.secondary)
                    }
                }.padding(.horizontal,12)
                ScrollView { VStack(alignment:.leading,spacing:4) {
                    Text("发现").font(.caption.bold()).foregroundStyle(.secondary).padding(.horizontal,10)
                    row("home","square.grid.2x2.fill")
                    row("trending","chart.line.uptrend.xyaxis")
                    row("stars","bookmark.fill")
                    Text("专题").font(.caption.bold()).foregroundStyle(.secondary).padding(.horizontal,10).padding(.top,16)
                    ForEach(Topics.sections,id:\.0) { entry in row(entry.0,entry.2) }
                }.padding(.horizontal,10) }
                Button { guideOpen=true } label: {
                    Label("使用说明与注意事项",systemImage:"questionmark.circle")
                }.buttonStyle(.plain).padding(.horizontal,16).keyboardShortcut("?",modifiers:.command)
                HStack {
                    Link("项目主页",destination:URL(string:"https://github.com/LeoLeung89/github-desktop-zh-plus")!).font(.caption)
                    Spacer()
                    if let url=Bundle.main.url(forResource:"Leo-Watermark-Black",withExtension:"png"),let icon=NSImage(contentsOf:url) {
                        Watermark(icon:icon)
                    }
                }.padding(16)
            }.padding(.top,14).background(.ultraThinMaterial).navigationSplitViewColumnWidth(min:186,ideal:204,max:250)
        } detail: {
            VStack(spacing:0) {
                HStack {
                    Image(systemName:"magnifyingglass").foregroundStyle(.secondary)
                    TextField("搜索中文关键词、项目名或 GitHub 仓库地址",text:$model.query)
                        .textFieldStyle(.plain).onSubmit{model.show("search")}
                    if !model.query.isEmpty { Button {model.query="";model.show("home")} label:{Image(systemName:"xmark.circle.fill")}.buttonStyle(.plain) }
                    Button {panel=Consultation(mode:.find,projects:[],question:model.query)} label:{Label("AI 找项目",systemImage:"sparkles")}.help("描述需求，让 Copilot 筛选开源项目")
                    Button("搜索"){ model.show("search") }.buttonStyle(.borderedProminent).disabled(model.query.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty)
                }.padding(9).padding(.leading,6).background(.regularMaterial,in:RoundedRectangle(cornerRadius:17)).padding(.horizontal,24).padding(.top,14)
                HStack {
                    Text(model.names[model.tab] ?? "").font(.system(size:23,weight:.bold))
                    if Topics.sections.contains(where:{$0.0==model.tab}) { Text("\(model.results.count) 个项目").foregroundStyle(.secondary) }
                    if model.busy {ProgressView().controlSize(.small)}
                    Spacer()
                    if model.tab=="trending" {
                        Picker("周期",selection:$model.period) {
                            Text("今日").tag("daily");Text("本周").tag("weekly");Text("本月").tag("monthly")
                        }.labelsHidden().pickerStyle(.segmented).frame(width:164).onChange(of:model.period){_ in model.show("trending")}
                    }
                    if ["trending","search"].contains(model.tab) {Button{model.show(model.tab)} label:{Image(systemName:"arrow.clockwise")}.help("刷新")}
                }.padding(.horizontal,26).padding(.vertical,14)
                if !comparison.isEmpty {
                    HStack {
                        Text("对比 \(comparison.count)/3").font(.headline)
                        ForEach(comparison) { p in
                            Button(p.title+" ×") {comparison.removeAll{$0.id==p.id}}.lineLimit(1).help("移除 "+p.id)
                        }
                        Spacer()
                        Button(comparison.count==1 ? "再选一个项目":"开始对比") {panel=Consultation(mode:.compare,projects:comparison)}.buttonStyle(.borderedProminent).disabled(comparison.count<2)
                    }.padding(.horizontal,24).padding(.bottom,10)
                }
                if let options=Topics.filters[model.tab] {
                    ScrollView(.horizontal,showsIndicators:false) {
                        HStack(spacing:6) {
                            ForEach(["全部"]+options,id:\.self) { opt in
                                Button(opt){model.filter=opt}.buttonStyle(.plain)
                                    .padding(.horizontal,10).padding(.vertical,7)
                                    .foregroundColor(model.filter==opt ? .accentColor:.secondary)
                                    .background(model.filter==opt ? Color.accentColor.opacity(0.14):.clear,in:Capsule())
                            }
                        }
                    }.padding(.horizontal,24).padding(.bottom,12)
                }
                if !model.error.isEmpty {Text(model.error).foregroundStyle(.orange).padding(.bottom,10)}
                if model.tab=="search" { Text("GitHub 查询  "+Hub.keywords(model.term)).foregroundStyle(.secondary).textSelection(.enabled).lineLimit(2).padding(.bottom,8) }
                ScrollView {
                    let list = model.results
                    if list.isEmpty && !model.busy {
                        Text(model.tab=="stars" ? "点击项目上的书签，收藏到这台 Mac。" : "没有找到项目，请换个关键词或稍后重试。").padding(.top,80).foregroundStyle(.secondary)
                    }
                    LazyVGrid(columns:[GridItem(.adaptive(minimum:225),spacing:16)],spacing:16) {
                        ForEach(list.indices,id:\.self) { i in
                            tile(list[i],rank:model.tab=="trending" ? i+1 : nil).id(list[i].id)
                        }
                    }.padding(.horizontal,24).padding(.bottom,24)
                }.id(model.tab+model.term+model.period+model.filter)
            }.background(LinearGradient(colors:[Color.blue.opacity(0.11),Color.indigo.opacity(0.04),Color.clear],startPoint:.topLeading,endPoint:.bottomTrailing)).background(Color(nsColor:.windowBackgroundColor))
        }.frame(minWidth:780,minHeight:560).navigationTitle("探源Hub 轻量版")
        .sheet(isPresented:$guideOpen){GuideSheet()}
        .sheet(item:$selected){Detail(item:$0,chats:chats)}
        .sheet(item:$panel){AssistantSheet(request:$0,chats:chats)}
    }
    private func row(_ key:String,_ icon:String) -> some View {
        Button {model.show(key)} label:{
            Label {Text(model.names[key]!).foregroundColor(scheme == .dark ? .white : .primary)} icon: {Image(systemName:icon).foregroundStyle(Color.accentColor).frame(width:18)}.frame(maxWidth:.infinity,alignment:.leading)
                .padding(.horizontal,10).padding(.vertical,8).contentShape(Rectangle())
                .background(model.tab==key ? Color.accentColor.opacity(0.17) : Color.clear,in:RoundedRectangle(cornerRadius:9))
        }.buttonStyle(.plain)
    }
    private func tile(_ item:Project,rank:Int?) -> some View {
        VStack(alignment:.leading,spacing:8) {
            Button {selected=item} label:{ProjectPhoto(item:item,height:142)}
                .buttonStyle(.plain).accessibilityLabel("查看 "+item.title)
            HStack {
                if let rank {Text("#\(rank)").foregroundColor(.accentColor).bold()}
                Button(item.title){selected=item}.font(.headline).buttonStyle(.plain).lineLimit(1)
                Spacer()
                Button{model.save(item)}label:{Image(systemName:model.saved(item) ? "bookmark.fill":"bookmark")}.buttonStyle(.borderless).help(model.saved(item) ? "取消收藏":"收藏")
            }
            Text(item.id).font(.caption).foregroundStyle(.secondary).lineLimit(1)
            Text(item.desc ?? "打开 GitHub 查看详情").lineLimit(2,reservesSpace:true).font(.callout)
            HStack {
                if let stage=item.stage,item.scope=="games" {Text(stage).font(.caption.bold()).foregroundStyle(Color.accentColor)}
                if let tag=item.group ?? item.lang {Text(tag).font(.caption).foregroundStyle(.secondary).lineLimit(1)}
                if let stars=item.stars {Label(String(stars),systemImage:"star").font(.caption).foregroundStyle(.secondary)}
                Spacer()
            }
            HStack {
                let checked=comparison.contains{$0.id.lowercased()==item.id.lowercased()}
                Button(checked ? "移除":"＋对比") {
                    if checked {comparison.removeAll{$0.id.lowercased()==item.id.lowercased()}}
                    else if comparison.count<3 {comparison.append(item)}
                }.disabled(!checked && comparison.count>=3)
                Spacer()
                Button("问 Copilot"){panel=Consultation(mode:.quick,projects:[item])}
                Button("查看项目"){selected=item}
            }
        }.controlSize(.small).padding(14).background(.regularMaterial,in:RoundedRectangle(cornerRadius:18))
        .overlay(RoundedRectangle(cornerRadius:18).stroke(Color.primary.opacity(0.07)))
    }
}
struct Watermark:View {
    let icon:NSImage
    @Environment(\.colorScheme) var scheme
    var body:some View {
        Color.primary.mask(Image(nsImage:icon).resizable().scaledToFit()).drawingGroup()
            .frame(width:58,height:38).opacity(0.43).accessibilityLabel("梁粤Leo")
    }
}
struct Detail:View {
    let item:Project
    @ObservedObject var chats:Conversations
    @State private var consult:Consultation?
    var handoff:String {
        item.prompt(target,[result,chats.transcript(item.id.lowercased())].filter{!$0.isEmpty}.joined(separator:"\n"))
    }
    @Environment(\.dismiss) var dismiss
    @AppStorage("mlxFolder") var folder=""
    @State var result=""
    @State var target=""
    @State var status=""
    @State var busy=false
    @State var problem=""
    func copy(_ text:String) {
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(text,forType:.string)
        status="已复制"
    }
    func choose() {
        let panel=NSOpenPanel()
        panel.canChooseDirectories=true;panel.canChooseFiles=false
        panel.message="仅选择自己信任的模型目录。分析时将运行其中的 mlx/bin/python 并读取 model。"
        guard panel.runModal() == .OK,let base=panel.url else {return}
        guard FileManager.default.isExecutableFile(atPath:base.appendingPathComponent("mlx/bin/python").path),
              FileManager.default.fileExists(atPath:base.appendingPathComponent("model/config.json").path) else {problem="请选择同时包含 mlx/bin/python 和 model 的文件夹。";return}
        folder=base.path;problem=""
    }
    var body:some View {
        VStack(alignment:.leading,spacing:15) {
            HStack {
                Text(item.title).font(.title.bold()).lineLimit(1)
                Spacer()
                Button("关闭"){dismiss()}.keyboardShortcut(.cancelAction)
            }
            ScrollView {
                VStack(alignment:.leading,spacing:12){
                    Text(item.id).foregroundStyle(.secondary)
                    HStack {
                        Button("快速问答"){consult=Consultation(mode:.quick,projects:[item])}
                        Button("深度分析"){consult=Consultation(mode:.deep,projects:[item])}
                        if chats.sessions[item.id.lowercased()]?.isEmpty == false {Text("交接将附带本次问答").font(.caption).foregroundStyle(.secondary)}
                    }
                    ProjectPhoto(item:item,height:192).id(item.id)
                    Text(item.intro).textSelection(.enabled)
                    HStack {
                        Link("GitHub 仓库",destination:item.url)
                        Link("查看发布文件",destination:item.url.appendingPathComponent("releases"))
                        if let license=item.license { Text(license).foregroundStyle(.secondary) }
                    }
                    Divider()
                    Text("本机分析与外部问答").font(.headline)
                    Text(!folder.isEmpty ? "本机 MLX · 读取公开 README 摘要" : Hub.apple ? "Apple 系统模型 · 读取公开 README 摘要" : "本机模型未配置，可在上方直接使用 Copilot，或选择 MLX 环境。").foregroundStyle(.secondary)
                    HStack {
                        Button(busy ? "分析中…" : "本机分析"){
                            busy=true;problem=""
                            Task {
                                defer {busy=false}
                                do {result=try await Hub.analyze(item,folder:folder)} catch {problem=error.localizedDescription}
                            }
                        }.disabled(busy || (folder.isEmpty && !Hub.apple))
                        if folder.isEmpty {Button("选择模型目录"){choose()}.disabled(busy)}
                        else {Button("取消绑定"){folder="";problem=""}.disabled(busy)}
                        Button("复制分析问题"){copy(item.prompt("用中文分析项目用途、适用设备、安装条件与风险。",""))}
                        Link("网页版 Copilot",destination:URL(string:"https://github.com/copilot")!)
                    }
                    if !problem.isEmpty {Text(problem).foregroundStyle(.orange)}
                    Text("可在这里编辑本机结果或粘贴外部回答，一起交给开发助手。").font(.caption).foregroundStyle(.secondary)
                    TextEditor(text:$result).font(.body).frame(height:112).padding(6).background(.background,in:RoundedRectangle(cornerRadius:8))
                    Text("二次开发").font(.headline)
                    TextField("例如，帮我下载源码并检查 Mac 上的运行条件",text:$target).textFieldStyle(.roundedBorder)
                    DisclosureGroup("提示词预览"){Text(handoff).textSelection(.enabled).padding(8)}
                }.frame(maxWidth:.infinity,alignment:.leading)
            }
            HStack {
                Text(status).foregroundStyle(.secondary)
                Spacer()
                Button("复制给 Codex 或 WorkBuddy"){copy(handoff)}.buttonStyle(.borderedProminent)
            }
        }.padding(24).frame(width:660,height:566)
        .sheet(item:$consult){AssistantSheet(request:$0,chats:chats)}
    }
}

@main struct LiteApp: App {
    var body:some Scene {
        WindowGroup("探源Hub 轻量版"){Browser()}.defaultSize(width:1110,height:745)
    }
}

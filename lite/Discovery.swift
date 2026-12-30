import SwiftUI
import ImageIO

enum Topics {
    static let sections = [("esp","ESP32 专题","cpu"),("mac","Mac 应用","macbook"),
                           ("games","Mac 游戏","gamecontroller.fill"),("ai","AI 工具","sparkles"),
                           ("house","智能家居","house"),("media","影像工具","camera")]
    static let filters = ["games":["模拟器","AI 辅助","动作冒险","策略经营","沙盒模拟","休闲益智","音乐节奏","生存探索"],
                          "esp":["语音音频","屏幕交互","相机视觉","智能家居"]]
    static func matches(_ p:Project,_ tab:String,_ filter:String) -> Bool {
        let inTopic = p.scope == tab || (tab == "house" && p.group == "智能家居")
        return inTopic && (filter == "全部" || filter == p.group || p.chips?.contains(filter) == true)
    }
}

final class Preview: @unchecked Sendable {
    let image: CGImage
    let label: String
    init(_ image:CGImage,_ label:String) {self.image=image;self.label=label}
    private static let cache:NSCache<NSString,Preview> = {
        let c=NSCache<NSString,Preview>(); c.totalCostLimit=32*1024*1024;return c
    }()
    private static let session:URLSession = {
        let cfg=URLSessionConfiguration.ephemeral
        cfg.httpMaximumConnectionsPerHost=4
        cfg.timeoutIntervalForRequest=8
        cfg.timeoutIntervalForResource=14
        cfg.httpShouldSetCookies=false
        return URLSession(configuration:cfg)
    }()
    static func candidates(_ html:String) -> [(URL,String)] {
        func values(_ text:String,_ pattern:String)->[String] {
            let re=try! NSRegularExpression(pattern:pattern,options:.caseInsensitive)
            return re.matches(in:text,range:NSRange(text.startIndex...,in:text)).compactMap { m in
                Range(m.range(at:1),in:text).map{String(text[$0]).replacingOccurrences(of:"&amp;",with:"&")}
            }
        }
        func allowed(_ s:String)->URL? {
            guard let url=URL(string:s,relativeTo:URL(string:"https://github.com"))?.absoluteURL,
                  url.scheme=="https",let host=url.host,url.user==nil,url.password==nil,url.port==nil,
                  host=="github.com" || host.hasSuffix(".githubusercontent.com") || host=="opengraph.githubassets.com"
            else {return nil}
            return url
        }
        let article=html.components(separatedBy:"<article").dropFirst().first?.components(separatedBy:"</article>").first ?? ""
        let tags=values(article,#"(<img\b[^>]{1,8192}>)"#)
        var links=[(URL,String)]()
        for tag in tags where tag.range(of:#"badge|shields\.io|logo|icon|avatar|\.svg|sponsor|workflow|counter|emoji|visitor|build.status"#,options:[.caseInsensitive,.regularExpression]) == nil {
            guard let path=values(tag,#"\ssrc="([^"]+)""#).first,let url=allowed(path) else {continue}
            links.append((url,"项目介绍图"))
            if links.count==2 {break}
        }
        if let path=values(html,#"<meta\s+property="og:image"\s+content="([^"]+)""#).first,let url=allowed(path) {
            links.append((url,"仓库封面"))
        }
        return links
    }
    private static func fetch(_ url:URL,limit:Int) async throws -> Data {
        try Task.checkCancellation()
        let (bytes,response)=try await session.bytes(from:url)
        guard (response as? HTTPURLResponse)?.statusCode==200,response.expectedContentLength<=limit else {
            bytes.task.cancel();throw URLError(.badServerResponse)
        }
        var data=Data()
        for try await byte in bytes {
            data.append(byte)
            if data.count>limit {bytes.task.cancel();throw URLError(.dataLengthExceedsMaximum)}
        }
        return data
    }
    static func load(_ project:Project) async -> Preview? {
        guard Hub.valid(project.id) else {return nil}
        let key=project.id.lowercased() as NSString
        if let hit=cache.object(forKey:key) {return hit}
        let known=Hub.catalog.first{$0.id.caseInsensitiveCompare(project.id) == .orderedSame}
        func first(_ links:[(URL,String)]) async ->Preview? {
            for (url,label) in links {
                guard !Task.isCancelled else {return nil}
                guard let data=try? await fetch(url,limit:7_000_000),
                      let source=CGImageSourceCreateWithData(data as CFData,nil),
                      let image=CGImageSourceCreateThumbnailAtIndex(source,0,[
                        kCGImageSourceCreateThumbnailFromImageAlways:true,
                        kCGImageSourceCreateThumbnailWithTransform:true,
                        kCGImageSourceThumbnailMaxPixelSize:960] as CFDictionary),
                      image.width>=150,image.height>=80 else {continue}
                let result=Preview(image,label)
                cache.setObject(result,forKey:key,cost:image.bytesPerRow*image.height)
                return result
            }
            return nil
        }
        if let known,let result=await first((known.photos ?? []).prefix(2).compactMap { s in
            guard let url=URL(string:s),url.scheme=="https" else{return nil}
            return (url,known.kind ?? "项目介绍图")
        }) {return result}
        if let data=try? await fetch(project.url,limit:3_500_000),
           let result=await first(candidates(String(decoding:data,as:UTF8.self))) {return result}
        return await first([(URL(string:"https://opengraph.githubassets.com/1/"+project.id)!,"仓库封面")])
    }
}

struct ProjectPhoto:View {
    let item:Project
    let height:CGFloat
    @State private var preview:Preview?
    @State private var finished=false
    var body:some View {
        ZStack {
            LinearGradient(colors:[Color.blue.opacity(0.16),Color.indigo.opacity(0.07)],startPoint:.topLeading,endPoint:.bottomTrailing)
            if let preview {
                Image(decorative:preview.image,scale:1).resizable().scaledToFit()
            } else {
                VStack(spacing:7) {
                    if finished {Image(systemName:"photo").font(.title2);Text("暂无预览图").font(.caption)}
                    else {ProgressView().controlSize(.small)}
                }.foregroundStyle(.secondary)
            }
        }.frame(maxWidth:.infinity).frame(height:height)
        .overlay(alignment:.bottomLeading) {
            if let preview {Text(preview.label).font(.caption2.bold()).foregroundStyle(.white).padding(5).background(.black.opacity(0.64),in:RoundedRectangle(cornerRadius:6)).padding(7)}
        }.clipShape(RoundedRectangle(cornerRadius:12))
        .task(id:item.id) {
            finished=false;preview=nil
            let value=await Preview.load(item)
            if !Task.isCancelled {preview=value;finished=true}
        }
    }
}

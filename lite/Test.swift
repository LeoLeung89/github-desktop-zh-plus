import SwiftUI
@main struct Check {
 @MainActor static func main() async throws {
    precondition(Hub.guide.count>=7 && Hub.guide.contains{$0.contains("注意事项")} && Hub.guide.contains{$0.contains("小智")})
    print("GUIDE_OK")
    let all=Hub.catalog
    print("catalog",all.count)
    precondition(all.count>=28 && all.allSatisfy{Hub.valid($0.id)})
    precondition(!Hub.valid("a/..") && Hub.keywords("截图")=="screenshot")
    precondition(Hub.keywords("ESP32 摄像头")=="ESP32 camera")
    let first=all.first{$0.id=="78/xiaozhi-esp32"}!
    let prompt=first.prompt("任务测试","分析测试")
    precondition(prompt.contains("https://github.com/78/xiaozhi-esp32") && prompt.contains("任务测试") && prompt.contains("分析测试"))
    precondition(Set(all.map{$0.id.lowercased()}).count==all.count)
    for (tab,name,_) in Topics.sections {
        for filter in ["全部"]+(Topics.filters[tab] ?? []) {
            let list=all.filter{Topics.matches($0,tab,filter)}
            print(name,filter,list.count)
            precondition(!list.isEmpty)
        }
    }
    let tags=Preview.candidates(#"<article><img src="https://github.com.example.org/bad.jpg"><img src="https://raw.githubusercontent.com/org/app/main/logo.png"><img src="https://raw.githubusercontent.com/org/app/main/view.png"></article><meta property="og:image" content="https://opengraph.githubassets.com/1/org/app">"#)
    precondition(tags.count==2 && tags[0].0.lastPathComponent=="view.png" && tags[1].1=="仓库封面")
    let terms=try Research.terms(" xiaozhi-esp32 ")
    precondition(terms=="xiaozhi-esp32" && (try? Research.terms("https://example.com"))==nil)
    precondition(Inquiry.allCases.count==4 && Hub.guide.contains{$0.contains("AI 找项目")})
    precondition(CopilotEngine.hash(Data("abc".utf8))=="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
    precondition(CopilotEngine.enhancedAt(Bundle.main.bundleURL)==nil)
    print("LOCAL_OK")
    if CommandLine.arguments.contains("--online") {
        for range in ["daily","weekly","monthly"] {
            let rows=try await Hub.trending(range)
            print(range,rows.count,rows[0].id)
            let found=await withTaskGroup(of:Bool.self,returning:Int.self){group in
                for p in rows.prefix(range=="daily" ? 6:2) {
                    group.addTask {
                        let photo=await Preview.load(p)
                        print(p.id,photo?.label ?? "no image")
                        return photo != nil
                    }
                }
                var count=0
                for await ok in group {if ok {count+=1}}
                return count
            }
            print("PREVIEWS",range,found)
            precondition(found>0)
        }
        let hits=try await Hub.search("截图")
        precondition(!hits.isEmpty)
        print("SEARCH_OK",hits.count)
        let direct=try await Hub.search(first.url.absoluteString)
        precondition(direct.first?.id==first.id)
        print("URL_OK")
    }
    if let path=ProcessInfo.processInfo.environment["LITE_TEST_MLX"] {
        let out=try await Hub.analyze(first,folder:path)
        print("AI",out.prefix(310))
        precondition(!out.isEmpty && first.prompt("测试",out).contains(out))
        print("HANDOFF_OK")
    }
 }
}

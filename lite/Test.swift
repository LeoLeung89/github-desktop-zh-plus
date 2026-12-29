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
    print("LOCAL_OK")
    if CommandLine.arguments.contains("--online") {
        for range in ["daily","weekly","monthly"] {
            let rows=try await Hub.trending(range)
            print(range,rows.count,rows[0].id)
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

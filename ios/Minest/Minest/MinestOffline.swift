import Foundation
import Network
import UIKit
import WebKit

// MARK: - Minest offline · V1 (2026-11-29, DOCS/offline-v1.md)
//
// The app's page loads from file:// and used to fetch nearly everything else from minest-app.vercel.app, so without a
// network most of Minest failed. The site's files now come through the app's own origin, minest://app/, served by
// MinestSchemeHandler:
//
//   1. a file in the app bundle                       → from the bundle
//   2. text (html / js / css / json)                  → network first when online (updates keep coming), else the store
//      anything else (images, models, audio, wasm…)   → the store first, else the network
//   3. whatever came from the network is kept in Application Support/MinestOffline/site, so a page opened once online
//      works offline afterwards; offline and never stored → 404.
//
// Text is served with "https://minest-app.vercel.app/" rewritten to "minest://app/" (not /api/…), so the page's own
// "if file: load it from Vercel" branches and its absolute URLs all land back on this handler.
//
// The app's page itself STAYS on file:// (2026-11-30): its storage could not move — on the user's Duo its localStorage
// is ~2.7M characters (the knowledge base alone ~4.9 MB), over the 5 MB a new origin gets, and the move aborted with
// "The quota has been exceeded." Instead copy_offline_core.sh rewrites the site URLs in the bundled pages to
// minest://app/ at build time, so the page's data never moves and only its files go through the cache.
// The pages the app opens on their own (openPage: worlds, Living Knowledge…) do live on minest://app. Their data — the
// Vercel origin as a first party, a few small keys and databases — moves once, the first time one opens, through
// minest://app/__offline/migrate.html. Nothing is deleted from the old origin; if anything looks wrong those pages keep
// opening from https (MinestOffline.disable).

enum MinestOffline {
    static let scheme = "minest"
    static let host = "app"
    static let site = URL(string: "https://minest-app.vercel.app/")!

    // v2: v1 moved the app's page too and was abandoned on the Duo (quota); its flags are left alone
    private static let disabledKey = "minest.offline.disabled.v2"     // set when the pages' data could not move safely
    private static let migratedKey = "minest.offline.migrated.v2"

    /// false once moving the opened pages' data was abandoned: they keep opening from https
    static var enabled: Bool { !UserDefaults.standard.bool(forKey: disabledKey) }
    static var migrated: Bool { UserDefaults.standard.bool(forKey: migratedKey) }

    static func disable(reason: String) {
        print("⚠️ [MinestOffline] opened pages stay on https — \(reason)")
        UserDefaults.standard.set(true, forKey: disabledKey)
        UserDefaults.standard.set(reason, forKey: disabledKey + ".reason")
    }
    static func markMigrated() { UserDefaults.standard.set(true, forKey: migratedKey) }

    static var storeRoot: URL {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        return base.appendingPathComponent("MinestOffline", isDirectory: true)
    }
    static var siteStore: URL { storeRoot.appendingPathComponent("site", isDirectory: true) }
    static var migrationDir: URL { storeRoot.appendingPathComponent("migration", isDirectory: true) }

    /// The URL the app opens for a page bundled with it (iphone18.0.html, ipad.html…): always the file itself — its
    /// data stays on file:// and its site files reach minest://app through the build-time rewrite.
    static func startURL(forBundledPage file: URL) -> URL { file }

    /// What the full-screen page sheet (openPage) loads for a site page: the https page while offline mode is off, the
    /// page on minest://app once its data moved, else the migration page that moves it and then opens the page.
    static func sheetURL(for url: URL) -> URL {
        guard enabled, url.host == site.host, !url.path.hasPrefix("/api/") else { return url }
        if migrated { return local(url) }
        var next = url.path
        while next.hasPrefix("/") { next.removeFirst() }
        if let q = url.query { next += "?" + q }
        if let f = url.fragment { next += "#" + f }
        var c = URLComponents(string: "\(scheme)://\(host)/__offline/migrate.html")!
        c.queryItems = [URLQueryItem(name: "next", value: next)]
        return c.url ?? url
    }

    /// minest://app/x → https://minest-app.vercel.app/x (the bundled page's rewritten URLs, handed to the app)
    static func https(_ url: URL) -> URL {
        guard url.scheme == scheme, url.host == host else { return url }
        var c = URLComponents(url: url, resolvingAgainstBaseURL: false)!
        c.scheme = "https"; c.host = site.host; c.port = nil
        return c.url ?? url
    }

    /// A Vercel page URL as the app's own (for the full-screen page sheet); unchanged when offline mode is off.
    static func local(_ url: URL) -> URL {
        guard enabled, migrated, url.host == site.host, !url.path.hasPrefix("/api/") else { return url }
        var c = URLComponents(url: url, resolvingAgainstBaseURL: false)!
        c.scheme = scheme; c.host = host; c.port = nil
        return c.url ?? url
    }
}

// MARK: - Network state

final class MinestNetState {
    static let shared = MinestNetState()
    private let monitor = NWPathMonitor()
    private(set) var online = true
    private init() {
        monitor.pathUpdateHandler = { [weak self] path in self?.online = (path.status == .satisfied) }
        monitor.start(queue: DispatchQueue(label: "minest.offline.net"))
    }
}

// MARK: - The scheme handler

final class MinestSchemeHandler: NSObject, WKURLSchemeHandler {
    static let shared = MinestSchemeHandler()

    private var live = Set<ObjectIdentifier>()          // tasks WebKit has not stopped (main thread only)
    private let session: URLSession = {
        let c = URLSessionConfiguration.default
        c.requestCachePolicy = .reloadIgnoringLocalCacheData   // our store is the cache
        c.timeoutIntervalForRequest = 12
        c.waitsForConnectivity = false
        return URLSession(configuration: c)
    }()
    private let io = DispatchQueue(label: "minest.offline.io", qos: .userInitiated, attributes: .concurrent)

    private static let mime: [String: String] = [
        "html": "text/html; charset=utf-8", "htm": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8",
        "mjs": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "json": "application/json; charset=utf-8",
        "svg": "image/svg+xml", "txt": "text/plain; charset=utf-8", "md": "text/plain; charset=utf-8", "csv": "text/csv; charset=utf-8",
        "xml": "application/xml", "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "gif": "image/gif",
        "webp": "image/webp", "avif": "image/avif", "ico": "image/x-icon", "glb": "model/gltf-binary",
        "gltf": "model/gltf+json", "bin": "application/octet-stream", "ktx2": "image/ktx2", "hdr": "application/octet-stream",
        "wasm": "application/wasm", "mp3": "audio/mpeg", "wav": "audio/wav", "ogg": "audio/ogg", "m4a": "audio/mp4",
        "mp4": "video/mp4", "webm": "video/webm", "woff": "font/woff", "woff2": "font/woff2", "ttf": "font/ttf",
        "otf": "font/otf", "pdf": "application/pdf", "usdz": "model/vnd.usdz+zip",
    ]
    private static let textExt: Set<String> = ["html", "htm", "js", "mjs", "css", "json", "svg", "txt", "md", "csv", "xml"]
    private static let rewriteExt: Set<String> = ["html", "htm", "js", "mjs", "css", "json"]

    // MARK: WKURLSchemeHandler

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        live.insert(ObjectIdentifier(task))
        guard let url = task.request.url, let path = Self.path(of: url) else {
            return respond(task, status: 400, data: Data("bad path".utf8), ext: "txt", request: task.request)
        }
        if path.hasPrefix("__offline/") { return special(path, url: url, task: task) }
        let method = (task.request.httpMethod ?? "GET").uppercased()
        guard method == "GET" || method == "HEAD" else {
            return respond(task, status: 405, data: Data(), ext: "txt", request: task.request)
        }
        let ext = (path as NSString).pathExtension.lowercased()
        io.async { [weak self] in
            guard let self = self else { return }
            if let data = self.bundled(path) {
                return self.respond(task, status: 200, data: data, ext: ext, request: task.request)
            }
            let stored = self.storeURL(path)
            let isText = Self.textExt.contains(ext) || ext.isEmpty
            let online = MinestNetState.shared.online
            if !isText, let data = try? Data(contentsOf: stored) {   // binary: the store first
                return self.respond(task, status: 200, data: data, ext: ext, request: task.request)
            }
            guard online else {
                if let data = try? Data(contentsOf: stored) { return self.respond(task, status: 200, data: data, ext: ext, request: task.request) }
                return self.respond(task, status: 404, data: Data("offline: not downloaded".utf8), ext: "txt", request: task.request)
            }
            self.fetch(path: path, query: url.query, ext: ext, task: task, fallback: stored)
        }
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {
        live.remove(ObjectIdentifier(task))
    }

    // MARK: Sources

    /// "a/b/c.js" from minest://app/a/b/c.js; nil for anything that climbs out
    static func path(of url: URL) -> String? {
        var p = url.path
        while p.hasPrefix("/") { p.removeFirst() }
        if p.isEmpty { p = "index.html" }
        if p.hasSuffix("/") { p += "index.html" }
        let parts = p.split(separator: "/", omittingEmptySubsequences: true)
        if parts.contains(where: { $0 == ".." || $0 == "." }) { return nil }
        return parts.joined(separator: "/")
    }

    private func bundled(_ path: String) -> Data? {
        guard let root = Bundle.main.resourceURL else { return nil }
        var candidates = [root.appendingPathComponent(path)]
        // vendor/ is flattened into the bundle root by Xcode's synchronized folder
        if path.hasPrefix("vendor/") { candidates.append(root.appendingPathComponent((path as NSString).lastPathComponent)) }
        for u in candidates {
            var dir: ObjCBool = false
            if FileManager.default.fileExists(atPath: u.path, isDirectory: &dir), !dir.boolValue, let d = try? Data(contentsOf: u) { return d }
        }
        return nil
    }

    private func storeURL(_ path: String) -> URL { MinestOffline.siteStore.appendingPathComponent(path) }

    private func fetch(path: String, query: String?, ext: String, task: WKURLSchemeTask, fallback stored: URL) {
        var c = URLComponents(url: MinestOffline.site.appendingPathComponent(path), resolvingAgainstBaseURL: false)!
        c.percentEncodedQuery = query
        guard let remote = c.url else { return respond(task, status: 400, data: Data(), ext: "txt", request: task.request) }
        var req = URLRequest(url: remote)
        req.timeoutInterval = Self.textExt.contains(ext) ? 8 : 30
        session.dataTask(with: req) { [weak self] data, response, _ in
            guard let self = self else { return }
            let code = (response as? HTTPURLResponse)?.statusCode ?? 0
            if code == 200, let data = data {
                self.keep(data, at: stored)
                return self.respond(task, status: 200, data: data, ext: ext, request: task.request)
            }
            if let old = try? Data(contentsOf: stored) {      // the network failed: what was kept last time
                return self.respond(task, status: 200, data: old, ext: ext, request: task.request)
            }
            self.respond(task, status: code == 0 ? 404 : code, data: data ?? Data(), ext: ext, request: task.request)
        }.resume()
    }

    private func keep(_ data: Data, at url: URL) {
        do {
            try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
            try data.write(to: url, options: .atomic)
            var root = MinestOffline.storeRoot
            var v = URLResourceValues(); v.isExcludedFromBackup = true
            try? root.setResourceValues(v)      // a cache of the site, not the user's data: no iCloud backup
        } catch {
            print("⚠️ [MinestOffline] could not keep \(url.lastPathComponent): \(error.localizedDescription)")
        }
    }

    // MARK: Answering

    private func respond(_ task: WKURLSchemeTask, status: Int, data: Data, ext: String, request: URLRequest) {
        var body = data
        if Self.rewriteExt.contains(ext) { body = Self.rewrite(body) }
        var headers: [String: String] = [
            "Content-Type": Self.mime[ext] ?? "application/octet-stream",
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "no-cache",
            "Accept-Ranges": "bytes",
        ]
        var code = status
        // audio / video ask for byte ranges
        if status == 200, let range = request.value(forHTTPHeaderField: "Range"), let r = Self.byteRange(range, count: body.count) {
            headers["Content-Range"] = "bytes \(r.lowerBound)-\(r.upperBound - 1)/\(body.count)"
            body = body.subdata(in: r)
            code = 206
        }
        headers["Content-Length"] = String(body.count)
        let isHead = (request.httpMethod ?? "GET").uppercased() == "HEAD"
        DispatchQueue.main.async { [weak self] in
            guard let self = self, self.live.contains(ObjectIdentifier(task)), let url = task.request.url else { return }
            let res = HTTPURLResponse(url: url, statusCode: code, httpVersion: "HTTP/1.1", headerFields: headers)!
            task.didReceive(res)
            if !isHead { task.didReceive(body) }
            task.didFinish()
            self.live.remove(ObjectIdentifier(task))
        }
    }

    static func byteRange(_ header: String, count: Int) -> Range<Int>? {
        guard count > 0, header.hasPrefix("bytes=") else { return nil }
        let spec = header.dropFirst(6).split(separator: ",").first.map(String.init) ?? ""
        let ends = spec.split(separator: "-", omittingEmptySubsequences: false).map { String($0).trimmingCharacters(in: .whitespaces) }
        guard ends.count == 2 else { return nil }
        var lo: Int, hi: Int
        if ends[0].isEmpty {                       // the last N bytes
            guard let n = Int(ends[1]), n > 0 else { return nil }
            lo = max(0, count - n); hi = count - 1
        } else {
            guard let a = Int(ends[0]) else { return nil }
            lo = a; hi = Int(ends[1]) ?? (count - 1)
        }
        hi = min(hi, count - 1)
        guard lo >= 0, lo <= hi else { return nil }
        return lo..<(hi + 1)
    }

    private static let vercel = try! NSRegularExpression(pattern: #"https://minest-app\.vercel\.app(?=/(?!api/)|["'`])"#)
    /// https://minest-app.vercel.app/… (not /api/…) → minest://app/…, in text the page reads
    static func rewrite(_ data: Data) -> Data {
        guard data.range(of: Data("minest-app.vercel.app".utf8)) != nil, let s = String(data: data, encoding: .utf8) else { return data }
        let out = vercel.stringByReplacingMatches(in: s, range: NSRange(s.startIndex..., in: s), withTemplate: "minest://app")
        return Data(out.utf8)
    }

    // MARK: The migration endpoints (minest://app/__offline/…)

    private func q2(_ task: WKURLSchemeTask, _ body: @escaping () -> Data) {
        io.asyncAfter(deadline: .now() + 0.15) { [weak self] in   // a moment, so a start just asked for shows as running
            self?.respond(task, status: 200, data: body(), ext: "txt", request: task.request)
        }
    }

    private func special(_ path: String, url: URL, task: WKURLSchemeTask) {
        switch path {
        case "__offline/migrate.html":
            respond(task, status: 200, data: Data(MinestOfflineMigration.page.utf8), ext: "html", request: task.request)
        case "__offline/export-site.json":   // the only data that moves (v2): the app page's file:// stays where it is
            MinestOfflineMigration.shared.export(.site) { [weak self] data in
                // as "txt": text the handler serves as json gets its site URLs rewritten, and saved data must move as it is
                self?.respond(task, status: 200, data: data, ext: "txt", request: task.request)
            }
        case "__offline/status":   // for the 离线内容 sheet: what is in the app, what is downloaded
            io.async { [weak self] in
                self?.respond(task, status: 200, data: MinestOfflineStore.status(), ext: "json", request: task.request)
            }
        case "__offline/clear":    // ?pack=<name> removes that pack's downloads; ?pack=all the whole store
            let pack = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "pack" })?.value ?? ""
            io.async { [weak self] in
                let removed = MinestOfflineStore.clear(pack: pack)
                self?.respond(task, status: 200, data: Data("{\"removed\":\(removed)}".utf8), ext: "json", request: task.request)
            }
        case "__offline/download":   // ?packs=a,b — the app downloads them, one after another (MinestOfflineDownloader)
            let packs = (URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "packs" })?.value ?? "")
                .split(separator: ",").map(String.init)
            MinestOfflineDownloader.shared.start(packs)
            q2(task) { MinestOfflineDownloader.shared.progress() }
        case "__offline/stop":
            MinestOfflineDownloader.shared.stop()
            q2(task) { MinestOfflineDownloader.shared.progress() }
        case "__offline/progress":
            q2(task) { MinestOfflineDownloader.shared.progress() }
        case "__offline/done":
            MinestOffline.markMigrated()
            respond(task, status: 200, data: Data("ok".utf8), ext: "txt", request: task.request)
        case "__offline/failed":
            let reason = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "reason" })?.value ?? "unknown"
            // only before the data moved: afterwards the pages stay on minest://app (the https copy is older). The app's
            // own page is on file:// and is not affected.
            if !MinestOffline.migrated { MinestOffline.disable(reason: reason) }
            respond(task, status: 200, data: Data("ok".utf8), ext: "txt", request: task.request)
        default:
            respond(task, status: 404, data: Data(), ext: "txt", request: task.request)
        }
    }
}

// MARK: - What is downloaded (the 离线内容 sheet)

enum MinestOfflineStore {
    /// the manifest (tools/offline/build_manifest.py): in the app (core pack), else as downloaded
    static func manifest() -> [String: Any]? {
        let candidates = [Bundle.main.resourceURL?.appendingPathComponent("offline-manifest.json"),
                          MinestOffline.siteStore.appendingPathComponent("offline-manifest.json")]
        for case let u? in candidates {
            if let d = try? Data(contentsOf: u), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] { return o }
        }
        return nil
    }

    private static func packPaths(_ m: [String: Any]?, _ name: String) -> [String] {
        guard let packs = m?["packs"] as? [String: Any], let p = packs[name] as? [String: Any], let files = p["files"] as? [[Any]] else { return [] }
        return files.compactMap { $0.first as? String }
    }

    static func packFiles(_ m: [String: Any]?, _ name: String) -> [(path: String, size: Int)] {
        guard let packs = m?["packs"] as? [String: Any], let p = packs[name] as? [String: Any], let files = p["files"] as? [[Any]] else { return [] }
        return files.compactMap { f in
            guard let path = f.first as? String else { return nil }
            return (path, (f.count > 1 ? (f[1] as? NSNumber)?.intValue : nil) ?? 0)
        }
    }

    /// { online, storeBytes, stored: { path: bytes }, bundled: [manifest paths the app carries] }
    static func status() -> Data {
        var stored: [String: Int] = [:], total = 0
        let root = MinestOffline.siteStore
        if let e = FileManager.default.enumerator(at: root, includingPropertiesForKeys: [.fileSizeKey, .isRegularFileKey]) {
            for case let u as URL in e {
                guard let v = try? u.resourceValues(forKeys: [.fileSizeKey, .isRegularFileKey]), v.isRegularFile == true else { continue }
                let rel = String(u.standardizedFileURL.path.dropFirst(root.standardizedFileURL.path.count)).trimmingCharacters(in: CharacterSet(charactersIn: "/"))
                stored[rel] = v.fileSize ?? 0; total += v.fileSize ?? 0
            }
        }
        var bundled: [String] = []
        let m = manifest()
        if let res = Bundle.main.resourceURL, let packs = m?["packs"] as? [String: Any] {
            for name in packs.keys {
                for p in packPaths(m, name) where FileManager.default.fileExists(atPath: res.appendingPathComponent(p).path) { bundled.append(p) }
            }
        }
        let out: [String: Any] = ["online": MinestNetState.shared.online, "storeBytes": total, "stored": stored, "bundled": bundled]
        return (try? JSONSerialization.data(withJSONObject: out)) ?? Data("{}".utf8)
    }

    /// removes downloads (never the app's own files): one pack's, or everything with "all"; returns how many files
    static func clear(pack: String) -> Int {
        let root = MinestOffline.siteStore, fm = FileManager.default
        if pack == "all" {
            let n = (fm.enumerator(atPath: root.path)?.allObjects.count) ?? 0
            try? fm.removeItem(at: root)
            return n
        }
        var n = 0
        for p in packPaths(manifest(), pack) where (try? fm.removeItem(at: root.appendingPathComponent(p))) != nil { n += 1 }
        return n
    }
}


// MARK: - Downloading packs (the 离线内容 sheet)

/// The page used to download a pack itself: it asked minest://app for each file, four at a time, read every one whole
/// into its own memory and had no time limit — on the Duo the downloads stalled ("总是卡住，不能下载完成", 2026-11-30).
/// Now the app downloads straight to disk (URLSessionDownloadTask, four at a time, three tries a file), keeps going when
/// the sheet closes or the page reloads, and the page only starts, stops and reads the progress
/// (minest://app/__offline/download?packs=a,b · /__offline/stop · /__offline/progress).
final class MinestOfflineDownloader {
    static let shared = MinestOfflineDownloader()
    private let q = DispatchQueue(label: "minest.offline.download")
    private let session: URLSession = {
        let c = URLSessionConfiguration.default
        c.requestCachePolicy = .reloadIgnoringLocalCacheData
        c.timeoutIntervalForRequest = 45            // no data for 45 s: that try failed
        c.timeoutIntervalForResource = 20 * 60
        c.waitsForConnectivity = false
        c.httpMaximumConnectionsPerHost = 4
        return URLSession(configuration: c)
    }()
    private var queue: [String] = [], current: String?
    private var todo: [(path: String, size: Int)] = []
    private var total = 0, done = 0, failed = 0, active = 0, run = 0
    private var running = false, stopped = false, offline = false
    private var tasks: [Int: URLSessionTask] = [:], nextId = 0
    private var last: [String: Any] = [:]           // how the last download ended, for the page's notice
    private var log: [[String: Any]] = []           // every pack of this run and the files it missed, kept in
                                                    // MinestOffline/download-log.json (read off the device when it stalls)
    private var misses: [String] = []

    func start(_ names: [String]) {
        q.async {
            let m = MinestOfflineStore.manifest(), packs = (m?["packs"] as? [String: Any]) ?? [:]
            let wanted = names.filter { packs[$0] != nil && $0 != "core" }
            if self.running {
                for n in wanted where n != self.current && !self.queue.contains(n) { self.queue.append(n) }
                return
            }
            guard !wanted.isEmpty else { return }
            self.queue = wanted; self.running = true; self.stopped = false; self.offline = false; self.run += 1
            self.last = [:]; self.log = []; self.misses = []
            self.note(["started": wanted, "at": Date().timeIntervalSince1970])
            self.nextPack()
        }
    }

    func stop() {
        q.async {
            guard self.running else { return }
            self.stopped = true; self.queue = []; self.todo = []
            self.tasks.values.forEach { $0.cancel() }
            self.endIfIdle()
        }
    }

    /// { running, pack, queue, total, done, failed, last: { pack, failed, stopped, offline, run } }
    func progress() -> Data {
        let o: [String: Any] = q.sync {
            ["running": running, "pack": current ?? NSNull(), "queue": queue, "total": total, "done": done, "failed": failed, "run": run, "last": last]
        }
        return (try? JSONSerialization.data(withJSONObject: o)) ?? Data("{}".utf8)
    }

    // all below on q
    private func nextPack() {
        guard !stopped, !queue.isEmpty else { return finish() }
        let name = queue.removeFirst()
        current = name
        let res = Bundle.main.resourceURL, fm = FileManager.default
        todo = MinestOfflineStore.packFiles(MinestOfflineStore.manifest(), name).filter { f in
            if let r = res, fm.fileExists(atPath: r.appendingPathComponent(f.path).path) { return false }
            return !fm.fileExists(atPath: MinestOffline.siteStore.appendingPathComponent(f.path).path)
        }
        total = todo.reduce(0) { $0 + $1.size }; done = 0; failed = 0; misses = []
        if todo.isEmpty { last = ["pack": name, "failed": 0, "stopped": false, "offline": false, "run": run]; note(["pack": name, "files": 0, "failed": 0, "already": true]); return nextPack() }
        for _ in 0..<4 { pump() }
    }

    private func pump() {
        guard !stopped else { return endIfIdle() }
        if !MinestNetState.shared.online { offline = true; stopped = true; tasks.values.forEach { $0.cancel() }; return endIfIdle() }
        guard !todo.isEmpty else { return endIfIdle() }
        let f = todo.removeFirst()
        active += 1
        get(f, tries: 3)
    }

    private func get(_ f: (path: String, size: Int), tries: Int) {
        var c = URLComponents(url: MinestOffline.site, resolvingAgainstBaseURL: false)!
        c.percentEncodedPath = "/" + f.path.split(separator: "/").map { String($0).addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? String($0) }.joined(separator: "/")
        guard let url = c.url else { failed += 1; active -= 1; return pump() }
        let id = nextId; nextId += 1
        let dest = MinestOffline.siteStore.appendingPathComponent(f.path)
        let t = session.downloadTask(with: url) { [weak self] tmp, response, error in
            // the temporary file is gone once this returns: move it now
            var ok = false
            let code = (response as? HTTPURLResponse)?.statusCode ?? 0
            if code == 200, let tmp = tmp {
                let fm = FileManager.default
                do {
                    try fm.createDirectory(at: dest.deletingLastPathComponent(), withIntermediateDirectories: true)
                    if fm.fileExists(atPath: dest.path) { try fm.removeItem(at: dest) }
                    try fm.moveItem(at: tmp, to: dest)
                    var root = MinestOffline.storeRoot, v = URLResourceValues(); v.isExcludedFromBackup = true
                    try? root.setResourceValues(v)
                    ok = true
                } catch { print("⚠️ [MinestOffline] could not keep \(f.path): \(error.localizedDescription)") }
            }
            guard let self = self else { return }
            self.q.async {
                self.tasks[id] = nil
                if ok { self.done += f.size; self.active -= 1; return self.pump() }
                let cancelled = (error as NSError?)?.code == NSURLErrorCancelled
                if !self.stopped && !cancelled && tries > 1 && code != 404 && code != 403 {
                    self.q.asyncAfter(deadline: .now() + 1.5) { self.get(f, tries: tries - 1) }
                    return
                }
                if !cancelled { self.failed += 1; self.misses.append("\(f.path) · \(code == 0 ? ((error as NSError?).map { "\($0.domain) \($0.code)" } ?? "no response") : "HTTP \(code)")") }
                self.active -= 1; self.pump()
            }
        }
        tasks[id] = t
        t.resume()
    }

    private func endIfIdle() {
        guard running, active == 0, stopped || todo.isEmpty else { return }
        if let name = current {
            last = ["pack": name, "failed": failed, "stopped": stopped && !offline, "offline": offline, "run": run]
            note(["pack": name, "files": total, "failed": failed, "stopped": stopped, "offline": offline, "missed": Array(misses.prefix(40))])
        }
        if stopped { return finish() }
        nextPack()   // a pack that came back short does not stop "下载全部": the others still download
    }

    private func note(_ o: [String: Any]) {
        log.append(o)
        if let d = try? JSONSerialization.data(withJSONObject: log, options: [.prettyPrinted]) {
            try? FileManager.default.createDirectory(at: MinestOffline.storeRoot, withIntermediateDirectories: true)
            try? d.write(to: MinestOffline.storeRoot.appendingPathComponent("download-log.json"), options: .atomic)
        }
    }

    private func finish() {
        running = false; current = nil; queue = []; todo = []; tasks = [:]; active = 0
    }
}


// MARK: - Migration: read the old origins' storage

final class MinestOfflineMigration: NSObject, WKNavigationDelegate {
    static let shared = MinestOfflineMigration()
    /// file: the bundled page's own origin · site: minest-app.vercel.app as a first party ·
    /// framed: minest-app.vercel.app inside a file:// page — where the embedded pages (pet, badges, worlds…) actually
    /// saved, since WebKit keeps a framed site's storage apart per top-level site
    enum Source { case file, site, framed }

    private var jobs: [WKWebView: (Source, (Data) -> Void)] = [:]
    private var frames: [WKWebView: WKFrameInfo] = [:]
    private static let frameURL = URL(string: "https://minest-app.vercel.app/offline-frame.html")!

    /// Reads localStorage and every IndexedDB database of an old origin in a hidden web view that has that origin
    /// (an empty document with the origin as its base URL: no network needed — except for `framed`, whose frame has
    /// to come from the site), keeps a copy in MinestOffline/migration and hands the JSON over.
    func export(_ source: Source, done: @escaping (Data) -> Void) {
        if source == .framed && !MinestNetState.shared.online { return done(Data(#"{"error":"offline"}"#.utf8)) }
        DispatchQueue.main.async {
            let config = WKWebViewConfiguration()
            config.processPool = MinestWebView.sharedProcessPool
            config.websiteDataStore = .default()
            config.preferences.setValue(true, forKey: "allowFileAccessFromFileURLs")   // as the app's page had it
            let wv = WKWebView(frame: .zero, configuration: config)
            wv.navigationDelegate = self
            self.jobs[wv] = (source, done)
            let bundle = Bundle.main.resourceURL ?? URL(fileURLWithPath: NSTemporaryDirectory())
            switch source {
            case .file: wv.loadHTMLString("<!doctype html><meta charset=utf-8><title>Minest migration</title>", baseURL: bundle)
            case .site: wv.loadHTMLString("<!doctype html><meta charset=utf-8><title>Minest migration</title>", baseURL: MinestOffline.site)
            case .framed: wv.loadHTMLString("<!doctype html><meta charset=utf-8><title>Minest migration</title><iframe src=\"\(Self.frameURL.absoluteString)\"></iframe>", baseURL: bundle)
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 90) { [weak self, weak wv] in   // never hang the start
                guard let wv = wv else { return }
                self?.finish(wv, json: #"{"error":"timeout"}"#)
            }
        }
    }

    /// the framed export runs inside the iframe: remember which frame that is
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let f = navigationAction.targetFrame, !f.isMainFrame, navigationAction.request.url?.host == Self.frameURL.host { frames[webView] = f }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let job = jobs[webView] else { return }
        var frame: WKFrameInfo? = nil
        if job.0 == .framed {
            guard let f = frames[webView] else { return finish(webView, json: #"{"error":"no frame"}"#) }
            frame = f
        }
        webView.callAsyncJavaScript(Self.exportJS, arguments: [:], in: frame, in: .page) { [weak self] result in
            switch result {
            case .success(let value): self?.finish(webView, json: (value as? String) ?? #"{"error":"no result"}"#)
            case .failure(let error): self?.finish(webView, json: "{\"error\":\(Self.quote(error.localizedDescription))}")
            }
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        finish(webView, json: "{\"error\":\(Self.quote(error.localizedDescription))}")
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        finish(webView, json: "{\"error\":\(Self.quote(error.localizedDescription))}")
    }

    private func finish(_ wv: WKWebView, json: String) {
        guard let job = jobs.removeValue(forKey: wv) else { return }
        let (source, done) = job
        frames.removeValue(forKey: wv)
        let data = Data(json.utf8)
        let name = source == .file ? "export-file.json" : source == .site ? "export-site.json" : "export-framed.json"
        do {
            try FileManager.default.createDirectory(at: MinestOffline.migrationDir, withIntermediateDirectories: true)
            try data.write(to: MinestOffline.migrationDir.appendingPathComponent(name), options: .atomic)   // a backup
        } catch { print("⚠️ [MinestOffline] backup \(name): \(error.localizedDescription)") }
        done(data)
        wv.navigationDelegate = nil
    }

    private static func quote(_ s: String) -> String {
        (try? String(data: JSONSerialization.data(withJSONObject: [s]), encoding: .utf8)).map { String($0.dropFirst().dropLast()) } ?? "\"error\""
    }

    /// runs inside the old origin; returns JSON: { origin, secure, ls: {key: value}, idb: [ {name, version, stores: [...]} ] }
    /// IndexedDB values keep their types: Blob / ArrayBuffer / typed arrays / Date / Map / Set are tagged, bytes in base64.
    static let exportJS = #"""
    const PRIORITY = ['focusboard_idb_v1', 'minest-visual-assets', 'minest-stand', 'minest-ec6-readable-cards'];
    const KNOWN = PRIORITY.concat(['myworld-interior-preview', 'minest-assets3d']);
    const BUDGET = 250 * 1024 * 1024; let used = 0;
    const b64 = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    async function enc(v) {
      if (v === null || typeof v !== 'object') return v;
      if (v instanceof Blob) { const buf = await v.arrayBuffer(); used += buf.byteLength; return { __mnT: 'blob', type: v.type, name: v.name || null, d: b64(buf) }; }
      if (v instanceof ArrayBuffer) { used += v.byteLength; return { __mnT: 'ab', d: b64(v) }; }
      if (ArrayBuffer.isView(v)) { used += v.byteLength; return { __mnT: 'ta', k: v.constructor.name, d: b64(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)) }; }
      if (v instanceof Date) return { __mnT: 'date', d: v.getTime() };
      if (v instanceof Map) { const a = []; for (const [k, x] of v) a.push([await enc(k), await enc(x)]); return { __mnT: 'map', d: a }; }
      if (v instanceof Set) { const a = []; for (const x of v) a.push(await enc(x)); return { __mnT: 'set', d: a }; }
      if (Array.isArray(v)) { const a = []; for (const x of v) a.push(await enc(x)); return a; }
      const o = {}; for (const k of Object.keys(v)) o[k] = await enc(v[k]);
      if (o.__mnT !== undefined) return { __mnT: 'obj', d: o };
      return o;
    }
    const req = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    function openExisting(name) {
      return new Promise((ok) => {
        let fresh = false; const r = indexedDB.open(name);
        r.onupgradeneeded = (e) => { if (e.oldVersion === 0) { fresh = true; r.transaction.abort(); } };
        r.onsuccess = () => fresh ? (r.result.close(), ok(null)) : ok(r.result);
        r.onerror = () => ok(null); r.onblocked = () => ok(null);
      });
    }
    async function dump(name) {
      const db = await openExisting(name); if (!db) return null;
      const out = { name, version: db.version, stores: [] };
      for (const sn of Array.from(db.objectStoreNames)) {
        const tx = db.transaction(sn, 'readonly'), st = tx.objectStore(sn);
        const s = { name: sn, keyPath: st.keyPath, autoIncrement: st.autoIncrement, indexes: [], records: [] };
        for (const ix of Array.from(st.indexNames)) { const i = st.index(ix); s.indexes.push({ name: ix, keyPath: i.keyPath, unique: i.unique, multiEntry: i.multiEntry }); }
        const keys = await req(st.getAllKeys()), vals = await req(tx.objectStore(sn).getAll());
        for (let i = 0; i < keys.length; i++) {
          if (used > BUDGET) { out.truncated = true; break; }
          s.records.push([await enc(keys[i]), await enc(vals[i])]);
        }
        out.stores.push(s);
      }
      db.close(); return out;
    }
    const res = { origin: location.origin, href: location.href, secure: window.isSecureContext, ls: {}, idb: [], skipped: [] };
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); res.ls[k] = localStorage.getItem(k); } } catch (e) { res.lsError = String(e); }
    let names = KNOWN.slice();
    try { if (indexedDB.databases) { for (const d of await indexedDB.databases()) if (d.name && !names.includes(d.name)) names.push(d.name); } } catch (e) {}
    names.sort((a, b) => (PRIORITY.includes(a) ? PRIORITY.indexOf(a) : 99) - (PRIORITY.includes(b) ? PRIORITY.indexOf(b) : 99) || (a === 'minest-assets3d') - (b === 'minest-assets3d'));
    for (const n of names) {
      if (used > BUDGET) { res.skipped.push(n); continue; }
      try { const d = await dump(n); if (d) res.idb.push(d); } catch (e) { res.skipped.push(n + ': ' + e); }
    }
    return JSON.stringify(res);
    """#

    /// minest://app/__offline/migrate.html?next=<page>: the first page the app opens on its own (openPage) moves the
    /// Vercel origin's data (as a first party: a few keys, a few small databases) into this origin, then opens the page.
    /// The app's own page stays on file:// and nothing of it moves. Anything odd → /__offline/failed and the page opens
    /// from https, as before.
    static let page = #"""
    <!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
    <title>Minest</title><style>
    html,body{margin:0;height:100%;background:#0b1117;color:#dfe7ef;font:15px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}
    main{position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:24px}
    b{display:block;font-size:17px;margin-bottom:6px}small{opacity:.6}
    i{display:block;width:140px;height:3px;margin:18px auto 0;border-radius:2px;background:rgba(255,255,255,.12);overflow:hidden}
    i::after{content:"";display:block;height:100%;width:40%;border-radius:2px;background:#7dd3fc;animation:m 1.1s cubic-bezier(.45,0,.55,1) infinite alternate}
    @keyframes m{to{transform:translateX(150%)}}@media (prefers-reduced-motion:reduce){i::after{animation:none;width:100%;opacity:.5}}
    </style></head><body><main><b>正在准备离线版</b><small id="s">只需要这一次，数据会原样带过来</small><i></i></main><script>
    (async function () {
      const say = (t) => { document.getElementById('s').textContent = t; };
      const next = new URLSearchParams(location.search).get('next') || '';
      const page = '/' + next.replace(/^\/+/, '');   // from the site root, not from /__offline/
      // split so the handler's https://minest-app… → minest://app rewrite leaves this one alone
      const onWeb = 'https:' + '//' + 'minest-app.vercel.app' + page;
      const fail = async (why) => { try { await fetch('/__offline/failed?reason=' + encodeURIComponent(why)); } catch (e) {} say('暂时用原来的方式打开…'); location.replace(onWeb); };
      try {
        if (!next) return fail('no page to open');
        if (!window.isSecureContext) return fail('minest://app is not a secure context');
        if (localStorage.getItem('minest.migrated.v2')) { await fetch('/__offline/done'); return location.replace(page); }
        say('正在读取原来的数据…');
        const site = await fetch('/__offline/export-site.json').then((r) => r.json()).catch((e) => ({ error: String(e) }));
        if (site.error) return fail('site export: ' + site.error);
        // an earlier attempt (v1) left part of the app page's storage here; nothing else has used this origin yet
        localStorage.clear();
        const de = (v) => {
          if (v === null || typeof v !== 'object') return v;
          if (Array.isArray(v)) return v.map(de);
          const bytes = (d) => Uint8Array.from(atob(d), (c) => c.charCodeAt(0));
          switch (v.__mnT) {
            case 'blob': { const b = new Blob([bytes(v.d)], { type: v.type || '' }); return v.name ? new File([b], v.name, { type: v.type || '' }) : b; }
            case 'ab': return bytes(v.d).buffer;
            case 'ta': { const C = self[v.k] || Uint8Array, u = bytes(v.d); return new C(u.buffer, 0, u.byteLength / (C.BYTES_PER_ELEMENT || 1)); }
            case 'date': return new Date(v.d);
            case 'map': return new Map(v.d.map(([k, x]) => [de(k), de(x)]));
            case 'set': return new Set(v.d.map(de));
            case 'obj': { const o = {}; for (const k of Object.keys(v.d)) o[k] = de(v.d[k]); return o; }
          }
          const o = {}; for (const k of Object.keys(v)) o[k] = de(v[k]); return o;
        };
        say('正在搬运数据…');
        let n = 0;
        for (const [k, v] of Object.entries(site.ls || {})) { localStorage.setItem(k, v); n++; }
        const dbs = new Map();
        for (const d of (site.idb || [])) dbs.set(d.name, d);
        const reqp = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
        for (const d of dbs.values()) {
          const db = await new Promise((ok, no) => {
            const r = indexedDB.open(d.name, d.version);
            r.onupgradeneeded = () => {
              const x = r.result;
              for (const s of d.stores) {
                if (x.objectStoreNames.contains(s.name)) continue;
                const st = x.createObjectStore(s.name, { keyPath: s.keyPath === null ? undefined : s.keyPath, autoIncrement: !!s.autoIncrement });
                for (const i of s.indexes) st.createIndex(i.name, i.keyPath, { unique: i.unique, multiEntry: i.multiEntry });
              }
            };
            r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
          });
          for (const s of d.stores) {
            if (!s.records.length) continue;
            const tx = db.transaction(s.name, 'readwrite'), st = tx.objectStore(s.name);
            for (const [k, v] of s.records) { if (s.keyPath === null) st.put(de(v), de(k)); else st.put(de(v)); n++; }
            await new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error); });
          }
          db.close();
        }
        localStorage.setItem('minest.migrated.v2', JSON.stringify({ at: Date.now(), items: n, skipped: site.skipped || [] }));
        await fetch('/__offline/done');
        location.replace(page);
      } catch (e) { fail(String(e && e.message || e)); }
    })();
    </script></body></html>
    """#
}

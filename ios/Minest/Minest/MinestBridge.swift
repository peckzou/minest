import Foundation
import WebKit
import UIKit
import WidgetKit
import AuthenticationServices
import AVFoundation

/// Enhanced Swift Bridge connecting WKWebView JS to native iOS capabilities
public final class MinestBridge: NSObject, WKScriptMessageHandler {
    public static let primaryHandlerName = "minestBridge"
    public static let legacyHandlerName = "focusboardBridge"
    public weak var webView: WKWebView?
    
    public override init() {
        super.init()
        NativeMotionManager.shared.bridge = self
        NativeARFaceTrackingManager.shared.bridge = self
        NativeSpeechRecognitionManager.shared.bridge = self
        NativeSpeechSynthesisManager.shared.bridge = self
    }
    
    public func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage
    ) {
        guard message.name == Self.primaryHandlerName || message.name == Self.legacyHandlerName else { return }
        
        let dict: [String: Any]
        if let messageDict = message.body as? [String: Any] {
            dict = messageDict
        } else if let jsonString = message.body as? String,
                  let data = jsonString.data(using: .utf8),
                  let parsed = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
            dict = parsed
        } else {
            print("⚠️ [MinestBridge] Unrecognized message body: \(message.body)")
            return
        }
        
        guard let action = dict["action"] as? String else {
            print("⚠️ [MinestBridge] Missing 'action' field")
            return
        }
        
        DispatchQueue.main.async { [weak self] in
            self?.handleAction(action, data: dict)
        }
    }
    
    private func handleAction(_ action: String, data: [String: Any]) {
        if CarFlashController.shared.handle(action, data: data, bridge: self) { return }   // car flashcard (CarPlay)
        if StandController.handle(action, data: data) { return }   // Stand Mode snapshot for the StandBy widgets
        let boardTitle = data["boardTitle"] as? String ?? "Minest"
        let totalCards = data["totalCards"] as? Int ?? (data["totalCount"] as? Int ?? 20)
        let completedCards = data["completedCards"] as? Int ?? (data["completedCount"] as? Int ?? 0)
        let remainingMinutes = data["remainingMinutes"] as? Int ?? 15
        let currentCardTitle = data["currentCardTitle"] as? String ?? (data["cardTitle"] as? String ?? "")
        
        switch action {
        // =====================================================================
        // Dynamic Island / Live Activity + Synchronized Sound/Haptics
        // =====================================================================
        case "activeListUpdated", "columnChanged", "cardToggled", "checklistUpdated", "checklistToggled":
            let listName = (data["listName"] as? String) ?? (data["cardTitle"] as? String) ?? "清单"
            let completed = data["completedCards"] as? Int ?? (data["completedCount"] as? Int ?? 0)
            let total = data["totalCards"] as? Int ?? (data["totalCount"] as? Int ?? 0)
            let itemText = data["itemText"] as? String ?? listName
            let isAllDone = data["isAllDone"] as? Bool ?? (completed >= total && total > 0)
            let isDone = data["isDone"] as? Bool ?? true
            
            let itemsData = (data["cards"] as? [[String: Any]]) ?? (data["checklistItems"] as? [[String: Any]]) ?? []
            let itemsList: [StudyActivityAttributes.ChecklistItemState] = itemsData.compactMap { d in
                guard let text = (d["text"] as? String) ?? (d["title"] as? String), !text.isEmpty else { return nil }
                let id = (d["id"] as? String) ?? text
                let done = (d["done"] as? Bool) ?? (d["complete"] as? Bool) ?? false
                return StudyActivityAttributes.ChecklistItemState(id: id, text: text, isDone: done)
            }
            
            LiveActivityManager.shared.updateActiveList(
                boardTitle: boardTitle,
                listName: listName,
                completedCards: completed,
                totalCards: total,
                items: itemsList
            )

            // 31.6: the Home Screen widget and the watch follow the list last open on the
            // phone (list-level updates only; a card's sub-checklist never replaces it).
            if action == "activeListUpdated" || action == "columnChanged" {
                MinestWidgetDataStore.shared.saveItems(itemsList, boardTitle: boardTitle, cardTitle: listName)
                WidgetCenter.shared.reloadAllTimelines()
                if let boardId = data["boardId"] as? String, !boardId.isEmpty {
                    iPhoneWatchSyncManager.shared.setSelectedBoard(boardId)
                }
                if let listId = data["listId"] as? String, !listId.isEmpty {
                    iPhoneWatchSyncManager.shared.setSelectedList(listId)
                }
            }
            
            // Audio-haptic synchrony when explicitly toggled
            if action == "cardToggled" || action == "checklistToggled" {
                if isAllDone {
                    NativeSoundAndHaptics.shared.playCelebration()
                } else {
                    NativeSoundAndHaptics.shared.playChecklistTick(isDone: isDone)
                }
                // Share the existing completion event with the single app-wide
                // Mini Pet runtime. No second reward or progression state is kept.
                if isDone {
                    NotificationCenter.default.post(
                        name: .minestPetRewardEvent,
                        object: nil,
                        userInfo: ["kind": isAllDone ? "goal" : "task"]
                    )
                }
            }
            iPhoneWatchSyncManager.shared.syncToWatch()
            
        case "studyStarted":
            LiveActivityManager.shared.startStudySession(
                boardTitle: boardTitle,
                totalCards: totalCards,
                completedCards: completedCards,
                remainingMinutes: remainingMinutes,
                currentCardTitle: currentCardTitle
            )
            NativeSoundAndHaptics.shared.trigger(style: "medium", sound: .pop)
            
        case "progressUpdated":
            LiveActivityManager.shared.updateProgress(
                completedCards: completedCards,
                totalCards: totalCards,
                remainingMinutes: remainingMinutes,
                currentCardTitle: currentCardTitle
            )
            NativeSoundAndHaptics.shared.trigger(style: "selection", sound: .tick)
            
        case "studyFinished":
            LiveActivityManager.shared.endStudySession(dismissImmediately: false)
            NativeSoundAndHaptics.shared.playCelebration()
            NotificationCenter.default.post(name: .minestPetRewardEvent, object: nil, userInfo: ["kind": "goal"])
            
        case "studyPaused":
            LiveActivityManager.shared.updateProgress(
                completedCards: completedCards,
                isPaused: true
            )
            NativeSoundAndHaptics.shared.trigger(style: "light")
            
        case "endActivity", "dismissIsland":
            LiveActivityManager.shared.endAllActivities()
            NativeSoundAndHaptics.shared.trigger(style: "light")
            
        // =====================================================================
        // Audio & Haptic Feedback Engine
        // =====================================================================
        case "setOrientation":   // 53.6: the island view is landscape
            MinestOrientation.set(data["orientation"] as? String ?? "auto")

        case "setFullscreen":   // the Dock's ⛶ / its exit key: no status bar, home indicator hidden
            MinestFullscreen.shared.set((data["on"] as? Bool) ?? false)

        case "triggerHaptic", "haptic":
            let style = data["style"] as? String ?? "light"
            let sound = (data["sound"] as? Bool) ?? false
            let soundType: NativeSoundAndHaptics.SoundType = sound ? (style == "success" ? .celebrate : .tick) : .none
            NativeSoundAndHaptics.shared.trigger(style: style, sound: soundType)
            
        case "setAudioFeedback":
            if let enabled = data["enabled"] as? Bool {
                NativeSoundAndHaptics.shared.isAudioEnabled = enabled
            }
            if let hapticEnabled = data["hapticEnabled"] as? Bool {
                NativeSoundAndHaptics.shared.isHapticEnabled = hapticEnabled
            }
            
        // =====================================================================
        // Card Gameplay Audio-Haptics & Shake to Draw
        // =====================================================================
        case "cardAction":
            let subAction = data["subAction"] as? String ?? data["type"] as? String ?? ""
            switch subAction {
            case "flip":
                NativeSoundAndHaptics.shared.playCardFlip()
            case "swipe":
                NativeSoundAndHaptics.shared.playCardSwipe()
            case "rate":
                let level = data["level"] as? Int ?? (data["score"] as? Int ?? 3)
                NativeSoundAndHaptics.shared.playMasteryRate(level: level)
            case "shuffle", "shake":
                NativeSoundAndHaptics.shared.playCardShuffle()
            case "shatter", "smash":
                NativeSoundAndHaptics.shared.playCardShatter()
            default:
                NativeSoundAndHaptics.shared.trigger(style: "light")
            }
            
        case "shakeToDraw":
            NativeMotionManager.shared.handleShakeDetected()
            
        case "startMotionTilt":
            NativeMotionManager.shared.startUpdates()
            
        case "stopMotionTilt":
            NativeMotionManager.shared.stopUpdates()
            
        // =====================================================================
        // CoreSpotlight Search Integration
        // =====================================================================
        case "indexCards":
            if let cards = data["cards"] as? [[String: Any]] {
                NativeSpotlightManager.shared.indexCards(cards)
            }
            
        case "deleteIndexedCard":
            if let cardId = data["cardId"] as? String {
                NativeSpotlightManager.shared.deleteCard(id: cardId)
            }
            
        case "clearSpotlightIndex":
            NativeSpotlightManager.shared.clearAll()
            
        // =====================================================================
        // Native Notifications
        // =====================================================================
        case "scheduleNotification":
            let title = data["title"] as? String ?? "Minest"
            let body = data["body"] as? String ?? "Time to review cards!"
            let delay = (data["delaySeconds"] as? Double) ?? (data["delaySeconds"] as? Int).map(Double.init) ?? 60.0
            let id = data["id"] as? String ?? UUID().uuidString
            NativeNotificationManager.shared.scheduleNotification(id: id, title: title, body: body, delaySeconds: delay)
            
        case "cancelNotification":
            if let id = data["id"] as? String {
                NativeNotificationManager.shared.cancelNotification(id: id)
            } else {
                NativeNotificationManager.shared.cancelAll()
            }
            
        // =====================================================================
        // Share Sheet & Export / Import
        // =====================================================================
        case "share":
            let text = data["text"] as? String
            let urlString = data["url"] as? String
            let url = urlString.flatMap(URL.init(string:))
            let jsonData = data["jsonData"] as? String
            let filename = data["filename"] as? String ?? "MinestBoard.json"
            NativeDocumentManager.shared.share(text: text, url: url, jsonData: jsonData, filename: filename)
            NativeSoundAndHaptics.shared.trigger(style: "light", sound: .pop)
            
        case "exportBoard":
            let jsonData = data["boardJSON"] as? String ?? data["content"] as? String ?? ""
            let filename = data["filename"] as? String ?? "Minest_Export.json"
            NativeDocumentManager.shared.share(jsonData: jsonData, filename: filename)
            NativeSoundAndHaptics.shared.trigger(style: "medium", sound: .pop)
            
        case "importBoard":
            NativeDocumentManager.shared.presentDocumentPicker { [weak self] content in
                guard let content = content else { return }
                self?.sendEventToWeb(event: "onBoardImported", payload: ["content": content])
                NativeSoundAndHaptics.shared.trigger(style: "success", sound: .complete)
            }
            
        // =====================================================================
        // Native Document Persistence & Backup
        // =====================================================================
        case "saveBackup":
            if let content = data["data"] as? String ?? data["content"] as? String {
                let filename = data["filename"] as? String ?? "minest_boards_backup.json"
                _ = NativeDocumentManager.shared.saveToDocuments(data: content, filename: filename)
            }
            
        case "loadBackup":
            let filename = data["filename"] as? String ?? "minest_boards_backup.json"
            if let content = NativeDocumentManager.shared.readFromDocuments(filename: filename) {
                sendEventToWeb(event: "onBackupLoaded", payload: ["content": content])
            }
            
        // =====================================================================
        // Diagnostics & Memory
        // =====================================================================
        case "openPage":   // a heavy 3D page (Philosophers' Island, the parks, RV World…) in a web view of its own,
                            // so it gets its own web content process instead of sharing the home page's memory
            // offline V1: the bundled page's site URLs are minest://app/… (copy_offline_core.sh); either way the sheet
            // gets the page on minest://app once its data moved there, the migration page before that, https when off
            if let s = data["url"] as? String, let raw = URL(string: s), raw.scheme == "https" || (raw.scheme == MinestOffline.scheme && raw.host == MinestOffline.host) {
                let u = MinestOffline.https(raw)
                MinestPageViewController.present(url: MinestOffline.sheetURL(for: u), title: data["title"] as? String ?? "", home: webView)
            }

        case "getMemoryUsage":
            let mb = NativeDocumentManager.getProcessMemoryMB()
            sendEventToWeb(event: "onMemoryUsage", payload: ["memoryMB": mb])
            
        case "syncAllBoards", "updateBoards":
            if let boardsJSON = data["boardsJSON"] as? String ?? data["content"] as? String {
                iPhoneWatchSyncManager.shared.updateBoardsFromWeb(boardsJSON: boardsJSON)
            }
            
        case "updateActivityRings":
            let focusMinutes = data["focusMinutes"] as? Int ?? 0
            let targetMinutes = data["targetMinutes"] as? Int ?? 30
            let checkCount = data["checkCount"] as? Int ?? 0
            let targetChecks = data["targetChecks"] as? Int ?? 10
            let goalPercent = data["goalPercent"] as? Int ?? 0
            let targetGoalPercent = data["targetGoalPercent"] as? Int ?? 100
            iPhoneWatchSyncManager.shared.pushActivityRingsToWatch(
                focusMinutes: focusMinutes,
                checkCount: checkCount,
                goalPercent: goalPercent,
                targetMinutes: targetMinutes,
                targetChecks: targetChecks,
                targetGoalPercent: targetGoalPercent,
                strikeDays: data["strikeDays"] as? Int
            )
            // Dynamic Island: live Three Rings + Strike days
            LiveActivityManager.shared.updateRings(
                focusMinutes: focusMinutes, targetMinutes: targetMinutes,
                checkCount: checkCount, targetChecks: targetChecks,
                goalPercent: goalPercent, targetGoalPercent: targetGoalPercent,
                strikeDays: data["strikeDays"] as? Int
            )
            
        case "debugWatchCeremony":
            // Development: replay the ring + claim ceremonies on the watch
            iPhoneWatchSyncManager.shared.sendDebugCeremony(
                strikeDays: data["strikeDays"] as? Int ?? 1,
                badgeId: data["badgeId"] as? String ?? ""
            )

        case "googleSignIn":
            startGoogleSignIn()

        case "updateBadgeWall":
            if let ids = data["unlockedIds"] as? [String] {
                iPhoneWatchSyncManager.shared.pushBadgeWallToWatch(unlockedIds: ids)
                if !ids.isEmpty {
                    NotificationCenter.default.post(name: .minestPetRewardEvent, object: nil, userInfo: ["kind": "goal"])
                }
            }

        case "selectBoard":
            if let boardId = data["boardId"] as? String {
                iPhoneWatchSyncManager.shared.setSelectedBoard(boardId)
            }
            
        case "selectList":
            if let listId = data["listId"] as? String {
                iPhoneWatchSyncManager.shared.setSelectedList(listId)
            }

        // =====================================================================
        // Octopus Copy Cat / ARKit Face Tracking
        // =====================================================================
        case "startARFaceTracking":
            NativeARFaceTrackingManager.shared.startTracking()

        case "stopARFaceTracking":
            NativeARFaceTrackingManager.shared.stopTracking()
            
        case "requestMicrophonePermission":
            let session = AVAudioSession.sharedInstance()
            do {
                try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetooth])   // 44.4: same mode as native TTS (switching modes clicked)
                try session.setActive(true)
            } catch {
                print("⚠️ [MinestBridge] AVAudioSession category configuration error: \(error)")
            }
            if #available(iOS 17.0, *) {
                AVAudioApplication.requestRecordPermission { [weak self] granted in
                    DispatchQueue.main.async {
                        self?.sendEventToWeb(event: "microphonePermissionResponse", payload: ["granted": granted])
                    }
                }
            } else {
                session.requestRecordPermission { [weak self] granted in
                    DispatchQueue.main.async {
                        self?.sendEventToWeb(event: "microphonePermissionResponse", payload: ["granted": granted])
                    }
                }
            }

        case "startSpeechRecognition":
            NativeSpeechRecognitionManager.shared.startRecognition()

        case "stopSpeechRecognition":
            NativeSpeechRecognitionManager.shared.stopRecognition()

        // 44.4: native text-to-speech for the voice orb (the web view's speechSynthesis can be silent)
        case "speakText":
            let text = data["text"] as? String ?? ""
            if !text.isEmpty {
                NativeSpeechSynthesisManager.shared.speak(
                    text: text,
                    lang: data["lang"] as? String ?? "zh-CN",
                    rate: (data["rate"] as? NSNumber)?.doubleValue ?? 1.0,
                    id: data["id"] as? String ?? ""
                )
            }

        case "stopSpeaking":
            NativeSpeechSynthesisManager.shared.stop()

        default:
            print("ℹ️ [MinestBridge] Unhandled action: \(action)")
        }
    }
    
    // MARK: - 31.6 Google sign-in
    //
    // Google blocks OAuth inside embedded web views, and Firebase rejects the
    // file:// origin of the bundled page ("The requested action is invalid").
    // Sign in instead in a system ASWebAuthenticationSession on the hosted
    // auth-bridge page, which returns the Google credential via minest://auth.

    private var authSession: ASWebAuthenticationSession?

    private func startGoogleSignIn() {
        guard authSession == nil,
              let url = URL(string: "https://focusboard-drab.vercel.app/auth-bridge.html?v=316") else { return }
        let session = ASWebAuthenticationSession(url: url, callbackURLScheme: "minest") { [weak self] callbackURL, error in
            DispatchQueue.main.async {
                self?.authSession = nil
                var payload: [String: Any] = [:]
                if let callbackURL = callbackURL,
                   let items = URLComponents(url: callbackURL, resolvingAgainstBaseURL: false)?.queryItems {
                    payload["idToken"] = items.first(where: { $0.name == "idToken" })?.value ?? ""
                    payload["accessToken"] = items.first(where: { $0.name == "accessToken" })?.value ?? ""
                } else if let error = error as? ASWebAuthenticationSessionError, error.code == .canceledLogin {
                    payload["cancelled"] = true
                } else {
                    payload["error"] = error?.localizedDescription ?? "Sign-in failed"
                }
                self?.sendEventToWeb(event: "googleCredential", payload: payload)
            }
        }
        session.presentationContextProvider = self
        session.prefersEphemeralWebBrowserSession = false
        authSession = session
        if !session.start() { authSession = nil }
    }

    // MARK: - Native to Web Events
    
    /// Notify Web of Low Power Mode state change
    public func sendLowPowerMode(isEnabled: Bool) {
        let js = """
        (function() {
            var root = document.documentElement;
            if (root) {
                root.classList.toggle('low-power-mode', \(isEnabled));
            }
            if (window.MinestNative && window.MinestNative.onLowPowerModeChanged) {
                window.MinestNative.onLowPowerModeChanged(\(isEnabled));
            }
        })();
        """
        webView?.evaluateJavaScript(js, completionHandler: nil)
    }
    
    /// Notify Web of App Lifecycle (e.g. pause/resume animations and timers)
    public func sendAppLifecycle(state: String) {
        let isBackground = (state == "background")
        let js = """
        (function() {
            if (window.MinestNative && window.MinestNative.onAppLifecycle) {
                window.MinestNative.onAppLifecycle('\(state)');
            }
            // Dispatch standard visibilitychange event if not already fired
            if (document.hidden !== \(isBackground)) {
                window.dispatchEvent(new Event('\(isBackground ? "pagehide" : "pageshow")'));
            }
        })();
        """
        webView?.evaluateJavaScript(js, completionHandler: nil)
    }
    
    /// Open a specific card from Spotlight search or Push Notification
    public func openCard(cardId: String) {
        let js = """
        (function() {
            if (window.MinestNative && window.MinestNative.openCard) {
                window.MinestNative.openCard('\(cardId)');
            } else {
                window.location.hash = '#card-\(cardId)';
            }
        })();
        """
        webView?.evaluateJavaScript(js, completionHandler: nil)
    }
    
    /// Send an event back to JS
    public func sendEventToWeb(event: String, payload: [String: Any]) {
        guard let jsonData = try? JSONSerialization.data(withJSONObject: payload),
              let jsonString = String(data: jsonData, encoding: .utf8) else { return }
        
        let js = """
        (function() {
            var data = \(jsonString);
            if (window.MinestNative && window.MinestNative.onNativeEvent) {
                window.MinestNative.onNativeEvent('\(event)', data);
            }
            if (window.__minestNative && window.__minestNative.onNativeEvent) {
                window.__minestNative.onNativeEvent('\(event)', data);
            }
            window.dispatchEvent(new CustomEvent('minestNativeEvent', { detail: { event: '\(event)', payload: data } }));
        })();
        """
        webView?.evaluateJavaScript(js, completionHandler: nil)
    }
    
    /// Send real-time 3D tilt and Liquid Glass optical metrics to WebKit
    public func sendTilt(
        x: Double,
        y: Double,
        roll: Double,
        pitch: Double,
        specularX: Double = 0.0,
        specularY: Double = 0.0,
        refractionAngle: Double = 135.0,
        shadowOffsetX: Double = 0.0,
        shadowOffsetY: Double = 8.0,
        parallaxDepth: Double = 0.0
    ) {
        let js = """
        (function() {
            if (window.MinestNative && window.MinestNative.onDeviceTilt) {
                window.MinestNative.onDeviceTilt({
                    x: \(String(format: "%.3f", x)),
                    y: \(String(format: "%.3f", y)),
                    roll: \(String(format: "%.2f", roll)),
                    pitch: \(String(format: "%.2f", pitch)),
                    specularX: \(String(format: "%.2f", specularX)),
                    specularY: \(String(format: "%.2f", specularY)),
                    refractionAngle: \(String(format: "%.1f", refractionAngle)),
                    shadowOffsetX: \(String(format: "%.2f", shadowOffsetX)),
                    shadowOffsetY: \(String(format: "%.2f", shadowOffsetY)),
                    parallaxDepth: \(String(format: "%.2f", parallaxDepth))
                });
            }
        })();
        """
        webView?.evaluateJavaScript(js, completionHandler: nil)
    }
    
    /// Trigger random card draw with visual flare
    public func sendShakeToDraw() {
        let js = """
        (function() {
            if (window.MinestNative && window.MinestNative.onShakeToDraw) {
                window.MinestNative.onShakeToDraw();
            } else {
                window.dispatchEvent(new CustomEvent('minestShakeToDraw'));
            }
        })();
        """
        webView?.evaluateJavaScript(js, completionHandler: nil)
    }
    
    /// Dispatch card creation to the web view
    public func createCard(id: String, title: String, category: String, item: String) {
        let escapedTitle = title.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "\"", with: "\\\"").replacingOccurrences(of: "\n", with: " ")
        let escapedCat = category.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "\"", with: "\\\"").replacingOccurrences(of: "\n", with: " ")
        let escapedItem = item.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "\"", with: "\\\"").replacingOccurrences(of: "\n", with: " ")
        
        let js = """
        (function() {
            if (window.MinestNative && window.MinestNative.createCard) {
                window.MinestNative.createCard({
                    id: '\(id)',
                    title: "\(escapedTitle)",
                    category: "\(escapedCat)",
                    initialTask: "\(escapedItem)"
                });
            } else {
                window.dispatchEvent(new CustomEvent('minestCardCreated', {
                    detail: { id: '\(id)', title: "\(escapedTitle)", category: "\(escapedCat)", item: "\(escapedItem)" }
                }));
            }
        })();
        """
        webView?.evaluateJavaScript(js, completionHandler: nil)
    }

    /// Dispatch real-time ARKit blendshapes & head pose to WebKit window.__onARKitFaceData
    public func dispatchARKitFaceFrame(_ payload: [String: Any]) {
        guard let jsonData = try? JSONSerialization.data(withJSONObject: payload),
              let jsonString = String(data: jsonData, encoding: .utf8) else { return }
        
        let js = """
        (function() {
            if (typeof window.__onARKitFaceData === 'function') {
                window.__onARKitFaceData(\(jsonString));
            }
        })();
        """
        webView?.evaluateJavaScript(js, completionHandler: nil)
    }
}

extension MinestBridge: ASWebAuthenticationPresentationContextProviding {
    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        webView?.window ?? UIApplication.shared.connectedScenes
            .compactMap { ($0 as? UIWindowScene)?.keyWindow }
            .first ?? ASPresentationAnchor()
    }
}

extension Notification.Name {
    static let minestPetRewardEvent = Notification.Name("MinestPetRewardEventP0")
}



/// A full-screen page in its own WKWebView (and so its own web content process), with a bar to go back to Minest.
/// Used for the heavy 3D pages the home page opens: inside the home page's iframe they shared its memory and
/// iOS closed the page while Philosophers' Island was being built.
final class MinestPageViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private let url: URL
    private let pageTitle: String
    private var webView: WKWebView!
    private var reloads = 0
    private weak var home: WKWebView?   // Minest's own page: Living Knowledge reads the boards from it
    private var authSession: ASWebAuthenticationSession?

    /// 活知识 Living Knowledge may ask the app for two things (sign in, the boards); no other page gets this handler's answer.
    private static let handlerName = "minestPage"
    private static func isLivingKnowledge(_ u: URL?) -> Bool {
        guard let u = u else { return false }
        // offline V1: served from minest://app once the data has moved there — and before that through the migration
        // page, which opens it afterwards (the handler is chosen when the sheet is made, so it counts as Living Knowledge)
        let ours = (u.scheme == "https" && u.host == "minest-app.vercel.app") || (u.scheme == MinestOffline.scheme && u.host == MinestOffline.host)
        if ours, u.path == "/__offline/migrate.html",
           let next = URLComponents(url: u, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "next" })?.value {
            return u.scheme == MinestOffline.scheme && next.hasPrefix("living-knowledge")
        }
        return ours && u.path.hasPrefix("/living-knowledge")
    }

    static func present(url: URL, title: String, home: WKWebView? = nil) {
        guard let scene = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first,
              let window = scene.windows.first(where: { $0.isKeyWindow }) ?? scene.windows.first,
              var top = window.rootViewController else { return }
        while let p = top.presentedViewController { top = p }
        if top is MinestPageViewController { return }
        let vc = MinestPageViewController(url: url, title: title)
        vc.home = home
        vc.modalPresentationStyle = .fullScreen
        top.present(vc, animated: true)
    }

    init(url: URL, title: String) {
        self.url = url
        self.pageTitle = title
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) has not been implemented") }

    override var prefersStatusBarHidden: Bool { false }
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        let bg = UIColor(red: 0.043, green: 0.059, blue: 0.078, alpha: 1)
        view.backgroundColor = bg

        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()
        if Self.isLivingKnowledge(url) {
            config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: Self.handlerName)
        }
        config.setURLSchemeHandler(MinestSchemeHandler.shared, forURLScheme: MinestOffline.scheme)   // offline V1
        let wv = WKWebView(frame: .zero, configuration: config)
        wv.navigationDelegate = self
        wv.uiDelegate = self
        wv.isOpaque = false
        wv.backgroundColor = bg
        wv.scrollView.contentInsetAdjustmentBehavior = .never
        if #available(iOS 16.4, *) { wv.isInspectable = true }
        wv.translatesAutoresizingMaskIntoConstraints = false
        webView = wv

        let bar = UIView()
        bar.backgroundColor = bg
        bar.translatesAutoresizingMaskIntoConstraints = false
        let close = UIButton(type: .system)
        close.setTitle("✕ 返回 Minest", for: .normal)
        close.setTitleColor(.white, for: .normal)
        close.titleLabel?.font = .systemFont(ofSize: 14, weight: .medium)
        close.contentEdgeInsets = UIEdgeInsets(top: 4, left: 11, bottom: 4, right: 11)
        close.layer.cornerRadius = 13
        close.layer.borderWidth = 1
        close.layer.borderColor = UIColor(white: 1, alpha: 0.22).cgColor
        close.backgroundColor = UIColor(white: 1, alpha: 0.06)
        close.addTarget(self, action: #selector(closeTapped), for: .touchUpInside)
        close.translatesAutoresizingMaskIntoConstraints = false
        let label = UILabel()
        label.text = pageTitle
        label.textColor = UIColor(white: 1, alpha: 0.85)
        label.font = .systemFont(ofSize: 14, weight: .semibold)
        label.lineBreakMode = .byTruncatingTail
        label.translatesAutoresizingMaskIntoConstraints = false

        view.addSubview(wv)
        view.addSubview(bar)
        bar.addSubview(close)
        bar.addSubview(label)
        NSLayoutConstraint.activate([
            bar.topAnchor.constraint(equalTo: view.topAnchor),
            bar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            bar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            bar.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 38),
            close.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 10),
            close.bottomAnchor.constraint(equalTo: bar.bottomAnchor, constant: -5),
            label.leadingAnchor.constraint(equalTo: close.trailingAnchor, constant: 10),
            label.trailingAnchor.constraint(lessThanOrEqualTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -10),
            label.centerYAnchor.constraint(equalTo: close.centerYAnchor),
            wv.topAnchor.constraint(equalTo: bar.bottomAnchor),
            wv.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            wv.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            wv.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])
        wv.load(URLRequest(url: url))
    }

    @objc private func closeTapped() {
        authSession?.cancel()
        webView.configuration.userContentController.removeScriptMessageHandler(forName: Self.handlerName, contentWorld: .page)
        webView.stopLoading()
        webView.loadHTMLString("", baseURL: nil)   // let the page's memory go before the sheet animates away
        dismiss(animated: true)
    }

    // The page's web content process was closed (out of memory): load it again once, then say so.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        reloads += 1
        if reloads <= 1 { webView.load(URLRequest(url: url)); return }
        let a = UIAlertController(title: "页面内存不足", message: "这个页面太大，系统把它关闭了。", preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "再试一次", style: .default) { [weak self] _ in
            guard let self = self else { return }
            self.reloads = 0
            self.webView.load(URLRequest(url: self.url))
        })
        a.addAction(UIAlertAction(title: "返回 Minest", style: .cancel) { [weak self] _ in self?.closeTapped() })
        present(a, animated: true)
    }

    // Links that open a new window stay in this view.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if navigationAction.targetFrame == nil, let u = navigationAction.request.url { webView.load(URLRequest(url: u)) }
        return nil
    }
}

extension MinestPageViewController: WKScriptMessageHandlerWithReply, ASWebAuthenticationPresentationContextProviding {
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, origin.`protocol` == "https", origin.host == "minest-app.vercel.app",
              Self.isLivingKnowledge(message.frameInfo.request.url),
              let action = (message.body as? [String: Any])?["action"] as? String else {
            replyHandler(nil, "not allowed")
            return
        }
        switch action {
        case "googleSignIn": signIn(replyHandler)
        case "boards":       // read only: what Minest shows right now
            guard let home = home else { replyHandler("[]", nil); return }
            home.evaluateJavaScript("JSON.stringify((window.MinestAI && MinestAI.boards && MinestAI.boards()) || [])") { v, _ in
                replyHandler(v as? String ?? "[]", nil)
            }
        default: replyHandler(nil, "unknown action")
        }
    }

    // The same system sign-in as Minest's own (startGoogleSignIn): Google refuses to sign in inside a web view.
    private func signIn(_ replyHandler: @escaping (Any?, String?) -> Void) {
        var answered = false   // the page must be answered exactly once
        let reply: (Any?, String?) -> Void = { v, e in
            if answered { return }
            answered = true
            replyHandler(v, e)
        }
        guard authSession == nil,
              let bridge = URL(string: "https://focusboard-drab.vercel.app/auth-bridge.html?v=316") else {
            reply(nil, "busy")
            return
        }
        let session = ASWebAuthenticationSession(url: bridge, callbackURLScheme: "minest") { [weak self] callback, error in
            DispatchQueue.main.async {
                self?.authSession = nil
                if let callback = callback,
                   let items = URLComponents(url: callback, resolvingAgainstBaseURL: false)?.queryItems {
                    reply(["idToken": items.first(where: { $0.name == "idToken" })?.value ?? "",
                           "accessToken": items.first(where: { $0.name == "accessToken" })?.value ?? ""], nil)
                } else if (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin {
                    reply(["cancelled": true], nil)
                } else {
                    reply(nil, error?.localizedDescription ?? "Sign-in failed")
                }
            }
        }
        session.presentationContextProvider = self
        session.prefersEphemeralWebBrowserSession = false
        authSession = session
        if !session.start() {
            authSession = nil
            reply(nil, "Sign-in could not start")
        }
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        view.window ?? ASPresentationAnchor()
    }
}

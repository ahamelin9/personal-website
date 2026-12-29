import WebKit
final class Clicker: NSObject, WKScriptMessageHandlerWithReply {
  static let shared = Clicker(); weak var view: WKWebView?
  func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
    let p = m.body as! [Double], v = view!, at = NSPoint(x: p[0], y: Double(v.bounds.height) - p[1]), w = v.window!
    for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
      let e = NSEvent.mouseEvent(with: type, location: at, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: w.windowNumber, context: nil, eventNumber: 0, clickCount: 1, pressure: 1)!
      type == .leftMouseDown ? v.mouseDown(with: e) : v.mouseUp(with: e)
    }
    replyHandler(true, nil)
  }
}
// Opens a page in Apple's own engine (Safari's, and every iPhone browser's), unseen, runs a script in it and prints what it returns:
//   swiftc -O .claude/skills/know-how/webkit-run.swift -o <scratch>/webkit-run
//   <scratch>/webkit-run "http://127.0.0.1:5173/?sound" .claude/skills/know-how/computer-sound.js
// The script's part above a line "// ---- Once loaded" runs before the page's own code; the rest is one async call, whose
// answer is printed. As on an iPhone, no sound is allowed without a real press: webkit.messageHandlers.click.postMessage([x, y]) is one.
final class Run: NSObject, WKNavigationDelegate {
  let view: WKWebView, script: String
  init(_ url: String, _ before: String, _ script: String) {
    let c = WKWebViewConfiguration(); c.mediaTypesRequiringUserActionForPlayback = .all; c.userContentController.addScriptMessageHandler(Clicker.shared, contentWorld: .page, name: "click"); c.websiteDataStore = .nonPersistent()
    c.userContentController.addUserScript(WKUserScript(source: before, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    view = WKWebView(frame: NSRect(x: 0, y: 0, width: 900, height: 700), configuration: c); self.script = script
    super.init(); Clicker.shared.view = view; view.navigationDelegate = self; view.load(URLRequest(url: URL(string: url)!))
  }
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
    w.callAsyncJavaScript(script, arguments: [:], in: nil, in: .page) { r in
      switch r { case .success(let v): print(v); case .failure(let e): print("ERR", e) }
      exit(0)
    }
  }
}
let a = CommandLine.arguments, app = NSApplication.shared; app.setActivationPolicy(.accessory)
let win = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 900, height: 700), styleMask: [.borderless], backing: .buffered, defer: false)
let parts = try! String(contentsOfFile: a[2], encoding: .utf8).components(separatedBy: "// ---- Once loaded\n")
let run = Run(a[1], parts.count > 1 ? parts[0] : "", "return " + parts.last!)
win.contentView = run.view; win.alphaValue = 0.02; win.ignoresMouseEvents = true; win.orderBack(nil)
DispatchQueue.main.asyncAfter(deadline: .now() + 45) { print("ERR too long"); exit(1) }
app.run()

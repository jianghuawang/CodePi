import WebKit

/// Shared page-zoom stepping for the web-hosting windows, backing the View
/// menu (⌘= / ⌘- / ⌘0). Steps are multiplicative like Chromium's zoom levels
/// and clamped to a usable range.
@MainActor
enum WebViewZoom {
  private static let step: CGFloat = 1.1
  private static let minimum: CGFloat = 0.5
  private static let maximum: CGFloat = 3.0

  static func zoomIn(_ webView: WKWebView) {
    webView.pageZoom = min(webView.pageZoom * step, maximum)
  }

  static func zoomOut(_ webView: WKWebView) {
    webView.pageZoom = max(webView.pageZoom / step, minimum)
  }

  static func reset(_ webView: WKWebView) {
    webView.pageZoom = 1
  }
}

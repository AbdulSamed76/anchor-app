package expo.modules.anchorblocker

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.net.Uri
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

/**
 * App watcher. In X, Telegram and web browsers it reads the words on screen (post text, channel
 * names, captions, the address bar). If it finds an explicit phrase it goes back and opens
 * Anchor's pause screen. Nothing it reads is stored or sent: only a count and the app's name.
 *
 * It cannot see inside pictures or videos. It works from the words around them.
 */
class WatchService : AccessibilityService() {
  private val watched = setOf(
    // X (Twitter)
    "com.twitter.android",
    // Telegram and its common forks
    "org.telegram.messenger", "org.telegram.messenger.web", "org.thunderdog.challegram",
    "org.telegram.plus", "tw.nekomimi.nekogram", "app.nicegram",
    // Browsers
    "com.android.chrome", "com.sec.android.app.sbrowser", "org.mozilla.firefox",
    "com.opera.browser", "com.opera.mini.native", "com.brave.browser", "com.microsoft.emmx",
    "com.duckduckgo.mobile.android", "com.UCMobile.intl", "com.kiwibrowser.browser",
    "com.chrome.beta", "com.sec.android.app.sbrowser.beta", "com.opera.gx", "com.opera.browser.beta",
    "com.vivaldi.browser", "mark.via.gp", "com.mi.globalbrowser", "com.android.browser",
    "com.transsion.phoenix", "com.yandex.browser", "com.uc.browser.en", "org.mozilla.focus",
    // Other places explicit clips are often shared
    "com.reddit.frontpage", "com.zhiliaoapp.musically", "com.instagram.android",
  )

  // Android settings and the uninstall dialog, watched only while the turn-off wait is running.
  private val settingsApps = setOf(
    "com.android.settings", "com.samsung.accessibility", "com.samsung.android.lool",
    "com.google.android.packageinstaller", "com.android.packageinstaller",
  )

  private var lastScan = 0L
  private var lastBlock = 0L

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    val e = event ?: return
    val pkg = e.packageName?.toString() ?: return
    val now = System.currentTimeMillis()
    if (now - lastBlock < 2500) return // we just acted; let the screen settle
    if (pkg in settingsApps) {
      guardSettings(now)
      return
    }
    if (pkg !in watched) return

    // "Block X completely": the X app closes as soon as it opens.
    if (BlockerPrefs.xAll(this) && pkg == "com.twitter.android") {
      block(pkg)
      return
    }

    // Typed text (search boxes, the address bar) arrives with the event itself.
    if (e.eventType == AccessibilityEvent.TYPE_VIEW_TEXT_CHANGED) {
      val typed = e.text.joinToString(" ")
      if (Blocklist.findOnScreen(typed) != null) {
        block(pkg)
        return
      }
    }

    if (now - lastScan < 600) return
    lastScan = now
    val root = rootInActiveWindow ?: return
    val text = StringBuilder()
    collect(root, text, 0)
    if (Blocklist.findOnScreen(text) != null) {
      block(pkg)
      return
    }
    // "Block X completely": a browser tab showing x.com or twitter.com in its address bar closes too.
    if (BlockerPrefs.xAll(this) && pkg in browsers) {
      val url = addressBar(root, 0)?.lowercase() ?: return
      if (xAddress.containsMatchIn(url)) block(pkg)
    }
  }

  private val browsers = setOf(
    "com.android.chrome", "com.chrome.beta", "com.sec.android.app.sbrowser", "com.sec.android.app.sbrowser.beta",
    "org.mozilla.firefox", "org.mozilla.focus", "com.opera.browser", "com.opera.browser.beta", "com.opera.mini.native",
    "com.opera.gx", "com.brave.browser", "com.microsoft.emmx", "com.duckduckgo.mobile.android", "com.UCMobile.intl",
    "com.uc.browser.en", "com.kiwibrowser.browser", "com.vivaldi.browser", "mark.via.gp", "com.mi.globalbrowser",
    "com.android.browser", "com.transsion.phoenix", "com.yandex.browser",
  )
  private val xAddress = Regex("(^|[^a-z0-9.-])(mobile\\.)?(x|twitter)\\.com($|[/?#\\s])")

  /** The text of the browser's address bar, found by its view id (Chrome, Samsung Internet, Firefox and others). */
  private fun addressBar(node: AccessibilityNodeInfo?, depth: Int): String? {
    if (node == null || depth > 30) return null
    val id = node.viewIdResourceName ?: ""
    if (id.endsWith("url_bar") || id.endsWith("location_bar_edit_text") || id.endsWith("url_field") ||
      id.endsWith("mozac_browser_toolbar_url_view") || id.endsWith("url") || id.endsWith("search_box_text")) {
      node.text?.let { return it.toString() }
    }
    for (i in 0 until node.childCount) addressBar(node.getChild(i), depth + 1)?.let { return it }
    return null
  }

  /**
   * While protection is locked, the pages that switch Anchor off (its accessibility page, its VPN
   * page, its App info / uninstall screens) send the person back to Anchor, which shows the wait.
   * Every other settings page, including other people's accessibility tools, is left alone.
   */
  private fun guardSettings(now: Long) {
    if (BlockerPrefs.unlocked(this)) return
    if (now - lastScan < 500) return
    lastScan = now
    val root = rootInActiveWindow ?: return
    val sb = StringBuilder()
    collect(root, sb, 0)
    val t = sb.toString().lowercase()
    val mentionsAnchor = Regex("(?<![\\p{L}])anchor(?![\\p{L}])").containsMatchIn(t)
    if (!mentionsAnchor) return
    val ownPage =
      t.contains("anchor looks for explicit words") || // our accessibility page shows this description
        t.contains("always-on vpn") || // Anchor's VPN page
        (t.contains("force stop") && t.contains("uninstall")) || // Anchor's App info page
        t.contains("uninstall this app") // the uninstall dialog
    if (!ownPage) return
    lastBlock = now
    performGlobalAction(GLOBAL_ACTION_BACK)
    openAnchor("anchor://blocker?locked=1")
  }

  private fun openAnchor(link: String) {
    val open = Intent(Intent.ACTION_VIEW, Uri.parse(link))
      .setPackage(packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    try {
      startActivity(open)
    } catch (e: Exception) {
      performGlobalAction(GLOBAL_ACTION_HOME)
    }
  }

  private fun collect(node: AccessibilityNodeInfo?, out: StringBuilder, depth: Int) {
    if (node == null || depth > 40 || out.length > 20000) return
    node.text?.let { out.append(it).append(' ') }
    node.contentDescription?.let { out.append(it).append(' ') }
    for (i in 0 until node.childCount) collect(node.getChild(i), out, depth + 1)
  }

  private fun block(pkg: String) {
    lastBlock = System.currentTimeMillis()
    BlockerPrefs.countApp(this, pkg)
    performGlobalAction(GLOBAL_ACTION_BACK)
    openAnchor("anchor://blocked?app=" + Uri.encode(pkg))
  }

  override fun onServiceConnected() {
    super.onServiceConnected()
    instance = this
  }

  override fun onUnbind(intent: Intent?): Boolean {
    instance = null
    return super.onUnbind(intent)
  }

  override fun onInterrupt() {}

  companion object {
    /** The running watcher, so Anchor can switch it off itself once the wait is over. */
    @Volatile
    var instance: WatchService? = null
      private set
  }
}

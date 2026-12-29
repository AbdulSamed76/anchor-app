package expo.modules.anchorblocker

/**
 * What the blocker looks for.
 *
 * Websites: lookups go to Cloudflare's family DNS (1.1.1.3), which already blocks adult sites and malware.
 * The lists below catch well-known sites a moment earlier and work even if that service misses one.
 *
 * Screens: whole words and phrases that almost only appear around explicit material. Keep this list
 * short and specific. A broad word (for example "sex" on its own) would close ordinary chats, news
 * and health pages, and people would turn the blocker off.
 */
object Blocklist {
  private val domains = setOf(
    "pornhub.com", "xvideos.com", "xnxx.com", "xhamster.com", "redtube.com", "youporn.com",
    "tube8.com", "spankbang.com", "eporner.com", "beeg.com", "tnaflix.com", "porntrex.com",
    "youjizz.com", "motherless.com", "hqporner.com", "brazzers.com", "bangbros.com",
    "realitykings.com", "chaturbate.com", "stripchat.com", "bongacams.com", "livejasmin.com",
    "camsoda.com", "cam4.com", "myfreecams.com", "onlyfans.com", "fansly.com", "manyvids.com",
    "clips4sale.com", "rule34.xxx", "e-hentai.org", "nhentai.net", "hanime.tv", "erome.com",
    "thothub.to", "fapello.com", "coomer.su", "kemono.su", "porn.com", "sex.com",
  )

  /** Parts of a site name that on their own mean an adult site. */
  private val domainWords = listOf("porn", "xxx", "hentai", "xvideo", "xhamster", "onlyfans", "nsfw")

  /** X's video servers: refusing them stops every X video and GIF, in the app and in browsers. */
  private val xVideoHosts = setOf("video.twimg.com", "amp.twimg.com")
  /** All of X. */
  private val xHosts = setOf("x.com", "twitter.com", "twimg.com", "t.co")

  private fun under(host: String, set: Set<String>): Boolean {
    var h = host
    while (true) {
      if (set.contains(h)) return true
      val dot = h.indexOf('.')
      if (dot < 0) return false
      h = h.substring(dot + 1)
    }
  }

  fun isBlockedDomain(name: String, xVideos: Boolean = false, xAll: Boolean = false): Boolean {
    val host = name.trimEnd('.').lowercase()
    if ((xVideos || xAll) && under(host, xVideoHosts)) return true
    if (xAll && under(host, xHosts)) return true
    if (host.endsWith(".xxx") || host.endsWith(".porn") || host.endsWith(".adult") || host.endsWith(".sex")) return true
    var h = host
    while (true) {
      if (domains.contains(h)) return true
      val dot = h.indexOf('.')
      if (dot < 0) break
      h = h.substring(dot + 1)
    }
    return domainWords.any { host.contains(it) }
  }

  private val phrases = listOf(
    "porn", "porno", "pornhub", "xvideos", "xnxx", "xhamster", "redtube", "youporn", "spankbang",
    "onlyfans", "only fans", "fansly", "nsfw", "hentai", "rule34", "xxx",
    "nudes", "nude video", "nude videos", "naked video", "naked videos", "leaked nudes",
    "sex video", "sex videos", "sex tape", "sextape", "18+ video", "18+ videos", "18+ content",
    "adult video", "adult videos", "adult content", "content warning: nudity",
    "content warning: adult content", "nudity", "18+", "+18", "🔞",
  )

  private val screenPattern = Regex(
    "(?<![\\p{L}\\p{N}])(" + phrases.joinToString("|") { Regex.escape(it) } + ")(?![\\p{L}\\p{N}])",
    RegexOption.IGNORE_CASE,
  )

  /** The first explicit phrase in the text, or null. */
  fun findOnScreen(text: CharSequence): String? = screenPattern.find(text)?.value
}

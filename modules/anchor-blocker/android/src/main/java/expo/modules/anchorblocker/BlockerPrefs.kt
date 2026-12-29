package expo.modules.anchorblocker

import android.content.Context

/** Small on-phone store for the blocker's switches and counters. Only counts are kept, never what was read. */
object BlockerPrefs {
  private fun prefs(c: Context) = c.getSharedPreferences("anchor_blocker", Context.MODE_PRIVATE)

  fun vpnWanted(c: Context): Boolean = prefs(c).getBoolean("vpnWanted", false)
  fun setVpnWanted(c: Context, on: Boolean) {
    prefs(c).edit().putBoolean("vpnWanted", on).apply()
  }

  /** True when Android or another VPN switched the filter off without Anchor asking. */
  fun revoked(c: Context): Boolean = prefs(c).getBoolean("revoked", false)
  fun setRevoked(c: Context, on: Boolean) {
    prefs(c).edit().putBoolean("revoked", on).apply()
  }

  /** Settings guard is off until this time: set when the turn-off wait has finished. */
  fun unlocked(c: Context): Boolean = System.currentTimeMillis() < prefs(c).getLong("unlockedUntil", 0L)
  fun setUnlockedUntil(c: Context, at: Long) {
    prefs(c).edit().putLong("unlockedUntil", at).apply()
  }

  /** Extra protection on X: no X videos (its video server is refused), or no X at all. */
  fun xVideos(c: Context): Boolean = prefs(c).getBoolean("xVideos", false)
  fun xAll(c: Context): Boolean = prefs(c).getBoolean("xAll", false)
  fun setX(c: Context, videos: Boolean, all: Boolean) {
    prefs(c).edit().putBoolean("xVideos", videos).putBoolean("xAll", all).apply()
  }

  fun sitesBlocked(c: Context): Int = prefs(c).getInt("sitesBlocked", 0)
  fun countSite(c: Context) {
    val p = prefs(c)
    p.edit().putInt("sitesBlocked", p.getInt("sitesBlocked", 0) + 1).apply()
  }

  fun appsClosed(c: Context): Int = prefs(c).getInt("appsClosed", 0)
  fun lastApp(c: Context): String = prefs(c).getString("lastApp", "") ?: ""
  fun lastAt(c: Context): Long = prefs(c).getLong("lastAt", 0L)
  fun countApp(c: Context, app: String) {
    val p = prefs(c)
    p.edit()
      .putInt("appsClosed", p.getInt("appsClosed", 0) + 1)
      .putString("lastApp", app)
      .putLong("lastAt", System.currentTimeMillis())
      .apply()
  }
}

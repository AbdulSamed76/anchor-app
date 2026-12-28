package expo.modules.anchorblocker

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.VpnService

/** After a restart or an app update, turns the website filter back on if it was on before. */
class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action ?: return
    if (action != Intent.ACTION_BOOT_COMPLETED && action != Intent.ACTION_MY_PACKAGE_REPLACED) return
    if (!BlockerPrefs.vpnWanted(context)) return
    if (VpnService.prepare(context) != null) return // approval was withdrawn; Anchor will ask again
    try {
      DnsVpnService.start(context)
    } catch (e: Exception) {
      // Android refused a background start; the filter comes back when Anchor is next opened.
    }
  }
}

package expo.modules.anchorblocker

import android.app.Activity
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.net.VpnService
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** The JavaScript side of the blocker: status, switching the website filter, and opening settings. */
class AnchorBlockerModule : Module() {
  private val vpnRequest = 7301
  private var pendingVpn: Promise? = null

  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("AnchorBlocker")

    Function("getStatus") {
      val c = context
      mapOf(
        "vpnOn" to DnsVpnService.running,
        "vpnWanted" to BlockerPrefs.vpnWanted(c),
        "vpnRevoked" to BlockerPrefs.revoked(c),
        "watcherOn" to watcherOn(c),
        "sitesBlocked" to BlockerPrefs.sitesBlocked(c),
        "appsClosed" to BlockerPrefs.appsClosed(c),
        "lastApp" to BlockerPrefs.lastApp(c),
        "lastAt" to BlockerPrefs.lastAt(c).toDouble(),
        "privateDnsStrict" to privateDnsStrict(c),
        "batteryFree" to batteryFree(c),
        "sdk" to Build.VERSION.SDK_INT,
        "xVideos" to BlockerPrefs.xVideos(c),
        "xAll" to BlockerPrefs.xAll(c),
      )
    }

    // Shows Android's "Allow Anchor to set up a VPN?" prompt the first time, then starts the filter.
    AsyncFunction("startWebFilter") { promise: Promise ->
      val c = context
      val ask = VpnService.prepare(c)
      if (ask == null) {
        DnsVpnService.start(c)
        promise.resolve(true)
      } else {
        pendingVpn?.resolve(false)
        pendingVpn = promise
        appContext.throwingActivity.startActivityForResult(ask, vpnRequest)
      }
    }.runOnQueue(Queues.MAIN)

    Function("stopWebFilter") {
      DnsVpnService.stop(context)
    }

    // While locked, Anchor's own pages in Android settings send the person back to the wait.
    // The app calls this with a time once the wait is over, and with 0 to lock again.
    Function("setUnlockedUntil") { at: Double ->
      BlockerPrefs.setUnlockedUntil(context, at.toLong())
    }

    // Switches the app watcher off (allowed for a service to do to itself). Returns false if it wasn't on.
    Function("stopWatcher") {
      val w = WatchService.instance ?: return@Function false
      w.disableSelf()
      true
    }

    // Android only lets the person switch an accessibility service on, so we open the right page.
    Function("openWatcherSettings") {
      val open = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(open)
    }

    // Where to switch on "Always-on VPN" and "Block connections without VPN".
    Function("openVpnSettings") {
      val open = Intent(Settings.ACTION_VPN_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(open)
    }

    // Extra protection on X. The app's lock decides when these may be turned off.
    Function("setX") { videos: Boolean, all: Boolean ->
      BlockerPrefs.setX(context, videos, all)
    }

    // Anchor's App info page: "Allow restricted settings" (Android 13+, for apps installed from a file)
    // and Battery > Unrestricted, so Samsung doesn't put the watcher to sleep.
    Function("openAppInfo") {
      val c = context
      val open = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", c.packageName, null))
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      c.startActivity(open)
    }

    // Android has no direct link to Private DNS; this opens the connections page that leads to it.
    Function("openNetworkSettings") {
      val c = context
      try {
        c.startActivity(Intent(Settings.ACTION_WIRELESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      } catch (e: Exception) {
        c.startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    }

    OnActivityResult { _, (requestCode, resultCode, _) ->
      if (requestCode != vpnRequest) return@OnActivityResult
      val p = pendingVpn ?: return@OnActivityResult
      pendingVpn = null
      if (resultCode == Activity.RESULT_OK) {
        DnsVpnService.start(context)
        p.resolve(true)
      } else {
        p.resolve(false)
      }
    }
  }

  /** Private DNS set to a named provider sends every lookup past the website filter. */
  private fun privateDnsStrict(c: Context): Boolean = try {
    Settings.Global.getString(c.contentResolver, "private_dns_mode") == "hostname"
  } catch (e: Exception) {
    false
  }

  /** Battery set to Unrestricted, so the phone won't stop the watcher to save power. */
  private fun batteryFree(c: Context): Boolean = try {
    val pm = c.getSystemService(Context.POWER_SERVICE) as PowerManager
    pm.isIgnoringBatteryOptimizations(c.packageName)
  } catch (e: Exception) {
    true
  }

  private fun watcherOn(c: Context): Boolean {
    val enabled = Settings.Secure.getString(c.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: return false
    val me = ComponentName(c, WatchService::class.java)
    return enabled.split(':').any { ComponentName.unflattenFromString(it) == me }
  }
}

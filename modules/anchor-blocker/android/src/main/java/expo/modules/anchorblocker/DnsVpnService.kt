package expo.modules.anchorblocker

import android.content.Context
import android.content.Intent
import android.net.VpnService
import android.os.ParcelFileDescriptor
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * Website filter. Android sends every app's DNS lookups (the step that turns "site.com" into an
 * address) to this service. Adult sites get "no such site"; everything else is asked of
 * Cloudflare's family DNS, which blocks adult sites as well. Only DNS is routed here: pages,
 * videos and messages never pass through Anchor.
 */
class DnsVpnService : VpnService() {
  companion object {
    const val ACTION_STOP = "expo.modules.anchorblocker.STOP"
    private const val VPN_ADDRESS = "10.111.222.1"
    private const val VPN_DNS = "10.111.222.53"
    private val UPSTREAM = listOf("1.1.1.3", "1.0.0.3")

    @Volatile
    var running = false
      private set

    fun start(c: Context) {
      c.startService(Intent(c, DnsVpnService::class.java))
    }

    fun stop(c: Context) {
      c.startService(Intent(c, DnsVpnService::class.java).setAction(ACTION_STOP))
    }
  }

  private var tun: ParcelFileDescriptor? = null
  private var reader: Thread? = null
  private var pool: ExecutorService? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      BlockerPrefs.setVpnWanted(this, false)
      shutdown()
      stopSelf()
      return START_NOT_STICKY
    }
    BlockerPrefs.setVpnWanted(this, true)
    BlockerPrefs.setRevoked(this, false)
    if (tun == null) open()
    return START_STICKY
  }

  private fun open() {
    val fd = try {
      Builder()
        .setSession("Anchor")
        .addAddress(VPN_ADDRESS, 32)
        .addDnsServer(VPN_DNS)
        .addRoute(VPN_DNS, 32)
        .setBlocking(true)
        .establish()
    } catch (e: Exception) {
      null
    }
    if (fd == null) {
      // Not approved yet (the user must accept Android's VPN prompt inside Anchor first).
      stopSelf()
      return
    }
    tun = fd
    running = true
    val workers = Executors.newFixedThreadPool(4)
    pool = workers
    val input = FileInputStream(fd.fileDescriptor)
    val output = FileOutputStream(fd.fileDescriptor)
    reader = Thread({
      val buf = ByteArray(32767)
      while (running) {
        val n = try {
          input.read(buf)
        } catch (e: Exception) {
          break
        }
        if (n <= 0) continue
        val packet = buf.copyOf(n)
        try {
          workers.execute { handle(packet, output) }
        } catch (e: Exception) {
          break
        }
      }
    }, "anchor-dns")
    reader?.start()
  }

  private fun handle(p: ByteArray, out: FileOutputStream) {
    if (p.size < 28) return
    if (((p[0].toInt() shr 4) and 0xF) != 4) return // IPv4 only
    val ihl = (p[0].toInt() and 0xF) * 4
    if (p[9].toInt() != 17 || p.size < ihl + 8) return // UDP only
    val dstPort = ((p[ihl + 2].toInt() and 0xFF) shl 8) or (p[ihl + 3].toInt() and 0xFF)
    if (dstPort != 53) return
    val totalLen = ((p[2].toInt() and 0xFF) shl 8) or (p[3].toInt() and 0xFF)
    val end = if (totalLen in (ihl + 8)..p.size) totalLen else p.size
    val query = p.copyOfRange(ihl + 8, end)
    if (query.size < 12) return
    val name = Dns.questionName(query)
    val answer = if (name != null && Blocklist.isBlockedDomain(name, BlockerPrefs.xVideos(this), BlockerPrefs.xAll(this))) {
      BlockerPrefs.countSite(this)
      Dns.notFound(query)
    } else {
      forward(query) ?: return
    }
    val reply = Dns.udpReply(p, ihl, answer)
    synchronized(out) {
      try {
        out.write(reply)
      } catch (e: Exception) {
        // The tunnel closed while we were answering.
      }
    }
  }

  private fun forward(query: ByteArray): ByteArray? {
    for (host in UPSTREAM) {
      try {
        DatagramSocket().use { s ->
          protect(s) // keep this socket outside the filter, or it would loop back to us
          s.soTimeout = 4000
          s.send(DatagramPacket(query, query.size, InetAddress.getByName(host), 53))
          val rb = ByteArray(4096)
          val rp = DatagramPacket(rb, rb.size)
          s.receive(rp)
          return rb.copyOf(rp.length)
        }
      } catch (e: Exception) {
        // Try the next server.
      }
    }
    return null
  }

  private fun shutdown() {
    running = false
    try {
      tun?.close()
    } catch (e: Exception) {
    }
    tun = null
    reader?.interrupt()
    reader = null
    pool?.shutdownNow()
    pool = null
  }

  override fun onRevoke() {
    // The filter was switched off from Android settings or by another VPN app.
    if (BlockerPrefs.vpnWanted(this)) BlockerPrefs.setRevoked(this, true)
    shutdown()
    super.onRevoke()
  }

  override fun onDestroy() {
    shutdown()
    super.onDestroy()
  }
}

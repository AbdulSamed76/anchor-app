package expo.modules.anchorblocker

/** Just enough DNS and IPv4/UDP handling for the website filter. */
object Dns {
  /** The name asked about in a DNS query, in lower case, or null if the query can't be read. */
  fun questionName(d: ByteArray): String? {
    val questions = ((d[4].toInt() and 0xFF) shl 8) or (d[5].toInt() and 0xFF)
    if (questions < 1) return null
    var i = 12
    val sb = StringBuilder()
    while (i < d.size) {
      val len = d[i].toInt() and 0xFF
      if (len == 0) return sb.toString().lowercase()
      if ((len and 0xC0) != 0) return null
      if (i + 1 + len > d.size) return null
      if (sb.isNotEmpty()) sb.append('.')
      for (k in 1..len) sb.append((d[i + k].toInt() and 0xFF).toChar())
      i += 1 + len
    }
    return null
  }

  /** A "no such site" (NXDOMAIN) answer to the query. */
  fun notFound(q: ByteArray): ByteArray {
    var end = 12
    while (end < q.size && q[end].toInt() != 0) end += (q[end].toInt() and 0xFF) + 1
    end = minOf(end + 5, q.size) // the zero byte, QTYPE and QCLASS
    val r = q.copyOf(end)
    r[2] = ((q[2].toInt() or 0x80) and 0xF9).toByte() // response; keep opcode and RD; clear AA and TC
    r[3] = 0x83.toByte() // recursion available, NXDOMAIN
    r[4] = 0
    r[5] = 1
    for (k in 6..11) r[k] = 0
    return r
  }

  /** Wraps a DNS answer in IPv4 + UDP headers addressed back to whoever sent the query packet. */
  fun udpReply(query: ByteArray, ihl: Int, payload: ByteArray): ByteArray {
    val total = 28 + payload.size
    val r = ByteArray(total)
    r[0] = 0x45.toByte()
    r[2] = (total shr 8).toByte()
    r[3] = total.toByte()
    r[6] = 0x40.toByte() // don't fragment
    r[8] = 64.toByte() // TTL
    r[9] = 17.toByte() // UDP
    System.arraycopy(query, 16, r, 12, 4) // source = the DNS address they asked
    System.arraycopy(query, 12, r, 16, 4) // destination = the app that asked
    val sum = checksum(r, 0, 20)
    r[10] = (sum shr 8).toByte()
    r[11] = sum.toByte()
    r[20] = query[ihl + 2]
    r[21] = query[ihl + 3]
    r[22] = query[ihl]
    r[23] = query[ihl + 1]
    val udpLen = 8 + payload.size
    r[24] = (udpLen shr 8).toByte()
    r[25] = udpLen.toByte()
    // UDP checksum 0 means "not used", which IPv4 allows.
    System.arraycopy(payload, 0, r, 28, payload.size)
    return r
  }

  private fun checksum(b: ByteArray, off: Int, len: Int): Int {
    var sum = 0L
    var i = off
    while (i < off + len - 1) {
      sum += (((b[i].toInt() and 0xFF) shl 8) or (b[i + 1].toInt() and 0xFF)).toLong()
      i += 2
    }
    if (len % 2 == 1) sum += ((b[off + len - 1].toInt() and 0xFF) shl 8).toLong()
    while ((sum shr 16) != 0L) sum = (sum and 0xFFFF) + (sum shr 16)
    return (sum.inv() and 0xFFFF).toInt()
  }
}

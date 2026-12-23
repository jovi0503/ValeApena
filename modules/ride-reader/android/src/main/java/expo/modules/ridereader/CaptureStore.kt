package expo.modules.ridereader

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

object CaptureStore {
  private const val PREFS = "ride_reader"
  private const val MAX_BYTES = 10L * 1024 * 1024
  private const val IDLE_GAP_MS = 3000L

  private val lastIdleAt = HashMap<String, Long>()
  private val lastLines = HashMap<String, List<String>>()

  private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  private fun pending(c: Context) = File(c.filesDir, "ride-reader/captures.jsonl")

  private fun sending(c: Context) = File(c.filesDir, "ride-reader/captures-sending.jsonl")

  fun isOn(c: Context) = prefs(c).getBoolean("upload", false)

  @Synchronized
  fun setOn(c: Context, on: Boolean) {
    prefs(c).edit().putBoolean("upload", on).apply()
    if (!on) clear(c)
  }

  @Synchronized
  fun add(c: Context, pkg: String, source: String, lines: List<String>, offers: Int) {
    if (!isOn(c)) return
    val texts = lines.filter { it.isNotBlank() }
    if (texts.isEmpty()) return
    val key = "$pkg:$source"
    if (lastLines[key] == texts) return
    val now = System.currentTimeMillis()
    if (offers == 0) {
      if (now - (lastIdleAt[key] ?: 0L) < IDLE_GAP_MS) return
      lastIdleAt[key] = now
    }
    val f = pending(c)
    if (f.length() >= MAX_BYTES) return
    lastLines[key] = texts
    f.parentFile?.mkdirs()
    val entry = JSONObject()
      .put("at", now)
      .put("pkg", pkg)
      .put("source", source)
      .put("parser", UberParser.VERSION)
      .put("offers", offers)
      .put("lines", JSONArray(texts))
    f.appendText(entry.toString() + "\n")
  }

  @Synchronized
  fun takeBatch(c: Context): String? {
    val s = sending(c)
    if (!s.exists()) {
      val p = pending(c)
      if (!p.exists() || p.length() == 0L) return null
      if (!p.renameTo(s)) return null
    }
    return s.readText()
  }

  @Synchronized
  fun confirmBatch(c: Context) {
    sending(c).delete()
  }

  @Synchronized
  fun pendingBytes(c: Context) = pending(c).length() + sending(c).length()

  @Synchronized
  fun clear(c: Context) {
    pending(c).delete()
    sending(c).delete()
    lastLines.clear()
    lastIdleAt.clear()
  }
}

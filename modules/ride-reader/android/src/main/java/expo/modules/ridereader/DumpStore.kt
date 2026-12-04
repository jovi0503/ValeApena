package expo.modules.ridereader

import android.content.Context
import java.io.File

object DumpStore {
  private const val PREFS = "ride_reader"
  private const val MAX_BYTES = 20L * 1024 * 1024

  private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun file(c: Context) = File(c.filesDir, "ride-reader/dumps.jsonl")

  fun isDebug(c: Context) = prefs(c).getBoolean("debug", false)

  fun setDebug(c: Context, on: Boolean) = prefs(c).edit().putBoolean("debug", on).apply()

  @Synchronized
  fun append(c: Context, line: String) {
    val f = file(c)
    if (f.length() >= MAX_BYTES) return
    f.parentFile?.mkdirs()
    f.appendText(line + "\n")
    val p = prefs(c)
    p.edit().putInt("count", p.getInt("count", 0) + 1).putLong("lastAt", System.currentTimeMillis()).apply()
  }

  fun stats(c: Context): Map<String, Any> {
    val p = prefs(c)
    val bytes = file(c).length()
    return mapOf(
      "count" to p.getInt("count", 0),
      "lastAt" to p.getLong("lastAt", 0L).toDouble(),
      "bytes" to bytes.toDouble(),
      "full" to (bytes >= MAX_BYTES),
    )
  }

  @Synchronized
  fun clear(c: Context) {
    file(c).delete()
    prefs(c).edit().remove("count").remove("lastAt").apply()
  }
}

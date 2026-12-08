package expo.modules.ridereader

import android.content.ContentValues
import android.content.Context
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

object DumpStore {
  private const val PREFS = "ride_reader"
  private const val MAX_BYTES = 20L * 1024 * 1024

  private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun file(c: Context) = File(c.filesDir, "ride-reader/dumps.jsonl")

  fun isDebug(c: Context) = prefs(c).getBoolean("debug", false)

  fun setDebug(c: Context, on: Boolean) = prefs(c).edit().putBoolean("debug", on).apply()

  fun hasConsent(c: Context) = prefs(c).getBoolean("consent", false)

  fun setConsent(c: Context, on: Boolean) = prefs(c).edit().putBoolean("consent", on).apply()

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
  fun export(c: Context): String? {
    val src = file(c)
    if (!src.exists() || src.length() == 0L) return null
    val stamp = SimpleDateFormat("yyyyMMdd-HHmmss", Locale.US).format(Date())
    val name = "valeapena-capturas-$stamp.jsonl"
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      val values = ContentValues().apply {
        put(MediaStore.Downloads.DISPLAY_NAME, name)
        put(MediaStore.Downloads.MIME_TYPE, "text/plain")
        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
      }
      val uri = c.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: return null
      c.contentResolver.openOutputStream(uri)?.use { out -> src.inputStream().use { it.copyTo(out) } } ?: return null
      return "Downloads/$name"
    }
    val dir = c.getExternalFilesDir(null) ?: return null
    val dest = File(dir, name)
    src.copyTo(dest, overwrite = true)
    return dest.absolutePath
  }

  @Synchronized
  fun clear(c: Context) {
    file(c).delete()
    prefs(c).edit().remove("count").remove("lastAt").apply()
  }
}

package expo.modules.ridereader

import android.graphics.Bitmap
import android.util.Log
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.Text
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions

class OcrReader {
  private val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)

  @Volatile
  var busy = false
    private set

  fun read(bitmap: Bitmap, onLines: (List<String>) -> Unit) {
    busy = true
    recognizer.process(InputImage.fromBitmap(bitmap, 0))
      .addOnSuccessListener { onLines(lines(it)) }
      .addOnFailureListener { Log.w(TAG, "ocr falhou", it) }
      .addOnCompleteListener {
        bitmap.recycle()
        busy = false
      }
  }

  fun close() = recognizer.close()

  private fun lines(text: Text): List<String> =
    text.textBlocks
      .flatMap { it.lines }
      .sortedWith(compareBy<Text.Line>({ it.boundingBox?.top ?: 0 }, { it.boundingBox?.left ?: 0 }))
      .map { it.text }

  private companion object {
    const val TAG = "RideReader"
  }
}

package expo.modules.ridereader

import android.content.Context
import java.io.File
import java.util.UUID
import org.json.JSONObject

object OfferQueue {
  private fun file(c: Context) = File(c.filesDir, "ride-reader/offers.jsonl")

  fun toJson(offer: Offer, at: Long): JSONObject = JSONObject()
    .put("id", UUID.randomUUID().toString())
    .put("detectedAt", at)
    .put("platform", offer.platform)
    .put("price", offer.price)
    .put("pickupKm", offer.pickupKm)
    .put("pickupMin", offer.pickupMin)
    .put("tripKm", offer.tripKm)
    .put("tripMin", offer.tripMin)
    .putOpt("passengerRating", offer.passengerRating)
    .putOpt("destinationText", offer.destinationText)

  @Synchronized
  fun add(c: Context, offers: List<Offer>) {
    if (offers.isEmpty()) return
    val f = file(c)
    f.parentFile?.mkdirs()
    val at = System.currentTimeMillis()
    f.appendText(offers.joinToString("") { toJson(it, at).toString() + "\n" })
  }

  @Synchronized
  fun read(c: Context): String {
    val f = file(c)
    if (!f.exists()) return "[]"
    return f.readLines().filter { it.isNotBlank() }.joinToString(",", "[", "]")
  }

  @Synchronized
  fun remove(c: Context, count: Int) {
    val f = file(c)
    if (!f.exists()) return
    val rest = f.readLines().filter { it.isNotBlank() }.drop(count)
    if (rest.isEmpty()) f.delete() else f.writeText(rest.joinToString("") { it + "\n" })
  }
}

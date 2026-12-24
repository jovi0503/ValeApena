package expo.modules.ridereader

import android.content.Context
import java.io.File
import java.util.UUID
import org.json.JSONObject

object OfferQueue {
  private fun file(c: Context) = File(c.filesDir, "ride-reader/offers.jsonl")

  fun toJson(offer: Offer, at: Long, id: String = UUID.randomUUID().toString()): JSONObject = JSONObject()
    .put("id", id)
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
  fun add(c: Context, offers: List<Pair<String, Offer>>) {
    if (offers.isEmpty()) return
    val at = System.currentTimeMillis()
    append(c, offers.joinToString("") { (id, o) -> toJson(o, at, id).toString() + "\n" })
  }

  @Synchronized
  fun addEvent(c: Context, event: TripTracker.Event) {
    val json = when (event) {
      is TripTracker.Event.Accepted -> JSONObject().put("event", "accepted").put("offerId", event.offerId)
      is TripTracker.Event.Completed ->
        JSONObject().put("event", "completed").put("offerId", event.offerId).put("finalPrice", event.finalPrice)
    }
    append(c, json.toString() + "\n")
  }

  private fun append(c: Context, text: String) {
    val f = file(c)
    f.parentFile?.mkdirs()
    f.appendText(text)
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

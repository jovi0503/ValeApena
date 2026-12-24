package expo.modules.ridereader

import kotlin.math.abs
import kotlin.math.roundToLong

class TripTracker {
  sealed interface Event {
    data class Accepted(val offerId: String) : Event
    data class Completed(val offerId: String, val finalPrice: Double) : Event
  }

  private class Seen(val id: String, val price: Double, var lastAt: Long, val duringPickup: Boolean) {
    var accepted = false
    var done = false
  }

  private val seen = ArrayDeque<Seen>()
  private var earnings: Double? = null
  private var lastPickupAt = Long.MIN_VALUE / 2

  fun offerSeen(id: String, price: Double, at: Long) {
    seen.firstOrNull { it.id == id }?.let {
      it.lastAt = at
      return
    }
    seen.addLast(Seen(id, price, at, at - lastPickupAt < PICKUP_MEMORY_MS))
    while (seen.size > MAX_SEEN) seen.removeFirst()
  }

  fun screen(texts: List<String>, at: Long): List<Event> {
    val out = mutableListOf<Event>()
    if (texts.any { PICKUP.containsMatchIn(it.trim()) }) {
      seen.lastOrNull()
        ?.takeIf { !it.accepted && !it.done && !it.duringPickup && at - it.lastAt in 0..ACCEPT_WINDOW_MS }
        ?.let {
          it.accepted = true
          out += Event.Accepted(it.id)
        }
      lastPickupAt = at
    }
    earningsOf(texts)?.let { value ->
      val before = earnings
      earnings = value
      if (before != null && value > before + 0.004) completed(cents(value - before), at)?.let { out += it }
    }
    return out
  }

  private fun completed(delta: Double, at: Long): Event? {
    val open = seen.filter { !it.done && at - it.lastAt in MIN_TRIP_MS..MAX_TRIP_MS }
    val pick = open.lastOrNull { abs(it.price - delta) < 0.005 }
      ?: open.firstOrNull { it.accepted && abs(it.price - delta) <= delta * TOLERANCE }
      ?: return null
    pick.done = true
    return Event.Completed(pick.id, delta)
  }

  companion object {
    private const val MAX_SEEN = 300
    private const val ACCEPT_WINDOW_MS = 6_000L
    private const val PICKUP_MEMORY_MS = 60_000L
    private const val MIN_TRIP_MS = 2 * 60_000L
    private const val MAX_TRIP_MS = 3 * 60 * 60_000L
    private const val TOLERANCE = 0.1
    private val PICKUP = Regex("^(Encontro com |Indo para o local|Retirando o item)")
    private val MONEY = Regex("^R\\$[\\s\\u00a0]?([\\d.]+,\\d{2})$")

    private fun cents(v: Double) = (v * 100).roundToLong() / 100.0

    fun earningsOf(texts: List<String>): Double? {
      val i = texts.indexOfFirst { it.trim() == "Página inicial" }
      if (i < 0) return null
      val m = MONEY.matchEntire(texts.getOrNull(i + 1)?.trim() ?: return null) ?: return null
      return m.groupValues[1].replace(".", "").replace(",", ".").toDoubleOrNull()
    }
  }
}

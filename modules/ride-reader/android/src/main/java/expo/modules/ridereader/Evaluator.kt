package expo.modules.ridereader

import java.text.Normalizer
import java.util.Locale
import kotlin.math.abs

data class Offer(
  val platform: String,
  val price: Double,
  val pickupKm: Double,
  val pickupMin: Double,
  val tripKm: Double,
  val tripMin: Double,
  val passengerRating: Double? = null,
  val destinationText: String? = null,
)

data class VehicleCosts(
  val fuelPrice: Double,
  val kmPerLiter: Double,
  val maintenancePerKm: Double = 0.0,
  val depreciationPerKm: Double = 0.0,
  val rentalPerKm: Double = 0.0,
)

data class Rules(
  val minPerKm: Double,
  val minPerHour: Double,
  val minProfit: Double,
  val maxPickupKm: Double,
  val maxPickupMin: Double,
  val minRating: Double? = null,
  val yellowTolerance: Double,
  val avoidDestinations: List<String> = emptyList(),
)

data class Evaluation(
  val color: String,
  val perKm: Double,
  val perHour: Double,
  val profit: Double,
  val profitPerHour: Double,
  val costPerKm: Double,
  val mainCriterion: String? = null,
  val mainReason: String? = null,
  val failed: List<String>,
)

object Evaluator {
  const val EPSILON = 1e-9

  private data class Check(val id: String, val ratio: Double, val reason: String)

  fun costPerKm(v: VehicleCosts): Double {
    val fuel = if (v.kmPerLiter > 0) v.fuelPrice / v.kmPerLiter else 0.0
    return fuel + v.maintenancePerKm + v.depreciationPerKm + v.rentalPerKm
  }

  fun normalizeText(s: String): String =
    Normalizer.normalize(s, Normalizer.Form.NFD)
      .replace(Regex("[̀-ͯ]"), "")
      .lowercase(Locale.ROOT)
      .trim()

  fun findAvoidedDestination(destination: String?, avoid: List<String>): String? {
    if (destination.isNullOrEmpty()) return null
    val dest = normalizeText(destination)
    return avoid.firstOrNull {
      val t = normalizeText(it)
      t.isNotEmpty() && dest.contains(t)
    }
  }

  fun evaluate(offer: Offer, vehicle: VehicleCosts, rules: Rules): Evaluation {
    val cpk = costPerKm(vehicle)
    val kmTotal = offer.pickupKm + offer.tripKm
    val minTotal = offer.pickupMin + offer.tripMin
    val hours = minTotal / 60

    val profit = offer.price - kmTotal * cpk
    val perKm = if (kmTotal > 0) offer.price / kmTotal else 0.0
    val perHour = if (hours > 0) offer.price / hours else 0.0
    val profitPerHour = if (hours > 0) profit / hours else 0.0

    fun result(color: String, criterion: String?, reason: String?, failed: List<String>) =
      Evaluation(color, perKm, perHour, profit, profitPerHour, cpk, criterion, reason, failed)

    if (!(offer.price > 0) || !(kmTotal > 0) || !(minTotal > 0)) {
      return result("red", "invalidData", "Dados da oferta incompletos", listOf("invalidData"))
    }

    val checks = mutableListOf<Check>()
    if (rules.minPerKm > 0) {
      checks += Check(
        "perKm",
        perKm / rules.minPerKm,
        "R$/km baixo: ${currency(perKm)} (mín. ${currency(rules.minPerKm)})",
      )
    }
    if (rules.minPerHour > 0) {
      checks += Check(
        "perHour",
        perHour / rules.minPerHour,
        "R$/hora baixo: ${currency(perHour)} (mín. ${currency(rules.minPerHour)})",
      )
    }
    if (rules.minProfit > 0) {
      checks += Check(
        "profit",
        profit / rules.minProfit,
        "Lucro baixo: ${currency(profit)} (mín. ${currency(rules.minProfit)})",
      )
    }
    val minRating = rules.minRating
    val rating = offer.passengerRating
    if (minRating != null && minRating > 0 && rating != null) {
      checks += Check(
        "rating",
        rating / minRating,
        "Nota baixa: ${number(rating, 2)} (mín. ${number(minRating, 2)})",
      )
    }
    if (rules.maxPickupKm > 0) {
      checks += Check(
        "pickupKm",
        if (offer.pickupKm > 0) rules.maxPickupKm / offer.pickupKm else Double.POSITIVE_INFINITY,
        "Embarque longe: ${km(offer.pickupKm)} (máx. ${km(rules.maxPickupKm)})",
      )
    }
    if (rules.maxPickupMin > 0) {
      checks += Check(
        "pickupMin",
        if (offer.pickupMin > 0) rules.maxPickupMin / offer.pickupMin else Double.POSITIVE_INFINITY,
        "Embarque demorado: ${min(offer.pickupMin)} (máx. ${min(rules.maxPickupMin)})",
      )
    }

    val yellowFloor = 1 - rules.yellowTolerance
    val failedChecks = checks.filter { it.ratio < 1 - EPSILON }
    val worst = failedChecks.minByOrNull { it.ratio }
    val failed = failedChecks.map { it.id }

    val avoided = findAvoidedDestination(offer.destinationText, rules.avoidDestinations)
    if (avoided != null) {
      return result("red", "avoidDestination", "Destino evitado: $avoided", listOf("avoidDestination") + failed)
    }
    if (worst == null) return result("green", null, null, failed)

    val color = if (worst.ratio < yellowFloor - EPSILON) "red" else "yellow"
    return result(color, worst.id, worst.reason, failed)
  }

  fun number(value: Double, decimals: Int = 2, trim: Boolean = false): String {
    if (!value.isFinite()) return "—"
    val fixed = String.format(Locale.US, "%.${decimals}f", abs(value))
    var intPart = fixed.substringBefore('.')
    var decPart = if (fixed.contains('.')) fixed.substringAfter('.') else ""
    if (trim) decPart = decPart.trimEnd('0')
    intPart = intPart.reversed().chunked(3).joinToString(".").reversed()
    val sign = if (value < 0 && fixed.toDouble() != 0.0) "-" else ""
    return sign + intPart + (if (decPart.isNotEmpty()) ",$decPart" else "")
  }

  fun currency(value: Double): String {
    if (!value.isFinite()) return "R$ —"
    val body = number(abs(value), 2)
    return (if (value < 0 && body != "0,00") "-R$ " else "R$ ") + body
  }

  fun km(value: Double) = "${number(value, 1, true)} km"

  fun min(value: Double) = "${number(value, 0)} min"
}

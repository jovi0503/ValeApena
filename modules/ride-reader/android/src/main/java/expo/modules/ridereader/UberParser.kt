package expo.modules.ridereader

object UberParser {
  const val VERSION = 1

  private val PRICE = Regex("""^R\$ ?(\d{1,4}(?:[.,]\d{1,2})?)$""")
  private val LEG = Regex("""^(\d+) ?min(?:utos?)? ?[•·-] ?([\d.,]+) ?km$""", RegexOption.IGNORE_CASE)
  private val RATING = Regex("""^(\d[.,]\d{1,2}) ?\(\d+\)$""")
  private val BUTTONS = setOf("tenho interesse", "aceitar", "verificado")

  fun parse(rawTexts: List<String>): List<Offer> {
    val texts = rawTexts.map { it.replace(' ', ' ').replace(Regex(" +"), " ").trim() }
    val offers = mutableListOf<Offer>()
    var i = 0
    while (i < texts.size) {
      val price = PRICE.matchEntire(texts[i])?.groupValues?.get(1)?.let(::decimal)
      var j = i + 1
      if (price == null) {
        i = j
        continue
      }
      val legs = mutableListOf<Pair<Double, Double>>()
      var rating: Double? = null
      var destination: String? = null
      while (j < texts.size && PRICE.matchEntire(texts[j]) == null) {
        val t = texts[j]
        val leg = LEG.matchEntire(t)
        if (leg != null) {
          legs += leg.groupValues[1].toDouble() to decimal(leg.groupValues[2])
          if (legs.size == 2) destination = texts.getOrNull(j + 1)?.takeIf(::isFreeText)
        }
        RATING.matchEntire(t)?.let { rating = decimal(it.groupValues[1]) }
        j++
      }
      if (legs.size >= 2) {
        offers += Offer(
          platform = "uber",
          price = price,
          pickupMin = legs[0].first,
          pickupKm = legs[0].second,
          tripMin = legs[1].first,
          tripKm = legs[1].second,
          passengerRating = rating,
          destinationText = destination,
        )
      }
      i = j
    }
    return offers
  }

  private fun isFreeText(t: String) =
    t.isNotEmpty() && t.lowercase() !in BUTTONS &&
      PRICE.matchEntire(t) == null && LEG.matchEntire(t) == null && RATING.matchEntire(t) == null

  fun decimal(s: String): Double =
    if (s.contains(',')) s.replace(".", "").replace(',', '.').toDouble() else s.toDouble()
}

package expo.modules.ridereader

object UberParser {
  const val VERSION = 7

  private val PRICE = Regex("""^(?:\S )?R\$ ?(\d{1,4}(?:[.,]\d{1,2})?)\d?$""")
  private val PRICE_DIGIT_LIKE = Regex("""(?<=[\d,.])[lI|]""")
  private val CEP = Regex("""\b\d{5}-\d{3}\b""")
  private val LEG = Regex("""(?:^|\s)(?:(\d{1,2}) ?h(?:oras?)?(?:\s*(\d{1,2}) ?min(?:utos?)?)?|(\d{1,3}) ?min(?:utos?)?)\s*(?:[•·*\-–.]\s*|\(\s*)?(\d{1,3}(?:[.,]\d{1,2})?) ?km\b""", RegexOption.IGNORE_CASE)
  private val RATING = Regex("""(?:^|\s)(\d[.,]\d{1,2}) ?\(\d+\)""")
  private val STAR_RATING = Regex("""[*★☆]\s?([1-5][.,]\d{1,2})\b(?! ?km)""")
  private val DIGIT_LIKE = Regex("""(?<=\d)[lI|]|[lI|](?=\d)|(?<![\p{L}\d])[lI|]{1,2}(?= ?min)""")
  private val BUTTONS = setOf("tenho interesse", "aceitar", "verificado")

  fun normalize(raw: String): String =
    raw.replace(' ', ' ').replace(' ', ' ').replace(Regex("\\s+"), " ").trim()

  fun parse(rawTexts: List<String>): List<Offer> {
    val texts = rawTexts.map(::normalize)
    val offers = mutableListOf<Offer>()
    var i = 0
    while (i < texts.size) {
      val price = priceIn(texts[i])
      var j = i + 1
      if (price == null) {
        i = j
        continue
      }
      val legs = mutableListOf<Pair<Double, Double>>()
      var rating: Double? = null
      var ratingAt = -1
      var destination: String? = null
      var legAt = -1
      while (j < texts.size && priceIn(texts[j]) == null) {
        val t = texts[j]
        val leg = findLeg(t)
        if (leg != null) {
          legs += leg
          if (legAt < 0) legAt = j
          if (legs.size == 2) destination = texts.getOrNull(j + 1)?.takeIf(::isFreeText)
        }
        (RATING.find(t) ?: STAR_RATING.find(t))?.let {
          rating = decimal(it.groupValues[1])
          if (ratingAt < 0) ratingAt = j
        }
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
      } else if (legs.size == 1 && isDelivery(texts, i)) {
        val cepAt = (legAt + 1 until j).firstOrNull { CEP.containsMatchIn(texts[it]) } ?: -1
        val from = when {
          cepAt >= 0 -> cepAt + 1
          ratingAt > legAt -> ratingAt + 1
          else -> j
        }
        val afterRating = texts.subList(from, j).firstOrNull { isFreeText(it) && !it.equals("brasil", ignoreCase = true) }
        offers += Offer(
          platform = "uber",
          price = price,
          pickupMin = 0.0,
          pickupKm = 0.0,
          tripMin = legs[0].first,
          tripKm = legs[0].second,
          passengerRating = rating,
          destinationText = afterRating,
        )
      }
      i = j
    }
    return offers
  }

  private fun isDelivery(texts: List<String>, priceAt: Int) =
    texts.subList(maxOf(0, priceAt - DELIVERY_LABEL_LOOKBACK), priceAt).any { it.contains("envio", ignoreCase = true) }

  private const val DELIVERY_LABEL_LOOKBACK = 5

  private fun findLeg(t: String): Pair<Double, Double>? {
    val m = LEG.find(DIGIT_LIKE.replace(t) { "1".repeat(it.value.length) }) ?: return null
    val (hours, hourMin, min, km) = m.destructured
    val total = if (hours.isEmpty()) min.toDouble() else hours.toDouble() * 60 + (hourMin.toDoubleOrNull() ?: 0.0)
    return total to decimal(km)
  }

  fun looksLikeOfferCard(rawLines: List<String>): Boolean =
    rawLines.map(::normalize).any { it.contains("aceitar", ignoreCase = true) || priceIn(it) != null }

  private fun priceIn(t: String): Double? =
    PRICE.matchEntire(PRICE_DIGIT_LIKE.replace(t, "1"))?.groupValues?.get(1)?.let(::price)

  private fun isFreeText(t: String) =
    t.isNotEmpty() && t.lowercase() !in BUTTONS &&
      priceIn(t) == null && findLeg(t) == null && RATING.find(t) == null && STAR_RATING.find(t) == null

  private fun price(s: String): Double =
    if (s.length >= 3 && s.none { it == ',' || it == '.' }) s.toDouble() / 100 else decimal(s)

  fun decimal(s: String): Double =
    if (s.contains(',')) s.replace(".", "").replace(',', '.').toDouble() else s.toDouble()
}

package expo.modules.ridereader

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class EvaluatorTest {
  private val fixtures: JSONObject by lazy {
    var dir: File? = File("").absoluteFile
    while (dir != null && !File(dir, "fixtures/evaluation-cases.json").exists()) dir = dir.parentFile
    JSONObject(File(dir ?: error("fixtures/ não encontrada"), "fixtures/evaluation-cases.json").readText())
  }

  private fun JSONObject.merged(key: String, case: JSONObject): JSONObject {
    val out = JSONObject(getJSONObject(key).toString())
    case.optJSONObject(key)?.let { o -> o.keys().forEach { out.put(it, o.get(it)) } }
    return out
  }

  private fun JSONObject.doubleOrNull(key: String): Double? = if (has(key) && !isNull(key)) getDouble(key) else null

  private fun JSONArray.strings() = (0 until length()).map { getString(it) }

  @Test
  fun `todas as fixtures compartilhadas`() {
    val cases = fixtures.getJSONArray("cases")
    assertTrue("pelo menos 15 casos", cases.length() >= 15)
    val defaults = fixtures.getJSONObject("defaults")

    for (i in 0 until cases.length()) {
      val c = cases.getJSONObject(i)
      val id = c.getString("id")
      val v = defaults.merged("vehicle", c)
      val r = defaults.merged("rules", c)
      val o = c.getJSONObject("offer")
      val e = c.getJSONObject("expected")

      val result = Evaluator.evaluate(
        Offer(
          platform = o.getString("platform"),
          price = o.getDouble("price"),
          pickupKm = o.getDouble("pickupKm"),
          pickupMin = o.getDouble("pickupMin"),
          tripKm = o.getDouble("tripKm"),
          tripMin = o.getDouble("tripMin"),
          passengerRating = o.doubleOrNull("passengerRating"),
          destinationText = if (o.has("destinationText")) o.getString("destinationText") else null,
        ),
        VehicleCosts(
          fuelPrice = v.getDouble("fuelPrice"),
          kmPerLiter = v.getDouble("kmPerLiter"),
          maintenancePerKm = v.doubleOrNull("maintenancePerKm") ?: 0.0,
          depreciationPerKm = v.doubleOrNull("depreciationPerKm") ?: 0.0,
          rentalPerKm = v.doubleOrNull("rentalPerKm") ?: 0.0,
        ),
        Rules(
          minPerKm = r.getDouble("minPerKm"),
          minPerHour = r.getDouble("minPerHour"),
          minProfit = r.getDouble("minProfit"),
          maxPickupKm = r.getDouble("maxPickupKm"),
          maxPickupMin = r.getDouble("maxPickupMin"),
          minRating = r.doubleOrNull("minRating"),
          yellowTolerance = r.getDouble("yellowTolerance"),
          avoidDestinations = r.getJSONArray("avoidDestinations").strings(),
        ),
      )

      assertEquals("$id color", e.getString("color"), result.color)
      assertEquals("$id failed", e.getJSONArray("failed").strings(), result.failed)
      assertEquals("$id mainCriterion", if (e.has("mainCriterion")) e.getString("mainCriterion") else null, result.mainCriterion)
      if (result.color == "green") assertNull("$id mainReason", result.mainReason)
      else assertNotNull("$id mainReason", result.mainReason)
      if (e.has("mainReason")) assertEquals("$id mainReason", e.getString("mainReason"), result.mainReason)

      val metrics = mapOf(
        "perKm" to result.perKm,
        "perHour" to result.perHour,
        "profit" to result.profit,
        "profitPerHour" to result.profitPerHour,
        "costPerKm" to result.costPerKm,
      )
      for ((name, actual) in metrics) {
        e.doubleOrNull(name)?.let { assertEquals("$id $name", it, actual, 0.01) }
      }
    }
  }

  @Test
  fun `formatação pt-BR igual à do app`() {
    assertEquals("R$ 1.234,50", Evaluator.currency(1234.5))
    assertEquals("-R$ 3,20", Evaluator.currency(-3.2))
    assertEquals("R$ 0,00", Evaluator.currency(-0.001))
    assertEquals("4,8 km", Evaluator.km(4.8))
    assertEquals("3 km", Evaluator.km(3.0))
    assertEquals("12 min", Evaluator.min(12.0))
  }
}

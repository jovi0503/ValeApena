package expo.modules.ridereader

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.File

class UberParserTest {
  private val fixtures: JSONObject by lazy {
    var dir: File? = File("").absoluteFile
    while (dir != null && !File(dir, "fixtures/screen-dumps/uber-radar.json").exists()) dir = dir.parentFile
    JSONObject(File(dir ?: error("fixtures/ não encontrada"), "fixtures/screen-dumps/uber-radar.json").readText())
  }

  @Test
  fun `capturas reais do radar`() {
    val cases = fixtures.getJSONArray("cases")
    for (i in 0 until cases.length()) {
      val c = cases.getJSONObject(i)
      val id = c.getString("id")
      val texts = c.getJSONArray("texts").let { a -> (0 until a.length()).map { a.getString(it) } }
      val expected = c.getJSONArray("expected").let { a ->
        (0 until a.length()).map {
          val e = a.getJSONObject(it)
          Offer(
            platform = "uber",
            price = e.getDouble("price"),
            pickupKm = e.getDouble("pickupKm"),
            pickupMin = e.getDouble("pickupMin"),
            tripKm = e.getDouble("tripKm"),
            tripMin = e.getDouble("tripMin"),
            passengerRating = if (e.has("passengerRating")) e.getDouble("passengerRating") else null,
            destinationText = if (e.has("destinationText")) e.getString("destinationText") else null,
          )
        }
      }
      assertEquals(id, expected, UberParser.parse(texts))
    }
  }

  @Test
  fun `números com ponto ou vírgula`() {
    assertEquals(4.1, UberParser.decimal("4.1"), 1e-9)
    assertEquals(10.01, UberParser.decimal("10,01"), 1e-9)
    assertEquals(1234.5, UberParser.decimal("1.234,5"), 1e-9)
  }

  @Test
  fun `card sem o segundo trecho não vira oferta`() {
    assertEquals(emptyList<Offer>(), UberParser.parse(listOf("R$ 8,07", "4 min • 1.1 km", "Tenho interesse")))
  }
}

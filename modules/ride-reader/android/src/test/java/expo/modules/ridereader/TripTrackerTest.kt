package expo.modules.ridereader

import expo.modules.ridereader.TripTracker.Event.Accepted
import expo.modules.ridereader.TripTracker.Event.Completed
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class TripTrackerTest {
  private val min = 60_000L
  private fun home(earnings: String) = listOf("Página inicial", "R$\u00a0$earnings", "Pesquisar locais", "Procurando viagens")
  private val pickup = listOf("Página inicial", "Encontro com Ana", "Aguardando usuário")

  @Test
  fun `lê o contador de ganhos da tela inicial`() {
    assertEquals(1060.5, TripTracker.earningsOf(listOf("Página inicial", "R$ 1.060,50"))!!, 0.001)
    assertNull(TripTracker.earningsOf(listOf("Página inicial", "Pesquisar locais")))
  }

  @Test
  fun `oferta seguida da busca do passageiro vira aceita e o ganho fecha a corrida`() {
    val t = TripTracker()
    assertEquals(emptyList<Any>(), t.screen(home("7,07"), 0))
    t.offerSeen("a", 11.07, 10_000)
    assertEquals(listOf(Accepted("a")), t.screen(pickup, 12_000))
    assertEquals(emptyList<Any>(), t.screen(pickup, 13_000))
    assertEquals(listOf(Completed("a", 11.07)), t.screen(home("18,14"), 12 * min))
  }

  @Test
  fun `oferta recusada não vira aceita, mas o ganho com o mesmo valor fecha`() {
    val t = TripTracker()
    t.screen(home("0,00"), 0)
    t.offerSeen("a", 6.01, 1_000)
    assertEquals(emptyList<Any>(), t.screen(home("0,00"), 3_000))
    assertEquals(listOf(Completed("a", 6.01)), t.screen(home("6,01"), 10 * min))
  }

  @Test
  fun `valor final diferente fica com a oferta aceita, dentro da tolerância`() {
    val t = TripTracker()
    t.screen(home("0,00"), 0)
    t.offerSeen("x", 13.37, 1_000)
    t.offerSeen("a", 12.66, 20_000)
    t.screen(pickup, 22_000)
    assertEquals(listOf(Completed("a", 13.08)), t.screen(home("13,08"), 20 * min))
  }

  @Test
  fun `oferta recusada durante a busca não vira aceita`() {
    val t = TripTracker()
    t.screen(pickup, 0)
    t.offerSeen("b", 9.0, 5_000)
    assertEquals(emptyList<Any>(), t.screen(pickup, 8_000))
  }

  @Test
  fun `contador zerado no dia seguinte não gera corrida`() {
    val t = TripTracker()
    t.offerSeen("a", 5.0, 0)
    t.screen(home("126,39"), 1_000)
    assertEquals(emptyList<Any>(), t.screen(home("0,00"), 10 * min))
    assertEquals(listOf(Completed("a", 5.0)), t.screen(home("5,00"), 11 * min))
  }
}

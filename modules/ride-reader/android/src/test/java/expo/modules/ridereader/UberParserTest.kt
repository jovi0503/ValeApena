package expo.modules.ridereader

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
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
  fun `texto lido por OCR com ícones virando letras`() {
    val lines = listOf(
      "17:27 •", "ROMA", "Salvador", "BR-324", "x", "Moto", "Exclusivo",
      "R$ 21,06", "O +R$ 5,50 incluído", "4 min • 1.3 km", "Rua Exemplo, Bairro, Salvador",
      "4,91 (917) e", "Verificado", "0 25 minutos • 10.3 km", "Rua Destino, 10, Bairro,", "Salvador", "Aceitar",
    )
    assertEquals(
      listOf(
        Offer(
          platform = "uber",
          price = 21.06,
          pickupKm = 1.3,
          pickupMin = 4.0,
          tripKm = 10.3,
          tripMin = 25.0,
          passengerRating = 4.91,
          destinationText = "Rua Destino, 10, Bairro,",
        ),
      ),
      UberParser.parse(lines),
    )
  }

  @Test
  fun `formato com distância entre parênteses e 1 lido como l`() {
    val lines = listOf(
      "Bairro Exemplo", "2 Moto Exclusivo", "X", "R$ 12,08", "4,96 (1022)", "Verificado",
      "9 +R$ 1,50 incluído", "7 min (4.4 km)", "Avenida Exemplo, Salvador,", "Salvador",
      "d 1l minutos (4.0 km)", "Rua Destino, 294, Santa,", "Cruz, Salvador", "Aceitar",
    )
    assertEquals(
      listOf(Offer("uber", 12.08, 4.4, 7.0, 4.0, 11.0, 4.96, "Rua Destino, 294, Santa,")),
      UberParser.parse(lines),
    )
  }

  @Test
  fun `nota com estrela e sem número de avaliações`() {
    val lines = listOf(
      "2 Moto", "X", "R$ 8,09", "* 4,69 9 +R$ 1,50 incluído", "7 min (3.5 km)",
      "Rua Exemplo,", "Bairro, Salvador", "5 minutos (1.7 km)", "R. Destino, 74, Bairro,", "Aceitar",
    )
    assertEquals(
      listOf(Offer("uber", 8.09, 3.5, 7.0, 1.7, 5.0, 4.69, "R. Destino, 74, Bairro,")),
      UberParser.parse(lines),
    )
  }

  @Test
  fun `envios moto com um trecho só usa o total da corrida`() {
    val lines = listOf(
      "Parque Exemplo", "Envios Moto", "X", "R$ 13,60", "O 29 min (13.6 km)", "Rua Coleta, 26 -",
      "Bairro, Salvador - BA,", "40000-000, Brasil", "* 4,91 (863)", "Rua Entrega,, 179", "Bairro,", "Salvador",
    )
    assertEquals(
      listOf(Offer("uber", 13.60, 0.0, 0.0, 13.6, 29.0, 4.91, "Rua Entrega,, 179")),
      UberParser.parse(lines),
    )
  }

  @Test
  fun `envios moto pula o verificado para achar a entrega`() {
    val lines = listOf(
      "ACUPE", "Envios Moto", "da", "X", "R$ 12,68", "O 34 min (12.7 km)", "R. Coleta, 69 - Bairro",
      "Salvador - BA,", "40000-000, Brasil", "* 4,94 (1379)", "Verificado", "Avenida Entrega, 185,",
      "Bairro, Salvador", "Aceitar",
    )
    assertEquals(
      listOf(Offer("uber", 12.68, 0.0, 0.0, 12.7, 34.0, 4.94, "Avenida Entrega, 185,")),
      UberParser.parse(lines),
    )
  }

  @Test
  fun `envios+ com dois trechos segue o formato normal`() {
    val lines = listOf(
      "Envios+", "Exclusivo", "X", "R$ 13,03", "★ 4,95 (75) O Verificado", "8 min (4.8 km)",
      "R. Coleta, Bairro, Salvador", "29 minutos (8.9 km)", "R. Entrega, 527,", "Bairro, Salvador", "Aceitar",
    )
    assertEquals(
      listOf(Offer("uber", 13.03, 4.8, 8.0, 8.9, 29.0, 4.95, "R. Entrega, 527,")),
      UberParser.parse(lines),
    )
  }

  @Test
  fun `card de moto com um trecho só não vira oferta`() {
    assertEquals(
      emptyList<Offer>(),
      UberParser.parse(listOf("2 Moto", "X", "R$ 9,00", "7 min (3.5 km)", "Rua Exemplo", "Aceitar")),
    )
  }

  @Test
  fun `mapa de dinâmico não vira oferta`() {
    assertEquals(
      emptyList<Offer>(),
      UberParser.parse(listOf("A lmin", "+R$ 2", "+R$ 1,", "Próxima viagem: +R$ 1,50", "R$ 350 está ativo")),
    )
  }

  @Test
  fun `acréscimo incluído não é confundido com o preço`() {
    assertEquals(emptyList<Offer>(), UberParser.parse(listOf("O +R$ 5,50 incluído", "4 min • 1.3 km", "25 min • 10.3 km")))
  }

  @Test
  fun `preço lido sem a vírgula usa os centavos`() {
    val lines = listOf(
      "2 Moto", "Exclusivo", "X", "R$ 1708", "9 +R$ 1,50 incluído", "7 min•3.1 km", "R. Exemplo, Bairro, Salvador",
      "4,91 (56)", "19 minutos 9.8 km", "Rua Destino, 50, Bairro, Salvador", "Aceitar",
    )
    assertEquals(
      listOf(Offer("uber", 17.08, 3.1, 7.0, 9.8, 19.0, 4.91, "Rua Destino, 50, Bairro, Salvador")),
      UberParser.parse(lines),
    )
  }

  @Test
  fun `envios com nota antes do trecho e preço com l sobrando`() {
    val lines = listOf(
      "ACUPE", "da", "Envios Moto", "X", "R$ 12,01l", "Verificado", "* 4,87 (1448)", "9 26 min (10.7 km)",
      "Rua Coleta, 1l -", "Centro, Salvador - BA,", "40000-000, Brasil", "Rua Entrega, 10, Bairro,", "Salvador", "Aceitar",
    )
    assertEquals(
      listOf(Offer("uber", 12.01, 0.0, 0.0, 10.7, 26.0, 4.87, "Rua Entrega, 10, Bairro,")),
      UberParser.parse(lines),
    )
  }

  @Test
  fun `preço com o último dígito lido como l`() {
    val lines = listOf(
      "Envios Moto", "X", "R$ 19,4l", "* 4,78 (557)", "9 37 min (20.3 km)", "R. Coleta, 112 -",
      "Bairro, Salvador - BA,", "40000-000", "Brasil", "Travessa Entrega, 17,", "Aceitar",
    )
    assertEquals(
      listOf(Offer("uber", 19.41, 0.0, 0.0, 20.3, 37.0, 4.78, "Travessa Entrega, 17,")),
      UberParser.parse(lines),
    )
  }

  @Test
  fun `card na tela mesmo sem oferta legível`() {
    assertEquals(true, UberParser.looksLikeOfferCard(listOf("Envios Moto", "R$ 12,01?", "oce Aceitar")))
    assertEquals(false, UberParser.looksLikeOfferCard(listOf("Solicitações (1) Nova", "99 Abastece", "Posto Vilas", "R$4.21", "Buscando")))
    assertEquals(false, UberParser.looksLikeOfferCard(listOf("ACUPE", "Próxima viagem: +R$ 1,50", "R$ 350 está ativo", "Você está online")))
  }

  @Test
  fun `preço inteiro curto continua inteiro`() {
    assertEquals(
      listOf(Offer("uber", 9.0, 3.1, 7.0, 9.8, 19.0, null, "Rua Destino")),
      UberParser.parse(listOf("R$ 9", "7 min • 3.1 km", "19 min • 9.8 km", "Rua Destino", "Aceitar")),
    )
  }

  @Test
  fun `corrida de 1 hora ou mais`() {
    assertEquals(
      listOf(
        Offer("uber", 85.4, 2.0, 6.0, 52.3, 65.0, null, "Rua Destino"),
        Offer("uber", 70.0, 1.5, 4.0, 40.0, 60.0, null, "Rua Longe"),
      ),
      UberParser.parse(
        listOf(
          "R$ 85,40", "6 min (2.0 km)", "1 h 5 min (52.3 km)", "Rua Destino", "Aceitar",
          "R$ 70,00", "4 minutos • 1.5 km", "1 h • 40.0 km", "Rua Longe", "Aceitar",
        ),
      ),
    )
  }

  @Test
  fun `99 moto com dinâmico colado no preço`() {
    val card = listOf(
      "X", "Moto", "2", "R$4,90 1,1x", "R$1,37/km", "0% de Taxa99 semanal",
      "9 R$0,52 Tarifa base dinâmica incl.", "t 4,83 310 corridas O CPF e Cartão verif.",
      "7 min (2,2 km)", "Loja Exemplo, Rua Coleta, 165 -", "Bairro", "3 min (1,4 km)",
      "Rua Destino, 55, Bairro", "Aceitar",
    )
    val expected = listOf(Offer("99", 4.9, 2.2, 7.0, 1.4, 3.0, 4.83, "Rua Destino, 55, Bairro"))
    assertEquals(expected, UberParser.parse(card, "99"))
    val noisy = card.map { if (it == "7 min (2,2 km)") "O7 min (2,2 km)" else if (it == "R$4,90 1,1x") "R$4,90 1,x" else it }
    assertEquals(expected, UberParser.parse(noisy, "99"))
  }

  @Test
  fun `99 embarque em metros e nota antes das corridas`() {
    assertEquals(
      listOf(Offer("99", 6.8, 0.17, 4.0, 5.0, 9.0, 4.94, "Travessa Destino, 23, Bairro")),
      UberParser.parse(
        listOf(
          "Bairro", "Moto", "R$6,80 41,1x", "R$1,32/km", "0% de Taxa99 semanal",
          "9 R$0,52 Tarifa base dinâmica incl.", "Cartāão verif.", "t 4,94- 969 corridas",
          "4 min (170 m)", "Posto Exemplo, Rua Coleta, 246 -", "Bairro", "9 min (5 km)",
          "Travessa Destino, 23, Bairro", "Aceitar",
        ),
        "99",
      ),
    )
  }

  @Test
  fun `99 sem dinâmico`() {
    assertEquals(
      listOf(Offer("99", 11.4, 2.3, 8.0, 10.4, 11.0, 4.95, "Condomínio Destino, Rua Exemplo")),
      UberParser.parse(
        listOf(
          "Moto", "3", "R$11,40", "0% de Taxa99 semanal", "R$0,86 Tarifa base dinâmica incl.",
          "t 4,95 590 corridas O Cartāão verif.", "8 min (2,3 km)", "Loja Exemplo, Rua Coleta",
          "Salvador", "11 min (10,4 km)", "Condomínio Destino, Rua Exemplo", "- Bairro, Salvador", "Aceitar",
        ),
        "99",
      ),
    )
  }

  @Test
  fun `99 entrega moto com nota sem corridas e ícone antes do destino`() {
    assertEquals(
      listOf(Offer("99", 10.4, 2.3, 9.0, 7.9, 17.0, 4.91, "Rua Destino, 35, Bairro")),
      UberParser.parse(
        listOf(
          "Bairro", "Entrega Moto", "R$10,40", "O 4,91 Perfil Premium", "9 min (2,3 km)",
          "Rua Coleta, 84, Bairro", "17 min (7,9 km)", "D", "Rua Destino, 35, Bairro", "Aceitar",
        ),
        "99",
      ),
    )
    assertEquals(
      listOf(Offer("99", 5.2, 1.6, 6.0, 3.1, 6.0, 4.95, "Rua Destino, 18, Bairro")),
      UberParser.parse(
        listOf(
          "Entrega Moto", "R$5,20", "4,95 O Cartão verif.", "6min (1,6 km)", "Loja Exemplo, Rua Coleta, 317 -",
          "di", "Bairro", "6 min (3,1 km)", "Rua Destino, 18, Bairro", "Aceitar",
        ),
        "99",
      ),
    )
  }

  @Test
  fun `99 entrega moto com nota numa linha depois do perfil`() {
    assertEquals(
      listOf(Offer("99", 6.4, 2.3, 9.0, 4.1, 8.0, 4.87, "Loja Destino - Bairro, Avenida")),
      UberParser.parse(
        listOf(
          "Entrega Moto", "R$6,40", "Perfil Essencial", "4,87", "9 min (2,3 km)", "LOJA COLETA -",
          "REVENDEDOR EXEMPLO", "8 min (4,1 km)", "Loja Destino - Bairro, Avenida", "Centenário, 2786", "Aceitar",
        ),
        "99",
      ),
    )
    assertEquals(
      listOf(Offer("99", 12.8, 3.3, 11.0, 8.6, 19.0, 4.92, "Rua Destino, 290, Bairro")),
      UberParser.parse(
        listOf(
          "Entrega Moto", "R$12,80", "Preço x1,1", "4,92", "Perfil Essencial", "11 min (3,3 km)",
          "Rua Coleta, 10", "19 min (8,6 km)", "Rua Destino, 290, Bairro", "Aceitar",
        ),
        "99",
      ),
    )
  }

  @Test
  fun `uber pacote com um trecho e destino depois da foto da entrega`() {
    assertEquals(
      listOf(Offer("uber", 16.19, 0.0, 0.0, 14.7, 34.0, null, "R. Destino, 275,")),
      UberParser.parse(
        listOf(
          "Bairro", "Pacote", "X", "R$ 16,19", "O 34 min (14.7 km)", "O 395- LOJA COLETA (2HS)",
          "a Foto da entrega", "R. Destino, 275,", "Bairro", "Salvador", "Aceitar",
        ),
      ),
    )
    assertEquals(
      listOf(Offer("uber", 12.88, 0.0, 0.0, 13.2, 33.0, null, "R. Destino, 62,")),
      UberParser.parse(
        listOf(
          "Pacote", "X", "V", "PE", "R$ 12,88", "ra", "O 33 min (13.2 km)", "O LOJA",
          "2 Confirmação do usuário", "a Foto da entrega", "R. Destino, 62,", "Aceitar",
        ),
      ),
    )
  }

  @Test
  fun `envios ignora confirmação do usuário ao achar o destino`() {
    assertEquals(
      listOf(Offer("uber", 14.18, 0.0, 0.0, 13.9, 35.0, 4.93, "Rua Destino, 474,")),
      UberParser.parse(
        listOf(
          "Envios Moto", "X", "R$ 14,18", "9 35 min (13.9 km)", "Rua Coleta, 10 -", "Bairro", "Salvador -",
          "BA", "40000-000", "Brasil", "★ 4,93 (79)", "2 Confirmação do usuário", "Rua Destino, 474,",
          "Bairro", "Salvador", "Aceitar",
        ),
      ),
    )
  }

  @Test
  fun `99 com cifrão lido como S e contagem no lugar do botão`() {
    val lines = listOf(
      "Moto", "RS9,40 1,9x", "R$1,62/km", "t 4,89 676 corridas", "CPF e Cartão verif.", "6 min (1,7 km)",
      "Rua Coleta, s/n", "9 min (4,1 km)", "Rua Destino, 44, Bairro", "Tentando encontrar (3s)",
    )
    assertEquals(
      listOf(Offer("99", 9.4, 1.7, 6.0, 4.1, 9.0, 4.89, "Rua Destino, 44, Bairro")),
      UberParser.parse(lines, "99"),
    )
    assertTrue(UberParser.looksLikeOfferCard(lines))
  }

  @Test
  fun `letra solta do OCR antes do destino é removida`() {
    val lines = listOf(
      "Envios Moto", "X", "R$ 8,33", "5,00 (100)", "9 20 min (8.3 km)", "R. Coleta, 10 -",
      "Bairro, Salvador - BA,", "40000-000, Brasil", "E R. Entrega, 297, Bairro,", "Aceitar",
    )
    assertEquals(
      listOf(Offer("uber", 8.33, 0.0, 0.0, 8.3, 20.0, 5.0, "R. Entrega, 297, Bairro,")),
      UberParser.parse(lines),
    )
  }

  @Test
  fun `card sem o segundo trecho não vira oferta`() {
    assertEquals(emptyList<Offer>(), UberParser.parse(listOf("R$ 8,07", "4 min • 1.1 km", "Tenho interesse")))
  }
}

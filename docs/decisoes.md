# Decisões e desvios do escopo

Registro do que foi decidido durante a implementação e onde o código difere do
documento de escopo (`escopo-avaliador-corridas.md`). Atualizar a cada mudança.

## Produto

| Decisão | Valor |
|---|---|
| Nome exibido | ValeApena |
| Pacote Android | `com.valeapena.app` (não pode mudar após publicar) |
| Público | carro + moto desde o início |
| Login | e-mail/senha; Google depois (precisa OAuth client no Google Cloud) |
| Supabase | migrations no repo; projeto ainda não criado |
| Design | provisório; tokens em `src/theme`, aguardando documento de design |

## Desvios técnicos

- **Rotas em `src/app/`** (não `app/`): convenção atual do Expo Router; mantém todo o código em `src/`.
- **`Evaluation.mainCriterion`**: campo extra com o id do critério principal. As fixtures comparam
  esse id (estável) em vez do texto, para o Kotlin não precisar reproduzir a mensagem exata.
- **Margem de ponto flutuante `EPSILON = 1e-9`** nas comparações de razão (ex.: 1,62/1,80). O
  `Evaluator.kt` deve usar o mesmo valor.
- **Limite ≤ 0 desativa o critério** (ex.: lucro mínimo 0 = não checa lucro).
- **Dados inválidos** (preço, km total ou minutos totais ≤ 0) → vermelho com critério `invalidData`,
  sem divisão por zero.
- **Destino evitado**: comparação sem acento e sem diferenciar maiúsculas; tem prioridade como motivo.
- **Ordem de `failed`**: avoidDestination, perKm, perHour, profit, rating, pickupKm, pickupMin.
- **`vehicles.rental_daily` e `vehicles.avg_km_per_day`**: novos campos para guardar a entrada do RF05
  (`rental_per_km` continua sendo o valor usado no cálculo).
- **`offers.main_reason`**: guardado para mostrar no histórico sem recalcular.
- **`updated_at` / `deleted_at`** em vehicles, rule_sets e offers: base para o sync (fase 3);
  exclusões são lógicas.
- **Exclusão de conta (RF03)**: Edge Function `delete-account` (precisa da service role, que nunca vai no app).
- **Modo local**: sem `.env.local` o app pula o login e funciona só com SQLite.
- **Regras por plataforma (RF14)**: uma regra ativa por escopo (Uber / 99 / ambas); a específica da
  plataforma tem prioridade sobre a geral.

## Pendentes de confirmação

- Valores padrão das regras (`src/core/rules.ts`, `DEFAULT_RULES`) — sugestões, não validadas em Salvador.
- Pacotes dos apps de motorista (`app_config`): `com.ubercab.driver` e `com.app99.driver` — confirmar no aparelho.

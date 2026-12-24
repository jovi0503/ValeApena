# Decisões e desvios do escopo

Registro do que foi decidido durante a implementação e onde o código difere do
documento de escopo (`escopo-avaliador-corridas.md`). Atualizar a cada mudança.

## Produto

| Decisão | Valor |
|---|---|
| Nome exibido | ValeApena |
| Pacote Android | `io.github.jovi0503.valeapena` (não pode mudar após publicar) |
| Público | carro + moto desde o início |
| Login | e-mail/senha; Google depois (precisa OAuth client no Google Cloud) |
| Supabase | migrations no repo; projeto ainda não criado |
| Design | Documento de Design Visual v1.0 aplicado (tema escuro, Poppins, ícones lucide) |
| Abas | Início · Histórico · Relatórios · Configurações; calculadora, veículos, regras e metas pelos atalhos da Home |
| Cabeçalho | só o logo (☰ e sino voltam quando houver função para eles) |
| Metas e insights | antecipados da fase 3, calculados com os dados locais |
| Logo e ícone | recriados aproximados (volante do lucide + texto); trocar pelos arquivos oficiais |

## Interpretações do design

- **Fonte**: Poppins (a mais próxima do documento; não estava especificada).
- **Motivo do veredito**: o design mostra frases genéricas ("Próxima do seu limite"); mantive o motivo
  específico do RF26 ("Embarque longe: 4,8 km (máx. 3 km)") e uso a frase genérica só no verde.
- **"vs. média da semana"**: lucro de hoje contra a média dos dias trabalhados nos 7 dias anteriores.
  Nos relatórios de 7/30 dias, compara com o período anterior de mesmo tamanho.
- **Gráfico Uber × 99**: lucro por hora em faixas de 3 h (só faixas com corridas). O verde-cana
  falha na faixa de luminosidade do validador de paleta, mas separação para daltonismo passa
  (ΔE 30); mantido por ser a cor da marca, com legenda e toque na barra para ver o valor.
- **Avaliador em tempo real**: card presente, interruptor desabilitado até o módulo nativo (fase 2).
- **Regras**: slider + caixa editável (digitar dá precisão; o slider dá agilidade).
- **Meta diária e nome**: guardados no aparelho (`expo-sqlite/kv-store`); irão para `profiles` no sync.
- Tema só escuro (o design não tem versão clara).

## Efeito de vidro (inspirado no Liquid Glass do iOS)

O Liquid Glass de verdade (refração) só existe no iOS 26; no Android é uma imitação:

- **Híbrido**: desfoque nativo (`expo-blur`, `dimezisBlurViewSdk31Plus`) só no cabeçalho e na
  barra de abas, onde o conteúdo rola por baixo. Android < 12 recebe só o véu translúcido, e lá o
  alvo do desfoque é uma `View` comum: com o `BlurTargetView` as telas não eram desenhadas (visto
  num moto g 5G, Android 11).
- **Cards, linhas e atalhos**: vidro desenhado (fundo fosco translúcido, reflexo em gradiente
  no topo e borda superior clara). Sem custo de GPU.
- **Fundo** (`AppBackground`): faixas de luz verde em SVG, fixas atrás de todas as telas.
- **Barras fora dos navegadores**: cabeçalho e abas são camadas no layout raiz, fora do
  `BlurTargetView` (o desfoque não pode conter a si mesmo). A barra de abas do navegador
  fica oculta; as telas reservam o espaço via `useChromeInsets()`.
- **Transição em fade** nas pilhas: com telas transparentes, o deslize lateral mostraria
  duas telas sobrepostas.
- Para desligar: trocar `colors.surface*` por cores opacas em `src/theme` e o `GlassBar` por
  um `View` sólido.

## Avaliador em tempo real (fase 2)

Módulo Expo local em `modules/ride-reader` (Kotlin). Serviço, manifesto e XML de acessibilidade ficam no
próprio módulo (o manifesto dele é mesclado no do app), então não há config plugin.

- **Overlay com `TYPE_ACCESSIBILITY_OVERLAY`** em vez de `TYPE_APPLICATION_OVERLAY`: uma permissão só
  (Acessibilidade), sem "sobrepor a outros apps"; o card some junto com o serviço e escapa das
  permissões extras de Xiaomi/Redmi. Toque fecha; arrastar move e a posição fica salva.
- **Pacotes lidos (RNF02)**: `com.ubercab.driver` e `com.app99.driver` (confirmado num moto g 5G), no XML de
  acessibilidade e em `RideAccessibilityService.PACKAGES`. Cada pacote é lido à parte (janelas agrupadas
  por pacote, parser escolhido pelo pacote), porque o motorista costuma rodar os dois e um pode aparecer
  por cima do outro.
- **99** (08/12/2026, 3 ofertas de Moto num moto g 5G com Android 11): a 99 **não entrega texto nenhum** da
  oferta para a Acessibilidade (a árvore vem com 19 nós e zero textos), em qualquer versão do Android. Ela só
  é lida pela imagem, e a árvore dela só é percorrida no modo debug, para gravar. O card fica na metade de
  baixo da tela, então o corte dos 30% de cima vale para as duas (e tira o "R$0,00" de ganhos do topo). O
  formato é o mesmo da Uber (preço, `8 min (2,3 km)` de embarque e de corrida, destino, "Aceitar"), então o
  `UberParser` lê as duas, recebendo a plataforma pelo pacote.
- **`UberParser` v8** (formatos vistos na 99): multiplicador do dinâmico colado no preço (`R$4,90 1,1x`,
  `R$6,80 1,]x`); distância em metros (`4 min (170 m)` = 0,17 km); ícone grudado no trecho (`O7 min`, o
  trecho não pode ser precedido de dígito, mas pode de letra); nota com número de corridas
  (`t 4,94- 969 corridas`). O `R$1,37/km` e o `R$0,52 Tarifa base dinâmica incl.` não viram preço.
- **`UberParser` v9** (08/12/2026, 9 ofertas de Moto e Entrega Moto da 99): a nota também é lida quando vem
  só com "Perfil" ou "verif." (`O 4,91 Perfil Premium`, `4,95 O Cartão verif.`, comum nas entregas); o
  destino é a primeira linha com 3+ caracteres nas duas depois do 2º trecho (o ícone vira `D` às vezes).
- **Quando o card do OCR some**: só conta como oferta na tela se aparecer o botão ("Aceitar" ou "Tenho
  interesse"); preço solto não conta, porque o mapa da 99 mostra o preço do combustível (`R$4.21`). Uma
  leitura sem o botão já fecha o card; se foi engano, a leitura seguinte mostra de novo.
- **Intervalo do print**: no Android 11 o `takeScreenshot()` só aceita um pedido por segundo (nas versões
  seguintes, ~3 por segundo). A 99 não dispara evento de acessibilidade quando a oferta aparece (15/12/2026,
  moto g 5G: 3 eventos em 2 min, nenhum nas ofertas), então o card só sai no próximo ciclo; com ciclo de
  1,15 s o atraso variava de 0,35 a 1,5 s. Do Android 12 em diante o ciclo é de 0,4 s (mínimo de 350 ms
  entre prints). No Android 11 o leitor escuta o som da oferta da 99 (`AudioPlaybackCallback`, sem
  permissão) e tira o print 250 ms depois (no vídeo, a oferta aparece ~130 ms depois do som; o print na hora
  pegava a tela em transição). Sem som, o ciclo é de 5 s para sobrar folga no limite de 1 print por segundo,
  e cai para 1,05 s por 4 s depois do som e enquanto o card está na tela. O MediaProjection no
  Android 11 também resolvia (testado: 134 a 349 ms), mas exige o aviso de compartilhar tela e a
  notificação fixa.
- **Leitura**: cada rajada de eventos vira uma leitura após 250 ms; só janelas dos pacotes acima. Falha de
  leitura é logada e nunca derruba o serviço (RNF09).
- **`Evaluator.kt`** espelha `src/core/types.ts`, `evaluate.ts` e `format.ts`; os dois passam pelas mesmas
  fixtures (`EvaluatorTest`). Mudou um, muda o outro.
- **Configuração**: o app envia veículo e regras ativos (`syncConfig`) a cada `load()` do store; o serviço
  avalia a partir do cache em SharedPreferences, sem depender do JS.
- **`UberParser` v1** (Radar de viagens, Uber Moto, Salvador, 04/12/2026): um card começa num `R$ valor`
  (os `+R$` do mapa de dinâmico ficam de fora) e vai até o próximo; o 1º trecho `min • km` é o embarque, o
  2º é a corrida, o texto depois do 2º é o destino. Km vem com ponto (`4.1 km`) e preço com vírgula.
  Fixtures anonimizadas em `fixtures/screen-dumps/uber-radar.json` (`UberParserTest`).
- **`UberParser` v2** (04/12/2026): os trechos `min • km` e a nota passam a ser procurados dentro da
  linha, não mais a linha inteira, porque o OCR cola os ícones do card no texto (`0 25 minutos • 10.3 km`,
  `4,91 (917) e`). O preço continua exigindo a linha inteira, com no máximo um caractere solto antes,
  para o `+R$ 5,50 incluído` não virar preço. Aceita `•`, `·`, `-`, `*` ou nada entre min e km.
- **Leitura por imagem (Android 16+)**: no Android 16 a Uber não entrega o texto do card de oferta para
  serviços de acessibilidade que não são ferramentas de acessibilidade (`accessibilityDataSensitive`,
  aplicado automaticamente a views com `filterTouchesWhenObscured`). Visto em POCO X7 Pro e POCO M6 Pro
  (Android 16, HyperOS 3), com a mesma Uber 4.608 que funciona num moto g 5G com Android 11. Declarar
  `isAccessibilityTool="true"` foi descartado: a Play rejeita e o Play Protect bloqueia app que não é
  de acessibilidade. Solução híbrida: a acessibilidade continua lendo onde consegue; com a leitura por
  imagem ligada (MediaProjection em serviço de primeiro plano, tela inteira), enquanto a Uber estiver
  em primeiro plano o serviço lê um quadro a cada ~0,9 s, corta os 30% de cima e passa pelo OCR do
  ML Kit (`text-recognition`, modelo embutido, sem internet). As linhas vão para o mesmo `UberParser`,
  avaliação, card e histórico. Se a acessibilidade achou oferta nos últimos 3 s, o OCR espera. Card
  mostrado pelo OCR some depois de 2 leituras seguidas em que a tela não tem mais "Aceitar" nem preço;
  leitura com oferta ilegível não fecha o card. Além do ciclo, cada evento de acessibilidade da Uber
  dispara uma leitura 150 ms depois (no mínimo 300 ms entre leituras), e a captura é reduzida para 720 px
  de largura: o card aparece em menos de meio segundo (POCO M6 Pro, leituras de 100 a 450 ms). O leitor
  do ML Kit é criado sob demanda dentro de `try/catch` (no release com R8 ele derrubava o serviço ao
  conectar); `consumer-rules.pro` mantém as classes do ML Kit. A leitura por imagem só funciona com a
  Acessibilidade ligada, porque é o serviço de acessibilidade que sabe se a Uber está na frente, roda o
  OCR e desenha o card (`TYPE_ACCESSIBILITY_OVERLAY`); a tela avisa quando ela está desligada.
- **Print pela Acessibilidade (08/12/2026, em teste)**: no Android 11+ a imagem vem do `takeScreenshot()` do
  próprio serviço (`canTakeScreenshot="true"`), sem MediaProjection: sem pedir permissão de novo, sem aviso
  de tela compartilhada, sem serviço em primeiro plano e sem cair ao atualizar o app ou (esperado) ao
  bloquear a tela. Mesmo caminho do projeto open source vale-a-corrida, conferido com a Uber escondendo o
  texto num Xiaomi com Android 15; no Android 16 ainda falta confirmar. O MediaProjection fica como
  reserva: é o único caminho no Android 7 a 10 e, se ligado pelo botão "Usar compartilhamento de tela",
  tem prioridade. O Android às vezes não responde ao print (visto pelo vale-a-corrida no Xiaomi): passados
  1,5 s, a leitura é dada por perdida e outra é pedida. Depois de 3 falhas seguidas a tela mostra o
  motivo e oferece o compartilhamento de tela. O Android aceita no máximo ~3 prints por segundo, então o
  intervalo mínimo entre leituras subiu para 350 ms. Antes do OCR o card do ValeApena é pintado de
  preto no quadro (vale para os dois caminhos), para o OCR não ler o próprio card.
- **`UberParser` v3 a v6** (07/12/2026, ajustado com leituras reais no POCO M6 Pro):
  - Formato novo dos trechos com a distância entre parênteses: `7 min (4.4 km)`.
  - `l`, `I` e `|` grudados em números viram `1` (`1l minutos`, `R$ 19,4l`); um dígito sobrando depois
    dos centavos é ignorado (`R$ 12,01l`, ícone colado no preço do Envios).
  - Preço sem separador com 3 ou mais dígitos conta os dois últimos como centavos (`R$ 1708` = 17,08),
    porque o OCR às vezes perde a vírgula e a oferta da Uber sempre mostra centavos.
  - Nota com estrela e sem número de avaliações (`* 4,69`).
  - Espaço sem quebra (U+00A0, U+202F) vira espaço comum antes das regex: o `\s` do Java não o reconhece.
  - **Envios Moto** mostra um trecho só (a entrega inteira): se o card tem um trecho e "envio" aparece nas
    5 linhas antes do preço, ele vira oferta com busca 0 e viagem = o trecho. O destino é o primeiro
    endereço depois da linha com o CEP da coleta. Envios+ tem dois trechos e segue o formato normal.
- **`UberParser` v7** (08/12/2026): trechos de 1 h ou mais (`1 h 5 min (52.3 km)`, `1 h • 40.0 km`) viram
  minutos (65, 60). O formato foi deduzido, ainda não visto numa leitura real.
- **Histórico de ofertas do OCR**: a mesma oferta lida pelo OCR é identificada só pelo preço (o resto
  varia de uma leitura para outra) e não entra de novo no histórico por 2 min.
- **Deduplicação (RF22)**: a mesma lista de ofertas não reaparece por 20 s. **RF27**: o card some quando
  uma tela "cheia" (mais de 20 nós) da Uber não tem oferta; telas quase vazias de transição não fecham.
- **Modo debug (RF21)**: grava os textos em `files/ride-reader/dumps.jsonl` (interno do app) até 20 MB.
  O botão "Exportar capturas" copia o arquivo para Downloads (`valeapena-capturas-<data>.jsonl`). Com a
  leitura por imagem ligada, as linhas do OCR também entram (`source: "ocr"`). O serviço loga cada leitura
  na tag `RideReader` (`adb logcat -s RideReader`).
- **Forçar a parada do app desliga a Acessibilidade** (visto no emulador). Atualizar o app não desliga.
- **Histórico das ofertas lidas**: o serviço grava cada oferta nova em `files/ride-reader/offers.jsonl`
  (a mesma oferta não entra de novo por 10 min) e o app importa a fila a cada sincronização, avaliando
  com o veículo e as regras ativos. Entram como origem `auto` e status `expired` ("Expirada"), porque o
  app não sabe se o motorista aceitou na Uber; ele marca "Aceita" no detalhe. O id é gerado no celular,
  então importar duas vezes não duplica. Ofertas simuladas não entram.
- **Aviso de destaque (política da Play para Acessibilidade)**: a tela do avaliador mostra o que é lido,
  de quais apps, onde os dados ficam e que o app não age sozinho, com o botão "Concordo e continuar". O
  aceite fica nas preferências do módulo (`consent`); sem ele o serviço ignora os eventos e não roda o
  OCR, mesmo que a Acessibilidade tenha sido ligada direto nas configurações do Android.
- **Ferramentas de teste só em builds de teste**: `EXPO_PUBLIC_TEST_TOOLS=1` (perfis `development` e
  `preview` do `eas.json` e o `.env` local) mostra "em testes" e o modo debug com exportação. No build de
  produção o modo debug é desligado ao abrir a tela. "Testar o semáforo" fica para todos. Os logs com o
  texto da tela (`ocr …`, `tela …`) só saem com o modo debug ligado.
- **`SYSTEM_ALERT_WINDOW` bloqueada** (`android.blockedPermissions`): vinha de dependência e não é usada;
  o card é `TYPE_ACCESSIBILITY_OVERLAY`.
- **Xiaomi/HyperOS congela o app em segundo plano** (GreezeManager/SmartPower, ~3 s depois de o app
  sumir da tela), inclusive o serviço de Acessibilidade. Defesas: `ReadingService` em primeiro plano
  (`specialUse`, notificação "ValeApena lendo ofertas" com "Parar") enquanto a leitura por imagem estiver
  ligada no Android 11+, e o guia/tela do avaliador pedindo bateria "Sem restrições" (abre direto a tela
  do MIUI) e início automático. `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` não é usada por causa da política
  da Play.
- **Leitura presa do ML Kit**: se uma leitura passa de 3 s, o leitor é descartado e recriado, e o resultado
  atrasado é ignorado.
- **Ruído do OCR entre leituras**: com o card aberto, uma leitura com o mesmo preço e só um número
  diferente (ex.: "11 km" no lugar de "1.1 km") não troca o card nem grava de novo no histórico. A nota
  que aparece numa leitura seguinte completa o card. "RS" é aceito como "R$", e "Tentando encontrar" da
  99 mantém o card aberto.
- **Guia "Configurar o avaliador"** (`/realtime-guide`): abre sozinho na primeira vez que o Início aparece
  (se algo não estiver pronto) e fica no botão "Guia passo a passo" do avaliador. Cada passo abre a tela
  certa do Android e confere sozinho quando volta: aviso, Acessibilidade, notificação, leitura, bateria,
  início automático (Xiaomi) e teste do semáforo.
- **Envio de telas por convite** ("Ajudar a melhorar o leitor"): só aparece para contas em
  `capture_testers` (função `can_send_captures`). Com aceite explícito, o serviço grava o texto lido
  (OCR e árvore) em `captures.jsonl`, sem repetir a mesma tela e com no máximo uma tela a cada 3 s fora
  das ofertas, até 10 MB. O app envia em lotes para `screen_captures` quando abre (o JS não roda em
  segundo plano). Motorista só insere, não lê; a leitura é pela CLI (`supabase db query --remote
  --read-only`). Linhas com mais de 30 dias são apagadas a cada envio. Desligar apaga o que ainda não
  foi enviado. Objetivo: ter telas reais depois do aceite para detectar corrida aceita e valor final.
  Primeiro teste (23/12, conta wmjs.contato, Uber no POCO X7 Pro): 108 telas, cerca de 31 KB em 4 min,
  OCR e árvore. Vieram Passe para Motoristas, Ganhos, Carteira, tela inicial ("Você está
  online/offline", "Procurando viagens", "Radar de Viagens") e 5 ofertas (4 Envios Moto, 1 Moto
  Priority), todas recusadas ou expiradas; ainda faltam telas de corrida aceita e de valor final.
  Achados: "Próxima viagem: +R$ X · Preço dinâmico mínimo" é aviso de preço dinâmico na tela inicial,
  não corrida na fila, então não serve sozinho como sinal de aceite no meio de outra corrida; e cada
  oferta gera de 10 a 15 linhas em poucos segundos, porque o ruído do OCR fura a regra de não repetir a
  tela (limitar a uma linha por segundo durante a oferta fica para depois).
- **Corrida aceita e valor final na Uber** (`TripTracker`, 24/12/2026, a partir das 2.252 telas enviadas em
  23/12 pelo POCO X7 Pro): a tela inicial da Uber mostra na árvore o ganho do dia logo depois de "Página
  inicial" (`R$ 46,23`), e ele sobe exatamente o valor de cada corrida concluída, segundos depois do fim
  (10 corridas, de R$ 0 a R$ 126,39). A oferta vira **aceita** quando, até 6 s depois de sumir, aparece
  "Encontro com", "Indo para o local" ou "Retirando o item" (recusada volta para "Procurando viagens"); não
  vale se a oferta chegou durante uma busca, porque recusar volta para a mesma tela. Quando o ganho do dia
  sobe, a diferença é o **valor final**: vai para a oferta vista de 2 min a 3 h antes com o mesmo valor
  (7 de 10 bateram nos centavos) ou, sem valor igual, para a aceita mais antiga com até 10% de diferença
  (12,66 → 13,08). O serviço grava eventos `accepted`/`completed` na mesma fila das ofertas e o app marca a
  oferta como aceita com o valor final ao importar. Nos dados de 23/12, 9 dos 10 ganhos acharam a oferta;
  corridas aceitas no meio de outra só são marcadas pelo valor final. Ainda só na Uber: falta tela da 99. **Pendente de teste em celular** (só validado com as telas de 23/12 e testes unitários).

Limitações conhecidas:

- Pela acessibilidade só o Radar foi capturado; o card de oferta com "Aceitar" só foi visto pelo OCR
  (Android 16).
- Ofertas lidas sem veículo ou regra ativa são descartadas na importação.
- 99: só Moto e Entrega Moto vistas até agora (carro, Food e a lista "N corrida(s) nas opções de
  corridas" ainda não).
- Leitura por imagem pelo compartilhamento de tela (Android 7 a 10, ou reserva): o Android pede a
  permissão de novo a cada vez que ela é ligada e mostra o aviso de tela compartilhada; atualizar o app
  também encerra a leitura. O OCR pode errar um dígito de vez em
  quando. Ainda não sabemos se o HyperOS ou o
  Android encerram a captura quando a tela bloqueia.

## Conta, e-mails e privacidade

- **Site no GitHub Pages** (branch `gh-pages`, https://jovi0503.github.io/ValeApena/): política de
  privacidade (`index.html`), `confirmado.html` (destino do link de confirmação do cadastro) e
  `redefinir-senha.html` (cria a nova senha com o supabase-js do CDN e a chave publishable). O `main`
  continua só com o README. Links no app em `src/core/links.ts`; Configurações e o aviso da
  Acessibilidade abrem a política.
- **Supabase Auth**: Site URL `…/confirmado.html` e Redirect URLs `https://jovi0503.github.io/ValeApena/**`.
  O app passa `emailRedirectTo` no cadastro e `redirectTo` no "Esqueci a senha", sem depender do Site URL.
  O fluxo é o implícito (tokens no `#` da URL); as páginas limpam o endereço depois de ler.
- **E-mails**: SMTP do Gmail do responsável (senha de app, `smtp.gmail.com:465`, remetente "ValeApena"),
  porque o Supabase só deixa editar os modelos com SMTP próprio e não há domínio por enquanto. Limite do
  Gmail: cerca de 500 e-mails por dia. Os modelos em português estão em `supabase/templates/` e são
  colados à mão em Authentication → Emails (Confirm sign up e Reset password).
- **Exclusão de conta**: no app (Configurações) ou por e-mail ao responsável, atendida em até 15 dias pelo
  painel do Supabase; a política informa os dois caminhos.
- **Backup automático desligado** (`android.allowBackup: false`): sessão e banco local não vão para o
  backup do Google; os dados voltam pela conta ao entrar de novo.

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
- **Recarga do elétrico**: `vehicles.charge_home_price`, `charge_public_price` e `charge_home_share`
  (0 a 1) guardam a entrada do formulário, nulos quando vazios ou quando o veículo não é elétrico. O
  `fuel_price` do elétrico é a média ponderada (casa × % em casa + rua × resto), então o avaliador e o
  `Evaluator.kt` não mudaram.
- **`offers.main_reason`**: guardado para mostrar no histórico sem recalcular.
- **`updated_at` / `deleted_at`** em vehicles, rule_sets e offers: base para o sync; exclusões são
  lógicas.
- **Sincronização (RF32)**, em `src/services/sync.ts`: roda ao abrir o app, ao voltar para ele e ao ir
  para segundo plano. Puxa o que mudou no servidor desde o último `updated_at` visto (cursor no
  kv-store) e envia as linhas com `synced = 0`. Conflito: vence o `updated_at` mais recente. Depois de
  puxar, deixa um só veículo ativo (e uma regra ativa por escopo), o mais recente, para respeitar os
  índices únicos do servidor; o envio manda os inativos primeiro pelo mesmo motivo.
- **Aparelho novo ou depois do logout**: sem veículo ativo, o app espera a primeira sincronização antes
  de decidir se mostra o onboarding. Com veículo, sincroniza em segundo plano.
- **Sair da conta** envia o que falta e apaga os dados locais; sem conexão, não sai (para não perder
  dados). Excluir a conta também apaga os dados locais.
- **Exclusão de conta (RF03)**: Edge Function `delete-account` (precisa da service role, que nunca vai no app).
- **Modo local**: sem `.env.local` o app pula o login e funciona só com SQLite.
- **Regras por plataforma (RF14)**: uma regra ativa por escopo (Uber / 99 / ambas); a específica da
  plataforma tem prioridade sobre a geral.

## Pendentes de confirmação

- Valores padrão das regras (`src/core/rules.ts`, `DEFAULT_RULES`) — sugestões, não validadas em Salvador.
- Médias do veículo (`DEFAULT_VEHICLE`, `DEFAULT_FUEL_PRICE`, `DEFAULT_CHARGING`): consumo por tipo e
  combustível (carro: gasolina 12 km/l, etanol 8,5, GNV 13 km/m³, elétrico 6,5 km/kWh; moto: gasolina
  35, etanol 25, GNV 35, elétrico 30 km/kWh), gasolina R$ 6,30, recarga em casa R$ 1,00/kWh e na rua
  R$ 2,50/kWh com 80% em casa, 200 km/dia carro / 150 moto. O cadastro pede só nome, tipo e próprio/alugado;
  o resto é opcional e cai nessas médias quando vazio.

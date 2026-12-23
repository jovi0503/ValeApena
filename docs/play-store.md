# Play Store: textos, declarações e vídeo

Textos prontos para colar no Play Console. Os limites de caracteres já foram conferidos.

## 1. Ficha da loja (Presença na loja → Ficha principal)

**Nome do app** (até 30)

```
ValeApena: avalie corridas
```

**Descrição curta** (até 80)

```
Semáforo na tela: saiba na hora se a corrida dá lucro antes de aceitar.
```

**Descrição completa** (até 4.000)

```
Chega a oferta, você tem poucos segundos para decidir. O ValeApena faz a conta por você e mostra um semáforo por cima da oferta:

🟢 VALE A PENA
🟡 TALVEZ
🔴 NÃO VALE

A avaliação usa os custos reais do seu veículo e as suas regras. Não é chute: é o lucro de verdade daquela corrida.

COMO FUNCIONA
• Cadastre seu carro ou moto: combustível (gasolina, etanol, GNV ou elétrico), consumo, aluguel e outros custos. O que você não souber, o app preenche com médias.
• Defina o que é uma boa corrida para você: valor mínimo por km, por hora, lucro, distância até o passageiro e nota mínima.
• Ligue o avaliador em tempo real. Quando uma oferta aparecer no app de motorista, o semáforo aparece em cima dela com o lucro, o valor por km e por hora.

FUNCIONA COM
• App de motorista da Uber (corridas e Envios)
• App de motorista da 99 (corridas e entregas)
• Carro e moto

MAIS FERRAMENTAS
• Calculadora de corrida: simule qualquer oferta à mão.
• Histórico de ofertas: todas as ofertas avaliadas, com o que você aceitou e recusou.
• Relatórios: ganhos por dia e semana, evolução semanal, melhor faixa de horário e as ofertas boas que você deixou passar.
• Metas: acompanhe sua meta diária de ganhos.

SEUS DADOS
O ValeApena usa o serviço de Acessibilidade do Android só para ler as telas de oferta dos apps de motorista da Uber e da 99 e mostrar o semáforo. Nenhum outro app é lido. O app não toca na tela e não aceita nem recusa corridas por você: a decisão é sempre sua. As ofertas ficam no seu histórico e na sua conta, não são vendidas nem compartilhadas.

Política de privacidade: https://jovi0503.github.io/ValeApena/

O ValeApena é um app independente e não tem ligação com a Uber nem com a 99.
```

**Categoria:** Produtividade. Alternativa: Mapas e navegação.
**E-mail de contato:** jvssaa400@gmail.com
**Política de privacidade:** https://jovi0503.github.io/ValeApena/

**Imagens que a loja pede**

- Ícone 512×512 PNG.
- Imagem de destaque 1024×500 PNG ou JPG.
- De 2 a 8 capturas de tela do celular (de 320 a 3.840 px, proporção até 2:1). Sugestão de ordem:
  1. Semáforo verde por cima de uma oferta ("VALE A PENA").
  2. Semáforo vermelho ("NÃO VALE") com o motivo.
  3. Início com o resumo do dia.
  4. Cadastro de veículo e custos.
  5. Regras de avaliação.
  6. Relatórios.
  7. Histórico de ofertas.
- Nas capturas com oferta, esconda o nome e o endereço do passageiro.

## 2. Conteúdo do app (Política → Conteúdo do app)

**Política de privacidade:** https://jovi0503.github.io/ValeApena/

**Anúncios:** o app não contém anúncios.

**Acesso ao app:** o app pede login. Crie uma conta de teste só para a revisão e informe:

```
O app exige login com e-mail e senha.
E-mail: <conta de teste>
Senha: <senha da conta de teste>
O avaliador em tempo real fica em Início → "Avaliador em tempo real". Para ver o semáforo sem os apps de motorista, use "Testar o semáforo" → "Simular oferta".
```

**Classificação de conteúdo:** categoria "Utilitário, produtividade, comunicação ou outro". Responda "Não" a todas as perguntas: violência, sexo, linguagem, drogas, jogos de azar, compras digitais (enquanto não houver assinatura), compartilhamento de localização com outros usuários e interação entre usuários.

**Público-alvo:** 18 anos ou mais. O app não é voltado para crianças.

**App de notícias:** não. **Rastreamento de contatos de COVID-19:** não. **App governamental:** não. **Recursos financeiros:** nenhum (o app calcula ganhos, mas não oferece serviço financeiro).

## 3. Segurança dos dados

**Visão geral**

| Pergunta | Resposta |
|---|---|
| O app coleta ou compartilha algum dos tipos de dados obrigatórios? | Sim |
| Todos os dados coletados são criptografados em trânsito? | Sim |
| Você oferece uma forma de os usuários pedirem a exclusão dos dados? | Sim |
| Link para pedir exclusão da conta | https://jovi0503.github.io/ValeApena/ (seção "Como excluir a sua conta e os seus dados") |

O Supabase é prestador de serviço que guarda os dados em nome do app, e isso não conta como "compartilhamento" na Play.

**Tipos de dados coletados**

| Tipo na Play | O que é no app | Obrigatório? | Finalidade |
|---|---|---|---|
| Informações pessoais → Nome | Nome do cadastro | Opcional | Funcionalidade do app; Gerenciamento da conta |
| Informações pessoais → Endereço de e-mail | Login | Obrigatório | Gerenciamento da conta |
| Informações financeiras → Outras informações financeiras | Preços das ofertas, ganhos, lucro e custos do veículo | Obrigatório | Funcionalidade do app |
| Atividade no app → Outras ações | Ofertas lidas, aceitas e recusadas, regras e metas | Obrigatório | Funcionalidade do app |
| Localização → Local aproximado | Endereço de destino mostrado na oferta | Obrigatório | Funcionalidade do app |
| Informações e desempenho do app → Diagnóstico | Dados técnicos anônimos enviados pelo Google ML Kit | Obrigatório | Análise |

Para cada tipo: "Coletado", "Não compartilhado", "Processado de forma temporária: não". Os itens de diagnóstico vêm do ML Kit. Confira a seção "Data disclosure" da documentação do ML Kit antes de enviar, porque o Google pode ter mudado a lista.

**Envio de telas (só motoristas convidados).** Contas na tabela `capture_testers` veem a opção "Ajudar a melhorar o leitor". Com ela ligada, o texto lido nas telas da Uber e da 99 vai para a tabela `screen_captures` e é apagado em 30 dias. Isso entra no app da loja, então declare também:

| Tipo na Play | O que é no app | Obrigatório? | Finalidade |
|---|---|---|---|
| Atividade no app → Outros conteúdos gerados pelo usuário | Texto das telas da Uber e da 99 (pode ter nome do passageiro e endereços) | Opcional | Desenvolvimento do app |

A política de privacidade precisa citar esse envio antes de liberar qualquer conta além da sua.

O destino da oferta não é a localização do aparelho. Ainda assim, declarar como "Local aproximado" é o caminho mais seguro, porque é um endereço guardado na conta.

## 4. Declaração da API de Acessibilidade

Fica em Conteúdo do app → Permissões e APIs sensíveis → API de Acessibilidade. O formulário é revisado por pessoas; inglês evita atrasos.

**O app é uma ferramenta de acessibilidade?** Não (`isAccessibilityTool="false"`).

**Descrição do uso (inglês):**

```
ValeApena helps ride-hailing drivers decide whether a ride offer is worth accepting. Its core feature is a real-time evaluator: when a ride offer appears in the Uber Driver or 99 Driver app, ValeApena shows a traffic-light overlay (green / yellow / red) with the estimated profit, earnings per km and per hour, calculated from the driver's own vehicle costs and rules.

The AccessibilityService is required because this is the only way to read the offer shown inside another app and to draw the result on top of it:
- It is restricted to the packages com.ubercab.driver and com.app99.driver (android:packageNames). No other app is read.
- From the offer screen it extracts only: price, pickup and trip distance and time, passenger rating and destination address.
- When the offer is not exposed as text, the service takes a screenshot of that app (AccessibilityService.takeScreenshot) and reads it with on-device text recognition (ML Kit). Images are never stored or uploaded.
- The overlay is a TYPE_ACCESSIBILITY_OVERLAY window.
- The service never performs actions: it does not tap, accept or decline rides.

Before the user is sent to the Accessibility settings, the app shows a prominent in-app disclosure describing what is read, from which apps, how the data is used and stored, with an explicit "Concordo e continuar" (I agree and continue) button. Without that consent the service ignores all events. Read offers are saved to the user's history in the app and in their account, and are never sold or shared.
```

**Vídeo:** link do YouTube (não listado) gravado conforme a seção 6.

## 5. Declaração de serviço em primeiro plano (mediaProjection)

Fica em Conteúdo do app → Permissões de serviço em primeiro plano. Aparece porque o app declara `FOREGROUND_SERVICE_MEDIA_PROJECTION`.

**Tipo:** Projeção de mídia (Media projection).

**Descrição (inglês):**

```
Used only as a fallback for the real-time ride offer evaluator, mainly on Android 7 to 10, where the AccessibilityService cannot take screenshots, or when the system refuses an accessibility screenshot. The user starts it explicitly from the "Leitura por imagem" (image reading) switch and accepts the system screen sharing dialog. While the Uber Driver or 99 Driver app is in the foreground, the service reads frames on-device with ML Kit text recognition to extract the ride offer and show the evaluation overlay. Frames are never stored or uploaded. A persistent notification with a "Parar" (stop) action is shown while it runs, and the user can stop it at any time.
```

**Impacto se o serviço for adiado ou interrompido:** o motorista deixa de ver a avaliação da oferta, que dura poucos segundos na tela. Por isso o serviço precisa rodar na hora.

**Vídeo:** pode ser o mesmo da Acessibilidade, se mostrar a "Leitura por imagem" sendo ligada. O ideal é gravar num Android 10 ou anterior, ou usar o botão "Usar compartilhamento de tela" que aparece quando o print falha.

## 5b. Declaração de serviço em primeiro plano (uso especial)

Também em Conteúdo do app → Permissões de serviço em primeiro plano. Aparece porque o app declara `FOREGROUND_SERVICE_SPECIAL_USE` para o serviço `ReadingService`, que fica ativo enquanto a leitura de ofertas estiver ligada (Android 11 ou mais novo) e mostra a notificação fixa "ValeApena lendo ofertas" com o botão "Parar".

**Tipo:** Uso especial (Special use).

**Descrição (inglês):**

```
The special use foreground service runs only while the driver has turned on the real-time ride offer reader in the app. It keeps the reader process active while the driver switches between the Uber Driver and 99 Driver apps, so the AccessibilityService can read a new ride offer and show the profit overlay within the few seconds the offer stays on screen. Without it, some manufacturers (for example Xiaomi, Redmi and POCO) freeze the app in the background and the overlay stops appearing. The service does no work of its own: it does not read the screen, use the network or collect data. A persistent notification "ValeApena lendo ofertas" with a "Parar" (stop) action is shown while it runs, and turning the reader off in the app or in the notification stops it immediately. None of the other foreground service types describe this use: it is not media playback, location, data sync, a phone call or media projection.
```

**Impacto se o serviço for adiado ou interrompido:** o sistema congela o leitor, e o motorista deixa de ver a avaliação das ofertas que chegam enquanto ele troca de app.

**Vídeo:** o mesmo da Acessibilidade, mostrando a notificação "ValeApena lendo ofertas" depois de ligar a leitura (passo 5 do roteiro).

## 6. Roteiro do vídeo de demonstração

**Formato:** gravação da tela do celular (gravador de tela do próprio Android), em pé, de 1 a 2 minutos, sem cortes nos passos 3 a 6. Envie ao YouTube como **não listado** e use o link nas declarações.

**Antes de gravar:**
- Desinstale e instale o app de novo, para o aviso de destaque aparecer.
- Deixe a Uber Driver (ou a 99) online, num horário com ofertas.
- Desligue notificações pessoais (modo Não perturbe).

**Passo a passo:**

1. **(0:00) Abertura:** abra o ValeApena e entre com a conta de teste. Mostre o Início por 2 ou 3 segundos.
2. **(0:10) Guia:** no primeiro acesso, o guia "Configurar o avaliador" abre sozinho. Se já foi visto, toque em "Avaliador em tempo real" → "Guia passo a passo". Mostre o passo 1 e toque em "Continuar".
3. **(0:15) Aviso de destaque:** o passo "Como o ValeApena usa a Acessibilidade" aparece. Role devagar para mostrar o texto inteiro e o botão "Ler a política de privacidade". Toque em **"Concordo"**.
4. **(0:35) Configurações do Android:** toque em "Abrir Acessibilidade", depois em "ValeApena – avaliador de corridas", ligue a chave e aceite o aviso do sistema. Volte ao app: o passo fica "Pronto" e o guia avança.
5. **(0:50) Leitura:** permita a notificação, toque em **"Ligar leitura"** e mostre a notificação "ValeApena lendo ofertas" com o botão "Parar". Se for o compartilhamento de tela, mostre o diálogo do sistema sendo aceito.
6. **(1:00) Oferta real:** abra o app de motorista e espere uma oferta. Quando ela chegar, o semáforo aparece por cima. Deixe 3 ou 4 segundos para ver o resultado. **Não toque em nada:** mostre que o ValeApena não aceita nem recusa a corrida, e que a oferta expira ou é recusada pelo motorista no próprio app.
7. **(1:20) Histórico:** volte ao ValeApena e abra o Histórico de ofertas com a oferta registrada.
8. **(1:30) Desligar:** mostre que dá para desligar a leitura por imagem no app e a Acessibilidade nas configurações do Android.

**Se não chegar oferta na hora:** grave o passo 6 com "Testar o semáforo" → "Simular oferta" e, em outro momento, um trecho curto com uma oferta real. O revisor quer ver a função principal funcionando no app de terceiros.

**Privacidade no vídeo:** borre nome, foto e endereço do passageiro antes de enviar ao YouTube (o editor do YouTube tem a ferramenta "Desfocar").

## 7. Teste fechado

- Testes e lançamentos → Teste fechado → Criar faixa.
- Lista de testadores por e-mail (contas Google): pelo menos 12, de preferência 15 ou mais, que fiquem inscritos por 14 dias seguidos.
- Envie o `.aab` do build de produção do EAS.
- Notas da versão:

```
Primeira versão de teste: semáforo em tempo real para ofertas da Uber e da 99, calculadora, histórico, relatórios e metas.
```

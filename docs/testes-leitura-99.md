# Testes de velocidade do card na 99 (15/12/2026)

Onde parei e como continuar. Aparelho dos testes: moto g 5G, Android 11.

## O problema

A 99 não entrega o texto da oferta para a Acessibilidade: a tela da oferta tem ~62 elementos e nenhum
texto. Ela também não dispara evento quando a oferta aparece. Por isso a 99 só é lida por print + leitura
da imagem (ML Kit), e o card depende de quando o print é tirado.

- Cada leitura de imagem leva **130 a 500 ms**.
- O Android 11 só libera **1 print por segundo** pela Acessibilidade. Do Android 12 em diante o limite
  é ~350 ms.
- Antes dos ajustes, o print era tirado a cada ~1,15 s e o card saía entre 0,35 e 1,5 s, dependendo de
  em que ponto do ciclo a oferta caía.

## O que foi testado

| Versão | Como lê no Android 11 | Som/oferta → card | Observação |
|---|---|---|---|
| Ciclo fixo de 1,15 s | Print a cada 1,15 s | 0,35 a 1,5 s | Oscilava conforme o ciclo |
| Compartilhamento de tela | MediaProjection a cada 0,4 s | 134 a 349 ms (leitura) | Rápido, mas pede o aviso "compartilhar tela" e deixa notificação fixa. Descartado |
| Som da 99, print na hora | Print disparado pelo som | 0,31 a 1,7 s | O som toca **antes** da oferta aparecer, e o print pegava a tela de transição |
| **Som da 99 + 250 ms (atual)** | Print 250 ms depois do som | não testado ainda | É o que está no commit |

Uma gravação de tela com relógio mostrou que a oferta aparece **~130 ms depois do som**. Entre o som e
a oferta, a 99 mostra só o mapa.

## Como está o código agora

Arquivo: `modules/ride-reader/android/src/main/java/expo/modules/ridereader/RideAccessibilityService.kt`

- **Android 12 ou mais novo:** print a cada 0,4 s, com no mínimo 350 ms entre prints. Não usa o som.
- **Android 11:**
  - escuta o áudio pelo `AudioPlaybackCallback`, que não pede permissão;
  - quando algo toca com a 99 aberta, tira o print **250 ms** depois (`SOUND_DELAY_MS`);
  - nos 4 s seguintes, e enquanto o card estiver na tela, tira um print a cada 1,05 s;
  - sem som, tira um print de segurança a cada **5 s** (`LIMITED_IDLE_TICK_MS`).
- **Android 7 a 10:** continua com o compartilhamento de tela.
- **Card que piscava:** às vezes a leitura trocava o "3" por um "8" (R$ 14,30 virava R$ 14,80). Agora a
  oferta lida por imagem é identificada pela distância e pelo tempo, não pelo preço. Assim o card não pisca
  e o histórico não duplica a oferta.

**Por que ainda pode oscilar no Android 11:** se um print tiver acontecido menos de 1 s antes do som, o
próximo tem que esperar o limite do Android. Outros sons da 99, como os de toque nos botões, também gastam
prints.

## Próximos testes

1. **Android 12 ou mais novo:** medir com a 99 online, recusando ofertas. O esperado é card em até ~0,7 s,
   sem precisar do som.
2. **Android 11 com o atraso de 250 ms:** medir de novo para confirmar ~0,5 s do som até o card.
3. **Celular no silencioso ou no "Não perturbe":** conferir se o aviso de áudio ainda chega. Se não chegar,
   sobra só o print de 5 s.
4. **Se ainda oscilar no Android 11:**
   - ajustar `SOUND_DELAY_MS`, entre 150 e 400 ms;
   - aumentar `LIMITED_IDLE_TICK_MS`;
   - ignorar sons curtos de toque.

## Como medir

Com o celular no cabo e a depuração USB ligada:

```
adb logcat -v time -s RideReader:*
```

Linhas que importam:

- `som: a 99 tocou; lendo a tela`: horário do som.
- `card exibido` e `ocr: card da com.app99.driver em Xms`: horário do card e tempo da leitura.
- `print: recusado por intervalo curto`: print negado pelo limite do Android.

O tempo do som até o card é a diferença entre os horários de `som:` e `card exibido`.

Para ver o texto lido em cada print (`ocr com.app99.driver: ... texto=[...]`), o build precisa ter
`EXPO_PUBLIC_TEST_TOOLS=1` e a chave **"3. Gravar telas da Uber e da 99"** ligada no Avaliador. Esse texto
inclui endereços de passageiros: não cole em lugar público.

Para cruzar com o que aparece na tela, grave a tela com relógio:

```
MSYS_NO_PATHCONV=1 adb shell screenrecord --bugreport --time-limit 180 /sdcard/Download/v.mp4
```

Apague o vídeo depois, porque ele mostra endereços.

## Build local (Windows)

- `android/local.properties` precisa de `sdk.dir` e de `cmake.dir=.../Android/Sdk/cmake/4.1.2`. O CMake
  3.22 quebra com caminhos longos.
- Comando de build:
  `cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a --max-workers=4`. Com
  mais workers o clang fica sem memória.
- Para ligar ou desligar o `EXPO_PUBLIC_TEST_TOOLS`, rode `:app:createBundleReleaseJsAndAssets --rerun` e
  apague o `metro-cache` do Temp. Sem isso, o JS antigo é reaproveitado.
- Não use `am force-stop` com a Acessibilidade ligada: o Android desliga o serviço.

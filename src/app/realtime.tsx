import { Download, Play, ScanText, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Alert, PermissionsAndroid, Platform, StyleSheet, Switch, View } from 'react-native';

import { RideReader, type DumpStats } from '../../modules/ride-reader';

import { AppText, Button, Card, Screen, ScreenTitle } from '@/components';
import type { Offer } from '@/core/types';
import { colors, spacing } from '@/theme';

const SAMPLE_OFFERS: Offer[] = [
  { platform: 'uber', price: 22, pickupKm: 1, pickupMin: 3, tripKm: 8, tripMin: 17 },
  { platform: 'uber', price: 15.5, pickupKm: 1.2, pickupMin: 4, tripKm: 8, tripMin: 18 },
  { platform: 'uber', price: 14, pickupKm: 4.8, pickupMin: 12, tripKm: 6, tripMin: 15 },
];

type Status = {
  accessibility: boolean;
  capture: boolean;
  imageError: string | null;
  debug: boolean;
  dumps: DumpStats;
};

const ANDROID_16 = 36;

function readStatus(): Status | null {
  if (!RideReader) return null;
  return {
    accessibility: RideReader.isAccessibilityEnabled(),
    capture: RideReader.isScreenCaptureActive(),
    imageError: RideReader.getImageReadingError(),
    debug: RideReader.isDebugMode(),
    dumps: RideReader.getDumpStats(),
  };
}

export default function RealtimeScreen() {
  const [status, setStatus] = useState(readStatus);
  const [sample, setSample] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStatus(readStatus()), 2000);
    return () => clearInterval(id);
  }, []);

  if (!RideReader || !status) {
    return (
      <Screen>
        <ScreenTitle title="Avaliador em tempo real" back />
        <Card>
          <AppText>Este build não tem o módulo nativo. Rode `npm run android` de novo.</AppText>
        </Card>
      </Screen>
    );
  }

  const reader = RideReader;
  const { dumps } = status;
  const lastAt =
    dumps.lastAt > 0
      ? new Date(dumps.lastAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      : null;

  const simulate = () => {
    if (!reader.simulateOffer(JSON.stringify(SAMPLE_OFFERS[sample]))) {
      Alert.alert('Acessibilidade desligada', 'Ligue a Acessibilidade do ValeApena primeiro.');
      return;
    }
    setSample((sample + 1) % SAMPLE_OFFERS.length);
  };

  const needsCapture = reader.getAndroidSdk() >= ANDROID_16;
  const viaScreenshot = reader.usesScreenshot();

  const startScreenSharing = async () => {
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    }
    reader.startScreenSharing();
  };

  const toggleCapture = async (on: boolean) => {
    if (!on) {
      reader.stopScreenCapture();
      setStatus(readStatus());
      return;
    }
    if (!reader.isAccessibilityEnabled()) {
      Alert.alert(
        'Ligue a Acessibilidade primeiro',
        'A leitura por imagem só funciona com a Acessibilidade do ValeApena ligada. É ela que percebe a Uber ou a 99 aberta, lê a imagem e mostra o semáforo.',
        [
          { text: 'Agora não', style: 'cancel' },
          { text: 'Abrir configurações', onPress: () => reader.openAccessibilitySettings() },
        ],
      );
      return;
    }
    if (viaScreenshot) {
      reader.startScreenCapture();
      setStatus(readStatus());
      return;
    }
    await startScreenSharing();
  };

  const exportDumps = async () => {
    try {
      const path = await reader.exportDumps();
      if (path) {
        Alert.alert('Capturas exportadas', `Arquivo salvo em ${path}.`);
      } else {
        Alert.alert('Nada para exportar', 'Ainda não há capturas gravadas.');
      }
    } catch {
      Alert.alert('Não deu para exportar', 'Tente de novo.');
    }
  };

  const clear = () =>
    Alert.alert('Apagar capturas?', `${dumps.count} capturas serão apagadas.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: () => {
          reader.clearDumps();
          setStatus(readStatus());
        },
      },
    ]);

  return (
    <Screen>
      <ScreenTitle title="Avaliador em tempo real" subtitle="Uber e 99 · em testes" back />

      <Card>
        <AppText variant="label">1. Acessibilidade</AppText>
        <AppText muted>
          O ValeApena lê só as telas de oferta dos apps de motorista da Uber e da 99. Nenhum outro
          app é lido, e os dados ficam neste aparelho. A 99 não entrega o texto da oferta para a
          Acessibilidade, então nela o semáforo depende da leitura por imagem (passo 2).
        </AppText>
        <AppText color={status.accessibility ? colors.primary : colors.danger}>
          {status.accessibility ? 'Ligada' : 'Desligada'}
        </AppText>
        {status.accessibility ? null : (
          <Button
            title="Abrir configurações de Acessibilidade"
            onPress={() => reader.openAccessibilitySettings()}
          />
        )}
      </Card>

      <Card>
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="label">2. Leitura por imagem</AppText>
            <AppText variant="caption" muted>
              {needsCapture
                ? 'Necessária: neste Android nem a Uber nem a 99 entregam o texto da oferta para a Acessibilidade. O ValeApena lê a oferta pela imagem da tela, sem internet, só enquanto a Uber ou a 99 estiver aberta.'
                : 'Necessária para a 99, que não entrega o texto da oferta para a Acessibilidade. O ValeApena lê a oferta pela imagem da tela, sem internet, só enquanto a Uber ou a 99 estiver aberta.'}
            </AppText>
          </View>
          <Switch
            value={status.capture}
            onValueChange={(on) => void toggleCapture(on)}
            trackColor={{ false: colors.borderStrong, true: colors.primary }}
            accessibilityLabel="Leitura por imagem"
          />
        </View>
        <AppText color={status.capture ? colors.primary : colors.danger}>
          {status.capture ? 'Ativa' : 'Desligada'}
        </AppText>
        {status.capture && !status.accessibility ? (
          <AppText variant="caption" color={colors.danger}>
            A Acessibilidade está desligada. Sem ela, a imagem não é lida e o semáforo não aparece.
            Ligue no passo 1.
          </AppText>
        ) : null}
        {status.capture && status.imageError ? (
          <>
            <AppText variant="caption" color={colors.danger}>
              O Android não deixou ler a imagem por print ({status.imageError}). Use o
              compartilhamento de tela no lugar.
            </AppText>
            <Button
              title="Usar compartilhamento de tela"
              icon={ScanText}
              variant="secondary"
              onPress={() => void startScreenSharing()}
            />
          </>
        ) : null}
        {status.capture ? null : (
          <>
            <AppText variant="caption" muted>
              {viaScreenshot
                ? 'A imagem é lida pela própria Acessibilidade, sem pedir outra permissão.'
                : 'Ao ligar, o Android pede para compartilhar a tela. Se ele perguntar, escolha a tela inteira. Se o Android encerrar a leitura (por exemplo, ao reiniciar), é só ligar de novo.'}
            </AppText>
            <Button
              title="Ligar leitura por imagem"
              icon={ScanText}
              onPress={() => void toggleCapture(true)}
            />
          </>
        )}
      </Card>

      <Card>
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="label">3. Gravar telas da Uber e da 99</AppText>
            <AppText variant="caption" muted>
              Modo debug: guarda os textos da tela para ajustarmos o leitor.
            </AppText>
          </View>
          <Switch
            value={status.debug}
            onValueChange={(on) => {
              reader.setDebugMode(on);
              setStatus(readStatus());
            }}
            trackColor={{ false: colors.borderStrong, true: colors.primary }}
            accessibilityLabel="Gravar telas da Uber e da 99"
          />
        </View>
        <AppText>
          {dumps.count} capturas · {Math.round(dumps.bytes / 1024)} KB
          {lastAt ? ` · última às ${lastAt}` : ''}
        </AppText>
        {dumps.full ? (
          <AppText color={colors.danger}>Limite de 20 MB atingido; apague para continuar.</AppText>
        ) : null}
        {dumps.count > 0 ? (
          <>
            <Button title="Exportar capturas" icon={Download} onPress={() => void exportDumps()} />
            <Button title="Apagar capturas" icon={Trash2} variant="secondary" onPress={clear} />
          </>
        ) : null}
      </Card>

      <Card>
        <AppText variant="label">4. Testar o semáforo</AppText>
        <AppText variant="caption" muted>
          Mostra o card por cima da tela com uma oferta de exemplo, avaliada com seu veículo e suas
          regras. Toque no card para fechar ou arraste para mudar de lugar.
        </AppText>
        <Button title="Simular oferta" icon={Play} variant="secondary" onPress={simulate} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
});

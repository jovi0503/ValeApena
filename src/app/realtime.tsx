import { Download, Play, ScanText, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  PermissionsAndroid,
  Platform,
  StyleSheet,
  Switch,
  View,
} from 'react-native';

import { RideReader, type DumpStats } from '../../modules/ride-reader';

import { AppText, Button, Card, Screen, ScreenTitle } from '@/components';
import { PRIVACY_POLICY_URL } from '@/core/links';
import type { Offer } from '@/core/types';
import { colors, spacing } from '@/theme';

const SAMPLE_OFFERS: Offer[] = [
  { platform: 'uber', price: 22, pickupKm: 1, pickupMin: 3, tripKm: 8, tripMin: 17 },
  { platform: 'uber', price: 15.5, pickupKm: 1.2, pickupMin: 4, tripKm: 8, tripMin: 18 },
  { platform: 'uber', price: 14, pickupKm: 4.8, pickupMin: 12, tripKm: 6, tripMin: 15 },
];

const TEST_TOOLS = process.env.EXPO_PUBLIC_TEST_TOOLS === '1';

type Status = {
  consent: boolean;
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
    consent: RideReader.hasConsent(),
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
    if (!TEST_TOOLS && RideReader?.isDebugMode()) RideReader.setDebugMode(false);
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
    if (!reader.hasConsent()) {
      Alert.alert(
        'Leia o aviso primeiro',
        'Antes de ligar a leitura, leia como o ValeApena usa a Acessibilidade e toque em "Concordo" no passo 1.',
      );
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
      <ScreenTitle
        title="Avaliador em tempo real"
        subtitle={TEST_TOOLS ? 'Uber e 99 · em testes' : 'Uber e 99'}
        back
      />

      {status.consent ? null : (
        <Card highlight>
          <AppText variant="label">Antes de ligar: como o ValeApena usa a Acessibilidade</AppText>
          <AppText>
            O ValeApena usa o serviço de Acessibilidade do Android para ler as ofertas de corrida
            que aparecem nos apps de motorista da Uber e da 99 e mostrar por cima delas o semáforo
            que diz se a corrida vale a pena.
          </AppText>
          <AppText muted>
            • O que é lido: preço, distâncias e tempos da busca e da viagem, nota do passageiro e
            endereço de destino da oferta.
          </AppText>
          <AppText muted>
            • Só as telas dos apps da Uber e da 99 são lidas. Nenhum outro app, mensagem ou senha.
          </AppText>
          <AppText muted>
            • Quando a oferta não vem em texto, o ValeApena lê a imagem dessas telas no próprio
            celular, sem enviar a imagem para lugar nenhum.
          </AppText>
          <AppText muted>
            • O ValeApena não toca na tela, não aceita nem recusa corridas por você.
          </AppText>
          <AppText muted>
            • As ofertas lidas entram no seu histórico neste aparelho e são guardadas na sua conta
            do ValeApena para você ver os relatórios. Elas não são vendidas nem compartilhadas com
            terceiros.
          </AppText>
          <AppText muted>
            Você pode desligar a qualquer momento nas configurações de Acessibilidade do Android.
          </AppText>
          <Button
            title="Ler a política de privacidade"
            variant="secondary"
            onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)}
          />
          <Button
            title="Concordo e continuar"
            onPress={() => {
              reader.setConsent(true);
              setStatus(readStatus());
              if (!reader.isAccessibilityEnabled()) reader.openAccessibilitySettings();
            }}
          />
        </Card>
      )}

      <Card>
        <AppText variant="label">1. Acessibilidade</AppText>
        <AppText muted>
          O ValeApena lê só as telas de oferta dos apps de motorista da Uber e da 99. Nenhum outro
          app é lido, e as ofertas ficam no seu histórico e na sua conta. A 99 não entrega o texto
          da oferta para a Acessibilidade, então nela o semáforo depende da leitura por imagem
          (passo 2).
        </AppText>
        <AppText color={status.accessibility ? colors.primary : colors.danger}>
          {status.accessibility ? 'Ligada' : 'Desligada'}
        </AppText>
        {status.accessibility || !status.consent ? null : (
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

      {TEST_TOOLS ? (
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
            <AppText color={colors.danger}>
              Limite de 20 MB atingido; apague para continuar.
            </AppText>
          ) : null}
          {dumps.count > 0 ? (
            <>
              <Button
                title="Exportar capturas"
                icon={Download}
                onPress={() => void exportDumps()}
              />
              <Button title="Apagar capturas" icon={Trash2} variant="secondary" onPress={clear} />
            </>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <AppText variant="label">{TEST_TOOLS ? '4' : '3'}. Testar o semáforo</AppText>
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

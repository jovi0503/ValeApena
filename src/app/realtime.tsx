import { router } from 'expo-router';
import {
  BatteryFull,
  CloudUpload,
  Download,
  ListChecks,
  Lock,
  Play,
  ScanText,
  Trash2,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Switch, View } from 'react-native';

import { RideReader } from '../../modules/ride-reader';

import { AppText, Button, Card, ReaderDisclosure, Screen, ScreenTitle } from '@/components';
import { PRIVACY_POLICY_URL } from '@/core/links';
import { requestNotifications, useReaderStatus } from '@/hooks/useReaderStatus';
import type { Offer } from '@/core/types';
import { canSendCaptures, uploadCaptures } from '@/services/captures';
import { colors, spacing } from '@/theme';

const SAMPLE_OFFERS: Offer[] = [
  { platform: 'uber', price: 22, pickupKm: 1, pickupMin: 3, tripKm: 8, tripMin: 17 },
  { platform: 'uber', price: 15.5, pickupKm: 1.2, pickupMin: 4, tripKm: 8, tripMin: 18 },
  { platform: 'uber', price: 14, pickupKm: 4.8, pickupMin: 12, tripKm: 6, tripMin: 15 },
];

const TEST_TOOLS = process.env.EXPO_PUBLIC_TEST_TOOLS === '1';

const ANDROID_16 = 36;

export default function RealtimeScreen() {
  const { status, refresh } = useReaderStatus(2000);
  const [sample, setSample] = useState(0);
  const [canUpload, setCanUpload] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!TEST_TOOLS && RideReader?.isDebugMode()) RideReader.setDebugMode(false);
    let alive = true;
    void canSendCaptures().then((ok) => {
      if (!alive) return;
      setCanUpload(ok);
      if (!ok && RideReader?.isCaptureUploadOn()) RideReader.setCaptureUploadOn(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!RideReader) {
    return (
      <Screen>
        <ScreenTitle title="Avaliador em tempo real" back />
        <Card>
          <AppText>Este build não tem o módulo nativo. Rode `npm run android` de novo.</AppText>
        </Card>
      </Screen>
    );
  }

  if (!status) return null;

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
    await requestNotifications();
    reader.startScreenSharing();
  };

  const toggleCapture = async (on: boolean) => {
    if (!on) {
      reader.stopScreenCapture();
      refresh();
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
      await requestNotifications();
      reader.startScreenCapture();
      refresh();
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

  const toggleUpload = (on: boolean) => {
    if (!on) {
      reader.setCaptureUploadOn(false);
      refresh();
      return;
    }
    Alert.alert(
      'Enviar telas para melhorar o leitor',
      'Enquanto esta opção estiver ligada, o ValeApena envia para o servidor o texto que ele lê nas telas da Uber e da 99, inclusive durante a corrida. Esse texto pode ter o nome do passageiro e endereços de embarque e destino. Ele serve só para ajustar o leitor, só a equipe do ValeApena tem acesso e tudo é apagado em 30 dias. Você pode desligar quando quiser.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Concordo e ligar',
          onPress: () => {
            reader.setCaptureUploadOn(true);
            refresh();
          },
        },
      ],
    );
  };

  const sendNow = async () => {
    setSending(true);
    try {
      const sent = await uploadCaptures();
      Alert.alert(
        sent > 0 ? 'Telas enviadas' : 'Nada para enviar',
        sent > 0 ? `${sent} telas enviadas. Obrigado!` : 'Ainda não há telas novas gravadas.',
      );
    } catch {
      Alert.alert('Não deu para enviar', 'Confira a internet e tente de novo.');
    } finally {
      setSending(false);
      refresh();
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
          refresh();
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

      <Button
        title="Guia passo a passo"
        icon={ListChecks}
        variant="secondary"
        onPress={() => router.push('/realtime-guide')}
      />

      {status.consent ? null : (
        <Card highlight>
          <AppText variant="label">Antes de ligar: como o ValeApena usa a Acessibilidade</AppText>
          <ReaderDisclosure />
          <Button
            title="Ler a política de privacidade"
            variant="secondary"
            onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)}
          />
          <Button
            title="Concordo e continuar"
            onPress={() => {
              reader.setConsent(true);
              refresh();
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

      <Card>
        <AppText variant="label">3. Bateria sem restrições</AppText>
        <AppText variant="caption" muted>
          {status.xiaomi
            ? 'Celulares Xiaomi, Redmi e POCO pausam apps em segundo plano. Sem este ajuste, o semáforo para de aparecer quando você troca entre a Uber e a 99. Na tela que abrir, escolha "Sem restrições".'
            : 'Alguns celulares pausam apps em segundo plano. Sem este ajuste, o semáforo pode parar de aparecer quando você troca entre a Uber e a 99. Em "Bateria", escolha "Sem restrições" (ou "Não otimizar").'}
        </AppText>
        <AppText color={status.battery ? colors.primary : colors.danger}>
          {status.battery ? 'Sem restrições' : 'Com restrições'}
        </AppText>
        {status.battery ? null : (
          <Button
            title="Abrir bateria do ValeApena"
            icon={BatteryFull}
            onPress={() => reader.openBatterySettings()}
          />
        )}
        {status.xiaomi ? (
          <Button
            title="Abrir início automático"
            icon={Lock}
            variant="secondary"
            onPress={() => reader.openAutostartSettings()}
          />
        ) : null}
      </Card>

      {canUpload ? (
        <Card>
          <View style={styles.row}>
            <View style={styles.flex}>
              <AppText variant="label">Ajudar a melhorar o leitor</AppText>
              <AppText variant="caption" muted>
                Envia o texto das telas da Uber e da 99 para ajustarmos a leitura das ofertas e das
                corridas. Só para motoristas convidados.
              </AppText>
            </View>
            <Switch
              value={status.upload}
              onValueChange={toggleUpload}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
              accessibilityLabel="Enviar telas para melhorar o leitor"
            />
          </View>
          {status.upload ? (
            <>
              <AppText color={colors.primary}>
                Ligado · {Math.round(status.uploadPending / 1024)} KB aguardando envio
              </AppText>
              <AppText variant="caption" muted>
                O envio acontece sozinho sempre que você abre o ValeApena. No fim do dia, abra o app
                com internet para mandar o que foi gravado.
              </AppText>
              <Button
                title={sending ? 'Enviando...' : 'Enviar agora'}
                icon={CloudUpload}
                variant="secondary"
                disabled={sending || status.uploadPending === 0}
                onPress={() => void sendNow()}
              />
            </>
          ) : null}
        </Card>
      ) : null}

      {TEST_TOOLS ? (
        <Card>
          <View style={styles.row}>
            <View style={styles.flex}>
              <AppText variant="label">4. Gravar telas da Uber e da 99</AppText>
              <AppText variant="caption" muted>
                Modo debug: guarda os textos da tela para ajustarmos o leitor.
              </AppText>
            </View>
            <Switch
              value={status.debug}
              onValueChange={(on) => {
                reader.setDebugMode(on);
                refresh();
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
        <AppText variant="label">{TEST_TOOLS ? '5' : '4'}. Testar o semáforo</AppText>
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

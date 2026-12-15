import { router } from 'expo-router';
import {
  Accessibility,
  BatteryFull,
  Bell,
  CircleCheck,
  Lock,
  Play,
  ScanText,
  ShieldCheck,
  TrafficCone,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { RideReader } from '../../modules/ride-reader';

import {
  AppText,
  Button,
  Card,
  IconBadge,
  ProgressBar,
  ReaderDisclosure,
  Screen,
  ScreenTitle,
} from '@/components';
import { PRIVACY_POLICY_URL } from '@/core/links';
import {
  needsNotificationPermission,
  requestNotifications,
  useReaderStatus,
  type ReaderStatus,
} from '@/hooks/useReaderStatus';
import { usePreferencesStore } from '@/stores/preferences';
import { colors, spacing } from '@/theme';

type Step = {
  key: string;
  icon: LucideIcon;
  title: string;
  done?: boolean;
  optional?: boolean;
  body: ReactNode;
  actions: ReactNode;
};

const SAMPLE_OFFER = {
  platform: 'uber',
  price: 22,
  pickupKm: 1,
  pickupMin: 3,
  tripKm: 8,
  tripMin: 17,
};

export default function RealtimeGuideScreen() {
  const { status, refresh } = useReaderStatus(1000);
  const markSeen = usePreferencesStore((s) => s.setReaderGuideSeen);
  const [index, setIndex] = useState(0);
  const [autostartDone, setAutostartDone] = useState(false);
  const [tested, setTested] = useState(false);

  useEffect(() => {
    void markSeen();
  }, [markSeen]);

  const steps = useMemo(
    () =>
      status
        ? buildSteps(status, { autostartDone, setAutostartDone, tested, setTested, refresh })
        : [],
    [status, autostartDone, tested, refresh],
  );

  const step = steps[Math.min(index, steps.length - 1)];
  const seen = useRef<{ key: string; done?: boolean } | null>(null);
  const stepKey = step?.key;
  const stepDone = step?.done;
  const total = steps.length;

  useEffect(() => {
    if (!stepKey) return;
    const before = seen.current;
    seen.current = { key: stepKey, done: stepDone };
    if (before?.key === stepKey && before.done === false && stepDone) {
      const id = setTimeout(() => setIndex((i) => Math.min(i + 1, total - 1)), 700);
      return () => clearTimeout(id);
    }
  }, [stepKey, stepDone, total]);

  if (!RideReader) {
    return (
      <Screen>
        <ScreenTitle title="Configurar o avaliador" back />
        <Card>
          <AppText>Este build não tem o módulo nativo.</AppText>
        </Card>
      </Screen>
    );
  }

  if (!step) return null;

  const last = index >= steps.length - 1;
  const canGoOn = step.done !== false || step.optional;

  const next = () => {
    if (last) {
      router.replace('/realtime');
      return;
    }
    setIndex(index + 1);
  };

  return (
    <Screen>
      <ScreenTitle
        title="Configurar o avaliador"
        subtitle={`Passo ${index + 1} de ${steps.length}`}
        back
      />
      <ProgressBar ratio={(index + 1) / steps.length} />

      <Card highlight style={styles.card}>
        <View style={styles.header}>
          <IconBadge icon={step.done ? CircleCheck : step.icon} size={48} />
          <View style={styles.flex}>
            <AppText variant="subtitle">{step.title}</AppText>
            {step.done === true ? <AppText color={colors.primary}>Pronto</AppText> : null}
          </View>
        </View>
        {step.body}
        {step.actions}
      </Card>

      <View style={styles.nav}>
        {index > 0 ? (
          <Button
            title="Voltar"
            variant="secondary"
            style={styles.flex}
            onPress={() => setIndex(index - 1)}
          />
        ) : null}
        <Button
          title={last ? 'Concluir' : step.done === false && step.optional ? 'Pular' : 'Continuar'}
          variant={canGoOn ? 'primary' : 'secondary'}
          disabled={!canGoOn}
          style={styles.flex}
          onPress={next}
        />
      </View>

      {last ? null : (
        <Button title="Configurar depois" variant="ghost" onPress={() => router.back()} />
      )}
    </Screen>
  );
}

type Extras = {
  autostartDone: boolean;
  setAutostartDone: (v: boolean) => void;
  tested: boolean;
  setTested: (v: boolean) => void;
  refresh: () => void;
};

function buildSteps(status: ReaderStatus, x: Extras): Step[] {
  const reader = RideReader!;
  const viaScreenshot = reader.usesScreenshot();
  const steps: Step[] = [];

  steps.push({
    key: 'intro',
    icon: TrafficCone,
    title: 'Saiba na hora se a corrida vale a pena',
    body: (
      <>
        <AppText>
          Quando chegar uma oferta na Uber ou na 99, o ValeApena mostra por cima dela um semáforo
          com o lucro da corrida, calculado com o seu veículo e as suas regras.
        </AppText>
        <AppText muted>
          Em poucos passos você deixa tudo pronto. Cada botão abre a tela certa do Android, e o app
          confere sozinho quando você terminar.
        </AppText>
      </>
    ),
    actions: null,
  });

  steps.push({
    key: 'consent',
    icon: ShieldCheck,
    title: 'Como o ValeApena usa a Acessibilidade',
    done: status.consent,
    body: <ReaderDisclosure />,
    actions: (
      <>
        <Button
          title="Ler a política de privacidade"
          variant="secondary"
          onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)}
        />
        {status.consent ? null : (
          <Button
            title="Concordo"
            onPress={() => {
              reader.setConsent(true);
              x.refresh();
            }}
          />
        )}
      </>
    ),
  });

  steps.push({
    key: 'accessibility',
    icon: Accessibility,
    title: 'Ligue a Acessibilidade do ValeApena',
    done: status.accessibility,
    body: (
      <>
        <AppText>É ela que percebe a oferta na tela e mostra o semáforo por cima.</AppText>
        <AppText muted>
          1. Toque no botão abaixo.{'\n'}2. Entre em “Apps instalados” (ou “Serviços baixados”).
          {'\n'}3. Toque em “ValeApena – avaliador de corridas” e ative.{'\n'}4. Volte para cá.
        </AppText>
        <AppText variant="caption" muted>
          Se o Android disser que é uma “configuração restrita”: abra as informações do ValeApena,
          toque nos três pontos no canto de cima e escolha “Permitir configurações restritas”.
          Depois tente de novo.
        </AppText>
      </>
    ),
    actions: status.accessibility ? null : (
      <Button
        title="Abrir Acessibilidade"
        icon={Accessibility}
        disabled={!status.consent}
        onPress={() => reader.openAccessibilitySettings()}
      />
    ),
  });

  if (needsNotificationPermission) {
    steps.push({
      key: 'notifications',
      icon: Bell,
      title: 'Permita a notificação do ValeApena',
      done: status.notifications,
      optional: true,
      body: (
        <AppText muted>
          Enquanto a leitura estiver ligada, fica uma notificação fixa “ValeApena lendo ofertas”.
          Ela mantém o app funcionando quando você troca entre a Uber e a 99, e tem o botão para
          parar a leitura.
        </AppText>
      ),
      actions: status.notifications ? null : (
        <Button
          title="Permitir notificação"
          icon={Bell}
          onPress={() => void requestNotifications().then(x.refresh)}
        />
      ),
    });
  }

  steps.push({
    key: 'capture',
    icon: ScanText,
    title: 'Ligue a leitura das ofertas',
    done: status.capture,
    body: (
      <>
        <AppText>
          A 99 e parte das telas da Uber não entregam o texto da oferta, então o ValeApena lê a
          imagem da tela no próprio celular, sem internet, só com a Uber ou a 99 aberta.
        </AppText>
        <AppText muted>
          {viaScreenshot
            ? 'Não precisa de outra permissão.'
            : 'O Android vai pedir para compartilhar a tela. Escolha a tela inteira e confirme.'}
        </AppText>
      </>
    ),
    actions: status.capture ? null : (
      <Button
        title="Ligar leitura"
        icon={ScanText}
        disabled={!status.accessibility}
        onPress={() => {
          if (viaScreenshot) reader.startScreenCapture();
          else void requestNotifications().then(() => reader.startScreenSharing());
          x.refresh();
        }}
      />
    ),
  });

  steps.push({
    key: 'battery',
    icon: BatteryFull,
    title: 'Deixe a bateria sem restrições',
    done: status.battery,
    optional: true,
    body: (
      <>
        <AppText>
          {status.xiaomi
            ? 'Celulares Xiaomi, Redmi e POCO pausam apps em segundo plano para economizar bateria. Sem este passo, o semáforo para de aparecer quando você troca entre a Uber e a 99.'
            : 'Alguns celulares pausam apps em segundo plano para economizar bateria. Sem este passo, o semáforo pode parar de aparecer quando você troca entre a Uber e a 99.'}
        </AppText>
        <AppText muted>
          {status.xiaomi
            ? 'Na tela que abrir, escolha "Sem restrições" e volte para cá.'
            : 'Na tela que abrir, entre em "Bateria" e escolha "Sem restrições" (ou "Não otimizar"). Depois volte para cá.'}
        </AppText>
      </>
    ),
    actions: status.battery ? null : (
      <Button
        title="Abrir bateria do ValeApena"
        icon={BatteryFull}
        onPress={() => reader.openBatterySettings()}
      />
    ),
  });

  if (status.xiaomi) {
    steps.push({
      key: 'autostart',
      icon: Lock,
      title: 'Início automático e cadeado',
      done: x.autostartDone,
      optional: true,
      body: (
        <>
          <AppText>Mais dois ajustes que os celulares Xiaomi pedem:</AppText>
          <AppText muted>
            1. Ligue o “Início automático” do ValeApena na tela que abrir.{'\n'}2. Abra os apps
            recentes, segure o card do ValeApena e toque no cadeado. Assim o sistema não fecha o app
            quando você limpar os recentes.
          </AppText>
        </>
      ),
      actions: x.autostartDone ? null : (
        <>
          <Button
            title="Abrir início automático"
            icon={Lock}
            variant="secondary"
            onPress={() => reader.openAutostartSettings()}
          />
          <Button title="Já fiz os dois" onPress={() => x.setAutostartDone(true)} />
        </>
      ),
    });
  }

  steps.push({
    key: 'test',
    icon: Play,
    title: 'Teste o semáforo',
    done: x.tested,
    optional: true,
    body: (
      <>
        <AppText>
          Toque em “Simular oferta”. O semáforo aparece por cima da tela com uma oferta de exemplo
          avaliada com o seu veículo e as suas regras.
        </AppText>
        <AppText muted>
          Toque no card para fechar ou arraste para mudar de lugar. Depois é só abrir a Uber ou a 99
          e ficar online.
        </AppText>
      </>
    ),
    actions: (
      <Button
        title="Simular oferta"
        icon={Play}
        variant={x.tested ? 'secondary' : 'primary'}
        disabled={!status.accessibility}
        onPress={() => {
          if (reader.simulateOffer(JSON.stringify(SAMPLE_OFFER))) x.setTested(true);
        }}
      />
    ),
  });

  return steps;
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  nav: { flexDirection: 'row', gap: spacing.md },
});

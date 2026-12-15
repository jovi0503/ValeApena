import { AppText } from './AppText';

export function ReaderDisclosure() {
  return (
    <>
      <AppText>
        O ValeApena usa o serviço de Acessibilidade do Android para ler as ofertas de corrida que
        aparecem nos apps de motorista da Uber e da 99 e mostrar por cima delas o semáforo que diz
        se a corrida vale a pena.
      </AppText>
      <AppText muted>
        • O que é lido: preço, distâncias e tempos da busca e da viagem, nota do passageiro e
        endereço de destino da oferta.
      </AppText>
      <AppText muted>
        • Só as telas dos apps da Uber e da 99 são lidas. Nenhum outro app, mensagem ou senha.
      </AppText>
      <AppText muted>
        • Quando a oferta não vem em texto, o ValeApena lê a imagem dessas telas no próprio celular,
        sem enviar a imagem para lugar nenhum.
      </AppText>
      <AppText muted>
        • O ValeApena não toca na tela, não aceita nem recusa corridas por você.
      </AppText>
      <AppText muted>
        • As ofertas lidas entram no seu histórico neste aparelho e são guardadas na sua conta do
        ValeApena para você ver os relatórios. Elas não são vendidas nem compartilhadas com
        terceiros.
      </AppText>
      <AppText muted>
        Você pode desligar a qualquer momento nas configurações de Acessibilidade do Android.
      </AppText>
    </>
  );
}

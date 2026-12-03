<p align="center">
  <img src=".github/assets/banner.svg" alt="ValeApena — Avaliador inteligente de corridas" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/plataforma-Android%208%2B-A6FF00?style=for-the-badge&logo=android&logoColor=A6FF00&labelColor=0B0D0C" alt="Plataforma: Android 8+">
  <img src="https://img.shields.io/badge/vers%C3%A3o-1.0.0-A6FF00?style=for-the-badge&labelColor=0B0D0C" alt="Versão 1.0.0">
  <img src="https://img.shields.io/badge/status-em%20desenvolvimento-C6FF4D?style=for-the-badge&labelColor=0B0D0C" alt="Status: em desenvolvimento">
  <img src="https://img.shields.io/badge/idioma-pt--BR-A6FF00?style=for-the-badge&labelColor=0B0D0C" alt="Idioma: pt-BR">
</p>

<p align="center">
  <a href="#sobre">Sobre</a> ·
  <a href="#como-funciona">Como funciona</a> ·
  <a href="#funcionalidades">Funcionalidades</a> ·
  <a href="#tecnologias">Tecnologias</a> ·
  <a href="#identidade-visual">Identidade visual</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="#rodando-o-projeto">Rodando o projeto</a>
</p>

<br>

## Sobre

O **ValeApena** é o app do motorista de aplicativo que decide, em segundos, se uma corrida da **Uber** ou da **99** compensa.

Ele cruza o valor da oferta com a distância, o tempo e o **custo real do seu veículo** (combustível, manutenção, depreciação e aluguel) e responde com um semáforo claro: **vale a pena**, **talvez** ou **não vale**. Funciona com carro e moto, offline, e guarda o histórico para mostrar onde e quando você ganha mais.

<br>

## Como funciona

<p align="center">
  <img src=".github/assets/verdicts.svg" alt="Exemplos de avaliação: Vale a pena, Talvez e Não vale" width="100%">
</p>

Cada oferta passa pelas **suas regras**. Para cada critério o app calcula uma razão entre o valor da corrida e o seu limite:

| Critério | Tipo | Exemplo de regra |
|:--|:--:|:--|
| R$ por km | mínimo | R$ 1,80/km |
| R$ por hora | mínimo | R$ 40,00/h |
| Lucro líquido | mínimo | R$ 7,00 por corrida |
| Nota do passageiro | mínimo | 4,80 |
| Distância até o embarque | máximo | 3 km |
| Tempo até o embarque | máximo | 8 min |
| Destinos a evitar | lista | bairros ou termos no endereço |

<table>
  <tr>
    <td align="center" width="33%"><b>🟢 VALE A PENA</b><br><sub>Todos os critérios dentro das regras</sub></td>
    <td align="center" width="33%"><b>🟡 TALVEZ</b><br><sub>Algum critério abaixo, mas dentro da tolerância</sub></td>
    <td align="center" width="33%"><b>🔴 NÃO VALE</b><br><sub>Abaixo da tolerância ou destino evitado</sub></td>
  </tr>
</table>

```text
custo por km  = preço do combustível ÷ consumo + manutenção + depreciação + aluguel
lucro         = valor da corrida − (km até o embarque + km da corrida) × custo por km
R$ por km     = valor ÷ km total
R$ por hora   = valor ÷ horas totais
```

<br>

## Funcionalidades

<p align="center">
  <img src=".github/assets/features.svg" alt="Funcionalidades do ValeApena" width="100%">
</p>

- **Calculadora de corrida** com o mesmo semáforo da leitura automática
- **Veículos e custos** com custo por km calculado na hora, inclusive para carro alugado
- **Regras por perfil e por plataforma** (ex.: "Noite", "Só Uber"), com controles deslizantes
- **Histórico** com filtros por período, plataforma, cor e situação, e valor final recebido
- **Relatórios** com lucro líquido, R$/km, R$/hora, Uber × 99 por faixa de horário e dinheiro deixado na mesa
- **Meta diária** de lucro com progresso e acompanhamento dos últimos 7 dias
- **Insights** de melhor horário, ofertas boas recusadas e evolução semanal
- **Offline primeiro**: tudo fica no aparelho e funciona sem internet

<br>

## Tecnologias

<p align="center">
  <img src="https://img.shields.io/badge/Expo%20SDK%2058-151917?style=for-the-badge&logo=expo&logoColor=A6FF00" alt="Expo SDK 58">
  <img src="https://img.shields.io/badge/React%20Native%200.88-151917?style=for-the-badge&logo=react&logoColor=A6FF00" alt="React Native 0.88">
  <img src="https://img.shields.io/badge/TypeScript-151917?style=for-the-badge&logo=typescript&logoColor=A6FF00" alt="TypeScript">
  <img src="https://img.shields.io/badge/Expo%20Router-151917?style=for-the-badge&logo=expo&logoColor=A6FF00" alt="Expo Router">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Supabase-151917?style=for-the-badge&logo=supabase&logoColor=A6FF00" alt="Supabase">
  <img src="https://img.shields.io/badge/PostgreSQL-151917?style=for-the-badge&logo=postgresql&logoColor=A6FF00" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/SQLite-151917?style=for-the-badge&logo=sqlite&logoColor=A6FF00" alt="SQLite">
  <img src="https://img.shields.io/badge/Zustand-151917?style=for-the-badge&logoColor=A6FF00" alt="Zustand">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Zod-151917?style=for-the-badge&logo=zod&logoColor=A6FF00" alt="Zod">
  <img src="https://img.shields.io/badge/React%20Hook%20Form-151917?style=for-the-badge&logo=reacthookform&logoColor=A6FF00" alt="React Hook Form">
  <img src="https://img.shields.io/badge/Jest-151917?style=for-the-badge&logo=jest&logoColor=A6FF00" alt="Jest">
  <img src="https://img.shields.io/badge/ESLint-151917?style=for-the-badge&logo=eslint&logoColor=A6FF00" alt="ESLint">
  <img src="https://img.shields.io/badge/Prettier-151917?style=for-the-badge&logo=prettier&logoColor=A6FF00" alt="Prettier">
</p>

| Camada | Tecnologia |
|:--|:--|
| App | React Native + Expo (dev client) + TypeScript estrito |
| Navegação | Expo Router |
| Estado | Zustand |
| Formulários | React Hook Form + Zod |
| Banco local | expo-sqlite (offline primeiro) |
| Backend | Supabase: Auth, Postgres com RLS e Edge Functions |
| Testes | Jest, com casos de avaliação compartilhados em JSON |

<br>

## Identidade visual

<p align="center">
  <img src="https://img.shields.io/badge/Preto%20grafite-%230B0D0C-0B0D0C?style=for-the-badge&labelColor=0B0D0C" alt="Preto grafite #0B0D0C">
  <img src="https://img.shields.io/badge/Verde%20cana-%23A6FF00-A6FF00?style=for-the-badge&labelColor=0B0D0C" alt="Verde cana #A6FF00">
  <img src="https://img.shields.io/badge/Verde%20glow-%23C6FF4D-C6FF4D?style=for-the-badge&labelColor=0B0D0C" alt="Verde glow #C6FF4D">
  <img src="https://img.shields.io/badge/Cinza%20apoio-%232A2E2B-2A2E2B?style=for-the-badge&labelColor=0B0D0C" alt="Cinza apoio #2A2E2B">
</p>

<p align="center">
  Tema escuro com superfícies de vidro e faixas de luz verde · Tipografia <b>Poppins</b>
</p>

<br>

## Roadmap

- [x] **Base** — projeto Expo + TypeScript, banco local, autenticação e esquema do Supabase com RLS
- [x] **MVP manual** — veículos, regras, calculadora, histórico e motor de avaliação testado
- [x] **Design** — tema escuro, efeito de vidro, metas, relatórios e insights
- [ ] **Leitura automática** — leitura da oferta na tela da Uber/99 com semáforo flutuante por cima do app
- [ ] **Sincronização** — histórico na nuvem entre aparelhos
- [ ] **Assinatura** — plano Pro com pagamento via Pix e cartão

<br>

## Rodando o projeto

O código do app fica na branch [`develop`](https://github.com/jovi0503/ValeApena-/tree/develop).

```bash
git clone -b develop https://github.com/jovi0503/ValeApena-.git
cd ValeApena-
npm install
npm run android
```

> Requer Node.js LTS, Android Studio com SDK e um aparelho ou emulador Android. Sem as chaves do Supabase o app roda em **modo local**, com os dados só no aparelho.

```bash
npm test               # testes
npm run test:coverage  # cobertura do motor de avaliação
npm run typecheck      # tipos
npm run lint           # lint
```

<br>

<p align="center">
  <img src="https://img.shields.io/badge/feito%20para%20motoristas%20de%20aplicativo-0B0D0C?style=for-the-badge&logo=android&logoColor=A6FF00" alt="Feito para motoristas de aplicativo">
</p>

<p align="center">
  <sub>Desenvolvido por <a href="https://github.com/jovi0503">João Vitor Santana</a></sub>
</p>

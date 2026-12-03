# ValeApena

App Android que avalia se uma corrida da Uber ou da 99 vale a pena (semáforo verde / amarelo /
vermelho com R$/km, R$/hora e lucro líquido).

Stack: Expo SDK 58 + TypeScript, Expo Router, Zustand, React Hook Form + Zod, expo-sqlite, Supabase.
Decisões e desvios do escopo: [docs/decisoes.md](docs/decisoes.md).

## Rodar

```sh
npm install
npm run android        # build de desenvolvimento num aparelho/emulador Android
```

Sem `.env.local` o app roda em **modo local** (sem login, dados só no aparelho).

## Conectar o Supabase

1. Crie um projeto em supabase.com.
2. `cp .env.example .env.local` e preencha `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
3. Aplique o banco e a função de exclusão de conta:
   ```sh
   npx supabase link --project-ref <ref>
   npx supabase db push
   npx supabase functions deploy delete-account
   ```

## Qualidade

```sh
npm test               # Jest (motor de avaliação, formatação, formulários)
npm run test:coverage  # cobertura de src/core (mínimo 90%)
npm run typecheck
npm run lint
```

Os casos do motor ficam em [fixtures/evaluation-cases.json](fixtures/evaluation-cases.json) e serão
reutilizados pelos testes Kotlin na fase 2.

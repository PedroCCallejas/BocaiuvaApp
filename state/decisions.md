# Decisões — Professô FC

Registro datado. Governança continua na Constitution
(`.specify/memory/constitution.md`), que prevalece sobre este arquivo.

- **Stack** (Constitution, ratificada 2026-09-11): Expo/React Native com
  Expo Router, Supabase Postgres como banco principal, Firebase só para
  Auth, Vercel para deploy web. Trocar peça exige emenda à Constitution.
- **Firestore é legado** (migração para Postgres): app ativo não lê nem
  escreve nele; arquivos legados existem para ferramentas de migração.
  Não criar leitura/escrita nova no Firestore.
- **Permissão mora na RLS**, não no cliente; escrita multi-tabela via RPC
  transacional; `security definer` só com `search_path` fixo e `revoke`
  de `public, anon`.
- **Operações irreversíveis exigem aprovação humana a cada ocorrência**
  (Constitution V): deploy, migration destrutiva, exclusão de dados,
  scripts de escrita em massa (rodar o par `:dry` primeiro).
- **Fato/risco, não decisão aprovada** (registrado 2026-12-21): produção
  roda temporariamente a branch draft do PR #5, com a `main` parada desde
  2026-10-15 e CI `validar` vermelho no head do #5. Resolver decidindo o
  destino dos PRs #4/#5 — até lá, corrigir na branch errada não chega ao
  usuário. **Resolvido** em 2026-12-21: Pedro autorizou o merge do PR #5.
- **Vínculo de jogador** (2026-12-21): não criar ficha automática na entrada
  pelo código (duplicaria jogador já cadastrado); quem gerencia o elenco liga a
  conta. E-mail só vale como prova pelo JWT, nunca por `users.email`.
- **Harness com state/** (2026-12-21): estado atual, decisões e links
  moram em `state/`; AGENTS.md é o ponto de entrada, CLAUDE.md importa o
  AGENTS e mantém o mapa operacional, Constitution não foi alterada.

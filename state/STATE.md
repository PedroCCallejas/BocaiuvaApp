# STATE — Professô FC (BocaiuvaApp)

Atualizado em 2026-12-21. Sessão nova: leia `AGENTS.md`, a Constitution
(`.specify/memory/constitution.md`) e este arquivo antes de agir.

## Onde o projeto está

- **Produção** (https://bocaiuva-app.vercel.app, projeto Vercel `bocaiuva-app`)
  volta a seguir a `main` com o merge do PR #5, autorizado em 2026-12-21.
- **Merge na `main` publica em produção.** Em 2026-12-21 o merge do harness
  (PR #6, commit `7955f5b`) colocou no ar a `main` antiga, sem caixa, ajustes
  de arte nem correção de presença. Corrigido no mesmo dia por rollback na
  Vercel para o deploy de `3628e44`. Migration nova entra antes do merge.
- **PR #4** (cache/backup/monetização): todo o conteúdo está no PR #5.
- **CI:** a falha de 2026-11-18 foi um alerta do `picomatch` na auditoria,
  retirado pelo GitHub no mesmo dia, não as exceções vencidas. Bloqueios
  posteriores corrigidos por dependência; `security/audit-exceptions.json` está
  vazio. Detalhe em `docs/diagnostico-ci-auditoria-2026-10-13.md`.
- **Harness:** AGENTS.md (ponto de entrada) + CLAUDE.md (operacional) +
  Constitution (governança, prevalece) + skills em `.agents/skills/` e
  `.claude/skills/` + agentes em `.claude/agents/`. `state/` criado em
  2026-12-21 e já trazido da `main` para a branch do PR #5.

## Convite / vínculo de jogador — falta conferir com conta real

Quem entrava pelo código sem ficha prévia ficava preso. Spec em
`specs/001-vinculo-de-jogador/spec.md`: o admin liga a conta a um jogador na
tela Elenco, o e-mail reservado depois religa sozinho quando a pessoa abre o
app, e "Desvincular conta" limpa ficha e membership.

Migration `20261222021245_vinculo_de_jogador.sql` aplicada em produção em
2026-12-21, com funções iguais às do arquivo. Fluxo validado com dados fictícios
e PostgreSQL isolado; **falta conferir na tela real** a lista de membros sem
ficha e uma ligação de ponta a ponta. Vínculos antigos se completam quando cada
pessoa abre o app novo.

## Pendências de harness registradas

- Specs do Spec Kit vivem em `specs/<###-feature>/` (convenção do
  AGENTS.md); `state/specs/` guarda só o README da convenção até o Pedro
  decidir unificar. Nada foi movido.
- Skills `speckit-*` em `.claude/skills/` são do Spec Kit — não editadas.
- Workflow `context-check`: criado em `.github/workflows/context-check.yml`,
  independente do CI. Só chega aos outros PRs depois do merge do PR #5.

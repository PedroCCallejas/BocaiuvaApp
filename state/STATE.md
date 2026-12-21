# STATE — Professô FC (BocaiuvaApp)

Atualizado em 2026-12-21. Sessão nova: leia `AGENTS.md`, a Constitution
(`.specify/memory/constitution.md`) e este arquivo antes de agir.

## Onde o projeto está

- **Produção** (https://bocaiuva-app.vercel.app, projeto Vercel `bocaiuva-app`)
  roda a branch do **PR #5 draft** (`codex/entrega-caixa-expo58-20261109`,
  commit `3628e44`, deploy de 2026-11-18), **não a `main`**.
- **`main` parada desde 2026-10-15** (merge do PR #3, commit `d244583`).
- **PRs draft parados:** #4 (cache/backup/monetização, desde 2026-10-16) e
  #5 (caixa, navegação, Expo 58, artes compartilháveis, desde 2026-11-09,
  atualizado em 2026-11-18). Destino dos dois é decisão do Pedro.
- **CI:** workflow `validar` vermelho no head do PR #5 (2026-11-18); causa
  não confirmada — pista: exceções temporárias da auditoria de segurança
  vencidas em 2026-11-12. Confirmar lendo o log antes de afirmar.
- **Harness:** AGENTS.md (ponto de entrada) + CLAUDE.md (operacional) +
  Constitution (governança, prevalece) + skills em `.agents/skills/` e
  `.claude/skills/` + agentes em `.claude/agents/`. `state/` criado em
  2026-12-21. Este harness entra pela `main`; a branch do PR #5 recebe
  quando for atualizada/mergeada.

## Pendência aberta — fluxo de convite / vínculo de jogador

Caso real (2026-12-21): admin criou time (associação médica), jogador
entrou pelo código do time e ficou preso sem perfil — a RPC
`join_team_with_invite_code` cria membership ativo, mas só vincula
`player_id` se já existir ficha com `linked_user_id` ou `linked_email`
igual ao e-mail do login. Sem ficha, o app pede para o admin conferir o
e-mail da ficha; não há auto-vínculo posterior (admin salvar o e-mail
depois não religa — o jogador precisa digitar o código de novo).

Correção preparada como prompt para sessão do Claude Code na máquina do
Pedro (Passo 0: auditoria somente leitura e parar para OK — branch de
trabalho, causa do CI, desenho sem ficha, religar automático, mensagem).
**Próximo passo:** rodar o Passo 0 e decidir branch (#5 ou main) e desenho.

Orientação imediata ao admin (sem código): criar/editar a ficha do jogador
com o e-mail exato da conta dele em "E-mail reservado para vinculação" e
pedir para ele digitar o código do time outra vez, já logado.

## Pendências de harness registradas

- Specs do Spec Kit vivem em `specs/<###-feature>/` (convenção do
  AGENTS.md); `state/specs/` guarda só o README da convenção até o Pedro
  decidir unificar. Nada foi movido.
- Skills `speckit-*` em `.claude/skills/` são do Spec Kit — não editadas.
- Workflow `context-check` na CI ficou pendente: a integração do GitHub
  recusou criar árvore com `.github/workflows/context-check.yml`
  (403, 2026-12-21). Adicionar o arquivo numa sessão local com permissão
  de workflows; conteúdo pretendido: validar AGENTS ≤150 linhas, CLAUDE
  importa AGENTS, `state/` presente e skills com `description:`.

# Feature Specification: vínculo entre conta e jogador

**Feature Branch**: `fix/convite-vinculo-jogador`

**Created**: 2026-12-21

**Status**: Implementada localmente; migration ainda não aplicada em produção

**Input**: quem entra pelo código do time sem ficha prévia fica preso, com uma
mensagem que sugere aprovação ou confirmação de e-mail que não existem.

## AS-IS

- `join_team_with_invite_code` cria o membership ativo e só preenche `player_id`
  quando já há ficha com o `linked_user_id` ou o `linked_email` da conta.
- Se o e-mail for reservado depois, `app.current_player_id` e
  `resolvePlayerForUser` reconhecem a pessoa, mas nada é gravado.
- A RPC não grava `players.linked_user_id`. `exportar-dados` e `excluir-conta`
  procuram a ficha por essa coluna e não acham quem foi vinculado por e-mail.
- `users` só pode ser lida pela própria pessoa: o admin não vê o nome de quem
  entrou sem ficha e não tem como ligar a conta a um jogador.
- "Desvincular conta" limpa a ficha, mas deixa `team_members.player_id`, e a
  conta continua reconhecida como aquele jogador.

## TO-BE

### História 1 — admin resolve quem entrou sem ficha (P1)

1. **Dado** um membro ativo sem ficha, **quando** quem gerencia o elenco abre
   Elenco, **então** vê o nome da pessoa e pode ligá-la a um jogador existente
   ou criar a ficha dela.
2. **Dado** o vínculo feito, **então** `team_members.player_id` e
   `players.linked_user_id` são gravados na mesma transação, e a pessoa não
   precisa digitar o código de novo.
3. Jogador comum, gestor de outro time, ficha de outra conta, ficha inativa e
   pessoa que já tem ficha são recusados pelo banco.

### História 2 — e-mail reservado religa sozinho (P1)

1. **Dado** um membro sem ficha, **quando** o admin reserva o e-mail da conta e
   a pessoa abre ou atualiza o app, **então** o vínculo é gravado.
2. A gravação confia no e-mail do JWT, nunca em `users.email`, que é informado
   pelo cliente ao criar o perfil.
3. Duas fichas com o mesmo e-mail não são resolvidas automaticamente.

### História 3 — mensagem correta (P2)

1. Quem entra sem ficha lê que já está no time, que falta o administrador ligar
   a conta ao cadastro e que não precisa confirmar e-mail nem repetir o código.

### História 4 — desvincular desfaz o vínculo (P2)

1. "Desvincular conta" limpa ficha e membership na mesma transação. É o caminho
   de volta para um vínculo errado feito na História 1.

## Fora do escopo

- Criar ficha automaticamente ao entrar: duplicaria jogador já cadastrado.
- Exigir e-mail verificado no Firebase: muda a regra de acesso atual.
- Preenchimento em massa dos vínculos antigos: eles se completam quando cada
  pessoa abre o app.

## Critérios de sucesso

- `supabase/tests/vinculo_de_jogador.sql` cobre as recusas e os caminhos acima.
- Typecheck, testes, build web e auditoria passam.
- A migration é aplicada antes do frontend. O frontend novo, sem ela, continua
  abrindo o time normalmente.

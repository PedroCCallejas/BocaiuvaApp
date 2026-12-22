-- Somente em banco local reconstruido. Todos os registros sao ficticios.
begin;

insert into public.users(id, email, display_name, app_role) values
  ('vj-admin', 'vj-admin@example.invalid', 'Admin', 'team_admin'),
  ('vj-outro-admin', 'vj-outro@example.invalid', 'Outro', 'team_admin'),
  ('vj-ana', 'vj-ana@example.invalid', 'Ana', 'player'),
  ('vj-bia', 'vj-bia@example.invalid', 'Bia', 'player'),
  ('vj-caio', 'vj-caio@example.invalid', 'Caio', 'player'),
  -- users.email informado pelo cliente: diz ser Ana, mas o JWT desmente.
  ('vj-falso', 'vj-ana@example.invalid', 'Falso', 'player');
insert into public.teams(id, name, slug, primary_color, secondary_color, invite_code, admin_user_id) values
  ('vj-time', 'VJ', 'vj-time', '#111111', '#ffffff', 'VJTM01', 'vj-admin'),
  ('vj-time-b', 'VJ B', 'vj-time-b', '#111111', '#ffffff', 'VJTM02', 'vj-outro-admin');
insert into public.team_members(id, team_id, user_id, roles, can_manage_team, can_manage_players, status) values
  ('vj-m-admin', 'vj-time', 'vj-admin', array['admin'], true, true, 'active'),
  ('vj-m-outro', 'vj-time-b', 'vj-outro-admin', array['admin'], true, true, 'active');
insert into public.players(id, team_id, full_name, nickname, primary_position, status, linked_email) values
  ('vj-p-ana', 'vj-time', 'Ana', 'Ana', 'midfielder', 'active', null),
  ('vj-p-bia', 'vj-time', 'Bia', 'Bia', 'midfielder', 'active', null),
  ('vj-p-caio', 'vj-time', 'Caio', 'Caio', 'midfielder', 'active', 'VJ-Caio@example.invalid'),
  ('vj-p-inativo', 'vj-time', 'Inativo', 'Inativo', 'midfielder', 'inactive', null),
  ('vj-p-b', 'vj-time-b', 'B', 'B', 'midfielder', 'active', null);

create function pg_temp.entrar_como(p_uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', p_uid, 'email', p_uid || '@example.invalid', 'role', 'authenticated')::text, true)
$$;
create function pg_temp.recusa(p_sql text, p_estado text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlstate <> p_estado then
      raise exception 'Esperava % em [%], veio %: %', p_estado, p_sql, sqlstate, sqlerrm;
    end if;
    return;
  end;
  raise exception 'Deveria recusar: %', p_sql;
end $$;
create function pg_temp.confere(p_ok boolean, p_texto text) returns void language plpgsql as $$
begin
  if p_ok is not true then raise exception 'Falhou: %', p_texto; end if;
end $$;

set local role authenticated;

-- Entrar com ficha reservada grava os dois lados.
select pg_temp.entrar_como('vj-caio');
select pg_temp.confere((public.join_team_with_invite_code('VJTM01')).player_id = 'vj-p-caio', 'entrada reconhece a ficha');
select pg_temp.confere((select linked_user_id = 'vj-caio' from public.players where id = 'vj-p-caio'), 'entrada grava linked_user_id');

-- Entrar sem ficha nao bloqueia a entrada.
select pg_temp.entrar_como('vj-ana');
select pg_temp.confere((public.join_team_with_invite_code('VJTM01')).player_id is null, 'Ana entra sem ficha');
select pg_temp.confere((public.confirmar_meu_vinculo('vj-time')).player_id is null, 'confirmar sem ficha nao inventa vinculo');
select pg_temp.entrar_como('vj-bia');
select public.join_team_with_invite_code('VJTM01');
select pg_temp.entrar_como('vj-falso');
select public.join_team_with_invite_code('VJTM01');

-- Jogador comum nao lista, nao liga, nao desliga e nao assume ficha alheia.
select pg_temp.recusa($q$select * from public.listar_membros_sem_ficha('vj-time')$q$, '42501');
select pg_temp.recusa($q$select public.vincular_membro_ao_jogador('vj-time','vj-falso','vj-p-ana')$q$, '42501');
select pg_temp.recusa($q$select public.desvincular_conta_do_jogador('vj-p-caio')$q$, '42501');
select pg_temp.recusa($q$select public.confirmar_meu_vinculo('vj-time-b')$q$, '42501');
update public.players set linked_user_id = 'vj-falso' where id = 'vj-p-ana';
select pg_temp.confere((select linked_user_id is null from public.players where id = 'vj-p-ana'), 'update direto nao assume ficha');

-- Gestor de outro time tambem nao.
select pg_temp.entrar_como('vj-outro-admin');
select pg_temp.recusa($q$select * from public.listar_membros_sem_ficha('vj-time')$q$, '42501');
select pg_temp.recusa($q$select public.vincular_membro_ao_jogador('vj-time','vj-ana','vj-p-ana')$q$, '42501');
select pg_temp.recusa($q$select public.desvincular_conta_do_jogador('vj-p-caio')$q$, '42501');

-- Admin ve quem falta e liga a ficha certa.
select pg_temp.entrar_como('vj-admin');
select pg_temp.confere((select array_agg(user_id order by user_id) = array['vj-ana','vj-bia','vj-falso']
  from public.listar_membros_sem_ficha('vj-time')), 'lista so quem esta sem ficha');
select pg_temp.recusa($q$select public.vincular_membro_ao_jogador('vj-time','vj-bia','vj-p-caio')$q$, '23505');
select pg_temp.recusa($q$select public.vincular_membro_ao_jogador('vj-time','vj-bia','vj-p-inativo')$q$, '23503');
select pg_temp.recusa($q$select public.vincular_membro_ao_jogador('vj-time','vj-bia','vj-p-b')$q$, '23503');
select pg_temp.recusa($q$select public.vincular_membro_ao_jogador('vj-time','vj-outro-admin','vj-p-bia')$q$, '23503');
select pg_temp.confere((public.vincular_membro_ao_jogador('vj-time','vj-bia','vj-p-bia')).player_id = 'vj-p-bia', 'admin liga Bia');
select pg_temp.confere((select linked_user_id = 'vj-bia' from public.players where id = 'vj-p-bia'), 'ficha de Bia gravada');
select pg_temp.recusa($q$select public.vincular_membro_ao_jogador('vj-time','vj-bia','vj-p-ana')$q$, '23505');

-- E-mail reservado depois: so quem tem o e-mail no JWT assume a ficha.
update public.players set linked_email = 'vj-ana@example.invalid' where id = 'vj-p-ana';
select pg_temp.entrar_como('vj-falso');
select pg_temp.confere((public.confirmar_meu_vinculo('vj-time')).player_id is null, 'users.email nao serve de prova');
select pg_temp.entrar_como('vj-ana');
select pg_temp.confere((public.confirmar_meu_vinculo('vj-time')).player_id = 'vj-p-ana', 'Ana confirma sem redigitar o codigo');
select pg_temp.confere((select linked_user_id = 'vj-ana' from public.players where id = 'vj-p-ana'), 'ficha de Ana gravada');

-- Desvincular limpa ficha e membership, e a pessoa volta para a lista.
select pg_temp.entrar_como('vj-admin');
select pg_temp.confere((public.desvincular_conta_do_jogador('vj-p-bia')).linked_user_id is null, 'ficha de Bia limpa');
select pg_temp.confere((select player_id is null from public.team_members where team_id = 'vj-time' and user_id = 'vj-bia'), 'membership de Bia limpo');
select pg_temp.confere(exists(select 1 from public.listar_membros_sem_ficha('vj-time') where user_id = 'vj-bia'), 'Bia volta para a lista');

-- Duas fichas com o mesmo e-mail: ninguem escolhe no lugar do admin.
update public.players set linked_email = 'vj-bia@example.invalid' where id = 'vj-p-bia';
insert into public.players(id, team_id, full_name, nickname, primary_position, linked_email)
values ('vj-p-bia2', 'vj-time', 'Bia 2', 'Bia 2', 'midfielder', 'vj-bia@example.invalid');
select pg_temp.entrar_como('vj-bia');
select pg_temp.confere((public.confirmar_meu_vinculo('vj-time')).player_id is null, 'ambiguidade nao vincula');
select pg_temp.entrar_como('vj-admin');
select pg_temp.confere(exists(select 1 from public.listar_membros_sem_ficha('vj-time') where user_id = 'vj-bia'), 'ambiguidade fica visivel para o admin');

-- Vinculo antigo, com membership e sem linked_user_id, e completado.
reset role;
select set_config('request.jwt.claims', '{}', true);
update public.players set linked_user_id = null where id = 'vj-p-caio';
select pg_temp.confere((select linked_user_id is null from public.players where id = 'vj-p-caio'), 'estado antigo montado');
set local role authenticated;
select pg_temp.entrar_como('vj-caio');
select public.confirmar_meu_vinculo('vj-time');
select pg_temp.confere((select linked_user_id = 'vj-caio' from public.players where id = 'vj-p-caio'), 'vinculo antigo completado');

set local role anon;
select set_config('request.jwt.claims', '{}', true);
select pg_temp.recusa($q$select public.confirmar_meu_vinculo('vj-time')$q$, '42501');
select pg_temp.recusa($q$select * from public.listar_membros_sem_ficha('vj-time')$q$, '42501');

reset role;
rollback;

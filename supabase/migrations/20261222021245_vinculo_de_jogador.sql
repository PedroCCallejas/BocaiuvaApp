-- Vinculo entre conta e jogador (specs/001-vinculo-de-jogador).
--
-- Aditiva: nao altera linhas existentes, policies nem colunas. O e-mail usado
-- como prova e sempre o do JWT; users.email vem do cliente e nao serve.

-- ---------------------------------------------------------------------------
-- Guarda: a propria pessoa pode assumir a ficha reservada para o seu e-mail.
-- ---------------------------------------------------------------------------

create or replace function app.guard_player_self_edit()
returns trigger
language plpgsql
security definer
set search_path = public, app, pg_temp
as $$
begin
  if app.current_uid() = '' or app.can_manage_players(new.team_id) then
    return new;
  end if;

  new.team_id := old.team_id;

  -- app.current_player_id ja reconhece essa ficha como dela; aqui o vinculo
  -- apenas deixa de depender do e-mail. Qualquer outra troca e desfeita.
  if not (
    nullif(old.linked_user_id, '') is null
    and new.linked_user_id = app.current_uid()
    and app.current_email() <> ''
    and lower(coalesce(old.linked_email, '')) = app.current_email()
    and app.is_team_member(old.team_id)
  ) then
    new.linked_user_id := old.linked_user_id;
  end if;

  new.linked_email := old.linked_email;
  new.full_name := old.full_name;
  new.status := old.status;
  new.manual_stats := old.manual_stats;
  new.fee_exemption := old.fee_exemption;
  new.deleted_at := old.deleted_at;
  new.allow_self_edit_jersey_number := old.allow_self_edit_jersey_number;
  new.presentation_video_url := old.presentation_video_url;
  new.primary_position := old.primary_position;

  -- Numero da camisa so muda sozinho se o admin liberou, ou se ainda nao havia.
  if not coalesce(old.allow_self_edit_jersey_number, false)
     and coalesce(old.jersey_number, 0) <> 0 then
    new.jersey_number := old.jersey_number;
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Entrada por codigo: igual a 20260904042941, mais a gravacao na ficha.
-- ---------------------------------------------------------------------------

create or replace function public.join_team_with_invite_code(p_invite_code text)
returns public.team_members
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := app.current_uid();
  v_code text := left(upper(regexp_replace(coalesce(p_invite_code, ''), '[^A-Za-z0-9]', '', 'g')), 6);
  v_team_id text;
  v_player_id text;
  v_membership public.team_members;
begin
  if v_uid = '' then
    raise exception 'Autenticacao obrigatoria.' using errcode = '28000';
  end if;

  if length(v_code) < 4 then
    raise exception 'Codigo de convite invalido.' using errcode = '22023';
  end if;

  select t.id
    into v_team_id
  from public.teams t
  where t.invite_code = v_code
  limit 1;

  if v_team_id is null then
    raise exception 'Codigo de convite invalido.' using errcode = '22023';
  end if;

  if not exists (select 1 from public.users u where u.id = v_uid) then
    raise exception 'Crie o perfil da conta antes de entrar no time.' using errcode = '23503';
  end if;

  select p.id
    into v_player_id
  from public.team_members m
  join public.players p
    on p.id = m.player_id
   and p.team_id = m.team_id
  where m.team_id = v_team_id
    and m.user_id = v_uid
    and p.deleted_at is null
    and p.status <> 'inactive'
  limit 1;

  if v_player_id is null then
    select p.id
      into v_player_id
    from public.players p
    where p.team_id = v_team_id
      and p.deleted_at is null
      and p.status <> 'inactive'
      and (
        p.linked_user_id = v_uid
        or (
          p.linked_user_id is null
          and app.current_email() <> ''
          and lower(coalesce(p.linked_email, '')) = app.current_email()
        )
      )
    order by case when p.linked_user_id = v_uid then 0 else 1 end, p.created_at
    limit 1;
  end if;

  insert into public.team_members (
    id,
    team_id,
    user_id,
    player_id,
    invite_code_used,
    roles,
    can_manage_team,
    can_manage_players,
    joined_at,
    status
  )
  values (
    gen_random_uuid()::text,
    v_team_id,
    v_uid,
    v_player_id,
    v_code,
    array['player']::text[],
    false,
    false,
    now(),
    'active'
  )
  on conflict (team_id, user_id) do update
    set status = 'active',
        invite_code_used = excluded.invite_code_used,
        player_id = excluded.player_id,
        updated_at = now()
  returning * into v_membership;

  -- Grava tambem na ficha: exportar-dados e excluir-conta procuram por
  -- linked_user_id. O membership precisa existir antes, por causa do guarda.
  if v_player_id is not null and app.current_email() <> '' then
    update public.players
    set linked_user_id = v_uid
    where id = v_player_id
      and nullif(linked_user_id, '') is null
      and lower(coalesce(linked_email, '')) = app.current_email();
  end if;

  update public.users
  set active_team_id = v_team_id,
      updated_at = now()
  where id = v_uid;

  return v_membership;
end;
$$;

revoke all on function public.join_team_with_invite_code(text) from public, anon;
grant execute on function public.join_team_with_invite_code(text) to authenticated;

-- ---------------------------------------------------------------------------
-- E-mail reservado depois da entrada: a propria pessoa confirma o vinculo.
-- ---------------------------------------------------------------------------

create or replace function public.confirmar_meu_vinculo(p_team_id text)
returns public.team_members
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := app.current_uid();
  v_email text := app.current_email();
  v_membership public.team_members;
  v_candidatos text[];
begin
  if v_uid = '' then
    raise exception 'Autenticacao obrigatoria.' using errcode = '28000';
  end if;

  select * into v_membership
  from public.team_members m
  where m.team_id = p_team_id and m.user_id = v_uid and m.status = 'active'
  for update;

  if not found then
    raise exception 'Voce nao participa deste time.' using errcode = '42501';
  end if;

  select array_agg(p.id) into v_candidatos
  from public.players p
  where p.team_id = p_team_id
    and p.deleted_at is null
    and p.status <> 'inactive'
    and (v_membership.player_id is null or p.id = v_membership.player_id)
    and (
      p.linked_user_id = v_uid
      or (
        nullif(p.linked_user_id, '') is null
        and v_email <> ''
        and lower(coalesce(p.linked_email, '')) = v_email
      )
    )
    and not exists (
      select 1 from public.team_members outro
      where outro.team_id = p_team_id
        and outro.player_id = p.id
        and outro.user_id <> v_uid
        and outro.status = 'active'
    );

  -- Nenhuma ou mais de uma: quem decide e o administrador.
  if coalesce(cardinality(v_candidatos), 0) <> 1 then
    return v_membership;
  end if;

  update public.players
  set linked_user_id = v_uid
  where id = v_candidatos[1] and nullif(linked_user_id, '') is null;

  if v_membership.player_id is null then
    update public.team_members
    set player_id = v_candidatos[1]
    where id = v_membership.id
    returning * into v_membership;
  end if;

  return v_membership;
end;
$$;

-- ---------------------------------------------------------------------------
-- Administrador: ver quem entrou sem ficha, ligar e desligar.
-- ---------------------------------------------------------------------------

-- security definer porque users so e legivel pela propria pessoa. Devolve
-- apenas nome e data de entrada; o e-mail nao sai daqui.
create or replace function public.listar_membros_sem_ficha(p_team_id text)
returns table (user_id text, display_name text, joined_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.can_manage_players(p_team_id) then
    raise exception 'Sem permissao para gerenciar o elenco.' using errcode = '42501';
  end if;

  return query
  select m.user_id, u.display_name, m.joined_at
  from public.team_members m
  join public.users u on u.id = m.user_id
  where m.team_id = p_team_id
    and m.status = 'active'
    and 'player' = any (m.roles)
    and not exists (
      select 1 from public.players p
      where p.team_id = p_team_id
        and p.deleted_at is null
        and (
          p.id = m.player_id
          or p.linked_user_id = m.user_id
        )
    )
    -- Uma unica ficha reservada se resolve quando a pessoa abrir o app. Com
    -- duas, so o administrador desempata, entao a pessoa continua na lista.
    and (
      select count(*) from public.players p
      where p.team_id = p_team_id
        and p.deleted_at is null
        and p.status <> 'inactive'
        and nullif(p.linked_user_id, '') is null
        and nullif(p.linked_email, '') is not null
        and lower(p.linked_email) = lower(u.email)
    ) <> 1
  order by m.joined_at, m.user_id;
end;
$$;

create or replace function public.vincular_membro_ao_jogador(
  p_team_id text,
  p_user_id text,
  p_player_id text
)
returns public.team_members
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_membership public.team_members;
  v_player public.players;
begin
  if not app.can_manage_players(p_team_id) then
    raise exception 'Sem permissao para gerenciar o elenco.' using errcode = '42501';
  end if;

  select * into v_membership
  from public.team_members m
  where m.team_id = p_team_id and m.user_id = p_user_id and m.status = 'active'
  for update;

  if not found then
    raise exception 'Essa pessoa nao participa mais do time.' using errcode = '23503';
  end if;

  select * into v_player
  from public.players p
  where p.id = p_player_id
    and p.team_id = p_team_id
    and p.deleted_at is null
    and p.status <> 'inactive'
  for update;

  if not found then
    raise exception 'Jogador indisponivel neste time.' using errcode = '23503';
  end if;

  if nullif(v_player.linked_user_id, '') is not null
     and v_player.linked_user_id <> p_user_id then
    raise exception 'Jogador ja vinculado a outra conta.' using errcode = '23505';
  end if;

  if exists (
    select 1 from public.team_members m
    where m.team_id = p_team_id
      and m.player_id = p_player_id
      and m.user_id <> p_user_id
      and m.status = 'active'
  ) or exists (
    select 1 from public.players p
    where p.team_id = p_team_id
      and p.id <> p_player_id
      and p.deleted_at is null
      and (p.id = v_membership.player_id or p.linked_user_id = p_user_id)
  ) then
    raise exception 'Conta ou jogador ja possui vinculo.' using errcode = '23505';
  end if;

  update public.players
  set linked_user_id = p_user_id
  where id = p_player_id;

  update public.team_members
  set player_id = p_player_id
  where id = v_membership.id
  returning * into v_membership;

  return v_membership;
end;
$$;

create or replace function public.desvincular_conta_do_jogador(p_player_id text)
returns public.players
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_player public.players;
begin
  select * into v_player
  from public.players p
  where p.id = p_player_id
  for update;

  if not found or not app.can_manage_players(v_player.team_id) then
    raise exception 'Sem permissao para gerenciar este jogador.' using errcode = '42501';
  end if;

  update public.team_members
  set player_id = null
  where team_id = v_player.team_id and player_id = p_player_id;

  update public.players
  set linked_user_id = null, linked_email = null
  where id = p_player_id
  returning * into v_player;

  return v_player;
end;
$$;

revoke all on function public.confirmar_meu_vinculo(text) from public, anon;
revoke all on function public.listar_membros_sem_ficha(text) from public, anon;
revoke all on function public.vincular_membro_ao_jogador(text, text, text) from public, anon;
revoke all on function public.desvincular_conta_do_jogador(text) from public, anon;
grant execute on function public.confirmar_meu_vinculo(text) to authenticated;
grant execute on function public.listar_membros_sem_ficha(text) to authenticated;
grant execute on function public.vincular_membro_ao_jogador(text, text, text) to authenticated;
grant execute on function public.desvincular_conta_do_jogador(text) to authenticated;

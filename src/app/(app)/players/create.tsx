import { Alert, StyleSheet, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';

import { PlayerForm } from '@/components/forms/PlayerForm';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Screen } from '@/components/ui/Screen';
import { fonts } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  getProfilePhotoSaveErrorMessage,
  getProfilePhotoUploadErrorMessage,
  isPermissionDeniedError,
} from '@/lib/profile-photo-errors';
import { buildPlayerPhotoStoragePath, uploadImage } from '@/lib/uploadImage';
import type { UnlinkedTeamMember } from '@/services/repository/types';
import { useAppStore } from '@/store/app-store';
import {
  selectCanManagePlayers,
  selectCurrentTeam,
  selectTeamPlayers,
} from '@/store/selectors';

export default function CreatePlayerScreen() {
  const theme = useAppTheme();
  const team = useAppStore(selectCurrentTeam);
  const canManage = useAppStore(selectCanManagePlayers);
  const players = useAppStore(selectTeamPlayers);
  const createPlayer = useAppStore((state) => state.createPlayer);
  const updatePlayer = useAppStore((state) => state.updatePlayer);
  const listUnlinkedMembers = useAppStore((state) => state.listUnlinkedMembers);
  const linkMemberToPlayer = useAppStore((state) => state.linkMemberToPlayer);
  // Só o id vai na URL; o nome é relido pelo banco, que confere a permissão.
  const params = useLocalSearchParams<{ membro?: string | string[] }>();
  const memberUserId = Array.isArray(params.membro) ? params.membro[0] : params.membro;
  const teamId = team?.id ?? null;
  const [member, setMember] = useState<UnlinkedTeamMember | null>(null);
  const [memberStatus, setMemberStatus] = useState<'loading' | 'ready' | 'unavailable'>(
    memberUserId ? 'loading' : 'ready',
  );

  useEffect(() => {
    if (!memberUserId || !teamId || !canManage) return;
    let active = true;

    listUnlinkedMembers(teamId)
      .then((members) => {
        if (!active) return;
        const found = members.find((item) => item.userId === memberUserId) ?? null;
        setMember(found);
        setMemberStatus(found ? 'ready' : 'unavailable');
      })
      .catch(() => {
        if (active) setMemberStatus('unavailable');
      });

    return () => {
      active = false;
    };
  }, [canManage, listUnlinkedMembers, memberUserId, teamId]);

  const [photoUploadProgress, setPhotoUploadProgress] = useState<number | null>(null);
  const suggestedJersey = players.reduce((max, player) => Math.max(max, player.jerseyNumber), 0) + 1;

  if (!team || !canManage) {
    return (
      <Screen>
        <EmptyState
          title="Acesso restrito"
          description="Somente o administrador do time pode cadastrar jogadores."
        />
      </Screen>
    );
  }

  if (memberStatus === 'loading') {
    return <LoadingState title="Buscando quem entrou no time…" description="Preparando a ficha." />;
  }

  if (memberStatus === 'unavailable') {
    return (
      <Screen>
        <EmptyState
          title="Essa pessoa não está mais sem ficha"
          description="O vínculo pode já ter sido feito. Volte ao elenco e confira a lista."
          actionLabel="Voltar ao elenco"
          onAction={() => router.replace('/players')}
        />
      </Screen>
    );
  }

  return (
    <Screen formMode>
      <View style={styles.hero}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Novo jogador</Text>
        <Text style={[styles.description, { color: theme.colors.textMuted }]}>
          {member
            ? `A ficha será ligada à conta de ${member.displayName} assim que você salvar.`
            : 'Cadastre quem vai entrar em campo e, se quiser, informe o total atual do atleta antes dos próximos jogos.'}
        </Text>
      </View>
      <PlayerForm
        variant="admin"
        submitLabel="Salvar jogador"
        imageUploadProgress={photoUploadProgress}
        defaults={{
          fullName: member?.displayName ?? '',
          nickname: member?.displayName.trim().split(/\s+/)[0] ?? '',
          photoUrl: '',
          jerseyNumber: suggestedJersey,
          primaryPosition: 'midfielder',
          secondaryPositions: [],
          dominantFoot: 'right',
          status: 'active',
          linkedEmail: '',
          bio: '',
          preferredPosition: 'midfielder',
          introVideoUrl: '',
          celebrationVideoUrl: '',
          allowSelfEditJerseyNumber: false,
          manualStats: {
            matches: 0,
            goals: 0,
            assists: 0,
            wins: 0,
            draws: 0,
            losses: 0,
            mvps: 0,
          },
        }}
        onSubmit={async (payload) => {
          try {
            const { pendingPhoto, ...playerPayload } = payload;
            const playerId = await createPlayer({
              ...playerPayload,
              teamId: team.id,
              photoUrl: pendingPhoto ? null : playerPayload.photoUrl ?? null,
              linkedUserId: null,
              linkedEmail: playerPayload.linkedEmail ?? null,
              introVideoUrl: playerPayload.introVideoUrl ?? null,
              celebrationVideoUrl: playerPayload.celebrationVideoUrl ?? null,
              allowSelfEditJerseyNumber:
                playerPayload.allowSelfEditJerseyNumber ?? false,
              manualStats: playerPayload.manualStats,
            });

            if (member) {
              try {
                await linkMemberToPlayer({
                  teamId: team.id,
                  userId: member.userId,
                  playerId,
                });
              } catch (error) {
                Alert.alert(
                  'Jogador salvo, mas ainda sem conta',
                  `${error instanceof Error ? error.message : 'Não foi possível ligar a conta.'} Na tela Elenco, escolha este jogador para ${member.displayName}.`,
                );
              }
            }

            if (pendingPhoto) {
              try {
                setPhotoUploadProgress(0);
                const uploadedPhoto = await uploadImage({
                  asset: pendingPhoto,
                  storagePath: buildPlayerPhotoStoragePath(team.id, playerId),
                  cacheBustKey: Date.now(),
                  onProgress: setPhotoUploadProgress,
                });
                await updatePlayer(playerId, {
                  photoUrl: uploadedPhoto.downloadUrl,
                });
              } catch (error) {
                if (__DEV__) {
                  console.error('[player-photo] create-upload', error);
                }

                Alert.alert(
                  'Jogador salvo sem foto',
                  isPermissionDeniedError(error)
                    ? getProfilePhotoSaveErrorMessage(error)
                    : getProfilePhotoUploadErrorMessage(error),
                );
              } finally {
                setPhotoUploadProgress(null);
              }
            }

            router.replace(`/players/${playerId}`);
          } catch (error) {
            setPhotoUploadProgress(null);
            Alert.alert(
              'Não foi possível salvar',
              error instanceof Error ? error.message : 'Tente novamente.',
            );
          }
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: 8,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 32,
    fontWeight: '900',
  },
  description: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
});

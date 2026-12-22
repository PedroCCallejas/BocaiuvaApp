import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { AppButton } from '@/components/ui/AppButton';
import { fonts } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { isPlayerAvailableForLinking } from '@/lib/player-linking';
import type { UnlinkedTeamMember } from '@/services/repository/types';
import { useAppStore } from '@/store/app-store';
import type { Player } from '@/types/domain';

interface UnlinkedMembersCardProps {
  teamId: string;
  players: Player[];
}

/** Quem entrou pelo código e ainda não foi ligado a um jogador do elenco. */
export function UnlinkedMembersCard({ teamId, players }: UnlinkedMembersCardProps) {
  const theme = useAppTheme();
  const teamMembers = useAppStore((state) => state.snapshot.teamMembers);
  const listUnlinkedMembers = useAppStore((state) => state.listUnlinkedMembers);
  const linkMemberToPlayer = useAppStore((state) => state.linkMemberToPlayer);
  const [members, setMembers] = useState<UnlinkedTeamMember[]>([]);
  const [choosingFor, setChoosingFor] = useState<string | null>(null);
  const [savingPlayerId, setSavingPlayerId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const availablePlayers = useMemo(() => {
    const takenPlayerIds = new Set(
      teamMembers
        .filter((member) => member.teamId === teamId && member.status === 'active')
        .map((member) => member.playerId),
    );

    return players.filter(
      (player) =>
        isPlayerAvailableForLinking(player) &&
        !player.linkedUserId &&
        !takenPlayerIds.has(player.id),
    );
  }, [players, teamId, teamMembers]);

  useEffect(() => {
    let active = true;

    listUnlinkedMembers(teamId)
      .then((result) => {
        if (!active) return;
        setMembers(result);
        setErrorMessage(null);
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          error instanceof Error ? error.message : 'Não foi possível ver quem está sem ficha.',
        );
      });

    return () => {
      active = false;
    };
  }, [attempt, listUnlinkedMembers, players, teamId, teamMembers]);

  async function handleLink(userId: string, playerId: string) {
    setSavingPlayerId(playerId);
    setErrorMessage(null);

    try {
      await linkMemberToPlayer({ teamId, userId, playerId });
      setMembers((current) => current.filter((member) => member.userId !== userId));
      setChoosingFor(null);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Não foi possível ligar a conta ao jogador.',
      );
    } finally {
      setSavingPlayerId(null);
    }
  }

  if (members.length === 0 && !errorMessage) {
    return null;
  }

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.warning },
      ]}>
      <View style={styles.copy}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.colors.text }]}>
          Entraram no time e estão sem ficha
        </Text>
        <Text style={[styles.description, { color: theme.colors.textMuted }]}>
          Ligue cada conta ao jogador certo. A pessoa não precisa digitar o código de novo.
        </Text>
      </View>

      {members.map((member) => {
        const choosing = choosingFor === member.userId;

        return (
          <View key={member.userId} style={[styles.member, { borderColor: theme.colors.border }]}>
            <Text style={[styles.name, { color: theme.colors.text }]}>{member.displayName}</Text>
            <View style={styles.actions}>
              {availablePlayers.length > 0 ? (
                <AppButton
                  label={choosing ? 'Cancelar' : 'Escolher jogador'}
                  size="sm"
                  variant={choosing ? 'ghost' : 'primary'}
                  disabled={savingPlayerId !== null}
                  onPress={() => setChoosingFor(choosing ? null : member.userId)}
                />
              ) : null}
              <AppButton
                label="Criar ficha"
                size="sm"
                variant="secondary"
                disabled={savingPlayerId !== null}
                onPress={() =>
                  router.push(`/players/create?membro=${encodeURIComponent(member.userId)}` as never)
                }
              />
            </View>
            {choosing ? (
              <View style={styles.options}>
                <Text style={[styles.description, { color: theme.colors.textMuted }]}>
                  Qual destes jogadores é {member.displayName}?
                </Text>
                {availablePlayers.map((player) => (
                  <AppButton
                    key={player.id}
                    label={`#${player.jerseyNumber} ${player.nickname}`}
                    size="sm"
                    variant="secondary"
                    fullWidth
                    loading={savingPlayerId === player.id}
                    disabled={savingPlayerId !== null}
                    onPress={() => void handleLink(member.userId, player.id)}
                  />
                ))}
              </View>
            ) : null}
          </View>
        );
      })}

      {errorMessage ? (
        <View style={styles.copy}>
          <Text accessibilityRole="alert" style={[styles.description, { color: theme.colors.danger }]}>
            {errorMessage}
          </Text>
          {members.length === 0 ? (
            <AppButton
              label="Tentar de novo"
              size="sm"
              variant="secondary"
              onPress={() => setAttempt((current) => current + 1)}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 16,
    gap: 14,
  },
  copy: {
    gap: 4,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 16,
    fontWeight: '800',
  },
  description: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  member: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 10,
  },
  name: {
    fontFamily: fonts.heading,
    fontSize: 15,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  options: {
    gap: 8,
  },
});

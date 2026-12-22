import { useState } from 'react';
import { router, usePathname } from 'expo-router';
import { Alert, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { CartaoDeAvisos } from '@/components/notifications/CartaoDeAvisos';
import { AppButton } from '@/components/ui/AppButton';
import { AppNavigation } from '@/components/navigation/AppNavigation';
import { Avatar } from '@/components/ui/Avatar';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { APP_NAME } from '@/constants/branding';
import { fonts } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { downloadMyData } from '@/services/account/export-data';
import { useAppStore } from '@/store/app-store';
import {
  selectCurrentPlayer,
  selectCurrentRoleLabel,
  selectCurrentTeam,
  selectCurrentUser,
} from '@/store/selectors';

export default function ProfileScreen() {
  const isWeb = Platform.OS === 'web';
  const { width } = useWindowDimensions();
  const standaloneAccount = usePathname() === '/account';
  const theme = useAppTheme();
  const user = useAppStore(selectCurrentUser);
  const player = useAppStore(selectCurrentPlayer);
  const team = useAppStore(selectCurrentTeam);
  const currentRoleLabel = useAppStore(selectCurrentRoleLabel);
  const logout = useAppStore((state) => state.logout);
  const deleteAccount = useAppStore((state) => state.deleteAccount);
  const currentUserId = useAppStore((state) => state.currentUserId);
  const [loggingOut, setLoggingOut] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  if (!user) {
    return null;
  }

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await logout();
      router.replace('/login');
    } catch (error) {
      Alert.alert(
        'Não foi possível sair',
        error instanceof Error ? error.message : 'Tente novamente.',
      );
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleDeleteAccount() {
    setDeletingAccount(true);

    try {
      await deleteAccount();
      setDeleteModalVisible(false);
      router.replace('/login');
    } catch (error) {
      Alert.alert(
        'Não foi possível excluir a conta',
        error instanceof Error ? error.message : 'Tente novamente.',
      );
    } finally {
      setDeletingAccount(false);
    }
  }

  async function handleExportData() {
    setExportingData(true);

    try {
      await downloadMyData();
    } catch (error) {
      Alert.alert(
        'Não foi possível baixar seus dados',
        error instanceof Error ? error.message : 'Tente novamente.',
      );
    } finally {
      setExportingData(false);
    }
  }

  return (
    <Screen hideWebHeader={standaloneAccount}>
      {standaloneAccount || width < 768 ? <AppNavigation /> : null}
      {!isWeb ? (
        <SectionHeader
          title="Conta e acesso"
          subtitle={`Seu cadastro dentro do ${APP_NAME}`}
        />
      ) : null}
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}>
        <View style={styles.header}>
          <Avatar name={user.displayName} photoUrl={player?.photoUrl} size={84} />
          <View style={styles.copy}>
            <Text style={[styles.name, { color: theme.colors.text }]}>{user.displayName}</Text>
            <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>{user.email}</Text>
            <View style={styles.badgeRow}>
              <Pill
                label={currentRoleLabel}
                backgroundColor={theme.colors.backgroundElevated}
                borderColor={theme.colors.border}
                textColor={theme.colors.text}
              />
              <Pill
                label={player ? `Atleta: ${player.nickname}` : 'Sem atleta conectado'}
                color={theme.colors.secondary}
              />
            </View>
          </View>
        </View>
        <View style={styles.metaBlock}>
          <Text style={[styles.metaLabel, { color: theme.colors.textMuted }]}>Time atual</Text>
          <Text style={[styles.metaValue, { color: theme.colors.text }]}>
            {team?.name ?? 'Você ainda não faz parte de um time'}
          </Text>
        </View>
        <View style={styles.metaBlock}>
          <Text style={[styles.metaLabel, { color: theme.colors.textMuted }]}>Perfil no elenco</Text>
          <Text style={[styles.metaValue, { color: theme.colors.text }]}>
            {player
              ? `#${player.jerseyNumber} ${player.nickname}`
              : 'Sem atleta associado por enquanto'}
          </Text>
        </View>
        <Text style={[styles.note, { color: theme.colors.textMuted }]}>
          {team
            ? 'Seu time está pronto para jogar.'
            : 'Use um código de convite para entrar em um time ou atualizar seu acesso.'}
        </Text>
        <AppButton
          label={team ? 'Trocar time' : 'Entrar com código'}
          variant="secondary"
          onPress={() => router.push('/team-access' as never)}
        />
        {player ? (
          <AppButton
            label="Editar meu perfil de jogador"
            variant="secondary"
            onPress={() => router.push(`/players/${player.id}/edit`)}
          />
        ) : team ? (
          <Text style={[styles.note, { color: theme.colors.textMuted }]}>
            Você já faz parte do time. Falta só o administrador ligar sua conta ao seu cadastro de
            jogador, na tela Elenco. Não é preciso confirmar e-mail nem digitar o código de novo.
          </Text>
        ) : null}
        <CartaoDeAvisos userId={currentUserId} />

        <AppButton
          label="Sair"
          variant="danger"
          onPress={() => void handleLogout()}
          loading={loggingOut}
        />
        <AppButton
          label="Baixar meus dados"
          variant="secondary"
          onPress={() => void handleExportData()}
          loading={exportingData}
        />
        <Text style={[styles.note, { color: theme.colors.textMuted }]}>
          Ao excluir sua conta, seus vínculos e dados pessoais serão removidos. O histórico de
          partidas será preservado sem identificar você. Proprietários precisam excluir ou
          transferir seus times antes.
        </Text>
        <AppButton
          label="Excluir minha conta"
          variant="danger"
          onPress={() => setDeleteModalVisible(true)}
        />
      </View>
      <ConfirmModal
        visible={deleteModalVisible}
        title="Excluir sua conta definitivamente?"
        description="Essa ação remove seu acesso, vínculos, inscrições de aviso e dados pessoais. Ela não pode ser desfeita."
        confirmLabel="Excluir definitivamente"
        destructive
        loading={deletingAccount}
        onCancel={() => setDeleteModalVisible(false)}
        onConfirm={() => void handleDeleteAccount()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 28,
    padding: 20,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontFamily: fonts.heading,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 14,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  metaBlock: {
    gap: 4,
  },
  metaLabel: {
    fontFamily: fonts.heading,
    fontSize: 12,
    fontWeight: '700',
  },
  metaValue: {
    fontFamily: fonts.body,
    fontSize: 14,
  },
  note: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 20,
  },
});

import type {
  FirestorePublicTeamDocument,
  FirestoreTeamMembershipIndexDocument,
  FirestoreTeamInviteDocument,
} from '@/types/firestore';
import type { JoinTeamPlayerLinkResolution } from '@/lib/player-linking';
import type {
  AppNotification,
  AttendanceRecord,
  AttendanceStatus,
  Expense,
  ExpenseCategory,
  ExpenseSplitMode,
  FootPreference,
  Lineup,
  LineupNode,
  Match,
  MatchPosterSettings,
  MatchFieldCost,
  MatchFieldPayment,
  MatchDiaryEntry,
  MatchDiaryMood,
  MatchStat,
  MatchType,
  MvpVote,
  ManualPlayerStats,
  Player,
  PlayerFeeExemption,
  PlayerRating,
  PublicTeamProfile,
  PublicTeamSummary,
  PublicOpponentSource,
  Position,
  TeamRatingCriterion,
  Season,
  Team,
  TeamMember,
  User,
} from '@/types/domain';
import type {
  ImportLegacyMatchesResult,
  ImportedMatchPayloadItem,
  LegacyMatchImportPreview,
  RegisterFinishedMatchPlayerInput,
} from '@/types/match-import';

/** `firebase` permanece no tipo apenas para os arquivos históricos de migração. */
export type RepositoryMode = 'mock' | 'supabase' | 'firebase';

export interface AppSnapshot {
  users: User[];
  teams: Team[];
  teamMembers: TeamMember[];
  players: Player[];
  matches: Match[];
  lineups: Lineup[];
  attendance: AttendanceRecord[];
  matchStats: MatchStat[];
  matchDiaryEntries: MatchDiaryEntry[];
  mvpVotes: MvpVote[];
  playerRatings: PlayerRating[];
  ratingCriteria: TeamRatingCriterion[];
  notifications: AppNotification[];
  seasons: Season[];
  expenseCategories: ExpenseCategory[];
  expenses: Expense[];
  accessNotice?: string | null;
}

export interface UserCredential {
  userId: string;
  email: string;
  password: string;
}

export interface MockDatabase extends AppSnapshot {
  credentials: UserCredential[];
  publicTeams: FirestorePublicTeamDocument[];
  teamInvites: FirestoreTeamInviteDocument[];
  teamMembershipIndex: FirestoreTeamMembershipIndexDocument[];
}

export const emptySnapshot: AppSnapshot = {
  users: [],
  teams: [],
  teamMembers: [],
  players: [],
  matches: [],
  lineups: [],
  attendance: [],
  matchStats: [],
  matchDiaryEntries: [],
  mvpVotes: [],
  playerRatings: [],
  ratingCriteria: [],
  notifications: [],
  seasons: [],
  expenseCategories: [],
  expenses: [],
  accessNotice: null,
};

export interface LoginInput {
  email: string;
  password: string;
}

export interface GoogleLoginInput {
  idToken?: string | null;
  accessToken?: string | null;
}

export interface RegisterInput {
  displayName: string;
  email: string;
  password: string;
}

export interface CreateTeamInput {
  name: string;
  coachName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  presentationVideoUrl?: string | null;
  description?: string | null;
}

export interface UpdateTeamInput {
  name: string;
  coachName: string;
  slug: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  presentationVideoUrl?: string | null;
  description?: string | null;
  isPublic?: boolean;
  city?: string | null;
  state?: string | null;
  neighborhood?: string | null;
  homeFieldName?: string | null;
  homeFieldLocationUrl?: string | null;
  defaultPixKey?: string | null;
  defaultPaymentResponsibleName?: string | null;
  defaultMatchWeekday?: number | null;
  defaultAttendanceStatus?: 'pending' | 'absent';
  contactName?: string | null;
  contactPhone?: string | null;
  contactWhatsapp?: string | null;
  publicDescription?: string | null;
  allowFriendlyContact?: boolean;
  publicRosterEnabled?: boolean;
}

export interface CreateMatchInput {
  teamId: string;
  seasonId?: string | null;
  date: string;
  time: string;
  venue: string;
  locationUrl?: string | null;
  opponentName: string;
  opponentLogoUrl?: string | null;
  opponentTeamId?: string | null;
  opponentTeamName?: string | null;
  opponentTeamLogoUrl?: string | null;
  opponentSource?: PublicOpponentSource | null;
  linePlayersCount: number;
  matchType: MatchType;
  notes?: string;
}

export interface UpdateMatchInput {
  seasonId?: string | null;
  date: string;
  time: string;
  venue: string;
  locationUrl?: string | null;
  opponentName: string;
  opponentLogoUrl?: string | null;
  opponentTeamId?: string | null;
  opponentTeamName?: string | null;
  opponentTeamLogoUrl?: string | null;
  opponentSource?: PublicOpponentSource | null;
  linePlayersCount: number;
  matchType: MatchType;
  notes?: string;
  fieldCost?: MatchFieldCost | null;
  status?: Match['status'];
}

export interface UpdateMatchMetadataInput {
  date: string;
  time: string;
  venue: string;
  locationUrl?: string | null;
  matchType: MatchType;
}

export interface UpdateAttendanceInput {
  matchId: string;
  playerId: string;
  status: AttendanceStatus;
}

export interface SaveLineupInput {
  matchId: string;
  formationKey: string;
  starters: LineupNode[];
  benchPlayerIds: string[];
}

export interface PlayerDraftInput {
  fullName: string;
  nickname: string;
  photoUrl?: string | null;
  presentationVideoUrl?: string | null;
  jerseyNumber: number;
  primaryPosition: Position;
  secondaryPositions: Position[];
  dominantFoot: FootPreference;
  status: 'active' | 'injured' | 'suspended' | 'inactive';
  bio?: string;
  preferredPosition?: Position | null;
  introVideoUrl?: string | null;
  celebrationVideoUrl?: string | null;
}

export interface CreatePlayerInput extends PlayerDraftInput {
  teamId: string;
  linkedUserId?: string | null;
  linkedEmail?: string | null;
  manualStats?: ManualPlayerStats;
  allowSelfEditJerseyNumber?: boolean;
}

export interface UpdatePlayerInput extends Partial<PlayerDraftInput> {
  linkedUserId?: string | null;
  linkedEmail?: string | null;
  manualStats?: ManualPlayerStats;
  allowSelfEditJerseyNumber?: boolean;
  /** `null` remove a isenção e devolve o jogador ao rateio. */
  feeExemption?: PlayerFeeExemption | null;
}

export interface JoinTeamResult {
  team: Team;
  alreadyMember: boolean;
  playerLink: JoinTeamPlayerLinkResolution;
}

/** Quem entrou pelo código e ainda não tem ficha de jogador no time. */
export interface UnlinkedTeamMember {
  userId: string;
  displayName: string;
  joinedAt: string;
}

export interface LinkMemberToPlayerInput {
  teamId: string;
  userId: string;
  playerId: string;
}

export interface SnapshotSubscriptionHandlers {
  onSnapshot: (snapshot: AppSnapshot) => void;
  onError?: (error: unknown) => void;
}

export interface FinishMatchPlayerStatInput {
  playerId: string;
  goals: number;
  assists: number;
  /** false = confirmado que não jogou; omitido mantém o comportamento atual (jogou). */
  played?: boolean;
  /**
   * Cartões da partida.
   *
   * Opcionais porque o registro de jogo antigo não pergunta: ninguém lembra
   * cartão meses depois, e chutar zero seria inventar dado. Omitido preserva o
   * que já estava gravado.
   */
  yellowCards?: number;
  redCards?: number;
}

export interface MatchFieldCostInput {
  totalAmount: number;
  splitCount: number;
  note?: string | null;
}

export interface MatchFieldPaymentInput {
  payerPlayerIds: string[];
  exemptPlayerIds?: string[];
  paidGuestCount?: number;
  pixKey?: string | null;
  responsibleName?: string | null;
}

export interface FinishMatchInput {
  matchId: string;
  teamScore: number;
  opponentScore: number;
  ownGoalsForTeam?: number;
  fieldCost?: MatchFieldCostInput | null;
  playerStats: FinishMatchPlayerStatInput[];
}

export interface RegisterFinishedMatchInput {
  seasonId?: string | null;
  date: string;
  time?: string | null;
  venue?: string | null;
  locationUrl?: string | null;
  opponentName: string;
  opponentLogoUrl?: string | null;
  linePlayersCount?: number | null;
  matchType: MatchType;
  notes?: string | null;
  teamScore: number;
  opponentScore: number;
  players: RegisterFinishedMatchPlayerInput[];
}

export interface UpdateMatchFieldPaymentInput {
  fieldPayment: MatchFieldPaymentInput | null;
}

export interface SubmitMvpVoteInput {
  matchId: string;
  targetPlayerId: string;
}

export interface SubmitPlayerRatingInput {
  matchId: string;
  targetPlayerId: string;
  criteriaScores: Record<string, number>;
}

export interface MatchDiaryEntryDraftInput {
  title?: string | null;
  content: string;
  mentionedPlayerIds?: string[];
  visibility?: 'team';
  pinned?: boolean;
  mood?: MatchDiaryMood | null;
  emoji?: string | null;
}

export interface CreateMatchDiaryEntryInput extends MatchDiaryEntryDraftInput {
  matchId: string;
  notifyTeam?: boolean;
}

export interface UpdateMatchDiaryEntryInput {
  title?: string | null;
  content?: string;
  mentionedPlayerIds?: string[];
  pinned?: boolean;
  mood?: MatchDiaryMood | null;
  emoji?: string | null;
  notifyTeam?: boolean;
}

export interface CreateRatingCriterionInput {
  label: string;
  description?: string | null;
  type: TeamRatingCriterion['type'];
  weight?: number | null;
  active?: boolean;
}

export interface UpdateRatingCriterionInput {
  label?: string;
  description?: string | null;
  type?: TeamRatingCriterion['type'];
  weight?: number | null;
  active?: boolean;
  order?: number;
}

export interface CreateExpenseCategoryInput {
  label: string;
}

export interface UpdateExpenseCategoryInput {
  label?: string;
  archived?: boolean;
}

export interface CreateExpenseInput {
  categoryId: string;
  date: string;
  totalAmountCents: number;
  description?: string | null;
  matchId?: string | null;
  paidByPlayerId?: string | null;
  splitMode?: ExpenseSplitMode;
  participantPlayerIds?: string[];
  extraSharesCount?: number;
  manualSharesCents?: Record<string, number> | null;
  settledPlayerIds?: string[];
}

export interface UpdateExpenseInput {
  categoryId?: string;
  date?: string;
  totalAmountCents?: number;
  description?: string | null;
  matchId?: string | null;
  paidByPlayerId?: string | null;
  splitMode?: ExpenseSplitMode;
  participantPlayerIds?: string[];
  extraSharesCount?: number;
  manualSharesCents?: Record<string, number> | null;
  settledPlayerIds?: string[];
}

export interface AppRepository {
  getMode(): RepositoryMode;
  getInitialSnapshot(): Promise<AppSnapshot>;
  getSnapshot(): Promise<AppSnapshot>;
  listPublicTeams(actorUserId?: string | null): Promise<PublicTeamSummary[]>;
  getPublicTeamProfile(
    teamId: string,
    actorUserId?: string | null,
  ): Promise<PublicTeamProfile | null>;
  subscribeSnapshot?(
    currentUserId: string,
    handlers: SnapshotSubscriptionHandlers,
  ): Promise<() => void> | (() => void);
  login(input: LoginInput): Promise<User>;
  loginWithGoogle(input: GoogleLoginInput): Promise<User>;
  register(input: RegisterInput): Promise<User>;
  resetPassword(email: string): Promise<void>;
  createTeam(input: CreateTeamInput, adminUserId: string): Promise<Team>;
  updateTeam(teamId: string, input: UpdateTeamInput, actorUserId: string): Promise<Team>;
  deleteTeamPermanently(teamId: string, actorUserId: string): Promise<void>;
  regenerateTeamInviteCode(teamId: string, actorUserId: string): Promise<Team>;
  createRatingCriterion(
    input: CreateRatingCriterionInput,
    actorUserId: string,
  ): Promise<TeamRatingCriterion>;
  updateRatingCriterion(
    criterionId: string,
    input: UpdateRatingCriterionInput,
    actorUserId: string,
  ): Promise<TeamRatingCriterion>;
  deleteRatingCriterion(
    criterionId: string,
    actorUserId: string,
  ): Promise<void>;
  createExpenseCategory(
    input: CreateExpenseCategoryInput,
    actorUserId: string,
  ): Promise<ExpenseCategory>;
  updateExpenseCategory(
    categoryId: string,
    input: UpdateExpenseCategoryInput,
    actorUserId: string,
  ): Promise<ExpenseCategory>;
  deleteExpenseCategory(categoryId: string, actorUserId: string): Promise<void>;
  createExpense(input: CreateExpenseInput, actorUserId: string): Promise<Expense>;
  updateExpense(
    expenseId: string,
    input: UpdateExpenseInput,
    actorUserId: string,
  ): Promise<Expense>;
  deleteExpense(expenseId: string, actorUserId: string): Promise<void>;
  setExpenseSettlement(
    expenseId: string,
    playerId: string,
    settled: boolean,
    actorUserId: string,
  ): Promise<Expense>;
  setActiveTeam(teamId: string, userId: string): Promise<User>;
  joinTeamWithInviteCode(inviteCode: string, userId: string): Promise<JoinTeamResult>;
  createPlayer(input: CreatePlayerInput, actorUserId: string): Promise<Player>;
  updatePlayer(playerId: string, input: UpdatePlayerInput, actorUserId: string): Promise<Player>;
  unlinkPlayerAccount(playerId: string, actorUserId: string): Promise<Player>;
  listUnlinkedMembers(teamId: string, actorUserId: string): Promise<UnlinkedTeamMember[]>;
  linkMemberToPlayer(input: LinkMemberToPlayerInput, actorUserId: string): Promise<void>;
  removePlayer(playerId: string, actorUserId: string): Promise<Player>;
  /**
   * Apaga o cadastro de vez. Só para jogador sem histórico — quem já jogou
   * deve ser inativado, senão súmulas e notas ficam sem dono.
   */
  deletePlayerPermanently(playerId: string, actorUserId: string): Promise<void>;
  reactivatePlayer(playerId: string, actorUserId: string): Promise<Player>;
  createMatch(input: CreateMatchInput, creatorUserId: string): Promise<Match>;
  saveMatchPosterSettings(matchId: string, settings: MatchPosterSettings | null, actorUserId: string): Promise<Match>;
  updateMatch(matchId: string, input: UpdateMatchInput, actorUserId: string): Promise<Match>;
  updateMatchMetadata(matchId: string, input: UpdateMatchMetadataInput, actorUserId: string): Promise<void>;
  updateMatchFieldPayment(
    matchId: string,
    input: UpdateMatchFieldPaymentInput,
    actorUserId: string,
  ): Promise<Match>;
  updateMatchFieldCost(
    matchId: string,
    input: MatchFieldCostInput | null,
    actorUserId: string,
  ): Promise<Match>;
  setTeamDefaultMatchCost(
    teamId: string,
    defaultMatchCostCents: number | null,
    actorUserId: string,
  ): Promise<Team>;
  updateAttendance(input: UpdateAttendanceInput, actorUserId: string): Promise<AttendanceRecord>;
  saveLineup(input: SaveLineupInput, actorUserId: string): Promise<Lineup>;
  finishMatch(input: FinishMatchInput, actorUserId: string): Promise<Match>;
  updateFinishedMatchStats(input: FinishMatchInput, actorUserId: string): Promise<Match>;
  registerFinishedMatch(
    input: RegisterFinishedMatchInput,
    actorUserId: string,
  ): Promise<Match>;
  previewLegacyMatchImport(
    payload: ImportedMatchPayloadItem[],
    actorUserId: string,
  ): Promise<LegacyMatchImportPreview>;
  importLegacyMatches(
    payload: ImportedMatchPayloadItem[],
    actorUserId: string,
  ): Promise<ImportLegacyMatchesResult>;
  createMatchDiaryEntry(
    input: CreateMatchDiaryEntryInput,
    actorUserId: string,
  ): Promise<MatchDiaryEntry>;
  updateMatchDiaryEntry(
    entryId: string,
    input: UpdateMatchDiaryEntryInput,
    actorUserId: string,
  ): Promise<MatchDiaryEntry>;
  deleteMatchDiaryEntry(entryId: string, actorUserId: string): Promise<void>;
  deleteMatch(matchId: string, actorUserId: string): Promise<void>;
  setManualMvp(matchId: string, playerId: string | null, actorUserId: string): Promise<Match>;
  adminSetMatchAttendance(
    matchId: string,
    playerId: string,
    status: AttendanceStatus,
    actorUserId: string,
  ): Promise<AttendanceRecord>;
  fetchMatchDiaryEntriesByMatchId(
    matchId: string,
    actorUserId: string,
  ): Promise<MatchDiaryEntry[]>;
  listMatchDiaryEntriesForTeam(
    teamId: string,
    actorUserId: string,
    limit?: number,
  ): Promise<MatchDiaryEntry[]>;
  submitMvpVote(input: SubmitMvpVoteInput, actorUserId: string): Promise<MvpVote>;
  submitPlayerRating(
    input: SubmitPlayerRatingInput,
    actorUserId: string,
  ): Promise<PlayerRating>;
  markNotificationAsRead(notificationId: string, actorUserId: string): Promise<void>;
  markAllNotificationsAsRead(actorUserId: string): Promise<void>;
}

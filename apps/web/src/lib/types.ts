export type Role = "SUPERADMIN" | "ORGANIZER_ADMIN" | "OPERATOR" | "ACADEMY_ADMIN" | "PLAYER";
export type EntityType = "ACADEMY" | "SCHOOL" | "CLUB";
export type SchoolLevel = "SD" | "SMP" | "SMA" | "KULIAH" | "UMUM";

export type AgeCategory = string;

export interface Organizer {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  status: "ACTIVE" | "VERIFIED" | "INACTIVE";
  competitionCount?: number;
  createdAt?: string;
}

export type CompetitionMemberRole = "ORGANIZER_ADMIN" | "MATCH_OPERATOR" | "REFEREE" | "VIEWER";

export interface CompetitionMember {
  id: string;
  competitionId: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  globalRole?: string;
  role: CompetitionMemberRole;
  grantedAt?: string;
  expiresAt?: string;
  competition?: Competition;
}

export interface MasterAgeCategory {
  id: string;
  code: string;
  name: string;
  minAge?: number | null;
  maxAge?: number | null;
  birthYearMin?: number | null;
  birthYearMax?: number | null;
  description?: string | null;
  isActive: boolean;
  sortOrder: number;
  teamCount?: number;
  competitionCount?: number;
  createdAt?: string;
}

export interface MasterCoachLicense {
  id: string;
  code: string;
  name: string;
  issuingOrganization: string;
  organization?: string;
  levelGrade?: string | null;
  description?: string | null;
  isActive: boolean;
  sortOrder: number;
  coachCount?: number;
  createdAt?: string;
}

export interface VenuePitch {
  id: string;
  name: string; // e.g. "Lapangan 1 (Utama)", "Lapangan 2"
  length: number; // Panjang dalam meter (Standar Futsal: 38 - 42 m)
  width: number;  // Lebar dalam meter (Standar Futsal: 18 - 25 m)
  surfaceType: string; // e.g. "Vinyl Taraflex", "Interlocking Polypropylene", "Parquet Kayu", "Rumput Sintetis"
  isIndoor?: boolean;
  notes?: string;
  status?: "AVAILABLE" | "MAINTENANCE";
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  province: string;
  address: string;
  latitude: number;
  longitude: number;
  length: number; // Panjang lapangan default (m)
  width: number;  // Lebar lapangan default (m)
  surfaceType: string; // e.g. "Interlocking Tile", "Vinyl Taraflex", "Parquet Kayu", "Rumput Sintetis"
  numberOfCourts: number;
  pitchNames?: string[];
  pitches?: VenuePitch[];
  facilities: string[];
  photoUrl?: string;
  contactPerson?: string;
  phone?: string;
  googleMapsUrl?: string;
  status: "AKTIF" | "MAINTENANCE" | "TIDAK_AKTIF";
  createdAt?: string;
}

export type OfficialRole = 

  | "MANAJER" 
  | "HEAD_COACH" 
  | "ASISTEN_PELATIH" 
  | "PELATIH_KIPER" 
  | "PELATIH_FISIK" 
  | "MEDIS_FISIO" 
  | "KITMAN" 
  | "MEDIA_OFFICER";

export interface TeamOfficial {
  id: string;
  teamId: string;
  teamName?: string;
  ageCategory?: string;
  academyId?: string;
  academyName?: string;
  teamLogoUrl?: string;
  fullName: string;
  role: OfficialRole | string;
  nik?: string;
  identityNumber?: string;
  phone?: string;
  email?: string;
  license?: string;
  photoUrl?: string;
  documentDriveUrl?: string;
  verificationStatus: "PENDING" | "APPROVED" | "REJECTED" | "VERIFIED";
  verificationNotes?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}




export interface Academy {
  id: string;
  name: string;
  slug: string;
  ownerName: string;
  coachName?: string;
  coachLicense?: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  province: string;
  logoUrl: string;
  entityType?: EntityType;
  isVerified: boolean;
  totalTeams?: number;
  totalPlayers?: number;
}

export interface Team {
  id: string;
  academyId: string;
  academyName?: string;
  name: string;
  ageCategory: AgeCategory;
  headCoach: string;
  coachLicense: string;
  logoUrl?: string;
  city?: string;
  province?: string;
}

export type TransferStatus = "HOMEGROWN" | "TRANSFERRED" | "LOAN" | "FREE_AGENT";

export interface ClubHistoryItem {
  season: string;
  clubName: string;
  category?: string;
  status?: TransferStatus | string;
  notes?: string;
}

export interface Player {
  id: string;
  teamId: string;
  teamName?: string;
  academyName?: string;
  fullName: string;
  nickname?: string;
  nisn?: string;
  birthPlace: string;
  birthDate: string;
  jerseyNumber?: number;
  position?: "GK" | "ANCHOR" | "FLANK" | "PIVOT";
  photoUrl: string;
  documentDriveUrl?: string;
  documentAkteUrl?: string;
  documentKkUrl?: string;
  documentNisnUrl?: string;
  schoolLevel?: SchoolLevel | null;
  currentSchoolId?: string | null;
  verificationStatus: "PENDING" | "APPROVED" | "REJECTED";
  verificationNotes?: string;
  transferStatus?: TransferStatus;
  originClub?: string;
  registrationSeason?: string;
  clubHistory?: ClubHistoryItem[];
}

export interface Match {
  id: string;
  competitionId?: string;
  competitionTitle: string;
  ageCategory: AgeCategory;
  homeTeam: Team;
  awayTeam: Team;
  homeScore: number;
  awayScore: number;
  matchDate: string;
  venue: string;
  groupName: string;
  round?: string;
  phase?: string;
  referee1?: string;
  referee2?: string;
  referee3?: string;
  timeKeeper?: string;
  status: "SCHEDULED" | "LIVE" | "FT" | "POSTPONED" | "COMPLETED" | "FINISHED";
  currentMinute?: number;
  dspTeamA?: TeamDSP;
  dspTeamB?: TeamDSP;
  reportDetails?: any;
  events?: MatchEvent[];
}

export interface MatchEvent {
  id: string;
  matchId: string;
  teamId?: string;
  playerId?: string;
  playerName: string;
  eventType: "GOAL" | "OWN_GOAL" | "YELLOW_CARD" | "RED_CARD";
  minute: number;
}

export type CompetitionFormat = "LEAGUE_SINGLE_ROUND" | "LEAGUE_DOUBLE_ROUND" | "LEAGUE_HOME_AWAY" | "GROUP_KNOCKOUT" | "KNOCKOUT";
export type LeagueRoundType = "SINGLE_ROUND_NEUTRAL" | "DOUBLE_ROUND_HOME_AWAY" | "CENTRALIZED_SERIES";
export type PointSystemRule = "STANDARD_3_1_0" | "AAFI_3_2_1_0";
export type CompetitionStatus = "DRAFT" | "REGISTRATION_OPEN" | "ONGOING" | "COMPLETED";

export interface SponsorItem {
  id: string;
  name: string;
  category: "MAIN" | "CO_SPONSOR" | "OFFICIAL_BALL" | "HYDRATION" | "VENUE_SUPPORT" | "MEDIA_PARTNER" | "ORGANIZER" | string;
  categoryLabel?: string;
  logoUrl: string;
}

export interface Competition {
  id: string;
  organizerId?: string;
  title: string;
  season: string;
  ageCategory: AgeCategory;
  schoolLevel?: SchoolLevel | null;
  competitionType?: "AAFI_LEAGUE" | "OPEN_TOURNAMENT" | "FESTIVAL" | "CUP" | string;
  isOfficialAafi?: boolean;
  format: CompetitionFormat;
  pointSystem: PointSystemRule;
  tieBreakerOrder?: string[];
  maxTeams: number;
  enrolledTeamIds: string[];
  status: CompetitionStatus;
  startDate: string;
  endDate: string;
  venue: string;
  bannerUrl?: string;
  description?: string;
  // Branding & Sponsorship Attributes
  competitionLogoUrl?: string;
  organizerName?: string;
  organizerLogoUrl?: string;
  sponsors?: SponsorItem[];
}



export interface StandingRow {
  position: number;
  teamId: string;
  teamName: string;
  team?: { name: string; logoUrl?: string };
  academyName?: string;
  academyLogo: string;
  city?: string;
  competitionId?: string;
  competitionTitle?: string;
  ageCategory?: string;
  groupName?: string;
  played: number;
  won: number; // Regular win (3 pts)
  drawn: number; // Draw (1 pt in standard)
  lost: number; // Regular loss (0 pts)
  // AAFI Specific Shootout breakdown
  regularWon?: number; // MN (3 pts)
  penaltyWon?: number; // MP (2 pts)
  penaltyLost?: number; // KP (1 pt)
  regularLost?: number; // KN (0 pts)
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  cleanSheets?: number;
  home?: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    goalDifference: number;
    points: number;
  };
  away?: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    goalDifference: number;
    points: number;
  };
  form?: string[]; // e.g. ['W', 'W', 'D', 'L', 'W']
  recentMatches?: Array<{
    matchId?: string;
    opponentName: string;
    opponentLogo?: string;
    isHome: boolean;
    teamScore: number;
    opponentScore: number;
    result: "W" | "D" | "L";
    date?: string;
  }>;
  yellowCards?: number;
  redCards?: number;
  fairplayScore?: number;
  computedPoints?: number;
  dynamicRank?: number;
  mn?: number;
  mp?: number;
  kp?: number;
  kn?: number;
  yellow?: number;
  red?: number;
}


export interface TopScorer {
  rank: number;
  playerName: string;
  teamName: string;
  academyLogo: string;
  goals: number;
  matches: number;
}

export interface DSPPlayer {
  playerId: string;
  jerseyNumber?: number;
  fullName: string;
  position?: "GK" | "ANCHOR" | "FLANK" | "PIVOT" | string;
  status: "P" | "S" | "N" | "A"; // P=Starting 5, S=Sub, N=Non-Playing, A=Absent
  isCaptain?: boolean;
  isGk?: boolean;
  yellowCard1Minute?: string;
  yellowCard2Minute?: string;
  redCardMinute?: string;
  goals: string[]; // ['4', '18', 'OG', '', ...] up to 10 goals
}

export interface TeamDSP {
  teamId: string;
  teamName: string;
  jerseyColor: string;
  gkJerseyColor: string;
  headCoach: string;
  manager: string;
  timeOut1stHalf?: string;
  timeOut2ndHalf?: string;
  players: DSPPlayer[];
  isLocked: boolean;
  submittedAt?: string;
}

export interface OfficialMatchReport {
  matchId: string;
  competitionTitle: string;
  ageCategory: string;
  matchDate: string;
  venue: string;
  referee1: string;
  referee2: string;
  referee3: string;
  timeKeeper: string;
  matchCommissioner: string;
  score1stA: number;
  score1stB: number;
  score2ndA: number;
  score2ndB: number;
  foulsA1: boolean[];
  foulsA2: boolean[];
  foulsB1: boolean[];
  foulsB2: boolean[];
  teamA: TeamDSP;
  teamB: TeamDSP;
  status: "DRAFT" | "SUBMITTED" | "VERIFIED" | "FINALIZED";
  specialNotes?: string;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  coverImageUrl: string;
  category: "BERITA" | "PENGUMUMAN" | "GALERI" | "EDUKASI" | "KOMPETISI" | "REGULASI" | "AKADEMI" | "MATCH_REPORT" | string;
  authorName: string;
  publishedAt: string;
  isPublished?: boolean;
  createdAt?: string;
}

export interface PlayerTransfer {
  id: string;
  playerId: string;
  playerName: string;
  playerPhoto?: string;
  jerseyNumber?: number;
  position?: string;
  birthDate?: string;
  originAcademyId: string;
  originAcademyName: string;
  targetAcademyId: string;
  targetAcademyName: string;
  documentDriveUrl: string;
  transferDate: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  notes?: string;
}

export interface CompetitionRosterItem {
  id: string;
  competitionId: string;
  competitionTitle?: string;
  competitionSeason?: string;
  competitionAgeCategory?: string;
  competitionSchoolLevel?: SchoolLevel | null;
  teamId: string;
  teamName?: string;
  schoolName?: string;
  entityType?: EntityType;
  playerId: string;
  playerName?: string;
  playerNisn?: string | null;
  playerBirthDate?: string;
  jerseyNumber: number;
  schoolLevel?: SchoolLevel | null;
  supportingDocUrl?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  notes?: string | null;
  createdAt?: string;
}


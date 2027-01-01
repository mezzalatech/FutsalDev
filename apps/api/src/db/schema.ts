import { sqliteTable, text, integer, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// 1. USERS & ROLES
export const users = sqliteTable("users", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["SUPERADMIN", "ORGANIZER_ADMIN", "OPERATOR", "ACADEMY_ADMIN", "PLAYER"] }).default("ACADEMY_ADMIN").notNull(),
  academyId: text("academy_id"),
  organizerId: text("organizer_id"),
  playerId: text("player_id"),
  phone: text("phone"),
  status: text("status", { enum: ["ACTIVE", "INACTIVE"] }).default("ACTIVE").notNull(),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 1.1 ORGANIZERS / EVENT ORGANIZER (EO)
export const organizers = sqliteTable("organizers", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(), // e.g. "Asosiasi Futsal Paser", "Bupati Cup Committee", "Paser Youth Event"
  slug: text("slug").notNull().unique(),
  logoUrl: text("logo_url"),
  contactPerson: text("contact_person"),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  status: text("status", { enum: ["ACTIVE", "VERIFIED", "INACTIVE"] }).default("ACTIVE").notNull(),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 2. ACADEMIES (Akademi Futsal)
export const academies = sqliteTable("academies", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  ownerName: text("owner_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  province: text("province").notNull(),
  logoUrl: text("logo_url"),
  entityType: text("entity_type", { enum: ["ACADEMY", "SCHOOL", "CLUB"] }).default("ACADEMY").notNull(),
  isVerified: integer("is_verified", { mode: "boolean" }).default(false).notNull(),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 3. TEAMS (Kategori Usia dalam Akademi)
export const teams = sqliteTable("teams", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  academyId: text("academy_id").references(() => academies.id).notNull(),
  name: text("name").notNull(), // Contoh: Vamos Academy U-14
  ageCategory: text("age_category").notNull(),
  headCoach: text("head_coach").notNull(),
  coachLicense: text("coach_license").default("Lisensi Level 1 Nasional"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 4. PLAYERS (Pemain & Dokumen Verifikasi)
export const players = sqliteTable("players", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  teamId: text("team_id").references(() => teams.id).notNull(),
  fullName: text("full_name").notNull(),
  nickname: text("nickname"),
  nisn: text("nisn"),
  birthPlace: text("birth_place").notNull(),
  birthDate: text("birth_date").notNull(), // YYYY-MM-DD
  jerseyNumber: integer("jersey_number").notNull(),
  position: text("position", { enum: ["GK", "ANCHOR", "FLANK", "PIVOT"] }).notNull(),
  photoUrl: text("photo_url"),
  documentDriveUrl: text("document_drive_url"),
  documentAkteUrl: text("document_akte_url"),
  documentKkUrl: text("document_kk_url"),
  documentNisnUrl: text("document_nisn_url"),
  schoolLevel: text("school_level", { enum: ["SD", "SMP", "SMA", "KULIAH", "UMUM"] }),
  currentSchoolId: text("current_school_id"),
  verificationStatus: text("verification_status", { enum: ["PENDING", "APPROVED", "REJECTED"] }).default("PENDING").notNull(),
  verificationNotes: text("verification_notes"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 5. COMPETITIONS / LIGA
export const competitions = sqliteTable("competitions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  organizerId: text("organizer_id").references(() => organizers.id), // Kepemilikan Event Organizer
  title: text("title").notNull(), // Contoh: Liga AAFI Regional Jabodetabek 2026
  season: text("season").notNull(), // Contoh: 2026
  ageCategory: text("age_category").notNull(), // U10, U12, U14, U16, U18, SENIOR, OPEN
  schoolLevel: text("school_level", { enum: ["SD", "SMP", "SMA", "KULIAH", "UMUM"] }),
  competitionType: text("competition_type", { enum: ["AAFI_LEAGUE", "OPEN_TOURNAMENT", "FESTIVAL", "CUP"] }).default("AAFI_LEAGUE"),
  isOfficialAafi: integer("is_official_aafi", { mode: "boolean" }).default(true),
  format: text("format").default("LEAGUE_SINGLE_ROUND").notNull(),
  pointSystem: text("point_system").default("AAFI_3_2_1_0").notNull(),
  tieBreakerOrder: text("tie_breaker_order").default('["H2H","GD","GF","FAIRPLAY"]').notNull(),
  maxTeams: integer("max_teams").default(12).notNull(),
  enrolledTeamIds: text("enrolled_team_ids").default("[]").notNull(),
  status: text("status").default("REGISTRATION_OPEN").notNull(),
  startDate: text("start_date"),
  endDate: text("end_date"),
  venue: text("venue"),
  bannerUrl: text("banner_url"),
  description: text("description"),
  competitionLogoUrl: text("competition_logo_url"),
  organizerName: text("organizer_name"),
  organizerLogoUrl: text("organizer_logo_url"),
  sponsors: text("sponsors").default("[]"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 5.1 COMPETITION MEMBERS / PANITIA & DELEGASI TURNAMEN (Scoped Access)
export const competitionMembers = sqliteTable("competition_members", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  competitionId: text("competition_id").references(() => competitions.id, { onDelete: "cascade" }).notNull(),
  userId: text("user_id").references(() => users.id).notNull(),
  role: text("role", { 
    enum: [
      "ORGANIZER_ADMIN", // Pemilik/Ketua Panpel: Atur format, peserta, jadwal
      "MATCH_OPERATOR",   // Operator Lapangan: Input Live Score, DSP, Kartu
      "REFEREE",          // Wasit: Input / sign berita acara
      "VIEWER"            // Tim Medis/Media: Hanya lihat data
    ] 
  }).default("MATCH_OPERATOR").notNull(),
  grantedAt: text("granted_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  expiresAt: text("expires_at"), // Tanggal kadaluarsa hak akses turnamen
});

// 6. MATCHES (Jadwal & Skor Pertandingan)
export const matches = sqliteTable("matches", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  competitionId: text("competition_id").references(() => competitions.id).notNull(),
  homeTeamId: text("home_team_id").references(() => teams.id).notNull(),
  awayTeamId: text("away_team_id").references(() => teams.id).notNull(),
  matchDate: text("match_date").notNull(), // YYYY-MM-DD HH:mm
  venue: text("venue").notNull(), // Contoh: GOR Futsal Simprug
  groupName: text("group_name").default("Grup A"),
  matchWeek: integer("match_week").default(1),
  homeScore: integer("home_score").default(0).notNull(),
  awayScore: integer("away_score").default(0).notNull(),
  status: text("status", { enum: ["SCHEDULED", "LIVE", "FT", "POSTPONED"] }).default("SCHEDULED").notNull(),
  currentMinute: integer("current_minute").default(0),
  dspTeamA: text("dsp_team_a").default("{}"),
  dspTeamB: text("dsp_team_b").default("{}"),
  reportDetails: text("report_details").default("{}"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 7. MATCH EVENTS (Gol, Kartu, dsb.)
export const matchEvents = sqliteTable("match_events", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  matchId: text("match_id").references(() => matches.id).notNull(),
  teamId: text("team_id").references(() => teams.id).notNull(),
  playerId: text("player_id").references(() => players.id).notNull(),
  eventType: text("event_type", { enum: ["GOAL", "OWN_GOAL", "YELLOW_CARD", "RED_CARD"] }).notNull(),
  minute: integer("minute").notNull(),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 8. STANDINGS (Klasemen Liga)
export const standings = sqliteTable("standings", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  competitionId: text("competition_id").references(() => competitions.id).notNull(),
  teamId: text("team_id").references(() => teams.id).notNull(),
  groupName: text("group_name").default("Grup A"),
  played: integer("played").default(0).notNull(),
  won: integer("won").default(0).notNull(),
  drawn: integer("drawn").default(0).notNull(),
  lost: integer("lost").default(0).notNull(),
  goalsFor: integer("goals_for").default(0).notNull(),
  goalsAgainst: integer("goals_against").default(0).notNull(),
  goalDifference: integer("goal_difference").default(0).notNull(),
  points: integer("points").default(0).notNull(),
});

// 9. ARTICLES / BERITA / PENGUMUMAN
export const articles = sqliteTable("articles", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  summary: text("summary").notNull(),
  content: text("content").notNull(),
  coverImageUrl: text("cover_image_url"),
  category: text("category", { enum: ["BERITA", "PENGUMUMAN", "GALERI", "EDUKASI"] }).default("BERITA").notNull(),
  authorName: text("author_name").default("Admin AAFI").notNull(),
  isPublished: integer("is_published", { mode: "boolean" }).default(true).notNull(),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 10. OFFICERS (Perangkat Pertandingan: Wasit, Match Comm, Assessor, Media)
export const officers = sqliteTable("officers", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  role: text("role", { enum: ["MATCH_COMMISSIONER", "REFEREE", "REFEREE_ASSESSOR", "MEDIA_OFFICER", "GENERAL_COORDINATOR"] }).notNull(),
  license: text("license").notNull(),
  gender: text("gender").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  status: text("status", { enum: ["ACTIVE", "INACTIVE", "SUSPENDED"] }).default("ACTIVE").notNull(),
  assignedMatchesCount: integer("assigned_matches_count").default(0).notNull(),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 11. DISCIPLINARY ACTIONS / SANKSI & SUSPENSI
export const disciplinaryActions = sqliteTable("disciplinary_actions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  playerId: text("player_id").references(() => players.id).notNull(),
  matchId: text("match_id").references(() => matches.id),
  cardType: text("card_type", { enum: ["YELLOW", "RED", "DISQUALIFICATION"] }).notNull(),
  minute: integer("minute").notNull(),
  reason: text("reason").notNull(),
  banMatchesCount: integer("ban_matches_count").default(0).notNull(),
  banStatus: text("ban_status", { enum: ["ACTIVE", "SERVED", "APPEALED"] }).default("ACTIVE").notNull(),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 12. AGE CATEGORIES (Master Data Kategori Usia Dinamis)
export const ageCategories = sqliteTable("age_categories", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  code: text("code").notNull().unique(), // Contoh: U8, U10, U11, U12, U13, U14, U15, U16, U17, U18, U20, SENIOR
  name: text("name").notNull(), // Contoh: Kategori U-16 (Kelahiran 2010/2011)
  minAge: integer("min_age"), // Batas usia minimal (misal: 14)
  maxAge: integer("max_age"), // Batas usia maksimal (misal: 16)
  birthYearMin: integer("birth_year_min"), // Batas tahun kelahiran awal (misal: 2010)
  birthYearMax: integer("birth_year_max"), // Batas tahun kelahiran akhir (misal: 2011)
  description: text("description"), // Keterangan regulasi / batas tahun kompetisi
  isActive: integer("is_active", { mode: "boolean" }).default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 13. COACH LICENSES (Master Data Lisensi Kepelatihan Dinamis)
export const coachLicenses = sqliteTable("coach_licenses", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  code: text("code").notNull().unique(), // Contoh: LEVEL_1_NASIONAL, AFC_LEVEL_1, AFC_LEVEL_2, AFC_LEVEL_3
  name: text("name").notNull(), // Contoh: Lisensi Level 1 Nasional, AFC Level 1, AFC Level 2, AFC Level 3
  issuingOrganization: text("issuing_organization").default("PSSI / FFI").notNull(), // PSSI / FFI / AFC
  levelGrade: text("level_grade"), // Dasar, Menengah, Lanjutan, Elit Pro
  description: text("description"), // Deskripsi wewenang melatih (misal: "Syarat Pelatih Kepala Liga Regional AAFI")
  isActive: integer("is_active", { mode: "boolean" }).default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 14. TEAM OFFICIALS (Manajer, Pelatih, Asisten, Medis, Kitman Tim)
export const teamOfficials = sqliteTable("team_officials", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  teamId: text("team_id").references(() => teams.id).notNull(),
  academyId: text("academy_id").references(() => academies.id),
  fullName: text("full_name").notNull(),
  role: text("role").notNull(), // MANAJER, HEAD_COACH, ASISTEN_PELATIH, PELATIH_KIPER, PELATIH_FISIK, MEDIS_FISIO, KITMAN, MEDIA_OFFICER
  nik: text("nik"),
  phone: text("phone"),
  email: text("email"),
  license: text("license").default("Lisensi Level 1 Nasional"),
  photoUrl: text("photo_url"),
  documentDriveUrl: text("document_drive_url"),
  verificationStatus: text("verification_status", { enum: ["PENDING", "APPROVED", "REJECTED"] }).default("APPROVED").notNull(),
  verificationNotes: text("verification_notes"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 15. VENUES & LAPANGAN FUTSAL
export const venues = sqliteTable("venues", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  city: text("city").notNull(),
  province: text("province").notNull(),
  address: text("address").notNull(),
  latitude: text("latitude").default("0").notNull(),
  longitude: text("longitude").default("0").notNull(),
  length: integer("length").default(40).notNull(), // Panjang meter
  width: integer("width").default(20).notNull(),   // Lebar meter
  surfaceType: text("surface_type").default("Interlocking Polypropylene").notNull(),
  numberOfCourts: integer("number_of_courts").default(1).notNull(),
  pitchNames: text("pitch_names").default("[]").notNull(), // JSON string array
  pitches: text("pitches").default("[]"), // JSON array of detailed VenuePitch objects with custom dimensions & surface
  facilities: text("facilities").default("[]").notNull(), // JSON string array
  photoUrl: text("photo_url"),
  contactPerson: text("contact_person"),
  phone: text("phone"),
  googleMapsUrl: text("google_maps_url"),
  status: text("status", { enum: ["AKTIF", "MAINTENANCE", "TIDAK_AKTIF"] }).default("AKTIF").notNull(),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 16. PLAYER TRANSFERS / MUTASI ATLET ANTAR AKADEMI
export const playerTransfers = sqliteTable("player_transfers", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  playerId: text("player_id").references(() => players.id).notNull(),
  originAcademyId: text("origin_academy_id").notNull(),
  originAcademyName: text("origin_academy_name").notNull(),
  targetAcademyId: text("target_academy_id").notNull(),
  targetAcademyName: text("target_academy_name").notNull(),
  documentDriveUrl: text("document_drive_url").notNull(),
  transferDate: text("transfer_date").notNull(),
  status: text("status", { enum: ["PENDING", "APPROVED", "REJECTED"] }).default("PENDING").notNull(),
  notes: text("notes"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 17. COMPETITION ROSTERS (Pendaftaran Pemain per Turnamen — mendukung multi-tim & riwayat SD -> SMP -> SMA)
export const competitionRosters = sqliteTable(
  "competition_rosters",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    competitionId: text("competition_id").references(() => competitions.id, { onDelete: "cascade" }).notNull(),
    teamId: text("team_id").references(() => teams.id).notNull(),
    playerId: text("player_id").references(() => players.id).notNull(),
    jerseyNumber: integer("jersey_number").notNull(),
    schoolLevel: text("school_level", { enum: ["SD", "SMP", "SMA", "KULIAH", "UMUM"] }),
    supportingDocUrl: text("supporting_doc_url"),
    status: text("status", { enum: ["PENDING", "APPROVED", "REJECTED"] }).default("PENDING").notNull(),
    notes: text("notes"),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (table) => ({
    uniqueCompPlayer: uniqueIndex("uniq_competition_player").on(table.competitionId, table.playerId),
  })
);

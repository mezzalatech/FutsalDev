import { Database } from "bun:sqlite";
import { existsSync, mkdirSync } from "fs";
import { dirname } from "path";
import { db, isTurso, resolveDbPath, tursoClient } from "./index";
import * as schema from "./schema";
import { 
  mockAcademies, 
  mockTeams, 
  mockPlayers, 
  mockCompetitions, 
  mockMatches, 
  mockArticles, 
  mockVenues 
} from "../../../web/src/lib/mock-data";

const dbPath = resolveDbPath();
let sqlite: Database | null = null;
if (!isTurso) {
  const dbDir = dirname(dbPath);
  if (!existsSync(dbDir)) {
    mkdirSync(dbDir, { recursive: true });
  }
  sqlite = new Database(dbPath);
}

async function execSql(sql: string) {
  if (tursoClient) {
    await tursoClient.execute(sql);
  } else if (sqlite) {
    sqlite.run(sql);
  }
}

async function execSafeAlter(sql: string) {
  try {
    await execSql(sql);
  } catch {
    // column already exists
  }
}

const CREATE_TABLES_SQL = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'ACADEMY_ADMIN',
    academy_id TEXT,
    organizer_id TEXT,
    player_id TEXT,
    phone TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS organizers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    logo_url TEXT,
    contact_person TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS competition_members (
    id TEXT PRIMARY KEY,
    competition_id TEXT NOT NULL REFERENCES competitions(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    role TEXT NOT NULL DEFAULT 'MATCH_OPERATOR',
    granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TEXT
  );

  CREATE TABLE IF NOT EXISTS academies (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    owner_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    province TEXT NOT NULL,
    logo_url TEXT,
    is_verified INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS teams (
    id TEXT PRIMARY KEY,
    academy_id TEXT NOT NULL REFERENCES academies(id),
    name TEXT NOT NULL,
    age_category TEXT NOT NULL,
    head_coach TEXT NOT NULL,
    coach_license TEXT DEFAULT 'Lisensi Level 1 Nasional',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS players (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES teams(id),
    full_name TEXT NOT NULL,
    nickname TEXT,
    nisn TEXT,
    birth_place TEXT NOT NULL,
    birth_date TEXT NOT NULL,
    jersey_number INTEGER NOT NULL,
    position TEXT NOT NULL,
    photo_url TEXT,
    document_drive_url TEXT,
    document_akte_url TEXT,
    document_kk_url TEXT,
    document_nisn_url TEXT,
    verification_status TEXT NOT NULL DEFAULT 'PENDING',
    verification_notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS competitions (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    season TEXT NOT NULL,
    age_category TEXT NOT NULL,
    format TEXT NOT NULL DEFAULT 'LEAGUE_SINGLE_ROUND',
    point_system TEXT NOT NULL DEFAULT 'AAFI_3_2_1_0',
    tie_breaker_order TEXT NOT NULL DEFAULT '["H2H","GD","GF","FAIRPLAY"]',
    max_teams INTEGER NOT NULL DEFAULT 12,
    enrolled_team_ids TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'REGISTRATION_OPEN',
    start_date TEXT,
    end_date TEXT,
    venue TEXT,
    banner_url TEXT,
    description TEXT,
    competition_logo_url TEXT,
    organizer_name TEXT,
    organizer_logo_url TEXT,
    sponsors TEXT DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS matches (
    id TEXT PRIMARY KEY,
    competition_id TEXT NOT NULL REFERENCES competitions(id),
    home_team_id TEXT NOT NULL REFERENCES teams(id),
    away_team_id TEXT NOT NULL REFERENCES teams(id),
    match_date TEXT NOT NULL,
    venue TEXT NOT NULL,
    group_name TEXT DEFAULT 'Grup A',
    match_week INTEGER DEFAULT 1,
    home_score INTEGER NOT NULL DEFAULT 0,
    away_score INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'SCHEDULED',
    current_minute INTEGER DEFAULT 0,
    dsp_team_a TEXT DEFAULT '{}',
    dsp_team_b TEXT DEFAULT '{}',
    report_details TEXT DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS match_events (
    id TEXT PRIMARY KEY,
    match_id TEXT NOT NULL REFERENCES matches(id),
    team_id TEXT NOT NULL REFERENCES teams(id),
    player_id TEXT NOT NULL REFERENCES players(id),
    event_type TEXT NOT NULL,
    minute INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS standings (
    id TEXT PRIMARY KEY,
    competition_id TEXT NOT NULL REFERENCES competitions(id),
    team_id TEXT NOT NULL REFERENCES teams(id),
    group_name TEXT DEFAULT 'Grup A',
    played INTEGER NOT NULL DEFAULT 0,
    won INTEGER NOT NULL DEFAULT 0,
    drawn INTEGER NOT NULL DEFAULT 0,
    lost INTEGER NOT NULL DEFAULT 0,
    goals_for INTEGER NOT NULL DEFAULT 0,
    goals_against INTEGER NOT NULL DEFAULT 0,
    goal_difference INTEGER NOT NULL DEFAULT 0,
    points INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS articles (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    summary TEXT NOT NULL,
    content TEXT NOT NULL,
    cover_image_url TEXT,
    category TEXT NOT NULL DEFAULT 'BERITA',
    author_name TEXT NOT NULL DEFAULT 'Admin AAFI',
    is_published INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS venues (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    city TEXT NOT NULL,
    province TEXT NOT NULL,
    address TEXT NOT NULL,
    latitude TEXT DEFAULT '0' NOT NULL,
    longitude TEXT DEFAULT '0' NOT NULL,
    length INTEGER DEFAULT 40 NOT NULL,
    width INTEGER DEFAULT 20 NOT NULL,
    surface_type TEXT DEFAULT 'Interlocking Polypropylene' NOT NULL,
    number_of_courts INTEGER DEFAULT 1 NOT NULL,
    pitch_names TEXT DEFAULT '[]' NOT NULL,
    pitches TEXT DEFAULT '[]',
    facilities TEXT DEFAULT '[]' NOT NULL,
    photo_url TEXT,
    contact_person TEXT,
    phone TEXT,
    google_maps_url TEXT,
    status TEXT DEFAULT 'AKTIF' NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS officers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    license TEXT NOT NULL,
    gender TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    assigned_matches_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS disciplinary_actions (
    id TEXT PRIMARY KEY,
    player_id TEXT NOT NULL REFERENCES players(id),
    match_id TEXT REFERENCES matches(id),
    card_type TEXT NOT NULL,
    minute INTEGER NOT NULL,
    reason TEXT NOT NULL,
    ban_matches_count INTEGER NOT NULL DEFAULT 0,
    ban_status TEXT NOT NULL DEFAULT 'ACTIVE',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS age_categories (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    min_age INTEGER,
    max_age INTEGER,
    birth_year_min INTEGER,
    birth_year_max INTEGER,
    description TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS coach_licenses (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    issuing_organization TEXT NOT NULL DEFAULT 'PSSI / FFI',
    level_grade TEXT,
    description TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS team_officials (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES teams(id),
    academy_id TEXT REFERENCES academies(id),
    full_name TEXT NOT NULL,
    role TEXT NOT NULL,
    nik TEXT,
    phone TEXT,
    email TEXT,
    license TEXT DEFAULT 'Lisensi Level 1 Nasional',
    photo_url TEXT,
    document_drive_url TEXT,
    verification_status TEXT NOT NULL DEFAULT 'APPROVED',
    verification_notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS player_transfers (
    id TEXT PRIMARY KEY,
    player_id TEXT NOT NULL REFERENCES players(id),
    origin_academy_id TEXT NOT NULL,
    origin_academy_name TEXT NOT NULL,
    target_academy_id TEXT NOT NULL,
    target_academy_name TEXT NOT NULL,
    document_drive_url TEXT NOT NULL,
    transfer_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING',
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS competition_rosters (
    id TEXT PRIMARY KEY,
    competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    team_id TEXT NOT NULL REFERENCES teams(id),
    player_id TEXT NOT NULL REFERENCES players(id),
    jersey_number INTEGER NOT NULL,
    school_level TEXT,
    supporting_doc_url TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING',
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE UNIQUE INDEX IF NOT EXISTS uniq_competition_player
    ON competition_rosters (competition_id, player_id);
`;

async function ensureSchema() {
  if (sqlite) {
    sqlite.run("PRAGMA foreign_keys = OFF;");
  }

  const statements = CREATE_TABLES_SQL
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

  for (const stmt of statements) {
    await execSql(stmt);
  }

  await execSafeAlter("ALTER TABLE users ADD COLUMN organizer_id TEXT;");
  await execSafeAlter("ALTER TABLE users ADD COLUMN player_id TEXT;");
  await execSafeAlter("ALTER TABLE users ADD COLUMN phone TEXT;");
  await execSafeAlter("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'ACTIVE';");
  await execSafeAlter("ALTER TABLE competitions ADD COLUMN organizer_id TEXT;");
  await execSafeAlter("ALTER TABLE competitions ADD COLUMN competition_type TEXT DEFAULT 'AAFI_LEAGUE';");
  await execSafeAlter("ALTER TABLE competitions ADD COLUMN is_official_aafi INTEGER DEFAULT 1;");
  await execSafeAlter("ALTER TABLE competitions ADD COLUMN school_level TEXT;");
  await execSafeAlter("ALTER TABLE academies ADD COLUMN entity_type TEXT NOT NULL DEFAULT 'ACADEMY';");
  await execSafeAlter("ALTER TABLE players ADD COLUMN school_level TEXT;");
  await execSafeAlter("ALTER TABLE players ADD COLUMN current_school_id TEXT;");

  console.log(`✅ Database tables verified/created successfully (${isTurso ? "Turso libSQL" : dbPath})`);
}

async function seedTursoData() {
  const superadminPassword = process.env.SUPERADMIN_PASSWORD || "AdminPaser2026!";
  const seedUsers = [
    { id: 'usr-1', name: 'Super Admin Paser Futsal Dev', email: 'admin@paserfutsal.dev', password: superadminPassword, role: 'SUPERADMIN' as const, academyId: null, organizerId: null, phone: '0853-5055-4113' },
    { id: 'usr-2', name: 'Operator GOR Sadurengas', email: 'operator@paserfutsal.dev', password: process.env.SEED_OPERATOR_PASSWORD || 'operator123', role: 'OPERATOR' as const, academyId: null, organizerId: 'org-aafi-paser', phone: '0821-9876-5432' },
    { id: 'usr-3', name: 'Manager TPFA Academy', email: 'tpfa@paser.dev', password: process.env.SEED_CLUB_PASSWORD || 'tpfa123', role: 'ACADEMY_ADMIN' as const, academyId: 'acad-tpfa', organizerId: null, phone: '0813-1122-3344' },
    { id: 'usr-4', name: 'Manager Gajah Mada', email: 'gajahmada@paser.dev', password: process.env.SEED_CLUB_PASSWORD || 'gm123', role: 'ACADEMY_ADMIN' as const, academyId: 'acad-gm', organizerId: null, phone: '0813-5566-7788' },
    { id: 'usr-5', name: 'Manager AMYM', email: 'amym@paser.dev', password: process.env.SEED_CLUB_PASSWORD || 'amym123', role: 'ACADEMY_ADMIN' as const, academyId: 'acad-amym', organizerId: null, phone: '0812-9911-2233' },
    { id: 'usr-6', name: 'Ketua Panitia Piala Bupati Open', email: 'eo.bupati@paser.dev', password: process.env.SEED_EO_PASSWORD || 'eo123', role: 'ORGANIZER_ADMIN' as const, academyId: null, organizerId: 'org-bupati-cup', phone: '0812-3456-7890' },
    { id: 'usr-7', name: 'Operator Lapangan Turnamen Open', email: 'operator.open@paser.dev', password: process.env.SEED_OPERATOR_PASSWORD || 'op123', role: 'OPERATOR' as const, academyId: null, organizerId: 'org-bupati-cup', phone: '0812-4455-6677' },
  ];

  for (const u of seedUsers) {
    const passwordHash = await Bun.password.hash(u.password);
    await db.insert(schema.users).values({
      id: u.id, name: u.name, email: u.email, passwordHash, role: u.role,
      academyId: u.academyId, organizerId: u.organizerId, phone: u.phone, status: 'ACTIVE',
    }).onConflictDoNothing();
  }

  for (const org of [
    { id: "org-aafi-paser", name: "Asosiasi Futsal Kabupaten (AFK) Paser", slug: "afk-paser", logoUrl: "/pfd.jpeg", contactPerson: "Reza Fahlefi", phone: "081234567890", email: "afk@paser.dev", address: "Sekretariat GOR Sadurengas Tana Paser", status: "ACTIVE" as const },
    { id: "org-bupati-cup", name: "Panitia Pelaksana Piala Bupati Paser Open", slug: "piala-bupati-paser", logoUrl: "/pfd.jpeg", contactPerson: "Herman Wijaya", phone: "081398765432", email: "panitia.bupati@paser.dev", address: "Kompleks Disporapar Kab. Paser", status: "ACTIVE" as const },
    { id: "org-youth-sport", name: "Paser Youth Sport & Entertainment EO", slug: "paser-youth-sport", logoUrl: "/pfd.jpeg", contactPerson: "Bambang Kurniawan", phone: "085244556677", email: "contact@paseryouth.id", address: "Tanah Grogot, Paser", status: "ACTIVE" as const },
  ]) {
    await db.insert(schema.organizers).values(org).onConflictDoNothing();
  }

  for (const acad of mockAcademies) {
    await db.insert(schema.academies).values({
      id: acad.id, name: acad.name, slug: acad.slug, ownerName: acad.ownerName,
      phone: acad.phone, email: acad.email, address: acad.address, city: acad.city,
      province: acad.province, logoUrl: acad.logoUrl || null, isVerified: Boolean(acad.isVerified),
    }).onConflictDoNothing();
  }

  for (const t of mockTeams) {
    await db.insert(schema.teams).values({
      id: t.id, academyId: t.academyId, name: t.name, ageCategory: t.ageCategory,
      headCoach: t.headCoach, coachLicense: t.coachLicense || "Lisensi Level 1 Nasional",
    }).onConflictDoNothing();
  }

  for (const c of mockCompetitions) {
    await db.insert(schema.competitions).values({
      id: c.id, title: c.title, season: c.season, ageCategory: c.ageCategory, format: c.format,
      pointSystem: c.pointSystem, tieBreakerOrder: JSON.stringify(c.tieBreakerOrder || ["H2H", "GD", "GF", "FAIRPLAY"]),
      maxTeams: c.maxTeams, enrolledTeamIds: JSON.stringify(c.enrolledTeamIds), status: c.status,
      startDate: c.startDate || null, endDate: c.endDate || null, venue: c.venue || null,
      bannerUrl: c.bannerUrl || null, description: c.description || null,
      competitionLogoUrl: c.competitionLogoUrl || null, organizerName: c.organizerName || null,
      organizerLogoUrl: c.organizerLogoUrl || null, sponsors: JSON.stringify(c.sponsors || []),
    }).onConflictDoNothing();
  }

  for (const p of mockPlayers) {
    await db.insert(schema.players).values({
      id: p.id, teamId: p.teamId, fullName: p.fullName || (p as any).name || "Pemain",
      nickname: p.nickname || null, nisn: p.nisn || null, birthPlace: p.birthPlace || "Paser",
      birthDate: p.birthDate || "2010-01-01", jerseyNumber: p.jerseyNumber || 10,
      position: p.position || "FLANK", photoUrl: p.photoUrl || null,
      documentDriveUrl: p.documentDriveUrl || null, documentAkteUrl: p.documentAkteUrl || null,
      documentKkUrl: p.documentKkUrl || null, documentNisnUrl: p.documentNisnUrl || null,
      verificationStatus: p.verificationStatus || "APPROVED", verificationNotes: p.verificationNotes || null,
    }).onConflictDoNothing();
  }

  for (const m of mockMatches as any[]) {
    const homeId = m.homeTeam?.id || "t-tpfa";
    const awayId = m.awayTeam?.id || "t-gm";
    const compId = m.competitionId || "comp-paser-u16";
    const week = parseInt(String(m.round || m.phase || "1").replace(/\D/g, "")) || 1;
    await db.insert(schema.matches).values({
      id: m.id, competitionId: compId, homeTeamId: homeId, awayTeamId: awayId,
      matchDate: m.matchDate, venue: m.venue || "GOR Sadurengas Tana Paser",
      groupName: m.groupName || "Liga Utama (10 Tim)", matchWeek: week,
      homeScore: m.homeScore ?? 0, awayScore: m.awayScore ?? 0,
      status: m.status === "FT" || m.status === "FINISHED" ? "FT" : m.status === "LIVE" ? "LIVE" : "SCHEDULED",
      currentMinute: m.currentMinute || 0,
      dspTeamA: JSON.stringify(m.dspTeamA || {}),
      dspTeamB: JSON.stringify(m.dspTeamB || {}),
      reportDetails: JSON.stringify(m.reportDetails || {}),
    }).onConflictDoNothing();
  }

  for (const a of mockArticles) {
    await db.insert(schema.articles).values({
      id: a.id, title: a.title, slug: a.slug, summary: a.summary, content: a.content,
      coverImageUrl: a.coverImageUrl || null, category: (["BERITA", "PENGUMUMAN", "GALERI", "EDUKASI"].includes(a.category) ? a.category : "BERITA") as any,
      authorName: a.authorName || "Humas Paser Futsal Dev", isPublished: Boolean(a.isPublished),
    }).onConflictDoNothing();
  }

  for (const v of mockVenues) {
    await db.insert(schema.venues).values({
      id: v.id, name: v.name, city: v.city, province: v.province, address: v.address,
      latitude: String(v.latitude || 0), longitude: String(v.longitude || 0),
      length: v.length || 40, width: v.width || 20,
      surfaceType: v.surfaceType || "Interlocking Polypropylene",
      numberOfCourts: v.numberOfCourts || 1,
      pitchNames: JSON.stringify(v.pitchNames || []),
      pitches: JSON.stringify(v.pitches || []),
      facilities: JSON.stringify(v.facilities || []),
      photoUrl: v.photoUrl || null, contactPerson: v.contactPerson || null,
      phone: v.phone || null, googleMapsUrl: v.googleMapsUrl || null,
      status: (v.status || "AKTIF") as any,
    }).onConflictDoNothing();
  }

  console.log("🏆 Turso seeding completed!");
}

export async function seed(ifEmpty = process.argv.includes("--if-empty")) {
  await ensureSchema();

  if (ifEmpty) {
    if (tursoClient) {
      const res = await tursoClient.execute("SELECT COUNT(*) as count FROM users");
      const count = Number((res.rows[0] as any)?.count ?? 0);
      if (count > 0) {
        console.log(`ℹ️ Turso database already seeded (${count} users). Skipping seed.`);
        return;
      }
    } else if (sqlite) {
      const existing = sqlite.query("SELECT COUNT(*) as count FROM users;").get() as { count: number } | null;
      if (existing && existing.count > 0) {
        console.log(`ℹ️ Database already seeded (${existing.count} users). Skipping seed due to --if-empty.`);
        return;
      }
    }
  }

  if (tursoClient) {
    console.log("🌱 Seeding Turso (libSQL) dataset...");
    await seedTursoData();
    return;
  }

  if (!sqlite) return;

  console.log("🌱 Seeding official Paser Futsal dataset...");

  // 1. Users (all passwords securely hashed with Bun.password)
  sqlite.run("DELETE FROM users;");
  const insertUser = sqlite.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, academy_id, organizer_id, phone, status) 
    VALUES ($id, $name, $email, $password_hash, $role, $academy_id, $organizer_id, $phone, $status)
  `);

  const superadminPassword = process.env.SUPERADMIN_PASSWORD || "AdminPaser2026!";
  const seedUsers = [
    { id: 'usr-1', name: 'Super Admin Paser Futsal Dev', email: 'admin@paserfutsal.dev', password: superadminPassword, role: 'SUPERADMIN', academy_id: null, organizer_id: null, phone: '0853-5055-4113' },
    { id: 'usr-2', name: 'Operator GOR Sadurengas', email: 'operator@paserfutsal.dev', password: process.env.SEED_OPERATOR_PASSWORD || 'operator123', role: 'OPERATOR', academy_id: null, organizer_id: 'org-aafi-paser', phone: '0821-9876-5432' },
    { id: 'usr-3', name: 'Manager TPFA Academy', email: 'tpfa@paser.dev', password: process.env.SEED_CLUB_PASSWORD || 'tpfa123', role: 'ACADEMY_ADMIN', academy_id: 'acad-tpfa', organizer_id: null, phone: '0813-1122-3344' },
    { id: 'usr-4', name: 'Manager Gajah Mada', email: 'gajahmada@paser.dev', password: process.env.SEED_CLUB_PASSWORD || 'gm123', role: 'ACADEMY_ADMIN', academy_id: 'acad-gm', organizer_id: null, phone: '0813-5566-7788' },
    { id: 'usr-5', name: 'Manager AMYM', email: 'amym@paser.dev', password: process.env.SEED_CLUB_PASSWORD || 'amym123', role: 'ACADEMY_ADMIN', academy_id: 'acad-amym', organizer_id: null, phone: '0812-9911-2233' },
    { id: 'usr-6', name: 'Ketua Panitia Piala Bupati Open', email: 'eo.bupati@paser.dev', password: process.env.SEED_EO_PASSWORD || 'eo123', role: 'ORGANIZER_ADMIN', academy_id: null, organizer_id: 'org-bupati-cup', phone: '0812-3456-7890' },
    { id: 'usr-7', name: 'Operator Lapangan Turnamen Open', email: 'operator.open@paser.dev', password: process.env.SEED_OPERATOR_PASSWORD || 'op123', role: 'OPERATOR', academy_id: null, organizer_id: 'org-bupati-cup', phone: '0812-4455-6677' },
  ];

  for (const u of seedUsers) {
    const passwordHash = await Bun.password.hash(u.password);
    insertUser.run({
      $id: u.id,
      $name: u.name,
      $email: u.email,
      $password_hash: passwordHash,
      $role: u.role,
      $academy_id: u.academy_id,
      $organizer_id: u.organizer_id,
      $phone: u.phone,
      $status: 'ACTIVE',
    });
  }

  // 1.1 Organizers (Event Organizers / Asosiasi)
  sqlite.run("DELETE FROM organizers;");
  const insertOrg = sqlite.prepare(`
    INSERT INTO organizers (id, name, slug, logo_url, contact_person, phone, email, address, status)
    VALUES ($id, $name, $slug, $logo_url, $contact_person, $phone, $email, $address, $status)
  `);

  [
    {
      id: "org-aafi-paser",
      name: "Asosiasi Futsal Kabupaten (AFK) Paser",
      slug: "afk-paser",
      logo_url: "/pfd.jpeg",
      contact_person: "Reza Fahlefi",
      phone: "081234567890",
      email: "afk@paser.dev",
      address: "Sekretariat GOR Sadurengas Tana Paser",
      status: "ACTIVE"
    },
    {
      id: "org-bupati-cup",
      name: "Panitia Pelaksana Piala Bupati Paser Open",
      slug: "piala-bupati-paser",
      logo_url: "/pfd.jpeg",
      contact_person: "Herman Wijaya",
      phone: "081398765432",
      email: "panitia.bupati@paser.dev",
      address: "Kompleks Disporapar Kab. Paser",
      status: "ACTIVE"
    },
    {
      id: "org-youth-sport",
      name: "Paser Youth Sport & Entertainment EO",
      slug: "paser-youth-sport",
      logo_url: "/pfd.jpeg",
      contact_person: "Bambang Kurniawan",
      phone: "085244556677",
      email: "contact@paseryouth.id",
      address: "Tanah Grogot, Paser",
      status: "ACTIVE"
    }
  ].forEach(org => insertOrg.run({
    $id: org.id,
    $name: org.name,
    $slug: org.slug,
    $logo_url: org.logo_url,
    $contact_person: org.contact_person,
    $phone: org.phone,
    $email: org.email,
    $address: org.address,
    $status: org.status
  }));

  // 1.2 Competition Members (Delegasi Akses Panitia per Turnamen)
  sqlite.run("DELETE FROM competition_members;");
  const insertCompMember = sqlite.prepare(`
    INSERT INTO competition_members (id, competition_id, user_id, role, granted_at)
    VALUES ($id, $competition_id, $user_id, $role, CURRENT_TIMESTAMP)
  `);

  [
    { id: "cm-1", competition_id: "comp-paser-u16", user_id: "usr-1", role: "ORGANIZER_ADMIN" },
    { id: "cm-2", competition_id: "comp-paser-u16", user_id: "usr-2", role: "MATCH_OPERATOR" },
    { id: "cm-3", competition_id: "comp-paser-u13", user_id: "usr-1", role: "ORGANIZER_ADMIN" },
    { id: "cm-4", competition_id: "comp-paser-u13", user_id: "usr-2", role: "MATCH_OPERATOR" },
  ].forEach(cm => insertCompMember.run({
    $id: cm.id,
    $competition_id: cm.competition_id,
    $user_id: cm.user_id,
    $role: cm.role
  }));

  // 2. Academies (10 Official Paser Academies)
  sqlite.run("DELETE FROM academies;");
  const insertAcad = sqlite.prepare(`
    INSERT INTO academies (id, name, slug, owner_name, phone, email, address, city, province, logo_url, is_verified)
    VALUES ($id, $name, $slug, $owner_name, $phone, $email, $address, $city, $province, $logo_url, $is_verified)
  `);

  mockAcademies.forEach(acad => {
    insertAcad.run({
      $id: acad.id,
      $name: acad.name,
      $slug: acad.slug,
      $owner_name: acad.ownerName,
      $phone: acad.phone,
      $email: acad.email,
      $address: acad.address,
      $city: acad.city,
      $province: acad.province,
      $logo_url: acad.logoUrl || null,
      $is_verified: acad.isVerified ? 1 : 0
    });
  });

  // 3. Teams (10 Official Paser Teams)
  sqlite.run("DELETE FROM teams;");
  const insertTeam = sqlite.prepare(`
    INSERT INTO teams (id, academy_id, name, age_category, head_coach, coach_license)
    VALUES ($id, $academy_id, $name, $age_category, $head_coach, $coach_license)
  `);

  mockTeams.forEach(t => {
    insertTeam.run({
      $id: t.id,
      $academy_id: t.academyId,
      $name: t.name,
      $age_category: t.ageCategory,
      $head_coach: t.headCoach,
      $coach_license: t.coachLicense || "Lisensi Level 1 Nasional"
    });
  });

  // 4. Competitions (6 Multi-Season Competitions)
  sqlite.run("DELETE FROM competitions;");
  const insertComp = sqlite.prepare(`
    INSERT INTO competitions (id, title, season, age_category, format, point_system, tie_breaker_order, max_teams, enrolled_team_ids, status, start_date, end_date, venue, banner_url, description, competition_logo_url, organizer_name, organizer_logo_url, sponsors)
    VALUES ($id, $title, $season, $age_category, $format, $point_system, $tie_breaker_order, $max_teams, $enrolled_team_ids, $status, $start_date, $end_date, $venue, $banner_url, $description, $competition_logo_url, $organizer_name, $organizer_logo_url, $sponsors)
  `);

  mockCompetitions.forEach(c => {
    insertComp.run({
      $id: c.id,
      $title: c.title,
      $season: c.season,
      $age_category: c.ageCategory,
      $format: c.format,
      $point_system: c.pointSystem,
      $tie_breaker_order: JSON.stringify(c.tieBreakerOrder || ["H2H", "GD", "GF", "FAIRPLAY"]),
      $max_teams: c.maxTeams,
      $enrolled_team_ids: JSON.stringify(c.enrolledTeamIds),
      $status: c.status,
      $start_date: c.startDate || null,
      $end_date: c.endDate || null,
      $venue: c.venue || null,
      $banner_url: c.bannerUrl || null,
      $description: c.description || null,
      $competition_logo_url: c.competitionLogoUrl || null,
      $organizer_name: c.organizerName || null,
      $organizer_logo_url: c.organizerLogoUrl || null,
      $sponsors: JSON.stringify(c.sponsors || [])
    });
  });

  // 5. Players
  sqlite.run("DELETE FROM players;");
  const insertPlayer = sqlite.prepare(`
    INSERT INTO players (id, team_id, full_name, nickname, nisn, birth_place, birth_date, jersey_number, position, photo_url, document_drive_url, document_akte_url, document_kk_url, document_nisn_url, verification_status, verification_notes)
    VALUES ($id, $team_id, $full_name, $nickname, $nisn, $birth_place, $birth_date, $jersey_number, $position, $photo_url, $document_drive_url, $document_akte_url, $document_kk_url, $document_nisn_url, $verification_status, $verification_notes)
  `);

  mockPlayers.forEach(p => {
    insertPlayer.run({
      $id: p.id,
      $team_id: p.teamId,
      $full_name: p.fullName || (p as any).name || "Pemain",
      $nickname: p.nickname || null,
      $nisn: p.nisn || null,
      $birth_place: p.birthPlace || "Paser",
      $birth_date: p.birthDate || "2010-01-01",
      $jersey_number: p.jerseyNumber || 10,
      $position: p.position || "FLANK",
      $photo_url: p.photoUrl || null,
      $document_drive_url: p.documentDriveUrl || null,
      $document_akte_url: p.documentAkteUrl || null,
      $document_kk_url: p.documentKkUrl || null,
      $document_nisn_url: p.documentNisnUrl || null,
      $verification_status: p.verificationStatus || "APPROVED",
      $verification_notes: p.verificationNotes || null
    });
  });

  // 6. Matches & Events
  sqlite.run("DELETE FROM matches;");
  sqlite.run("DELETE FROM match_events;");

  const insertMatch = sqlite.prepare(`
    INSERT INTO matches (id, competition_id, home_team_id, away_team_id, match_date, venue, group_name, match_week, home_score, away_score, status, current_minute, dsp_team_a, dsp_team_b, report_details)
    VALUES ($id, $competition_id, $home_team_id, $away_team_id, $match_date, $venue, $group_name, $match_week, $home_score, $away_score, $status, $current_minute, $dsp_team_a, $dsp_team_b, $report_details)
  `);

  const insertEvent = sqlite.prepare(`
    INSERT INTO match_events (id, match_id, team_id, player_id, event_type, minute)
    VALUES ($id, $match_id, $team_id, $player_id, $event_type, $minute)
  `);

  mockMatches.forEach((m: any) => {
    const homeId = m.homeTeam?.id || "t-tpfa";
    const awayId = m.awayTeam?.id || "t-gm";
    const compId = m.competitionId || "comp-paser-u16";
    const week = parseInt(String(m.round || m.phase || "1").replace(/\D/g, "")) || 1;

    insertMatch.run({
      $id: m.id,
      $competition_id: compId,
      $home_team_id: homeId,
      $away_team_id: awayId,
      $match_date: m.matchDate,
      $venue: m.venue || "GOR Sadurengas Tana Paser",
      $group_name: m.groupName || "Liga Utama (10 Tim)",
      $match_week: week,
      $home_score: m.homeScore ?? 0,
      $away_score: m.awayScore ?? 0,
      $status: m.status === "FT" || m.status === "FINISHED" ? "FT" : m.status === "LIVE" ? "LIVE" : "SCHEDULED",
      $current_minute: m.currentMinute || 0,
      $dsp_team_a: JSON.stringify(m.dspTeamA || {}),
      $dsp_team_b: JSON.stringify(m.dspTeamB || {}),
      $report_details: JSON.stringify(m.reportDetails || {})
    });

    if (m.events && Array.isArray(m.events)) {
      m.events.forEach((ev: any) => {
        try {
          insertEvent.run({
            $id: ev.id || `ev-${m.id}-${Math.random().toString(36).substring(7)}`,
            $match_id: m.id,
            $team_id: ev.teamId || homeId,
            $player_id: ev.playerId || "ply-t-tpfa-1",
            $event_type: ev.eventType || "GOAL",
            $minute: ev.minute || 1
          });
        } catch (e) {
          // ignore duplicate
        }
      });
    }
  });

  // 7. Articles
  sqlite.run("DELETE FROM articles;");
  const insertArticle = sqlite.prepare(`
    INSERT INTO articles (id, title, slug, summary, content, cover_image_url, category, author_name, is_published)
    VALUES ($id, $title, $slug, $summary, $content, $cover_image_url, $category, $author_name, $is_published)
  `);

  mockArticles.forEach(a => {
    insertArticle.run({
      $id: a.id,
      $title: a.title,
      $slug: a.slug,
      $summary: a.summary,
      $content: a.content,
      $cover_image_url: a.coverImageUrl || null,
      $category: a.category,
      $author_name: a.authorName || "Humas Paser Futsal Dev",
      $is_published: a.isPublished ? 1 : 0
    });
  });

  // 8. Venues
  sqlite.run("DELETE FROM venues;");
  const insertVenue = sqlite.prepare(`
    INSERT INTO venues (id, name, city, province, address, latitude, longitude, length, width, surface_type, number_of_courts, pitch_names, pitches, facilities, photo_url, contact_person, phone, google_maps_url, status)
    VALUES ($id, $name, $city, $province, $address, $latitude, $longitude, $length, $width, $surface_type, $number_of_courts, $pitch_names, $pitches, $facilities, $photo_url, $contact_person, $phone, $google_maps_url, $status)
  `);

  mockVenues.forEach(v => {
    insertVenue.run({
      $id: v.id,
      $name: v.name,
      $city: v.city,
      $province: v.province,
      $address: v.address,
      $latitude: String(v.latitude || 0),
      $longitude: String(v.longitude || 0),
      $length: v.length || 40,
      $width: v.width || 20,
      $surface_type: v.surfaceType || "Interlocking Polypropylene",
      $number_of_courts: v.numberOfCourts || 1,
      $pitch_names: JSON.stringify(v.pitchNames || []),
      $pitches: JSON.stringify(v.pitches || []),
      $facilities: JSON.stringify(v.facilities || []),
      $photo_url: v.photoUrl || null,
      $contact_person: v.contactPerson || null,
      $phone: v.phone || null,
      $google_maps_url: v.googleMapsUrl || null,
      $status: v.status || "AKTIF"
    });
  });

  // 9. Player Transfers (sample mutasi atlet if empty)
  const existingTransfers = sqlite.query("SELECT COUNT(*) as count FROM player_transfers;").get() as { count: number } | null;
  if (!existingTransfers || existingTransfers.count === 0) {
    const firstPlayer = mockPlayers[0];
    if (firstPlayer && mockAcademies.length >= 2) {
      const insertTransfer = sqlite.prepare(`
        INSERT INTO player_transfers (id, player_id, origin_academy_id, origin_academy_name, target_academy_id, target_academy_name, document_drive_url, transfer_date, status, notes)
        VALUES ($id, $player_id, $origin_academy_id, $origin_academy_name, $target_academy_id, $target_academy_name, $document_drive_url, $transfer_date, $status, $notes)
      `);
      insertTransfer.run({
        $id: "trf-seed-1",
        $player_id: firstPlayer.id,
        $origin_academy_id: mockAcademies[1].id,
        $origin_academy_name: mockAcademies[1].name,
        $target_academy_id: mockAcademies[0].id,
        $target_academy_name: mockAcademies[0].name,
        $document_drive_url: "https://drive.google.com/drive/folders/sample-surat-mutasi",
        $transfer_date: "2026-09-10",
        $status: "APPROVED",
        $notes: "Surat pelepasan dan rekomendasi orang tua lengkap & disahkan.",
      });
    }
  }

  sqlite.run("PRAGMA foreign_keys = ON;");
  console.log(`🏆 Seeding completed successfully!`);
  console.log(`- Super Admin: admin@paserfutsal.dev (password from SUPERADMIN_PASSWORD env or default)`);
  console.log(`- Academies: ${mockAcademies.length}`);
  console.log(`- Teams: ${mockTeams.length}`);
  console.log(`- Competitions: ${mockCompetitions.length}`);
  console.log(`- Matches: ${mockMatches.length}`);
  console.log(`- Players: ${mockPlayers.length}`);
}

if (import.meta.main) {
  seed().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

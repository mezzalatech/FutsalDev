import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import * as schema from "./schema";

const sqlite = new Database("dev.sqlite");

// Enable foreign keys
sqlite.run("PRAGMA foreign_keys = ON;");

// Create tables directly if not exist
sqlite.run(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'ACADEMY_ADMIN',
    academy_id TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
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
    birth_place TEXT NOT NULL,
    birth_date TEXT NOT NULL,
    jersey_number INTEGER NOT NULL,
    position TEXT NOT NULL,
    photo_url TEXT,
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
    max_teams INTEGER NOT NULL DEFAULT 12,
    enrolled_team_ids TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'REGISTRATION_OPEN',
    start_date TEXT,
    end_date TEXT,
    venue TEXT,
    banner_url TEXT,
    description TEXT,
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
`);

console.log("✅ Database tables verified/created successfully.");

const db = drizzle(sqlite, { schema });

async function seed() {
  console.log("🌱 Seeding initial AAFI futsal dataset...");

  // 1. Users
  sqlite.run("DELETE FROM users;");
  sqlite.run(`
    INSERT INTO users (id, name, email, password_hash, role) VALUES 
    ('usr-1', 'Super Admin AAFI', 'admin@aafinasional.org', 'admin123', 'SUPERADMIN'),
    ('usr-2', 'Operator Pertandingan Cibubur', 'operator@aafinasional.org', 'operator123', 'OPERATOR'),
    ('usr-3', 'Manager Vamos Academy', 'vamos@futsal.id', 'vamos123', 'ACADEMY_ADMIN');
  `);

  // 2. Academies
  sqlite.run("DELETE FROM academies;");
  sqlite.run(`
    INSERT INTO academies (id, name, slug, owner_name, phone, email, address, city, province, logo_url, is_verified) VALUES
    ('acad-1', 'Vamos Futsal Academy', 'vamos-futsal-academy', 'Coach Aryanto', '081234567890', 'vamos@futsal.id', 'Jl. Pemuda No. 45, Mataram', 'Mataram', 'Nusa Tenggara Barat', 'https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80', 1),
    ('acad-2', 'Black Steel Young Stars', 'black-steel-young-stars', 'Manager Yohan', '081398765432', 'blacksteel@futsal.id', 'Jl. Mandala No. 12, Manokwari', 'Manokwari', 'Papua Barat', 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80', 1),
    ('acad-3', 'Bintang Timur Youth Surabaya', 'bintang-timur-youth', 'Coach Dimas', '081122334455', 'btyouth@futsal.id', 'Jl. Baskara No. 88, Surabaya', 'Surabaya', 'Jawa Timur', 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150&auto=format&fit=crop&q=80', 1),
    ('acad-4', 'Cosmo JNE Futsal Juniors', 'cosmo-jne-futsal-juniors', 'Coach Ricky', '081299887766', 'cosmo@futsal.id', 'Jl. TB Simatupang No. 10, Jakarta Selatan', 'Jakarta Selatan', 'DKI Jakarta', 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=150&auto=format&fit=crop&q=80', 1),
    ('acad-5', 'Fafage Banua Futsal Academy', 'fafage-banua-academy', 'Coach Syaifullah', '081566778899', 'fafage@futsal.id', 'Jl. Ahmad Yani Km 5, Banjarmasin', 'Banjarmasin', 'Kalimantan Selatan', 'https://images.unsplash.com/photo-1560272564-c83b66b1ad12?w=150&auto=format&fit=crop&q=80', 1),
    ('acad-6', 'Kancil WHW Youth Pontianak', 'kancil-whw-youth', 'Coach Herman', '081344556677', 'kancil@futsal.id', 'Jl. Gajah Mada No. 20, Pontianak', 'Pontianak', 'Kalimantan Barat', 'https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?w=150&auto=format&fit=crop&q=80', 0);
  `);

  // 3. Teams
  sqlite.run("DELETE FROM teams;");
  sqlite.run(`
    INSERT INTO teams (id, academy_id, name, age_category, head_coach, coach_license) VALUES
    ('team-1', 'acad-1', 'Vamos Academy U-16', 'U16', 'Coach Aryanto', 'Level 2 AFC'),
    ('team-2', 'acad-2', 'Black Steel Young U-16', 'U16', 'Coach Yohan', 'Level 2 AFC'),
    ('team-3', 'acad-3', 'Bintang Timur U-16', 'U16', 'Coach Dimas', 'Level 1 AFC'),
    ('team-4', 'acad-4', 'Cosmo Junior U-16', 'U16', 'Coach Ricky', 'Level 1 AFC'),
    ('team-5', 'acad-5', 'Fafage Banua U-16', 'U16', 'Coach Syaifullah', 'Level 1 AFC'),
    ('team-6', 'acad-6', 'Kancil WHW U-16', 'U16', 'Coach Herman', 'Level 1 AFC');
  `);

  // 4. Players
  sqlite.run("DELETE FROM players;");
  sqlite.run(`
    INSERT INTO players (id, team_id, full_name, nickname, birth_place, birth_date, jersey_number, position, photo_url, verification_status, verification_notes) VALUES
    ('ply-1', 'team-1', 'Rizky Ramadhan', 'Kiki', 'Mataram', '2010-04-15', 10, 'PIVOT', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', 'APPROVED', 'Dokumen Akte & NISN valid Kemdikbud'),
    ('ply-2', 'team-1', 'Bagas Pratama', 'Bagas', 'Lombok Barat', '2010-08-22', 7, 'FLANK', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80', 'APPROVED', 'Dokumen terverifikasi'),
    ('ply-3', 'team-2', 'M. Farhan Al-Ghifari', 'Farhan', 'Manokwari', '2010-02-10', 9, 'PIVOT', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80', 'APPROVED', 'Dokumen terverifikasi'),
    ('ply-4', 'team-3', 'Aldi Setiawan', 'Aldi', 'Surabaya', '2010-06-18', 11, 'FLANK', 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80', 'APPROVED', 'Dokumen terverifikasi'),
    ('ply-5', 'team-4', 'Kevin Adithya', 'Kevin', 'Jakarta', '2010-12-05', 1, 'GK', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80', 'PENDING', 'Menunggu surat keterangan NISN resmi'),
    ('ply-6', 'team-5', 'Fajar Ramadhan', 'Fajar', 'Banjarmasin', '2010-11-14', 8, 'ANCHOR', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80', 'APPROVED', 'Dokumen terverifikasi');
  `);

  // 5. Competitions
  sqlite.run("DELETE FROM competitions;");
  sqlite.run(`
    INSERT INTO competitions (id, title, season, age_category, format, point_system, max_teams, enrolled_team_ids, status, start_date, end_date, venue, banner_url, description) VALUES
    ('comp-1', 'Liga AAFI Nasional Grand Champions 2026', '2026', 'U16', 'GROUP_AND_KNOCKOUT', 'AAFI_3_2_1_0', 12, '["team-1", "team-2", "team-3", "team-4", "team-5", "team-6"]', 'ONGOING', '2026-09-01', '2026-11-30', 'GOR POPKI Cibubur, Jakarta Timur', 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80', 'Putaran puncak juara regional akademi futsal seluruh Indonesia'),
    ('comp-2', 'Liga AAFI Regional Jabodetabek Musim 2026', '2026', 'U14', 'LEAGUE_SINGLE_ROUND', 'AAFI_3_2_1_0', 16, '["team-1", "team-2", "team-3", "team-4"]', 'ONGOING', '2026-08-15', '2026-12-15', 'GOR Tifosi & Ciracas Sports Arena', 'https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=800&auto=format&fit=crop&q=80', 'Kompetisi reguler zona DKI Jakarta, Banten, dan Jawa Barat');
  `);

  // 6. Matches
  sqlite.run("DELETE FROM matches;");
  sqlite.run(`
    INSERT INTO matches (id, competition_id, home_team_id, away_team_id, match_date, venue, group_name, match_week, home_score, away_score, status, current_minute) VALUES
    ('match-1', 'comp-1', 'team-1', 'team-2', '2026-09-06 20:00', 'GOR POPKI Cibubur, Jakarta Timur', 'Grup A', 1, 3, 2, 'LIVE', 34),
    ('match-2', 'comp-1', 'team-3', 'team-4', '2026-09-07 14:00', 'GOR POPKI Cibubur, Jakarta Timur', 'Grup A', 1, 0, 0, 'SCHEDULED', 0),
    ('match-3', 'comp-1', 'team-5', 'team-6', '2026-09-07 16:00', 'GOR POPKI Cibubur, Jakarta Timur', 'Grup A', 1, 0, 0, 'SCHEDULED', 0),
    ('match-4', 'comp-1', 'team-1', 'team-3', '2026-09-05 15:30', 'GOR POPKI Cibubur, Jakarta Timur', 'Grup A', 1, 4, 1, 'FT', 40);
  `);

  // 7. Match Events
  sqlite.run("DELETE FROM match_events;");
  sqlite.run(`
    INSERT INTO match_events (id, match_id, team_id, player_id, event_type, minute) VALUES
    ('me-1', 'match-1', 'team-1', 'ply-1', 'GOAL', 8),
    ('me-2', 'match-1', 'team-2', 'ply-3', 'GOAL', 14),
    ('me-3', 'match-1', 'team-1', 'ply-2', 'GOAL', 22),
    ('me-4', 'match-1', 'team-1', 'ply-1', 'GOAL', 31);
  `);

  // 8. Standings
  sqlite.run("DELETE FROM standings;");
  sqlite.run(`
    INSERT INTO standings (id, competition_id, team_id, group_name, played, won, drawn, lost, goals_for, goals_against, goal_difference, points) VALUES
    ('std-1', 'comp-1', 'team-1', 'Grup A', 7, 6, 1, 0, 28, 9, 19, 19),
    ('std-2', 'comp-1', 'team-3', 'Grup A', 7, 5, 1, 1, 22, 11, 11, 16),
    ('std-3', 'comp-1', 'team-2', 'Grup A', 7, 4, 1, 2, 18, 13, 5, 13),
    ('std-4', 'comp-1', 'team-4', 'Grup A', 7, 3, 0, 4, 15, 17, -2, 9),
    ('std-5', 'comp-1', 'team-5', 'Grup A', 7, 2, 1, 4, 12, 18, -6, 7),
    ('std-6', 'comp-1', 'team-6', 'Grup A', 7, 0, 0, 7, 8, 35, -27, 0);
  `);

  // 9. Articles
  sqlite.run("DELETE FROM articles;");
  sqlite.run(`
    INSERT INTO articles (id, title, slug, summary, content, cover_image_url, category, author_name) VALUES
    ('art-1', 'AAFI Nasional Gelar Grand Champions 2026: 32 Akademi Terbaik Berebut Mahkota Juara', 'aafi-nasional-grand-champions-2026', 'Putaran final Liga AAFI Nasional resmi dimulai di GOR POPKI Cibubur mempertemukan para juara regional dari seluruh penjuru Nusantara.', 'Kompetisi pembinaan futsal usia muda terbesar di Indonesia, AAFI Grand Champions 2026, telah resmi dibuka. Lebih dari 500 atlet muda dari kategori U-12, U-14, dan U-16 hadir memperjuangkan prestasi terbaik bagi daerah masing-masing.', 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80', 'BERITA', 'Humas AAFI'),
    ('art-2', 'Ketentuan Verifikasi Dokumen & Keabsahan Usia Pemain Musim 2026', 'ketentuan-verifikasi-dokumen-pemain-2026', 'Panduan lengkap pengunggahan dokumen Akte Kelahiran, Kartu Keluarga, dan NISN untuk menjamin fair play di seluruh kelompok umur.', 'Dewan Disiplin dan Komite Kompetisi AAFI Nasional mengeluarkan protokol verifikasi digital 3-lapis guna mencegah pencurian umur dalam turnamen kelompok usia dini.', 'https://images.unsplash.com/photo-1434648954206-1fd20ddbc523?w=800&auto=format&fit=crop&q=80', 'PENGUMUMAN', 'Komite Disiplin'),
    ('art-3', 'Workshop Pelatih Lisensi AFC & Kursus Sertifikasi Futsal Grassroots', 'workshop-pelatih-lisensi-afc-grassroots', 'Meningkatkan standar kurikulum kepelatihan akademi futsal Indonesia bekerjasama dengan instruktur bersertifikasi AFC.', 'Peningkatan kualitas pembinaan usia dini berakar dari pemahaman taktik, nutrisi, dan psikologi anak yang dimiliki para pelatih di tingkat akademi.', 'https://images.unsplash.com/photo-1526232761682-d26e03ac148e?w=800&auto=format&fit=crop&q=80', 'EDUKASI', 'Dept. Kepelatihan');
  `);

  console.log("🏆 Seeding completed successfully with rich futsal tournament data!");
}

seed().catch(console.error);

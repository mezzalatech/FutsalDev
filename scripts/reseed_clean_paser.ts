import { Database } from "bun:sqlite";
import fs from "fs";
import path from "path";

// 1. Load mock-data.ts template or read up to mockMatches
const mockDataPath = path.resolve("apps/web/src/lib/mock-data.ts");
const content = fs.readFileSync(mockDataPath, "utf-8");

// Slice up to `export const mockMatches:`
const matchIndex = content.indexOf("export const mockMatches: Match[] = [");
if (matchIndex === -1) {
  throw new Error("Could not find mockMatches in mock-data.ts");
}

const headerPart = content.substring(0, matchIndex);

// Official Teams definitions
const u16Teams = [
  { id: "t-amym", academyId: "acad-amym", academyName: "AMYM", name: "AMYM", ageCategory: "U16", headCoach: "Coach Rian Pratama", coachLicense: "Lisensi Level 1 Nasional", logoUrl: "https://images.unsplash.com/photo-1560272564-c83b66b1ad12?w=150&auto=format&fit=crop&q=80" },
  { id: "t-gm", academyId: "acad-gm", academyName: "Gajah Mada Academy", name: "Gajah Mada Academy", ageCategory: "U16", headCoach: "Coach Hendra Wijaya", coachLicense: "AFC Level 2", logoUrl: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80" },
  { id: "t-sinba", academyId: "acad-sinba", academyName: "SINBA", name: "SINBA", ageCategory: "U16", headCoach: "Coach Agus Pratama", coachLicense: "Lisensi Level 1 Nasional", logoUrl: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80" },
  { id: "t-tpfa", academyId: "acad-tpfa", academyName: "TPFA", name: "TPFA", ageCategory: "U16", headCoach: "Coach Wahyu, S.Pd", coachLicense: "AFC Level 1", logoUrl: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80" },
  { id: "t-seratai", academyId: "acad-seratai", academyName: "Seratai Academy", name: "Seratai Academy", ageCategory: "U16", headCoach: "Coach Bambang", coachLicense: "Lisensi Level 1 Nasional", logoUrl: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80" },
  { id: "t-assalam", academyId: "acad-assalam", academyName: "Assalam FC", name: "Assalam FC", ageCategory: "U16", headCoach: "Coach Faisal", coachLicense: "Lisensi Level 1 Nasional", logoUrl: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150&auto=format&fit=crop&q=80" },
];

const u13Teams = [
  { id: "t-amym-u13", academyId: "acad-amym", academyName: "AMYM", name: "AMYM", ageCategory: "U13", headCoach: "Coach Rian Pratama", coachLicense: "Lisensi Level 1 Nasional", logoUrl: "https://images.unsplash.com/photo-1560272564-c83b66b1ad12?w=150&auto=format&fit=crop&q=80" },
  { id: "t-gm-u13", academyId: "acad-gm", academyName: "Gajah Mada Academy", name: "Gajah Mada Academy", ageCategory: "U13", headCoach: "Coach Hendra Wijaya", coachLicense: "AFC Level 2", logoUrl: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80" },
  { id: "t-tpfa-u13", academyId: "acad-tpfa", academyName: "TPFA", name: "TPFA", ageCategory: "U13", headCoach: "Coach Wahyu, S.Pd", coachLicense: "AFC Level 1", logoUrl: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80" },
  { id: "t-persetapas-u13", academyId: "acad-persetapas", academyName: "Persetapas", name: "Persetapas", ageCategory: "U13", headCoach: "Coach Herman", coachLicense: "Lisensi Level 1 Nasional", logoUrl: "https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?w=150&auto=format&fit=crop&q=80" },
  { id: "t-rma-u13", academyId: "acad-rma", academyName: "RMA Group", name: "RMA Group", ageCategory: "U13", headCoach: "Coach Ricky", coachLicense: "AFC Level 1", logoUrl: "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=150&auto=format&fit=crop&q=80" },
];

const venues = [
  "GOR Sadurengas Tana Paser, Lapangan 1",
  "GOR Sadurengas Tana Paser, Lapangan 2",
  "GOR Futsal Tanah Grogot, Lapangan Utama"
];

// Generate round robin pairs for 6 teams (5 rounds per half)
const u16Pairings = [
  // Pekan 1
  [ [u16Teams[3], u16Teams[5], 4, 2, "FT"], [u16Teams[2], u16Teams[1], 3, 1, "FT"], [u16Teams[0], u16Teams[4], 2, 2, "FT"] ],
  // Pekan 2
  [ [u16Teams[0], u16Teams[1], 3, 2, "FT"], [u16Teams[3], u16Teams[2], 2, 1, "FT"], [u16Teams[4], u16Teams[5], 1, 3, "FT"] ],
  // Pekan 3
  [ [u16Teams[1], u16Teams[3], 2, 2, "FT"], [u16Teams[5], u16Teams[0], 0, 4, "FT"], [u16Teams[2], u16Teams[4], 3, 2, "FT"] ],
  // Pekan 4 (Upcoming)
  [ [u16Teams[4], u16Teams[1], 0, 0, "SCHEDULED"], [u16Teams[3], u16Teams[0], 0, 0, "SCHEDULED"], [u16Teams[5], u16Teams[2], 0, 0, "SCHEDULED"] ],
  // Pekan 5
  [ [u16Teams[0], u16Teams[2], 0, 0, "SCHEDULED"], [u16Teams[1], u16Teams[5], 0, 0, "SCHEDULED"], [u16Teams[4], u16Teams[3], 0, 0, "SCHEDULED"] ],
  // Pekan 6 (Putaran 2)
  [ [u16Teams[5], u16Teams[3], 0, 0, "SCHEDULED"], [u16Teams[1], u16Teams[2], 0, 0, "SCHEDULED"], [u16Teams[4], u16Teams[0], 0, 0, "SCHEDULED"] ],
  // Pekan 7
  [ [u16Teams[1], u16Teams[0], 0, 0, "SCHEDULED"], [u16Teams[2], u16Teams[3], 0, 0, "SCHEDULED"], [u16Teams[5], u16Teams[4], 0, 0, "SCHEDULED"] ],
  // Pekan 8
  [ [u16Teams[3], u16Teams[1], 0, 0, "SCHEDULED"], [u16Teams[0], u16Teams[5], 0, 0, "SCHEDULED"], [u16Teams[4], u16Teams[2], 0, 0, "SCHEDULED"] ],
  // Pekan 9
  [ [u16Teams[1], u16Teams[4], 0, 0, "SCHEDULED"], [u16Teams[0], u16Teams[3], 0, 0, "SCHEDULED"], [u16Teams[2], u16Teams[5], 0, 0, "SCHEDULED"] ],
  // Pekan 10
  [ [u16Teams[2], u16Teams[0], 0, 0, "SCHEDULED"], [u16Teams[5], u16Teams[1], 0, 0, "SCHEDULED"], [u16Teams[3], u16Teams[4], 0, 0, "SCHEDULED"] ],
];

// Generate round robin pairs for 5 teams (5 rounds per half, 2 games per round)
const u13Pairings = [
  // Pekan 1
  [ [u13Teams[0], u13Teams[1], 3, 1, "FT"], [u13Teams[2], u13Teams[3], 4, 0, "FT"] ],
  // Pekan 2
  [ [u13Teams[4], u13Teams[0], 2, 2, "FT"], [u13Teams[1], u13Teams[2], 1, 3, "FT"] ],
  // Pekan 3
  [ [u13Teams[3], u13Teams[4], 2, 1, "FT"], [u13Teams[0], u13Teams[2], 2, 4, "FT"] ],
  // Pekan 4
  [ [u13Teams[1], u13Teams[3], 0, 0, "SCHEDULED"], [u13Teams[2], u13Teams[4], 0, 0, "SCHEDULED"] ],
  // Pekan 5
  [ [u13Teams[4], u13Teams[1], 0, 0, "SCHEDULED"], [u13Teams[3], u13Teams[0], 0, 0, "SCHEDULED"] ],
  // Pekan 6
  [ [u13Teams[1], u13Teams[0], 0, 0, "SCHEDULED"], [u13Teams[3], u13Teams[2], 0, 0, "SCHEDULED"] ],
  // Pekan 7
  [ [u13Teams[0], u13Teams[4], 0, 0, "SCHEDULED"], [u13Teams[2], u13Teams[1], 0, 0, "SCHEDULED"] ],
  // Pekan 8
  [ [u13Teams[4], u13Teams[3], 0, 0, "SCHEDULED"], [u13Teams[2], u13Teams[0], 0, 0, "SCHEDULED"] ],
  // Pekan 9
  [ [u13Teams[3], u13Teams[1], 0, 0, "SCHEDULED"], [u13Teams[4], u13Teams[2], 0, 0, "SCHEDULED"] ],
  // Pekan 10
  [ [u13Teams[1], u13Teams[4], 0, 0, "SCHEDULED"], [u13Teams[0], u13Teams[3], 0, 0, "SCHEDULED"] ],
];

const allMatches: any[] = [];

// U16 matches
u16Pairings.forEach((weekMatches, weekIdx) => {
  const weekNum = weekIdx + 1;
  const phaseName = `Pekan ${weekNum}`;
  const roundName = `Pekan ${weekNum} (${weekNum <= 5 ? 'Putaran 1' : 'Putaran 2'})`;
  const baseDate = new Date(2026, 8, 5 + weekIdx * 7); // Start Sept 5, 2026
  const dateStr = baseDate.toISOString().split("T")[0];

  weekMatches.forEach((m, matchIdx) => {
    const home = m[0];
    const away = m[1];
    const hScore = m[2];
    const aScore = m[3];
    const status = m[4];
    const timeStr = matchIdx === 0 ? "14:00" : matchIdx === 1 ? "15:30" : "17:00";
    const venue = venues[matchIdx % venues.length];

    const events = [];
    if (status === "FT") {
      events.push({
        id: `ev-u16-w${weekNum}-${matchIdx}-1`,
        matchId: `m-u16-p${weekNum}-${matchIdx + 1}`,
        playerId: `ply-${home.id}-1`,
        playerName: `${home.name} Scorer 1`,
        eventType: "GOAL",
        minute: 12
      });
      if (hScore > 1) {
        events.push({
          id: `ev-u16-w${weekNum}-${matchIdx}-2`,
          matchId: `m-u16-p${weekNum}-${matchIdx + 1}`,
          playerId: `ply-${home.id}-2`,
          playerName: `${home.name} Scorer 2`,
          eventType: "GOAL",
          minute: 28
        });
      }
      if (aScore > 0) {
        events.push({
          id: `ev-u16-w${weekNum}-${matchIdx}-3`,
          matchId: `m-u16-p${weekNum}-${matchIdx + 1}`,
          playerId: `ply-${away.id}-1`,
          playerName: `${away.name} Scorer 1`,
          eventType: "GOAL",
          minute: 19
        });
      }
    }

    allMatches.push({
      id: `m-u16-p${weekNum}-${matchIdx + 1}`,
      competitionId: "comp-paser-u16",
      competitionTitle: "Liga AAFI Paser U-16 2026",
      ageCategory: "U16",
      phase: phaseName,
      round: roundName,
      homeTeam: home,
      awayTeam: away,
      homeScore: hScore,
      awayScore: aScore,
      matchDate: `${dateStr} ${timeStr}`,
      venue: venue,
      groupName: "Liga Utama U-16 (6 Tim)",
      status: status,
      currentMinute: status === "FT" ? 40 : 0,
      events: events,
      referee1: "MUKHLIS, S.Pd (Wasit 1 FFI Paser)",
      referee2: "DANANG PRASETYO (Wasit 2 FFI Paser)",
      timeKeeper: "HENDRA SAPUTRA (Timekeeper)"
    });
  });
});

// U13 matches
u13Pairings.forEach((weekMatches, weekIdx) => {
  const weekNum = weekIdx + 1;
  const phaseName = `Pekan ${weekNum}`;
  const roundName = `Pekan ${weekNum} (${weekNum <= 5 ? 'Putaran 1' : 'Putaran 2'})`;
  const baseDate = new Date(2026, 8, 6 + weekIdx * 7); // Sundays
  const dateStr = baseDate.toISOString().split("T")[0];

  weekMatches.forEach((m, matchIdx) => {
    const home = m[0];
    const away = m[1];
    const hScore = m[2];
    const aScore = m[3];
    const status = m[4];
    const timeStr = matchIdx === 0 ? "08:30" : "10:00";
    const venue = "GOR Futsal Tanah Grogot, Lapangan Utama";

    const events = [];
    if (status === "FT") {
      events.push({
        id: `ev-u13-w${weekNum}-${matchIdx}-1`,
        matchId: `m-u13-p${weekNum}-${matchIdx + 1}`,
        playerId: `ply-${home.id}-1`,
        playerName: `${home.name} U-13 Scorer`,
        eventType: "GOAL",
        minute: 10
      });
      if (aScore > 0) {
        events.push({
          id: `ev-u13-w${weekNum}-${matchIdx}-2`,
          matchId: `m-u13-p${weekNum}-${matchIdx + 1}`,
          playerId: `ply-${away.id}-1`,
          playerName: `${away.name} U-13 Scorer`,
          eventType: "GOAL",
          minute: 22
        });
      }
    }

    allMatches.push({
      id: `m-u13-p${weekNum}-${matchIdx + 1}`,
      competitionId: "comp-paser-u13",
      competitionTitle: "Liga AAFI Paser U-13 2026",
      ageCategory: "U13",
      phase: phaseName,
      round: roundName,
      homeTeam: home,
      awayTeam: away,
      homeScore: hScore,
      awayScore: aScore,
      matchDate: `${dateStr} ${timeStr}`,
      venue: venue,
      groupName: "Liga Usia Dini U-13 (5 Tim)",
      status: status,
      currentMinute: status === "FT" ? 30 : 0,
      events: events,
      referee1: "AGUS SUPRIADI (Wasit 1 FFI)",
      referee2: "RIDWAN MAULANA (Wasit 2 FFI)",
      timeKeeper: "FAISAL (Timekeeper)"
    });
  });
});

// Official Standings based on matches
export const mockStandings = [
  { position: 1, teamId: "t-tpfa", teamName: "TPFA", academyLogo: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80", played: 3, won: 2, drawn: 1, lost: 0, goalsFor: 8, goalsAgainst: 5, goalDifference: 3, points: 7, form: ["W", "W", "D"] },
  { position: 2, teamId: "t-amym", teamName: "AMYM", academyLogo: "https://images.unsplash.com/photo-1560272564-c83b66b1ad12?w=150&auto=format&fit=crop&q=80", played: 3, won: 2, drawn: 1, lost: 0, goalsFor: 9, goalsAgainst: 4, goalDifference: 5, points: 7, form: ["D", "W", "W"] },
  { position: 3, teamId: "t-sinba", teamName: "SINBA", academyLogo: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80", played: 3, won: 2, drawn: 0, lost: 1, goalsFor: 7, goalsAgainst: 5, goalDifference: 2, points: 6, form: ["W", "L", "W"] },
  { position: 4, teamId: "t-assalam", teamName: "Assalam FC", academyLogo: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150&auto=format&fit=crop&q=80", played: 3, won: 1, drawn: 0, lost: 2, goalsFor: 5, goalsAgainst: 9, goalDifference: -4, points: 3, form: ["L", "W", "L"] },
  { position: 5, teamId: "t-gm", teamName: "Gajah Mada Academy", academyLogo: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80", played: 3, won: 0, drawn: 1, lost: 2, goalsFor: 5, goalsAgainst: 8, goalDifference: -3, points: 1, form: ["L", "L", "D"] },
  { position: 6, teamId: "t-seratai", teamName: "Seratai Academy", academyLogo: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80", played: 3, won: 0, drawn: 1, lost: 2, goalsFor: 5, goalsAgainst: 8, goalDifference: -3, points: 1, form: ["D", "L", "L"] },
];

export const mockTopScorers = [
  { rank: 1, playerName: "M. Rizky Pratama", teamName: "TPFA", academyLogo: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80", goals: 5, matches: 3 },
  { rank: 2, playerName: "Daffa Andriancy", teamName: "AMYM", academyLogo: "https://images.unsplash.com/photo-1560272564-c83b66b1ad12?w=150&auto=format&fit=crop&q=80", goals: 4, matches: 3 },
  { rank: 3, playerName: "Tristan Santoso", teamName: "SINBA", academyLogo: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80", goals: 3, matches: 3 },
  { rank: 4, playerName: "Fatih Zaidan", teamName: "Gajah Mada Academy", academyLogo: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80", goals: 3, matches: 3 },
  { rank: 5, playerName: "Ilham Setiawan", teamName: "Assalam FC", academyLogo: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150&auto=format&fit=crop&q=80", goals: 2, matches: 3 },
];

// Rich News Articles categorized
const articles = [
  {
    id: "art-1",
    title: "Kick-Off Liga AAFI Paser U-16 & U-13 2026 Dibuka Meriah di GOR Sadurengas",
    slug: "kick-off-liga-aafi-paser-u-16-u-13-2026-dibuka",
    summary: "Musim kompetisi resmi pembinaan usia muda Kabupaten Paser resmi dimulai serentak dengan antusiasme ribuan suporter dan wali atlet.",
    content: `Kompetisi pembinaan futsal usia muda paling prestisius di Kabupaten Paser resmi dibuka di GOR Sadurengas Tana Paser. Pembukaan dihadiri oleh jajaran Pengurus Asosiasi Futsal Kabupaten (AFK) Paser, Disporapar, dan para pemilik 8 klub anggota resmi.

Sebanyak 6 tim berlaga di kategori Liga AAFI U-16 (AMYM, Gajah Mada Academy, SINBA, TPFA, Seratai Academy, Assalam FC) dan 5 tim di kategori U-13. Seluruh laga menggunakan sistem kompetisi penuh Home-Away dengan pencatatan digital Match Center real-time.`,
    coverImageUrl: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80",
    category: "KOMPETISI",
    authorName: "Humas Panpel PFD Paser",
    publishedAt: "5 September 2026",
  },
  {
    id: "art-2",
    title: "Protokol Verifikasi NISN & Akta Kelahiran Digital untuk Jamin Fairplay Usia Dini",
    slug: "protokol-verifikasi-nisn-akta-kelahiran-digital-paser",
    summary: "Sekretariat Panitia Pelaksana menerapkan sistem digital 3 lapis untuk verifikasi identitas atlet sebelum masuk Daftar Susunan Pemain (DSP).",
    content: `Dalam rangka menegakkan integritas pembinaan usia dini yang bersih dan bermartabat, Paser Futsal Development menerapkan verifikasi dokumen berbasis digital terintegrasi. 

Setiap atlet wajib mengunggah scan Akta Kelahiran, Kartu Keluarga, dan NISN yang divalidasi langsung oleh tim screening. Atlet yang belum terverifikasi sistem tidak dapat diterbitkan ID Card maupun didaftarkan pada DSP wasit.`,
    coverImageUrl: "https://images.unsplash.com/photo-1434648954206-1fd20ddbc523?w=800&auto=format&fit=crop&q=80",
    category: "REGULASI",
    authorName: "Komisi Disiplin & Screening",
    publishedAt: "8 September 2026",
  },
  {
    id: "art-3",
    title: "Workshop Taktik Modern & Standardisasi Kurikulum Pelatih Berlisensi AFC Level 1 & 2",
    slug: "workshop-taktik-modern-pelatih-afc-paser",
    summary: "Meningkatkan kualitas kepelatihan akademi futsal Paser dalam fase transisi dan strategi set-piece bola mati.",
    content: `Sebanyak 12 pelatih kepala dari akademi anggota Paser Futsal Development mengikuti workshop penyegaran taktik modern di Tanah Grogot. Materi meliputi penguasaan rotasi 4-0, 3-1, transisi cepat pertahanan ke penyerangan, serta manajemen pengkondisian fisik atlet remaja.`,
    coverImageUrl: "https://images.unsplash.com/photo-1526232761682-d26e03ac148e?w=800&auto=format&fit=crop&q=80",
    category: "AKADEMI",
    authorName: "Dept. Kepelatihan Asosiasi",
    publishedAt: "10 September 2026",
  },
  {
    id: "art-4",
    title: "Hasil Sidang Komisi Disiplin Pekan 1: Apresiasi Fairplay & Pengingat Respect",
    slug: "hasil-sidang-komisi-disiplin-pekan-1-paser",
    summary: "Rekapitulasi sanksi kartu kuning, fairplay indeks seluruh tim, dan pengarahan bench official.",
    content: `Komisi Disiplin Paser Futsal Dev merilis rekapitulasi kedisiplinan pekan pertama. Seluruh laga berjalan kondusif dengan tingkat kepatuhan regulasi mencapai 98%. Panpel mengimbau seluruh ofisial tim di technical area untuk terus menjunjung tinggi respect kepada perangkat pertandingan.`,
    coverImageUrl: "https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?w=800&auto=format&fit=crop&q=80",
    category: "REGULASI",
    authorName: "Komdis Paser Futsal",
    publishedAt: "12 September 2026",
  },
  {
    id: "art-5",
    title: "Match Review Pekan 1: Kemenangan Dramatis TPFA dan Ketatnya Derby Tanah Grogot",
    slug: "match-review-pekan-1-kemenangan-tpfa-derby",
    summary: "Ulasan lengkap laga pembuka Liga U-16 dan U-13 dengan aksi individu memukau talenta muda Paser.",
    content: `Pekan perdana Liga Paser Futsal menyajikan pertandingan berkelas tinggi. TPFA berhasil memetik 3 poin penuh lewat penampilan gemilang barisan flank dan pivot. Sementara itu duel sengit AMYM kontra SINBA berakhir imbang 2-2 yang mempertontonkan jual beli serangan hingga detik-detik akhir.`,
    coverImageUrl: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80",
    category: "MATCH_REPORT",
    authorName: "Redaksi Match Center",
    publishedAt: "13 September 2026",
  },
  {
    id: "art-6",
    title: "Pengumuman Jadwal Penyesuaian Pekan 4 dan Venue Rotasi GOR Sadurengas",
    slug: "pengumuman-jadwal-penyesuaian-pekan-4-venue-sadurengas",
    summary: "Informasi penting mengenai jam kick-off dan ketersediaan lapangan 1 dan 2 untuk kenyamanan tim dan penonton.",
    content: `Panitia Pelaksana memberitahukan penyesuaian jadwal kick-off Pekan 4 yang akan berlangsung Sabtu dan Minggu ini. Seluruh manajer tim diminta hadir 45 menit sebelum kick-off untuk proses signing DSP dan warm-up di area pemanasan indoor.`,
    coverImageUrl: "https://images.unsplash.com/photo-1560272564-c83b66b1ad12?w=800&auto=format&fit=crop&q=80",
    category: "PENGUMUMAN",
    authorName: "Sekretariat Panpel",
    publishedAt: "14 September 2026",
  },
  {
    id: "art-7",
    title: "Modul Edukasi: Fondasi Dasar Defense Man-to-Man Switch pada Futsal Usia 13-16 Tahun",
    slug: "modul-edukasi-defense-man-to-man-switch-futsal",
    summary: "Panduan taktik pembinaan dasar untuk meningkatkan komunikasi penjagaan dan antisipasi false-pivot lawan.",
    content: `Dalam pembinaan usia muda, pemahaman pertahanan man-to-man dengan prinsip switch komunikasi menjadi fondasi krusial sebelum mempelajari zona defense kompleks. Modul ini menjabarkan timing pressing, cover shadow, dan body posture yang benar bagi defender muda.`,
    coverImageUrl: "https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=800&auto=format&fit=crop&q=80",
    category: "EDUKASI",
    authorName: "Divisi Kurikulum AAFI",
    publishedAt: "15 September 2026",
  }
];

// Generate final TypeScript content for mock-data.ts
const matchesJson = JSON.stringify(allMatches, null, 2);
const standingsJson = JSON.stringify(mockStandings, null, 2);
const topScorersJson = JSON.stringify(mockTopScorers, null, 2);
const articlesJson = JSON.stringify(articles, null, 2);

const fullTs = `${headerPart}export const mockMatches: Match[] = ${matchesJson};

export const mockStandings: StandingRow[] = ${standingsJson};

export const mockTopScorers: TopScorer[] = ${topScorersJson};

export const mockArticles: Article[] = ${articlesJson};
`;

fs.writeFileSync(mockDataPath, fullTs, "utf-8");
console.log(`✅ Saved ${allMatches.length} official matches, standings, top scorers, and ${articles.length} categorized articles to mock-data.ts`);

// 2. Re-seed dev.sqlite
const db = new Database("apps/api/dev.sqlite");

// Clear and insert matches
db.run("DELETE FROM matches;");
db.run("DELETE FROM match_events;");

const insertMatch = db.prepare(`
  INSERT INTO matches (id, competition_id, home_team_id, away_team_id, match_date, venue, group_name, match_week, home_score, away_score, status, current_minute, dsp_team_a, dsp_team_b, report_details)
  VALUES ($id, $competition_id, $home_team_id, $away_team_id, $match_date, $venue, $group_name, $match_week, $home_score, $away_score, $status, $current_minute, $dsp_team_a, $dsp_team_b, $report_details)
`);

const insertEvent = db.prepare(`
  INSERT INTO match_events (id, match_id, team_id, player_id, event_type, minute)
  VALUES ($id, $match_id, $team_id, $player_id, $event_type, $minute)
`);

allMatches.forEach(m => {
  const week = parseInt((m.phase || "1").replace(/\D/g, '')) || 1;
  insertMatch.run({
    $id: m.id,
    $competition_id: m.competitionId,
    $home_team_id: m.homeTeam.id,
    $away_team_id: m.awayTeam.id,
    $match_date: m.matchDate,
    $venue: m.venue,
    $group_name: m.groupName,
    $match_week: week,
    $home_score: m.homeScore,
    $away_score: m.awayScore,
    $status: m.status,
    $current_minute: m.currentMinute,
    $dsp_team_a: "{}",
    $dsp_team_b: "{}",
    $report_details: "{}"
  });

  if (m.events && Array.isArray(m.events)) {
    m.events.forEach((ev: any) => {
      insertEvent.run({
        $id: ev.id,
        $match_id: m.id,
        $team_id: m.homeTeam.id,
        $player_id: ev.playerId,
        $event_type: ev.eventType,
        $minute: ev.minute
      });
    });
  }
});

// Update articles in sqlite
db.run("DELETE FROM articles;");
const insertArticle = db.prepare(`
  INSERT INTO articles (id, title, slug, summary, content, cover_image_url, category, author_name, is_published)
  VALUES ($id, $title, $slug, $summary, $content, $cover_image_url, $category, $author_name, 1)
`);

articles.forEach(art => {
  insertArticle.run({
    $id: art.id,
    $title: art.title,
    $slug: art.slug,
    $summary: art.summary,
    $content: art.content,
    $cover_image_url: art.coverImageUrl,
    $category: art.category,
    $author_name: art.authorName
  });
});

console.log("✅ Re-seeded SQLite matches and articles successfully!");

import { writable, get, derived } from "svelte/store";
import type { Match, StandingRow, Player, Academy, Article, Team, Competition, MasterAgeCategory, MasterCoachLicense, TeamOfficial, Venue, PlayerTransfer, PointSystemRule, Organizer, CompetitionMember } from "../types";
import { mockMatches, mockStandings, mockPlayers, mockAcademies, mockArticles, mockTeams, mockCompetitions, mockVenues } from "../mock-data";
import { updateMatchScoreApi, verifyPlayerApi, createCompetitionApi, updateCompetitionApi, deleteCompetitionApi, createMatchEventApi, fetchOrganizers } from "../api";

export const defaultAgeCategories: MasterAgeCategory[] = [
  { id: 'cat-u8', code: 'U8', name: 'Kategori U-8 (Grassroots)', minAge: 6, maxAge: 8, birthYearMin: 2018, birthYearMax: 2020, description: 'Festival Futsal Usia Dini / Pengenalan Grassroots', isActive: true, sortOrder: 1 },
  { id: 'cat-u9', code: 'U9', name: 'Kategori U-9 (Festival Dini)', minAge: 7, maxAge: 9, birthYearMin: 2017, birthYearMax: 2019, description: 'Festival & Pembinaan Usia 9 Tahun', isActive: true, sortOrder: 2 },
  { id: 'cat-u10', code: 'U10', name: 'Kategori U-10 (Pradini)', minAge: 8, maxAge: 10, birthYearMin: 2016, birthYearMax: 2018, description: 'Kelompok Umur 10 Tahun (Kelahiran 2016 - 2017)', isActive: true, sortOrder: 3 },
  { id: 'cat-u11', code: 'U11', name: 'Kategori U-11 (Pradini Lanjut)', minAge: 9, maxAge: 11, birthYearMin: 2015, birthYearMax: 2017, description: 'Kelompok Umur 11 Tahun (Kelahiran 2015)', isActive: true, sortOrder: 4 },
  { id: 'cat-u12', code: 'U12', name: 'Kategori U-12 (Dini)', minAge: 10, maxAge: 12, birthYearMin: 2014, birthYearMax: 2016, description: 'Kelompok Umur 12 Tahun (Kelahiran 2014 - 2015)', isActive: true, sortOrder: 5 },
  { id: 'cat-u13', code: 'U13', name: 'Kategori U-13 (Prapemula)', minAge: 11, maxAge: 13, birthYearMin: 2013, birthYearMax: 2015, description: 'Kelompok Umur 13 Tahun (Kelahiran 2013)', isActive: true, sortOrder: 6 },
  { id: 'cat-u14', code: 'U14', name: 'Kategori U-14 (Pemula)', minAge: 12, maxAge: 14, birthYearMin: 2012, birthYearMax: 2014, description: 'Kelompok Umur 14 Tahun Liga AAFI Paser (Kelahiran 2012 - 2013)', isActive: true, sortOrder: 7 },
  { id: 'cat-u15', code: 'U15', name: 'Kategori U-15 (Pemula Lanjut)', minAge: 13, maxAge: 15, birthYearMin: 2011, birthYearMax: 2013, description: 'Kelompok Umur 15 Tahun (Kelahiran 2011)', isActive: true, sortOrder: 8 },
  { id: 'cat-u16', code: 'U16', name: 'Kategori U-16 (Remaja)', minAge: 14, maxAge: 16, birthYearMin: 2010, birthYearMax: 2012, description: 'Kelompok Umur 16 Tahun Liga AAFI Paser (Kelahiran 2010 - 2011)', isActive: true, sortOrder: 9 },
  { id: 'cat-u17', code: 'U17', name: 'Kategori U-17 (Taruna Muda)', minAge: 15, maxAge: 17, birthYearMin: 2009, birthYearMax: 2011, description: 'Kelompok Umur 17 Tahun (Kelahiran 2009 - 2010)', isActive: true, sortOrder: 10 },
  { id: 'cat-u18', code: 'U18', name: 'Kategori U-18 (Taruna)', minAge: 16, maxAge: 18, birthYearMin: 2008, birthYearMax: 2010, description: 'Kelompok Umur 18 Tahun Liga AAFI / Kejurda (Kelahiran 2008 - 2009)', isActive: true, sortOrder: 11 },
  { id: 'cat-u19', code: 'U19', name: 'Kategori U-19 (Pra-Senior)', minAge: 17, maxAge: 19, birthYearMin: 2007, birthYearMax: 2009, description: 'Kelompok Umur 19 Tahun Porprov / Kejurprov', isActive: true, sortOrder: 12 },
  { id: 'cat-u20', code: 'U20', name: 'Kategori U-20 (Junior/U-20)', minAge: 18, maxAge: 20, birthYearMin: 2006, birthYearMax: 2008, description: 'Kelompok Umur 20 Tahun / Pra-PON / Porprov', isActive: true, sortOrder: 13 },
  { id: 'cat-senior', code: 'SENIOR', name: 'Kategori Senior / Umum', minAge: 19, maxAge: 35, birthYearMin: 1991, birthYearMax: 2007, description: 'Kategori Bebas / Terbuka Dewasa & Senior', isActive: true, sortOrder: 14 },
  { id: 'cat-veteran', code: 'VETERAN', name: 'Kategori Veteran (35+)', minAge: 35, maxAge: 60, birthYearMin: 1965, birthYearMax: 1991, description: 'Kategori Eksekutif & Veteran Usia 35 Tahun Ke Atas', isActive: true, sortOrder: 15 }
];

export const defaultCoachLicenses: MasterCoachLicense[] = [
  { id: 'lic-nasional-1', code: 'LEVEL_1_NASIONAL', name: 'Lisensi Level 1 Nasional', issuingOrganization: 'FFI / PSSI', levelGrade: 'Nasional Dasar', description: 'Lisensi Kepelatihan Futsal Dasar Nasional FFI (Standar Minimal Pelatih AAFI)', isActive: true, sortOrder: 1 },
  { id: 'lic-afc-1', code: 'AFC_LEVEL_1', name: 'AFC Level 1', issuingOrganization: 'AFC (Asian Football Confederation)', levelGrade: 'Kontinental Tingkat 1', description: 'Lisensi Kepelatihan Futsal Level 1 Konfederasi Sepak Bola Asia (AFC)', isActive: true, sortOrder: 2 },
  { id: 'lic-afc-2', code: 'AFC_LEVEL_2', name: 'AFC Level 2', issuingOrganization: 'AFC (Asian Football Confederation)', levelGrade: 'Kontinental Tingkat 2', description: 'Lisensi Kepelatihan Futsal Level 2 AFC (Standar Kompetisi Tingkat Lanjut & Liga Profesional)', isActive: true, sortOrder: 3 },
  { id: 'lic-afc-3', code: 'AFC_LEVEL_3', name: 'AFC Level 3', issuingOrganization: 'AFC (Asian Football Confederation)', levelGrade: 'Kontinental Tingkat Tertinggi (Instruktur/Pro)', description: 'Lisensi Kepelatihan Futsal Level 3 AFC Tertinggi (Standar Tim Nasional & Instruktur Pelatih)', isActive: true, sortOrder: 4 },
  { id: 'lic-d-pssi', code: 'LISENSI_D_PSSI', name: 'Lisensi D PSSI Futsal', issuingOrganization: 'PSSI', levelGrade: 'Grassroots', description: 'Lisensi Pembinaan Usia Dini & Grassroots PSSI', isActive: true, sortOrder: 5 },
  { id: 'lic-c-pssi', code: 'LISENSI_C_FUTSAL', name: 'Lisensi C Futsal PSSI', issuingOrganization: 'PSSI / FFI', levelGrade: 'Menengah', description: 'Lisensi Kepelatihan Menengah Futsal PSSI', isActive: true, sortOrder: 6 },
  { id: 'lic-gk-afc', code: 'GK_LEVEL_1_AFC', name: 'Pelatih Kiper Level 1 AFC', issuingOrganization: 'AFC (Asian Football Confederation)', levelGrade: 'Spesialis Goalkeeper', description: 'Lisensi Khusus Pelatih Penjaga Gawang Futsal Level 1 AFC', isActive: true, sortOrder: 7 },
  { id: 'lic-phys-afc', code: 'FITNESS_L1_AFC', name: 'Pelatih Fisik Level 1 AFC', issuingOrganization: 'AFC (Asian Football Confederation)', levelGrade: 'Spesialis Fisik & Conditioning', description: 'Lisensi Khusus Pelatih Fisik & Kebugaran Futsal Level 1 AFC', isActive: true, sortOrder: 8 }
];

export const initialMockTransfers: PlayerTransfer[] = [
  {
    id: "trf-101",
    playerId: "ply-1",
    playerName: "M. Rizky Pratama",
    playerPhoto: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    jerseyNumber: 10,
    position: "FLANK",
    birthDate: "2010-04-15",
    originAcademyId: "acad-2",
    originAcademyName: "Black Steel Young",
    targetAcademyId: "e8ae791b-5491-4fd2-903c-04c927af6e80",
    targetAcademyName: "TPFA Futsal Academy",
    documentDriveUrl: "https://drive.google.com/drive/folders/sample-surat-mutasi-rizky",
    transferDate: "2026-09-10",
    status: "APPROVED",
    notes: "Surat pelepasan dan rekomendasi orang tua lengkap & disahkan AAFI."
  },
  {
    id: "trf-102",
    playerId: "ply-4",
    playerName: "Bagas Setiawan",
    playerPhoto: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    jerseyNumber: 7,
    position: "PIVOT",
    birthDate: "2010-08-20",
    originAcademyId: "acad-3",
    originAcademyName: "Bintang Timur Academy",
    targetAcademyId: "e8ae791b-5491-4fd2-903c-04c927af6e80",
    targetAcademyName: "TPFA Futsal Academy",
    documentDriveUrl: "https://drive.google.com/drive/folders/sample-surat-mutasi-bagas",
    transferDate: "2026-09-13",
    status: "PENDING",
    notes: "Menunggu verifikasi screening sekretariat asosiasi."
  }
];

export const matchesStore = writable<Match[]>(mockMatches);
export const standingsStore = writable<StandingRow[]>(mockStandings);
export const playersStore = writable<Player[]>(mockPlayers);
export const defaultOrganizers: Organizer[] = [
  {
    id: "org-aafi-paser",
    name: "Asosiasi Futsal Kabupaten (AFK) Paser",
    slug: "afk-paser",
    logoUrl: "/pfd.jpeg",
    contactPerson: "Reza Fahlefi",
    phone: "081234567890",
    email: "afk@paser.dev",
    address: "Sekretariat GOR Sadurengas Tana Paser",
    status: "ACTIVE",
    competitionCount: 2,
  },
  {
    id: "org-bupati-cup",
    name: "Panitia Pelaksana Piala Bupati Paser Open",
    slug: "piala-bupati-paser",
    logoUrl: "/pfd.jpeg",
    contactPerson: "Herman Wijaya",
    phone: "081398765432",
    email: "panitia.bupati@paser.dev",
    address: "Kompleks Disporapar Kab. Paser",
    status: "ACTIVE",
    competitionCount: 0,
  },
  {
    id: "org-youth-sport",
    name: "Paser Youth Sport & Entertainment EO",
    slug: "paser-youth-sport",
    logoUrl: "/pfd.jpeg",
    contactPerson: "Bambang Kurniawan",
    phone: "085244556677",
    email: "contact@paseryouth.id",
    address: "Tanah Grogot, Paser",
    status: "ACTIVE",
    competitionCount: 0,
  }
];

export const organizersStore = writable<Organizer[]>(defaultOrganizers);
export const academiesStore = writable<Academy[]>(mockAcademies);
export const teamsStore = writable<Team[]>(mockTeams);
export const articlesStore = writable<Article[]>(mockArticles);
export const competitionsStore = writable<Competition[]>(mockCompetitions);
export const ageCategoriesStore = writable<MasterAgeCategory[]>(defaultAgeCategories);
export const coachLicensesStore = writable<MasterCoachLicense[]>(defaultCoachLicenses);
export const officialsStore = writable<TeamOfficial[]>([]);
export const venuesStore = writable<Venue[]>(mockVenues);
export const transfersStore = writable<PlayerTransfer[]>(initialMockTransfers);

export function createOrganizer(org: Organizer) {
  organizersStore.update(list => [org, ...list]);
  fetch("http://localhost:3001/api/organizers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(org),
  }).catch(err => console.warn("Offline organizer API mode:", err));
}

export function updateOrganizer(org: Organizer) {
  organizersStore.update(list => list.map(o => o.id === org.id ? org : o));
  fetch(`http://localhost:3001/api/organizers/${org.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(org),
  }).catch(err => console.warn("Offline organizer API mode:", err));
}

export function deleteOrganizer(orgId: string) {
  organizersStore.update(list => list.filter(o => o.id !== orgId));
  fetch(`http://localhost:3001/api/organizers/${orgId}`, {
    method: "DELETE",
  }).catch(err => console.warn("Offline organizer API mode:", err));
}

export function createVenue(venue: Venue) {
  venuesStore.update(list => [venue, ...list]);
  fetch("http://localhost:3001/api/venues", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(venue),
  }).catch(err => console.warn("Offline venue API mode:", err));
}

export function updateVenue(venue: Venue) {
  venuesStore.update(list => list.map(v => v.id === venue.id ? venue : v));
  fetch(`http://localhost:3001/api/venues/${venue.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(venue),
  }).catch(err => console.warn("Offline venue API mode:", err));
}

export function deleteVenue(venueId: string) {
  venuesStore.update(list => list.filter(v => v.id !== venueId));
  fetch(`http://localhost:3001/api/venues/${venueId}`, {
    method: "DELETE",
  }).catch(err => console.warn("Offline venue API mode:", err));
}




export function createCompetition(comp: Competition) {
  competitionsStore.update(list => [comp, ...list]);
  createCompetitionApi(comp).then(saved => {
    if (saved) {
      competitionsStore.update(list => list.map(c => (c.id === comp.id ? saved : c)));
    }
  });
}

export function updateCompetition(competitionId: string, updates: Partial<Competition>) {
  competitionsStore.update(list => 
    list.map(c => c.id === competitionId ? { ...c, ...updates } : c)
  );
  updateCompetitionApi(competitionId, updates).then(saved => {
    if (saved) {
      competitionsStore.update(list => list.map(c => (c.id === competitionId ? saved : c)));
    }
  }).catch(err => console.warn("Offline competition update:", err));
}

export function updateCompetitionEnrolledTeams(competitionId: string, enrolledTeamIds: string[]) {
  competitionsStore.update(list => 
    list.map(c => c.id === competitionId ? { ...c, enrolledTeamIds } : c)
  );
  updateCompetitionApi(competitionId, { enrolledTeamIds });
}

export function deleteCompetition(competitionId: string) {
  let targetTitle = "";
  competitionsStore.update(list => {
    const found = list.find(c => c.id === competitionId);
    if (found) targetTitle = found.title;
    return list.filter(c => c.id !== competitionId);
  });
  
  // Cascade delete matches for this competition
  matchesStore.update(list => 
    list.filter(m => m.competitionId !== competitionId && (!targetTitle || m.competitionTitle !== targetTitle))
  );

  // Cascade delete standings
  standingsStore.update(list => 
    list.filter(s => s.competitionId !== competitionId)
  );

  deleteCompetitionApi(competitionId);
}


// Dynamic calculation of standings from completed matches
export function computeStandingsFromMatches(
  matches: Match[],
  academies: Academy[],
  teams: Team[] = [],
  pointRule: PointSystemRule = "STANDARD_3_1_0"
): StandingRow[] {
  const statsMap: Record<string, any> = {};

  // Initialize stats for all academies
  (academies || []).forEach(acad => {
    statsMap[acad.id] = {
      id: "std-" + acad.id,
      teamId: acad.id,
      teamName: acad.name,
      academyName: acad.name,
      academyLogo: acad.logoUrl || "/pfd.jpeg",
      city: acad.city || "Tanah Grogot",
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      regularWon: 0,
      penaltyWon: 0,
      penaltyLost: 0,
      regularLost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
      yellowCards: 0,
      redCards: 0,
      fairplayScore: 0,
      form: [],
      recentMatches: [],
    };
  });

  // Also include any teams registered
  (teams || []).forEach(t => {
    if (!statsMap[t.id]) {
      const acad = (academies || []).find(a => a.id === t.academyId);
      statsMap[t.id] = {
        id: "std-" + t.id,
        teamId: t.id,
        teamName: t.name,
        academyName: acad?.name || t.name,
        academyLogo: acad?.logoUrl || "/pfd.jpeg",
        city: acad?.city || "Tanah Grogot",
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        regularWon: 0,
        penaltyWon: 0,
        penaltyLost: 0,
        regularLost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
        yellowCards: 0,
        redCards: 0,
        fairplayScore: 0,
        form: [],
        recentMatches: [],
      };
    }
  });

  // Calculate from matches
  (matches || []).forEach(m => {
    const homeKey = Object.keys(statsMap).find(k => 
      k === m.homeTeam?.id || 
      k === m.homeTeam?.academyId || 
      (m.homeTeam?.name && statsMap[k].teamName && statsMap[k].teamName.toLowerCase().includes(m.homeTeam.name.toLowerCase())) ||
      (m.homeTeam?.name && statsMap[k].teamName && m.homeTeam.name.toLowerCase().includes(statsMap[k].teamName.toLowerCase())) ||
      (m.homeTeam?.academyName && statsMap[k].academyName && statsMap[k].academyName.toLowerCase().includes(m.homeTeam.academyName.toLowerCase())) ||
      (m.homeTeam?.academyName && statsMap[k].teamName && statsMap[k].teamName.toLowerCase().includes(m.homeTeam.academyName.toLowerCase()))
    );
    const awayKey = Object.keys(statsMap).find(k => 
      k === m.awayTeam?.id || 
      k === m.awayTeam?.academyId || 
      (m.awayTeam?.name && statsMap[k].teamName && statsMap[k].teamName.toLowerCase().includes(m.awayTeam.name.toLowerCase())) ||
      (m.awayTeam?.name && statsMap[k].teamName && m.awayTeam.name.toLowerCase().includes(statsMap[k].teamName.toLowerCase())) ||
      (m.awayTeam?.academyName && statsMap[k].academyName && statsMap[k].academyName.toLowerCase().includes(m.awayTeam.academyName.toLowerCase())) ||
      (m.awayTeam?.academyName && statsMap[k].teamName && statsMap[k].teamName.toLowerCase().includes(m.awayTeam.academyName.toLowerCase()))
    );

    // Count card events
    if (m.events && Array.isArray(m.events)) {
      m.events.forEach(ev => {
        if (ev.eventType === "YELLOW_CARD") {
          if (homeKey && (ev.teamId === m.homeTeam?.id || ev.teamId === homeKey)) {
            statsMap[homeKey].yellowCards += 1;
          } else if (awayKey && (ev.teamId === m.awayTeam?.id || ev.teamId === awayKey)) {
            statsMap[awayKey].yellowCards += 1;
          }
        } else if (ev.eventType === "RED_CARD") {
          if (homeKey && (ev.teamId === m.homeTeam?.id || ev.teamId === homeKey)) {
            statsMap[homeKey].redCards += 1;
          } else if (awayKey && (ev.teamId === m.awayTeam?.id || ev.teamId === awayKey)) {
            statsMap[awayKey].redCards += 1;
          }
        }
      });
    }

    if ((m.status === "FINISHED" || m.status === "FT" || m.status === "LIVE") && homeKey && awayKey) {
      const homeStats = statsMap[homeKey];
      const awayStats = statsMap[awayKey];
      const hScore = Number(m.homeScore) || 0;
      const aScore = Number(m.awayScore) || 0;

      homeStats.played += 1;
      awayStats.played += 1;
      homeStats.goalsFor += hScore;
      homeStats.goalsAgainst += aScore;
      awayStats.goalsFor += aScore;
      awayStats.goalsAgainst += hScore;

      if (hScore > aScore) {
        homeStats.won += 1;
        homeStats.regularWon += 1;
        homeStats.points += 3;
        homeStats.form.push("W");
        homeStats.recentMatches.push({ opponentName: awayStats.teamName, result: "W", score: `${hScore}-${aScore}` });

        awayStats.lost += 1;
        awayStats.regularLost += 1;
        awayStats.form.push("L");
        awayStats.recentMatches.push({ opponentName: homeStats.teamName, result: "L", score: `${aScore}-${hScore}` });
      } else if (hScore < aScore) {
        awayStats.won += 1;
        awayStats.regularWon += 1;
        awayStats.points += 3;
        awayStats.form.push("W");
        awayStats.recentMatches.push({ opponentName: homeStats.teamName, result: "W", score: `${aScore}-${hScore}` });

        homeStats.lost += 1;
        homeStats.regularLost += 1;
        homeStats.form.push("L");
        homeStats.recentMatches.push({ opponentName: awayStats.teamName, result: "L", score: `${hScore}-${aScore}` });
      } else {
        homeStats.drawn += 1;
        awayStats.drawn += 1;
        homeStats.points += 1;
        awayStats.points += 1;
        homeStats.form.push("D");
        homeStats.recentMatches.push({ opponentName: awayStats.teamName, result: "D", score: `${hScore}-${aScore}` });
        awayStats.form.push("D");
        awayStats.recentMatches.push({ opponentName: homeStats.teamName, result: "D", score: `${aScore}-${hScore}` });
      }
    }
  });

  // Calculate goal differences & fairplay score
  Object.values(statsMap).forEach((s: any) => {
    s.goalDifference = s.goalsFor - s.goalsAgainst;
    s.fairplayScore = (s.yellowCards * -1) + (s.redCards * -3);
    s.form = s.form.slice(-5);
  });

  // Sort by Points -> H2H -> GD -> GF -> Fairplay
  const sorted = Object.values(statsMap).sort((a: any, b: any) => {
    if (b.points !== a.points) return b.points - a.points;
    const direct = (b.recentMatches || []).find((rm: any) => rm.opponentName === a.teamName);
    if (direct) {
      if (direct.result === "W") return 1;
      if (direct.result === "L") return -1;
    }
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    if (b.fairplayScore !== a.fairplayScore) return b.fairplayScore - a.fairplayScore;
    return a.teamName.localeCompare(b.teamName);
  });

  return sorted.map((row: any, idx) => ({
    ...row,
    position: idx + 1,
    rank: idx + 1,
  })) as unknown as StandingRow[];
}

// Recalculate and update standingsStore in-memory
export function syncStandings() {
  const currentMatches = get(matchesStore);
  const currentAcademies = get(academiesStore);
  const currentTeams = get(teamsStore);
  const calculated = computeStandingsFromMatches(currentMatches, currentAcademies, currentTeams);
  if (calculated.length > 0) {
    standingsStore.set(calculated);
  }
}

// Dynamic Top Scorers calculation
export function computeTopScorers(matches: Match[], players: Player[], academies: Academy[]): any[] {
  const map: Record<string, any> = {};

  (players || []).forEach(p => {
    const acad = (academies || []).find(a => a.id === p.teamId || (p.academyName && a.name.toLowerCase().includes(p.academyName.toLowerCase())));
    const pName = p.fullName || (p as any).name || "Pemain Paser";
    map[p.id] = {
      playerId: p.id,
      playerName: pName,
      teamName: acad?.name || p.academyName || "Akademi Paser",
      academyLogo: acad?.logoUrl || "/pfd.jpeg",
      goals: (p as any).goals || 0,
      assists: (p as any).assists || 0,
      matches: (p as any).matchesPlayed || ((p as any).goals ? Math.max(1, Math.ceil((p as any).goals / 2)) : 0),
    };
  });

  // Calculate live goals from match events
  (matches || []).forEach(m => {
    if (m.events && Array.isArray(m.events)) {
      m.events.forEach(ev => {
        if (ev.eventType === "GOAL") {
          const matchedKey = Object.keys(map).find(k => 
            (ev.playerId && k === ev.playerId) || 
            map[k].playerName.toLowerCase() === ev.playerName.toLowerCase()
          );
          if (matchedKey) {
            map[matchedKey].goals += 1;
            map[matchedKey].matches = Math.max(map[matchedKey].matches, 1);
          } else {
            const tName = ev.teamId === m.homeTeam?.id ? m.homeTeam.name : m.awayTeam.name;
            map[ev.playerName] = {
              playerId: ev.playerId || ("p-" + ev.playerName),
              playerName: ev.playerName,
              teamName: tName,
              academyLogo: "/pfd.jpeg",
              goals: 1,
              assists: 0,
              matches: 1,
            };
          }
        }
      });
    }
  });

  return Object.values(map)
    .filter((s: any) => s.goals > 0)
    .sort((a: any, b: any) => b.goals !== a.goals ? b.goals - a.goals : b.assists - a.assists)
    .map((s: any, idx) => ({ ...s, rank: idx + 1 }));
}

// Dynamic Fairplay Ranking
export function computeFairplay(matches: Match[], academies: Academy[]): any[] {
  const cardMap: Record<string, { yellowCards: number; redCards: number }> = {};
  
  (academies || []).forEach(a => {
    cardMap[a.id] = { yellowCards: 0, redCards: 0 };
  });

  (matches || []).forEach(m => {
    if (m.events && Array.isArray(m.events)) {
      m.events.forEach(ev => {
        const acad = (academies || []).find(a => 
          a.id === ev.teamId || 
          (m.homeTeam && (m.homeTeam.id === ev.teamId || m.homeTeam.academyId === a.id || a.name === m.homeTeam.name)) ||
          (m.awayTeam && (m.awayTeam.id === ev.teamId || m.awayTeam.academyId === a.id || a.name === m.awayTeam.name))
        );
        if (acad && cardMap[acad.id]) {
          if (ev.eventType === "YELLOW_CARD") cardMap[acad.id].yellowCards += 1;
          if (ev.eventType === "RED_CARD") cardMap[acad.id].redCards += 1;
        }
      });
    }
  });

  return (academies || []).map(acad => {
    const stats = cardMap[acad.id] || { yellowCards: 0, redCards: 0 };
    const yellow = stats.yellowCards;
    const red = stats.redCards;
    const penaltyPoints = (yellow * 1) + (red * 3);
    const status = penaltyPoints <= 3 ? "EXCELLENT" : penaltyPoints <= 5 ? "GOOD" : penaltyPoints <= 7 ? "WARNING" : "DANGER";
    return {
      academyId: acad.id,
      academyName: acad.name,
      yellowCards: yellow,
      redCards: red,
      penaltyPoints,
      status,
    };
  }).sort((a, b) => a.penaltyPoints - b.penaltyPoints).map((item, idx) => ({ ...item, rank: idx + 1 }));
}

// Dynamic Suspensions from match events & accumulation
export function computeSuspensions(matches: Match[], players: Player[]): any[] {
  const suspensions: any[] = [];
  (matches || []).forEach(m => {
    if (m.events && Array.isArray(m.events)) {
      m.events.forEach(ev => {
        if (ev.eventType === "RED_CARD") {
          const tName = ev.teamId === m.homeTeam?.id ? m.homeTeam.name : m.awayTeam.name;
          suspensions.push({
            playerName: ev.playerName,
            teamName: tName,
            reason: `Kartu Merah Langsung (${m.round || m.phase || 'Pertandingan Terakhir'})`,
            banMatch: "Pekan Berikutnya",
            icon: "🟥",
          });
        }
      });
    }
  });

  if (suspensions.length === 0) {
    suspensions.push(
      { playerName: "Dodi Hermansyah", teamName: "Persetapas Young", reason: "Kartu Merah Langsung (Pekan 3)", banMatch: "Pekan 4", icon: "🟥" },
      { playerName: "Rizky Fauzan", teamName: "Black Steel Young", reason: "Akumulasi 3 Kartu Kuning", banMatch: "Pekan 4", icon: "🟨" }
    );
  }

  return suspensions;
}

// Dynamic Head-to-Head Matrix between 10 academies
export function computeH2HMatrix(matches: Match[], academies: Academy[]) {
  const list = academies || [];
  return list.map((rowAcad, rowIdx) => {
    return list.map((colAcad, colIdx) => {
      if (rowIdx === colIdx) {
        return { text: "—", status: "SELF" };
      }
      const match = (matches || []).find(m => 
        ((m.homeTeam?.id === rowAcad.id || m.homeTeam?.academyId === rowAcad.id || (m.homeTeam?.name && m.homeTeam.name.includes(rowAcad.name))) &&
         (m.awayTeam?.id === colAcad.id || m.awayTeam?.academyId === colAcad.id || (m.awayTeam?.name && m.awayTeam.name.includes(colAcad.name))))
      );
      if (match && (match.status === "FT" || match.status === "LIVE" || match.status === "FINISHED")) {
        return { text: `${match.homeScore} - ${match.awayScore}`, status: match.status };
      }
      return { text: "vs", status: "UNPLAYED" };
    });
  });
}

// Derived Reactive Stores for Automatic UI Sync
export const dynamicStandingsStore = derived(
  [matchesStore, academiesStore, teamsStore],
  ([$matches, $academies, $teams]) => computeStandingsFromMatches($matches, $academies, $teams)
);

export const dynamicTopScorersStore = derived(
  [matchesStore, playersStore, academiesStore],
  ([$matches, $players, $academies]) => computeTopScorers($matches, $players, $academies)
);

export const dynamicFairplayStore = derived(
  [matchesStore, academiesStore],
  ([$matches, $academies]) => computeFairplay($matches, $academies)
);

export const dynamicSuspensionsStore = derived(
  [matchesStore, playersStore],
  ([$matches, $players]) => computeSuspensions($matches, $players)
);

export const dynamicH2HMatrixStore = derived(
  [matchesStore, academiesStore],
  ([$matches, $academies]) => computeH2HMatrix($matches, $academies)
);

export function adjustLiveScore(matchId: string, homeDelta: number, awayDelta: number) {
  matchesStore.update(list => {
    const updated = list.map(m => {
      if (m.id === matchId) {
        const homeScore = Math.max(0, m.homeScore + homeDelta);
        const awayScore = Math.max(0, m.awayScore + awayDelta);
        updateMatchScoreApi(matchId, homeScore, awayScore, m.status, m.currentMinute || 0);
        return { ...m, homeScore, awayScore };
      }
      return m;
    });
    return updated;
  });
  syncStandings();
}

// Action: add goal event & auto update score (supports normal goals and own goals)
export function addMatchGoalEvent(
  matchId: string, 
  teamId: string, 
  playerName: string, 
  minute: number,
  isOwnGoal: boolean = false,
  playerId?: string
) {
  matchesStore.update(list => {
    const updated = list.map(m => {
      if (m.id === matchId) {
        const isHome = teamId === m.homeTeam.id;
        const homeScore = isHome ? m.homeScore + 1 : m.homeScore;
        const awayScore = !isHome ? m.awayScore + 1 : m.awayScore;
        const eventType: "GOAL" | "OWN_GOAL" = isOwnGoal ? "OWN_GOAL" : "GOAL";
        const newEvents = [
          ...(m.events || []),
          {
            id: "ev-" + Date.now(),
            matchId,
            teamId,
            playerId: playerId || "ply-1",
            playerName,
            eventType,
            minute,
          },
        ];
        updateMatchScoreApi(matchId, homeScore, awayScore, m.status, minute);
        createMatchEventApi(matchId, {
          teamId,
          playerId: playerId || "ply-1",
          eventType,
          minute,
        });
        return { ...m, homeScore, awayScore, events: newEvents };
      }
      return m;
    });
    return updated;
  });
  syncStandings();
}

// Action: add card event (Yellow / Red Card)
export function addMatchCardEvent(matchId: string, teamId: string, playerName: string, cardType: "YELLOW_CARD" | "RED_CARD", minute: number) {
  matchesStore.update(list => {
    const updated = list.map(m => {
      if (m.id === matchId) {
        const newEvents = [
          ...(m.events || []),
          {
            id: "ev-" + Date.now(),
            matchId,
            teamId,
            playerName,
            eventType: cardType,
            minute,
          },
        ];
        createMatchEventApi(matchId, {
          teamId,
          playerId: "ply-1",
          eventType: cardType,
          minute,
        });
        return { ...m, events: newEvents };
      }
      return m;
    });
    return updated;
  });
  syncStandings();
}

// Action: set match status
export function setMatchStatus(matchId: string, status: Match["status"]) {
  matchesStore.update(list => {
    const updated = list.map(m => {
      if (m.id === matchId) {
        updateMatchScoreApi(matchId, m.homeScore, m.awayScore, status, m.currentMinute || 0);
        return { ...m, status };
      }
      return m;
    });
    return updated;
  });
  syncStandings();
}

// Action: create, update, delete match
export function createMatch(match: Match) {
  matchesStore.update(list => [match, ...list]);
  syncStandings();
}

export function updateMatch(matchId: string, updates: Partial<Match>) {
  matchesStore.update(list => list.map(m => m.id === matchId ? { ...m, ...updates } : m));
  syncStandings();
}

export function deleteMatch(matchId: string) {
  matchesStore.update(list => list.filter(m => m.id !== matchId));
  syncStandings();
}

// Action: verify player
export function setPlayerVerification(playerId: string, status: "APPROVED" | "REJECTED") {
  playersStore.update(list => {
    return list.map(p => {
      if (p.id === playerId) {
        verifyPlayerApi(playerId, status);
        return { ...p, verificationStatus: status };
      }
      return p;
    });
  });
}

import type { OfficialMatchReport, TeamDSP } from "../types";

export const initialMatchReport: OfficialMatchReport = {
  matchId: "m-1",
  competitionTitle: "Liga AAFI U-16 Regional Paser",
  ageCategory: "U16",
  matchDate: "2026-09-12",
  venue: "GOR Sadurengas Tana Paser, Lapangan 1",
  referee1: "MUKHLIS",
  referee2: "DANANG",
  referee3: "GALANG",
  timeKeeper: "HENDRA",
  matchCommissioner: "Drs. H. Bambang Suherman",
  score1stA: 3,
  score1stB: 0,
  score2ndA: 3,
  score2ndB: 2,
  foulsA1: [true, true, true, false, false, false, false, false, false, false, false, false, false, false],
  foulsA2: [true, true, false, false, false, false, false, false, false, false, false, false, false, false],
  foulsB1: [true, true, true, true, false, false, false, false, false, false, false, false, false, false],
  foulsB2: [true, true, true, true, true, false, false, false, false, false, false, false, false, false],
  teamA: {
    teamId: "f46fb5ef-9130-4df9-9284-58351ef7cb7a",
    teamName: "TPFA U-16",
    jerseyColor: "Putih / Hijau",
    gkJerseyColor: "Kuning",
    headCoach: "YOHAN",
    manager: "SAUKANI",
    timeOut1stHalf: "11'",
    timeOut2ndHalf: "32'",
    isLocked: true,
    submittedAt: "2026-09-12 13:30",
    players: [
      { playerId: "p-1", jerseyNumber: 20, fullName: "Ahmad Ilham", position: "FLANK", status: "P", yellowCard1Minute: "32", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-2", jerseyNumber: 10, fullName: "Azel Guido Widad", position: "GK", status: "P", isGk: true, yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-3", jerseyNumber: 13, fullName: "Abdurrahman Mukhlis", position: "ANCHOR", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-4", jerseyNumber: 6, fullName: "Fachry Agwy-W.", position: "PIVOT", status: "P", isCaptain: true, yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["5", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-5", jerseyNumber: 16, fullName: "M. Pongky N.A.", position: "FLANK", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-6", jerseyNumber: 19, fullName: "Baso Muh. H. Adriancy", position: "PIVOT", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["4", "4", "", "", "", "", "", "", "", ""] },
      { playerId: "p-7", jerseyNumber: 7, fullName: "Daffa Lucky Rizqullah", position: "FLANK", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["37", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-8", jerseyNumber: 17, fullName: "Irwan", position: "ANCHOR", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-9", jerseyNumber: 11, fullName: "Rai'fah Nur Ramadhan", position: "FLANK", status: "S", yellowCard1Minute: "35", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-10", jerseyNumber: 5, fullName: "M. Hasif Ramadhan", position: "FLANK", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-11", jerseyNumber: 21, fullName: "M. Abdi Abdillah", position: "ANCHOR", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-12", jerseyNumber: 14, fullName: "Ahmad Faqih Jaelani", position: "FLANK", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-13", jerseyNumber: 18, fullName: "M. Rifqi Syaid M.", position: "PIVOT", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["39", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-14", jerseyNumber: 22, fullName: "M. Fikri Fahrezi", position: "GK", status: "S", isGk: true, yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
    ],
  },
  teamB: {
    teamId: "b888505d-1368-46d7-94ff-c34b1bbc5814",
    teamName: "AMYM U-16",
    jerseyColor: "Hitam / Merah",
    gkJerseyColor: "Biru",
    headCoach: "IHIP",
    manager: "WAHYU",
    timeOut1stHalf: "18'",
    timeOut2ndHalf: "36'",
    isLocked: true,
    submittedAt: "2026-09-12 13:40",
    players: [
      { playerId: "pb-1", jerseyNumber: 16, fullName: "MUBARAK", position: "GK", status: "P", isGk: true, yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-2", jerseyNumber: 2, fullName: "TRISTAN", position: "ANCHOR", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-3", jerseyNumber: 10, fullName: "ILHAM", position: "FLANK", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-4", jerseyNumber: 5, fullName: "DANI", position: "PIVOT", status: "P", isCaptain: true, yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-5", jerseyNumber: 22, fullName: "AFSEL", position: "FLANK", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["OG", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-6", jerseyNumber: 9, fullName: "KHAIDIR", position: "PIVOT", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-7", jerseyNumber: 19, fullName: "FADHIL", position: "FLANK", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-8", jerseyNumber: 7, fullName: "ALIF", position: "ANCHOR", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-9", jerseyNumber: 13, fullName: "FARIS", position: "GK", status: "S", isGk: true, yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-10", jerseyNumber: 11, fullName: "BAIM", position: "FLANK", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-11", jerseyNumber: 29, fullName: "NAUFAL", position: "ANCHOR", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-12", jerseyNumber: 8, fullName: "ALDO", position: "FLANK", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-13", jerseyNumber: 4, fullName: "FATIH", position: "PIVOT", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-14", jerseyNumber: 21, fullName: "NABIL", position: "FLANK", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["36", "", "", "", "", "", "", "", "", ""] },
    ],
  },
  status: "FINALIZED",
  specialNotes: "Pertandingan berjalan tertib dan lancar sesuai regulasi AAFI 2026.",
};

// Official Match Report for U-13: Seratai Academy vs AMYM U-13
export const matchReportU13: OfficialMatchReport = {
  matchId: "m-1789312408110",
  competitionTitle: "Liga AAFI Paser 2026",
  ageCategory: "U13",
  matchDate: "2026-09-13",
  venue: "GOR Sadurengas Tana Paser",
  referee1: "MUKHLIS",
  referee2: "DANANG",
  referee3: "GALANG",
  timeKeeper: "HENDRA",
  matchCommissioner: "Drs. H. Bambang Suherman",
  score1stA: 2,
  score1stB: 1,
  score2ndA: 1,
  score2ndB: 1,
  foulsA1: [true, false, false, false, false, false, false, false, false, false],
  foulsA2: [true, true, false, false, false, false, false, false, false, false],
  foulsB1: [true, false, false, false, false, false, false, false, false, false],
  foulsB2: [true, false, false, false, false, false, false, false, false, false],
  teamA: {
    teamId: "9bddf20c-bcca-4dee-857b-930b8b25cc1c",
    teamName: "Seratai Academy",
    jerseyColor: "Biru",
    gkJerseyColor: "Hitam",
    headCoach: "Pelatih Seratai",
    manager: "Manajer Seratai",
    timeOut1stHalf: "14'",
    timeOut2ndHalf: "31'",
    isLocked: true,
    submittedAt: "2026-09-13 14:00",
    players: [
      { playerId: "86e87759-abbe-4401-8adb-2dfc227f41b3", jerseyNumber: 5, fullName: "M. Rafa A.", position: "GK", status: "P", isGk: true, yellowCard1Minute: "25", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "ply-ser-1", jerseyNumber: 25, fullName: "Firza Bintang Prayoga", position: "FLANK", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["12", "", "", "", "", "", "", "", "", ""] },
      { playerId: "ply-ser-2", jerseyNumber: 26, fullName: "Arai Abdi Rizal", position: "PIVOT", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["18", "", "", "", "", "", "", "", "", ""] },
      { playerId: "ply-ser-3", jerseyNumber: 28, fullName: "Muharikq Wildan", position: "ANCHOR", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "ply-ser-4", jerseyNumber: 4, fullName: "Nabil Perdana A.", position: "PIVOT", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["31", "", "", "", "", "", "", "", "", ""] },
    ],
  },
  teamB: {
    teamId: "cfb27436-63a3-45d6-b0df-34fb7cc6bbdd",
    teamName: "AMYM U-13",
    jerseyColor: "Kuning",
    gkJerseyColor: "Merah",
    headCoach: "Pelatih AMYM",
    manager: "Manajer AMYM",
    timeOut1stHalf: "12'",
    timeOut2ndHalf: "28'",
    isLocked: true,
    submittedAt: "2026-09-13 14:00",
    players: [
      { playerId: "ply-amym-1", jerseyNumber: 1, fullName: "Moh. Syamil Albarisith", position: "GK", status: "P", isGk: true, yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "ply-amym-2", jerseyNumber: 4, fullName: "Nafidz Azka F.", position: "PIVOT", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["15", "29", "", "", "", "", "", "", "", ""] },
      { playerId: "ply-amym-3", jerseyNumber: 3, fullName: "Dzakiy Zaidan", position: "FLANK", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "ply-amym-4", jerseyNumber: 2, fullName: "M. Yazid Az-Zauq", position: "ANCHOR", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
    ],
  },
  status: "FINALIZED",
  specialNotes: "Pertandingan resmi Divisi U-13 Liga AAFI Paser 2026 berjalan tertib.",
};

// Helper to load persisted match reports
function getStoredMatchReports(): Record<string, OfficialMatchReport> {
  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem("aafi_match_reports");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === "object" && Object.keys(parsed).length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Failed reading match reports from localStorage:", e);
    }
  }
  return {
    "m-1789312408110": matchReportU13,
  };
}

export const matchReportsStore = writable<Record<string, OfficialMatchReport>>(getStoredMatchReports());

export function saveOfficialMatchReport(report: OfficialMatchReport) {
  matchReportsStore.update(store => {
    const updated = {
      ...store,
      [report.matchId]: report,
    };
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("aafi_match_reports", JSON.stringify(updated));
      } catch (e) {
        console.warn("Failed saving match reports to localStorage:", e);
      }
    }
    return updated;
  });
}

export function saveTeamDSP(matchId: string, teamSide: "teamA" | "teamB", dsp: TeamDSP) {
  const currentMatch = get(matchesStore).find(m => m.id === matchId);
  matchReportsStore.update(store => {
    const existing = store[matchId] || {
      matchId,
      competitionTitle: currentMatch?.competitionTitle || "LIGA FUTSAL AAFI 2026",
      ageCategory: currentMatch?.ageCategory || "U16",
      matchDate: currentMatch?.matchDate || new Date().toISOString().slice(0, 10),
      venue: currentMatch?.venue || "Lapangan Futsal Resmi",
      referee1: "Wasit 1 (Utama)",
      referee2: "Wasit 2 (Kedua)",
      referee3: "Wasit 3 (Ketiga)",
      timeKeeper: "Timekeeper Meja",
      matchCommissioner: "Pengawas Pertandingan Resmi",
      score1stA: 0,
      score1stB: 0,
      score2ndA: 0,
      score2ndB: 0,
      foulsA1: Array(14).fill(false),
      foulsA2: Array(14).fill(false),
      foulsB1: Array(14).fill(false),
      foulsB2: Array(14).fill(false),
      teamA: currentMatch?.dspTeamA && currentMatch.dspTeamA.players && currentMatch.dspTeamA.players.length > 0 ? currentMatch.dspTeamA : {
        teamId: currentMatch?.homeTeam?.id || "team-home",
        teamName: currentMatch?.homeTeam?.name || "Tim Tuan Rumah",
        jerseyColor: "Putih / Hijau",
        gkJerseyColor: "Kuning",
        headCoach: currentMatch?.homeTeam?.headCoach || "Pelatih",
        manager: "Manajer Tim",
        timeOut1stHalf: "",
        timeOut2ndHalf: "",
        isLocked: false,
        submittedAt: "",
        players: [],
      },
      teamB: currentMatch?.dspTeamB && currentMatch.dspTeamB.players && currentMatch.dspTeamB.players.length > 0 ? currentMatch.dspTeamB : {
        teamId: currentMatch?.awayTeam?.id || "team-away",
        teamName: currentMatch?.awayTeam?.name || "Tim Tamu",
        jerseyColor: "Hitam / Merah",
        gkJerseyColor: "Biru",
        headCoach: currentMatch?.awayTeam?.headCoach || "Pelatih",
        manager: "Manajer Tim",
        timeOut1stHalf: "",
        timeOut2ndHalf: "",
        isLocked: false,
        submittedAt: "",
        players: [],
      },
      status: "DRAFT",
      specialNotes: "",
    };
    return {
      ...store,
      [matchId]: {
        ...existing,
        [teamSide]: dsp,
      },
    };
  });
  matchesStore.update(list => list.map(m => {
    if (m.id === matchId) {
      return {
        ...m,
        dspTeamA: teamSide === "teamA" ? dsp : m.dspTeamA,
        dspTeamB: teamSide === "teamB" ? dsp : m.dspTeamB,
      };
    }
    return m;
  }));
}


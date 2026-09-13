import { writable } from "svelte/store";
import type { Match, StandingRow, Player, Academy, Article, Team, Competition, MasterAgeCategory, MasterCoachLicense, TeamOfficial, Venue } from "../types";
import { mockMatches, mockStandings, mockPlayers, mockAcademies, mockArticles, mockTeams, mockCompetitions, mockVenues } from "../mock-data";
import { updateMatchScoreApi, verifyPlayerApi, createCompetitionApi, updateCompetitionApi, deleteCompetitionApi, createMatchEventApi } from "../api";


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

export const matchesStore = writable<Match[]>(mockMatches);
export const standingsStore = writable<StandingRow[]>(mockStandings);
export const playersStore = writable<Player[]>(mockPlayers);
export const academiesStore = writable<Academy[]>(mockAcademies);
export const teamsStore = writable<Team[]>(mockTeams);
export const articlesStore = writable<Article[]>(mockArticles);
export const competitionsStore = writable<Competition[]>(mockCompetitions);
export const ageCategoriesStore = writable<MasterAgeCategory[]>(defaultAgeCategories);
export const coachLicensesStore = writable<MasterCoachLicense[]>(defaultCoachLicenses);
export const officialsStore = writable<TeamOfficial[]>([]);
export const venuesStore = writable<Venue[]>(mockVenues);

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

export function updateCompetitionEnrolledTeams(competitionId: string, enrolledTeamIds: string[]) {
  competitionsStore.update(list => 
    list.map(c => c.id === competitionId ? { ...c, enrolledTeamIds } : c)
  );
  updateCompetitionApi(competitionId, { enrolledTeamIds });
}

export function deleteCompetition(competitionId: string) {
  competitionsStore.update(list => list.filter(c => c.id !== competitionId));
  deleteCompetitionApi(competitionId);
}


// Action: adjust live match score & auto-calculate standings
export function adjustLiveScore(matchId: string, homeDelta: number, awayDelta: number) {
  matchesStore.update(list => {
    return list.map(m => {
      if (m.id === matchId) {
        const homeScore = Math.max(0, m.homeScore + homeDelta);
        const awayScore = Math.max(0, m.awayScore + awayDelta);
        updateMatchScoreApi(matchId, homeScore, awayScore, m.status, m.currentMinute || 0);
        return { ...m, homeScore, awayScore };
      }
      return m;
    });
  });
}

// Action: add goal event & auto update score
export function addMatchGoalEvent(matchId: string, teamId: string, playerName: string, minute: number) {
  matchesStore.update(list => {
    return list.map(m => {
      if (m.id === matchId) {
        const isHome = teamId === m.homeTeam.id;
        const homeScore = isHome ? m.homeScore + 1 : m.homeScore;
        const awayScore = !isHome ? m.awayScore + 1 : m.awayScore;
        const newEvents = [
          ...(m.events || []),
          {
            id: "ev-" + Date.now(),
            matchId,
            teamId,
            playerName,
            eventType: "GOAL" as const,
            minute,
          },
        ];
        updateMatchScoreApi(matchId, homeScore, awayScore, m.status, minute);
        createMatchEventApi(matchId, {
          teamId,
          playerId: "ply-1",
          eventType: "GOAL",
          minute,
        });
        return { ...m, homeScore, awayScore, events: newEvents };
      }
      return m;
    });
  });
}

// Action: add card event (Yellow / Red Card)
export function addMatchCardEvent(matchId: string, teamId: string, playerName: string, cardType: "YELLOW_CARD" | "RED_CARD", minute: number) {
  matchesStore.update(list => {
    return list.map(m => {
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
  });
}

// Action: set match status
export function setMatchStatus(matchId: string, status: Match["status"]) {
  matchesStore.update(list => {
    return list.map(m => {
      if (m.id === matchId) {
        updateMatchScoreApi(matchId, m.homeScore, m.awayScore, status, m.currentMinute || 0);
        return { ...m, status };
      }
      return m;
    });
  });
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
  competitionTitle: "LIGA AAFI U-16 CHAMPIONSHIP 2026",
  ageCategory: "U16",
  matchDate: "2026-09-12",
  venue: "GOR Futsal Pasar Minggu, Lapangan 1",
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
    teamId: "team-1",
    teamName: "TPFA (Vamos Academy)",
    jerseyColor: "Putih / Hijau",
    gkJerseyColor: "Kuning",
    headCoach: "YOHAN",
    manager: "SAUKANI",
    timeOut1stHalf: "11'",
    timeOut2ndHalf: "32'",
    isLocked: true,
    submittedAt: "2026-09-12 13:30",
    players: [
      { playerId: "p-1", jerseyNumber: 11, fullName: "ILHAM", position: "FLANK", status: "P", yellowCard1Minute: "32", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-2", jerseyNumber: 15, fullName: "AZEL", position: "GK", status: "P", isGk: true, yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-3", jerseyNumber: 2, fullName: "MUKLIS", position: "ANCHOR", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-4", jerseyNumber: 8, fullName: "FAHRI", position: "PIVOT", status: "P", isCaptain: true, yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["5", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-5", jerseyNumber: 38, fullName: "PONGKY", position: "FLANK", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-6", jerseyNumber: 10, fullName: "BASO", position: "PIVOT", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["4", "4", "", "", "", "", "", "", "", ""] },
      { playerId: "p-7", jerseyNumber: 7, fullName: "OZEN", position: "FLANK", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["37", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-8", jerseyNumber: 21, fullName: "IRWAN", position: "ANCHOR", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-9", jerseyNumber: 9, fullName: "RAFAH", position: "FLANK", status: "S", yellowCard1Minute: "35", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-10", jerseyNumber: 13, fullName: "RAFA", position: "PIVOT", status: "S", yellowCard1Minute: "25", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-11", jerseyNumber: 6, fullName: "ABDI", position: "ANCHOR", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-12", jerseyNumber: 18, fullName: "FAQIH", position: "FLANK", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-13", jerseyNumber: 17, fullName: "RIFKI", position: "PIVOT", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["39", "", "", "", "", "", "", "", "", ""] },
      { playerId: "p-14", jerseyNumber: 16, fullName: "FIKRI", position: "GK", status: "S", isGk: true, yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
    ],
  },
  teamB: {
    teamId: "team-2",
    teamName: "AMYM (Black Steel)",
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
      { playerId: "pb-6", jerseyNumber: 7, fullName: "ALDY", position: "PIVOT", status: "P", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["21", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-7", jerseyNumber: 20, fullName: "ALFARIZI", position: "ANCHOR", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-8", jerseyNumber: 18, fullName: "HADI", position: "FLANK", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
      { playerId: "pb-9", jerseyNumber: 13, fullName: "RISKI ADITIA", position: "PIVOT", status: "S", yellowCard1Minute: "", yellowCard2Minute: "", redCardMinute: "", goals: ["", "", "", "", "", "", "", "", "", ""] },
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

export const matchReportsStore = writable<Record<string, OfficialMatchReport>>({
  "m-1": initialMatchReport,
});

export function saveOfficialMatchReport(report: OfficialMatchReport) {
  matchReportsStore.update(store => ({
    ...store,
    [report.matchId]: report,
  }));
}

export function saveTeamDSP(matchId: string, teamSide: "teamA" | "teamB", dsp: TeamDSP) {
  matchReportsStore.update(store => {
    const existing = store[matchId] || { ...initialMatchReport, matchId };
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


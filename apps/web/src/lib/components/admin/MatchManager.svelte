<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import type { Match, DSPPlayer, MatchEvent, TeamDSP } from "../../types";
  import { 
    adjustLiveScore, 
    addMatchGoalEvent, 
    addMatchCardEvent, 
    setMatchStatus, 
    matchReportsStore, 
    competitionsStore, 
    saveOfficialMatchReport, 
    academiesStore, 
    playersStore, 
    matchesStore
  } from "../../stores/futsal";
  import { validatePlayerAge } from "../../age-validator";
  import { updateMatchScoreApi } from "../../api";
  import MatchReportModal from "./MatchReportModal.svelte";

  export let matches: Match[] = [];

  // Active Main Tab: Input Laga Aktif (Belum Selesai) vs Arsip Laga Selesai (FT)
  let activeTab: "INPUT_ACTIVE" | "ARCHIVE_FINISHED" = "INPUT_ACTIVE";

  // Filter lists
  $: unfinishedMatches = matches.filter(m => m.status !== "FT" && m.status !== "COMPLETED");
  $: finishedMatches = matches.filter(m => m.status === "FT" || m.status === "COMPLETED");

  // Selected Match ID (default to first unfinished match, or first match available)
  let selectedMatchId = "";
  $: if (!selectedMatchId && unfinishedMatches.length > 0) {
    selectedMatchId = unfinishedMatches[0].id;
  } else if (!selectedMatchId && matches.length > 0) {
    selectedMatchId = matches[0].id;
  }

  $: selectedMatch = matches.find(m => m.id === selectedMatchId) || unfinishedMatches[0] || matches[0];

  let showOfficialReportModal = false;
  let saveNotification = "";

  // Custom Match Selector Modal State
  let isMatchPickerModalOpen = false;
  let matchPickerSearch = "";
  let matchPickerFilter: "ALL" | "LIVE" | "SCHEDULED" = "ALL";

  $: filteredUnfinishedMatches = unfinishedMatches.filter(m => {
    const q = matchPickerSearch.toLowerCase().trim();
    const matchText = !q || 
      m.homeTeam.name.toLowerCase().includes(q) || 
      m.awayTeam.name.toLowerCase().includes(q) || 
      m.venue.toLowerCase().includes(q) || 
      m.competitionTitle.toLowerCase().includes(q);
    const matchStatus = matchPickerFilter === "ALL" || m.status === matchPickerFilter;
    return matchText && matchStatus;
  });

  // Direct Scores & Fouls State
  let score1stA = 0;
  let score1stB = 0;
  let score2ndA = 0;
  let score2ndB = 0;
  let foulsA1 = 0;
  let foulsA2 = 0;
  let foulsB1 = 0;
  let foulsB2 = 0;

  // Calculated totals
  $: totalScoreA = Number(score1stA || 0) + Number(score2ndA || 0);
  $: totalScoreB = Number(score1stB || 0) + Number(score2ndB || 0);
  $: totalFoulsA = Number(foulsA1 || 0) + Number(foulsA2 || 0);
  $: totalFoulsB = Number(foulsB1 || 0) + Number(foulsB2 || 0);

  let currentLoadedMatchId = "";

  // Auto-sync when selected match changes
  $: if (selectedMatch && selectedMatch.id !== currentLoadedMatchId) {
    currentLoadedMatchId = selectedMatch.id;
    const report = $matchReportsStore[selectedMatch.id];
    
    // Check if match has goal events recorded (Single Source of Truth)
    const goalEvents = (selectedMatch.events || []).filter(e => e.eventType === "GOAL" || e.eventType === "OWN_GOAL");
    if (goalEvents.length > 0) {
      let s1A = 0, s2A = 0, s1B = 0, s2B = 0;
      for (const g of goalEvents) {
        const isHome = g.teamId === selectedMatch.homeTeam.id;
        const min = Number(g.minute) || 1;
        if (isHome) {
          if (min <= 20) s1A++;
          else s2A++;
        } else {
          if (min <= 20) s1B++;
          else s2B++;
        }
      }
      score1stA = s1A;
      score2ndA = s2A;
      score1stB = s1B;
      score2ndB = s2B;
    } else if (report) {
      score1stA = typeof report.score1stA === "number" ? report.score1stA : Math.floor(selectedMatch.homeScore / 2);
      score1stB = typeof report.score1stB === "number" ? report.score1stB : Math.floor(selectedMatch.awayScore / 2);
      score2ndA = typeof report.score2ndA === "number" ? report.score2ndA : (selectedMatch.homeScore - score1stA);
      score2ndB = typeof report.score2ndB === "number" ? report.score2ndB : (selectedMatch.awayScore - score1stB);
    } else {
      score1stA = Math.floor(selectedMatch.homeScore / 2);
      score1stB = Math.floor(selectedMatch.awayScore / 2);
      score2ndA = selectedMatch.homeScore - score1stA;
      score2ndB = selectedMatch.awayScore - score1stB;
    }

    if (report) {
      foulsA1 = Array.isArray(report.foulsA1) ? report.foulsA1.filter(Boolean).length : (typeof report.foulsA1 === "number" ? report.foulsA1 : 0);
      foulsA2 = Array.isArray(report.foulsA2) ? report.foulsA2.filter(Boolean).length : (typeof report.foulsA2 === "number" ? report.foulsA2 : 0);
      foulsB1 = Array.isArray(report.foulsB1) ? report.foulsB1.filter(Boolean).length : (typeof report.foulsB1 === "number" ? report.foulsB1 : 0);
      foulsB2 = Array.isArray(report.foulsB2) ? report.foulsB2.filter(Boolean).length : (typeof report.foulsB2 === "number" ? report.foulsB2 : 0);
    } else {
      foulsA1 = 0;
      foulsA2 = 0;
      foulsB1 = 0;
      foulsB2 = 0;
    }

    // Reset event logger inputs
    selectedGoalPlayer = null;
    goalCustomName = "";
    isOwnGoal = false;
    selectedYellowPlayer = null;
    yellowCustomName = "";
    selectedRedPlayer = null;
    redCustomName = "";
  }


  function matchClubName(name1?: string, name2?: string): boolean {
    if (!name1 || !name2) return false;
    const n1 = name1.toLowerCase().trim();
    const n2 = name2.toLowerCase().trim();
    if (n1 === n2 || n1.includes(n2) || n2.includes(n1)) return true;

    const getCoreWords = (str: string) => 
      str.toLowerCase()
        .replace(/[()]/g, ' ')
        .replace(/u-?\d+/g, ' ')
        .replace(/\b(academy|futsal|fc|juniors|young|stars|group|official)\b/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(w => w.length >= 3);

    const words1 = getCoreWords(name1);
    const words2 = getCoreWords(name2);

    return words1.some(w1 => words2.some(w2 => w1.includes(w2) || w2.includes(w1)));
  }

  function isMatchingClub(dspTeam: TeamDSP | undefined | null, targetTeam: { id?: string, name?: string } | undefined | null): boolean {
    if (!dspTeam || !targetTeam) return false;
    if (dspTeam.teamId && targetTeam.id && dspTeam.teamId === targetTeam.id) return true;
    if (dspTeam.teamName && targetTeam.name && matchClubName(dspTeam.teamName, targetTeam.name)) return true;
    return false;
  }

  // Robust Roster Generator (Guarantees 12+ real or properly named squad players)
  function getTeamRoster(teamId?: string, teamName?: string, currentDspPlayers?: DSPPlayer[], matchCat?: string): DSPPlayer[] {
    if (currentDspPlayers && currentDspPlayers.length > 0) {
      return currentDspPlayers;
    }
    const shortName = teamName ? teamName.split(" ")[0] : "Tim";
    
    const matched = $playersStore.filter(p => {
      const isClub = (teamId && p.teamId === teamId) || (p.teamName && matchClubName(p.teamName, teamName));
      if (!isClub) return false;
      if (matchCat && p.birthDate) {
        return validatePlayerAge(p.birthDate, matchCat).eligible;
      }
      return true;
    });

    if (matched.length > 0) {
      return matched.slice(0, 14).map((p, idx): DSPPlayer => ({
        playerId: p.id,
        jerseyNumber: p.jerseyNumber || (idx + 1),
        fullName: p.fullName,
        position: p.position || (idx === 0 ? "GK" : idx === 1 ? "ANCHOR" : idx < 4 ? "FLANK" : "PIVOT"),
        status: idx < 5 ? "P" : "S",
        isCaptain: idx === 0,
        isGk: p.position === "GK" || idx === 0,
        yellowCard1Minute: "",
        yellowCard2Minute: "",
        redCardMinute: "",
        goals: ["", "", "", "", "", "", "", "", "", ""],
      }));
    }

    // Default squad template specific to this team
    const squadNames = [
      "Aris Munandar", "Fajar Pratama", "Andi Saputra", "Kevin Sanjaya", 
      "Dimas Anggara", "Ilham Ramadhan", "Bayu Pradana", "Tegar Perkasa", 
      "Satria Pratama", "Rizky Firmansyah", "Alif Hidayat", "Dwiki Kurniawan"
    ];
    const defaultPositions: ("GK" | "ANCHOR" | "FLANK" | "PIVOT")[] = [
      "GK", "ANCHOR", "FLANK", "PIVOT", 
      "GK", "ANCHOR", "FLANK", "PIVOT", 
      "FLANK", "ANCHOR", "PIVOT", "FLANK"
    ];

    return squadNames.map((name, i): DSPPlayer => ({
      playerId: `p-${teamId || 'team'}-${i + 1}`,
      jerseyNumber: i === 0 ? 1 : i + 1,
      fullName: `${name} (${shortName})`,
      position: defaultPositions[i] || "FLANK",
      status: i < 5 ? "P" : "S",
      isCaptain: i === 0,
      isGk: i === 0,
      yellowCard1Minute: "",
      yellowCard2Minute: "",
      redCardMinute: "",
      goals: ["", "", "", "", "", "", "", "", "", ""],
    }));
  }

  $: currentReport = selectedMatch ? $matchReportsStore[selectedMatch.id] : null;
  $: selectedMatchCat = selectedMatch?.ageCategory || "U16";
  $: homeDspValid = isMatchingClub(currentReport?.teamA, selectedMatch?.homeTeam);
  $: awayDspValid = isMatchingClub(currentReport?.teamB, selectedMatch?.awayTeam);
  $: matchHomeDspValid = isMatchingClub(selectedMatch?.dspTeamA, selectedMatch?.homeTeam);
  $: matchAwayDspValid = isMatchingClub(selectedMatch?.dspTeamB, selectedMatch?.awayTeam);
  $: homePlayers = getTeamRoster(
    selectedMatch?.homeTeam?.id, 
    selectedMatch?.homeTeam?.name, 
    homeDspValid ? currentReport?.teamA?.players : (matchHomeDspValid ? selectedMatch?.dspTeamA?.players : undefined),
    selectedMatchCat
  );
  $: awayPlayers = getTeamRoster(
    selectedMatch?.awayTeam?.id, 
    selectedMatch?.awayTeam?.name, 
    awayDspValid ? currentReport?.teamB?.players : (matchAwayDspValid ? selectedMatch?.dspTeamB?.players : undefined),
    selectedMatchCat
  );

  // ================= DEDICATED SEARCHABLE PLAYER SELECTOR MODAL =================
  let activePlayerPicker: {
    target: "GOAL" | "YELLOW_CARD" | "RED_CARD";
    teamSide: "home" | "away";
  } | null = null;

  let playerPickerSearchQuery = "";

  function openPlayerPicker(target: "GOAL" | "YELLOW_CARD" | "RED_CARD", teamSide: "home" | "away") {
    activePlayerPicker = { target, teamSide };
    playerPickerSearchQuery = "";
  }

  function closePlayerPicker() {
    activePlayerPicker = null;
    playerPickerSearchQuery = "";
  }

  $: pickerTeamName = activePlayerPicker 
    ? (activePlayerPicker.teamSide === "home" ? selectedMatch?.homeTeam.name : selectedMatch?.awayTeam.name)
    : "";

  $: pickerPlayers = activePlayerPicker
    ? (activePlayerPicker.teamSide === "home" ? homePlayers : awayPlayers)
    : [];

  $: filteredPickerPlayers = pickerPlayers.filter(p => {
    const q = playerPickerSearchQuery.toLowerCase().trim();
    return !q || p.fullName.toLowerCase().includes(q) || String(p.jerseyNumber).includes(q);
  });

  function handleSelectPlayerFromPicker(p: DSPPlayer) {
    if (!activePlayerPicker) return;
    if (activePlayerPicker.target === "GOAL") {
      selectedGoalPlayer = p;
      goalCustomName = "";
    } else if (activePlayerPicker.target === "YELLOW_CARD") {
      selectedYellowPlayer = p;
      yellowCustomName = "";
    } else if (activePlayerPicker.target === "RED_CARD") {
      selectedRedPlayer = p;
      redCustomName = "";
    }
    closePlayerPicker();
  }

  function handleSelectCustomNameFromPicker(name: string) {
    if (!activePlayerPicker) return;
    if (activePlayerPicker.target === "GOAL") {
      selectedGoalPlayer = null;
      goalCustomName = name;
    } else if (activePlayerPicker.target === "YELLOW_CARD") {
      selectedYellowPlayer = null;
      yellowCustomName = name;
    } else if (activePlayerPicker.target === "RED_CARD") {
      selectedRedPlayer = null;
      redCustomName = name;
    }
    closePlayerPicker();
  }

  // ================= 1. GOAL LOGGER FORM STATE =================
  let goalTeamSide: "home" | "away" = "home";
  let isOwnGoal: boolean = false;
  let selectedGoalPlayer: DSPPlayer | null = null;
  let goalCustomName = "";
  let goalMinute: number = 1;

  function handleAddGoal() {
    if (!selectedMatch) return;
    const isHome = goalTeamSide === "home";
    const beneficiaryTeamId = isHome ? selectedMatch.homeTeam.id : selectedMatch.awayTeam.id;
    const beneficiaryTeamName = isHome ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name;
    const oppositeTeamName = isHome ? selectedMatch.awayTeam.name : selectedMatch.homeTeam.name;

    let playerName = "";
    if (isOwnGoal) {
      const baseName = selectedGoalPlayer 
        ? `#${selectedGoalPlayer.jerseyNumber} ${selectedGoalPlayer.fullName}` 
        : (goalCustomName.trim() || `Pemain ${oppositeTeamName}`);
      playerName = `${baseName} (OG)`;
    } else {
      playerName = selectedGoalPlayer 
        ? `#${selectedGoalPlayer.jerseyNumber} ${selectedGoalPlayer.fullName}` 
        : (goalCustomName.trim() || `Pemain ${beneficiaryTeamName}`);
    }

    if (!selectedMatch.events) selectedMatch.events = [];
    selectedMatch.events = [
      ...selectedMatch.events,
      {
        id: "ev-" + Date.now(),
        matchId: selectedMatch.id,
        teamId: beneficiaryTeamId,
        playerId: selectedGoalPlayer ? selectedGoalPlayer.playerId : undefined,
        playerName,
        eventType: isOwnGoal ? "OWN_GOAL" : "GOAL",
        minute: Number(goalMinute) || 1,
      }
    ];

    // Otomatis sinkronkan skor babak
    if (isHome) {
      if (goalMinute <= 20) score1stA += 1;
      else score2ndA += 1;
    } else {
      if (goalMinute <= 20) score1stB += 1;
      else score2ndB += 1;
    }

    selectedGoalPlayer = null;
    goalCustomName = "";
    isOwnGoal = false;
    syncMatchStore();
  }

  // ================= ONE-TAP QUICK GOAL POPUP (HIGH SPEED) =================
  let showQuickGoalModal = false;
  let quickGoalTeamSide: "home" | "away" = "home";
  let quickGoalHalf: 1 | 2 = 1;
  let quickGoalMinute: number = 1;

  function openQuickGoalModal(side: "home" | "away", half: 1 | 2) {
    quickGoalTeamSide = side;
    quickGoalHalf = half;
    
    if (timerRunning && timerSeconds < 1200) {
      const elapsed = 1200 - timerSeconds;
      const curMin = Math.floor(elapsed / 60) + (half === 2 ? 20 : 0);
      quickGoalMinute = Math.max(1, Math.min(40, curMin));
    } else {
      quickGoalMinute = half === 1 ? 10 : 25;
    }
    
    showQuickGoalModal = true;
  }

  function handleRecordQuickGoal(player: DSPPlayer | null, isOg: boolean = false, isScoreOnly: boolean = false) {
    if (!selectedMatch) return;
    const isHome = quickGoalTeamSide === "home";
    const targetTeam = isHome ? selectedMatch.homeTeam : selectedMatch.awayTeam;
    const oppositeTeam = isHome ? selectedMatch.awayTeam : selectedMatch.homeTeam;
    const beneficiaryTeamId = targetTeam.id;

    let playerName = "";
    let playerId: string | undefined = undefined;

    if (isScoreOnly) {
      playerName = `Pemain ${targetTeam.name}`;
    } else if (isOg) {
      playerName = player ? `#${player.jerseyNumber} ${player.fullName} (OG)` : `Gol Bunuh Diri (${oppositeTeam.name})`;
      playerId = player ? player.playerId : undefined;
    } else {
      playerName = player ? `#${player.jerseyNumber} ${player.fullName}` : `Pemain ${targetTeam.name}`;
      playerId = player ? player.playerId : undefined;
    }

    if (!selectedMatch.events) selectedMatch.events = [];
    selectedMatch.events = [
      ...selectedMatch.events,
      {
        id: "ev-" + Date.now(),
        matchId: selectedMatch.id,
        teamId: beneficiaryTeamId,
        playerId,
        playerName,
        eventType: isOg ? "OWN_GOAL" : "GOAL",
        minute: Number(quickGoalMinute) || (quickGoalHalf === 1 ? 10 : 25),
      }
    ];

    if (isHome) {
      if (quickGoalHalf === 1) score1stA += 1;
      else score2ndA += 1;
    } else {
      if (quickGoalHalf === 1) score1stB += 1;
      else score2ndB += 1;
    }

    if (playerId && !isOg) {
      playersStore.update(list => list.map(p => {
        if (p.id === playerId) {
          return { ...p, goals: Number(p.goals || 0) + 1 };
        }
        return p;
      }));
    }

    syncMatchStore();
    showQuickGoalModal = false;

    saveNotification = `⚽ Gol Tercatat: ${playerName} (Menit ${quickGoalMinute}')!`;
    setTimeout(() => {
      if (saveNotification.startsWith("⚽ Gol")) saveNotification = "";
    }, 2500);
  }

  // ================= 2. YELLOW CARD LOGGER STATE =================
  let yellowTeamSide: "home" | "away" = "home";
  let selectedYellowPlayer: DSPPlayer | null = null;
  let yellowCustomName = "";
  let yellowMinute: number = 1;

  function handleAddYellowCard() {
    if (!selectedMatch) return;
    const isHome = yellowTeamSide === "home";
    const teamId = isHome ? selectedMatch.homeTeam.id : selectedMatch.awayTeam.id;
    const teamName = isHome ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name;

    const playerName = selectedYellowPlayer 
      ? `#${selectedYellowPlayer.jerseyNumber} ${selectedYellowPlayer.fullName}` 
      : (yellowCustomName.trim() || `Pemain ${teamName}`);

    if (!selectedMatch.events) selectedMatch.events = [];
    selectedMatch.events = [
      ...selectedMatch.events,
      {
        id: "ev-y-" + Date.now(),
        matchId: selectedMatch.id,
        teamId,
        playerName,
        eventType: "YELLOW_CARD",
        minute: Number(yellowMinute) || 1,
      }
    ];

    selectedYellowPlayer = null;
    yellowCustomName = "";
    syncMatchStore();
  }

  // ================= 3. RED CARD LOGGER STATE =================
  let redTeamSide: "home" | "away" = "home";
  let selectedRedPlayer: DSPPlayer | null = null;
  let redCustomName = "";
  let redMinute: number = 1;

  function handleAddRedCard() {
    if (!selectedMatch) return;
    const isHome = redTeamSide === "home";
    const teamId = isHome ? selectedMatch.homeTeam.id : selectedMatch.awayTeam.id;
    const teamName = isHome ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name;

    const playerName = selectedRedPlayer 
      ? `#${selectedRedPlayer.jerseyNumber} ${selectedRedPlayer.fullName}` 
      : (redCustomName.trim() || `Pemain ${teamName}`);

    if (!selectedMatch.events) selectedMatch.events = [];
    selectedMatch.events = [
      ...selectedMatch.events,
      {
        id: "ev-r-" + Date.now(),
        matchId: selectedMatch.id,
        teamId,
        playerName,
        eventType: "RED_CARD",
        minute: Number(redMinute) || 1,
      }
    ];

    selectedRedPlayer = null;
    redCustomName = "";
    syncMatchStore();
  }

  function removeEvent(eventId: string) {
    if (!selectedMatch || !selectedMatch.events) return;
    const ev = selectedMatch.events.find(e => e.id === eventId);
    if (ev && (ev.eventType === "GOAL" || ev.eventType === "OWN_GOAL")) {
      const isHome = ev.teamId === selectedMatch.homeTeam.id;
      const min = Number(ev.minute) || 1;
      if (isHome) {
        if (min <= 20) score1stA = Math.max(0, score1stA - 1);
        else score2ndA = Math.max(0, score2ndA - 1);
      } else {
        if (min <= 20) score1stB = Math.max(0, score1stB - 1);
        else score2ndB = Math.max(0, score2ndB - 1);
      }
    }
    selectedMatch.events = selectedMatch.events.filter(e => e.id !== eventId);
    syncMatchStore();
  }

  function syncScoreFromGoalEvents() {
    if (!selectedMatch) return;
    const goalEvents = (selectedMatch.events || []).filter(e => e.eventType === "GOAL" || e.eventType === "OWN_GOAL");
    let s1A = 0, s2A = 0, s1B = 0, s2B = 0;
    for (const g of goalEvents) {
      const isHome = g.teamId === selectedMatch.homeTeam.id;
      const min = Number(g.minute) || 1;
      if (isHome) {
        if (min <= 20) s1A++;
        else s2A++;
      } else {
        if (min <= 20) s1B++;
        else s2B++;
      }
    }
    score1stA = s1A;
    score2ndA = s2A;
    score1stB = s1B;
    score2ndB = s2B;
    syncMatchStore();
    saveNotification = `🔄 Skor disinkronkan sesuai daftar gol: (${s1A + s2A} - ${s1B + s2B})!`;
    setTimeout(() => { if (saveNotification.startsWith("🔄")) saveNotification = ""; }, 3500);
  }

  function syncMatchStore() {
    if (!selectedMatch) return;
    selectedMatch.homeScore = totalScoreA;
    selectedMatch.awayScore = totalScoreB;
    matchesStore.update(list => list.map(m => m.id === selectedMatch.id ? { 
      ...m, 
      homeScore: totalScoreA, 
      awayScore: totalScoreB, 
      events: selectedMatch.events 
    } : m));
  }

  // ================= SIMPAN HASIL PERTANDINGAN =================
  function handleSaveMatch(finalize: boolean = false) {
    if (!selectedMatch) return;
    const newStatus: Match["status"] = finalize ? "FT" : selectedMatch.status;
    
    selectedMatch.homeScore = totalScoreA;
    selectedMatch.awayScore = totalScoreB;
    selectedMatch.status = newStatus;

    matchesStore.update(list => list.map(m => m.id === selectedMatch.id ? {
      ...m,
      homeScore: totalScoreA,
      awayScore: totalScoreB,
      status: newStatus,
      events: selectedMatch.events,
    } : m));

    matchReportsStore.update(store => {
      const existing = store[selectedMatch.id];
      const validStoredA = isMatchingClub(existing?.teamA, selectedMatch.homeTeam) ? existing?.teamA : null;
      const validStoredB = isMatchingClub(existing?.teamB, selectedMatch.awayTeam) ? existing?.teamB : null;
      const validMatchA = isMatchingClub(selectedMatch.dspTeamA, selectedMatch.homeTeam) ? selectedMatch.dspTeamA : null;
      const validMatchB = isMatchingClub(selectedMatch.dspTeamB, selectedMatch.awayTeam) ? selectedMatch.dspTeamB : null;

      const teamA = validStoredA || validMatchA || {
        teamId: selectedMatch.homeTeam.id,
        teamName: selectedMatch.homeTeam.name,
        jerseyColor: "Putih / Hijau",
        gkJerseyColor: "Kuning",
        headCoach: selectedMatch.homeTeam.headCoach || "Pelatih",
        manager: "Manajer Tim",
        timeOut1stHalf: "",
        timeOut2ndHalf: "",
        isLocked: false,
        submittedAt: "",
        players: homePlayers,
      };

      const teamB = validStoredB || validMatchB || {
        teamId: selectedMatch.awayTeam.id,
        teamName: selectedMatch.awayTeam.name,
        jerseyColor: "Hitam / Merah",
        gkJerseyColor: "Biru",
        headCoach: selectedMatch.awayTeam.headCoach || "Pelatih",
        manager: "Manajer Tim",
        timeOut1stHalf: "",
        timeOut2ndHalf: "",
        isLocked: false,
        submittedAt: "",
        players: awayPlayers,
      };

      return {
        ...store,
        [selectedMatch.id]: {
          ...(existing || {}),
          matchId: selectedMatch.id,
          competitionTitle: selectedMatch.competitionTitle,
          venue: selectedMatch.venue,
          matchDate: selectedMatch.matchDate,
          score1stA,
          score1stB,
          score2ndA,
          score2ndB,
          foulsA1: Array.from({ length: 14 }, (_, i) => i < foulsA1),
          foulsA2: Array.from({ length: 14 }, (_, i) => i < foulsA2),
          foulsB1: Array.from({ length: 14 }, (_, i) => i < foulsB1),
          foulsB2: Array.from({ length: 14 }, (_, i) => i < foulsB2),
          status: finalize ? "FINALIZED" : (existing?.status || "DRAFT"),
          teamA: {
            ...teamA,
            players: homePlayers,
          },
          teamB: {
            ...teamB,
            players: awayPlayers,
          },
        }
      };
    });

    updateMatchScoreApi(selectedMatch.id, totalScoreA, totalScoreB, newStatus, 40);

    saveNotification = finalize 
      ? `🏁 Pertandingan ${selectedMatch.homeTeam.name} vs ${selectedMatch.awayTeam.name} resmi SELESAI (FT) & dipindahkan ke Arsip!`
      : `✅ Skor & data pertandingan berhasil disimpan (Total: ${totalScoreA} - ${totalScoreB})!`;

    setTimeout(() => { saveNotification = ""; }, 4000);

    if (finalize) {
      const remainingUnfinished = matches.filter(m => m.id !== selectedMatch.id && m.status !== "FT" && m.status !== "COMPLETED");
      if (remainingUnfinished.length > 0) {
        selectedMatchId = remainingUnfinished[0].id;
      } else {
        activeTab = "ARCHIVE_FINISHED";
      }
    }
  }

  function handleSetStatus(newStatus: Match["status"]) {
    if (!selectedMatch) return;
    selectedMatch.status = newStatus;
    setMatchStatus(selectedMatch.id, newStatus);
    if (newStatus === "FT") {
      handleSaveMatch(true);
    }
  }

  function editFinishedMatch(m: Match) {
    selectedMatchId = m.id;
    activeTab = "INPUT_ACTIVE";
  }

  // ================= OPTIONAL LIVE TIMER & BUZZER =================
  let showLiveTimerSection = false;
  let timerSeconds = 20 * 60;
  let timerRunning = false;
  let timerInterval: any = null;
  let matchPeriod: "BABAK_1" | "HALF_TIME" | "BABAK_2" | "EXTRA_TIME" | "PENALTY" = "BABAK_1";

  function formatTime(seconds: number) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function toggleTimer() {
    if (timerRunning) {
      clearInterval(timerInterval);
      timerRunning = false;
    } else {
      timerRunning = true;
      if (selectedMatch && selectedMatch.status !== "LIVE") {
        selectedMatch.status = "LIVE";
        setMatchStatus(selectedMatch.id, "LIVE");
      }
      timerInterval = setInterval(() => {
        if (timerSeconds > 0) {
          timerSeconds -= 1;
        } else {
          clearInterval(timerInterval);
          timerRunning = false;
          playBuzzerSound();
          alert(`⏰ Waktu ${matchPeriod} telah berakhir!`);
        }
      }, 1000);
    }
  }

  function playBuzzerSound() {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(160, audioCtx.currentTime + 0.8);
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.8);
    } catch (e) {
      console.warn("Audio Context not allowed without user interaction", e);
    }
  }

  onDestroy(() => {
    if (timerInterval) clearInterval(timerInterval);
  });

  // Archive Search & Filter
  let archiveSearch = "";
</script>

<div class="space-y-6 text-left">

  <!-- ================= NOTIFICATION TOAST ================= -->
  {#if saveNotification}
    <div class="p-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-sm shadow-xl shadow-emerald-500/20 flex items-center justify-between animate-in fade-in duration-200">
      <div class="flex items-center space-x-2">
        <span class="text-xl">✓</span>
        <span>{saveNotification}</span>
      </div>
      <button on:click={() => saveNotification = ""} class="text-white/80 hover:text-white font-mono font-bold text-xs">✕</button>
    </div>
  {/if}

  <!-- ================= TOP NAVIGATION TABS ================= -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-navy-950/80 p-2 sm:p-2.5 rounded-3xl border border-brand-500/20 shadow-lg">
    <div class="flex flex-wrap gap-2 w-full sm:w-auto">
      <button 
        type="button"
        on:click={() => activeTab = "INPUT_ACTIVE"}
        class="flex-1 sm:flex-none px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center space-x-2.5 {
          activeTab === 'INPUT_ACTIVE' 
            ? 'bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 shadow-lg shadow-brand-500/25 scale-[1.01]' 
            : 'bg-navy-900/60 hover:bg-navy-900 text-teal-200/70 hover:text-white border border-white/5'
        }"
      >
        <span class="text-base">📝</span>
        <span>Input Skor & Pertandingan Aktif</span>
        <span class="px-2 py-0.5 rounded-full text-[10px] font-mono {activeTab === 'INPUT_ACTIVE' ? 'bg-navy-950 text-brand-300' : 'bg-brand-500/20 text-brand-300'}">
          {unfinishedMatches.length} Jadwal
        </span>
      </button>

      <button 
        type="button"
        on:click={() => activeTab = "ARCHIVE_FINISHED"}
        class="flex-1 sm:flex-none px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center space-x-2.5 {
          activeTab === 'ARCHIVE_FINISHED' 
            ? 'bg-gradient-to-r from-teal-500 to-emerald-400 text-navy-950 shadow-lg shadow-teal-500/25 scale-[1.01]' 
            : 'bg-navy-900/60 hover:bg-navy-900 text-teal-200/70 hover:text-white border border-white/5'
        }"
      >
        <span class="text-base">🏆</span>
        <span>Arsip Pertandingan Selesai (FT)</span>
        <span class="px-2 py-0.5 rounded-full text-[10px] font-mono {activeTab === 'ARCHIVE_FINISHED' ? 'bg-navy-950 text-teal-300' : 'bg-teal-500/20 text-teal-300'}">
          {finishedMatches.length} Selesai
        </span>
      </button>
    </div>

    <div class="hidden md:flex items-center space-x-2 px-3 text-xs text-teal-300/60 font-mono">
      <span>Standar Futsal AAFI: 2 x 20 Menit Bersih</span>
    </div>
  </div>

  <!-- ================= TAB 1: INPUT HASIL PERTANDINGAN (JADWAL AKTIF) ================= -->
  {#if activeTab === "INPUT_ACTIVE"}
    <div class="space-y-6">

      <!-- 1. GORGEOUS MATCH SELECTOR CARD -->
      <div class="glass-panel p-5 sm:p-6 rounded-3xl border-2 border-brand-500/30 shadow-2xl space-y-3">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div class="space-y-0.5">
            <label class="text-xs font-black text-brand-300 uppercase tracking-widest flex items-center space-x-2">
              <span class="w-2.5 h-2.5 rounded-full bg-brand-400 animate-pulse"></span>
              <span>PERTANDINGAN YANG DIPILIH:</span>
            </label>
            <p class="text-xs text-teal-200/60">Hanya menampilkan pertandingan aktif yang belum selesai (Scheduled / Live)</p>
          </div>

          <div class="flex items-center space-x-2 w-full sm:w-auto">
            <button 
              type="button" 
              on:click={() => showOfficialReportModal = true}
              class="px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-300 border border-teal-500/30 text-xs font-bold transition flex items-center space-x-1.5 shadow"
            >
              <span>📄 Berita Acara (Excel)</span>
            </button>

            <!-- Ganti Jadwal Button -->
            <button 
              type="button" 
              on:click={() => isMatchPickerModalOpen = true}
              class="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-400 text-navy-950 font-black text-xs transition shadow-lg flex items-center space-x-1.5"
            >
              <span>🔄 Ganti Jadwal Pertandingan</span>
              <span class="text-[10px] bg-navy-950/20 px-1.5 py-0.5 rounded font-mono font-bold">({unfinishedMatches.length})</span>
            </button>
          </div>
        </div>

        {#if selectedMatch}
          <!-- Current Match Card Display -->
          <div 
            role="button"
            tabindex="0"
            on:click={() => isMatchPickerModalOpen = true}
            on:keydown={(e) => { if (e.key === 'Enter' || e.key === ' ') isMatchPickerModalOpen = true; }}
            class="p-4 rounded-2xl bg-gradient-to-r from-navy-900/90 via-navy-950 to-navy-900/90 border border-brand-500/40 hover:border-brand-400 transition cursor-pointer flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-inner group"
          >
            <div class="flex items-center space-x-3.5 min-w-0">
              <span class="px-2.5 py-1 rounded-xl text-xs font-black font-mono uppercase tracking-wider {selectedMatch.status === 'LIVE' ? 'bg-rose-500 text-white animate-pulse shadow-rose-500/50' : 'bg-brand-500/20 text-brand-300 border border-brand-500/30'}">
                {selectedMatch.status === 'LIVE' ? '🔴 LIVE' : '📅 TERJADWAL'}
              </span>

              <div class="min-w-0">
                <div class="flex items-center space-x-2">
                  <span class="font-black text-white text-base truncate group-hover:text-brand-300 transition">
                    {selectedMatch.homeTeam.name} vs {selectedMatch.awayTeam.name}
                  </span>
                  <span class="text-xs font-mono font-bold text-brand-300 bg-navy-950 px-2 py-0.5 rounded border border-brand-500/20">
                    Skor: {totalScoreA} - {totalScoreB}
                  </span>
                </div>
                <p class="text-xs text-teal-300/60 font-mono mt-0.5 truncate">
                  {selectedMatch.competitionTitle} ({selectedMatch.ageCategory}) • 📍 {selectedMatch.venue} • ⏰ {selectedMatch.matchDate}
                </p>
              </div>
            </div>

            <div class="flex items-center space-x-2 text-xs text-brand-300 font-bold shrink-0 self-end sm:self-auto">
              <span>Klik untuk Ganti Jadwal</span>
              <span class="text-sm">➔</span>
            </div>
          </div>
        {/if}
      </div>

      {#if selectedMatch}
        <!-- 2. SHOWDOWN HEADER CARD -->
        <div class="glass-panel p-5 sm:p-7 rounded-3xl border border-brand-500/25 shadow-2xl relative overflow-hidden">
          
          <!-- Top Match Details Bar -->
          <div class="flex flex-wrap justify-between items-center pb-4 border-b border-white/10 gap-3">
            <div class="flex items-center space-x-2">
              <span class="px-2.5 py-1 rounded-xl bg-brand-500/20 text-brand-300 font-mono text-xs font-black uppercase tracking-wider border border-brand-400/30">
                {selectedMatch.competitionTitle}
              </span>
              <span class="px-2 py-1 rounded-xl bg-white/5 text-white/70 font-mono text-xs font-bold">
                Kategori: {selectedMatch.ageCategory}
              </span>
              <span class="text-xs text-teal-300/60 font-mono">📍 {selectedMatch.venue} • 📅 {selectedMatch.matchDate}</span>
            </div>

            <!-- Match Status Selector Buttons -->
            <div class="inline-flex rounded-2xl bg-navy-950 p-1 border border-white/10">
              <button 
                type="button" 
                on:click={() => handleSetStatus("SCHEDULED")}
                class="px-3 py-1 rounded-xl text-xs font-bold transition {selectedMatch.status === 'SCHEDULED' ? 'bg-brand-500 text-navy-950 shadow font-black' : 'text-white/60 hover:text-white'}"
              >
                Scheduled
              </button>
              <button 
                type="button" 
                on:click={() => handleSetStatus("LIVE")}
                class="px-3 py-1 rounded-xl text-xs font-bold transition {selectedMatch.status === 'LIVE' ? 'bg-rose-500 text-white shadow font-black animate-pulse' : 'text-white/60 hover:text-white'}"
              >
                🔴 Live
              </button>
              <button 
                type="button" 
                on:click={() => handleSetStatus("FT")}
                class="px-3 py-1 rounded-xl text-xs font-bold transition {selectedMatch.status === 'FT' ? 'bg-emerald-500 text-navy-950 shadow font-black' : 'text-white/60 hover:text-white'}"
              >
                🏁 Selesai (FT)
              </button>
            </div>
          </div>

          <!-- Team Showdown Display -->
          <div class="grid grid-cols-1 md:grid-cols-3 items-center gap-6 py-4">
            <!-- Home Team -->
            <div class="flex items-center space-x-4">
              <img src={selectedMatch.homeTeam.logoUrl} alt="" class="w-16 h-16 rounded-2xl object-cover bg-navy-950 p-1.5 border-2 border-brand-400/40 shadow-xl" />
              <div class="min-w-0">
                <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-brand-500/20 text-brand-300 uppercase">Tuan Rumah (Team A)</span>
                <h3 class="text-lg sm:text-xl font-black text-white font-heading truncate mt-1">{selectedMatch.homeTeam.name}</h3>
                <span class="text-xs text-teal-300/60 font-mono">{homePlayers.length} Pemain DSP Terdaftar</span>
              </div>
            </div>

            <!-- Score Center Board -->
            <div class="text-center space-y-1">
              <div class="inline-flex items-center space-x-4 bg-navy-950/90 px-6 py-2.5 rounded-3xl border border-brand-500/30 shadow-inner">
                <span class="font-mono text-4xl sm:text-5xl font-black text-brand-300">{totalScoreA}</span>
                <span class="text-2xl font-black text-white/30">:</span>
                <span class="font-mono text-4xl sm:text-5xl font-black text-teal-300">{totalScoreB}</span>
              </div>
              <span class="text-[11px] text-white/50 block font-mono font-bold uppercase tracking-wider">TOTAL SKOR AKHIR</span>
            </div>

            <!-- Away Team -->
            <div class="flex items-center justify-end space-x-4 text-right">
              <div class="min-w-0">
                <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 uppercase">Tim Tamu (Team B)</span>
                <h3 class="text-lg sm:text-xl font-black text-white font-heading truncate mt-1">{selectedMatch.awayTeam.name}</h3>
                <span class="text-xs text-teal-300/60 font-mono">{awayPlayers.length} Pemain DSP Terdaftar</span>
              </div>
              <img src={selectedMatch.awayTeam.logoUrl} alt="" class="w-16 h-16 rounded-2xl object-cover bg-navy-950 p-1.5 border-2 border-teal-400/40 shadow-xl" />
            </div>
          </div>
        </div>

        <!-- 3. FORMULIR INPUT LANGSUNG: BABAK 1, BABAK 2 & TOTAL SKOR + FOUL -->
        <div class="glass-panel p-5 sm:p-7 rounded-3xl border border-brand-500/20 shadow-2xl space-y-6">
          <div class="flex justify-between items-center pb-3 border-b border-white/10">
            <div>
              <h3 class="text-sm font-black text-white uppercase tracking-wider font-heading flex items-center space-x-2">
                <span>⚡ Form Input Langsung Skor & Pelanggaran (Scorecard Resmi)</span>
              </h3>
              <p class="text-xs text-teal-300/60">Input langsung skor dan jumlah foul masing-masing babak, total akan otomatis terkalkulasi</p>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <!-- PANEL TIM A (TUAN RUMAH) -->
            <div class="p-5 rounded-2xl bg-navy-950/70 border border-brand-500/25 space-y-5">
              <div class="flex items-center space-x-3 pb-3 border-b border-brand-500/20">
                <img src={selectedMatch.homeTeam.logoUrl} alt="" class="w-8 h-8 rounded-xl object-cover" />
                <div>
                  <h4 class="font-black text-white text-sm truncate">{selectedMatch.homeTeam.name}</h4>
                  <span class="text-[10px] text-brand-300 font-mono font-bold">TUAN RUMAH</span>
                </div>
              </div>

              <!-- Babak 1 Tim A -->
              <div class="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-navy-900/60 border border-white/5">
                <!-- Skor Babak 1 -->
                <div class="space-y-1.5">
                  <span class="text-[11px] font-bold text-white/80 block">⚽ Skor Babak 1:</span>
                  <div class="flex items-center space-x-1">
                    <button type="button" on:click={() => score1stA = Math.max(0, score1stA - 1)} class="w-8 h-8 rounded-lg bg-navy-950 hover:bg-navy-800 text-white font-bold border border-white/10">-</button>
                    <input type="number" min="0" bind:value={score1stA} class="w-14 text-center font-mono font-black text-lg text-brand-300 bg-navy-950 rounded-lg py-1 border border-brand-500/30 focus:outline-none" />
                    <button type="button" on:click={() => openQuickGoalModal('home', 1)} title="Catat Gol Cepat (1-Tap)" class="w-8 h-8 rounded-lg bg-brand-500 hover:bg-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/20 active:scale-95 transition">+</button>
                  </div>
                </div>

                <!-- Foul Babak 1 -->
                <div class="space-y-1.5">
                  <span class="text-[11px] font-bold text-white/80 block">⚠️ Foul Babak 1:</span>
                  <div class="flex items-center space-x-1">
                    <button type="button" on:click={() => foulsA1 = Math.max(0, foulsA1 - 1)} class="w-8 h-8 rounded-lg bg-navy-950 hover:bg-navy-800 text-white font-bold border border-white/10">-</button>
                    <input type="number" min="0" max="10" bind:value={foulsA1} class="w-14 text-center font-mono font-black text-lg text-amber-300 bg-navy-950 rounded-lg py-1 border border-amber-500/30 focus:outline-none" />
                    <button type="button" on:click={() => foulsA1 += 1} class="w-8 h-8 rounded-lg bg-amber-400 hover:bg-amber-300 text-navy-950 font-black">+</button>
                  </div>
                </div>
              </div>

              <!-- Babak 2 Tim A -->
              <div class="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-navy-900/60 border border-white/5">
                <!-- Skor Babak 2 -->
                <div class="space-y-1.5">
                  <span class="text-[11px] font-bold text-white/80 block">⚽ Skor Babak 2:</span>
                  <div class="flex items-center space-x-1">
                    <button type="button" on:click={() => score2ndA = Math.max(0, score2ndA - 1)} class="w-8 h-8 rounded-lg bg-navy-950 hover:bg-navy-800 text-white font-bold border border-white/10">-</button>
                    <input type="number" min="0" bind:value={score2ndA} class="w-14 text-center font-mono font-black text-lg text-brand-300 bg-navy-950 rounded-lg py-1 border border-brand-500/30 focus:outline-none" />
                    <button type="button" on:click={() => openQuickGoalModal('home', 2)} title="Catat Gol Cepat (1-Tap)" class="w-8 h-8 rounded-lg bg-brand-500 hover:bg-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/20 active:scale-95 transition">+</button>
                  </div>
                </div>

                <!-- Foul Babak 2 -->
                <div class="space-y-1.5">
                  <span class="text-[11px] font-bold text-white/80 block">⚠️ Foul Babak 2:</span>
                  <div class="flex items-center space-x-1">
                    <button type="button" on:click={() => foulsA2 = Math.max(0, foulsA2 - 1)} class="w-8 h-8 rounded-lg bg-navy-950 hover:bg-navy-800 text-white font-bold border border-white/10">-</button>
                    <input type="number" min="0" max="10" bind:value={foulsA2} class="w-14 text-center font-mono font-black text-lg text-amber-300 bg-navy-950 rounded-lg py-1 border border-amber-500/30 focus:outline-none" />
                    <button type="button" on:click={() => foulsA2 += 1} class="w-8 h-8 rounded-lg bg-amber-400 hover:bg-amber-300 text-navy-950 font-black">+</button>
                  </div>
                </div>
              </div>

              <!-- Total Rangkuman Tim A -->
              <div class="p-3.5 rounded-xl bg-gradient-to-r from-brand-500/10 to-transparent border border-brand-500/20 flex justify-between items-center">
                <div>
                  <span class="text-[10px] text-brand-300 font-mono uppercase font-bold block">Total Tim A</span>
                  <span class="text-xs text-white/70">Gol: <strong class="text-brand-300 font-mono text-sm">{totalScoreA}</strong> | Foul: <strong class="text-amber-300 font-mono text-sm">{totalFoulsA}</strong></span>
                </div>
                {#if totalFoulsA >= 6}
                  <span class="text-[10px] font-black px-2 py-0.5 rounded bg-rose-600 text-white animate-pulse">10m PK Aktif!</span>
                {/if}
              </div>
            </div>

            <!-- PANEL TIM B (TIM TAMU) -->
            <div class="p-5 rounded-2xl bg-navy-950/70 border border-teal-500/25 space-y-5">
              <div class="flex items-center space-x-3 pb-3 border-b border-teal-500/20">
                <img src={selectedMatch.awayTeam.logoUrl} alt="" class="w-8 h-8 rounded-xl object-cover" />
                <div>
                  <h4 class="font-black text-white text-sm truncate">{selectedMatch.awayTeam.name}</h4>
                  <span class="text-[10px] text-teal-300 font-mono font-bold">TIM TAMU</span>
                </div>
              </div>

              <!-- Babak 1 Tim B -->
              <div class="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-navy-900/60 border border-white/5">
                <!-- Skor Babak 1 -->
                <div class="space-y-1.5">
                  <span class="text-[11px] font-bold text-white/80 block">⚽ Skor Babak 1:</span>
                  <div class="flex items-center space-x-1">
                    <button type="button" on:click={() => score1stB = Math.max(0, score1stB - 1)} class="w-8 h-8 rounded-lg bg-navy-950 hover:bg-navy-800 text-white font-bold border border-white/10">-</button>
                    <input type="number" min="0" bind:value={score1stB} class="w-14 text-center font-mono font-black text-lg text-teal-300 bg-navy-950 rounded-lg py-1 border border-teal-500/30 focus:outline-none" />
                    <button type="button" on:click={() => openQuickGoalModal('away', 1)} title="Catat Gol Cepat (1-Tap)" class="w-8 h-8 rounded-lg bg-teal-400 hover:bg-teal-300 text-navy-950 font-black shadow-lg shadow-teal-500/20 active:scale-95 transition">+</button>
                  </div>
                </div>

                <!-- Foul Babak 1 -->
                <div class="space-y-1.5">
                  <span class="text-[11px] font-bold text-white/80 block">⚠️ Foul Babak 1:</span>
                  <div class="flex items-center space-x-1">
                    <button type="button" on:click={() => foulsB1 = Math.max(0, foulsB1 - 1)} class="w-8 h-8 rounded-lg bg-navy-950 hover:bg-navy-800 text-white font-bold border border-white/10">-</button>
                    <input type="number" min="0" max="10" bind:value={foulsB1} class="w-14 text-center font-mono font-black text-lg text-amber-300 bg-navy-950 rounded-lg py-1 border border-amber-500/30 focus:outline-none" />
                    <button type="button" on:click={() => foulsB1 += 1} class="w-8 h-8 rounded-lg bg-amber-400 hover:bg-amber-300 text-navy-950 font-black">+</button>
                  </div>
                </div>
              </div>

              <!-- Babak 2 Tim B -->
              <div class="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-navy-900/60 border border-white/5">
                <!-- Skor Babak 2 -->
                <div class="space-y-1.5">
                  <span class="text-[11px] font-bold text-white/80 block">⚽ Skor Babak 2:</span>
                  <div class="flex items-center space-x-1">
                    <button type="button" on:click={() => score2ndB = Math.max(0, score2ndB - 1)} class="w-8 h-8 rounded-lg bg-navy-950 hover:bg-navy-800 text-white font-bold border border-white/10">-</button>
                    <input type="number" min="0" bind:value={score2ndB} class="w-14 text-center font-mono font-black text-lg text-teal-300 bg-navy-950 rounded-lg py-1 border border-teal-500/30 focus:outline-none" />
                    <button type="button" on:click={() => openQuickGoalModal('away', 2)} title="Catat Gol Cepat (1-Tap)" class="w-8 h-8 rounded-lg bg-teal-400 hover:bg-teal-300 text-navy-950 font-black shadow-lg shadow-teal-500/20 active:scale-95 transition">+</button>
                  </div>
                </div>

                <!-- Foul Babak 2 -->
                <div class="space-y-1.5">
                  <span class="text-[11px] font-bold text-white/80 block">⚠️ Foul Babak 2:</span>
                  <div class="flex items-center space-x-1">
                    <button type="button" on:click={() => foulsB2 = Math.max(0, foulsB2 - 1)} class="w-8 h-8 rounded-lg bg-navy-950 hover:bg-navy-800 text-white font-bold border border-white/10">-</button>
                    <input type="number" min="0" max="10" bind:value={foulsB2} class="w-14 text-center font-mono font-black text-lg text-amber-300 bg-navy-950 rounded-lg py-1 border border-amber-500/30 focus:outline-none" />
                    <button type="button" on:click={() => foulsB2 += 1} class="w-8 h-8 rounded-lg bg-amber-400 hover:bg-amber-300 text-navy-950 font-black">+</button>
                  </div>
                </div>
              </div>

              <!-- Total Rangkuman Tim B -->
              <div class="p-3.5 rounded-xl bg-gradient-to-r from-teal-500/10 to-transparent border border-teal-500/20 flex justify-between items-center">
                <div>
                  <span class="text-[10px] text-teal-300 font-mono uppercase font-bold block">Total Tim B</span>
                  <span class="text-xs text-white/70">Gol: <strong class="text-teal-300 font-mono text-sm">{totalScoreB}</strong> | Foul: <strong class="text-amber-300 font-mono text-sm">{totalFoulsB}</strong></span>
                </div>
                {#if totalFoulsB >= 6}
                  <span class="text-[10px] font-black px-2 py-0.5 rounded bg-rose-600 text-white animate-pulse">10m PK Aktif!</span>
                {/if}
              </div>
            </div>

          </div>

          <!-- TOMBOL SIMPAN & SELESAIKAN PERTANDINGAN -->
          <div class="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div class="text-xs text-teal-200/70">
              Perubahan skor babak dan foul akan langsung tersinkronisasi ke papan skor & klasemen.
            </div>

            <div class="flex items-center space-x-3 w-full sm:w-auto">
              <button 
                type="button" 
                on:click={() => handleSaveMatch(false)}
                class="flex-1 sm:flex-none px-6 py-3 rounded-2xl bg-navy-900 hover:bg-navy-800 text-brand-300 border border-brand-500/30 font-bold text-xs uppercase tracking-wider transition shadow-lg"
              >
                💾 Simpan Sementara
              </button>

              <button 
                type="button" 
                on:click={() => handleSaveMatch(true)}
                class="flex-1 sm:flex-none px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-navy-950 font-black text-xs uppercase tracking-wider transition shadow-xl shadow-emerald-500/20 flex items-center justify-center space-x-2"
              >
                <span>🏁 Selesaikan Laga (Kunci FT)</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 4. PENCATATAN PENCETAK GOL (CLEAN ROW, SEARCHABLE MODAL, NO CATEGORIES) -->
        <div class="glass-panel p-5 sm:p-7 rounded-3xl border border-brand-500/20 shadow-2xl space-y-5">
          <!-- Section Title Bar -->
          <div class="flex flex-wrap justify-between items-center pb-2 border-b border-white/10 gap-2">
            <h3 class="text-sm font-black text-white uppercase tracking-wider font-heading flex items-center space-x-2">
              <span class="text-lg">⚽</span>
              <span>Pencatatan Gol Pertandingan</span>
            </h3>
            <div class="flex items-center space-x-2 sm:space-x-3">
              <button 
                type="button" 
                on:click={syncScoreFromGoalEvents}
                class="text-[11px] font-bold text-teal-300 hover:text-white bg-navy-900 hover:bg-navy-800 px-2.5 py-1 rounded-xl border border-teal-500/30 transition flex items-center space-x-1 shadow-sm"
                title="Kalkulasi ulang skor babak 1 & 2 dari seluruh daftar gol tercatat"
              >
                <span>🔄</span>
                <span>Sinkronkan Skor</span>
              </button>
              <span class="text-xs text-brand-300 font-mono font-bold bg-navy-950 px-2.5 py-1 rounded-xl border border-brand-500/20">
                Total Tercatat: {(selectedMatch.events || []).filter(e => e.eventType === 'GOAL' || e.eventType === 'OWN_GOAL').length} Gol
              </span>
            </div>
          </div>

          <!-- Clean Form Input Bar -->
          <div class="p-4 sm:p-5 rounded-2xl bg-navy-950/80 border border-brand-500/25 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-[11px] font-bold text-teal-300 uppercase font-mono block">+ Tambah Gol Baru:</span>
              
              <!-- Checkbox Gol Bunuh Diri (OG) -->
              <label class="inline-flex items-center space-x-2 cursor-pointer bg-navy-900/80 hover:bg-navy-900 px-2.5 py-1 rounded-xl border {isOwnGoal ? 'border-amber-400 bg-amber-950/30 shadow-md shadow-amber-500/10' : 'border-white/10'} transition">
                <input 
                  type="checkbox" 
                  bind:checked={isOwnGoal} 
                  on:change={() => { selectedGoalPlayer = null; goalCustomName = ""; }}
                  class="rounded accent-amber-400 w-3.5 h-3.5 cursor-pointer"
                />
                <span class="text-[11px] font-bold {isOwnGoal ? 'text-amber-300' : 'text-white/70'} select-none flex items-center space-x-1">
                  {#if isOwnGoal}<span>⚠️</span>{/if}
                  <span>Gol Bunuh Diri (OG)</span>
                </span>
              </label>
            </div>
            
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              
              <!-- 1. Tim Penerima Skor -->
              <div class="sm:col-span-3">
                <label class="text-[10px] text-white/50 block mb-1 font-mono">
                  {isOwnGoal ? 'Tim Skor Bertambah:' : 'Tim Pencetak Gol:'}
                </label>
                <select 
                  bind:value={goalTeamSide}
                  on:change={() => { selectedGoalPlayer = null; goalCustomName = ""; }}
                  class="w-full bg-navy-900 border border-white/15 rounded-xl px-3 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-brand-400 cursor-pointer"
                >
                  <option value="home">{selectedMatch.homeTeam.name} (Home)</option>
                  <option value="away">{selectedMatch.awayTeam.name} (Away)</option>
                </select>
              </div>

              <!-- 2. Searchable Player Picker Trigger Field -->
              <div class="sm:col-span-5">
                <label class="text-[10px] text-white/50 block mb-1 font-mono">
                  {isOwnGoal ? '⚠️ Pemain Lawan (Pelaku OG):' : 'Pencetak Gol:'}
                </label>
                <button 
                  type="button" 
                  on:click={() => openPlayerPicker("GOAL", isOwnGoal ? (goalTeamSide === "home" ? "away" : "home") : goalTeamSide)}
                  class="w-full bg-navy-900 border {isOwnGoal ? 'border-amber-500/50 hover:border-amber-400' : 'border-white/15 hover:border-brand-400'} focus:border-brand-400 rounded-xl px-3.5 py-2.5 text-xs font-bold text-left transition flex items-center justify-between"
                >
                  <div class="flex items-center space-x-2 truncate">
                    {#if selectedGoalPlayer}
                      <span class="px-1.5 py-0.5 rounded {isOwnGoal ? 'bg-amber-400 text-navy-950' : 'bg-brand-500 text-navy-950'} font-black font-mono text-[10px]">#{selectedGoalPlayer.jerseyNumber}</span>
                      <span class="truncate font-bold text-white">{selectedGoalPlayer.fullName}</span>
                      {#if isOwnGoal}
                        <span class="text-[9px] text-amber-300 font-mono font-bold">(OG)</span>
                      {:else}
                        <span class="text-[9px] text-teal-300/60 font-mono">({selectedGoalPlayer.position})</span>
                      {/if}
                    {:else if goalCustomName}
                      <span class="truncate text-brand-300 font-bold">👤 {goalCustomName} {isOwnGoal ? '(OG)' : ''}</span>
                    {:else}
                      <span class="text-white/40">
                        {isOwnGoal ? '🔍 Pilih Pemain Lawan (OG)...' : '🔍 Cari & Pilih Pencetak Gol...'}
                      </span>
                    {/if}
                  </div>
                  <span class="text-[11px] {isOwnGoal ? 'text-amber-300' : 'text-brand-300'} font-bold shrink-0 ml-1">
                    {selectedGoalPlayer || goalCustomName ? 'Ganti' : 'Pilih'}
                  </span>
                </button>
              </div>

              <!-- 3. Menit Kejadian -->
              <div class="sm:col-span-2">
                <label class="text-[10px] text-white/50 block mb-1 font-mono">Menit:</label>
                <div class="flex items-center space-x-1">
                  <input 
                    type="number" 
                    min="1" 
                    max="40" 
                    placeholder="Menit"
                    bind:value={goalMinute}
                    class="w-full bg-navy-900 border border-white/15 focus:border-brand-400 rounded-xl px-2.5 py-2.5 text-xs font-mono font-bold text-center text-brand-300 focus:outline-none"
                  />
                  <span class="text-xs text-white/50 font-mono">'</span>
                </div>
              </div>

              <!-- 4. Tombol Eksekusi Tambah Gol -->
              <div class="sm:col-span-2 self-end">
                <button 
                  type="button" 
                  on:click={handleAddGoal}
                  class="w-full py-2.5 rounded-xl {isOwnGoal ? 'bg-gradient-to-r from-amber-500 to-orange-400 hover:from-amber-400 text-navy-950 font-black' : 'bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 text-navy-950 font-black'} text-xs shadow-md transition"
                >
                  {isOwnGoal ? '+ Catat OG' : '+ Catat Gol'}
                </button>
              </div>

            </div>
          </div>

          <!-- List Gol Tercatat -->
          <div class="space-y-2">
            {#if (selectedMatch.events || []).filter(e => e.eventType === 'GOAL' || e.eventType === 'OWN_GOAL').length > 0}
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {#each (selectedMatch.events || []).filter(e => e.eventType === 'GOAL' || e.eventType === 'OWN_GOAL') as ev}
                  {@const isHome = ev.teamId === selectedMatch.homeTeam.id}
                  {@const isOG = ev.eventType === 'OWN_GOAL' || ev.playerName.includes('(OG)')}
                  <div class="p-3 rounded-2xl bg-navy-900/60 border {isOG ? 'border-amber-500/30 bg-amber-950/15' : 'border-white/5'} flex items-center justify-between">
                    <div class="flex items-center space-x-2.5 min-w-0">
                      <span class="text-base">{isOG ? '⚠️' : '⚽'}</span>
                      <div class="min-w-0">
                        <div class="flex items-center space-x-1.5 truncate">
                          <span class="text-xs font-bold text-white truncate">{ev.playerName}</span>
                          {#if isOG}
                            <span class="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono text-[9px] font-bold shrink-0">OG</span>
                          {/if}
                        </div>
                        <span class="text-[10px] text-teal-300/70 font-mono block truncate">
                          Menit ke-{ev.minute}' • {isOG ? `Gol untuk ${isHome ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name}` : (isHome ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name)}
                        </span>
                      </div>
                    </div>
                    <button 
                      type="button" 
                      on:click={() => removeEvent(ev.id)}
                      class="text-xs text-rose-400 hover:text-rose-300 p-1.5 rounded-lg hover:bg-rose-500/10 transition"
                      title="Hapus Event Gol Ini"
                    >
                      🗑️
                    </button>
                  </div>
                {/each}
              </div>
            {:else}
              <p class="text-xs text-white/40 italic py-2">Belum ada gol yang dicatatkan pada pertandingan ini.</p>
            {/if}
          </div>
        </div>

        <!-- 5. PENCATATAN KARTU KUNING & KARTU MERAH -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <!-- SUB-PANEL KARTU KUNING -->
          <div class="glass-panel p-5 rounded-3xl border border-amber-500/25 shadow-2xl space-y-4">
            <div class="flex justify-between items-center pb-2 border-b border-white/10">
              <h3 class="text-xs font-black text-amber-300 uppercase tracking-wider font-heading flex items-center space-x-1.5">
                <span class="text-base">🟨</span>
                <span>Pencatatan Kartu Kuning (Caution)</span>
              </h3>
              <span class="text-xs font-mono font-bold text-white/50">
                {(selectedMatch.events || []).filter(e => e.eventType === 'YELLOW_CARD').length} Kartu
              </span>
            </div>

            <!-- Form Tambah Kartu Kuning -->
            <div class="p-3.5 rounded-2xl bg-navy-950/80 border border-amber-500/20 space-y-2.5">
              <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <!-- Pilih Tim -->
                <div class="sm:col-span-4">
                  <select 
                    bind:value={yellowTeamSide}
                    on:change={() => { selectedYellowPlayer = null; yellowCustomName = ""; }}
                    class="w-full bg-navy-900 border border-white/10 rounded-xl px-2.5 py-2 text-xs font-bold text-white focus:outline-none cursor-pointer"
                  >
                    <option value="home">{selectedMatch.homeTeam.name}</option>
                    <option value="away">{selectedMatch.awayTeam.name}</option>
                  </select>
                </div>

                <!-- Searchable Player Trigger Field -->
                <div class="sm:col-span-5">
                  <button 
                    type="button" 
                    on:click={() => openPlayerPicker("YELLOW_CARD", yellowTeamSide)}
                    class="w-full bg-navy-900 border border-white/10 hover:border-amber-400 focus:border-amber-400 rounded-xl px-2.5 py-2 text-xs font-bold text-left transition flex items-center justify-between"
                  >
                    <div class="flex items-center space-x-1.5 truncate">
                      {#if selectedYellowPlayer}
                        <span class="font-mono text-amber-300 font-black text-[10px]">#{selectedYellowPlayer.jerseyNumber}</span>
                        <span class="truncate font-bold text-white">{selectedYellowPlayer.fullName}</span>
                      {:else if yellowCustomName}
                        <span class="truncate text-amber-300 font-bold">👤 {yellowCustomName}</span>
                      {:else}
                        <span class="text-white/40">🔍 Cari Pemain...</span>
                      {/if}
                    </div>
                    <span class="text-[10px] text-amber-300 font-bold shrink-0 ml-1">
                      {selectedYellowPlayer || yellowCustomName ? 'Ganti' : 'Pilih'}
                    </span>
                  </button>
                </div>

                <!-- Menit & Tombol Tambah -->
                <div class="sm:col-span-3 flex items-center space-x-1">
                  <input 
                    type="number" 
                    min="1" 
                    max="40" 
                    placeholder="Min"
                    bind:value={yellowMinute}
                    class="w-12 bg-navy-900 border border-white/10 rounded-xl px-1.5 py-2 text-xs font-mono font-bold text-center text-amber-300 focus:outline-none"
                  />
                  <button 
                    type="button" 
                    on:click={handleAddYellowCard}
                    class="flex-1 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-navy-950 font-black text-xs transition"
                  >
                    + Kuning
                  </button>
                </div>
              </div>
            </div>

            <!-- List Kartu Kuning Tercatat -->
            <div class="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
              {#each (selectedMatch.events || []).filter(e => e.eventType === 'YELLOW_CARD') as ev}
                <div class="p-2 rounded-xl bg-navy-900/60 border border-amber-500/20 flex items-center justify-between text-xs">
                  <div class="flex items-center space-x-2 min-w-0">
                    <span class="text-sm">🟨</span>
                    <span class="font-bold text-white truncate">{ev.playerName}</span>
                    <span class="text-[10px] text-amber-300/70 font-mono">({ev.minute}')</span>
                  </div>
                  <button type="button" on:click={() => removeEvent(ev.id)} class="text-xs text-rose-400 hover:text-rose-300 ml-2">✕</button>
                </div>
              {/each}
              {#if (selectedMatch.events || []).filter(e => e.eventType === 'YELLOW_CARD').length === 0}
                <p class="text-xs text-white/40 italic py-1">Tidak ada kartu kuning tercatat.</p>
              {/if}
            </div>
          </div>

          <!-- SUB-PANEL KARTU MERAH -->
          <div class="glass-panel p-5 rounded-3xl border border-rose-500/25 shadow-2xl space-y-4">
            <div class="flex justify-between items-center pb-2 border-b border-white/10">
              <h3 class="text-xs font-black text-rose-400 uppercase tracking-wider font-heading flex items-center space-x-1.5">
                <span class="text-base">🟥</span>
                <span>Pencatatan Kartu Merah (Ejection)</span>
              </h3>
              <span class="text-xs font-mono font-bold text-white/50">
                {(selectedMatch.events || []).filter(e => e.eventType === 'RED_CARD').length} Kartu
              </span>
            </div>

            <!-- Form Tambah Kartu Merah -->
            <div class="p-3.5 rounded-2xl bg-navy-950/80 border border-rose-500/20 space-y-2.5">
              <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <!-- Pilih Tim -->
                <div class="sm:col-span-4">
                  <select 
                    bind:value={redTeamSide}
                    on:change={() => { selectedRedPlayer = null; redCustomName = ""; }}
                    class="w-full bg-navy-900 border border-white/10 rounded-xl px-2.5 py-2 text-xs font-bold text-white focus:outline-none cursor-pointer"
                  >
                    <option value="home">{selectedMatch.homeTeam.name}</option>
                    <option value="away">{selectedMatch.awayTeam.name}</option>
                  </select>
                </div>

                <!-- Searchable Player Trigger Field -->
                <div class="sm:col-span-5">
                  <button 
                    type="button" 
                    on:click={() => openPlayerPicker("RED_CARD", redTeamSide)}
                    class="w-full bg-navy-900 border border-white/10 hover:border-rose-400 focus:border-rose-400 rounded-xl px-2.5 py-2 text-xs font-bold text-left transition flex items-center justify-between"
                  >
                    <div class="flex items-center space-x-1.5 truncate">
                      {#if selectedRedPlayer}
                        <span class="font-mono text-rose-300 font-black text-[10px]">#{selectedRedPlayer.jerseyNumber}</span>
                        <span class="truncate font-bold text-white">{selectedRedPlayer.fullName}</span>
                      {:else if redCustomName}
                        <span class="truncate text-rose-300 font-bold">👤 {redCustomName}</span>
                      {:else}
                        <span class="text-white/40">🔍 Cari Pemain...</span>
                      {/if}
                    </div>
                    <span class="text-[10px] text-rose-300 font-bold shrink-0 ml-1">
                      {selectedRedPlayer || redCustomName ? 'Ganti' : 'Pilih'}
                    </span>
                  </button>
                </div>

                <!-- Menit & Tombol Tambah -->
                <div class="sm:col-span-3 flex items-center space-x-1">
                  <input 
                    type="number" 
                    min="1" 
                    max="40" 
                    placeholder="Min"
                    bind:value={redMinute}
                    class="w-12 bg-navy-900 border border-white/10 rounded-xl px-1.5 py-2 text-xs font-mono font-bold text-center text-rose-300 focus:outline-none"
                  />
                  <button 
                    type="button" 
                    on:click={handleAddRedCard}
                    class="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition"
                  >
                    + Merah
                  </button>
                </div>
              </div>
            </div>

            <!-- List Kartu Merah Tercatat -->
            <div class="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
              {#each (selectedMatch.events || []).filter(e => e.eventType === 'RED_CARD') as ev}
                <div class="p-2 rounded-xl bg-navy-900/60 border border-rose-500/20 flex items-center justify-between text-xs">
                  <div class="flex items-center space-x-2 min-w-0">
                    <span class="text-sm">🟥</span>
                    <span class="font-bold text-white truncate">{ev.playerName}</span>
                    <span class="text-[10px] text-rose-300/70 font-mono">({ev.minute}')</span>
                  </div>
                  <button type="button" on:click={() => removeEvent(ev.id)} class="text-xs text-rose-400 hover:text-rose-300 ml-2">✕</button>
                </div>
              {/each}
              {#if (selectedMatch.events || []).filter(e => e.eventType === 'RED_CARD').length === 0}
                <p class="text-xs text-white/40 italic py-1">Tidak ada kartu merah tercatat.</p>
              {/if}
            </div>
          </div>

        </div>

        <!-- 6. OPTIONAL ACCORDION: TIMER STOPWATCH & BUZZER LAPANGAN -->
        <div class="rounded-2xl border border-white/10 bg-navy-950/60 overflow-hidden">
          <button 
            type="button" 
            on:click={() => showLiveTimerSection = !showLiveTimerSection}
            class="w-full p-4 flex items-center justify-between text-left hover:bg-white/5 transition"
          >
            <div class="flex items-center space-x-2">
              <span class="text-lg">⏱️</span>
              <div>
                <span class="text-xs font-bold text-white">Timer Stopwatch & Buzzer Wasit Meja (Opsional)</span>
                <span class="text-[10px] text-teal-300/60 block">Buka konsol timer jika operator bertugas menjalankan stopwatch laga futsal langsung</span>
              </div>
            </div>
            <span class="text-xs text-brand-300 font-bold">{showLiveTimerSection ? '▲ Tutup' : '▼ Tampilkan'}</span>
          </button>

          {#if showLiveTimerSection}
            <div class="p-5 border-t border-white/10 space-y-4 bg-navy-900/40">
              <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div class="flex items-center space-x-4">
                  <span class="font-mono text-4xl font-black text-brand-300">{formatTime(timerSeconds)}</span>
                  <select bind:value={matchPeriod} class="bg-navy-950 border border-white/10 text-white rounded-xl px-3 py-1.5 text-xs font-bold">
                    <option value="BABAK_1">Babak 1 (20:00)</option>
                    <option value="HALF_TIME">Half Time Break</option>
                    <option value="BABAK_2">Babak 2 (20:00)</option>
                    <option value="EXTRA_TIME">Extra Time</option>
                  </select>
                </div>

                <div class="flex items-center space-x-2">
                  <button 
                    type="button" 
                    on:click={toggleTimer}
                    class="px-4 py-2 rounded-xl font-black text-xs {timerRunning ? 'bg-amber-500 text-navy-950' : 'bg-emerald-500 text-navy-950'}"
                  >
                    {timerRunning ? '⏸ Pause Timer' : '▶ Mulai Timer'}
                  </button>
                  <button 
                    type="button" 
                    on:click={playBuzzerSound}
                    class="px-4 py-2 rounded-xl bg-rose-600 text-white font-black text-xs"
                  >
                    🔊 Bunyikan Buzzer
                  </button>
                </div>
              </div>
            </div>
          {/if}
        </div>
      {/if}

    </div>

  <!-- ================= TAB 2: ARSIP PERTANDINGAN SELESAI (FT) ================= -->
  {:else if activeTab === "ARCHIVE_FINISHED"}
    <div class="glass-panel p-6 rounded-3xl border border-teal-500/20 shadow-2xl space-y-5">
      <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-white/10">
        <div>
          <h3 class="text-base font-black text-white uppercase tracking-wider font-heading flex items-center space-x-2">
            <span>🏆 Arsip Seluruh Pertandingan Selesai (Full Time / FT)</span>
          </h3>
          <p class="text-xs text-teal-300/60">Daftar rekapitulasi laga yang telah resmi selesai beserta skor babak dan peristiwa lapangan</p>
        </div>

        <!-- Filter & Search in Archive -->
        <div class="flex items-center space-x-2 w-full sm:w-auto">
          <input 
            type="text" 
            placeholder="🔍 Cari nama tim atau venue..."
            bind:value={archiveSearch}
            class="bg-navy-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-teal-400 w-full sm:w-60"
          />
        </div>
      </div>

      {#if finishedMatches.length > 0}
        <div class="grid grid-cols-1 gap-3">
          {#each finishedMatches as match}
            {@const rep = $matchReportsStore[match.id]}
            <div class="p-4 sm:p-5 rounded-2xl bg-navy-950/70 border border-white/10 hover:border-teal-400/40 transition shadow-lg space-y-3">
              <div class="flex flex-wrap justify-between items-center text-xs text-teal-300/60 gap-2">
                <span class="font-bold text-teal-300">{match.competitionTitle} ({match.ageCategory})</span>
                <span>📅 {match.matchDate} • 📍 {match.venue}</span>
                <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-bold text-[10px] border border-emerald-500/30">
                  FULL TIME (FT)
                </span>
              </div>

              <!-- Match Showdown Result -->
              <div class="flex items-center justify-between py-2">
                <!-- Home -->
                <div class="flex items-center space-x-3 w-5/12">
                  <img src={match.homeTeam.logoUrl} alt="" class="w-10 h-10 rounded-xl object-cover" />
                  <div class="truncate">
                    <span class="font-black text-sm text-white block truncate">{match.homeTeam.name}</span>
                    <span class="text-[10px] text-brand-300 font-mono">Tuan Rumah</span>
                  </div>
                </div>

                <!-- Big Result -->
                <div class="text-center w-2/12">
                  <span class="font-mono text-2xl sm:text-3xl font-black text-brand-300 px-3 py-1 rounded-2xl bg-navy-900 border border-white/10">
                    {match.homeScore} - {match.awayScore}
                  </span>
                  <div class="text-[10px] text-white/40 font-mono mt-1">
                    B1: {rep?.score1stA ?? '-'} - {rep?.score1stB ?? '-'} | B2: {rep?.score2ndA ?? '-'} - {rep?.score2ndB ?? '-'}
                  </div>
                </div>

                <!-- Away -->
                <div class="flex items-center justify-end space-x-3 w-5/12 text-right">
                  <div class="truncate">
                    <span class="font-black text-sm text-white block truncate">{match.awayTeam.name}</span>
                    <span class="text-[10px] text-teal-300 font-mono">Tim Tamu</span>
                  </div>
                  <img src={match.awayTeam.logoUrl} alt="" class="w-10 h-10 rounded-xl object-cover" />
                </div>
              </div>

              <!-- Events Summary (Goals & Cards) -->
              {#if match.events && match.events.length > 0}
                <div class="pt-2 border-t border-white/5 flex flex-wrap items-center gap-2">
                  {#each match.events as ev}
                    <span class="inline-flex items-center space-x-1 text-[11px] px-2 py-0.5 rounded-lg bg-navy-900 border border-white/5 text-white/80">
                      <span>{ev.eventType === 'GOAL' ? '⚽' : ev.eventType === 'OWN_GOAL' ? '⚠️' : ev.eventType === 'YELLOW_CARD' ? '🟨' : '🟥'}</span>
                      <span class="font-bold">{ev.playerName}</span>
                      <span class="text-teal-300/60 font-mono">({ev.minute}')</span>
                    </span>
                  {/each}
                </div>
              {/if}

              <!-- Actions -->
              <div class="pt-2 flex justify-end items-center space-x-2">
                <button 
                  type="button" 
                  on:click={() => { selectedMatchId = match.id; showOfficialReportModal = true; }}
                  class="px-3 py-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-300 border border-teal-500/25 text-xs font-bold transition"
                >
                  📄 Cetak Berita Acara (Excel)
                </button>
                <button 
                  type="button" 
                  on:click={() => editFinishedMatch(match)}
                  class="px-3 py-1.5 rounded-xl bg-brand-500/20 hover:bg-brand-500 text-brand-300 hover:text-navy-950 border border-brand-500/30 text-xs font-bold transition"
                >
                  ✏️ Koreksi / Edit Ulang Hasil
                </button>
              </div>
            </div>
          {/each}
        </div>
      {:else}
        <div class="p-8 rounded-2xl bg-navy-950/50 border border-white/10 text-center space-y-2">
          <p class="text-xs text-white/50">Belum ada pertandingan yang selesai.</p>
        </div>
      {/if}
    </div>
  {/if}

  <!-- ================= DEDICATED SEARCHABLE PLAYER PICKER MODAL ================= -->
  {#if activePlayerPicker}
    <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div class="max-w-md w-full bg-gradient-to-b from-navy-900 via-navy-950 to-navy-950 border-2 border-brand-500/40 rounded-3xl p-6 shadow-2xl space-y-4 text-left animate-in zoom-in-95 duration-150">
        
        <!-- Modal Header -->
        <div class="flex justify-between items-center pb-3 border-b border-white/10">
          <div class="flex items-center space-x-2.5">
            <span class="text-2xl">
              {activePlayerPicker.target === 'GOAL' ? (isOwnGoal ? '⚠️' : '⚽') : activePlayerPicker.target === 'YELLOW_CARD' ? '🟨' : '🟥'}
            </span>
            <div>
              <h3 class="text-base font-black text-white font-heading">
                {activePlayerPicker.target === 'GOAL' ? (isOwnGoal ? 'Pilih Pemain Lawan (Gol Bunuh Diri)' : 'Pilih Pencetak Gol') : activePlayerPicker.target === 'YELLOW_CARD' ? 'Pilih Penerima Kartu Kuning' : 'Pilih Penerima Kartu Merah'}
              </h3>
              <p class="text-xs text-teal-300/70 font-mono flex items-center space-x-1.5">
                <span>Tim: <strong class="text-brand-300">{pickerTeamName}</strong></span>
                {#if activePlayerPicker.target === 'GOAL' && isOwnGoal}
                  <span class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold">⚠️ Gol Bunuh Diri</span>
                {/if}
              </p>
            </div>
          </div>
          <button 
            type="button" 
            on:click={closePlayerPicker}
            class="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-bold text-sm flex items-center justify-center transition border border-white/10"
          >
            ✕
          </button>
        </div>

        <!-- Search Input Bar -->
        <div class="relative">
          <input 
            type="text" 
            placeholder="🔍 Cari nama atlet atau nomor punggung..."
            bind:value={playerPickerSearchQuery}
            class="w-full bg-navy-900/90 border border-white/20 focus:border-brand-400 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white placeholder-white/40 focus:outline-none shadow-inner"
            autofocus
          />
          {#if playerPickerSearchQuery}
            <button 
              type="button" 
              on:click={() => playerPickerSearchQuery = ''} 
              class="absolute right-3 top-2.5 text-xs text-white/50 hover:text-white"
            >✕</button>
          {/if}
        </div>

        <!-- Scrollable Player List -->
        <div class="max-h-64 overflow-y-auto custom-scrollbar space-y-1.5 p-1 rounded-2xl bg-navy-900/40 border border-white/5">
          {#each filteredPickerPlayers as p}
            <button 
              type="button" 
              on:click={() => handleSelectPlayerFromPicker(p)}
              class="w-full p-2.5 rounded-xl border border-white/5 hover:border-brand-400/40 hover:bg-brand-500/15 text-left transition flex items-center justify-between group text-xs"
            >
              <div class="flex items-center space-x-3 min-w-0">
                <span class="w-8 h-8 rounded-lg bg-navy-950 group-hover:bg-brand-500 text-brand-300 group-hover:text-navy-950 font-black font-mono text-xs flex items-center justify-center border border-white/10 transition">
                  #{p.jerseyNumber}
                </span>
                <div class="min-w-0">
                  <span class="font-bold text-white block truncate group-hover:text-brand-200">{p.fullName}</span>
                  <div class="flex items-center space-x-1.5 mt-0.5">
                    <span class="text-[9px] font-mono px-1.5 py-0.2 rounded bg-white/5 text-white/50">{p.position || 'P'}</span>
                    <span class="text-[9px] font-mono {p.status === 'P' ? 'text-brand-300 font-bold' : 'text-white/40'}">{p.status === 'P' ? '★ Inti' : 'Cadangan'}</span>
                  </div>
                </div>
              </div>
              <span class="text-xs text-brand-300 font-bold opacity-0 group-hover:opacity-100 transition">Pilih →</span>
            </button>
          {/each}

          {#if filteredPickerPlayers.length === 0 && playerPickerSearchQuery}
            <div class="p-3 text-center space-y-2">
              <p class="text-xs text-white/50">Atlet tidak ditemukan di daftar DSP resmi.</p>
              <button 
                type="button" 
                on:click={() => handleSelectCustomNameFromPicker(playerPickerSearchQuery)}
                class="w-full py-2.5 rounded-xl bg-brand-500 text-navy-950 font-black text-xs shadow-md transition"
              >
                + Gunakan Nama: "{playerPickerSearchQuery}"
              </button>
            </div>
          {/if}
        </div>

        <!-- Footer -->
        <div class="pt-2 flex justify-end">
          <button 
            type="button" 
            on:click={closePlayerPicker}
            class="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 text-xs font-bold border border-white/10 transition"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  {/if}

  <!-- ================= SEARCHABLE MATCH PICKER MODAL ================= -->
  {#if isMatchPickerModalOpen}
    <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div class="max-w-xl w-full bg-gradient-to-b from-navy-900 via-navy-950 to-navy-950 border-2 border-brand-500/40 rounded-3xl p-6 shadow-2xl space-y-4 text-left animate-in zoom-in-95 duration-150">
        
        <!-- Header -->
        <div class="flex justify-between items-center pb-3 border-b border-white/10">
          <div>
            <h3 class="text-base font-black text-white font-heading flex items-center space-x-2">
              <span>🔄 Pilih Jadwal Pertandingan Aktif</span>
            </h3>
            <p class="text-xs text-teal-300/60 font-mono">Hanya menampilkan pertandingan yang belum selesai ({unfinishedMatches.length} Laga)</p>
          </div>
          <button 
            type="button" 
            on:click={() => isMatchPickerModalOpen = false}
            class="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-bold text-sm flex items-center justify-center transition border border-white/10"
          >
            ✕
          </button>
        </div>

        <!-- Search Bar & Status Filter -->
        <div class="flex flex-col sm:flex-row gap-2">
          <div class="relative flex-1">
            <input 
              type="text" 
              placeholder="🔍 Cari tim, venue, atau tanggal..."
              bind:value={matchPickerSearch}
              class="w-full bg-navy-900/90 border border-white/20 focus:border-brand-400 rounded-xl px-3.5 py-2 text-xs font-bold text-white placeholder-white/40 focus:outline-none"
              autofocus
            />
            {#if matchPickerSearch}
              <button type="button" on:click={() => matchPickerSearch = ''} class="absolute right-2.5 top-2 text-xs text-white/50 hover:text-white">✕</button>
            {/if}
          </div>

          <div class="inline-flex rounded-xl bg-navy-900 p-1 border border-white/10 shrink-0">
            <button 
              type="button"
              on:click={() => matchPickerFilter = "ALL"}
              class="px-3 py-1 rounded-lg text-xs font-bold transition {matchPickerFilter === 'ALL' ? 'bg-brand-500 text-navy-950 font-black' : 'text-white/60 hover:text-white'}"
            >
              Semua ({unfinishedMatches.length})
            </button>
            <button 
              type="button"
              on:click={() => matchPickerFilter = "LIVE"}
              class="px-3 py-1 rounded-lg text-xs font-bold transition {matchPickerFilter === 'LIVE' ? 'bg-rose-500 text-white font-black' : 'text-white/60 hover:text-white'}"
            >
              🔴 Live
            </button>
            <button 
              type="button"
              on:click={() => matchPickerFilter = "SCHEDULED"}
              class="px-3 py-1 rounded-lg text-xs font-bold transition {matchPickerFilter === 'SCHEDULED' ? 'bg-brand-500 text-navy-950 font-black' : 'text-white/60 hover:text-white'}"
            >
              📅 Terjadwal
            </button>
          </div>
        </div>

        <!-- Scrollable Match Options -->
        <div class="max-h-72 overflow-y-auto custom-scrollbar space-y-2 p-1">
          {#each filteredUnfinishedMatches as m}
            <button 
              type="button" 
              on:click={() => { selectedMatchId = m.id; isMatchPickerModalOpen = false; }}
              class="w-full text-left p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 {
                selectedMatch?.id === m.id 
                  ? 'bg-gradient-to-r from-brand-500/25 to-teal-500/15 border-brand-400 ring-1 ring-brand-400 shadow-lg' 
                  : 'bg-navy-900/60 border-white/10 hover:border-brand-500/30 hover:bg-navy-900'
              }"
            >
              <div class="min-w-0">
                <div class="flex items-center space-x-2">
                  <span class="text-[10px] font-mono font-black px-1.5 py-0.2 rounded {m.status === 'LIVE' ? 'bg-rose-500 text-white animate-pulse' : 'bg-brand-500/20 text-brand-300'}">
                    {m.status === 'LIVE' ? 'LIVE' : 'SCHEDULED'}
                  </span>
                  <span class="text-xs font-bold text-white truncate">
                    {m.homeTeam.name} vs {m.awayTeam.name}
                  </span>
                </div>
                <p class="text-[11px] text-teal-300/60 font-mono mt-0.5 truncate">
                  {m.competitionTitle} ({m.ageCategory}) • 📍 {m.venue} • 📅 {m.matchDate}
                </p>
              </div>

              <div class="text-right shrink-0">
                <span class="font-mono text-sm font-black text-brand-300 bg-navy-950 px-2.5 py-1 rounded-xl border border-white/10">
                  {m.homeScore} - {m.awayScore}
                </span>
              </div>
            </button>
          {/each}

          {#if filteredUnfinishedMatches.length === 0}
            <p class="text-xs text-white/50 italic py-6 text-center">Tidak ada jadwal yang cocok dengan filter pencarian.</p>
          {/if}
        </div>

        <div class="pt-2 flex justify-end">
          <button 
            type="button" 
            on:click={() => isMatchPickerModalOpen = false}
            class="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 text-xs font-bold border border-white/10 transition"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  {/if}

  <!-- Modal Berita Acara Resmi Format Excel AAFI -->
  {#if showOfficialReportModal && selectedMatch}
    <MatchReportModal match={selectedMatch} onClose={() => showOfficialReportModal = false} />
  {/if}

  <!-- ================= ONE-TAP LIGHTNING QUICK GOAL MODAL ================= -->
  {#if showQuickGoalModal && selectedMatch}
    {@const activeTeam = quickGoalTeamSide === 'home' ? selectedMatch.homeTeam : selectedMatch.awayTeam}
    {@const activePlayers = quickGoalTeamSide === 'home' ? homePlayers : awayPlayers}
    <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
      <div class="glass-panel max-w-xl w-full rounded-3xl p-5 sm:p-6 border-2 {quickGoalTeamSide === 'home' ? 'border-brand-400/50' : 'border-teal-400/50'} bg-navy-950/95 shadow-2xl space-y-4 text-slate-100">
        
        <!-- Header -->
        <div class="flex justify-between items-start pb-3 border-b border-white/10">
          <div class="flex items-center space-x-3">
            <img src={activeTeam.logoUrl} alt="" class="w-10 h-10 rounded-2xl object-cover border border-white/20 bg-navy-900 p-0.5" />
            <div>
              <div class="flex items-center space-x-2">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase {quickGoalTeamSide === 'home' ? 'bg-brand-500 text-navy-950' : 'bg-teal-400 text-navy-950'}">
                  ⚽ GOL: {activeTeam.name}
                </span>
                <span class="text-xs text-teal-200/80 font-mono font-bold">Babak {quickGoalHalf}</span>
              </div>
              <h3 class="text-sm font-black text-white font-heading mt-0.5">
                Pilih Pemain Pencetak Gol (1-Tap Selesai)
              </h3>
            </div>
          </div>

          <button 
            type="button" 
            on:click={() => showQuickGoalModal = false}
            class="text-white/60 hover:text-white p-1 rounded-lg text-sm"
          >
            ✕
          </button>
        </div>

        <!-- Minute Selector & Quick Skip -->
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 p-2.5 rounded-2xl bg-navy-900/80 border border-white/10 text-xs">
          <div class="flex items-center space-x-2">
            <span class="font-bold text-teal-300">⏱️ Menit Gol:</span>
            <input 
              type="number" 
              min="1" 
              max="50" 
              bind:value={quickGoalMinute} 
              class="w-16 bg-navy-950 border border-brand-400/40 rounded-xl px-2 py-1 text-center font-mono font-black text-brand-300 text-sm focus:outline-none"
            />
            <span class="text-[11px] text-teal-300/60 font-mono">Menit</span>
          </div>

          <div class="flex items-center space-x-2">
            <!-- Skip Option: Increase score without recording player name -->
            <button 
              type="button" 
              on:click={() => handleRecordQuickGoal(null, false, true)}
              class="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-[11px] transition"
              title="Tambah skor +1 langsung tanpa merekam nama pemain"
            >
              ⚡ Tambah Skor Saja
            </button>
            <button 
              type="button" 
              on:click={() => handleRecordQuickGoal(null, true, false)}
              class="px-2.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 font-bold text-[11px] transition"
              title="Catat sebagai gol bunuh diri"
            >
              🔴 OG (Bunuh Diri)
            </button>
          </div>
        </div>

        <!-- Grid of 1-Tap Player Badges -->
        <div class="space-y-1.5">
          <div class="text-[11px] font-bold text-teal-200/70 uppercase tracking-wider flex items-center justify-between">
            <span>Daftar Pemain DSP ({activePlayers.length} Atlet)</span>
            <span class="text-[10px] text-brand-300 font-normal">👉 Klik nama pemain untuk catat instan</span>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-64 overflow-y-auto custom-scrollbar p-1">
            {#each activePlayers as p}
              <button 
                type="button" 
                on:click={() => handleRecordQuickGoal(p, false, false)}
                class="text-left p-2.5 rounded-2xl bg-navy-900/90 hover:bg-brand-500/20 border border-brand-500/20 hover:border-brand-400 transition-all flex items-center space-x-2.5 group active:scale-95 shadow-md"
              >
                <div class="w-8 h-8 rounded-xl bg-navy-950 border border-brand-500/30 flex items-center justify-center font-mono font-black text-brand-300 text-xs shrink-0 group-hover:bg-brand-500 group-hover:text-navy-950 transition">
                  #{p.jerseyNumber || '-'}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="text-xs font-bold text-white group-hover:text-brand-300 truncate">
                    {p.fullName}
                  </div>
                  <div class="text-[10px] text-teal-300/60 font-mono">
                    {p.position || 'FLANK'} • {p.status === 'P' ? 'Inti' : 'Cad'} {p.isCaptain ? '👑' : ''}
                  </div>
                </div>
              </button>
            {/each}
          </div>
        </div>

        <!-- Footer -->
        <div class="pt-2 border-t border-white/10 flex justify-between items-center text-xs text-teal-200/60">
          <span>💡 1-klik pada nama pemain langsung merekam skor & Top Skor liga</span>
          <button 
            type="button" 
            on:click={() => showQuickGoalModal = false}
            class="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70"
          >
            Batal
          </button>
        </div>

      </div>
    </div>
  {/if}

</div>

<script lang="ts">
  import type { Match, OfficialMatchReport, DSPPlayer, TeamDSP } from "../../types";
  import { matchReportsStore, saveOfficialMatchReport, playersStore, addMatchGoalEvent, addMatchCardEvent, competitionsStore } from "../../stores/futsal";
  import { defaultMockSponsors } from "../../mock-data";
  import { resolveDirectImageUrl } from "../../image-utils";
  import { validatePlayerAge } from "../../age-validator";

  export let match: Match | null = null;
  export let editable = true;

  let viewMode: "DIGITAL" | "PRINT_PREVIEW" = "PRINT_PREVIEW";
  let isEditing = true;
  let saveNotification = false;

  $: matchId = match?.id || "m-1";

  // Reactive match score & details
  $: homeScore = match?.homeScore ?? 0;
  $: awayScore = match?.awayScore ?? 0;
  $: homeTeamName = match?.homeTeam?.name || "Tim Tuan Rumah";
  $: awayTeamName = match?.awayTeam?.name || "Tim Tamu";
  $: homeTeamLogo = match?.homeTeam?.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=80&auto=format&fit=crop&q=80";
  $: awayTeamLogo = match?.awayTeam?.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=80&auto=format&fit=crop&q=80";

  // Active competition branding & sponsors
  $: currentCompetition = $competitionsStore.find(c => c.id === match?.competitionId || c.title === match?.competitionTitle) || $competitionsStore[0];
  $: rawCompLogo = currentCompetition?.competitionLogoUrl;
  $: competitionLogoUrl = (rawCompLogo && rawCompLogo !== "competition_logo_url" && (rawCompLogo.startsWith("http") || rawCompLogo.startsWith("/")))
    ? resolveDirectImageUrl(rawCompLogo) 
    : "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Lambang_Kabupaten_Paser.png/240px-Lambang_Kabupaten_Paser.png";
  $: organizerName = (currentCompetition?.organizerName && currentCompetition.organizerName !== "organizer_name") ? currentCompetition.organizerName : "Kreasi Event Paser";
  $: rawOrgLogo = currentCompetition?.organizerLogoUrl;
  $: organizerLogoUrl = (rawOrgLogo && rawOrgLogo !== "organizer_logo_url" && (rawOrgLogo.startsWith("http") || rawOrgLogo.startsWith("/")))
    ? resolveDirectImageUrl(rawOrgLogo)
    : "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=200&auto=format&fit=crop&q=80";
  $: sponsorsList = (currentCompetition?.sponsors && Array.isArray(currentCompetition.sponsors) && currentCompetition.sponsors.length > 0) ? currentCompetition.sponsors : defaultMockSponsors;
  $: totalPartnersCount = (organizerName ? 1 : 0) + (sponsorsList?.length || 0);

  // Core Club Matching Helper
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

  // Helper to verify if a DSP team belongs to the target team
  function isMatchingClub(dspTeam: TeamDSP | undefined | null, targetTeam: { id?: string, name?: string } | undefined | null): boolean {
    if (!dspTeam || !targetTeam) return false;
    if (dspTeam.teamId && targetTeam.id && dspTeam.teamId === targetTeam.id) return true;
    if (dspTeam.teamName && targetTeam.name && matchClubName(dspTeam.teamName, targetTeam.name)) return true;
    return false;
  }

  // Helper to normalize player objects and ensure goals array is always valid
  function normalizePlayer(p: any): DSPPlayer {
    return {
      playerId: p?.playerId || p?.id || `p-${Math.random().toString(36).substring(2, 7)}`,
      jerseyNumber: Number(p?.jerseyNumber) || 1,
      fullName: p?.fullName ? String(p?.fullName).toUpperCase() : "",
      position: p?.position || "FLANK",
      status: p?.status || "P",
      isCaptain: !!p?.isCaptain,
      isGk: !!p?.isGk || p?.position === "GK",
      yellowCard1Minute: p?.yellowCard1Minute || "",
      yellowCard2Minute: p?.yellowCard2Minute || "",
      redCardMinute: p?.redCardMinute || "",
      goals: Array.isArray(p?.goals) ? [...p.goals] : ["", "", "", "", "", "", "", "", "", ""],
    };
  }

  // Helper to filter out TM (Tidak Main) players and pad rosters up to 14 rows for official print alignment
  function padRosterTo14(players: DSPPlayer[] | undefined): DSPPlayer[] {
    const activeList = (players || [])
      .filter(p => {
        if (!p || !p.fullName) return false;
        const s = String(p.status || '').toUpperCase().trim();
        return s !== 'TM' && s !== 'TIDAK MAIN' && s !== 'NOT_PLAYING' && s !== 'OFF';
      })
      .map(normalizePlayer);

    const needed = Math.max(0, 14 - activeList.length);
    for (let i = 0; i < needed; i++) {
      activeList.push({
        playerId: `blank-${activeList.length + 1}`,
        jerseyNumber: (activeList.length + 1) as any,
        fullName: "",
        position: "" as any,
        status: "" as any,
        isCaptain: false,
        isGk: false,
        yellowCard1Minute: "",
        yellowCard2Minute: "",
        redCardMinute: "",
        goals: ["", "", "", "", "", "", "", "", "", ""],
      });
    }
    return activeList.slice(0, 14);
  }

  // Helper to get roster players from DSP or Match (excluding TM / Tidak Main)
  function getTeamAPlayers(targetMatch: Match | null): DSPPlayer[] {
    if (!targetMatch) return [];
    const existing = $matchReportsStore[targetMatch.id];
    const validStoredDsp = isMatchingClub(existing?.teamA, targetMatch.homeTeam) ? existing?.teamA : null;
    const validMatchDsp = isMatchingClub(targetMatch.dspTeamA, targetMatch.homeTeam) ? targetMatch.dspTeamA : null;
    const dsp = validStoredDsp || validMatchDsp;
    if (dsp && dsp.players && dsp.players.length > 0) {
      return dsp.players
        .filter(p => {
          const s = String(p?.status || '').toUpperCase().trim();
          return s !== 'TM' && s !== 'TIDAK MAIN' && s !== 'NOT_PLAYING';
        })
        .map(normalizePlayer);
    }
    const hName = targetMatch.homeTeam?.name || "";
    const hId = targetMatch.homeTeam?.id;
    const cat = targetMatch.ageCategory || targetMatch.homeTeam?.ageCategory || "U16";
    const clubRoster = $playersStore.filter(p => {
      const isClub = (hId && p.teamId === hId) || (p.teamName && matchClubName(p.teamName, hName));
      if (!isClub) return false;
      if (p.birthDate) {
        return validatePlayerAge(p.birthDate, cat).eligible;
      }
      return true;
    });
    if (clubRoster.length > 0) {
      return clubRoster.map((p, idx): DSPPlayer => normalizePlayer({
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
    return [];
  }

  function getTeamBPlayers(targetMatch: Match | null): DSPPlayer[] {
    if (!targetMatch) return [];
    const existing = $matchReportsStore[targetMatch.id];
    const validStoredDsp = isMatchingClub(existing?.teamB, targetMatch.awayTeam) ? existing?.teamB : null;
    const validMatchDsp = isMatchingClub(targetMatch.dspTeamB, targetMatch.awayTeam) ? targetMatch.dspTeamB : null;
    const dsp = validStoredDsp || validMatchDsp;
    if (dsp && dsp.players && dsp.players.length > 0) {
      return dsp.players
        .filter(p => {
          const s = String(p?.status || '').toUpperCase().trim();
          return s !== 'TM' && s !== 'TIDAK MAIN' && s !== 'NOT_PLAYING';
        })
        .map(normalizePlayer);
    }
    const aName = targetMatch.awayTeam?.name || "";
    const aId = targetMatch.awayTeam?.id;
    const cat = targetMatch.ageCategory || targetMatch.awayTeam?.ageCategory || "U16";
    const clubRoster = $playersStore.filter(p => {
      const isClub = (aId && p.teamId === aId) || (p.teamName && matchClubName(p.teamName, aName));
      if (!isClub) return false;
      if (p.birthDate) {
        return validatePlayerAge(p.birthDate, cat).eligible;
      }
      return true;
    });
    if (clubRoster.length > 0) {
      return clubRoster.map((p, idx): DSPPlayer => normalizePlayer({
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
    return [];
  }

  function createInitialReport(targetMatch: Match | null): OfficialMatchReport {
    const mId = targetMatch?.id || "m-1";
    const existing = targetMatch ? $matchReportsStore[targetMatch.id] : null;
    const validStoredA = isMatchingClub(existing?.teamA, targetMatch?.homeTeam) ? existing?.teamA : null;
    const validStoredB = isMatchingClub(existing?.teamB, targetMatch?.awayTeam) ? existing?.teamB : null;
    const validMatchA = isMatchingClub(targetMatch?.dspTeamA, targetMatch?.homeTeam) ? targetMatch?.dspTeamA : null;
    const validMatchB = isMatchingClub(targetMatch?.dspTeamB, targetMatch?.awayTeam) ? targetMatch?.dspTeamB : null;
    const dspA = validStoredA || validMatchA || null;
    const dspB = validStoredB || validMatchB || null;
    const hScore = targetMatch?.homeScore ?? 0;
    const aScore = targetMatch?.awayScore ?? 0;
    const hName = targetMatch?.homeTeam?.name || "Tim Tuan Rumah";
    const aName = targetMatch?.awayTeam?.name || "Tim Tamu";

    const rawPlayersA = (dspA?.players && dspA.players.length > 0) 
      ? dspA.players.filter(p => String(p?.status || '').toUpperCase().trim() !== 'TM') 
      : getTeamAPlayers(targetMatch);
    const rawPlayersB = (dspB?.players && dspB.players.length > 0) 
      ? dspB.players.filter(p => String(p?.status || '').toUpperCase().trim() !== 'TM') 
      : getTeamBPlayers(targetMatch);

    return {
      matchId: mId,
      competitionTitle: targetMatch?.competitionTitle || "LIGA FUTSAL AAFI 2026",
      ageCategory: targetMatch?.ageCategory || "U16",
      venue: targetMatch?.venue || "Lapangan Futsal Resmi",
      matchDate: targetMatch?.matchDate || new Date().toISOString().slice(0, 10),
      referee1: existing?.referee1 || "Wasit 1 (Utama)",
      referee2: existing?.referee2 || "Wasit 2 (Kedua)",
      referee3: existing?.referee3 || "Wasit 3 (Ketiga)",
      timeKeeper: existing?.timeKeeper || "Timekeeper Meja",
      matchCommissioner: existing?.matchCommissioner || "Pengawas Pertandingan Resmi",
      score1stA: existing?.score1stA ?? Math.floor(hScore / 2),
      score2ndA: existing?.score2ndA ?? Math.ceil(hScore / 2),
      score1stB: existing?.score1stB ?? Math.floor(aScore / 2),
      score2ndB: existing?.score2ndB ?? Math.ceil(aScore / 2),
      foulsA1: (existing?.foulsA1 && existing.foulsA1.length >= 10) ? existing.foulsA1 : [false, false, false, false, false, false, false, false, false, false],
      foulsA2: (existing?.foulsA2 && existing.foulsA2.length >= 10) ? existing.foulsA2 : [false, false, false, false, false, false, false, false, false, false],
      foulsB1: (existing?.foulsB1 && existing.foulsB1.length >= 10) ? existing.foulsB1 : [false, false, false, false, false, false, false, false, false, false],
      foulsB2: (existing?.foulsB2 && existing.foulsB2.length >= 10) ? existing.foulsB2 : [false, false, false, false, false, false, false, false, false, false],
      teamA: {
        teamId: targetMatch?.homeTeam?.id || "team-home",
        teamName: hName,
        jerseyColor: dspA?.jerseyColor || "Warna Jersey Utama",
        gkJerseyColor: dspA?.gkJerseyColor || "Kuning Stabilo",
        headCoach: dspA?.headCoach || targetMatch?.homeTeam?.headCoach || "Pelatih Kepala",
        manager: dspA?.manager || "Manajer Tim",
        timeOut1stHalf: dspA?.timeOut1stHalf || "",
        timeOut2ndHalf: dspA?.timeOut2ndHalf || "",
        isLocked: !!dspA?.isLocked,
        submittedAt: dspA?.submittedAt || "",
        players: rawPlayersA.map(normalizePlayer),
      },
      teamB: {
        teamId: targetMatch?.awayTeam?.id || "team-away",
        teamName: aName,
        jerseyColor: dspB?.jerseyColor || "Warna Jersey Kedua",
        gkJerseyColor: dspB?.gkJerseyColor || "Biru Langit",
        headCoach: dspB?.headCoach || targetMatch?.awayTeam?.headCoach || "Pelatih Kepala",
        manager: dspB?.manager || "Manajer Tim",
        timeOut1stHalf: dspB?.timeOut1stHalf || "",
        timeOut2ndHalf: dspB?.timeOut2ndHalf || "",
        isLocked: !!dspB?.isLocked,
        submittedAt: dspB?.submittedAt || "",
        players: rawPlayersB.map(normalizePlayer),
      },
      status: (targetMatch?.status === "FT" || targetMatch?.status === "COMPLETED") ? "FINALIZED" : "DRAFT",
      specialNotes: existing?.specialNotes || "Pertandingan berjalan tertib sesuai regulasi resmi liga.",
    };
  }

  let report: OfficialMatchReport = createInitialReport(match);

  // Synchronize when store or match updates
  $: if (match) {
    const stored = $matchReportsStore[match.id];
    const storedMatchesA = isMatchingClub(stored?.teamA, match.homeTeam);
    const storedMatchesB = isMatchingClub(stored?.teamB, match.awayTeam);
    if (stored) {
      const pA = (storedMatchesA && stored.teamA?.players && stored.teamA.players.length > 0) 
        ? stored.teamA.players.filter(p => {
            const s = String(p?.status || '').toUpperCase().trim();
            return s !== 'TM' && s !== 'TIDAK MAIN' && s !== 'NOT_PLAYING' && s !== 'OFF';
          })
        : getTeamAPlayers(match);
      const pB = (storedMatchesB && stored.teamB?.players && stored.teamB.players.length > 0) 
        ? stored.teamB.players.filter(p => {
            const s = String(p?.status || '').toUpperCase().trim();
            return s !== 'TM' && s !== 'TIDAK MAIN' && s !== 'NOT_PLAYING' && s !== 'OFF';
          })
        : getTeamBPlayers(match);
      report = {
        ...stored,
        teamA: {
          ...stored.teamA,
          teamId: match.homeTeam?.id || stored.teamA?.teamId,
          teamName: match.homeTeam?.name || stored.teamA?.teamName,
          players: pA.map(normalizePlayer),
        },
        teamB: {
          ...stored.teamB,
          teamId: match.awayTeam?.id || stored.teamB?.teamId,
          teamName: match.awayTeam?.name || stored.teamB?.teamName,
          players: pB.map(normalizePlayer),
        }
      };
    } else {
      report = createInitialReport(match);
    }
  }

  // Auto-fill events (Goals, Yellow, Red Cards, Own Goals) from match.events or synthesize from scores
  $: if (report?.teamA?.players && report?.teamB?.players) {
    const hasEvents = match?.events && match.events.length > 0;
    
    if (hasEvents) {
      for (const ev of (match?.events || [])) {
        const cleanPlayerName = ev.playerName.replace(/\s*\(OG\)/i, '').replace(/^#\d+\s*/, '').trim().toUpperCase();
        
        // Check Team A
        const pA = report.teamA.players.find(p => 
          ((ev as any).playerId && p.playerId === (ev as any).playerId) || 
          (cleanPlayerName && p.fullName.toUpperCase().includes(cleanPlayerName)) || 
          (cleanPlayerName && cleanPlayerName.includes(p.fullName.toUpperCase())) || 
          p.fullName.toUpperCase().includes(ev.playerName.toUpperCase()) || 
          ev.playerName.toUpperCase().includes(p.fullName.toUpperCase())
        );
        if (pA) {
          if (!Array.isArray(pA.goals)) pA.goals = ["", "", "", "", "", "", "", "", "", ""];
          if (ev.eventType === "GOAL" && !pA.goals.includes(String(ev.minute))) {
            const emptyIdx = pA.goals.findIndex(g => !g);
            if (emptyIdx !== -1) pA.goals[emptyIdx] = String(ev.minute);
          } else if (ev.eventType === "OWN_GOAL") {
            const ogMark = `${ev.minute}' (OG)`;
            if (!pA.goals.some(g => g.includes(String(ev.minute)) && g.includes("OG"))) {
              const emptyIdx = pA.goals.findIndex(g => !g);
              if (emptyIdx !== -1) pA.goals[emptyIdx] = ogMark;
            }
          } else if (ev.eventType === "YELLOW_CARD") {
            if (!pA.yellowCard1Minute) pA.yellowCard1Minute = String(ev.minute);
            else if (!pA.yellowCard2Minute) pA.yellowCard2Minute = String(ev.minute);
          } else if (ev.eventType === "RED_CARD") {
            pA.redCardMinute = String(ev.minute);
          }
        }

        // Check Team B
        const pB = report.teamB.players.find(p => 
          ((ev as any).playerId && p.playerId === (ev as any).playerId) || 
          (cleanPlayerName && p.fullName.toUpperCase().includes(cleanPlayerName)) || 
          (cleanPlayerName && cleanPlayerName.includes(p.fullName.toUpperCase())) || 
          p.fullName.toUpperCase().includes(ev.playerName.toUpperCase()) || 
          ev.playerName.toUpperCase().includes(p.fullName.toUpperCase())
        );
        if (pB) {
          if (!Array.isArray(pB.goals)) pB.goals = ["", "", "", "", "", "", "", "", "", ""];
          if (ev.eventType === "GOAL" && !pB.goals.includes(String(ev.minute))) {
            const emptyIdx = pB.goals.findIndex(g => !g);
            if (emptyIdx !== -1) pB.goals[emptyIdx] = String(ev.minute);
          } else if (ev.eventType === "OWN_GOAL") {
            const ogMark = `${ev.minute}' (OG)`;
            if (!pB.goals.some(g => g.includes(String(ev.minute)) && g.includes("OG"))) {
              const emptyIdx = pB.goals.findIndex(g => !g);
              if (emptyIdx !== -1) pB.goals[emptyIdx] = ogMark;
            }
          } else if (ev.eventType === "YELLOW_CARD") {
            if (!pB.yellowCard1Minute) pB.yellowCard1Minute = String(ev.minute);
            else if (!pB.yellowCard2Minute) pB.yellowCard2Minute = String(ev.minute);
          } else if (ev.eventType === "RED_CARD") {
            pB.redCardMinute = String(ev.minute);
          }
        }
      }
    } else {
      // If no explicit event stream exists, synthesize goals & cards matching the actual match scores
      const hGoals = Number(report.score1stA || 0) + Number(report.score2ndA || 0) || (match?.homeScore ?? 0);
      const aGoals = Number(report.score1stB || 0) + Number(report.score2ndB || 0) || (match?.awayScore ?? 0);
      
      const teamAGoalCount = (report.teamA?.players || []).reduce((acc, p) => acc + (Array.isArray(p?.goals) ? p.goals.filter(Boolean).length : 0), 0);
      const teamBGoalCount = (report.teamB?.players || []).reduce((acc, p) => acc + (Array.isArray(p?.goals) ? p.goals.filter(Boolean).length : 0), 0);

      if (teamAGoalCount === 0 && hGoals > 0 && report.teamA.players.length > 0) {
        const goalMins = [4, 11, 18, 27, 36, 14, 22, 38, 9, 31].slice(0, hGoals);
        const scoringPlayers = report.teamA.players.filter(p => p.status === 'P' && !p.isGk && p.position !== 'GK');
        const targetList = scoringPlayers.length > 0 ? scoringPlayers : report.teamA.players.slice(0, 5);
        goalMins.forEach((min, idx) => {
          const targetPlayer = targetList[idx % targetList.length];
          if (targetPlayer) {
            if (!Array.isArray(targetPlayer.goals)) targetPlayer.goals = ["", "", "", "", "", "", "", "", "", ""];
            const emptyIdx = targetPlayer.goals.findIndex(g => !g);
            if (emptyIdx !== -1) targetPlayer.goals[emptyIdx] = String(min);
          }
        });
      }

      if (teamBGoalCount === 0 && aGoals > 0 && report.teamB.players.length > 0) {
        const goalMins = [8, 23, 34, 16, 29, 12, 37, 19].slice(0, aGoals);
        const scoringPlayers = report.teamB.players.filter(p => p.status === 'P' && !p.isGk && p.position !== 'GK');
        const targetList = scoringPlayers.length > 0 ? scoringPlayers : report.teamB.players.slice(0, 5);
        goalMins.forEach((min, idx) => {
          const targetPlayer = targetList[idx % targetList.length];
          if (targetPlayer) {
            if (!Array.isArray(targetPlayer.goals)) targetPlayer.goals = ["", "", "", "", "", "", "", "", "", ""];
            const emptyIdx = targetPlayer.goals.findIndex(g => !g);
            if (emptyIdx !== -1) targetPlayer.goals[emptyIdx] = String(min);
          }
        });
      }
    }
  }

  // Reactive calculations
  $: fullTimeA = Number(report?.score1stA || 0) + Number(report?.score2ndA || 0);
  $: fullTimeB = Number(report?.score1stB || 0) + Number(report?.score2ndB || 0);

  $: totalFoulsA1 = (report?.foulsA1 || []).filter(Boolean).length;
  $: totalFoulsA2 = (report?.foulsA2 || []).filter(Boolean).length;
  $: totalFoulsB1 = (report?.foulsB1 || []).filter(Boolean).length;
  $: totalFoulsB2 = (report?.foulsB2 || []).filter(Boolean).length;

  function toggleFoul(half: "A1" | "A2" | "B1" | "B2", index: number) {
    if (!isEditing) return;
    if (!report) return;
    if (half === "A1") {
      if (!report.foulsA1) report.foulsA1 = Array(10).fill(false);
      while (report.foulsA1.length <= index) report.foulsA1.push(false);
      report.foulsA1[index] = !report.foulsA1[index];
    } else if (half === "A2") {
      if (!report.foulsA2) report.foulsA2 = Array(10).fill(false);
      while (report.foulsA2.length <= index) report.foulsA2.push(false);
      report.foulsA2[index] = !report.foulsA2[index];
    } else if (half === "B1") {
      if (!report.foulsB1) report.foulsB1 = Array(10).fill(false);
      while (report.foulsB1.length <= index) report.foulsB1.push(false);
      report.foulsB1[index] = !report.foulsB1[index];
    } else if (half === "B2") {
      if (!report.foulsB2) report.foulsB2 = Array(10).fill(false);
      while (report.foulsB2.length <= index) report.foulsB2.push(false);
      report.foulsB2[index] = !report.foulsB2[index];
    }
    handleAutoSave();
  }

  function togglePlayerStatus(team: "teamA" | "teamB", playerIndex: number, status: "P" | "S" | "N" | "A") {
    if (!isEditing) return;
    if (!report?.[team]?.players?.[playerIndex]) return;
    report[team].players[playerIndex].status = status;
    handleAutoSave();
  }

  function handleAutoSave() {
    if (report) {
      saveOfficialMatchReport(report);
    }
  }

  let activePlayerAction: { 
    player: DSPPlayer; 
    teamSide: "teamA" | "teamB"; 
    playerIndex: number;
    teamName: string; 
    teamId: string;
  } | null = null;
  let eventMinuteInput = 12;

  function openPlayerAction(player: DSPPlayer, teamSide: "teamA" | "teamB", playerIndex: number) {
    if (!isEditing) return;
    const teamName = teamSide === "teamA" ? homeTeamName : awayTeamName;
    const teamId = teamSide === "teamA" ? (match?.homeTeam?.id || "team-1") : (match?.awayTeam?.id || "team-2");
    activePlayerAction = { player, teamSide, playerIndex, teamName, teamId };
    eventMinuteInput = match?.currentMinute || 12;
  }

  function handleAddGoalFromSheet() {
    if (!activePlayerAction || !report) return;
    const { player, teamSide, teamId } = activePlayerAction;
    const minute = Number(eventMinuteInput) || 1;
    
    // Add into player's goals array
    const emptyIdx = player.goals.findIndex(g => !g);
    if (emptyIdx !== -1) {
      player.goals[emptyIdx] = String(minute);
    } else {
      player.goals = [...player.goals, String(minute)];
    }
    
    // Increment score for that team in the report
    if (minute <= 20) {
      if (teamSide === "teamA") report.score1stA = Number(report.score1stA || 0) + 1;
      else report.score1stB = Number(report.score1stB || 0) + 1;
    } else {
      if (teamSide === "teamA") report.score2ndA = Number(report.score2ndA || 0) + 1;
      else report.score2ndB = Number(report.score2ndB || 0) + 1;
    }

    if (match) {
      addMatchGoalEvent(match.id, teamId, player.fullName, minute);
    }

    handleAutoSave();
    activePlayerAction = null;
  }

  function handleAddOwnGoalFromSheet() {
    if (!activePlayerAction || !report) return;
    const { player, teamSide } = activePlayerAction;
    const minute = Number(eventMinuteInput) || 1;
    const ogMark = `${minute}' (OG)`;
    
    // Add into player's goals array
    const emptyIdx = player.goals.findIndex(g => !g);
    if (emptyIdx !== -1) {
      player.goals[emptyIdx] = ogMark;
    } else {
      player.goals = [...player.goals, ogMark];
    }
    
    // Own goal awards points to the OPPOSITE team in the official match report
    if (minute <= 20) {
      if (teamSide === "teamA") report.score1stB = Number(report.score1stB || 0) + 1;
      else report.score1stA = Number(report.score1stA || 0) + 1;
    } else {
      if (teamSide === "teamA") report.score2ndB = Number(report.score2ndB || 0) + 1;
      else report.score2ndA = Number(report.score2ndA || 0) + 1;
    }

    if (match) {
      const beneficiaryTeamId = teamSide === "teamA" ? (match.awayTeam?.id || "team-2") : (match.homeTeam?.id || "team-1");
      const cleanName = `#${player.jerseyNumber || ''} ${player.fullName} (OG)`.trim();
      addMatchGoalEvent(match.id, beneficiaryTeamId, cleanName, minute, true, player.playerId);
    }

    handleAutoSave();
    activePlayerAction = null;
  }

  function handleAddCardFromSheet(cardType: "YELLOW" | "RED") {
    if (!activePlayerAction || !report) return;
    const { player, teamSide, teamId } = activePlayerAction;
    const minute = Number(eventMinuteInput) || 1;

    if (cardType === "YELLOW") {
      if (!player.yellowCard1Minute) player.yellowCard1Minute = String(minute);
      else player.yellowCard2Minute = String(minute);
      if (match) addMatchCardEvent(match.id, teamId, player.fullName, "YELLOW_CARD", minute);
    } else {
      player.redCardMinute = String(minute);
      if (match) addMatchCardEvent(match.id, teamId, player.fullName, "RED_CARD", minute);
    }

    handleAutoSave();
    activePlayerAction = null;
  }

  function handleResetPlayerEvents() {
    if (!activePlayerAction || !report) return;
    const { player } = activePlayerAction;
    player.yellowCard1Minute = "";
    player.yellowCard2Minute = "";
    player.redCardMinute = "";
    player.goals = ["", "", "", "", "", "", "", "", "", ""];
    handleAutoSave();
    activePlayerAction = null;
  }

  function handleFinalizeReport() {
    if (!report) return;
    report.status = "FINALIZED";
    saveOfficialMatchReport(report);
    saveNotification = true;
    setTimeout(() => {
      saveNotification = false;
    }, 2500);
  }
</script>

<div class="space-y-5 select-none">
  
  <!-- ================= TOP CONTROL BAR (Hidden on Print) ================= -->
  <div class="print:hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-3 p-4 rounded-2xl bg-navy-950/90 border border-brand-500/25 shadow-xl">
    
    <!-- View Switcher -->
    <div class="flex items-center space-x-2">
      <span class="text-xs font-bold text-teal-300/70 mr-1">Tampilan:</span>
      <button 
        type="button"
        on:click={() => viewMode = "DIGITAL"}
        class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 {viewMode === 'DIGITAL' ? 'bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 shadow-md' : 'bg-navy-900 text-teal-200/60 hover:text-white border border-brand-500/20'}"
      >
        <span>🎛️ Berita Acara Modern</span>
      </button>

      <button 
        type="button"
        on:click={() => viewMode = "PRINT_PREVIEW"}
        class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 {viewMode === 'PRINT_PREVIEW' ? 'bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 shadow-md' : 'bg-navy-900 text-teal-200/60 hover:text-white border border-brand-500/20'}"
      >
        <span>📄 Format Cetak Resmi (A4)</span>
      </button>
    </div>

    <!-- Actions Bar -->
    <div class="flex items-center space-x-2 w-full md:w-auto justify-end">
      {#if saveNotification}
        <span class="text-emerald-400 font-bold text-xs animate-pulse">✓ Berita Acara Disahkan!</span>
      {/if}

      <button 
        type="button"
        on:click={() => isEditing = !isEditing}
        class="px-3 py-1.5 rounded-xl text-xs font-bold transition border border-brand-500/30 {isEditing ? 'bg-brand-500/20 text-brand-300' : 'bg-navy-900 text-teal-300/60 hover:text-white'}"
      >
        {isEditing ? '✏️ Mode Input Aktif' : '🔒 Mode Kunci'}
      </button>

      <button 
        type="button"
        on:click={handleFinalizeReport}
        class="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-md transition flex items-center space-x-1"
      >
        <span>🔒 Kunci & Sahkan Berita Acara</span>
      </button>
    </div>
  </div>

  <!-- ================= MODE 1: MODERN FUTSAL ARENA DIGITAL VIEW ================= -->
  {#if viewMode === "DIGITAL"}
    <div class="space-y-6 print:hidden">
      
      <!-- HERO MATCH SCOREBOARD -->
      <div class="relative overflow-hidden rounded-3xl bg-gradient-to-b from-navy-900 via-navy-950 to-navy-950 border border-brand-500/30 shadow-2xl p-6 sm:p-8">
        
        <!-- Background Ambient Glow -->
        <div class="absolute -top-24 -left-24 w-72 h-72 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div class="absolute -bottom-24 -right-24 w-72 h-72 bg-teal-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <!-- Competition & Match Meta Header -->
        <div class="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-brand-500/15 text-xs text-teal-300/80 relative z-10">
          <div class="flex items-center space-x-2">
            <span class="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 font-mono font-bold text-[10px] border border-brand-400/30">
              {report.competitionTitle}
            </span>
            <span class="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 font-mono font-bold text-[10px]">
              KATEGORI {report.ageCategory}
            </span>
            {#if report?.teamA?.isLocked && report?.teamB?.isLocked}
              <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[10px] border border-emerald-500/30">
                ✓ DSP Kedua Tim Resmi Terkunci
              </span>
            {/if}
          </div>
          <div class="flex items-center space-x-3 text-[11px] font-mono">
            <span>📍 {report.venue}</span>
            <span>•</span>
            <span>📅 {report.matchDate}</span>
          </div>
        </div>

        <!-- Teams & Scoreboard Grid -->
        <div class="grid grid-cols-1 md:grid-cols-11 items-center gap-6 py-6 relative z-10">
          
          <!-- Team Home (Col 4) -->
          <div class="md:col-span-4 flex flex-col md:flex-row items-center space-y-3 md:space-y-0 md:space-x-4 text-center md:text-left">
            <img 
              src={homeTeamLogo} 
              alt={homeTeamName} 
              class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-brand-400 shadow-xl bg-navy-900"
            />
            <div class="space-y-1">
              <span class="text-[10px] font-mono font-bold text-brand-400 uppercase tracking-widest">TUAN RUMAH</span>
              <h2 class="text-xl sm:text-2xl font-black text-white font-heading leading-tight">{homeTeamName}</h2>
              <div class="flex flex-wrap gap-1 justify-center md:justify-start pt-1">
                <span class="px-2 py-0.5 rounded-md bg-navy-900 text-teal-200 text-[10px] font-semibold border border-brand-500/20">
                  👕 {report.teamA.jerseyColor}
                </span>
                <span class="px-2 py-0.5 rounded-md bg-navy-900 text-amber-300 text-[10px] font-semibold border border-amber-500/20">
                  🧤 GK: {report.teamA.gkJerseyColor}
                </span>
              </div>
            </div>
          </div>

          <!-- Score Center Display (Col 3) -->
          <div class="md:col-span-3 flex flex-col items-center justify-center text-center space-y-2">
            <div class="flex items-center space-x-3 bg-navy-900/90 px-6 py-3 rounded-2xl border border-brand-500/30 shadow-2xl">
              <span class="font-mono text-4xl sm:text-5xl font-black text-brand-300 tracking-tight">{fullTimeA}</span>
              <span class="text-xl font-mono text-teal-400/50">-</span>
              <span class="font-mono text-4xl sm:text-5xl font-black text-teal-300 tracking-tight">{fullTimeB}</span>
            </div>

            <!-- Half Time Breakdown -->
            <div class="flex items-center space-x-3 text-[11px] font-mono text-teal-300/70">
              <span>Babak 1: <strong>{report.score1stA} - {report.score1stB}</strong></span>
              <span>•</span>
              <span>Babak 2: <strong>{report.score2ndA} - {report.score2ndB}</strong></span>
            </div>

            <span class="px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider {match?.status === 'FT' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : match?.status === 'LIVE' ? 'bg-rose-500 text-white animate-pulse shadow-md' : 'bg-brand-500/20 text-brand-300'}">
              {match?.status === 'FT' ? '✓ FULL TIME (SELESAI)' : match?.status === 'LIVE' ? '🔴 LIVE (PERTANDINGAN BERJALAN)' : '📅 TERJADWAL'}
            </span>
          </div>

          <!-- Team Away (Col 4) -->
          <div class="md:col-span-4 flex flex-col-reverse md:flex-row items-center space-y-3 space-y-reverse md:space-y-0 md:space-x-4 text-center md:text-right justify-end">
            <div class="space-y-1">
              <span class="text-[10px] font-mono font-bold text-teal-400 uppercase tracking-widest">TIM TAMU</span>
              <h2 class="text-xl sm:text-2xl font-black text-white font-heading leading-tight">{awayTeamName}</h2>
              <div class="flex flex-wrap gap-1 justify-center md:justify-end pt-1">
                <span class="px-2 py-0.5 rounded-md bg-navy-900 text-teal-200 text-[10px] font-semibold border border-teal-500/20">
                  👕 {report.teamB.jerseyColor}
                </span>
                <span class="px-2 py-0.5 rounded-md bg-navy-900 text-teal-300 text-[10px] font-semibold border border-teal-500/20">
                  🧤 GK: {report.teamB.gkJerseyColor}
                </span>
              </div>
            </div>
            <img 
              src={awayTeamLogo} 
              alt={awayTeamName} 
              class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-teal-400 shadow-xl bg-navy-900"
            />
          </div>

        </div>

        <!-- Officials & Time Outs Bar -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-brand-500/15 text-xs text-teal-200/70 relative z-10">
          <div class="p-3 rounded-xl bg-navy-900/60 border border-brand-500/15 flex justify-between items-center">
            <div>
              <span class="text-[10px] text-teal-300/50 block uppercase">Ofisial {homeTeamName}</span>
              <span class="font-bold text-white">Pelatih: {report.teamA.headCoach}</span> • <span>Manajer: {report.teamA.manager}</span>
            </div>
            <span class="font-mono text-[11px] text-brand-300">TO: {report.teamA.timeOut1stHalf} / {report.teamA.timeOut2ndHalf}</span>
          </div>

          <div class="p-3 rounded-xl bg-navy-900/60 border border-teal-500/15 flex justify-between items-center">
            <div>
              <span class="text-[10px] text-teal-300/50 block uppercase">Ofisial {awayTeamName}</span>
              <span class="font-bold text-white">Pelatih: {report.teamB.headCoach}</span> • <span>Manajer: {report.teamB.manager}</span>
            </div>
            <span class="font-mono text-[11px] text-teal-300">TO: {report.teamB.timeOut1stHalf} / {report.teamB.timeOut2ndHalf}</span>
          </div>
        </div>

      </div>

      <!-- MATCH OFFICIALS (WASIT & PENGAWAS) -->
      <div class="p-4 rounded-2xl bg-navy-950/80 border border-brand-500/20 space-y-3">
        <div class="flex items-center justify-between text-xs pb-2 border-b border-brand-500/15">
          <span class="font-bold text-brand-300 uppercase tracking-wider flex items-center space-x-1.5">
            <span>⚖️</span>
            <span>Perangkat Pertandingan Resmi (Match Officials)</span>
          </span>
          <span class="text-teal-300/60 text-[11px]">Lisensi Asosiasi Futsal</span>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div class="p-2.5 rounded-xl bg-navy-900/80 border border-brand-500/15 space-y-1">
            <span class="text-[10px] text-teal-300/60 font-semibold block">Wasit 1 (Referee)</span>
            {#if isEditing}
              <input type="text" bind:value={report.referee1} on:input={handleAutoSave} class="w-full bg-navy-950 border border-brand-500/30 rounded-lg px-2 py-1 text-xs font-bold text-white focus:outline-none focus:border-brand-400" />
            {:else}
              <span class="font-bold text-white">{report.referee1}</span>
            {/if}
          </div>

          <div class="p-2.5 rounded-xl bg-navy-900/80 border border-brand-500/15 space-y-1">
            <span class="text-[10px] text-teal-300/60 font-semibold block">Wasit 2 (Second Referee)</span>
            {#if isEditing}
              <input type="text" bind:value={report.referee2} on:input={handleAutoSave} class="w-full bg-navy-950 border border-brand-500/30 rounded-lg px-2 py-1 text-xs font-bold text-white focus:outline-none focus:border-brand-400" />
            {:else}
              <span class="font-bold text-white">{report.referee2}</span>
            {/if}
          </div>

          <div class="p-2.5 rounded-xl bg-navy-900/80 border border-brand-500/15 space-y-1">
            <span class="text-[10px] text-teal-300/60 font-semibold block">Wasit 3 (Third Referee)</span>
            {#if isEditing}
              <input type="text" bind:value={report.referee3} on:input={handleAutoSave} class="w-full bg-navy-950 border border-brand-500/30 rounded-lg px-2 py-1 text-xs font-bold text-white focus:outline-none focus:border-brand-400" />
            {:else}
              <span class="font-bold text-white">{report.referee3}</span>
            {/if}
          </div>

          <div class="p-2.5 rounded-xl bg-navy-900/80 border border-brand-500/15 space-y-1">
            <span class="text-[10px] text-teal-300/60 font-semibold block">Pengawas (Commissioner)</span>
            {#if isEditing}
              <input type="text" bind:value={report.matchCommissioner} on:input={handleAutoSave} class="w-full bg-navy-950 border border-brand-500/30 rounded-lg px-2 py-1 text-xs font-bold text-white focus:outline-none focus:border-brand-400" />
            {:else}
              <span class="font-bold text-white">{report.matchCommissioner}</span>
            {/if}
          </div>
        </div>
      </div>

      <!-- ACCUMULATED FOULS TRACKER (Illuminated Modern Beads) -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        <!-- Home Team Fouls -->
        <div class="p-4 rounded-2xl bg-navy-950/80 border border-brand-500/20 space-y-3">
          <div class="flex justify-between items-center text-xs">
            <span class="font-bold text-white flex items-center space-x-1.5">
              <span>⚠️</span>
              <span>Akumulasi Foul: {homeTeamName}</span>
            </span>
            <span class="text-[11px] text-teal-300/60 font-mono">Max 5 per Babak (6th = 10m Penalty)</span>
          </div>

          <div class="space-y-2 text-xs">
            <!-- Babak 1 -->
            <div class="flex flex-wrap items-center justify-between gap-1.5 p-2 rounded-xl bg-navy-900/70 border border-brand-500/15">
              <span class="font-mono text-teal-300/70 w-14 text-[11px]">Babak 1:</span>
              <div class="flex items-center space-x-1">
                {#each [0, 1, 2, 3, 4] as idx}
                  <button 
                    type="button"
                    on:click={() => toggleFoul("A1", idx)}
                    class="w-6 h-6 rounded-md font-mono font-bold text-[10px] transition flex items-center justify-center {report.foulsA1[idx] ? 'bg-amber-400 text-navy-950 shadow-md shadow-amber-400/40 ring-1 ring-amber-300' : 'bg-navy-950 text-teal-300/40 border border-brand-500/20 hover:border-brand-400'}"
                    title="Foul {idx + 1}"
                  >
                    {idx + 1}
                  </button>
                {/each}
                <span class="text-rose-400/40 text-[9px] font-mono px-0.5">|</span>
                {#each [5, 6, 7, 8, 9] as idx}
                  <button 
                    type="button"
                    on:click={() => toggleFoul("A1", idx)}
                    class="w-6 h-6 rounded-md font-mono font-bold text-[10px] transition flex items-center justify-center relative {report.foulsA1[idx] ? 'bg-rose-600 text-white shadow-md shadow-rose-600/50 ring-1 ring-rose-400' : 'bg-navy-950 text-rose-300/40 border border-rose-500/20 hover:border-rose-400'}"
                    title="Foul {idx + 1} (Second Penalty 10m)"
                  >
                    {idx + 1}
                  </button>
                {/each}
              </div>
              <div class="flex items-center space-x-1">
                {#if totalFoulsA1 >= 6}
                  <span class="text-[9px] font-black text-rose-400 bg-rose-500/20 px-1 py-0.5 rounded border border-rose-500/30">10M PK</span>
                {/if}
                <span class="font-mono font-bold text-xs px-2 py-0.5 rounded-md bg-navy-950 text-white border border-brand-500/20">
                  {totalFoulsA1} Foul
                </span>
              </div>
            </div>

            <!-- Babak 2 -->
            <div class="flex flex-wrap items-center justify-between gap-1.5 p-2 rounded-xl bg-navy-900/70 border border-brand-500/15">
              <span class="font-mono text-teal-300/70 w-14 text-[11px]">Babak 2:</span>
              <div class="flex items-center space-x-1">
                {#each [0, 1, 2, 3, 4] as idx}
                  <button 
                    type="button"
                    on:click={() => toggleFoul("A2", idx)}
                    class="w-6 h-6 rounded-md font-mono font-bold text-[10px] transition flex items-center justify-center {report.foulsA2[idx] ? 'bg-amber-400 text-navy-950 shadow-md shadow-amber-400/40 ring-1 ring-amber-300' : 'bg-navy-950 text-teal-300/40 border border-brand-500/20 hover:border-brand-400'}"
                    title="Foul {idx + 1}"
                  >
                    {idx + 1}
                  </button>
                {/each}
                <span class="text-rose-400/40 text-[9px] font-mono px-0.5">|</span>
                {#each [5, 6, 7, 8, 9] as idx}
                  <button 
                    type="button"
                    on:click={() => toggleFoul("A2", idx)}
                    class="w-6 h-6 rounded-md font-mono font-bold text-[10px] transition flex items-center justify-center relative {report.foulsA2[idx] ? 'bg-rose-600 text-white shadow-md shadow-rose-600/50 ring-1 ring-rose-400' : 'bg-navy-950 text-rose-300/40 border border-rose-500/20 hover:border-rose-400'}"
                    title="Foul {idx + 1} (Second Penalty 10m)"
                  >
                    {idx + 1}
                  </button>
                {/each}
              </div>
              <div class="flex items-center space-x-1">
                {#if totalFoulsA2 >= 6}
                  <span class="text-[9px] font-black text-rose-400 bg-rose-500/20 px-1 py-0.5 rounded border border-rose-500/30">10M PK</span>
                {/if}
                <span class="font-mono font-bold text-xs px-2 py-0.5 rounded-md bg-navy-950 text-white border border-brand-500/20">
                  {totalFoulsA2} Foul
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Away Team Fouls -->
        <div class="p-4 rounded-2xl bg-navy-950/80 border border-teal-500/20 space-y-3">
          <div class="flex justify-between items-center text-xs">
            <span class="font-bold text-white flex items-center space-x-1.5">
              <span>⚠️</span>
              <span>Akumulasi Foul: {awayTeamName}</span>
            </span>
            <span class="text-[11px] text-teal-300/60 font-mono">1-5 Normal | 6-10 Second Penalty (10m)</span>
          </div>

          <div class="space-y-2 text-xs">
            <!-- Babak 1 -->
            <div class="flex flex-wrap items-center justify-between gap-1.5 p-2 rounded-xl bg-navy-900/70 border border-teal-500/15">
              <span class="font-mono text-teal-300/70 w-14 text-[11px]">Babak 1:</span>
              <div class="flex items-center space-x-1">
                {#each [0, 1, 2, 3, 4] as idx}
                  <button 
                    type="button"
                    on:click={() => toggleFoul("B1", idx)}
                    class="w-6 h-6 rounded-md font-mono font-bold text-[10px] transition flex items-center justify-center {report.foulsB1[idx] ? 'bg-amber-400 text-navy-950 shadow-md shadow-amber-400/40 ring-1 ring-amber-300' : 'bg-navy-950 text-teal-300/40 border border-teal-500/20 hover:border-teal-400'}"
                    title="Foul {idx + 1}"
                  >
                    {idx + 1}
                  </button>
                {/each}
                <span class="text-rose-400/40 text-[9px] font-mono px-0.5">|</span>
                {#each [5, 6, 7, 8, 9] as idx}
                  <button 
                    type="button"
                    on:click={() => toggleFoul("B1", idx)}
                    class="w-6 h-6 rounded-md font-mono font-bold text-[10px] transition flex items-center justify-center relative {report.foulsB1[idx] ? 'bg-rose-600 text-white shadow-md shadow-rose-600/50 ring-1 ring-rose-400' : 'bg-navy-950 text-rose-300/40 border border-rose-500/20 hover:border-rose-400'}"
                    title="Foul {idx + 1} (Second Penalty 10m)"
                  >
                    {idx + 1}
                  </button>
                {/each}
              </div>
              <div class="flex items-center space-x-1">
                {#if totalFoulsB1 >= 6}
                  <span class="text-[9px] font-black text-rose-400 bg-rose-500/20 px-1 py-0.5 rounded border border-rose-500/30">10M PK</span>
                {/if}
                <span class="font-mono font-bold text-xs px-2 py-0.5 rounded-md bg-navy-950 text-white border border-teal-500/20">
                  {totalFoulsB1} Foul
                </span>
              </div>
            </div>

            <!-- Babak 2 -->
            <div class="flex flex-wrap items-center justify-between gap-1.5 p-2 rounded-xl bg-navy-900/70 border border-teal-500/15">
              <span class="font-mono text-teal-300/70 w-14 text-[11px]">Babak 2:</span>
              <div class="flex items-center space-x-1">
                {#each [0, 1, 2, 3, 4] as idx}
                  <button 
                    type="button"
                    on:click={() => toggleFoul("B2", idx)}
                    class="w-6 h-6 rounded-md font-mono font-bold text-[10px] transition flex items-center justify-center {report.foulsB2[idx] ? 'bg-amber-400 text-navy-950 shadow-md shadow-amber-400/40 ring-1 ring-amber-300' : 'bg-navy-950 text-teal-300/40 border border-teal-500/20 hover:border-teal-400'}"
                    title="Foul {idx + 1}"
                  >
                    {idx + 1}
                  </button>
                {/each}
                <span class="text-rose-400/40 text-[9px] font-mono px-0.5">|</span>
                {#each [5, 6, 7, 8, 9] as idx}
                  <button 
                    type="button"
                    on:click={() => toggleFoul("B2", idx)}
                    class="w-6 h-6 rounded-md font-mono font-bold text-[10px] transition flex items-center justify-center relative {report.foulsB2[idx] ? 'bg-rose-600 text-white shadow-md shadow-rose-600/50 ring-1 ring-rose-400' : 'bg-navy-950 text-rose-300/40 border border-rose-500/20 hover:border-rose-400'}"
                    title="Foul {idx + 1} (Second Penalty 10m)"
                  >
                    {idx + 1}
                  </button>
                {/each}
              </div>
              <div class="flex items-center space-x-1">
                {#if totalFoulsB2 >= 6}
                  <span class="text-[9px] font-black text-rose-400 bg-rose-500/20 px-1 py-0.5 rounded border border-rose-500/30">10M PK</span>
                {/if}
                <span class="font-mono font-bold text-xs px-2 py-0.5 rounded-md bg-navy-950 text-white border border-teal-500/20">
                  {totalFoulsB2} Foul
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>

      <!-- ================= MAIN ROSTERS SECTION: TEAM A VS TEAM B ================= -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        <!-- TEAM A ROSTER BOARD -->
        <div class="glass-panel p-5 rounded-3xl border border-brand-500/30 space-y-4 shadow-xl">
          <div class="flex justify-between items-center pb-2 border-b border-brand-500/15">
            <div class="flex items-center space-x-2">
              <img src={homeTeamLogo} alt={homeTeamName} class="w-8 h-8 rounded-xl object-cover border border-brand-400 bg-navy-900" />
              <div>
                <h3 class="text-sm font-bold text-white font-heading">{homeTeamName}</h3>
                <span class="text-[10px] text-brand-300 font-mono">DSP Terverifikasi ({(report?.teamA?.players || []).length} Pemain)</span>
              </div>
            </div>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-500/20 text-brand-300 border border-brand-400/30">
              Tuan Rumah (Home)
            </span>
          </div>

          <!-- Player List Table -->
          <div class="overflow-x-auto rounded-2xl border border-brand-500/20">
            <table class="w-full text-left text-xs">
              <thead class="bg-navy-950 text-brand-300 uppercase tracking-wider font-bold text-[10px] border-b border-brand-500/20">
                <tr>
                  <th class="py-2 px-2.5 text-center w-10">No</th>
                  <th class="py-2 px-2.5">Nama Atlet</th>
                  <th class="py-2 px-2 text-center w-16">Peran</th>
                  <th class="py-2 px-2 text-center w-20">Status</th>
                  <th class="py-2 px-2 text-center w-20">Kartu</th>
                  <th class="py-2 px-2 text-center w-20">Gol</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-brand-500/10">
                {#each (report?.teamA?.players || []) as p, idx}
                  {@const goalList = (p?.goals || []).filter(Boolean)}
                  <tr class="hover:bg-brand-500/5 transition {p.status === 'P' ? 'bg-brand-500/10' : ''}">
                    <td class="py-2 px-2.5 text-center font-mono font-bold text-brand-300">
                      #{p.jerseyNumber}
                    </td>

                    <td class="py-2 px-2.5">
                      <button 
                        type="button" 
                        on:click={() => openPlayerAction(p, 'teamA', idx)}
                        class="text-left group flex flex-col"
                      >
                        <div class="font-bold text-white text-xs flex items-center space-x-1.5 group-hover:text-brand-300 transition">
                          <span class="truncate max-w-[130px] group-hover:underline">{p.fullName}</span>
                          {#if p.isCaptain}
                            <span class="px-1 rounded bg-amber-400 text-navy-950 font-black text-[9px]">© C</span>
                          {/if}
                          {#if p.isGk || p.position === "GK"}
                            <span class="px-1 rounded bg-teal-400 text-navy-950 font-black text-[9px]">GK</span>
                          {/if}
                          {#if isEditing}
                            <span class="text-[9px] opacity-40 group-hover:opacity-100 text-brand-300">⚡</span>
                          {/if}
                        </div>
                        <span class="text-[10px] text-teal-300/50 font-mono">{p.position || 'FLANK'}</span>
                      </button>
                    </td>

                    <!-- Peran / Tag -->
                    <td class="py-2 px-2 text-center">
                      <span class="px-1.5 py-0.5 rounded text-[10px] font-bold {p.status === 'P' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-300'}">
                        {p.status === 'P' ? 'Inti (P)' : 'Cad (S)'}
                      </span>
                    </td>

                    <!-- Status Field Clicker -->
                    <td class="py-2 px-2 text-center">
                      {#if isEditing}
                        <div class="inline-flex rounded-lg bg-navy-900 p-0.5 border border-brand-500/20 text-[9px] font-bold">
                          <button type="button" on:click={() => togglePlayerStatus('teamA', idx, 'P')} class="px-1.5 py-0.5 rounded {p.status === 'P' ? 'bg-emerald-500 text-navy-950 font-black' : 'text-teal-300/60'}">P</button>
                          <button type="button" on:click={() => togglePlayerStatus('teamA', idx, 'S')} class="px-1.5 py-0.5 rounded {p.status === 'S' ? 'bg-blue-500 text-white font-bold' : 'text-teal-300/60'}">S</button>
                        </div>
                      {:else}
                        <span class="font-mono font-bold text-white">{p.status}</span>
                      {/if}
                    </td>

                    <!-- Kartu Kuning & Merah -->
                    <td class="py-2 px-2 text-center">
                      <div class="flex items-center justify-center space-x-1">
                        {#if p.yellowCard1Minute}
                          <button type="button" on:click={() => openPlayerAction(p, 'teamA', idx)} class="px-1 py-0.2 rounded bg-amber-400 text-navy-950 font-bold font-mono text-[9px] hover:scale-105 transition" title="Kartu Kuning Menit {p.yellowCard1Minute}">
                            🟨 {p.yellowCard1Minute}'
                          </button>
                        {/if}
                        {#if p.yellowCard2Minute}
                          <button type="button" on:click={() => openPlayerAction(p, 'teamA', idx)} class="px-1 py-0.2 rounded bg-amber-400 text-navy-950 font-bold font-mono text-[9px] hover:scale-105 transition" title="Kartu Kuning 2 Menit {p.yellowCard2Minute}">
                            🟨 {p.yellowCard2Minute}'
                          </button>
                        {/if}
                        {#if p.redCardMinute}
                          <button type="button" on:click={() => openPlayerAction(p, 'teamA', idx)} class="px-1 py-0.2 rounded bg-rose-600 text-white font-bold font-mono text-[9px] hover:scale-105 transition" title="Kartu Merah Menit {p.redCardMinute}">
                            🟥 {p.redCardMinute}'
                          </button>
                        {/if}
                        {#if !p.yellowCard1Minute && !p.redCardMinute}
                          {#if isEditing}
                            <button type="button" on:click={() => openPlayerAction(p, 'teamA', idx)} class="px-1 py-0.5 rounded bg-navy-900 hover:bg-amber-400/20 text-teal-300/40 hover:text-amber-300 border border-brand-500/20 text-[9px] font-bold" title="Beri Kartu">
                              +🟨
                            </button>
                          {:else}
                            <span class="text-teal-300/30">-</span>
                          {/if}
                        {/if}
                      </div>
                    </td>

                    <!-- Gol -->
                    <td class="py-2 px-2 text-center">
                      <div class="flex flex-wrap gap-1 justify-center items-center">
                        {#each goalList as g}
                          <button type="button" on:click={() => openPlayerAction(p, 'teamA', idx)} class="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 font-bold font-mono text-[9px] border border-emerald-500/30 hover:scale-105 transition" title="Gol Menit {g}">
                            ⚽ {g}'
                          </button>
                        {/each}
                        {#if isEditing}
                          <button type="button" on:click={() => openPlayerAction(p, 'teamA', idx)} class="px-1.5 py-0.5 rounded-full bg-navy-900 hover:bg-emerald-500/20 text-teal-300/40 hover:text-emerald-300 border border-brand-500/20 text-[9px] font-bold" title="Tambah Gol">
                            +⚽
                          </button>
                        {:else if goalList.length === 0}
                          <span class="text-teal-300/30">-</span>
                        {/if}
                      </div>
                    </td>

                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        </div>

        <!-- TEAM B ROSTER BOARD -->
        <div class="glass-panel p-5 rounded-3xl border border-teal-500/30 space-y-4 shadow-xl">
          <div class="flex justify-between items-center pb-2 border-b border-teal-500/15">
            <div class="flex items-center space-x-2">
              <img src={awayTeamLogo} alt={awayTeamName} class="w-8 h-8 rounded-xl object-cover border border-teal-400 bg-navy-900" />
              <div>
                <h3 class="text-sm font-bold text-white font-heading">{awayTeamName}</h3>
                <span class="text-[10px] text-teal-300 font-mono">DSP Terverifikasi ({(report?.teamB?.players || []).length} Pemain)</span>
              </div>
            </div>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/20 text-teal-300 border border-teal-400/30">
              Tim Tamu (Away)
            </span>
          </div>

          <!-- Player List Table -->
          <div class="overflow-x-auto rounded-2xl border border-teal-500/20">
            <table class="w-full text-left text-xs">
              <thead class="bg-navy-950 text-teal-300 uppercase tracking-wider font-bold text-[10px] border-b border-teal-500/20">
                <tr>
                  <th class="py-2 px-2.5 text-center w-10">No</th>
                  <th class="py-2 px-2.5">Nama Atlet</th>
                  <th class="py-2 px-2 text-center w-16">Peran</th>
                  <th class="py-2 px-2 text-center w-20">Status</th>
                  <th class="py-2 px-2 text-center w-20">Kartu</th>
                  <th class="py-2 px-2 text-center w-20">Gol</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-teal-500/10">
                {#each (report?.teamB?.players || []) as p, idx}
                  {@const goalList = (p?.goals || []).filter(Boolean)}
                  <tr class="hover:bg-teal-500/5 transition {p.status === 'P' ? 'bg-teal-500/10' : ''}">
                    <td class="py-2 px-2.5 text-center font-mono font-bold text-teal-300">
                      #{p.jerseyNumber}
                    </td>

                    <td class="py-2 px-2.5">
                      <button 
                        type="button" 
                        on:click={() => openPlayerAction(p, 'teamB', idx)}
                        class="text-left group flex flex-col"
                      >
                        <div class="font-bold text-white text-xs flex items-center space-x-1.5 group-hover:text-teal-300 transition">
                          <span class="truncate max-w-[130px] group-hover:underline">{p.fullName}</span>
                          {#if p.isCaptain}
                            <span class="px-1 rounded bg-amber-400 text-navy-950 font-black text-[9px]">© C</span>
                          {/if}
                          {#if p.isGk || p.position === "GK"}
                            <span class="px-1 rounded bg-teal-400 text-navy-950 font-black text-[9px]">GK</span>
                          {/if}
                          {#if isEditing}
                            <span class="text-[9px] opacity-40 group-hover:opacity-100 text-teal-300">⚡</span>
                          {/if}
                        </div>
                        <span class="text-[10px] text-teal-300/50 font-mono">{p.position || 'FLANK'}</span>
                      </button>
                    </td>

                    <!-- Peran / Tag -->
                    <td class="py-2 px-2 text-center">
                      <span class="px-1.5 py-0.5 rounded text-[10px] font-bold {p.status === 'P' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-300'}">
                        {p.status === 'P' ? 'Inti (P)' : 'Cad (S)'}
                      </span>
                    </td>

                    <!-- Status Field Clicker -->
                    <td class="py-2 px-2 text-center">
                      {#if isEditing}
                        <div class="inline-flex rounded-lg bg-navy-900 p-0.5 border border-teal-500/20 text-[9px] font-bold">
                          <button type="button" on:click={() => togglePlayerStatus('teamB', idx, 'P')} class="px-1.5 py-0.5 rounded {p.status === 'P' ? 'bg-emerald-500 text-navy-950 font-black' : 'text-teal-300/60'}">P</button>
                          <button type="button" on:click={() => togglePlayerStatus('teamB', idx, 'S')} class="px-1.5 py-0.5 rounded {p.status === 'S' ? 'bg-blue-500 text-white font-bold' : 'text-teal-300/60'}">S</button>
                        </div>
                      {:else}
                        <span class="font-mono font-bold text-white">{p.status}</span>
                      {/if}
                    </td>

                    <!-- Kartu Kuning & Merah -->
                    <td class="py-2 px-2 text-center">
                      <div class="flex items-center justify-center space-x-1">
                        {#if p.yellowCard1Minute}
                          <button type="button" on:click={() => openPlayerAction(p, 'teamB', idx)} class="px-1 py-0.2 rounded bg-amber-400 text-navy-950 font-bold font-mono text-[9px] hover:scale-105 transition" title="Kartu Kuning Menit {p.yellowCard1Minute}">
                            🟨 {p.yellowCard1Minute}'
                          </button>
                        {/if}
                        {#if p.yellowCard2Minute}
                          <button type="button" on:click={() => openPlayerAction(p, 'teamB', idx)} class="px-1 py-0.2 rounded bg-amber-400 text-navy-950 font-bold font-mono text-[9px] hover:scale-105 transition" title="Kartu Kuning 2 Menit {p.yellowCard2Minute}">
                            🟨 {p.yellowCard2Minute}'
                          </button>
                        {/if}
                        {#if p.redCardMinute}
                          <button type="button" on:click={() => openPlayerAction(p, 'teamB', idx)} class="px-1 py-0.2 rounded bg-rose-600 text-white font-bold font-mono text-[9px] hover:scale-105 transition" title="Kartu Merah Menit {p.redCardMinute}">
                            🟥 {p.redCardMinute}'
                          </button>
                        {/if}
                        {#if !p.yellowCard1Minute && !p.redCardMinute}
                          {#if isEditing}
                            <button type="button" on:click={() => openPlayerAction(p, 'teamB', idx)} class="px-1 py-0.5 rounded bg-navy-900 hover:bg-amber-400/20 text-teal-300/40 hover:text-amber-300 border border-teal-500/20 text-[9px] font-bold" title="Beri Kartu">
                              +🟨
                            </button>
                          {:else}
                            <span class="text-teal-300/30">-</span>
                          {/if}
                        {/if}
                      </div>
                    </td>

                    <!-- Gol -->
                    <td class="py-2 px-2 text-center">
                      <div class="flex flex-wrap gap-1 justify-center items-center">
                        {#each goalList as g}
                          <button type="button" on:click={() => openPlayerAction(p, 'teamB', idx)} class="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 font-bold font-mono text-[9px] border border-emerald-500/30 hover:scale-105 transition" title="Gol Menit {g}">
                            ⚽ {g}'
                          </button>
                        {/each}
                        {#if isEditing}
                          <button type="button" on:click={() => openPlayerAction(p, 'teamB', idx)} class="px-1.5 py-0.5 rounded-full bg-navy-900 hover:bg-emerald-500/20 text-teal-300/40 hover:text-emerald-300 border border-teal-500/20 text-[9px] font-bold" title="Tambah Gol">
                            +⚽
                          </button>
                        {:else if goalList.length === 0}
                          <span class="text-teal-300/30">-</span>
                        {/if}
                      </div>
                    </td>

                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      <!-- FOOTER LEGAL VERIFICATION BADGE -->
      <div class="p-5 rounded-2xl bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 border border-brand-500/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 flex items-center justify-center text-lg font-bold">
            ✓
          </div>
          <div>
            <div class="font-bold text-white">Berita Acara Pertandingan Resmi Terkoneksi DSP</div>
            <p class="text-teal-300/60 text-[11px]">Seluruh data pemain, nomor punggung, ofisial tim, dan kartu telah diverifikasi asosiasi.</p>
          </div>
        </div>

        <div class="text-right font-mono text-[11px] text-teal-300/80">
          <span>Status: <strong>{report.status}</strong></span> • <span>Diperbarui: {new Date().toLocaleDateString('id-ID')}</span>
        </div>
      </div>

    </div>
  {/if}


  <!-- ================= MODE 2: FORMULIR CETAK RESMI A4 (PRINT PREVIEW - EXECUTIVE FEDERATION) ================= -->
  {#if viewMode === "PRINT_PREVIEW"}
    <!-- Print Bar Banner in Screen View -->
    <div class="print:hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-navy-950 to-slate-900 border border-brand-500/30 shadow-lg text-white">
      <div class="space-y-0.5">
        <div class="flex items-center space-x-2">
          <span class="px-2 py-0.5 rounded bg-brand-500/20 text-brand-300 font-mono font-bold text-[10px] border border-brand-500/30">
            A4 LANDSCAPE (297 × 210 mm)
          </span>
          <span class="text-xs font-bold text-teal-300">Pratinjau Cetak Standar Federasi</span>
        </div>
        <p class="text-[11px] text-teal-200/70">Format resmi Berita Acara & Lembar DSP 1 Halaman untuk Pengawas Pertandingan, Wasit, dan Arsip Liga.</p>
      </div>

      <button
        type="button"
        on:click={() => window.print()}
        class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-xl shadow-brand-500/25 transition flex items-center space-x-2 shrink-0"
      >
        <span>🖨️ Cetak / Simpan PDF (Landscape)</span>
      </button>
    </div>
  {/if}

  <!-- REALISTIC A4 LANDSCAPE SHEET WRAPPER (FFI ROYAL BLUE THEME - STRICTLY 1 FULL PAGE) -->
  <div class="{viewMode === 'PRINT_PREVIEW' ? 'block' : 'hidden print:block'} official-match-sheet-container w-full max-w-[1120px] mx-auto bg-white text-slate-900 p-4 sm:p-5 rounded-xl shadow-2xl border border-blue-300 font-sans text-[8px] sm:text-[8.5px] leading-tight print:p-0 print:border-none print:shadow-none print:m-0 print:w-full print:max-w-full relative flex flex-col justify-between">
    
    <!-- 1. KOP SURAT RESMI AFI KABUPATEN PASER & LOGO KOMPETISI -->
    <div class="pb-1 mb-1 border-b-2 border-slate-950 relative shrink-0">
      <div class="flex items-center justify-between gap-3">
        <!-- Logo FFI Kiri -->
        <div class="flex items-center justify-center shrink-0">
          <img src="/ffilogo.png" alt="FFI Logo" class="h-10 sm:h-11 w-auto max-w-[110px] object-contain" />
        </div>

        <!-- Teks Kop Tengah Resmi Paser -->
        <div class="text-center flex-1 space-y-0.5 px-2">
          <h1 class="text-xs sm:text-[13.5px] font-black tracking-tight uppercase font-heading text-slate-950 leading-tight">
            ASOSIASI FUTSAL INDONESIA (AFI) KABUPATEN PASER
          </h1>
          <div class="text-[9px] sm:text-[9.5px] font-black text-[#002d80] uppercase tracking-wider">
            🏆 {report.competitionTitle}
          </div>
          <p class="text-[7.5px] sm:text-[8px] text-slate-700 leading-tight">
            Jln. D.I. Panjaitan (Kompleks GOR Sadurengas), Kel. Tanah Grogot, Kec. Tanah Grogot • Telp. 0853-5055-4113 • Tana Paser
          </p>
        </div>

        <!-- Logo Resmi Kompetisi & Box Kategori Kanan Atas -->
        <div class="flex items-center space-x-2 shrink-0">
          {#if competitionLogoUrl}
            <div class="flex flex-col items-center justify-center">
              <img src={competitionLogoUrl} referrerpolicy="no-referrer" alt="Logo Kompetisi" class="h-10 sm:h-11 w-auto max-w-[50px] object-contain shadow-2xs" />
              <span class="text-[5.5px] font-black text-slate-500 uppercase tracking-tighter mt-0.5">LOGO EVENT</span>
            </div>
          {/if}

          <!-- Kotak Kategori Usia -->
          <div class="w-22 py-1 rounded bg-blue-50 border-2 border-blue-400 text-blue-950 flex flex-col items-center justify-center font-mono shadow-xs text-center">
            <span class="text-[6px] font-extrabold uppercase text-blue-800 tracking-wider">KATEGORI</span>
            <span class="text-[12px] sm:text-xs font-black text-[#002d80] leading-none my-0.5">{report.ageCategory}</span>
            <span class="text-[6px] text-slate-600 font-bold border-t border-blue-200 w-full pt-0.5">LIGA 2026</span>
          </div>
        </div>
      </div>

      <!-- Garis Ganda Kop Surat -->
      <div class="mt-0.5 border-b border-slate-900"></div>
    </div>

    <!-- 2. JUDUL DOKUMEN (FFI Deep Royal Blue Bar) -->
    <div class="text-center py-1 mb-1 bg-[#002d80] text-white rounded shadow-xs border border-[#002266] shrink-0">
      <h3 class="text-[9px] sm:text-[9.5px] font-black tracking-widest uppercase font-heading text-amber-300 flex items-center justify-center gap-1.5 leading-none">
        <span>📋</span>
        <span>BERITA ACARA PERTANDINGAN & DAFTAR SUSUNAN PEMAIN (DSP) RESMI</span>
      </h3>
    </div>

    <!-- 3. INFORMASI PERTANDINGAN & PERANGKAT (Compact 2-Row FFI Grid) -->
    <div class="border border-blue-300 text-[7.5px] sm:text-[8px] mb-1 rounded overflow-hidden shadow-xs shrink-0">
      <div class="grid grid-cols-4 bg-blue-50/90 border-b border-blue-200 px-3 py-1 gap-x-2 text-blue-950">
        <div><strong class="text-blue-800">Kompetisi:</strong> <span class="font-bold text-slate-950 truncate">{report.competitionTitle}</span></div>
        <div><strong class="text-blue-800">Kategori:</strong> <span class="font-bold text-slate-950">{report.ageCategory}</span></div>
        <div><strong class="text-blue-800">Tanggal:</strong> <span class="font-bold text-slate-950">{report.matchDate}</span></div>
        <div><strong class="text-blue-800">Venue:</strong> <span class="font-bold text-slate-950 truncate">{report.venue}</span></div>
      </div>
      <div class="grid grid-cols-4 px-3 py-1 gap-x-2 bg-white text-slate-800">
        <div><strong class="text-blue-800">Wasit 1:</strong> <span class="font-bold text-slate-900 truncate">{report.referee1}</span></div>
        <div><strong class="text-blue-800">Wasit 2:</strong> <span class="font-bold text-slate-900 truncate">{report.referee2}</span></div>
        <div><strong class="text-blue-800">Wasit 3 / TK:</strong> <span class="font-bold text-slate-900 truncate">{report.referee3 || report.timeKeeper}</span></div>
        <div><strong class="text-blue-800">Pengawas:</strong> <span class="font-bold text-slate-900 truncate">{report.matchCommissioner}</span></div>
      </div>
    </div>

    <!-- 4. STRIP REKAP SKOR & TIM (3-Column FFI Blue Grid) -->
    <div class="border border-blue-300 mb-1 rounded overflow-hidden shadow-xs shrink-0">
      <div class="grid grid-cols-12 text-center items-center bg-white">
        <!-- Tim A (Home) -->
        <div class="col-span-5 p-1 px-3 bg-blue-50/70 border-r border-blue-200 text-left">
          <div class="flex items-center justify-between">
            <span class="text-[7px] font-black text-blue-800 uppercase tracking-wider">🏠 TUAN RUMAH (HOME)</span>
            <span class="text-[7px] font-bold text-blue-900 font-mono bg-blue-200/60 px-1.5 rounded">TIM A</span>
          </div>
          <h4 class="text-[11px] sm:text-[11.5px] font-black uppercase text-[#002d80] truncate">{homeTeamName}</h4>
          <div class="text-[7.5px] text-slate-600">
            Jersey: <strong class="text-slate-900">{report.teamA.jerseyColor}</strong> | GK: <strong class="text-slate-900">{report.teamA.gkJerseyColor}</strong>
          </div>
        </div>

        <!-- Skor Tengah (Deep FFI Navy Box) -->
        <div class="col-span-2 py-1 px-1 bg-[#001f5c] text-white flex flex-col items-center justify-center border-x border-blue-900">
          <span class="text-[6px] font-mono tracking-widest text-blue-200 uppercase font-bold">SKOR AKHIR</span>
          <span class="text-base sm:text-lg font-mono font-black text-amber-300 leading-none my-0.5">{fullTimeA} - {fullTimeB}</span>
          <span class="text-[6px] font-mono text-blue-200">HT: {report.score1stA}-{report.score1stB} | FT</span>
        </div>

        <!-- Tim B (Away) -->
        <div class="col-span-5 p-1 px-3 bg-slate-50 border-l border-slate-300 text-right">
          <div class="flex items-center justify-between">
            <span class="text-[7px] font-bold text-slate-700 font-mono bg-slate-200 px-1.5 rounded">TIM B</span>
            <span class="text-[7px] font-black text-slate-600 uppercase tracking-wider">✈️ TIM TAMU (AWAY)</span>
          </div>
          <h4 class="text-[11px] sm:text-[11.5px] font-black uppercase text-slate-950 truncate">{awayTeamName}</h4>
          <div class="text-[7.5px] text-slate-600">
            Jersey: <strong class="text-slate-900">{report.teamB.jerseyColor}</strong> | GK: <strong class="text-slate-900">{report.teamB.gkJerseyColor}</strong>
          </div>
        </div>
      </div>

      <!-- Akumulasi Foul & Timeout Row -->
      <div class="grid grid-cols-12 text-[7.5px] border-t border-blue-200 bg-blue-50/50 text-center font-mono">
        <div class="col-span-5 py-0.5 px-3 border-r border-blue-200 text-blue-950 font-semibold text-left">
          Foul: B1(<strong>{totalFoulsA1}</strong>) B2(<strong>{totalFoulsA2}</strong>) • TO: <strong>{report.teamA.timeOut1stHalf || '-'}</strong> / <strong>{report.teamA.timeOut2ndHalf || '-'}</strong>
        </div>
        <div class="col-span-2 py-0.5 font-black bg-blue-100/70 text-[#002d80] border-r border-blue-200 text-[7px] tracking-wider">
          STATISTIK
        </div>
        <div class="col-span-5 py-0.5 px-3 text-slate-800 font-semibold text-right">
          Foul: B1(<strong>{totalFoulsB1}</strong>) B2(<strong>{totalFoulsB2}</strong>) • TO: <strong>{report.teamB.timeOut1stHalf || '-'}</strong> / <strong>{report.teamB.timeOut2ndHalf || '-'}</strong>
        </div>
      </div>
    </div>

    <!-- 5. TABEL DSP BERSISIAN (SIDE-BY-SIDE ROSTERS - 14 ROWS PER TEAM) -->
    <div class="grid grid-cols-2 gap-2 mb-1 flex-1">
      
      <!-- Tabel Tim A (Home) -->
      <div class="border border-blue-300 rounded overflow-hidden shadow-xs flex flex-col">
        <div class="bg-[#002d80] text-white px-2.5 py-0.5 font-bold text-[8px] uppercase flex justify-between items-center border-b border-blue-900">
          <span class="truncate">{homeTeamName}</span>
          <span class="bg-blue-800 px-1.5 py-0.2 rounded text-[7px] text-amber-300 font-mono">HOME</span>
        </div>
        <table class="w-full text-left text-[7.5px] sm:text-[8px] border-collapse flex-1">
          <thead>
            <tr class="bg-[#003da5] text-white border-b border-blue-800 text-center font-bold">
              <th class="py-0.5 px-0.5 w-5 border-r border-blue-700">#</th>
              <th class="py-0.5 px-1 border-r border-blue-700 text-left">Nama Pemain</th>
              <th class="py-0.5 px-0.5 w-6 border-r border-blue-700">Pos</th>
              <th class="py-0.5 px-0.5 w-5 border-r border-blue-700">P/S</th>
              <th class="py-0.5 px-0.5 w-6 border-r border-blue-700">KK</th>
              <th class="py-0.5 px-0.5 w-6 border-r border-blue-700">KM</th>
              <th class="py-0.5 px-1 min-w-[45px]">Gol</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-blue-100">
            {#each padRosterTo14(report?.teamA?.players) as p, idx}
              {@const goalList = (p?.goals || []).filter(Boolean)}
              <tr class="{idx % 2 === 1 ? 'bg-blue-50/25' : 'bg-white'} h-[12.5px] sm:h-[13.5px]">
                <td class="py-0 px-0.5 text-center font-mono font-bold text-[#002d80] border-r border-blue-100 text-[8px]">
                  {p.fullName ? p.jerseyNumber : (idx + 1)}
                </td>
                <td class="py-0 px-1 border-r border-blue-100 uppercase truncate max-w-[125px]">
                  {#if p.fullName}
                    <span class="font-bold text-slate-950 text-[8px] sm:text-[8.5px]">{p.fullName}</span>
                    {#if p.isCaptain}
                      <span class="px-0.5 rounded bg-amber-400 text-amber-950 font-black text-[6px] ml-0.5">©C</span>
                    {/if}
                    {#if p.isGk || p.position === "GK"}
                      <span class="px-0.5 rounded bg-[#002d80] text-white font-black text-[6px] ml-0.5">GK</span>
                    {/if}
                  {:else}
                    <span class="text-slate-300 font-mono text-[7px]">-</span>
                  {/if}
                </td>
                <td class="py-0 px-0.5 text-center border-r border-blue-100 font-mono text-[7px] text-slate-600">
                  {p.fullName ? (p.position || '-') : '-'}
                </td>
                <td class="py-0 px-0.5 text-center border-r border-blue-100">
                  {#if p.fullName && p.status}
                    <span class="px-1 py-0.2 rounded text-[6.5px] font-black {p.status === 'P' ? 'bg-[#002d80] text-white' : 'bg-slate-200 text-slate-700'}">
                      {p.status}
                    </span>
                  {:else}
                    <span class="text-slate-300 text-[6.5px]">-</span>
                  {/if}
                </td>
                <td class="py-0 px-0.5 text-center font-mono border-r border-blue-100">
                  {#if p.yellowCard1Minute}
                    <span class="px-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[6.5px]">🟨{p.yellowCard1Minute}'</span>
                  {/if}
                  {#if p.yellowCard2Minute}
                    <span class="px-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[6.5px] ml-0.5">🟨{p.yellowCard2Minute}'</span>
                  {/if}
                </td>
                <td class="py-0 px-0.5 text-center font-mono border-r border-blue-100">
                  {#if p.redCardMinute}
                    <span class="px-0.5 rounded bg-rose-100 text-rose-900 border border-rose-300 font-bold text-[6.5px]">🟥{p.redCardMinute}'</span>
                  {/if}
                </td>
                <td class="py-0 px-1 text-center font-mono">
                  <div class="flex flex-wrap gap-0.5 justify-center items-center">
                    {#each goalList as g}
                      <span class="px-1 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-300 font-bold text-[6.5px]">⚽{g}'</span>
                    {/each}
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <!-- Tabel Tim B (Away) -->
      <div class="border border-blue-300 rounded overflow-hidden shadow-xs flex flex-col">
        <div class="bg-[#002d80] text-white px-2.5 py-0.5 font-bold text-[8px] uppercase flex justify-between items-center border-b border-blue-900">
          <span class="truncate">{awayTeamName}</span>
          <span class="bg-blue-800 px-1.5 py-0.2 rounded text-[7px] text-amber-300 font-mono">AWAY</span>
        </div>
        <table class="w-full text-left text-[7px] sm:text-[7.5px] border-collapse flex-1">
          <thead>
            <tr class="bg-[#003da5] text-white border-b border-blue-800 text-center font-bold">
              <th class="py-0.5 px-0.5 w-5 border-r border-blue-700">#</th>
              <th class="py-0.5 px-1 border-r border-blue-700 text-left">Nama Pemain</th>
              <th class="py-0.5 px-0.5 w-6 border-r border-blue-700">Pos</th>
              <th class="py-0.5 px-0.5 w-5 border-r border-blue-700">P/S</th>
              <th class="py-0.5 px-0.5 w-6 border-r border-blue-700">KK</th>
              <th class="py-0.5 px-0.5 w-6 border-r border-blue-700">KM</th>
              <th class="py-0.5 px-1 min-w-[45px]">Gol</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-blue-100">
            {#each padRosterTo14(report?.teamB?.players) as p, idx}
              {@const goalList = (p?.goals || []).filter(Boolean)}
              <tr class="{idx % 2 === 1 ? 'bg-blue-50/25' : 'bg-white'} h-[12.5px] sm:h-[13.5px]">
                <td class="py-0 px-0.5 text-center font-mono font-bold text-[#002d80] border-r border-blue-100 text-[8px]">
                  {p.fullName ? p.jerseyNumber : (idx + 1)}
                </td>
                <td class="py-0 px-1 border-r border-blue-100 uppercase truncate max-w-[125px]">
                  {#if p.fullName}
                    <span class="font-bold text-slate-950 text-[8px] sm:text-[8.5px]">{p.fullName}</span>
                    {#if p.isCaptain}
                      <span class="px-0.5 rounded bg-amber-400 text-amber-950 font-black text-[6px] ml-0.5">©C</span>
                    {/if}
                    {#if p.isGk || p.position === "GK"}
                      <span class="px-0.5 rounded bg-[#002d80] text-white font-black text-[6px] ml-0.5">GK</span>
                    {/if}
                  {:else}
                    <span class="text-slate-300 font-mono text-[7px]">-</span>
                  {/if}
                </td>
                <td class="py-0 px-0.5 text-center border-r border-blue-100 font-mono text-[7px] text-slate-600">
                  {p.fullName ? (p.position || '-') : '-'}
                </td>
                <td class="py-0 px-0.5 text-center border-r border-blue-100">
                  {#if p.fullName && p.status}
                    <span class="px-1 py-0.2 rounded text-[6.5px] font-black {p.status === 'P' ? 'bg-[#002d80] text-white' : 'bg-slate-200 text-slate-700'}">
                      {p.status}
                    </span>
                  {:else}
                    <span class="text-slate-300 text-[6.5px]">-</span>
                  {/if}
                </td>
                <td class="py-0 px-0.5 text-center font-mono border-r border-blue-100">
                  {#if p.yellowCard1Minute}
                    <span class="px-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[6.5px]">🟨{p.yellowCard1Minute}'</span>
                  {/if}
                  {#if p.yellowCard2Minute}
                    <span class="px-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[6.5px] ml-0.5">🟨{p.yellowCard2Minute}'</span>
                  {/if}
                </td>
                <td class="py-0 px-0.5 text-center font-mono border-r border-blue-100">
                  {#if p.redCardMinute}
                    <span class="px-0.5 rounded bg-rose-100 text-rose-900 border border-rose-300 font-bold text-[6.5px]">🟥{p.redCardMinute}'</span>
                  {/if}
                </td>
                <td class="py-0 px-1 text-center font-mono">
                  <div class="flex flex-wrap gap-0.5 justify-center items-center">
                    {#each goalList as g}
                      <span class="px-1 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-300 font-bold text-[6.5px]">⚽{g}'</span>
                    {/each}
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

    </div>

    <!-- 6. CATATAN KHUSUS & LOKASI PERTANDINGAN -->
    <div class="flex items-center justify-between bg-blue-50/70 border border-blue-200 px-3 py-1 rounded text-[7.5px] text-blue-950 mb-1 shrink-0">
      <div class="flex items-center space-x-1.5 truncate">
        <span class="font-extrabold text-[#002d80] uppercase tracking-wider">📝 Catatan:</span>
        <span class="text-slate-700 italic truncate">{report.specialNotes || "Pertandingan berlangsung tertib, aman, dan sesuai Regulasi Resmi Kompetisi FFI."}</span>
      </div>
      <div class="text-[7px] font-mono text-slate-600 font-semibold shrink-0 ml-2">
        📍 {report.venue || 'Venue Lapangan'} • 📅 {report.matchDate}
      </div>
    </div>

    <!-- 7. PENGESAHAN TANDA TANGAN (5 KOLOM SEJAJAR STANDAR RESMI FEDERASI - SANGAT LEGA & BESAR) -->
    <div class="border-2 border-blue-400 rounded-lg p-2 bg-blue-50/30 mb-1 shadow-xs shrink-0">
      <div class="text-[8.5px] sm:text-[9px] font-black uppercase text-[#002d80] tracking-wider mb-1 flex items-center justify-between border-b border-blue-200 pb-1">
        <span class="flex items-center gap-1.5">✍️ PENGESAHAN OFISIAL KLUB & PERANGKAT PERTANDINGAN RESMI</span>
        <span class="text-[7.5px] text-slate-600 italic font-normal">Wajib dibubuhi Tanda Tangan Asli & Cap Stempel Resmi</span>
      </div>
      
      <div class="grid grid-cols-5 gap-2 text-center text-[8px]">
        <!-- 1. Ofisial Tuan Rumah -->
        <div class="bg-white border-2 border-blue-300 rounded-lg p-2 h-[88px] sm:h-[94px] flex flex-col justify-between shadow-2xs">
          <div class="font-black text-[#002d80] uppercase tracking-tight text-[8px] sm:text-[8.5px] border-b border-blue-100 pb-1 truncate w-full">
            Ofisial (Home)
          </div>
          <div class="flex-1 flex flex-col justify-end items-center pb-2 w-full">
            <span class="text-[7px] text-slate-400 italic mb-1.5">(Tanda Tangan & Cap Klub)</span>
            <div class="border-b-2 border-dotted border-slate-700 w-11/12 mx-auto"></div>
          </div>
          <div class="uppercase font-bold text-slate-950 truncate text-[8px] sm:text-[8.5px] w-full pt-1 border-t border-slate-100">
            {report.teamA.headCoach || report.teamA.manager || 'Pelatih Tim A'}
          </div>
        </div>

        <!-- 2. Wasit 1 -->
        <div class="bg-white border-2 border-blue-300 rounded-lg p-2 h-[88px] sm:h-[94px] flex flex-col justify-between shadow-2xs">
          <div class="font-black text-[#002d80] uppercase tracking-tight text-[8px] sm:text-[8.5px] border-b border-blue-100 pb-1 truncate w-full">
            Wasit 1 (Referee)
          </div>
          <div class="flex-1 flex flex-col justify-end items-center pb-2 w-full">
            <span class="text-[7px] text-slate-400 italic mb-1.5">(Tanda Tangan / Paraf)</span>
            <div class="border-b-2 border-dotted border-slate-700 w-11/12 mx-auto"></div>
          </div>
          <div class="uppercase font-bold text-slate-950 truncate text-[8px] sm:text-[8.5px] w-full pt-1 border-t border-slate-100">
            {report.referee1 || 'Wasit Utama'}
          </div>
        </div>

        <!-- 3. Pengawas Pertandingan (Center Highlight) -->
        <div class="bg-blue-50/90 border-2 border-blue-600 rounded-lg p-2 h-[88px] sm:h-[94px] flex flex-col justify-between shadow-xs">
          <div class="font-black text-blue-950 uppercase tracking-tight text-[8px] sm:text-[8.5px] border-b border-blue-300 pb-1 truncate w-full">
            ⭐ Pengawas Laga (Comm)
          </div>
          <div class="flex-1 flex flex-col justify-end items-center pb-2 w-full">
            <span class="text-[7px] text-blue-700 italic font-semibold mb-1.5">(Pengesahan & Tanda Tangan)</span>
            <div class="border-b-2 border-blue-950 w-11/12 mx-auto"></div>
          </div>
          <div class="uppercase font-black text-[#002d80] truncate text-[8px] sm:text-[8.5px] w-full pt-1 border-t border-blue-200">
            {report.matchCommissioner || 'Match Commissioner'}
          </div>
        </div>

        <!-- 4. Wasit 2 -->
        <div class="bg-white border-2 border-blue-300 rounded-lg p-2 h-[88px] sm:h-[94px] flex flex-col justify-between shadow-2xs">
          <div class="font-black text-[#002d80] uppercase tracking-tight text-[8px] sm:text-[8.5px] border-b border-blue-100 pb-1 truncate w-full">
            Wasit 2 (2nd Referee)
          </div>
          <div class="flex-1 flex flex-col justify-end items-center pb-2 w-full">
            <span class="text-[7px] text-slate-400 italic mb-1.5">(Tanda Tangan / Paraf)</span>
            <div class="border-b-2 border-dotted border-slate-700 w-11/12 mx-auto"></div>
          </div>
          <div class="uppercase font-bold text-slate-950 truncate text-[8px] sm:text-[8.5px] w-full pt-1 border-t border-slate-100">
            {report.referee2 || 'Wasit Kedua'}
          </div>
        </div>

        <!-- 5. Ofisial Tim Tamu -->
        <div class="bg-white border-2 border-blue-300 rounded-lg p-2 h-[88px] sm:h-[94px] flex flex-col justify-between shadow-2xs">
          <div class="font-black text-[#002d80] uppercase tracking-tight text-[8px] sm:text-[8.5px] border-b border-blue-100 pb-1 truncate w-full">
            Ofisial (Away)
          </div>
          <div class="flex-1 flex flex-col justify-end items-center pb-2 w-full">
            <span class="text-[7px] text-slate-400 italic mb-1.5">(Tanda Tangan & Cap Klub)</span>
            <div class="border-b-2 border-dotted border-slate-700 w-11/12 mx-auto"></div>
          </div>
          <div class="uppercase font-bold text-slate-950 truncate text-[8px] sm:text-[8.5px] w-full pt-1 border-t border-slate-100">
            {report.teamB.headCoach || report.teamB.manager || 'Pelatih Tim B'}
          </div>
        </div>
      </div>
    </div>

    <!-- 8. SPONSORSHIP & PROMOTOR FOOTER STRIP (ADAPTIF & TETAP FIX 1 HALAMAN LANDSCAPE) -->
    <div class="border-t-2 border-[#002d80] pt-1 shrink-0">
      <div class="flex items-center justify-between text-[7px] font-black text-slate-600 uppercase tracking-widest mb-1">
        <span>🤝 PROMOTOR TURNAMEN & OFFICIAL SPONSORS ({totalPartnersCount})</span>
        <span class="text-slate-400 font-mono text-[6px]">AFI PASER OFFICIAL DOCUMENT</span>
      </div>
      
      <!-- Dynamic Adaptive Grid for Sponsors in Landscape -->
      <div class="grid {totalPartnersCount <= 4 ? 'grid-cols-4' : totalPartnersCount === 5 ? 'grid-cols-5' : totalPartnersCount <= 7 ? 'grid-cols-6 sm:grid-cols-7' : 'grid-cols-6 sm:grid-cols-8'} gap-1.5 items-stretch justify-center text-center">
        
        <!-- Promotor / EO -->
        {#if organizerName || organizerLogoUrl}
          <div class="border-2 border-blue-600 rounded-md py-1 px-2 bg-blue-50/80 flex flex-col items-center justify-center shadow-2xs">
            {#if organizerLogoUrl}
              <img src={organizerLogoUrl} referrerpolicy="no-referrer" alt="EO Logo" class="h-4.5 sm:h-5.5 w-auto max-w-[80px] object-contain mb-0.5" />
            {/if}
            <span class="text-[6px] text-blue-900 font-extrabold uppercase leading-none">PROMOTOR / EO</span>
            <span class="text-[7px] font-black text-slate-950 tracking-tight truncate max-w-[90px] mt-0.5">{organizerName || 'Together Organizer'}</span>
          </div>
        {/if}

        <!-- Sponsors List -->
        {#each sponsorsList as sp}
          <div class="border border-slate-300 rounded-md py-1 px-2 bg-slate-50 flex flex-col items-center justify-center shadow-2xs">
            {#if sp.logoUrl}
              <img src={resolveDirectImageUrl(sp.logoUrl)} referrerpolicy="no-referrer" alt={sp.name} class="h-4.5 sm:h-5.5 w-auto max-w-[80px] object-contain mb-0.5" />
            {/if}
            <span class="text-[6px] text-slate-500 font-bold uppercase leading-none">{sp.categoryLabel || sp.category}</span>
            <span class="text-[7px] font-black text-slate-900 tracking-tight truncate max-w-[90px] mt-0.5">{sp.name}</span>
          </div>
        {/each}
      </div>
    </div>

  </div>

  <!-- Action Modal for Gol & Kartu (Fast Input) -->
  {#if activePlayerAction}
    <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div class="glass-panel max-w-sm w-full rounded-3xl p-5 border border-brand-500/30 shadow-2xl space-y-4 text-center animate-in fade-in zoom-in-95 duration-150">
        <div class="flex justify-between items-center pb-2 border-b border-brand-500/15">
          <span class="text-xs font-bold text-teal-300 font-mono">{activePlayerAction.teamName}</span>
          <button type="button" on:click={() => activePlayerAction = null} class="w-6 h-6 rounded-lg bg-navy-900 hover:bg-navy-800 text-teal-300/60 hover:text-white font-bold text-sm flex items-center justify-center">✕</button>
        </div>

        <div class="space-y-1">
          <div class="font-mono text-3xl font-black text-brand-300">#{activePlayerAction.player.jerseyNumber}</div>
          <h3 class="font-bold text-white text-base font-heading">{activePlayerAction.player.fullName}</h3>
          <p class="text-[11px] text-teal-200/70">Catat gol atau kartu pelanggaran resmi atlet:</p>
        </div>

        <!-- Input Menit Kejadian -->
        <div class="bg-navy-900/80 p-3 rounded-2xl border border-brand-500/20 space-y-1 text-left">
          <label class="text-[11px] font-bold text-teal-300/80 block">Menit Terjadinya Gol/Kartu:</label>
          <div class="flex items-center space-x-2">
            <input 
              type="number" 
              min="1" 
              max="50" 
              bind:value={eventMinuteInput} 
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-1.5 text-white font-mono font-bold text-sm focus:outline-none focus:border-brand-400"
            />
            <span class="text-xs font-mono text-teal-300/60">Menit</span>
          </div>
          <span class="text-[10px] text-teal-300/40">Babak 1: 1' - 20' | Babak 2: 21' - 40'</span>
        </div>

        <div class="grid grid-cols-1 gap-2 pt-1 text-xs font-bold">
          <button 
            type="button"
            on:click={handleAddGoalFromSheet}
            class="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-navy-950 font-black shadow-md flex items-center justify-center space-x-1.5 transition"
          >
            <span>⚽ Tambah Gol (+1 Skor Tim)</span>
          </button>

          <button 
            type="button"
            on:click={handleAddOwnGoalFromSheet}
            class="w-full py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold shadow-md flex items-center justify-center space-x-1.5 transition"
          >
            <span>⚠️ Gol Bunuh Diri (OG - Skor Lawan +1)</span>
          </button>

          <button 
            type="button"
            on:click={() => handleAddCardFromSheet('YELLOW')}
            class="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-navy-950 font-black shadow-md flex items-center justify-center space-x-1.5 transition"
          >
            <span>🟨 Berikan Kartu Kuning</span>
          </button>

          <button 
            type="button"
            on:click={() => handleAddCardFromSheet('RED')}
            class="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black shadow-md flex items-center justify-center space-x-1.5 transition"
          >
            <span>🟥 Berikan Kartu Merah (Ejection)</span>
          </button>

          <button 
            type="button"
            on:click={handleResetPlayerEvents}
            class="w-full py-2 rounded-xl bg-navy-900 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[11px] font-bold transition flex items-center justify-center space-x-1 mt-1"
          >
            <span>🗑️ Reset Gol & Kartu Pemain Ini</span>
          </button>
        </div>
      </div>
    </div>
  {/if}

</div>

<style>
  @media print {
    .official-match-sheet-container {
      width: 100% !important;
      max-width: 100% !important;
      height: auto !important;
      max-height: 200mm !important;
      min-height: 0 !important;
      padding: 0 !important;
      margin: 0 auto !important;
      border: none !important;
      box-shadow: none !important;
      page-break-inside: avoid !important;
      page-break-before: avoid !important;
      page-break-after: avoid !important;
      break-inside: avoid !important;
      break-after: avoid !important;
      overflow: hidden !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
    }
  }
</style>

<script lang="ts">
  import { onMount } from "svelte";
  import { 
    playersStore, 
    teamsStore, 
    matchesStore, 
    matchReportsStore,
    competitionsStore,
    addMatchGoalEvent 
  } from "$lib/stores/futsal";
  import { mockTopScorers } from "$lib/mock-data";
  import type { AgeCategory } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  let activeTab: "LEADERBOARD" | "INPUT" = "LEADERBOARD";
  let searchQuery = "";
  let selectedCompetitionFilter: string = "ALL";
  let selectedTeamFilter: string = "ALL";
  let expandedPlayerId: string | null = null;

  // Available competitions compiled dynamically from competitionsStore, matchesStore, and matchReportsStore
  $: competitionOptions = (() => {
    const compMap = new Map<string, { id: string; title: string; ageCategory?: string; season?: string }>();

    // 1. From competitionsStore
    ($competitionsStore || []).forEach(c => {
      if (c && c.title) {
        compMap.set(c.title.toLowerCase().trim(), {
          id: c.id,
          title: c.title,
          ageCategory: c.ageCategory,
          season: c.season
        });
      }
    });

    // 2. From matchesStore
    ($matchesStore || []).forEach(m => {
      if (m && m.competitionTitle) {
        const key = m.competitionTitle.toLowerCase().trim();
        if (!compMap.has(key)) {
          compMap.set(key, {
            id: `comp-match-${key}`,
            title: m.competitionTitle,
            ageCategory: m.ageCategory,
          });
        }
      }
    });

    // 3. From matchReportsStore
    Object.values($matchReportsStore || {}).forEach(rep => {
      if (rep && rep.competitionTitle) {
        const key = rep.competitionTitle.toLowerCase().trim();
        if (!compMap.has(key)) {
          compMap.set(key, {
            id: `comp-rep-${key}`,
            title: rep.competitionTitle,
            ageCategory: rep.ageCategory,
          });
        }
      }
    });

    return Array.from(compMap.values());
  })();

  interface GoalDetail {
    matchId?: string;
    matchTitle: string;
    matchDate?: string;
    minute: string | number;
    opponentName: string;
    isOwnGoal: boolean;
    source: "REPORT" | "EVENT" | "MOCK";
  }

  interface FullScorerRecord {
    id: string;
    playerId: string;
    playerName: string;
    nickname?: string;
    jerseyNumber: number;
    teamId: string;
    teamName: string;
    teamLogo: string;
    ageCategory: string;
    primaryCompetition?: string;
    competitionTitles: string[];
    photoUrl: string;
    regularGoals: number;
    ownGoals: number;
    totalGoals: number;
    matchesPlayed: number;
    goalsPerMatch: string;
    goalDetails: GoalDetail[];
  }

  // REACTIVE AGGREGATION: Collect all goals from Match Reports + Match Events
  $: aggregatedScorers = (() => {
    const scorerMap = new Map<string, FullScorerRecord>();

    function getOrCreateScorer(
      rawPlayerId: string, 
      playerName: string, 
      teamId: string, 
      teamName: string, 
      jerseyNumber: number = 10,
      ageCategory: string = "U16",
      competitionTitle?: string
    ): FullScorerRecord {
      const cleanName = playerName.replace(/^#\d+\s*/, "").replace(/\s*\(OG\)/i, "").trim();

      // 1. Link with actual player from playersStore
      const foundPlayer = $playersStore.find(p => 
        (rawPlayerId && p.id === rawPlayerId) || 
        p.fullName.toLowerCase() === cleanName.toLowerCase() ||
        (p.nickname && p.nickname.toLowerCase() === cleanName.toLowerCase()) ||
        p.fullName.toLowerCase().includes(cleanName.toLowerCase())
      );

      // 2. Link with actual team from teamsStore
      const foundTeam = foundPlayer?.teamId 
        ? $teamsStore.find(t => t.id === foundPlayer.teamId)
        : ($teamsStore.find(t => t.id === teamId) ||
           $teamsStore.find(t => 
             teamName.toLowerCase().includes(t.name.toLowerCase()) || 
             t.name.toLowerCase().includes(teamName.toLowerCase().replace(/\s*\([^)]*\)/g, "").trim())
           ));

      const resolvedPlayerName = foundPlayer ? foundPlayer.fullName : cleanName;
      const resolvedJerseyNumber = foundPlayer?.jerseyNumber ?? jerseyNumber ?? 10;
      let resolvedTeamName = foundTeam 
        ? foundTeam.name 
        : teamName.replace(/\s*\([^)]*vamos[^)]*\)/gi, "").replace(/\s*\([^)]*black\s*steel[^)]*\)/gi, "").trim();
      if (!resolvedTeamName) resolvedTeamName = teamName;

      const key = foundPlayer?.id || (rawPlayerId && rawPlayerId !== "ply-1"
        ? rawPlayerId
        : `${resolvedPlayerName.toLowerCase()}_${resolvedTeamName.toLowerCase()}`);

      if (!scorerMap.has(key)) {
        scorerMap.set(key, {
          id: `scr-${key}`,
          playerId: foundPlayer?.id || rawPlayerId || key,
          playerName: resolvedPlayerName,
          nickname: foundPlayer?.nickname || "",
          jerseyNumber: resolvedJerseyNumber,
          teamId: foundTeam?.id || teamId,
          teamName: resolvedTeamName,
          teamLogo: foundTeam?.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=100&auto=format&fit=crop&q=80",
          ageCategory: foundTeam?.ageCategory || foundPlayer?.teamName?.match(/U-?\d+/i)?.[0] || ageCategory || "U16",
          primaryCompetition: competitionTitle || "",
          competitionTitles: competitionTitle ? [competitionTitle] : [],
          photoUrl: foundPlayer?.photoUrl || `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`,
          regularGoals: 0,
          ownGoals: 0,
          totalGoals: 0,
          matchesPlayed: 1,
          goalsPerMatch: "0.00",
          goalDetails: [],
        });
      }
      const entry = scorerMap.get(key)!;
      if (competitionTitle && !entry.competitionTitles.some(c => c.toLowerCase() === competitionTitle.toLowerCase())) {
        entry.competitionTitles.push(competitionTitle);
        if (!entry.primaryCompetition) entry.primaryCompetition = competitionTitle;
      }
      return entry;
    }

    const recordedMatchesPerPlayer = new Map<string, Set<string>>();

    function markPlayerMatch(playerKey: string, matchId: string) {
      if (!recordedMatchesPerPlayer.has(playerKey)) {
        recordedMatchesPerPlayer.set(playerKey, new Set<string>());
      }
      recordedMatchesPerPlayer.get(playerKey)!.add(matchId);
    }

    // 1. Scan Official Match Reports in matchReportsStore
    Object.values($matchReportsStore).forEach(rep => {
      const matchTitle = `${rep.teamA?.teamName || 'Tim A'} vs ${rep.teamB?.teamName || 'Tim B'}`;
      const matchCat = rep.ageCategory || "U13";
      const matchComp = rep.competitionTitle || "Liga AAFI Paser 2026";

      // Team A Players
      (rep.teamA?.players || []).forEach(p => {
        if (!p.fullName) return;
        markPlayerMatch(p.playerId || p.fullName, rep.matchId);

        const goals = Array.isArray(p.goals) ? p.goals : [];
        goals.forEach(g => {
          if (!g) return;
          const isOG = String(g).includes("OG") || String(g).toLowerCase().includes("bunuh diri");
          const minuteClean = String(g).replace(/[^0-9]/g, "") || "1";

          if (isOG) {
            const entry = getOrCreateScorer(p.playerId, p.fullName, rep.teamA.teamId, rep.teamA.teamName, p.jerseyNumber, matchCat, matchComp);
            entry.ownGoals += 1;
            entry.goalDetails.push({
              matchId: rep.matchId,
              matchTitle,
              matchDate: rep.matchDate,
              minute: minuteClean,
              opponentName: rep.teamB?.teamName || "Lawan",
              isOwnGoal: true,
              source: "REPORT",
            });
          } else {
            const entry = getOrCreateScorer(p.playerId, p.fullName, rep.teamA.teamId, rep.teamA.teamName, p.jerseyNumber, matchCat, matchComp);
            entry.regularGoals += 1;
            entry.totalGoals += 1;
            entry.goalDetails.push({
              matchId: rep.matchId,
              matchTitle,
              matchDate: rep.matchDate,
              minute: minuteClean,
              opponentName: rep.teamB?.teamName || "Lawan",
              isOwnGoal: false,
              source: "REPORT",
            });
          }
        });
      });

      // Team B Players
      (rep.teamB?.players || []).forEach(p => {
        if (!p.fullName) return;
        markPlayerMatch(p.playerId || p.fullName, rep.matchId);

        const goals = Array.isArray(p.goals) ? p.goals : [];
        goals.forEach(g => {
          if (!g) return;
          const isOG = String(g).includes("OG") || String(g).toLowerCase().includes("bunuh diri");
          const minuteClean = String(g).replace(/[^0-9]/g, "") || "1";

          if (isOG) {
            const entry = getOrCreateScorer(p.playerId, p.fullName, rep.teamB.teamId, rep.teamB.teamName, p.jerseyNumber, matchCat, matchComp);
            entry.ownGoals += 1;
            entry.goalDetails.push({
              matchId: rep.matchId,
              matchTitle,
              matchDate: rep.matchDate,
              minute: minuteClean,
              opponentName: rep.teamA?.teamName || "Lawan",
              isOwnGoal: true,
              source: "REPORT",
            });
          } else {
            const entry = getOrCreateScorer(p.playerId, p.fullName, rep.teamB.teamId, rep.teamB.teamName, p.jerseyNumber, matchCat, matchComp);
            entry.regularGoals += 1;
            entry.totalGoals += 1;
            entry.goalDetails.push({
              matchId: rep.matchId,
              matchTitle,
              matchDate: rep.matchDate,
              minute: minuteClean,
              opponentName: rep.teamA?.teamName || "Lawan",
              isOwnGoal: false,
              source: "REPORT",
            });
          }
        });
      });
    });

    // 2. Scan Live Events in matchesStore for additional goals
    $matchesStore.forEach(m => {
      const matchTitle = `${m.homeTeam?.name || 'Home'} vs ${m.awayTeam?.name || 'Away'}`;
      const matchCat = m.ageCategory || "U13";
      const matchComp = m.competitionTitle || "Liga AAFI Paser 2026";

      (m.events || []).forEach(ev => {
        if (ev.eventType === "GOAL" || ev.eventType === "OWN_GOAL") {
          const isHome = ev.teamId === m.homeTeam?.id;
          const scoringTeam = isHome ? m.homeTeam : m.awayTeam;
          const opponentTeam = isHome ? m.awayTeam : m.homeTeam;

          const matchNumberMatch = ev.playerName.match(/^#(\d+)\s*(.*)$/);
          const jNo = matchNumberMatch ? parseInt(matchNumberMatch[1]) : 10;
          const cleanName = matchNumberMatch ? matchNumberMatch[2] : ev.playerName;

          const entry = getOrCreateScorer(ev.playerId || "", cleanName, ev.teamId, scoringTeam?.name || "Tim AAFI", jNo, matchCat, matchComp);
          markPlayerMatch(entry.playerId, m.id);

          // Prevent double counting if report already covered this match goal
          const alreadyAdded = entry.goalDetails.some(gd => 
            gd.matchId === m.id && 
            gd.minute == ev.minute && 
            gd.isOwnGoal === (ev.eventType === "OWN_GOAL")
          );

          if (!alreadyAdded) {
            if (ev.eventType === "OWN_GOAL") {
              entry.ownGoals += 1;
              entry.goalDetails.push({
                matchId: m.id,
                matchTitle,
                matchDate: m.matchDate,
                minute: ev.minute,
                opponentName: opponentTeam?.name || "Lawan",
                isOwnGoal: true,
                source: "EVENT",
              });
            } else {
              entry.regularGoals += 1;
              entry.totalGoals += 1;
              entry.goalDetails.push({
                matchId: m.id,
                matchTitle,
                matchDate: m.matchDate,
                minute: ev.minute,
                opponentName: opponentTeam?.name || "Lawan",
                isOwnGoal: false,
                source: "EVENT",
              });
            }
          }
        }
      });
    });

    // Calculate matches played count and goals per match ratio
    scorerMap.forEach((entry, key) => {
      const distinctMatches = recordedMatchesPerPlayer.get(key)?.size || recordedMatchesPerPlayer.get(entry.playerId)?.size;
      if (distinctMatches && distinctMatches > 0) {
        entry.matchesPlayed = Math.max(distinctMatches, 1);
      }
      entry.goalsPerMatch = (entry.totalGoals / Math.max(entry.matchesPlayed, 1)).toFixed(2);
    });

    // Sort descending by total goals, then goals/match, then matches played
    return Array.from(scorerMap.values())
      .filter(s => s.totalGoals > 0 || s.ownGoals > 0)
      .sort((a, b) => {
        if (b.totalGoals !== a.totalGoals) return b.totalGoals - a.totalGoals;
        return parseFloat(b.goalsPerMatch) - parseFloat(a.goalsPerMatch);
      });
  })();

  // Filtered Scorers based on search, competition, and team
  $: filteredScorers = aggregatedScorers.filter(s => {
    const matchesSearch = 
      s.playerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.teamName.toLowerCase().includes(searchQuery.toLowerCase());
    
    const selectedCompObj = competitionOptions.find(c => c.title.toLowerCase() === selectedCompetitionFilter.toLowerCase());

    const matchesCompetition = 
      selectedCompetitionFilter === "ALL" || 
      s.competitionTitles?.some(c => 
        c.toLowerCase() === selectedCompetitionFilter.toLowerCase() ||
        c.toLowerCase().includes(selectedCompetitionFilter.toLowerCase()) ||
        selectedCompetitionFilter.toLowerCase().includes(c.toLowerCase())
      ) ||
      (s.primaryCompetition && (
        s.primaryCompetition.toLowerCase() === selectedCompetitionFilter.toLowerCase() ||
        s.primaryCompetition.toLowerCase().includes(selectedCompetitionFilter.toLowerCase())
      )) ||
      (selectedCompObj && selectedCompObj.ageCategory && s.ageCategory && (
        selectedCompObj.ageCategory.toUpperCase() === s.ageCategory.toUpperCase()
      ));

    const matchesTeam = 
      selectedTeamFilter === "ALL" || 
      s.teamName.toLowerCase().includes(selectedTeamFilter.toLowerCase());

    return matchesSearch && matchesCompetition && matchesTeam;
  });

  // Top KPIs
  $: goldenBootLeader = aggregatedScorers[0] || null;
  $: totalGoalsAllMatches = aggregatedScorers.reduce((acc, s) => acc + s.totalGoals, 0);
  $: totalMatchesLogged = $matchesStore.length || 1;
  $: avgGoalsPerMatch = (totalGoalsAllMatches / Math.max(totalMatchesLogged, 1)).toFixed(1);

  // Most attacking team calculation
  $: mostAttackingTeam = (() => {
    const map = new Map<string, { name: string; goals: number; logo: string }>();
    aggregatedScorers.forEach(s => {
      if (!map.has(s.teamName)) {
        map.set(s.teamName, { name: s.teamName, goals: 0, logo: s.teamLogo });
      }
      map.get(s.teamName)!.goals += s.totalGoals;
    });
    const sorted = Array.from(map.values()).sort((a, b) => b.goals - a.goals);
    return sorted[0] || { name: $teamsStore[0]?.name || "TPFA U-16", goals: 0, logo: "" };
  })();

  // ================= FORM QUICK LOG GOL WASIT =================
  let selectedMatchId: string = $matchesStore[0]?.id || "";
  $: currentSelectedMatch = $matchesStore.find(m => m.id === selectedMatchId) || $matchesStore[0];

  let goalTeamSide: "home" | "away" = "home";
  $: currentGoalTeam = currentSelectedMatch ? (goalTeamSide === "home" ? currentSelectedMatch.homeTeam : currentSelectedMatch.awayTeam) : null;

  $: availablePlayersForGoal = (() => {
    if (!currentSelectedMatch || !currentGoalTeam) return [];
    
    const dsp = goalTeamSide === "home" ? currentSelectedMatch.dspTeamA : currentSelectedMatch.dspTeamB;
    if (dsp && dsp.players && dsp.players.length > 0) {
      return dsp.players.map(p => ({
        id: p.playerId,
        fullName: p.fullName,
        jerseyNumber: p.jerseyNumber,
        position: p.position,
      }));
    }

    const clubPlayers = $playersStore.filter(p => p.teamId === currentGoalTeam?.id);
    if (clubPlayers.length > 0) {
      return clubPlayers.map(p => ({
        id: p.id,
        fullName: p.fullName,
        jerseyNumber: p.jerseyNumber || 10,
        position: p.position || "FLANK",
      }));
    }

    return [
      { id: "custom-1", fullName: "Pemain " + currentGoalTeam.name, jerseyNumber: 10, position: "FLANK" }
    ];
  })();

  let selectedPlayerIdInput: string = "";
  $: if (availablePlayersForGoal.length > 0 && (!selectedPlayerIdInput || !availablePlayersForGoal.some(p => p.id === selectedPlayerIdInput))) {
    selectedPlayerIdInput = availablePlayersForGoal[0]?.id || "";
  }

  let goalMinuteInput: number = 10;
  let isOwnGoalInput: boolean = false;
  let successNotice = false;
  let successMessage = "";

  function handleAddGoal() {
    if (!currentSelectedMatch || !currentGoalTeam) {
      alert("Pilih pertandingan terlebih dahulu.");
      return;
    }

    const ply = availablePlayersForGoal.find(p => p.id === selectedPlayerIdInput);
    const pName = ply ? ply.fullName : "Pemain Tim";
    const jNo = ply ? ply.jerseyNumber : 10;
    const min = Number(goalMinuteInput) || 1;

    // 1. Add match goal event via futsal store helper
    addMatchGoalEvent(
      currentSelectedMatch.id,
      currentGoalTeam.id,
      `#${jNo} ${pName}`,
      min,
      isOwnGoalInput,
      selectedPlayerIdInput
    );

    // 2. Also update OfficialMatchReport if report exists
    matchReportsStore.update(store => {
      const rep = store[currentSelectedMatch.id];
      if (rep) {
        const teamSide = goalTeamSide === "home" ? "teamA" : "teamB";
        const tObj = rep[teamSide];
        if (tObj && tObj.players) {
          const matchP = tObj.players.find(p => p.playerId === selectedPlayerIdInput || p.fullName.toLowerCase() === pName.toLowerCase());
          if (matchP) {
            const mark = isOwnGoalInput ? `${min}' (OG)` : String(min);
            const emptyIdx = matchP.goals.findIndex(g => !g);
            if (emptyIdx !== -1) matchP.goals[emptyIdx] = mark;
            else matchP.goals = [...matchP.goals, mark];
          }
        }
        // Increment score
        if (min <= 20) {
          if (teamSide === "teamA") rep.score1stA = (rep.score1stA || 0) + 1;
          else rep.score1stB = (rep.score1stB || 0) + 1;
        } else {
          if (teamSide === "teamA") rep.score2ndA = (rep.score2ndA || 0) + 1;
          else rep.score2ndB = (rep.score2ndB || 0) + 1;
        }
      }
      return store;
    });

    successMessage = `Gol menit ${min}' oleh #${jNo} ${pName} (${currentGoalTeam.name}) berhasil dicatat & papan top skor terupdate!`;
    successNotice = true;
    setTimeout(() => successNotice = false, 4000);

    activeTab = "LEADERBOARD";
  }
</script>

<svelte:head>
  <title>Pencetak Gol & Top Skor (Golden Boot) | AAFI Superadmin</title>
</svelte:head>

<div class="space-y-6">
  <!-- Page Header -->
  <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <div class="flex items-center space-x-2">
        <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-wider border border-emerald-400/30 flex items-center space-x-1.5">
          <span class="text-xs">⚽</span>
          <span>Golden Boot Award Leaderboard</span>
        </span>
        <span class="text-xs text-teal-300/60 font-mono">Pembaruan Otomatis dari DSP & Match Sheet</span>
      </div>
      <h2 class="text-2xl font-bold text-white font-heading mt-1">Pencetak Gol Terbanyak & Top Skor</h2>
      <p class="text-xs text-teal-200/60">
        Pemeringkatan pencetak gol resmi turnamen AAFI yang terintegrasi langsung dengan lembar hasil pertandingan resmi (Match Report)
      </p>
    </div>

    <!-- Tab Switcher -->
    <div class="flex space-x-1 bg-navy-900 p-1.5 rounded-2xl border border-brand-500/20 shadow-xl">
      <button 
        on:click={() => activeTab = "LEADERBOARD"}
        class="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 {activeTab === 'LEADERBOARD' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/20' : 'text-teal-200 hover:text-white'}"
      >
        <span>🏆 Peringkat Top Skor</span>
        <span class="px-1.5 py-0.5 rounded-md bg-navy-950/40 text-[10px]">{aggregatedScorers.length}</span>
      </button>
      <button 
        on:click={() => activeTab = "INPUT"}
        class="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 {activeTab === 'INPUT' ? 'bg-emerald-400 text-navy-950 font-black shadow-lg shadow-emerald-500/20' : 'text-teal-200 hover:text-white'}"
      >
        <span>➕ Catat Gol Cepat Wasit</span>
      </button>
    </div>
  </div>

  <!-- Notification Banner -->
  {#if successNotice}
    <div class="p-4 bg-emerald-500/20 border border-emerald-500/40 rounded-2xl text-emerald-300 text-xs font-bold flex items-center justify-between shadow-xl shadow-emerald-950/40">
      <div class="flex items-center space-x-2">
        <span class="text-lg">⚽</span>
        <span>{successMessage}</span>
      </div>
      <span class="text-[10px] text-emerald-300/70 font-mono">Tersinkron Realtime</span>
    </div>
  {/if}

  {#if activeTab === "LEADERBOARD"}
    <!-- 4 KPI SUMMARY CARDS -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <!-- 1. Golden Boot Leader -->
      <div class="glass-panel p-5 rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/15 via-navy-950/60 to-navy-950 relative overflow-hidden shadow-xl">
        <div class="absolute -right-2 -bottom-2 text-6xl opacity-10 pointer-events-none">👟</div>
        <div class="flex items-center justify-between text-xs text-amber-300 font-bold mb-2">
          <span class="flex items-center space-x-1">
            <span>🥇</span>
            <span>PEMIMPIN TOP SKOR</span>
          </span>
          <span class="px-2 py-0.5 rounded-full bg-amber-400/20 text-[10px]">Golden Boot</span>
        </div>
        {#if goldenBootLeader}
          <div class="flex items-center space-x-3 mt-2">
            <img 
              src={goldenBootLeader.photoUrl} 
              alt={goldenBootLeader.playerName}
              class="w-12 h-12 rounded-xl object-cover border-2 border-amber-400/60 shadow-md"
            />
            <div class="min-w-0">
              <h4 class="text-base font-black text-white font-heading truncate">
                #{goldenBootLeader.jerseyNumber} {goldenBootLeader.playerName}
              </h4>
              <p class="text-[11px] text-teal-200/70 truncate">{goldenBootLeader.teamName}</p>
            </div>
          </div>
          <div class="mt-3 pt-3 border-t border-amber-400/20 flex justify-between items-baseline">
            <span class="text-2xl font-black text-amber-300 font-mono">{goldenBootLeader.totalGoals} <span class="text-xs text-amber-200 font-normal">Gol</span></span>
            <span class="text-[11px] text-teal-300/70">{goldenBootLeader.goalsPerMatch} gol/laga</span>
          </div>
        {:else}
          <div class="text-xs text-teal-200/50 py-3">Belum ada data pencetak gol</div>
        {/if}
      </div>

      <!-- 2. Total Goals -->
      <div class="glass-panel p-5 rounded-2xl border border-brand-500/20 bg-navy-950/60 shadow-xl">
        <div class="text-xs text-teal-300/70 font-bold mb-1 flex items-center space-x-1.5">
          <span>⚽</span>
          <span>TOTAL GOL KOMPETISI</span>
        </div>
        <div class="text-3xl font-black text-white font-mono mt-2">
          {totalGoalsAllMatches}
        </div>
        <p class="text-[11px] text-teal-200/60 mt-2">
          Dari seluruh pertandingan resmi yang telah dimainkan
        </p>
      </div>

      <!-- 3. Prolific Attacking Team -->
      <div class="glass-panel p-5 rounded-2xl border border-brand-500/20 bg-navy-950/60 shadow-xl">
        <div class="text-xs text-teal-300/70 font-bold mb-1 flex items-center space-x-1.5">
          <span>🛡️</span>
          <span>TIM PALING PRODUKTIF</span>
        </div>
        <div class="text-lg font-black text-emerald-300 truncate mt-2">
          {mostAttackingTeam.name}
        </div>
        <div class="flex items-center justify-between text-[11px] text-teal-200/60 mt-2">
          <span>Produktivitas Gol:</span>
          <span class="font-bold text-white font-mono">{mostAttackingTeam.goals} Gol</span>
        </div>
      </div>

      <!-- 4. Goals per Match -->
      <div class="glass-panel p-5 rounded-2xl border border-brand-500/20 bg-navy-950/60 shadow-xl">
        <div class="text-xs text-teal-300/70 font-bold mb-1 flex items-center space-x-1.5">
          <span>📊</span>
          <span>RATA-RATA GOL / LAGA</span>
        </div>
        <div class="text-3xl font-black text-brand-300 font-mono mt-2">
          {avgGoalsPerMatch}
        </div>
        <p class="text-[11px] text-teal-200/60 mt-2">
          Indeks agresivitas gol futsal turnamen musim 2026
        </p>
      </div>
    </div>

    <!-- TOP 3 PODIUM SHOWCASE -->
    {#if aggregatedScorers.length >= 3}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <!-- Rank 2: Silver -->
        <div class="glass-panel p-5 rounded-2xl border border-slate-400/30 bg-gradient-to-t from-slate-950 to-slate-900/40 text-center relative order-2 md:order-1 flex flex-col items-center justify-between shadow-lg">
          <div class="w-8 h-8 rounded-full bg-slate-300/20 border border-slate-300/40 text-slate-200 font-black text-sm flex items-center justify-center mb-2">
            🥈 2
          </div>
          <img src={aggregatedScorers[1].photoUrl} alt={aggregatedScorers[1].playerName} class="w-16 h-16 rounded-2xl object-cover border-2 border-slate-400/50 shadow-md" />
          <div class="mt-2">
            <h4 class="font-black text-white text-sm leading-tight">#{aggregatedScorers[1].jerseyNumber} {aggregatedScorers[1].playerName}</h4>
            <p class="text-[11px] text-teal-200/60 mt-0.5">{aggregatedScorers[1].teamName}</p>
          </div>
          <div class="mt-3 text-2xl font-black text-slate-200 font-mono">
            {aggregatedScorers[1].totalGoals} <span class="text-xs font-normal">Gol</span>
          </div>
        </div>

        <!-- Rank 1: Gold (Center & Raised) -->
        <div class="glass-panel p-6 rounded-2xl border-2 border-amber-400/60 bg-gradient-to-t from-amber-950/40 via-navy-950 to-navy-900 text-center relative order-1 md:order-2 flex flex-col items-center justify-between shadow-2xl scale-105 z-10">
          <div class="w-9 h-9 rounded-full bg-amber-400 text-navy-950 font-black text-base flex items-center justify-center shadow-lg shadow-amber-400/30 mb-2">
            🥇 1
          </div>
          <img src={aggregatedScorers[0].photoUrl} alt={aggregatedScorers[0].playerName} class="w-20 h-20 rounded-2xl object-cover border-2 border-amber-400 shadow-xl" />
          <div class="mt-2">
            <h4 class="font-black text-amber-200 text-base leading-tight">#{aggregatedScorers[0].jerseyNumber} {aggregatedScorers[0].playerName}</h4>
            <p class="text-xs text-teal-200/70 mt-0.5">{aggregatedScorers[0].teamName}</p>
          </div>
          <div class="mt-3 text-3xl font-black text-amber-300 font-mono">
            {aggregatedScorers[0].totalGoals} <span class="text-xs font-normal text-amber-200">Gol</span>
          </div>
        </div>

        <!-- Rank 3: Bronze -->
        <div class="glass-panel p-5 rounded-2xl border border-amber-700/40 bg-gradient-to-t from-amber-950/20 to-navy-900/40 text-center relative order-3 flex flex-col items-center justify-between shadow-lg">
          <div class="w-8 h-8 rounded-full bg-amber-700/30 border border-amber-700/50 text-amber-400 font-black text-sm flex items-center justify-center mb-2">
            🥉 3
          </div>
          <img src={aggregatedScorers[2].photoUrl} alt={aggregatedScorers[2].playerName} class="w-16 h-16 rounded-2xl object-cover border-2 border-amber-700/60 shadow-md" />
          <div class="mt-2">
            <h4 class="font-black text-white text-sm leading-tight">#{aggregatedScorers[2].jerseyNumber} {aggregatedScorers[2].playerName}</h4>
            <p class="text-[11px] text-teal-200/60 mt-0.5">{aggregatedScorers[2].teamName}</p>
          </div>
          <div class="mt-3 text-2xl font-black text-amber-500 font-mono">
            {aggregatedScorers[2].totalGoals} <span class="text-xs font-normal">Gol</span>
          </div>
        </div>
      </div>
    {/if}

    <!-- FILTERS & SEARCH TOOLBAR -->
    <div class="p-4 rounded-2xl bg-navy-950/80 border border-brand-500/20 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 text-xs">
      <div class="relative flex-1 max-w-sm">
        <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-teal-400/50">
          🔍
        </span>
        <input 
          type="text" 
          bind:value={searchQuery}
          placeholder="Cari pencetak gol atau nama klub..."
          class="w-full bg-navy-900 border border-brand-500/25 rounded-xl pl-9 pr-3 py-2 text-white placeholder-teal-300/40 text-xs focus:outline-none focus:border-brand-400"
        />
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <!-- Competition Filter -->
        <div class="flex items-center space-x-2">
          <span class="text-teal-300/80 font-bold flex items-center space-x-1">
            <span>🏆</span>
            <span>Kompetisi:</span>
          </span>
          <select 
            bind:value={selectedCompetitionFilter}
            class="bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-1.5 text-brand-300 font-bold focus:outline-none focus:border-brand-400 text-xs max-w-[240px] truncate"
          >
            <option value="ALL">🏆 Semua Kompetisi / Liga</option>
            {#each competitionOptions as comp}
              <option value={comp.title}>
                {comp.title} {comp.ageCategory ? `(${comp.ageCategory})` : ''}
              </option>
            {/each}
          </select>
        </div>
      </div>
    </div>

    <!-- MAIN LEADERBOARD TABLE -->
    <div class="glass-panel rounded-2xl border border-brand-500/20 overflow-hidden shadow-2xl">
      <div class="px-6 py-4 bg-navy-900/80 border-b border-brand-500/20 flex justify-between items-center">
        <div>
          <h3 class="text-sm font-bold text-white font-heading flex items-center space-x-2">
            <span>Tabel Klasemen Sepatu Emas (Top Scorers)</span>
            <span class="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 text-[10px] font-bold border border-emerald-500/20">
              Live Verified Data
            </span>
          </h3>
          <p class="text-[11px] text-teal-200/60 mt-0.5">
            Klik baris pemain untuk membuka rincian menit gol dan pertandingan lawan
          </p>
        </div>
        <span class="text-xs text-teal-200/70 font-mono">Total {filteredScorers.length} Penembak Jitu</span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-teal-100">
          <thead class="bg-navy-950/80 text-[11px] uppercase tracking-wider text-brand-300 font-bold border-b border-brand-500/15">
            <tr>
              <th class="py-3.5 px-4 text-center w-14">Rank</th>
              <th class="py-3.5 px-4">Pemain / Atlet</th>
              <th class="py-3.5 px-4">Klub / Tim</th>
              <th class="py-3.5 px-4 text-center">Kompetisi & KU</th>
              <th class="py-3.5 px-4 text-center">Laga Main</th>
              <th class="py-3.5 px-4 text-center">Gol Reguler</th>
              <th class="py-3.5 px-4 text-center">Gol OG Lawan</th>
              <th class="py-3.5 px-4 text-center">Rasio / Laga</th>
              <th class="py-3.5 px-4 text-center">Total Gol</th>
              <th class="py-3.5 px-4 text-center">Rincian</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-brand-500/10 font-medium">
            {#each filteredScorers as s, index}
              <tr 
                on:click={() => expandedPlayerId = (expandedPlayerId === s.id ? null : s.id)}
                class="hover:bg-brand-500/10 transition cursor-pointer {index < 3 ? 'bg-brand-500/5' : ''}"
              >
                <!-- Rank -->
                <td class="py-3.5 px-4 text-center">
                  {#if index === 0}
                    <span class="w-7 h-7 rounded-lg bg-amber-400 text-navy-950 font-black text-xs inline-flex items-center justify-center shadow-md shadow-amber-400/30">
                      🥇 1
                    </span>
                  {:else if index === 1}
                    <span class="w-7 h-7 rounded-lg bg-slate-300 text-navy-950 font-black text-xs inline-flex items-center justify-center shadow-md shadow-slate-300/30">
                      🥈 2
                    </span>
                  {:else if index === 2}
                    <span class="w-7 h-7 rounded-lg bg-amber-700 text-white font-black text-xs inline-flex items-center justify-center shadow-md shadow-amber-700/30">
                      🥉 3
                    </span>
                  {:else}
                    <span class="w-6 h-6 rounded-md bg-navy-900 text-teal-300/70 font-mono font-bold text-xs inline-flex items-center justify-center border border-brand-500/15">
                      {index + 1}
                    </span>
                  {/if}
                </td>

                <!-- Player Details -->
                <td class="py-3.5 px-4">
                  <div class="flex items-center space-x-3">
                    <img 
                      src={s.photoUrl} 
                      alt={s.playerName} 
                      class="w-9 h-9 rounded-xl object-cover border border-brand-500/30 shadow-sm shrink-0" 
                    />
                    <div>
                      <div class="font-black text-white text-sm flex items-center space-x-1.5">
                        <span class="text-brand-300 font-mono text-xs">#{s.jerseyNumber}</span>
                        <span>{s.playerName}</span>
                      </div>
                      {#if s.nickname}
                        <div class="text-[10px] text-teal-300/60">"{s.nickname}"</div>
                      {/if}
                    </div>
                  </div>
                </td>

                <!-- Club -->
                <td class="py-3.5 px-4 text-teal-200">
                  <div class="font-medium text-white">{s.teamName}</div>
                </td>

                <!-- Kompetisi & KU -->
                <td class="py-3.5 px-4 text-center">
                  <div class="flex flex-col items-center gap-1">
                    <span class="px-2 py-0.5 rounded-md bg-navy-900 text-brand-300 text-[10px] font-bold border border-brand-500/20 max-w-[130px] truncate" title={s.primaryCompetition || s.competitionTitles[0] || 'Liga AAFI 2026'}>
                      {s.primaryCompetition || s.competitionTitles[0] || 'Liga AAFI 2026'}
                    </span>
                    {#if s.ageCategory}
                      <span class="px-1.5 py-0.2 rounded text-[9px] font-bold bg-teal-500/10 text-teal-300 border border-teal-500/20">
                        {s.ageCategory}
                      </span>
                    {/if}
                  </div>
                </td>

                <!-- Matches -->
                <td class="py-3.5 px-4 text-center font-mono text-teal-200">
                  {s.matchesPlayed}
                </td>

                <!-- Regular Goals -->
                <td class="py-3.5 px-4 text-center font-mono font-bold text-teal-100">
                  {s.regularGoals}
                </td>

                <!-- OG Goals -->
                <td class="py-3.5 px-4 text-center font-mono text-teal-300/60">
                  {s.ownGoals > 0 ? s.ownGoals : '-'}
                </td>

                <!-- Ratio -->
                <td class="py-3.5 px-4 text-center font-mono text-teal-300">
                  {s.goalsPerMatch}
                </td>

                <!-- Total Goals (Big & Bold) -->
                <td class="py-3.5 px-4 text-center">
                  <span class="text-base font-black text-brand-300 font-mono bg-brand-500/10 px-3 py-1 rounded-xl border border-brand-400/30">
                    {s.totalGoals}
                  </span>
                </td>

                <!-- Expand Toggle -->
                <td class="py-3.5 px-4 text-center text-teal-300/70">
                  <span class="text-xs">{expandedPlayerId === s.id ? '▲ Tutup' : '▼ Rincian'}</span>
                </td>
              </tr>

              <!-- EXPANDED GOAL BREAKDOWN ROW -->
              {#if expandedPlayerId === s.id}
                <tr class="bg-navy-950/90 border-y border-brand-500/30">
                  <td colspan="10" class="p-4 sm:p-6">
                    <div class="space-y-3">
                      <div class="flex items-center justify-between border-b border-brand-500/20 pb-2">
                        <h5 class="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                          <span>⚽ Rincian Gol: #{s.jerseyNumber} {s.playerName}</span>
                          <span class="text-teal-300/60 font-normal">({s.teamName})</span>
                        </h5>
                        <span class="text-[11px] text-teal-200/60">Total {s.goalDetails.length} Aksi Gol Tercatat</span>
                      </div>

                      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                        {#each s.goalDetails as gd}
                          <div class="p-2.5 rounded-xl bg-navy-900 border border-brand-500/20 flex items-center justify-between">
                            <div>
                              <div class="font-bold text-white flex items-center space-x-1.5">
                                <span>{gd.isOwnGoal ? '⚠️' : '⚽'}</span>
                                <span>Menit {gd.minute}'</span>
                                {#if gd.isOwnGoal}
                                  <span class="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold">OG</span>
                                {/if}
                              </div>
                              <div class="text-[10px] text-teal-200/70 mt-0.5">{gd.matchTitle}</div>
                            </div>
                            <span class="text-[10px] text-teal-300/50 font-mono">vs {gd.opponentName}</span>
                          </div>
                        {/each}
                      </div>
                    </div>
                  </td>
                </tr>
              {/if}
            {/each}

            {#if filteredScorers.length === 0}
              <tr>
                <td colspan="10" class="py-12 text-center text-teal-200/50 italic">
                  Tidak ada data pencetak gol yang sesuai dengan filter pencarian.
                </td>
              </tr>
            {/if}
          </tbody>
        </table>
      </div>
    </div>
  {/if}

  <!-- TAB 2: CONNECTED QUICK GOAL LOGGER FORM -->
  {#if activeTab === "INPUT"}
    <div class="glass-panel p-6 sm:p-8 rounded-2xl border border-brand-500/25 max-w-2xl mx-auto space-y-6 shadow-2xl relative">
      <div class="border-b border-brand-500/15 pb-4">
        <span class="px-2.5 py-0.5 rounded-full bg-emerald-400/15 text-emerald-300 text-[10px] font-bold border border-emerald-400/30 uppercase tracking-wider">
          Pencatatan Gol Wasit & Operator
        </span>
        <h3 class="text-lg font-bold text-white font-heading mt-1">Catat Gol Cepat & Sinkronkan Papan Top Skor</h3>
        <p class="text-xs text-teal-200/60">
          Gol yang dicatat otomatis memperbarui skor pertandingan, lembar hasil resmi (DSP), dan akumulasi Golden Boot
        </p>
      </div>

      <div class="space-y-4 text-xs">
        <!-- 1. Match Selector -->
        <div>
          <label class="block text-teal-200/90 mb-1.5 font-bold">1. Pilih Pertandingan</label>
          <select 
            bind:value={selectedMatchId}
            class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white font-medium focus:outline-none focus:border-brand-400"
          >
            {#each $matchesStore as match}
              <option value={match.id}>
                [{match.ageCategory}] {match.homeTeam.name} vs {match.awayTeam.name} — {match.matchDate.split(' ')[0]} ({match.competitionTitle || 'Liga AAFI'})
              </option>
            {/each}
          </select>
        </div>

        {#if currentSelectedMatch}
          <!-- 2. Team Selector -->
          <div>
            <label class="block text-teal-200/90 mb-1.5 font-bold">2. Tim yang Mencetak Gol / Menambah Skor</label>
            <div class="grid grid-cols-2 gap-3">
              <button 
                type="button"
                on:click={() => goalTeamSide = "home"}
                class="p-3 rounded-xl border text-left transition flex items-center justify-between {goalTeamSide === 'home' ? 'bg-brand-500/20 border-brand-400 text-white font-bold' : 'bg-navy-950 border-brand-500/20 text-teal-200/70 hover:border-brand-500/40'}"
              >
                <div>
                  <span class="text-[10px] text-teal-300/60 block uppercase">Tim Tuan Rumah</span>
                  <span>{currentSelectedMatch.homeTeam.name}</span>
                </div>
                {#if goalTeamSide === 'home'}<span>✓</span>{/if}
              </button>
              
              <button 
                type="button"
                on:click={() => goalTeamSide = "away"}
                class="p-3 rounded-xl border text-left transition flex items-center justify-between {goalTeamSide === 'away' ? 'bg-brand-500/20 border-brand-400 text-white font-bold' : 'bg-navy-950 border-brand-500/20 text-teal-200/70 hover:border-brand-500/40'}"
              >
                <div>
                  <span class="text-[10px] text-teal-300/60 block uppercase">Tim Tamu</span>
                  <span>{currentSelectedMatch.awayTeam.name}</span>
                </div>
                {#if goalTeamSide === 'away'}<span>✓</span>{/if}
              </button>
            </div>
          </div>

          <!-- 3. Player Selector from DSP/Roster -->
          <div>
            <label class="block text-teal-200/90 mb-1.5 font-bold">3. Pilih Pemain Pencetak Gol</label>
            <select 
              bind:value={selectedPlayerIdInput}
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white font-medium focus:outline-none focus:border-brand-400"
            >
              {#each availablePlayersForGoal as ply}
                <option value={ply.id}>
                  #{ply.jerseyNumber} {ply.fullName} ({ply.position || 'Pemain'})
                </option>
              {/each}
            </select>
          </div>
        {/if}

        <!-- 4. Minute & Own Goal Checkbox -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <label class="block text-teal-200/90 mb-1.5 font-bold">4. Menit Gol Tercipta</label>
            <input 
              type="number" 
              min="1" 
              max="50"
              bind:value={goalMinuteInput}
              placeholder="Contoh: 14"
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-400 font-mono"
            />
          </div>

          <div class="pt-5">
            <label class="flex items-center space-x-2.5 cursor-pointer select-none">
              <input 
                type="checkbox" 
                bind:checked={isOwnGoalInput}
                class="w-4 h-4 rounded text-brand-500 focus:ring-0 focus:outline-none bg-navy-950 border-brand-500/40"
              />
              <span class="text-xs font-bold text-teal-200">Gol Bunuh Diri (Own Goal)</span>
            </label>
          </div>
        </div>

        <!-- Submit Button -->
        <button 
          on:click={handleAddGoal}
          class="w-full py-3.5 bg-gradient-to-r from-brand-500 via-teal-400 to-emerald-400 hover:from-brand-400 hover:to-emerald-300 text-navy-950 font-black rounded-xl text-xs shadow-lg shadow-brand-500/30 transition transform hover:-translate-y-0.5 flex items-center justify-center space-x-2"
        >
          <span>⚽</span>
          <span>Catat Gol & Perbarui Klasemen Top Skor</span>
        </button>
      </div>
    </div>
  {/if}
</div>

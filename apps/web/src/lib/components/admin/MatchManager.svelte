<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import type { Match, DSPPlayer } from "../../types";
  import { adjustLiveScore, addMatchGoalEvent, addMatchCardEvent, setMatchStatus, matchReportsStore, competitionsStore, saveOfficialMatchReport, academiesStore, playersStore } from "../../stores/futsal";
  import MatchReportModal from "./MatchReportModal.svelte";
  import MatchDspSubmissionModal from "../manager/MatchDspSubmissionModal.svelte";

  export let matches: Match[] = [];

  let selectedCompetitionFilter = "ALL";
  let selectedStatusFilter = "ALL";
  let searchQuery = "";
  let activeDspSide: "teamA" | "teamB" | null = null;

  $: filteredMatches = matches.filter(m => {
    const matchesComp = selectedCompetitionFilter === "ALL" || m.competitionTitle.toLowerCase().includes(selectedCompetitionFilter.toLowerCase());
    const matchesStatus = selectedStatusFilter === "ALL" || m.status === selectedStatusFilter;
    const matchesSearch = m.homeTeam.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          m.awayTeam.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          m.venue.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesComp && matchesStatus && matchesSearch;
  });

  let selectedMatchId = matches[0]?.id || "";
  $: selectedMatch = matches.find(m => m.id === selectedMatchId) || filteredMatches[0] || matches[0];
  let showOfficialReportModal = false;

  // Selected player for fast action modal / popover
  let activePlayerAction: { player: DSPPlayer; teamSide: "teamA" | "teamB"; teamName: string; teamId: string } | null = null;

  // Accumulated Fouls (Standard Futsal Rules: max 5 fouls per half, 6th+ = 10m Second Penalty)
  let homeFouls = 3;
  let awayFouls = 4;

  // Live Timer State (Futsal standard: 20 mins per half)
  let timerSeconds = 20 * 60; // 1200 seconds
  let timerRunning = false;
  let timerInterval: any = null;
  let matchPeriod: "BABAK_1" | "HALF_TIME" | "BABAK_2" | "EXTRA_TIME" | "PENALTY" = "BABAK_1";

  // Time Out Timer (60s countdown)
  let timeoutSeconds = 60;
  let timeoutRunning = false;
  let timeoutInterval: any = null;
  let activeTimeoutTeam = "";

  // Get current DSP roster from matchReportsStore or fallback to club players
  $: currentReport = selectedMatch ? $matchReportsStore[selectedMatch.id] : null;
  
  $: homePlayers = (() => {
    if (currentReport?.teamA?.players && currentReport.teamA.players.length > 0) {
      return currentReport.teamA.players;
    }
    if (selectedMatch) {
      const hId = selectedMatch.homeTeam?.id;
      const hName = selectedMatch.homeTeam?.name || "";
      const clubRoster = $playersStore.filter(p => 
        (hId && p.teamId === hId) || 
        (p.teamName && p.teamName.toLowerCase().includes(hName.toLowerCase()))
      );
      if (clubRoster.length > 0) {
        return clubRoster.slice(0, 14).map((p, idx): DSPPlayer => ({
          playerId: p.id,
          jerseyNumber: p.jerseyNumber || (idx + 1),
          fullName: p.fullName,
          position: p.position,
          status: idx < 5 ? "P" : "S",
          isCaptain: idx === 0,
          isGk: p.position === "GK",
          yellowCard1Minute: "",
          yellowCard2Minute: "",
          redCardMinute: "",
          goals: ["", "", "", "", "", "", "", "", "", ""],
        }));
      }
    }
    return [];
  })();

  $: awayPlayers = (() => {
    if (currentReport?.teamB?.players && currentReport.teamB.players.length > 0) {
      return currentReport.teamB.players;
    }
    if (selectedMatch) {
      const aId = selectedMatch.awayTeam?.id;
      const aName = selectedMatch.awayTeam?.name || "";
      const clubRoster = $playersStore.filter(p => 
        (aId && p.teamId === aId) || 
        (p.teamName && p.teamName.toLowerCase().includes(aName.toLowerCase()))
      );
      if (clubRoster.length > 0) {
        return clubRoster.slice(0, 14).map((p, idx): DSPPlayer => ({
          playerId: p.id,
          jerseyNumber: p.jerseyNumber || (idx + 1),
          fullName: p.fullName,
          position: p.position,
          status: idx < 5 ? "P" : "S",
          isCaptain: idx === 0,
          isGk: p.position === "GK",
          yellowCard1Minute: "",
          yellowCard2Minute: "",
          redCardMinute: "",
          goals: ["", "", "", "", "", "", "", "", "", ""],
        }));
      }
    }
    return [];
  })();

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

  function resetTimer(seconds = 20 * 60) {
    clearInterval(timerInterval);
    timerRunning = false;
    timerSeconds = seconds;
  }

  function adjustTimer(deltaSeconds: number) {
    timerSeconds = Math.max(0, timerSeconds + deltaSeconds);
  }

  // Start 60s Futsal Official Timeout
  function startTimeout(teamName: string) {
    if (timeoutRunning) {
      clearInterval(timeoutInterval);
      timeoutRunning = false;
      return;
    }
    activeTimeoutTeam = teamName;
    timeoutSeconds = 60;
    timeoutRunning = true;
    playBuzzerSound();

    timeoutInterval = setInterval(() => {
      if (timeoutSeconds > 0) {
        timeoutSeconds -= 1;
      } else {
        clearInterval(timeoutInterval);
        timeoutRunning = false;
        playBuzzerSound();
        alert(`⏱️ Time Out untuk ${teamName} (1 Menit) telah selesai!`);
      }
    }, 1000);
  }

  function adjustFouls(team: "home" | "away", delta: number) {
    if (team === "home") {
      homeFouls = Math.max(0, homeFouls + delta);
      if (homeFouls >= 6) playBuzzerSound();
    } else {
      awayFouls = Math.max(0, awayFouls + delta);
      if (awayFouls >= 6) playBuzzerSound();
    }
  }

  // Web Audio API Synthesizer for Futsal Arena Buzzer / Horn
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

  function updateScore(homeDelta: number, awayDelta: number) {
    if (!selectedMatch) return;
    adjustLiveScore(selectedMatch.id, homeDelta, awayDelta);
  }

  function handleSetStatus(newStatus: Match["status"]) {
    if (!selectedMatch) return;
    setMatchStatus(selectedMatch.id, newStatus);
    if (newStatus === "FT") {
      clearInterval(timerInterval);
      timerRunning = false;
    }
  }

  // Log Player Event directly from roster click
  function logPlayerGoal(player: DSPPlayer, teamId: string) {
    if (!selectedMatch) return;
    const elapsedMinute = Math.min(40, Math.max(1, Math.floor((1200 - timerSeconds) / 60) + (matchPeriod === "BABAK_2" ? 20 : 0) + 1));
    addMatchGoalEvent(selectedMatch.id, teamId, player.fullName, elapsedMinute);
    activePlayerAction = null;
  }

  function logPlayerCard(player: DSPPlayer, teamId: string, cardType: "YELLOW_CARD" | "RED_CARD") {
    if (!selectedMatch) return;
    const elapsedMinute = Math.min(40, Math.max(1, Math.floor((1200 - timerSeconds) / 60) + (matchPeriod === "BABAK_2" ? 20 : 0) + 1));
    if (!selectedMatch.events) selectedMatch.events = [];
    selectedMatch.events.push({
      id: "ev-" + Date.now(),
      matchId: selectedMatch.id,
      teamId,
      playerName: player.fullName,
      eventType: cardType,
      minute: elapsedMinute,
    });
    matches = [...matches];
    activePlayerAction = null;
  }

  let showQuickEventModal: "GOAL" | "YELLOW_CARD" | "RED_CARD" | "FOUL" | null = null;
  let quickEventTeamSide: "home" | "away" = "home";
  let quickEventPlayerName = "";
  let quickEventPlayerNumber = "";
  let quickEventMinute = 1;
  let quickEventSearch = "";
  let quickEventPositionFilter: "ALL" | "STARTER" | "SUB" | "GK" = "ALL";
  let quickEventGoalType: "OPEN_PLAY" | "PENALTY_6M" | "SECOND_PENALTY_10M" | "OWN_GOAL" = "OPEN_PLAY";
  let quickEventCardReason: string = "Pelanggaran Taktikal / Menjegal Keras";
  let quickEventAssistPlayerName = "";

  $: activeQuickPlayers = quickEventTeamSide === "home" ? homePlayers : awayPlayers;

  $: filteredQuickPlayers = activeQuickPlayers.filter(p => {
    const query = quickEventSearch.trim().toLowerCase();
    const matchesSearch = !query || 
      p.fullName.toLowerCase().includes(query) || 
      String(p.jerseyNumber).includes(query);
    const matchesPos = 
      quickEventPositionFilter === "ALL" ||
      (quickEventPositionFilter === "STARTER" && p.status === "P") ||
      (quickEventPositionFilter === "SUB" && p.status === "S") ||
      (quickEventPositionFilter === "GK" && (p.isGk || p.position === "GK"));
    return matchesSearch && matchesPos;
  });

  function openQuickEventModal(type: "GOAL" | "YELLOW_CARD" | "RED_CARD" | "FOUL", teamSide: "home" | "away" = "home") {
    showQuickEventModal = type;
    quickEventTeamSide = teamSide;
    const elapsed = Math.min(40, Math.max(1, Math.floor((1200 - timerSeconds) / 60) + (matchPeriod === "BABAK_2" ? 20 : 0) + 1));
    quickEventMinute = elapsed;
    quickEventSearch = "";
    quickEventPositionFilter = "ALL";
    quickEventGoalType = "OPEN_PLAY";
    quickEventAssistPlayerName = "";
    quickEventCardReason = "Pelanggaran Taktikal / Menjegal Keras";

    const targetPlayers = teamSide === "home" ? homePlayers : awayPlayers;
    if (targetPlayers.length > 0) {
      quickEventPlayerName = targetPlayers[0].fullName;
      quickEventPlayerNumber = String(targetPlayers[0].jerseyNumber);
    } else {
      quickEventPlayerName = "";
      quickEventPlayerNumber = "";
    }
  }

  function handleSelectQuickPlayer(p: DSPPlayer) {
    quickEventPlayerName = p.fullName;
    quickEventPlayerNumber = String(p.jerseyNumber);
  }

  function adjustQuickMinute(delta: number) {
    quickEventMinute = Math.min(50, Math.max(1, quickEventMinute + delta));
  }

  function submitQuickEvent() {
    if (!selectedMatch || !showQuickEventModal) return;
    const isHome = quickEventTeamSide === "home";
    const teamId = isHome ? selectedMatch.homeTeam.id : selectedMatch.awayTeam.id;
    const teamName = isHome ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name;

    if (showQuickEventModal === "FOUL") {
      adjustFouls(quickEventTeamSide, 1);
      showQuickEventModal = null;
      return;
    }

    let finalPlayerName = quickEventPlayerName || ("Pemain " + teamName);
    if (showQuickEventModal === "GOAL") {
      if (quickEventGoalType === "PENALTY_6M") finalPlayerName += " (P)";
      else if (quickEventGoalType === "SECOND_PENALTY_10M") finalPlayerName += " (10m PK)";
      else if (quickEventGoalType === "OWN_GOAL") finalPlayerName += " (OG)";
      addMatchGoalEvent(selectedMatch.id, teamId, finalPlayerName, quickEventMinute);
    } else if (showQuickEventModal === "YELLOW_CARD" || showQuickEventModal === "RED_CARD") {
      addMatchCardEvent(selectedMatch.id, teamId, finalPlayerName, showQuickEventModal, quickEventMinute);
    }

    showQuickEventModal = null;
  }

  onDestroy(() => {
    if (timerInterval) clearInterval(timerInterval);
    if (timeoutInterval) clearInterval(timeoutInterval);
  });
</script>

<div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
  
  <!-- Left Column: Match Filter & List (Col 4) -->
  <div class="lg:col-span-4 space-y-3">
    
    <!-- Filter Bar for Matches -->
    <div class="space-y-2 p-3.5 rounded-2xl bg-navy-950/80 border border-brand-500/20 text-xs">
      <span class="text-[10px] font-bold text-brand-300 uppercase tracking-widest block">Filter Pertandingan</span>
      
      <!-- Competition Filter -->
      <select 
        bind:value={selectedCompetitionFilter}
        class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-2.5 py-1.5 text-white font-bold focus:outline-none focus:border-brand-400"
      >
        <option value="ALL">Semua Kompetisi</option>
        {#each $competitionsStore as comp}
          <option value={comp.title}>{comp.title} ({comp.ageCategory})</option>
        {/each}
      </select>

      <!-- Status Filter -->
      <div class="flex space-x-1">
        <button 
          on:click={() => selectedStatusFilter = "ALL"}
          class="flex-1 py-1 rounded-lg text-[10px] font-bold transition {selectedStatusFilter === 'ALL' ? 'bg-brand-500 text-navy-950 shadow' : 'bg-navy-900 text-teal-300/60'}"
        >
          Semua
        </button>
        <button 
          on:click={() => selectedStatusFilter = "LIVE"}
          class="flex-1 py-1 rounded-lg text-[10px] font-bold transition {selectedStatusFilter === 'LIVE' ? 'bg-rose-500 text-white shadow' : 'bg-navy-900 text-teal-300/60'}"
        >
          🔴 Live
        </button>
        <button 
          on:click={() => selectedStatusFilter = "SCHEDULED"}
          class="flex-1 py-1 rounded-lg text-[10px] font-bold transition {selectedStatusFilter === 'SCHEDULED' ? 'bg-brand-400 text-navy-950 shadow' : 'bg-navy-900 text-teal-300/60'}"
        >
          Terjadwal
        </button>
        <button 
          on:click={() => selectedStatusFilter = "FT"}
          class="flex-1 py-1 rounded-lg text-[10px] font-bold transition {selectedStatusFilter === 'FT' ? 'bg-emerald-500 text-navy-950 shadow' : 'bg-navy-900 text-teal-300/60'}"
        >
          FT
        </button>
      </div>

      <input 
        type="text" 
        bind:value={searchQuery}
        placeholder="Cari tim atau venue..." 
        class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-2.5 py-1.5 text-white text-[11px] focus:outline-none focus:border-brand-400"
      />
    </div>

    <!-- Match List Items -->
    <div class="space-y-2 max-h-[640px] overflow-y-auto custom-scrollbar p-0.5">
      {#each filteredMatches as match}
        <button
          on:click={() => selectedMatchId = match.id}
          class="w-full text-left p-3.5 rounded-2xl border transition flex flex-col justify-between {selectedMatch?.id === match.id ? 'bg-brand-500/15 border-brand-400 shadow-lg shadow-brand-500/20' : 'glass-panel border-brand-500/15 hover:border-brand-400/40'}"
        >
          <div class="flex justify-between items-center text-[10px] text-teal-200/70 mb-2">
            <span class="font-medium truncate max-w-[150px]">{match.competitionTitle}</span>
            <span class="px-2 py-0.5 rounded-full font-bold {match.status === 'LIVE' ? 'bg-rose-500/20 text-rose-400 animate-pulse border border-rose-500/30' : match.status === 'FT' ? 'bg-brand-900/60 text-brand-300' : 'bg-navy-900 text-teal-300/70'}">
              {match.status} {match.status === 'LIVE' ? `${match.currentMinute || 15}'` : ''}
            </span>
          </div>

          <div class="flex justify-between items-center text-sm font-bold text-white">
            <span class="truncate max-w-[110px]">{match.homeTeam.name}</span>
            <span class="font-mono text-brand-300 text-base px-2 py-0.5 rounded bg-navy-950 border border-brand-500/20">{match.homeScore} - {match.awayScore}</span>
            <span class="truncate max-w-[110px] text-right">{match.awayTeam.name}</span>
          </div>

          <div class="mt-2 text-[10px] text-teal-300/50 flex justify-between">
            <span>📍 {match.venue}</span>
            <span>{match.matchDate}</span>
          </div>
        </button>
      {/each}

      {#if filteredMatches.length === 0}
        <div class="text-center py-8 text-xs text-teal-200/50 italic glass-panel rounded-2xl border border-brand-500/15">
          Tidak ada pertandingan yang cocok dengan filter.
        </div>
      {/if}
    </div>
  </div>

  <!-- Right Column: Operator Console & DSP Action (Col 8) -->
  <div class="lg:col-span-8">
    {#if selectedMatch}
      <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 space-y-6 shadow-2xl">
        
        <!-- Header & Match status controls -->
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 border-b border-brand-500/15 gap-3">
          <div>
            <span class="text-xs font-bold text-brand-300 uppercase tracking-widest">{selectedMatch.competitionTitle} ({selectedMatch.ageCategory})</span>
            <h2 class="text-lg font-bold text-white font-heading mt-0.5">{selectedMatch.homeTeam.name} vs {selectedMatch.awayTeam.name}</h2>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button on:click={() => handleSetStatus('SCHEDULED')} class="px-3 py-1 rounded-xl text-xs font-bold transition {selectedMatch.status === 'SCHEDULED' ? 'bg-brand-500 text-navy-950 shadow-md font-black' : 'bg-navy-900 text-teal-200/60'}">Scheduled</button>
            <button on:click={() => handleSetStatus('LIVE')} class="px-3 py-1 rounded-xl text-xs font-bold transition {selectedMatch.status === 'LIVE' ? 'bg-rose-500 text-white animate-pulse shadow-md font-black' : 'bg-navy-900 text-teal-200/60'}">Live</button>
            <button on:click={() => handleSetStatus('FT')} class="px-3 py-1 rounded-xl text-xs font-bold transition {selectedMatch.status === 'FT' ? 'bg-brand-400 text-navy-950 shadow-md font-black' : 'bg-navy-900 text-teal-200/60'}">Full Time</button>
            <button 
              on:click={() => showOfficialReportModal = true}
              class="px-3 py-1 rounded-xl text-xs font-bold bg-navy-900 hover:bg-navy-800 text-teal-300 border border-teal-500/30 transition flex items-center space-x-1 shadow-sm"
              title="Buka Berita Acara Pertandingan Resmi Format Excel AAFI"
            >
              <span>📄 Berita Acara (Excel)</span>
            </button>
          </div>
        </div>

        <!-- Official Match Timer & Buzzer Console -->
        <div class="p-4 rounded-2xl bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 border border-brand-500/30 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
          <div class="flex items-center space-x-4">
            <div class="text-center">
              <span class="text-[10px] text-teal-300/60 uppercase font-bold tracking-wider block">Match Clock</span>
              <span class="font-mono text-3xl font-black text-brand-300 tracking-wider">
                {formatTime(timerSeconds)}
              </span>
            </div>
            
            <div class="flex flex-col space-y-1">
              <select 
                bind:value={matchPeriod}
                class="bg-navy-900 border border-brand-500/20 text-teal-200 text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:border-brand-400 font-bold"
              >
                <option value="BABAK_1">Babak 1 (20:00)</option>
                <option value="HALF_TIME">Half Time Break</option>
                <option value="BABAK_2">Babak 2 (20:00)</option>
                <option value="EXTRA_TIME">Extra Time (2 x 5)</option>
                <option value="PENALTY">Adu Penalti</option>
              </select>
              <div class="flex items-center space-x-1 text-[10px] text-teal-300/70">
                <button on:click={() => adjustTimer(-60)} class="px-1.5 py-0.5 bg-navy-900 hover:bg-navy-800 rounded border border-brand-500/20">-1m</button>
                <button on:click={() => adjustTimer(60)} class="px-1.5 py-0.5 bg-navy-900 hover:bg-navy-800 rounded border border-brand-500/20">+1m</button>
                <button on:click={() => resetTimer(20 * 60)} class="px-1.5 py-0.5 bg-navy-900 hover:bg-navy-800 rounded border border-brand-500/20">Reset</button>
              </div>
            </div>
          </div>

          <!-- Controls: Start/Pause & Buzzer Sound -->
          <div class="flex items-center space-x-2">
            <button 
              on:click={toggleTimer}
              class="px-4 py-2.5 rounded-xl font-black text-xs transition shadow-lg flex items-center space-x-1.5 {timerRunning ? 'bg-amber-500 hover:bg-amber-400 text-navy-950' : 'bg-emerald-500 hover:bg-emerald-400 text-navy-950'}"
            >
              <span>{timerRunning ? '⏸ Pause Timer' : '▶ Mulai Timer'}</span>
            </button>

            <button 
              on:click={playBuzzerSound}
              class="px-3.5 py-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white font-bold text-xs border border-rose-400/40 shadow-lg transition flex items-center space-x-1.5"
              title="Bunyikan Sirine / Buzzer Futsal Lapangan"
            >
              <span>🔊 Buzzer Horn</span>
            </button>
          </div>
        </div>

        <!-- Official Time Out 60-Second Module -->
        <div class="p-3 rounded-2xl bg-navy-950/90 border border-brand-500/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div class="flex items-center space-x-2">
            <span class="text-base">⏱️</span>
            <div>
              <span class="font-bold text-white">Futsal Official Time Out (1 Menit):</span>
              <span class="text-teal-300/60 block text-[10px]">1 kali time out per tim di setiap babak</span>
            </div>
          </div>

          <div class="flex items-center space-x-2">
            {#if timeoutRunning}
              <div class="px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-300 font-mono font-bold text-sm animate-pulse">
                ⏳ {activeTimeoutTeam}: {timeoutSeconds}s
              </div>
            {/if}

            <button 
              on:click={() => startTimeout(selectedMatch.homeTeam.name)}
              class="px-3 py-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 border border-brand-500/20 font-bold text-[11px]"
            >
              TO {selectedMatch.homeTeam.name.split(' ')[0]}
            </button>

            <button 
              on:click={() => startTimeout(selectedMatch.awayTeam.name)}
              class="px-3 py-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 border border-brand-500/20 font-bold text-[11px]"
            >
              TO {selectedMatch.awayTeam.name.split(' ')[0]}
            </button>
          </div>
        </div>

        <!-- Futsal Accumulated Fouls Counter (1-5 Normal & 6-10+ Second Penalty 10m) -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-navy-950/90 border border-brand-500/25">
          <!-- Home Fouls -->
          <div class="text-center space-y-2 p-3 rounded-xl bg-navy-900/50 border border-brand-500/15">
            <div class="flex justify-between items-center text-xs">
              <span class="font-bold text-white truncate max-w-[160px]">{selectedMatch.homeTeam.name}</span>
              <span class="text-[10px] text-teal-300/60 font-mono">Foul Akumulasi</span>
            </div>
            
            <div class="flex items-center justify-center space-x-3">
              <button type="button" on:click={() => adjustFouls("home", -1)} class="w-9 h-9 rounded-xl bg-navy-950 hover:bg-navy-800 text-brand-300 font-bold border border-brand-500/30 text-base transition">-</button>
              <div class="text-center">
                <span class="font-mono text-3xl font-black {homeFouls >= 6 ? 'text-rose-400' : 'text-amber-400'}">{homeFouls}</span>
                <span class="text-[10px] text-teal-300/60 block font-mono">Pelanggaran</span>
              </div>
              <button type="button" on:click={() => adjustFouls("home", 1)} class="w-9 h-9 rounded-xl {homeFouls >= 5 ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-amber-400 hover:bg-amber-300 text-navy-950'} font-black text-base shadow-md transition">+</button>
            </div>

            <!-- 10 LED Indicator Dots (1-5 Normal, 6-10 Second Penalty) -->
            <div class="flex items-center justify-center space-x-1 pt-1">
              {#each [0, 1, 2, 3, 4] as i}
                <span class="w-3.5 h-5 rounded-md border text-[8px] font-mono flex items-center justify-center {i < homeFouls ? 'bg-amber-400 text-navy-950 font-bold border-amber-300 shadow-sm' : 'bg-navy-950 text-slate-600 border-slate-800'}">
                  {i + 1}
                </span>
              {/each}
              <span class="text-rose-400/50 text-[10px] font-mono font-bold px-0.5">|</span>
              {#each [5, 6, 7, 8, 9] as i}
                <span class="w-3.5 h-5 rounded-md border text-[8px] font-mono flex items-center justify-center relative {i < homeFouls ? 'bg-rose-600 text-white font-bold border-rose-400 shadow-sm shadow-rose-600/50' : 'bg-navy-950 text-rose-900 border-rose-950'}">
                  {i + 1}
                </span>
              {/each}
            </div>

            {#if homeFouls >= 6}
              <div class="text-[10px] font-black text-rose-300 bg-rose-950/80 p-1.5 rounded-lg border border-rose-500/50 animate-pulse">
                🚨 FOUL KE-{homeFouls}: SECOND PENALTY 10M (Bebas tendang langsung tanpa pagar!)
              </div>
            {:else if homeFouls === 5}
              <div class="text-[10px] font-bold text-amber-300 bg-amber-950/50 p-1 rounded-lg border border-amber-500/30">
                ⚠️ Batas 5 Foul tercapai! Foul berikutnya akan berbuah Second Penalty.
              </div>
            {/if}
          </div>

          <!-- Away Fouls -->
          <div class="text-center space-y-2 p-3 rounded-xl bg-navy-900/50 border border-teal-500/15">
            <div class="flex justify-between items-center text-xs">
              <span class="font-bold text-white truncate max-w-[160px]">{selectedMatch.awayTeam.name}</span>
              <span class="text-[10px] text-teal-300/60 font-mono">Foul Akumulasi</span>
            </div>
            
            <div class="flex items-center justify-center space-x-3">
              <button type="button" on:click={() => adjustFouls("away", -1)} class="w-9 h-9 rounded-xl bg-navy-950 hover:bg-navy-800 text-brand-300 font-bold border border-brand-500/30 text-base transition">-</button>
              <div class="text-center">
                <span class="font-mono text-3xl font-black {awayFouls >= 6 ? 'text-rose-400' : 'text-amber-400'}">{awayFouls}</span>
                <span class="text-[10px] text-teal-300/60 block font-mono">Pelanggaran</span>
              </div>
              <button type="button" on:click={() => adjustFouls("away", 1)} class="w-9 h-9 rounded-xl {awayFouls >= 5 ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-amber-400 hover:bg-amber-300 text-navy-950'} font-black text-base shadow-md transition">+</button>
            </div>

            <!-- 10 LED Indicator Dots (1-5 Normal, 6-10 Second Penalty) -->
            <div class="flex items-center justify-center space-x-1 pt-1">
              {#each [0, 1, 2, 3, 4] as i}
                <span class="w-3.5 h-5 rounded-md border text-[8px] font-mono flex items-center justify-center {i < awayFouls ? 'bg-amber-400 text-navy-950 font-bold border-amber-300 shadow-sm' : 'bg-navy-950 text-slate-600 border-slate-800'}">
                  {i + 1}
                </span>
              {/each}
              <span class="text-rose-400/50 text-[10px] font-mono font-bold px-0.5">|</span>
              {#each [5, 6, 7, 8, 9] as i}
                <span class="w-3.5 h-5 rounded-md border text-[8px] font-mono flex items-center justify-center relative {i < awayFouls ? 'bg-rose-600 text-white font-bold border-rose-400 shadow-sm shadow-rose-600/50' : 'bg-navy-950 text-rose-900 border-rose-950'}">
                  {i + 1}
                </span>
              {/each}
            </div>

            {#if awayFouls >= 6}
              <div class="text-[10px] font-black text-rose-300 bg-rose-950/80 p-1.5 rounded-lg border border-rose-500/50 animate-pulse">
                🚨 FOUL KE-{awayFouls}: SECOND PENALTY 10M (Bebas tendang langsung tanpa pagar!)
              </div>
            {:else if awayFouls === 5}
              <div class="text-[10px] font-bold text-amber-300 bg-amber-950/50 p-1 rounded-lg border border-amber-500/30">
                ⚠️ Batas 5 Foul tercapai! Foul berikutnya akan berbuah Second Penalty.
              </div>
            {/if}
          </div>
        </div>

        <!-- Big Score Board Controls -->
        <div class="grid grid-cols-3 items-center gap-4 bg-navy-950/80 p-6 rounded-3xl border border-brand-500/15 shadow-inner">
          <!-- Home Team Side -->
          <div class="text-center space-y-3">
            <img src={selectedMatch.homeTeam.logoUrl} alt={selectedMatch.homeTeam.name} class="w-16 h-16 rounded-full mx-auto object-cover border-2 border-brand-400 shadow-lg shadow-brand-500/20" />
            <h4 class="font-bold text-white text-sm">{selectedMatch.homeTeam.name}</h4>
            <div class="flex justify-center items-center space-x-2">
              <button on:click={() => updateScore(-1, 0)} class="w-9 h-9 rounded-xl bg-navy-900 hover:bg-brand-500/20 text-brand-300 font-bold text-base border border-brand-500/20 transition">-</button>
              <span class="text-3xl font-black text-white font-mono">{selectedMatch.homeScore}</span>
              <button on:click={() => updateScore(1, 0)} class="w-9 h-9 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 hover:to-brand-300 text-navy-950 font-black text-base transition shadow-md">+</button>
            </div>
          </div>

          <!-- Match Time / Status -->
          <div class="text-center space-y-2">
            <span class="text-xs uppercase tracking-widest text-teal-300/60 font-bold block">Status</span>
            <span class="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-brand-300 to-brand-500 font-mono">VS</span>
            <div class="text-xs text-teal-200/60">{selectedMatch.venue}</div>
          </div>

          <!-- Away Team Side -->
          <div class="text-center space-y-3">
            <img src={selectedMatch.awayTeam.logoUrl} alt={selectedMatch.awayTeam.name} class="w-16 h-16 rounded-full mx-auto object-cover border-2 border-brand-600 shadow-lg shadow-brand-500/20" />
            <h4 class="font-bold text-white text-sm">{selectedMatch.awayTeam.name}</h4>
            <div class="flex justify-center items-center space-x-2">
              <button on:click={() => updateScore(0, -1)} class="w-9 h-9 rounded-xl bg-navy-900 hover:bg-brand-500/20 text-brand-300 font-bold text-base border border-brand-500/20 transition">-</button>
              <span class="text-3xl font-black text-white font-mono">{selectedMatch.awayScore}</span>
              <button on:click={() => updateScore(0, 1)} class="w-9 h-9 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 hover:to-brand-300 text-navy-950 font-black text-base transition shadow-md">+</button>
            </div>
          </div>
        </div>

        <!-- ================= PROMINENT QUICK EVENT ACTION BAR ================= -->
        <div class="p-4 rounded-2xl bg-navy-950/90 border-2 border-brand-500/30 space-y-3 shadow-2xl">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-2 border-b border-brand-500/20">
            <div class="flex items-center space-x-2">
              <span class="text-base">⚡</span>
              <h3 class="text-xs font-black text-white uppercase tracking-wider font-heading">
                Aksi Cepat Operator Pertandingan (Live Event)
              </h3>
            </div>
            <span class="text-[11px] text-teal-300/80 font-mono">
              Timer: {formatTime(timerSeconds)} (Menit ke-{Math.min(40, Math.max(1, Math.floor((1200 - timerSeconds) / 60) + (matchPeriod === 'BABAK_2' ? 20 : 0) + 1))}')
            </span>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <!-- Tombol Catat Gol -->
            <button 
              type="button"
              on:click={() => openQuickEventModal("GOAL")}
              class="py-3 px-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-emerald-500/20 transition flex flex-col items-center justify-center space-y-1 hover:scale-[1.02] active:scale-[0.98]"
            >
              <span class="text-xl">⚽</span>
              <span class="font-bold">+ Catat Gol</span>
              <span class="text-[9px] font-normal opacity-80">(Pilih Pencetak Gol)</span>
            </button>

            <!-- Tombol Kartu Kuning -->
            <button 
              type="button"
              on:click={() => openQuickEventModal("YELLOW_CARD")}
              class="py-3 px-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-navy-950 font-black text-xs shadow-lg shadow-amber-400/20 transition flex flex-col items-center justify-center space-y-1 hover:scale-[1.02] active:scale-[0.98]"
            >
              <span class="text-xl">🟨</span>
              <span class="font-bold">+ Kartu Kuning</span>
              <span class="text-[9px] font-normal opacity-80">(Peringatan Atlet)</span>
            </button>

            <!-- Tombol Kartu Merah -->
            <button 
              type="button"
              on:click={() => openQuickEventModal("RED_CARD")}
              class="py-3 px-3 rounded-2xl bg-gradient-to-r from-rose-600 to-red-500 hover:from-rose-500 hover:to-red-400 text-white font-black text-xs shadow-lg shadow-rose-600/20 transition flex flex-col items-center justify-center space-y-1 hover:scale-[1.02] active:scale-[0.98]"
            >
              <span class="text-xl">🟥</span>
              <span class="font-bold">+ Kartu Merah</span>
              <span class="text-[9px] font-normal opacity-80">(Pengeluaran Atlet)</span>
            </button>

            <!-- Tombol Pelanggaran / Foul -->
            <button 
              type="button"
              on:click={() => openQuickEventModal("FOUL")}
              class="py-3 px-3 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 text-white font-black text-xs shadow-lg shadow-orange-500/20 transition flex flex-col items-center justify-center space-y-1 hover:scale-[1.02] active:scale-[0.98]"
            >
              <span class="text-xl">⚠️</span>
              <span class="font-bold">+ Tambah Foul</span>
              <span class="text-[9px] font-normal opacity-80">(Akumulasi Tim)</span>
            </button>
          </div>
        </div>

        <!-- Direct DSP Roster Event Logger (Click player to log Goal / Card instantly) -->
        <div class="space-y-3 pt-2">
          <div class="flex justify-between items-center">
            <h3 class="text-xs font-bold text-brand-300 uppercase tracking-wider font-heading">
              ⚡ Pencatatan Cepat dari Roster DSP (Klik Nama Atlet)
            </h3>
            <span class="text-[11px] text-teal-300/60 font-mono">
              Waktu Laga: {formatTime(timerSeconds)}
            </span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            <!-- Team Home DSP Players -->
            <div class="p-3.5 rounded-2xl bg-navy-950/70 border border-brand-500/20 space-y-2">
              <div class="text-xs font-bold text-white pb-1 border-b border-brand-500/15 flex justify-between items-center">
                <span class="truncate max-w-[150px]">{selectedMatch.homeTeam.name}</span>
                <div class="flex items-center space-x-1.5">
                  <span class="text-teal-300/60 font-mono text-[10px]">({homePlayers.length} Atlet)</span>
                  <button 
                    type="button"
                    on:click={() => activeDspSide = 'teamA'}
                    class="text-[10px] font-bold text-brand-300 hover:text-white bg-brand-500/20 hover:bg-brand-500/35 px-2 py-0.5 rounded-md border border-brand-400/30 transition flex items-center space-x-1"
                    title="Input atau ubah formulir DSP Tim Tuan Rumah"
                  >
                    <span>📝</span>
                    <span>{homePlayers.length > 0 ? 'Edit DSP' : 'Input DSP'}</span>
                  </button>
                </div>
              </div>

              {#if homePlayers.length === 0}
                <div class="p-3 text-center text-xs text-teal-300/60 bg-navy-900/40 rounded-xl border border-dashed border-brand-500/20">
                  <span>DSP belum diisi ofisial tim.</span>
                  <button 
                    type="button"
                    on:click={() => activeDspSide = 'teamA'}
                    class="block mx-auto mt-1 text-[11px] font-bold text-brand-300 hover:underline"
                  >
                    + Input DSP Tuan Rumah (Superadmin)
                  </button>
                </div>
              {:else}
                <div class="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto custom-scrollbar p-0.5">
                  {#each homePlayers as p}
                    <button 
                      type="button"
                      on:click={() => activePlayerAction = { player: p, teamSide: 'teamA', teamName: selectedMatch.homeTeam.name, teamId: selectedMatch.homeTeam.id }}
                      class="p-2 rounded-xl bg-navy-900 hover:bg-brand-500/20 border border-brand-500/15 text-left transition flex items-center justify-between"
                    >
                      <div class="truncate">
                        <span class="font-mono font-bold text-brand-300 text-xs">#{p.jerseyNumber}</span>
                        <span class="font-semibold text-white text-[11px] ml-1">{p.fullName}</span>
                      </div>
                      <span class="px-1 rounded text-[9px] font-bold {p.status === 'P' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}">
                        {p.status}
                      </span>
                    </button>
                  {/each}
                </div>
              {/if}
            </div>

            <!-- Team Away DSP Players -->
            <div class="p-3.5 rounded-2xl bg-navy-950/70 border border-brand-500/20 space-y-2">
              <div class="text-xs font-bold text-white pb-1 border-b border-brand-500/15 flex justify-between items-center">
                <span class="truncate max-w-[150px]">{selectedMatch.awayTeam.name}</span>
                <div class="flex items-center space-x-1.5">
                  <span class="text-teal-300/60 font-mono text-[10px]">({awayPlayers.length} Atlet)</span>
                  <button 
                    type="button"
                    on:click={() => activeDspSide = 'teamB'}
                    class="text-[10px] font-bold text-brand-300 hover:text-white bg-brand-500/20 hover:bg-brand-500/35 px-2 py-0.5 rounded-md border border-brand-400/30 transition flex items-center space-x-1"
                    title="Input atau ubah formulir DSP Tim Tamu"
                  >
                    <span>📝</span>
                    <span>{awayPlayers.length > 0 ? 'Edit DSP' : 'Input DSP'}</span>
                  </button>
                </div>
              </div>

              {#if awayPlayers.length === 0}
                <div class="p-3 text-center text-xs text-teal-300/60 bg-navy-900/40 rounded-xl border border-dashed border-brand-500/20">
                  <span>DSP belum diisi ofisial tim.</span>
                  <button 
                    type="button"
                    on:click={() => activeDspSide = 'teamB'}
                    class="block mx-auto mt-1 text-[11px] font-bold text-brand-300 hover:underline"
                  >
                    + Input DSP Tim Tamu (Superadmin)
                  </button>
                </div>
              {:else}
                <div class="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto custom-scrollbar p-0.5">
                  {#each awayPlayers as p}
                    <button 
                      type="button"
                      on:click={() => activePlayerAction = { player: p, teamSide: 'teamB', teamName: selectedMatch.awayTeam.name, teamId: selectedMatch.awayTeam.id }}
                      class="p-2 rounded-xl bg-navy-900 hover:bg-brand-500/20 border border-brand-500/15 text-left transition flex items-center justify-between"
                    >
                      <div class="truncate">
                        <span class="font-mono font-bold text-brand-300 text-xs">#{p.jerseyNumber}</span>
                        <span class="font-semibold text-white text-[11px] ml-1">{p.fullName}</span>
                      </div>
                      <span class="px-1 rounded text-[9px] font-bold {p.status === 'P' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}">
                        {p.status}
                      </span>
                    </button>
                  {/each}
                </div>
              {/if}
            </div>

          </div>
        </div>

        <!-- Match Timeline Events -->
        <div class="pt-2 border-t border-brand-500/15">
          <h4 class="text-xs font-bold text-teal-300/70 uppercase mb-2">Event Pertandingan Terdaftar:</h4>
          {#if selectedMatch.events && selectedMatch.events.length > 0}
            <div class="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar">
              {#each selectedMatch.events as event}
                <div class="flex items-center justify-between p-2 rounded-xl bg-navy-950 text-xs border border-brand-500/10">
                  <div class="flex items-center space-x-2.5">
                    <span class="w-6 h-6 rounded-lg bg-brand-500/20 text-brand-300 font-bold font-mono flex items-center justify-center text-[10px] border border-brand-500/30">
                      {event.minute}'
                    </span>
                    <span class="text-white font-medium">{event.playerName}</span>
                    <span class="text-teal-300/60 text-[11px]">({event.teamId === selectedMatch.homeTeam.id ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name})</span>
                  </div>
                  <span class="font-bold text-[10px] uppercase {event.eventType.includes('RED') ? 'text-rose-400' : event.eventType.includes('YELLOW') ? 'text-amber-400' : 'text-brand-300'}">
                    {event.eventType === 'GOAL' ? '⚽ GOL' : event.eventType === 'YELLOW_CARD' ? '🟨 KARTU KUNING' : '🟥 KARTU MERAH'}
                  </span>
                </div>
              {/each}
            </div>
          {:else}
            <div class="text-xs text-teal-300/50 italic py-1">Belum ada event tercatat.</div>
          {/if}
        </div>

      </div>
    {/if}
  </div>

  <!-- Player Action Modal (Gol / Kartu / Ganti Pemain) -->
  {#if activePlayerAction}
    <div class="fixed inset-0 z-50 bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="glass-panel max-w-sm w-full rounded-3xl p-5 border border-brand-500/30 shadow-2xl space-y-4 text-center">
        <div class="flex justify-between items-center pb-2 border-b border-brand-500/15">
          <span class="text-xs font-bold text-teal-300 font-mono">{activePlayerAction.teamName}</span>
          <button on:click={() => activePlayerAction = null} class="text-teal-300/60 hover:text-white font-bold text-sm">✕</button>
        </div>

        <div class="space-y-1">
          <div class="font-mono text-2xl font-black text-brand-300">#{activePlayerAction.player.jerseyNumber}</div>
          <h3 class="font-bold text-white text-base">{activePlayerAction.player.fullName}</h3>
          <p class="text-[11px] text-teal-200/70">Pilih event yang terjadi untuk pemain ini:</p>
        </div>

        <div class="grid grid-cols-1 gap-2 pt-2 text-xs font-bold">
          <button 
            on:click={() => { if (activePlayerAction) logPlayerGoal(activePlayerAction.player, activePlayerAction.teamId); }}
            class="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 text-navy-950 font-black shadow-md flex items-center justify-center space-x-1.5"
          >
            <span>⚽ Catat Gol (+1 Skor)</span>
          </button>

          <button 
            on:click={() => { if (activePlayerAction) logPlayerCard(activePlayerAction.player, activePlayerAction.teamId, 'YELLOW_CARD'); }}
            class="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-navy-950 font-black shadow-md flex items-center justify-center space-x-1.5"
          >
            <span>🟨 Berikan Kartu Kuning</span>
          </button>

          <button 
            on:click={() => { if (activePlayerAction) logPlayerCard(activePlayerAction.player, activePlayerAction.teamId, 'RED_CARD'); }}
            class="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black shadow-md flex items-center justify-center space-x-1.5"
          >
            <span>🟥 Berikan Kartu Merah (Keluar)</span>
          </button>
        </div>
      </div>
    </div>
  {/if}

  <!-- Universal Quick Event Modal (Gol / Kartu Kuning / Kartu Merah / Foul) -->
  {#if showQuickEventModal && selectedMatch}
    <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div class="relative max-w-2xl w-full bg-gradient-to-b from-navy-900/95 via-navy-950/98 to-navy-950 rounded-3xl p-5 sm:p-7 border border-brand-500/30 shadow-2xl shadow-navy-950/80 space-y-5 text-left animate-in zoom-in-95 duration-200 overflow-hidden my-auto">
        
        <!-- Ambient Decorative Glow -->
        <div class="absolute -top-24 -right-24 w-60 h-60 rounded-full blur-3xl pointer-events-none opacity-40 {
          showQuickEventModal === 'GOAL' ? 'bg-emerald-500' :
          showQuickEventModal === 'YELLOW_CARD' ? 'bg-amber-400' :
          showQuickEventModal === 'RED_CARD' ? 'bg-rose-500' : 'bg-orange-500'
        }"></div>

        <!-- Modal Header -->
        <div class="flex justify-between items-start pb-4 border-b border-white/10 relative z-10">
          <div class="flex items-center space-x-3">
            <div class="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-lg {
              showQuickEventModal === 'GOAL' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
              showQuickEventModal === 'YELLOW_CARD' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
              showQuickEventModal === 'RED_CARD' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
              'bg-orange-500/20 text-orange-400 border border-orange-500/30'
            }">
              {showQuickEventModal === 'GOAL' ? '⚽' : showQuickEventModal === 'YELLOW_CARD' ? '🟨' : showQuickEventModal === 'RED_CARD' ? '🟥' : '⚠️'}
            </div>
            <div>
              <div class="flex items-center space-x-2">
                <h3 class="text-lg sm:text-xl font-black text-white font-heading tracking-wide">
                  {showQuickEventModal === 'GOAL' ? 'Catat Gol Resmi' : 
                   showQuickEventModal === 'YELLOW_CARD' ? 'Beri Kartu Kuning' : 
                   showQuickEventModal === 'RED_CARD' ? 'Beri Kartu Merah' : 'Tambah Pelanggaran (Foul)'}
                </h3>
                <span class="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase tracking-wider {
                  showQuickEventModal === 'GOAL' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                  showQuickEventModal === 'YELLOW_CARD' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                  showQuickEventModal === 'RED_CARD' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                  'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                }">
                  {showQuickEventModal}
                </span>
              </div>
              <p class="text-xs text-teal-300/70 font-sans mt-0.5">
                Match: <strong class="text-white">{selectedMatch.homeTeam.name}</strong> vs <strong class="text-white">{selectedMatch.awayTeam.name}</strong> • Skor Saat Ini: <span class="font-mono text-brand-300">{selectedMatch.homeScore} - {selectedMatch.awayScore}</span>
              </p>
            </div>
          </div>
          <button 
            type="button" 
            on:click={() => showQuickEventModal = null} 
            class="w-9 h-9 rounded-2xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white font-bold text-base flex items-center justify-center transition border border-white/10"
            title="Tutup"
          >
            ✕
          </button>
        </div>

        <!-- 1. PILIH TIM (Showdown Cards) -->
        <div class="space-y-2 relative z-10">
          <label class="text-xs font-bold text-teal-300/90 tracking-wide uppercase flex items-center space-x-1.5">
            <span class="w-4 h-4 rounded-full bg-brand-500/20 text-brand-300 text-[10px] flex items-center justify-center font-mono">1</span>
            <span>Pilih Tim Terkait:</span>
          </label>
          <div class="grid grid-cols-2 gap-3">
            <!-- Home Team Card -->
            <button 
              type="button" 
              on:click={() => { quickEventTeamSide = 'home'; if (showQuickEventModal) openQuickEventModal(showQuickEventModal, 'home'); }}
              class="relative p-3.5 sm:p-4 rounded-2xl border transition-all text-left flex items-center space-x-3 group {
                quickEventTeamSide === 'home' 
                  ? 'bg-gradient-to-r from-brand-500/25 to-teal-500/15 border-brand-400 ring-2 ring-brand-400/30 shadow-lg shadow-brand-500/10' 
                  : 'bg-navy-900/60 border-white/10 hover:border-brand-500/30 hover:bg-navy-900/80 text-white/70'
              }"
            >
              <img src={selectedMatch.homeTeam.logoUrl} alt="" class="w-10 h-10 rounded-xl object-cover bg-navy-950 p-1 border border-white/10 shrink-0" />
              <div class="min-w-0 flex-1">
                <span class="font-black text-sm block truncate text-white group-hover:text-brand-300 transition">{selectedMatch.homeTeam.name}</span>
                <div class="flex items-center space-x-2 mt-0.5">
                  <span class="text-[10px] px-1.5 py-0.5 rounded bg-brand-500/20 text-brand-300 font-mono font-bold">TUAN RUMAH</span>
                  <span class="text-xs font-mono font-bold text-white/50">Skor: {selectedMatch.homeScore}</span>
                </div>
              </div>
              {#if quickEventTeamSide === 'home'}
                <div class="w-6 h-6 rounded-full bg-brand-400 text-navy-950 flex items-center justify-center text-xs font-black shadow shrink-0">
                  ✓
                </div>
              {/if}
            </button>

            <!-- Away Team Card -->
            <button 
              type="button" 
              on:click={() => { quickEventTeamSide = 'away'; if (showQuickEventModal) openQuickEventModal(showQuickEventModal, 'away'); }}
              class="relative p-3.5 sm:p-4 rounded-2xl border transition-all text-left flex items-center space-x-3 group {
                quickEventTeamSide === 'away' 
                  ? 'bg-gradient-to-r from-teal-500/25 to-emerald-500/15 border-teal-400 ring-2 ring-teal-400/30 shadow-lg shadow-teal-500/10' 
                  : 'bg-navy-900/60 border-white/10 hover:border-teal-500/30 hover:bg-navy-900/80 text-white/70'
              }"
            >
              <img src={selectedMatch.awayTeam.logoUrl} alt="" class="w-10 h-10 rounded-xl object-cover bg-navy-950 p-1 border border-white/10 shrink-0" />
              <div class="min-w-0 flex-1">
                <span class="font-black text-sm block truncate text-white group-hover:text-teal-300 transition">{selectedMatch.awayTeam.name}</span>
                <div class="flex items-center space-x-2 mt-0.5">
                  <span class="text-[10px] px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 font-mono font-bold">TIM TAMU</span>
                  <span class="text-xs font-mono font-bold text-white/50">Skor: {selectedMatch.awayScore}</span>
                </div>
              </div>
              {#if quickEventTeamSide === 'away'}
                <div class="w-6 h-6 rounded-full bg-teal-400 text-navy-950 flex items-center justify-center text-xs font-black shadow shrink-0">
                  ✓
                </div>
              {/if}
            </button>
          </div>
        </div>

        {#if showQuickEventModal !== 'FOUL'}
          <!-- 2. PILIH PEMAIN -->
          <div class="space-y-2.5 relative z-10">
            <div class="flex flex-wrap justify-between items-center gap-2">
              <label class="text-xs font-bold text-teal-300/90 tracking-wide uppercase flex items-center space-x-1.5">
                <span class="w-4 h-4 rounded-full bg-brand-500/20 text-brand-300 text-[10px] flex items-center justify-center font-mono">2</span>
                <span>Pilih Atlet / Pemain:</span>
              </label>
              
              {#if quickEventPlayerName}
                <div class="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-brand-500/20 border border-brand-400/40 text-brand-200 text-xs font-bold">
                  <span class="w-2 h-2 rounded-full bg-brand-400 animate-pulse"></span>
                  <span>Terpilih: #{quickEventPlayerNumber} {quickEventPlayerName}</span>
                </div>
              {/if}
            </div>

            <!-- Search & Position Filter Chips -->
            <div class="flex flex-col sm:flex-row gap-2">
              <div class="relative flex-1">
                <input 
                  type="text" 
                  placeholder="🔍 Cari nama atau nomor punggung..."
                  bind:value={quickEventSearch}
                  class="w-full bg-navy-900/90 border border-white/10 focus:border-brand-400 rounded-xl px-3.5 py-2 text-xs font-medium text-white placeholder-white/40 focus:outline-none transition shadow-inner"
                />
                {#if quickEventSearch}
                  <button 
                    type="button" 
                    on:click={() => quickEventSearch = ''} 
                    class="absolute right-2.5 top-2 text-xs text-white/50 hover:text-white"
                  >✕</button>
                {/if}
              </div>

              <!-- Filter tabs -->
              <div class="inline-flex rounded-xl bg-navy-900/80 p-1 border border-white/10 shrink-0">
                <button 
                  type="button" 
                  on:click={() => quickEventPositionFilter = 'ALL'} 
                  class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition {quickEventPositionFilter === 'ALL' ? 'bg-brand-500 text-navy-950 shadow' : 'text-white/60 hover:text-white'}"
                >Semua</button>
                <button 
                  type="button" 
                  on:click={() => quickEventPositionFilter = 'STARTER'} 
                  class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition {quickEventPositionFilter === 'STARTER' ? 'bg-brand-500 text-navy-950 shadow' : 'text-white/60 hover:text-white'}"
                >Inti (P)</button>
                <button 
                  type="button" 
                  on:click={() => quickEventPositionFilter = 'SUB'} 
                  class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition {quickEventPositionFilter === 'SUB' ? 'bg-brand-500 text-navy-950 shadow' : 'text-white/60 hover:text-white'}"
                >Cadangan (S)</button>
                <button 
                  type="button" 
                  on:click={() => quickEventPositionFilter = 'GK'} 
                  class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition {quickEventPositionFilter === 'GK' ? 'bg-brand-500 text-navy-950 shadow' : 'text-white/60 hover:text-white'}"
                >Kiper (GK)</button>
              </div>
            </div>

            <!-- Player Grid -->
            {#if filteredQuickPlayers.length > 0}
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto custom-scrollbar p-1.5 rounded-2xl bg-navy-900/40 border border-white/10">
                {#each filteredQuickPlayers as p}
                  <button 
                    type="button" 
                    on:click={() => handleSelectQuickPlayer(p)}
                    class="p-2.5 rounded-xl text-left transition flex items-center space-x-3 group {
                      quickEventPlayerName === p.fullName 
                        ? 'bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 font-black shadow-lg shadow-brand-500/20 ring-2 ring-white/30' 
                        : 'bg-navy-950/70 border border-white/5 text-white hover:bg-white/5 hover:border-brand-500/30'
                    }"
                  >
                    <!-- Jersey Number Badge -->
                    <div class="w-8 h-8 rounded-lg flex items-center justify-center font-mono font-black text-sm shrink-0 {
                      quickEventPlayerName === p.fullName 
                        ? 'bg-navy-950 text-brand-300' 
                        : 'bg-white/10 text-brand-300 group-hover:bg-brand-500/20'
                    }">
                      #{p.jerseyNumber}
                    </div>

                    <!-- Player Info -->
                    <div class="min-w-0 flex-1">
                      <span class="text-xs font-bold block truncate {quickEventPlayerName === p.fullName ? 'text-navy-950' : 'text-white'}">
                        {p.fullName}
                      </span>
                      <div class="flex items-center space-x-1.5 mt-0.5">
                        <span class="text-[9px] font-mono px-1.5 py-0.2 rounded {
                          quickEventPlayerName === p.fullName ? 'bg-navy-950/20 text-navy-900 font-bold' : 'bg-white/5 text-white/50'
                        }">
                          {p.position || 'PEMAIN'}
                        </span>
                        <span class="text-[9px] font-mono font-bold {
                          quickEventPlayerName === p.fullName ? 'text-navy-900' : p.status === 'P' ? 'text-brand-300' : 'text-white/40'
                        }">
                          {p.status === 'P' ? '★ Starter' : 'Sub'}
                        </span>
                      </div>
                    </div>

                    {#if quickEventPlayerName === p.fullName}
                      <span class="text-sm font-black">✓</span>
                    {/if}
                  </button>
                {/each}
              </div>
            {:else}
              <div class="p-4 rounded-2xl bg-navy-900/40 border border-white/10 text-center space-y-2">
                <p class="text-xs text-white/60">Tidak ditemukan pemain yang cocok dengan filter.</p>
                <input 
                  type="text" 
                  placeholder="Atau ketik nama pemain secara manual di sini..."
                  bind:value={quickEventPlayerName}
                  class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-brand-400"
                />
              </div>
            {/if}

            <!-- Sub-options: Goal Type or Card Reason -->
            {#if showQuickEventModal === 'GOAL'}
              <div class="pt-2 border-t border-white/10 space-y-1.5">
                <label class="text-[11px] font-bold text-teal-300/80 uppercase font-mono">Tipe Gol:</label>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  <button 
                    type="button" 
                    on:click={() => quickEventGoalType = 'OPEN_PLAY'}
                    class="py-1.5 px-2 rounded-xl text-xs font-bold border transition text-center {quickEventGoalType === 'OPEN_PLAY' ? 'bg-brand-500 text-navy-950 border-brand-400 shadow' : 'bg-navy-900/60 border-white/10 text-white/70 hover:text-white'}"
                  >
                    ⚽ Open Play
                  </button>
                  <button 
                    type="button" 
                    on:click={() => quickEventGoalType = 'PENALTY_6M'}
                    class="py-1.5 px-2 rounded-xl text-xs font-bold border transition text-center {quickEventGoalType === 'PENALTY_6M' ? 'bg-brand-500 text-navy-950 border-brand-400 shadow' : 'bg-navy-900/60 border-white/10 text-white/70 hover:text-white'}"
                  >
                    🎯 Penalti 6m
                  </button>
                  <button 
                    type="button" 
                    on:click={() => quickEventGoalType = 'SECOND_PENALTY_10M'}
                    class="py-1.5 px-2 rounded-xl text-xs font-bold border transition text-center {quickEventGoalType === 'SECOND_PENALTY_10M' ? 'bg-amber-500 text-navy-950 border-amber-400 shadow' : 'bg-navy-900/60 border-white/10 text-white/70 hover:text-white'}"
                  >
                    🚀 Penalti 10m
                  </button>
                  <button 
                    type="button" 
                    on:click={() => quickEventGoalType = 'OWN_GOAL'}
                    class="py-1.5 px-2 rounded-xl text-xs font-bold border transition text-center {quickEventGoalType === 'OWN_GOAL' ? 'bg-rose-500 text-white border-rose-400 shadow' : 'bg-navy-900/60 border-white/10 text-white/70 hover:text-white'}"
                  >
                    ↩️ Bunuh Diri (OG)
                  </button>
                </div>
              </div>
            {:else if showQuickEventModal === 'YELLOW_CARD' || showQuickEventModal === 'RED_CARD'}
              <div class="pt-2 border-t border-white/10 space-y-1.5">
                <label class="text-[11px] font-bold text-teal-300/80 uppercase font-mono">Alasan Pelanggaran / Kartu:</label>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {#each [
                    'Menjegal Keras / Pelanggaran Taktikal',
                    'Handball Disengaja',
                    'Protes Berlebihan Terhadap Wasit',
                    'Mengulur Waktu Pertandingan'
                  ] as reason}
                    <button 
                      type="button" 
                      on:click={() => quickEventCardReason = reason}
                      class="py-1.5 px-3 rounded-xl text-left text-xs font-bold border transition truncate {quickEventCardReason === reason ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow' : 'bg-navy-900/60 border-white/10 text-white/60 hover:text-white'}"
                    >
                      • {reason}
                    </button>
                  {/each}
                </div>
              </div>
            {/if}
          </div>
        {/if}

        <!-- 3. MENIT KEJADIAN (Interactive Stepper & Presets) -->
        <div class="space-y-2 relative z-10 pt-1 border-t border-white/10">
          <div class="flex justify-between items-center">
            <label class="text-xs font-bold text-teal-300/90 tracking-wide uppercase flex items-center space-x-1.5">
              <span class="w-4 h-4 rounded-full bg-brand-500/20 text-brand-300 text-[10px] flex items-center justify-center font-mono">
                {showQuickEventModal === 'FOUL' ? '2' : '3'}
              </span>
              <span>Menit Terjadinya Peristiwa:</span>
            </label>
            <span class="text-[11px] text-white/50 font-mono">Regulasi Futsal: Menit 1 - 40</span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <!-- Stepper Controller -->
            <div class="inline-flex items-center rounded-2xl bg-navy-900 border border-white/15 p-1">
              <button 
                type="button" 
                on:click={() => adjustQuickMinute(-5)} 
                class="px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-white/70 hover:text-white font-mono text-xs font-bold transition"
                title="Mundur 5 Menit"
              >-5'</button>
              <button 
                type="button" 
                on:click={() => adjustQuickMinute(-1)} 
                class="px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-white/70 hover:text-white font-mono text-xs font-bold transition"
                title="Mundur 1 Menit"
              >-1'</button>

              <div class="px-4 py-1 flex items-center space-x-1 font-mono">
                <span class="text-base font-black text-brand-300">{quickEventMinute}</span>
                <span class="text-xs text-white/50 font-bold">'</span>
              </div>

              <button 
                type="button" 
                on:click={() => adjustQuickMinute(1)} 
                class="px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-white/70 hover:text-white font-mono text-xs font-bold transition"
                title="Maju 1 Menit"
              >+1'</button>
              <button 
                type="button" 
                on:click={() => adjustQuickMinute(5)} 
                class="px-2.5 py-1.5 rounded-xl hover:bg-white/10 text-white/70 hover:text-white font-mono text-xs font-bold transition"
                title="Maju 5 Menit"
              >+5'</button>
            </div>

            <!-- Quick Presets -->
            <div class="flex items-center space-x-1.5 overflow-x-auto py-1">
              <button 
                type="button" 
                on:click={() => quickEventMinute = Math.min(40, Math.max(1, Math.floor((1200 - timerSeconds) / 60) + (matchPeriod === "BABAK_2" ? 20 : 0) + 1))}
                class="px-2.5 py-1.5 rounded-xl bg-brand-500/15 border border-brand-400/30 hover:bg-brand-500/25 text-brand-300 text-xs font-bold font-mono transition flex items-center space-x-1"
              >
                <span>⏱️ Live Timer</span>
              </button>
              {#each [5, 10, 15, 20, 25, 30, 35, 40] as presetMin}
                <button 
                  type="button" 
                  on:click={() => quickEventMinute = presetMin}
                  class="px-2 py-1 rounded-xl font-mono text-xs font-bold transition {quickEventMinute === presetMin ? 'bg-brand-500 text-navy-950 shadow' : 'bg-navy-900/60 border border-white/5 text-white/50 hover:text-white'}"
                >
                  {presetMin}'
                </button>
              {/each}
            </div>
          </div>
        </div>

        <!-- Live Event Summary Preview Banner -->
        <div class="p-3.5 rounded-2xl bg-gradient-to-r from-navy-900 to-navy-950 border border-white/10 flex items-center space-x-3">
          <div class="text-xl">
            {showQuickEventModal === 'GOAL' ? '⚽' : showQuickEventModal === 'YELLOW_CARD' ? '🟨' : showQuickEventModal === 'RED_CARD' ? '🟥' : '⚠️'}
          </div>
          <div class="min-w-0 flex-1">
            <span class="text-[10px] text-white/40 uppercase font-mono tracking-wider block">Ringkasan Aksi:</span>
            <p class="text-xs font-bold text-white truncate">
              {#if showQuickEventModal === 'FOUL'}
                Tambah Pelanggaran (Foul) untuk <strong class="text-brand-300">{quickEventTeamSide === 'home' ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name}</strong> pada Menit ke-{quickEventMinute}'
              {:else}
                {showQuickEventModal === 'GOAL' ? 'Gol' : showQuickEventModal === 'YELLOW_CARD' ? 'Kartu Kuning' : 'Kartu Merah'} 
                {#if showQuickEventModal === 'GOAL' && quickEventGoalType !== 'OPEN_PLAY'}
                  ({quickEventGoalType === 'PENALTY_6M' ? 'Penalti 6m' : quickEventGoalType === 'SECOND_PENALTY_10M' ? '10m PK' : 'OG'})
                {/if}
                untuk <strong class="text-brand-300">{quickEventTeamSide === 'home' ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name}</strong> 
                oleh <span class="text-teal-300">#{quickEventPlayerNumber} {quickEventPlayerName || '(Pemain)'}</span> 
                pada Menit ke-{quickEventMinute}'
              {/if}
            </p>
          </div>
        </div>

        <!-- Tombol Aksi Eksekusi -->
        <div class="pt-2 flex items-center space-x-3">
          <button 
            type="button" 
            on:click={() => showQuickEventModal = null}
            class="px-5 py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-bold text-xs border border-white/10 transition"
          >
            Batal
          </button>
          
          <button 
            type="button" 
            on:click={submitQuickEvent}
            class="flex-1 py-3 px-6 rounded-2xl font-black text-xs uppercase tracking-wider transition shadow-xl flex items-center justify-center space-x-2 {
              showQuickEventModal === 'GOAL' 
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-navy-950 shadow-emerald-500/25' :
              showQuickEventModal === 'YELLOW_CARD'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-navy-950 shadow-amber-500/25' :
              showQuickEventModal === 'RED_CARD'
                ? 'bg-gradient-to-r from-rose-600 to-red-500 hover:from-rose-500 hover:to-red-400 text-white shadow-rose-600/25' :
                'bg-gradient-to-r from-orange-500 to-amber-400 hover:from-orange-400 hover:to-amber-300 text-navy-950 shadow-orange-500/25'
            }"
          >
            <span>✓ Simpan & Publikasikan Event</span>
          </button>
        </div>

      </div>
    </div>
  {/if}

  {#if showOfficialReportModal && selectedMatch}
    <MatchReportModal match={selectedMatch} onClose={() => showOfficialReportModal = false} />
  {/if}

  {#if activeDspSide && selectedMatch}
    <MatchDspSubmissionModal
      match={selectedMatch}
      teamSide={activeDspSide}
      currentTeamName={activeDspSide === "teamA" ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name}
      currentTeamId={activeDspSide === "teamA" ? selectedMatch.homeTeam.id : selectedMatch.awayTeam.id}
      academy={$academiesStore.find(a => 
        (activeDspSide === "teamA" ? selectedMatch?.homeTeam.name : selectedMatch?.awayTeam.name)?.toLowerCase().includes(a.name.toLowerCase()) ||
        a.id === (activeDspSide === "teamA" ? selectedMatch?.homeTeam.id : selectedMatch?.awayTeam.id)
      ) || null}
      onClose={() => activeDspSide = null}
    />
  {/if}

</div>

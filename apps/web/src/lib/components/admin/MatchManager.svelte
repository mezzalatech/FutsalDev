<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import type { Match, DSPPlayer, MatchEvent } from "../../types";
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
    matchesStore,
    initialMatchReport 
  } from "../../stores/futsal";
  import { updateMatchScoreApi } from "../../api";
  import MatchReportModal from "./MatchReportModal.svelte";
  import MatchDspSubmissionModal from "../manager/MatchDspSubmissionModal.svelte";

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
    if (report) {
      score1stA = typeof report.score1stA === "number" ? report.score1stA : Math.floor(selectedMatch.homeScore / 2);
      score1stB = typeof report.score1stB === "number" ? report.score1stB : Math.floor(selectedMatch.awayScore / 2);
      score2ndA = typeof report.score2ndA === "number" ? report.score2ndA : (selectedMatch.homeScore - score1stA);
      score2ndB = typeof report.score2ndB === "number" ? report.score2ndB : (selectedMatch.awayScore - score1stB);
      foulsA1 = Array.isArray(report.foulsA1) ? report.foulsA1.filter(Boolean).length : 2;
      foulsA2 = Array.isArray(report.foulsA2) ? report.foulsA2.filter(Boolean).length : 1;
      foulsB1 = Array.isArray(report.foulsB1) ? report.foulsB1.filter(Boolean).length : 3;
      foulsB2 = Array.isArray(report.foulsB2) ? report.foulsB2.filter(Boolean).length : 1;
    } else {
      score1stA = Math.floor(selectedMatch.homeScore / 2);
      score1stB = Math.floor(selectedMatch.awayScore / 2);
      score2ndA = selectedMatch.homeScore - score1stA;
      score2ndB = selectedMatch.awayScore - score1stB;
      foulsA1 = 2;
      foulsA2 = 1;
      foulsB1 = 3;
      foulsB2 = 1;
    }
  }

  // Get current DSP roster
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

  // ================= GOAL LOGGER FORM STATE =================
  let goalTeamSide: "home" | "away" = "home";
  let goalPlayerName: string = "";
  let goalMinute: number = 1;
  let goalType: "OPEN_PLAY" | "PENALTY_6M" | "SECOND_PENALTY_10M" | "OWN_GOAL" = "OPEN_PLAY";

  // Auto populate first player when team side changes
  $: {
    const targetPlayers = goalTeamSide === "home" ? homePlayers : awayPlayers;
    if (!goalPlayerName && targetPlayers.length > 0) {
      goalPlayerName = targetPlayers[0].fullName;
    }
  }

  function handleAddGoal() {
    if (!selectedMatch) return;
    const isHome = goalTeamSide === "home";
    const teamId = isHome ? selectedMatch.homeTeam.id : selectedMatch.awayTeam.id;
    const teamName = isHome ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name;

    let finalPlayerName = goalPlayerName.trim() || ("Pemain " + teamName);
    if (goalType === "PENALTY_6M") finalPlayerName += " (P)";
    else if (goalType === "SECOND_PENALTY_10M") finalPlayerName += " (10m PK)";
    else if (goalType === "OWN_GOAL") finalPlayerName += " (OG)";

    if (!selectedMatch.events) selectedMatch.events = [];
    selectedMatch.events = [
      ...selectedMatch.events,
      {
        id: "ev-" + Date.now(),
        matchId: selectedMatch.id,
        teamId,
        playerName: finalPlayerName,
        eventType: goalType === "OWN_GOAL" ? "OWN_GOAL" : "GOAL",
        minute: Number(goalMinute) || 1,
      }
    ];

    // Otomatis sinkronkan kenaikan skor pada babak terkait
    if (isHome) {
      if (goalMinute <= 20) score1stA += 1;
      else score2ndA += 1;
    } else {
      if (goalMinute <= 20) score1stB += 1;
      else score2ndB += 1;
    }

    syncMatchStore();
  }

  // ================= YELLOW CARD LOGGER STATE =================
  let yellowTeamSide: "home" | "away" = "home";
  let yellowPlayerName: string = "";
  let yellowMinute: number = 1;
  let yellowReason: string = "Pelanggaran Menjegal Keras / Taktikal";

  $: {
    const targetPlayers = yellowTeamSide === "home" ? homePlayers : awayPlayers;
    if (!yellowPlayerName && targetPlayers.length > 0) {
      yellowPlayerName = targetPlayers[0].fullName;
    }
  }

  function handleAddYellowCard() {
    if (!selectedMatch) return;
    const isHome = yellowTeamSide === "home";
    const teamId = isHome ? selectedMatch.homeTeam.id : selectedMatch.awayTeam.id;
    const teamName = isHome ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name;
    const name = yellowPlayerName.trim() || ("Pemain " + teamName);

    if (!selectedMatch.events) selectedMatch.events = [];
    selectedMatch.events = [
      ...selectedMatch.events,
      {
        id: "ev-y-" + Date.now(),
        matchId: selectedMatch.id,
        teamId,
        playerName: `${name} [${yellowReason}]`,
        eventType: "YELLOW_CARD",
        minute: Number(yellowMinute) || 1,
      }
    ];
    syncMatchStore();
  }

  // ================= RED CARD LOGGER STATE =================
  let redTeamSide: "home" | "away" = "home";
  let redPlayerName: string = "";
  let redMinute: number = 1;
  let redReason: string = "Pelanggaran Keras / Menghalangi Peluang Gol Terakhir";

  $: {
    const targetPlayers = redTeamSide === "home" ? homePlayers : awayPlayers;
    if (!redPlayerName && targetPlayers.length > 0) {
      redPlayerName = targetPlayers[0].fullName;
    }
  }

  function handleAddRedCard() {
    if (!selectedMatch) return;
    const isHome = redTeamSide === "home";
    const teamId = isHome ? selectedMatch.homeTeam.id : selectedMatch.awayTeam.id;
    const teamName = isHome ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name;
    const name = redPlayerName.trim() || ("Pemain " + teamName);

    if (!selectedMatch.events) selectedMatch.events = [];
    selectedMatch.events = [
      ...selectedMatch.events,
      {
        id: "ev-r-" + Date.now(),
        matchId: selectedMatch.id,
        teamId,
        playerName: `${name} [${redReason}]`,
        eventType: "RED_CARD",
        minute: Number(redMinute) || 1,
      }
    ];
    syncMatchStore();
  }

  function removeEvent(eventId: string) {
    if (!selectedMatch || !selectedMatch.events) return;
    selectedMatch.events = selectedMatch.events.filter(e => e.id !== eventId);
    syncMatchStore();
  }

  function syncMatchStore() {
    if (!selectedMatch) return;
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

    // 1. Update matchesStore
    matchesStore.update(list => list.map(m => m.id === selectedMatch.id ? {
      ...m,
      homeScore: totalScoreA,
      awayScore: totalScoreB,
      status: newStatus,
      events: selectedMatch.events,
    } : m));

    // 2. Update matchReportsStore
    matchReportsStore.update(store => {
      const existing = store[selectedMatch.id] || {
        ...initialMatchReport,
        matchId: selectedMatch.id,
        competitionTitle: selectedMatch.competitionTitle,
        venue: selectedMatch.venue,
      };
      return {
        ...store,
        [selectedMatch.id]: {
          ...existing,
          score1stA,
          score1stB,
          score2ndA,
          score2ndB,
          foulsA1: Array.from({ length: 14 }, (_, i) => i < foulsA1),
          foulsA2: Array.from({ length: 14 }, (_, i) => i < foulsA2),
          foulsB1: Array.from({ length: 14 }, (_, i) => i < foulsB1),
          foulsB2: Array.from({ length: 14 }, (_, i) => i < foulsB2),
          status: finalize ? "FINALIZED" : existing.status,
        }
      };
    });

    // 3. Update API
    updateMatchScoreApi(selectedMatch.id, totalScoreA, totalScoreB, newStatus, 40);

    saveNotification = finalize 
      ? `🏁 Pertandingan ${selectedMatch.homeTeam.name} vs ${selectedMatch.awayTeam.name} resmi SELESAI (FT) & dipindahkan ke Arsip Pertandingan Selesai!`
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
  let timeoutSeconds = 60;
  let timeoutRunning = false;
  let timeoutInterval: any = null;
  let activeTimeoutTeam = "";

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
    if (timeoutInterval) clearInterval(timeoutInterval);
  });

  // Search & Filter for Archive tab
  let archiveSearch = "";
  let archiveCompFilter = "ALL";

  $: filteredArchiveMatches = finishedMatches.filter(m => {
    const matchesComp = archiveCompFilter === "ALL" || m.competitionTitle.toLowerCase().includes(archiveCompFilter.toLowerCase());
    const matchesSearch = !archiveSearch || 
      m.homeTeam.name.toLowerCase().includes(archiveSearch.toLowerCase()) || 
      m.awayTeam.name.toLowerCase().includes(archiveSearch.toLowerCase()) ||
      m.venue.toLowerCase().includes(archiveSearch.toLowerCase());
    return matchesComp && matchesSearch;
  });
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

    <!-- Right utility info -->
    <div class="hidden md:flex items-center space-x-2 px-3 text-xs text-teal-300/60 font-mono">
      <span>Standar Futsal AAFI: 2 x 20 Menit Bersih</span>
    </div>
  </div>

  <!-- ================= TAB 1: INPUT HASIL PERTANDINGAN (JADWAL AKTIF) ================= -->
  {#if activeTab === "INPUT_ACTIVE"}
    <div class="space-y-6">

      <!-- 1. DROPDOWN PILIH MATCH (HANYA YANG BELUM SELESAI) -->
      <div class="glass-panel p-5 sm:p-6 rounded-3xl border-2 border-brand-500/30 shadow-2xl space-y-4">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div class="space-y-1">
            <label class="text-xs font-black text-brand-300 uppercase tracking-widest block flex items-center space-x-2">
              <span class="w-2.5 h-2.5 rounded-full bg-brand-400 animate-pulse"></span>
              <span>PILIH PERTANDINGAN YANG AKAN DI-INPUT (JADWAL BELUM SELESAI):</span>
            </label>
            <p class="text-xs text-teal-200/60">Hanya menampilkan pertandingan berstatus Terjadwal (Scheduled) atau Sedang Berjalan (Live)</p>
          </div>

          {#if selectedMatch}
            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                on:click={() => showOfficialReportModal = true}
                class="px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-300 border border-teal-500/30 text-xs font-bold transition flex items-center space-x-1.5 shadow"
                title="Buka Lembar Berita Acara Pertandingan Resmi Format AAFI"
              >
                <span>📄 Berita Acara (Excel)</span>
              </button>
            </div>
          {/if}
        </div>

        {#if unfinishedMatches.length > 0}
          <div class="relative">
            <select 
              bind:value={selectedMatchId}
              class="w-full bg-navy-900/90 text-white font-bold text-sm sm:text-base rounded-2xl px-4 py-3.5 border-2 border-brand-500/40 focus:border-brand-400 focus:outline-none shadow-xl cursor-pointer"
            >
              {#each unfinishedMatches as m}
                <option value={m.id}>
                  [{m.status === 'LIVE' ? '🔴 LIVE' : '📅 SCHEDULED'}] {m.matchDate} • {m.homeTeam.name} vs {m.awayTeam.name} • {m.competitionTitle} ({m.venue})
                </option>
              {/each}
            </select>
          </div>
        {:else}
          <div class="p-6 rounded-2xl bg-navy-900/60 border border-brand-500/20 text-center space-y-3">
            <span class="text-3xl">🎉</span>
            <h4 class="text-base font-bold text-white">Semua Pertandingan Telah Selesai (Full Time)!</h4>
            <p class="text-xs text-teal-200/70 max-w-md mx-auto">
              Tidak ada jadwal pertandingan aktif yang belum selesai. Anda dapat melihat hasil rekapan dan berita acara pertandingan di tab <strong>Arsip Pertandingan Selesai</strong>.
            </p>
            <button 
              type="button" 
              on:click={() => activeTab = "ARCHIVE_FINISHED"}
              class="px-4 py-2 rounded-xl bg-brand-500 text-navy-950 font-black text-xs shadow-lg transition"
            >
              Buka Arsip Pertandingan Selesai →
            </button>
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
                    <button type="button" on:click={() => score1stA += 1} class="w-8 h-8 rounded-lg bg-brand-500 hover:bg-brand-400 text-navy-950 font-black">+</button>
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
                    <button type="button" on:click={() => score2ndA += 1} class="w-8 h-8 rounded-lg bg-brand-500 hover:bg-brand-400 text-navy-950 font-black">+</button>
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
                    <button type="button" on:click={() => score1stB += 1} class="w-8 h-8 rounded-lg bg-teal-400 hover:bg-teal-300 text-navy-950 font-black">+</button>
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
                    <button type="button" on:click={() => score2ndB += 1} class="w-8 h-8 rounded-lg bg-teal-400 hover:bg-teal-300 text-navy-950 font-black">+</button>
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

        <!-- 4. PENCATATAN PENCETAK GOL (LANGSUNG DENGAN DROPDOWN ATLET DSP) -->
        <div class="glass-panel p-5 sm:p-7 rounded-3xl border border-brand-500/20 shadow-2xl space-y-5">
          <div class="flex justify-between items-center pb-3 border-b border-white/10">
            <h3 class="text-sm font-black text-white uppercase tracking-wider font-heading flex items-center space-x-2">
              <span class="text-base">⚽</span>
              <span>Pencatatan Gol (Pencetak Gol & Menit Kejadian)</span>
            </h3>
            <span class="text-xs text-brand-300 font-mono font-bold">
              Total Tercatat: {(selectedMatch.events || []).filter(e => e.eventType === 'GOAL' || e.eventType === 'OWN_GOAL').length} Gol
            </span>
          </div>

          <!-- Form Tambah Gol Cepat -->
          <div class="p-4 rounded-2xl bg-navy-950/80 border border-brand-500/25 space-y-3">
            <span class="text-[11px] font-bold text-teal-300 uppercase font-mono block">+ Tambah Pencetak Gol Baru:</span>
            
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
              <!-- Pilih Tim -->
              <div class="sm:col-span-3">
                <select 
                  bind:value={goalTeamSide}
                  class="w-full bg-navy-900 border border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-brand-400"
                >
                  <option value="home">{selectedMatch.homeTeam.name} (Home)</option>
                  <option value="away">{selectedMatch.awayTeam.name} (Away)</option>
                </select>
              </div>

              <!-- Pilih Atlet dari DSP -->
              <div class="sm:col-span-4">
                {#if (goalTeamSide === 'home' ? homePlayers : awayPlayers).length > 0}
                  <select 
                    bind:value={goalPlayerName}
                    class="w-full bg-navy-900 border border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-brand-400"
                  >
                    {#each (goalTeamSide === 'home' ? homePlayers : awayPlayers) as p}
                      <option value={p.fullName}>
                        #{p.jerseyNumber} {p.fullName} ({p.position || 'Pemain'})
                      </option>
                    {/each}
                  </select>
                {:else}
                  <input 
                    type="text" 
                    placeholder="Ketik nama pencetak gol..."
                    bind:value={goalPlayerName}
                    class="w-full bg-navy-900 border border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-brand-400"
                  />
                {/if}
              </div>

              <!-- Menit Gol -->
              <div class="sm:col-span-2">
                <div class="flex items-center space-x-1">
                  <input 
                    type="number" 
                    min="1" 
                    max="40" 
                    placeholder="Menit"
                    bind:value={goalMinute}
                    class="w-full bg-navy-900 border border-white/15 rounded-xl px-2.5 py-2 text-xs font-mono font-bold text-center text-brand-300 focus:outline-none focus:border-brand-400"
                  />
                  <span class="text-xs text-white/50 font-mono">'</span>
                </div>
              </div>

              <!-- Tipe Gol -->
              <div class="sm:col-span-2">
                <select 
                  bind:value={goalType}
                  class="w-full bg-navy-900 border border-white/15 rounded-xl px-2.5 py-2 text-[11px] font-bold text-white focus:outline-none focus:border-brand-400"
                >
                  <option value="OPEN_PLAY">⚽ Open Play</option>
                  <option value="PENALTY_6M">🎯 Penalti 6m</option>
                  <option value="SECOND_PENALTY_10M">🚀 10m PK</option>
                  <option value="OWN_GOAL">↩️ Gol Bunuh Diri</option>
                </select>
              </div>

              <!-- Tombol Tambah -->
              <div class="sm:col-span-1">
                <button 
                  type="button" 
                  on:click={handleAddGoal}
                  class="w-full py-2 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 text-navy-950 font-black text-xs shadow-md transition"
                  title="Tambahkan Gol"
                >
                  + Tambah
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
                  <div class="p-3 rounded-2xl bg-navy-900/60 border border-white/5 flex items-center justify-between">
                    <div class="flex items-center space-x-2.5 min-w-0">
                      <span class="text-base">⚽</span>
                      <div class="min-w-0">
                        <span class="text-xs font-bold text-white block truncate">{ev.playerName}</span>
                        <span class="text-[10px] text-teal-300/70 font-mono">
                          Menit ke-{ev.minute}' • {isHome ? selectedMatch.homeTeam.name : selectedMatch.awayTeam.name}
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
            <div class="p-3 rounded-xl bg-navy-950/80 border border-amber-500/20 space-y-2">
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select 
                  bind:value={yellowTeamSide}
                  class="bg-navy-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none"
                >
                  <option value="home">{selectedMatch.homeTeam.name}</option>
                  <option value="away">{selectedMatch.awayTeam.name}</option>
                </select>

                <select 
                  bind:value={yellowPlayerName}
                  class="bg-navy-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none"
                >
                  {#each (yellowTeamSide === 'home' ? homePlayers : awayPlayers) as p}
                    <option value={p.fullName}>#{p.jerseyNumber} {p.fullName}</option>
                  {/each}
                </select>

                <div class="flex items-center space-x-1">
                  <input 
                    type="number" 
                    min="1" 
                    max="40" 
                    placeholder="Min"
                    bind:value={yellowMinute}
                    class="w-14 bg-navy-900 border border-white/10 rounded-lg px-1.5 py-1.5 text-xs font-mono font-bold text-center text-amber-300 focus:outline-none"
                  />
                  <button 
                    type="button" 
                    on:click={handleAddYellowCard}
                    class="flex-1 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-navy-950 font-black text-xs transition"
                  >
                    + Kuning
                  </button>
                </div>
              </div>
            </div>

            <!-- List Kartu Kuning Tercatat -->
            <div class="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
              {#each (selectedMatch.events || []).filter(e => e.eventType === 'YELLOW_CARD') as ev}
                {@const isHome = ev.teamId === selectedMatch.homeTeam.id}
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
            <div class="p-3 rounded-xl bg-navy-950/80 border border-rose-500/20 space-y-2">
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select 
                  bind:value={redTeamSide}
                  class="bg-navy-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none"
                >
                  <option value="home">{selectedMatch.homeTeam.name}</option>
                  <option value="away">{selectedMatch.awayTeam.name}</option>
                </select>

                <select 
                  bind:value={redPlayerName}
                  class="bg-navy-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none"
                >
                  {#each (redTeamSide === 'home' ? homePlayers : awayPlayers) as p}
                    <option value={p.fullName}>#{p.jerseyNumber} {p.fullName}</option>
                  {/each}
                </select>

                <div class="flex items-center space-x-1">
                  <input 
                    type="number" 
                    min="1" 
                    max="40" 
                    placeholder="Min"
                    bind:value={redMinute}
                    class="w-14 bg-navy-900 border border-white/10 rounded-lg px-1.5 py-1.5 text-xs font-mono font-bold text-center text-rose-300 focus:outline-none"
                  />
                  <button 
                    type="button" 
                    on:click={handleAddRedCard}
                    class="flex-1 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition"
                  >
                    + Merah
                  </button>
                </div>
              </div>
            </div>

            <!-- List Kartu Merah Tercatat -->
            <div class="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
              {#each (selectedMatch.events || []).filter(e => e.eventType === 'RED_CARD') as ev}
                {@const isHome = ev.teamId === selectedMatch.homeTeam.id}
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

      {#if filteredArchiveMatches.length > 0}
        <div class="grid grid-cols-1 gap-3">
          {#each filteredArchiveMatches as match}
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
                      <span>{ev.eventType === 'GOAL' || ev.eventType === 'OWN_GOAL' ? '⚽' : ev.eventType === 'YELLOW_CARD' ? '🟨' : '🟥'}</span>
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
          <p class="text-xs text-white/50">Belum ada pertandingan yang selesai pada filter ini.</p>
        </div>
      {/if}
    </div>
  {/if}

  <!-- Modal Berita Acara Resmi Format Excel AAFI -->
  {#if showOfficialReportModal && selectedMatch}
    <MatchReportModal match={selectedMatch} onClose={() => showOfficialReportModal = false} />
  {/if}

</div>

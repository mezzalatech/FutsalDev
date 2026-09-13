<script lang="ts">
  import type { Match, OfficialMatchReport, DSPPlayer } from "../../types";
  import { matchReportsStore, saveOfficialMatchReport, playersStore, addMatchGoalEvent, addMatchCardEvent } from "../../stores/futsal";

  export let match: Match | null = null;
  export let editable = true;

  let viewMode: "DIGITAL" | "PRINT_PREVIEW" = "DIGITAL";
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

  // Generate a clean squad specific to a club name with NO pre-filled cards or goals
  function generateCleanSquad(teamName: string, prefixId: string): DSPPlayer[] {
    const shortName = teamName ? teamName.split(' ')[0] : 'Tim';
    const names = [
      "Aris Munandar", "Fajar Pratama", "Andi Saputra", "Kevin Sanjaya", 
      "Dimas Anggara", "Ilham Ramadhan", "Bayu Pradana", "Tegar Perkasa", 
      "Satria Pratama", "Rizky Firmansyah", "Alif Hidayat", "Dwiki Kurniawan",
      "Hendra Wijaya", "Rafi Pratama"
    ];
    const positions: ("GK" | "ANCHOR" | "FLANK" | "PIVOT")[] = [
      "GK", "ANCHOR", "FLANK", "PIVOT", "FLANK",
      "ANCHOR", "PIVOT", "FLANK", "FLANK", "PIVOT",
      "ANCHOR", "GK", "FLANK", "PIVOT"
    ];

    return names.map((name, idx): DSPPlayer => ({
      playerId: `p-${prefixId}-${idx + 1}`,
      jerseyNumber: idx === 0 ? 1 : idx === 11 ? 12 : (idx + 1),
      fullName: `${name} (${shortName})`.toUpperCase(),
      position: positions[idx] || "FLANK",
      status: idx < 5 ? "P" : "S",
      isCaptain: idx === 0,
      isGk: positions[idx] === "GK",
      yellowCard1Minute: "",
      yellowCard2Minute: "",
      redCardMinute: "",
      goals: ["", "", "", "", "", "", "", "", "", ""],
    }));
  }

  // Helper to get roster players from DSP or Match
  function getTeamAPlayers(targetMatch: Match | null): DSPPlayer[] {
    if (!targetMatch) return generateCleanSquad("Tuan Rumah", "home");
    const existing = $matchReportsStore[targetMatch.id];
    const dsp = existing?.teamA || targetMatch.dspTeamA;
    if (dsp && dsp.players && dsp.players.length > 0) {
      return JSON.parse(JSON.stringify(dsp.players));
    }
    const hName = targetMatch.homeTeam?.name || "";
    const hId = targetMatch.homeTeam?.id;
    const clubRoster = $playersStore.filter(p => 
      (hId && p.teamId === hId) || 
      (p.teamName && matchClubName(p.teamName, hName))
    );
    if (clubRoster.length > 0) {
      return clubRoster.slice(0, 14).map((p, idx): DSPPlayer => ({
        playerId: p.id,
        jerseyNumber: p.jerseyNumber || (idx + 1),
        fullName: p.fullName.toUpperCase(),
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
    return generateCleanSquad(hName || "Tuan Rumah", "home");
  }

  function getTeamBPlayers(targetMatch: Match | null): DSPPlayer[] {
    if (!targetMatch) return generateCleanSquad("Tim Tamu", "away");
    const existing = $matchReportsStore[targetMatch.id];
    const dsp = existing?.teamB || targetMatch.dspTeamB;
    if (dsp && dsp.players && dsp.players.length > 0) {
      return JSON.parse(JSON.stringify(dsp.players));
    }
    const aName = targetMatch.awayTeam?.name || "";
    const aId = targetMatch.awayTeam?.id;
    const clubRoster = $playersStore.filter(p => 
      (aId && p.teamId === aId) || 
      (p.teamName && matchClubName(p.teamName, aName))
    );
    if (clubRoster.length > 0) {
      return clubRoster.slice(0, 14).map((p, idx): DSPPlayer => ({
        playerId: p.id,
        jerseyNumber: p.jerseyNumber || (idx + 1),
        fullName: p.fullName.toUpperCase(),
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
    return generateCleanSquad(aName || "Tim Tamu", "away");
  }

  function createInitialReport(targetMatch: Match | null): OfficialMatchReport {
    const mId = targetMatch?.id || "m-1";
    const existing = targetMatch ? $matchReportsStore[targetMatch.id] : null;
    const dspA = existing?.teamA || targetMatch?.dspTeamA || null;
    const dspB = existing?.teamB || targetMatch?.dspTeamB || null;
    const hScore = targetMatch?.homeScore ?? 0;
    const aScore = targetMatch?.awayScore ?? 0;
    const hName = targetMatch?.homeTeam?.name || "Tim Tuan Rumah";
    const aName = targetMatch?.awayTeam?.name || "Tim Tamu";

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
        players: (existing?.teamA?.players && existing.teamA.players.length > 0) ? existing.teamA.players : getTeamAPlayers(targetMatch),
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
        players: (existing?.teamB?.players && existing.teamB.players.length > 0) ? existing.teamB.players : getTeamBPlayers(targetMatch),
      },
      status: (targetMatch?.status === "FT" || targetMatch?.status === "COMPLETED") ? "FINALIZED" : "DRAFT",
      specialNotes: existing?.specialNotes || "Pertandingan berjalan tertib sesuai regulasi resmi liga.",
    };
  }

  let report: OfficialMatchReport = createInitialReport(match);

  // Synchronize when store or match updates
  $: if (match) {
    const stored = $matchReportsStore[match.id];
    if (stored) {
      report = {
        ...stored,
        teamA: {
          ...stored.teamA,
          players: (stored.teamA?.players && stored.teamA.players.length > 0) ? stored.teamA.players : getTeamAPlayers(match),
        },
        teamB: {
          ...stored.teamB,
          players: (stored.teamB?.players && stored.teamB.players.length > 0) ? stored.teamB.players : getTeamBPlayers(match),
        }
      };
    } else {
      report = createInitialReport(match);
    }
  }

  // Auto-fill events (Goals, Yellow, Red Cards) from match.events into players roster
  $: if (match?.events && match.events.length > 0 && report?.teamA?.players && report?.teamB?.players) {
    for (const ev of match.events) {
      // Check Team A
      const pA = report.teamA.players.find(p => 
        ((ev as any).playerId && p.playerId === (ev as any).playerId) || 
        p.fullName.toUpperCase().includes(ev.playerName.toUpperCase()) || 
        ev.playerName.toUpperCase().includes(p.fullName.toUpperCase())
      );
      if (pA) {
        if (ev.eventType === "GOAL" && !pA.goals.includes(String(ev.minute))) {
          const emptyIdx = pA.goals.findIndex(g => !g);
          if (emptyIdx !== -1) pA.goals[emptyIdx] = String(ev.minute);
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
        p.fullName.toUpperCase().includes(ev.playerName.toUpperCase()) || 
        ev.playerName.toUpperCase().includes(p.fullName.toUpperCase())
      );
      if (pB) {
        if (ev.eventType === "GOAL" && !pB.goals.includes(String(ev.minute))) {
          const emptyIdx = pB.goals.findIndex(g => !g);
          if (emptyIdx !== -1) pB.goals[emptyIdx] = String(ev.minute);
        } else if (ev.eventType === "YELLOW_CARD") {
          if (!pB.yellowCard1Minute) pB.yellowCard1Minute = String(ev.minute);
          else if (!pB.yellowCard2Minute) pB.yellowCard2Minute = String(ev.minute);
        } else if (ev.eventType === "RED_CARD") {
          pB.redCardMinute = String(ev.minute);
        }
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
    <div class="space-y-6">
      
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


  <!-- ================= MODE 2: FORMULIR CETAK RESMI A4 (PRINT PREVIEW) ================= -->
  <div class="{viewMode === 'PRINT_PREVIEW' ? 'block' : 'hidden print:block'} bg-white text-black p-6 rounded-2xl shadow-xl border border-slate-300 font-sans text-xs leading-tight print:p-0 print:border-none print:shadow-none">
    
    <!-- Print Header -->
    <div class="border-b-2 border-black pb-2 mb-3 text-center space-y-0.5">
      <h1 class="text-base font-black tracking-wider uppercase">LEMBAR BERITA ACARA & DAFTAR SUSUNAN PEMAIN (DSP)</h1>
      <h2 class="text-sm font-bold uppercase">{report.competitionTitle} - KATEGORI {report.ageCategory}</h2>
      <p class="text-[10px] text-slate-700 font-mono">Tempat: {report.venue} • Tanggal Kick-off: {report.matchDate}</p>
    </div>

    <!-- Match Header Box -->
    <div class="border-2 border-black mb-3">
      <!-- Referees -->
      <div class="grid grid-cols-4 bg-slate-100 border-b border-black text-center font-bold text-[10px] py-1">
        <div>Wasit 1: {report.referee1}</div>
        <div>Wasit 2: {report.referee2}</div>
        <div>Wasit 3: {report.referee3}</div>
        <div>Timekeeper: {report.timeKeeper}</div>
      </div>

      <!-- Teams & Score Header -->
      <div class="grid grid-cols-12 text-center font-black border-b border-black">
        <div class="col-span-5 p-2 bg-slate-200 text-sm uppercase">{homeTeamName} (HOME)</div>
        <div class="col-span-2 p-2 bg-black text-white text-base font-mono">{fullTimeA} - {fullTimeB}</div>
        <div class="col-span-5 p-2 bg-slate-200 text-sm uppercase">{awayTeamName} (AWAY)</div>
      </div>

      <!-- Details Row -->
      <div class="grid grid-cols-12 text-[10px] border-b border-black">
        <div class="col-span-5 p-1.5 border-r border-black space-y-0.5">
          <div>Jersey: <strong>{report.teamA.jerseyColor}</strong> | GK: <strong>{report.teamA.gkJerseyColor}</strong></div>
          <div>Pelatih: <strong>{report.teamA.headCoach}</strong> | Manajer: <strong>{report.teamA.manager}</strong></div>
        </div>
        <div class="col-span-2 p-1.5 text-center font-mono border-r border-black text-[9px] flex flex-col justify-center">
          <div>HT: {report.score1stA} - {report.score1stB}</div>
          <div>FT: {fullTimeA} - {fullTimeB}</div>
        </div>
        <div class="col-span-5 p-1.5 space-y-0.5">
          <div>Jersey: <strong>{report.teamB.jerseyColor}</strong> | GK: <strong>{report.teamB.gkJerseyColor}</strong></div>
          <div>Pelatih: <strong>{report.teamB.headCoach}</strong> | Manajer: <strong>{report.teamB.manager}</strong></div>
        </div>
      </div>
    </div>

    <!-- Two Columns Rosters -->
    <div class="grid grid-cols-2 gap-2 border-2 border-black">
      
      <!-- Team A Print Table -->
      <div class="border-r border-black">
        <table class="w-full text-left text-[9px] border-collapse">
          <thead>
            <tr class="bg-slate-200 border-b border-black text-center font-bold">
              <th class="p-1 w-6 border-r border-black">No</th>
              <th class="p-1 border-r border-black text-left">Nama Pemain</th>
              <th class="p-1 w-6 border-r border-black">Pos</th>
              <th class="p-1 w-6 border-r border-black">P/S</th>
              <th class="p-1 w-8 border-r border-black">Kartu</th>
              <th class="p-1 w-10">Gol</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-300">
            {#each (report?.teamA?.players || []) as p}
              <tr>
                <td class="p-1 text-center font-mono font-bold border-r border-black">{p.jerseyNumber}</td>
                <td class="p-1 font-semibold border-r border-black uppercase truncate max-w-[120px]">
                  {p.fullName} {p.isCaptain ? '(C)' : ''} {p.isGk ? '(GK)' : ''}
                </td>
                <td class="p-1 text-center border-r border-black font-mono">{p.position || '-'}</td>
                <td class="p-1 text-center font-bold border-r border-black">{p.status}</td>
                <td class="p-1 text-center font-mono border-r border-black">
                  {p.yellowCard1Minute ? 'Y:' + p.yellowCard1Minute + "'" : ''} {p.redCardMinute ? 'R:' + p.redCardMinute + "'" : ''}
                </td>
                <td class="p-1 text-center font-mono font-bold">{(p.goals || []).filter(Boolean).join(", ") || '-'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <!-- Team B Print Table -->
      <div>
        <table class="w-full text-left text-[9px] border-collapse">
          <thead>
            <tr class="bg-slate-200 border-b border-black text-center font-bold">
              <th class="p-1 w-6 border-r border-black">No</th>
              <th class="p-1 border-r border-black text-left">Nama Pemain</th>
              <th class="p-1 w-6 border-r border-black">Pos</th>
              <th class="p-1 w-6 border-r border-black">P/S</th>
              <th class="p-1 w-8 border-r border-black">Kartu</th>
              <th class="p-1 w-10">Gol</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-300">
            {#each (report?.teamB?.players || []) as p}
              <tr>
                <td class="p-1 text-center font-mono font-bold border-r border-black">{p.jerseyNumber}</td>
                <td class="p-1 font-semibold border-r border-black uppercase truncate max-w-[120px]">
                  {p.fullName} {p.isCaptain ? '(C)' : ''} {p.isGk ? '(GK)' : ''}
                </td>
                <td class="p-1 text-center border-r border-black font-mono">{p.position || '-'}</td>
                <td class="p-1 text-center font-bold border-r border-black">{p.status}</td>
                <td class="p-1 text-center font-mono border-r border-black">
                  {p.yellowCard1Minute ? 'Y:' + p.yellowCard1Minute + "'" : ''} {p.redCardMinute ? 'R:' + p.redCardMinute + "'" : ''}
                </td>
                <td class="p-1 text-center font-mono font-bold">{(p.goals || []).filter(Boolean).join(", ") || '-'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

    </div>

    <!-- Signatures Box -->
    <div class="grid grid-cols-4 gap-4 mt-6 text-center text-[10px] font-bold">
      <div class="space-y-8">
        <div>Wasit 1 (Referee)</div>
        <div class="border-b border-black mx-4"></div>
        <div class="uppercase font-bold">({report.referee1})</div>
      </div>
      <div class="space-y-8">
        <div>Wasit 2 (2nd Referee)</div>
        <div class="border-b border-black mx-4"></div>
        <div class="uppercase font-bold">({report.referee2})</div>
      </div>
      <div class="space-y-8">
        <div>Ofisial {homeTeamName}</div>
        <div class="border-b border-black mx-4"></div>
        <div class="uppercase font-bold">({report.teamA.headCoach})</div>
      </div>
      <div class="space-y-8">
        <div>Pengawas Pertandingan</div>
        <div class="border-b border-black mx-4"></div>
        <div class="uppercase font-bold">({report.matchCommissioner})</div>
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

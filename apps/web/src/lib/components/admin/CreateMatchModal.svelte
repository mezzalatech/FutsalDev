<script lang="ts">
  import { API_BASE, apiFetch } from "$lib/api";
  import { matchesStore, teamsStore, competitionsStore, venuesStore } from "../../stores/futsal";
  import type { Match, Team, Competition } from "../../types";

  export let onClose: () => void = () => {};

  // Competitions & Searchable Selector State
  let competitionSearch = "";
  let isCompetitionDropdownOpen = false;
  let selectedCompetition: Competition | null = ($competitionsStore && $competitionsStore[0]) || null;
  let competitionTitle = selectedCompetition ? selectedCompetition.title : "Liga AAFI Paser 2026";
  let ageCategory: Match["ageCategory"] = (selectedCompetition?.ageCategory as Match["ageCategory"]) || "U16";

  // Filtered competitions list for search
  $: filteredCompetitions = ($competitionsStore || []).filter(c => {
    if (!competitionSearch.trim()) return true;
    const q = competitionSearch.toLowerCase();
    return c.title.toLowerCase().includes(q) || (c.season && c.season.toLowerCase().includes(q)) || (c.ageCategory && c.ageCategory.toLowerCase().includes(q));
  });

  // Dynamic Venues from venuesStore + competitions + matches
  $: dbVenueList = ($venuesStore && $venuesStore.length > 0) ? $venuesStore : [];
  $: dbVenueNames = Array.from(new Set([
    ...dbVenueList.map(v => `${v.name} (${v.city})`),
    ...($competitionsStore || []).map(c => c.venue).filter(Boolean),
    ...($matchesStore || []).map(m => m.venue).filter(Boolean)
  ])).sort();

  let venue = selectedCompetition?.venue 
    ? (selectedCompetition.venue.includes("Lap") ? selectedCompetition.venue : `${selectedCompetition.venue} - Lapangan 1`) 
    : ($venuesStore && $venuesStore[0] ? `${$venuesStore[0].name} - ${$venuesStore[0].pitchNames?.[0] || 'Lapangan 1'}` : "GOR Sadurengas Tana Paser - Lapangan 1");
  let isCustomVenue = false;
  let customVenueInput = "";

  $: if (!venue && $venuesStore && $venuesStore.length > 0) {
    const v = $venuesStore[0];
    venue = `${v.name} - ${v.pitchNames?.[0] || 'Lapangan 1'}`;
  }

  // Dynamic Phase / Group / Babak based on Competition Format
  function getPhaseOptions(comp: Competition | null): string[] {
    if (!comp) return ["Grup A", "Grup B", "Grup C", "Grup D", "Babak 16 Besar", "Perempat Final", "Semifinal", "Final"];
    
    if (comp.format === "GROUP_KNOCKOUT") {
      return [
        "Penyisihan Grup A",
        "Penyisihan Grup B",
        "Penyisihan Grup C",
        "Penyisihan Grup D",
        "Babak 16 Besar",
        "Perempat Final (8 Besar)",
        "Semifinal",
        "Perebutan Juara 3",
        "Grand Final"
      ];
    }
    
    if (comp.format === "KNOCKOUT") {
      return [
        "Babak Play-off (Pra-Eliminasi)",
        "Babak 16 Besar",
        "Babak 16 Besar - Leg 1 (Home)",
        "Babak 16 Besar - Leg 2 (Away)",
        "Perempat Final (8 Besar)",
        "Perempat Final - Leg 1 (Home)",
        "Perempat Final - Leg 2 (Away)",
        "Semifinal",
        "Semifinal - Leg 1 (Home)",
        "Semifinal - Leg 2 (Away)",
        "Perebutan Juara 3",
        "Grand Final",
        "Babak 32 Besar"
      ];
    }

    // Default: LEAGUE / HOME-AWAY ROUND ROBIN
    return [
      "Pekan 1 (Round Robin)",
      "Pekan 2 (Round Robin)",
      "Pekan 3 (Round Robin)",
      "Pekan 4 (Round Robin)",
      "Pekan 5 (Round Robin)",
      "Pekan 6 (Round Robin)",
      "Pekan 7 (Round Robin)",
      "Pekan 8 (Round Robin)",
      "Pekan 9 (Round Robin)",
      "Pekan 10 (Home Away)",
      "Pekan 11 (Home Away)",
      "Pekan 12 (Home Away)",
      "Pekan 13 (Home Away)",
      "Pekan 14 (Home Away)",
      "Pekan 15 (Home Away)",
      "Pekan 16 (Home Away)",
      "Pekan 17 (Home Away)",
      "Pekan 18 (Home Away)",
      "Putaran 1 (Leg 1)",
      "Putaran 2 (Leg 2 - Home Away)"
    ];
  }

  let groupName = "Pekan 1 (Round Robin)";
  let isCustomPhase = false;
  let customPhaseInput = "";

  $: phaseOptions = getPhaseOptions(selectedCompetition);
  $: if (phaseOptions && phaseOptions.length > 0 && !isCustomPhase && !phaseOptions.includes(groupName)) {
    groupName = phaseOptions[0];
  }

  function selectCompetition(comp: Competition) {
    selectedCompetition = comp;
    competitionTitle = comp.title;
    if (comp.ageCategory) {
      ageCategory = comp.ageCategory as Match["ageCategory"];
    }
    if (comp.venue) {
      venue = comp.venue.includes("Lap") ? comp.venue : `${comp.venue} - Lapangan 1`;
    }
    const newPhases = getPhaseOptions(comp);
    groupName = newPhases[0] || "Pekan 1 (Round Robin)";
    isCompetitionDropdownOpen = false;
    competitionSearch = "";
  }

  // Date and Time Inputs State
  const now = new Date();
  const defaultDateStr = now.toISOString().split("T")[0];
  let matchDateOnly = defaultDateStr;
  let matchTime = "09:00";
  let matchWeek = 1;
  let matchNumber = 1;

  function advanceKickoffTime(minutes: number) {
    if (!matchTime) {
      matchTime = "09:00";
      return;
    }
    const [h, m] = matchTime.split(":").map(Number);
    const totalMins = h * 60 + m + minutes;
    const nextH = Math.floor(totalMins / 60) % 24;
    const nextM = totalMins % 60;
    matchTime = `${nextH.toString().padStart(2, "0")}:${nextM.toString().padStart(2, "0")}`;
  }

  function setQuickDate(offsetDays: number) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    matchDateOnly = d.toISOString().split("T")[0];
  }

  function setQuickWeekend(isSunday: boolean = false) {
    const d = new Date();
    const currentDay = d.getDay(); // 0 = Sun, 6 = Sat
    let daysUntil = (isSunday ? 7 : 6) - currentDay;
    if (daysUntil <= 0) daysUntil += 7;
    d.setDate(d.getDate() + daysUntil);
    matchDateOnly = d.toISOString().split("T")[0];
  }

  // Available Teams from database
  const defaultTeams: Team[] = [
    { id: "team-1", academyId: "acad-1", name: "Vamos Academy U-16", ageCategory: "U16", headCoach: "Coach Aryanto", coachLicense: "Level 2 AFC", logoUrl: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80" },
    { id: "team-2", academyId: "acad-2", name: "Black Steel Young U-16", ageCategory: "U16", headCoach: "Coach Yohan", coachLicense: "Level 2 AFC", logoUrl: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80" },
    { id: "team-3", academyId: "acad-3", name: "Bintang Timur U-16", ageCategory: "U16", headCoach: "Coach Dimas", coachLicense: "Level 1 AFC", logoUrl: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150&auto=format&fit=crop&q=80" },
    { id: "team-4", academyId: "acad-4", name: "Cosmo Junior U-16", ageCategory: "U16", headCoach: "Coach Ricky", coachLicense: "Level 1 AFC", logoUrl: "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=150&auto=format&fit=crop&q=80" },
  ];

  $: allTeams = $teamsStore.length > 0 ? $teamsStore : defaultTeams;

  // Filter teams by enrolled competition or age category
  $: activeTeamOptions = (() => {
    if (selectedCompetition && selectedCompetition.enrolledTeamIds && selectedCompetition.enrolledTeamIds.length > 0) {
      const enrolled = allTeams.filter(t => selectedCompetition?.enrolledTeamIds.includes(t.id));
      if (enrolled.length >= 2) return enrolled;
    }
    const byCategory = allTeams.filter(t => !ageCategory || t.ageCategory === ageCategory);
    return byCategory.length >= 2 ? byCategory : allTeams;
  })();

  // Searchable Home & Away Dropdown State
  let homeTeamSearch = "";
  let isHomeDropdownOpen = false;
  let selectedHomeTeamId = "";

  let awayTeamSearch = "";
  let isAwayDropdownOpen = false;
  let selectedAwayTeamId = "";

  $: {
    if (!selectedHomeTeamId && activeTeamOptions.length > 0) {
      selectedHomeTeamId = activeTeamOptions[0].id;
    }
    if (!selectedAwayTeamId && activeTeamOptions.length > 1) {
      selectedAwayTeamId = activeTeamOptions[1].id;
    }
  }

  $: selectedHomeTeam = allTeams.find(t => t.id === selectedHomeTeamId) || activeTeamOptions[0];
  $: selectedAwayTeam = allTeams.find(t => t.id === selectedAwayTeamId) || activeTeamOptions[1];

  $: filteredHomeTeams = activeTeamOptions.filter(t => {
    if (!homeTeamSearch.trim()) return true;
    const q = homeTeamSearch.toLowerCase();
    return t.name.toLowerCase().includes(q) || (t.ageCategory && t.ageCategory.toLowerCase().includes(q));
  });

  $: filteredAwayTeams = activeTeamOptions.filter(t => {
    if (!awayTeamSearch.trim()) return true;
    const q = awayTeamSearch.toLowerCase();
    return t.name.toLowerCase().includes(q) || (t.ageCategory && t.ageCategory.toLowerCase().includes(q));
  });

  function selectHomeTeam(t: Team) {
    selectedHomeTeamId = t.id;
    isHomeDropdownOpen = false;
    homeTeamSearch = "";
  }

  function selectAwayTeam(t: Team) {
    selectedAwayTeamId = t.id;
    isAwayDropdownOpen = false;
    awayTeamSearch = "";
  }

  function swapTeams() {
    const temp = selectedHomeTeamId;
    selectedHomeTeamId = selectedAwayTeamId;
    selectedAwayTeamId = temp;
  }

  // Combined full datetime (YYYY-MM-DD HH:mm)
  $: fullMatchDate = `${matchDateOnly} ${matchTime}`;
  $: activeVenue = isCustomVenue && customVenueInput.trim() ? customVenueInput.trim() : venue;
  $: activeGroupName = isCustomPhase && customPhaseInput.trim() ? customPhaseInput.trim() : groupName;

  // Real-Time Conflict Detection
  interface ScheduleWarning {
    type: "info" | "warning" | "alert";
    message: string;
  }

  $: scheduleWarnings = (() => {
    const warnings: ScheduleWarning[] = [];
    if (!selectedHomeTeamId || !selectedAwayTeamId || !matchDateOnly || !matchTime) return warnings;

    if (selectedHomeTeamId === selectedAwayTeamId) {
      warnings.push({
        type: "alert",
        message: "Tim Home dan Tim Away tidak boleh sama!"
      });
      return warnings;
    }

    const homeTeam = allTeams.find(t => t.id === selectedHomeTeamId);
    const awayTeam = allTeams.find(t => t.id === selectedAwayTeamId);
    const [currentHour, currentMin] = matchTime.split(":").map(Number);
    const currentTotalMins = currentHour * 60 + currentMin;

    // Check same-day matches for Home Team
    const homeExistingMatches = $matchesStore.filter(m => {
      const isSameDate = m.matchDate.startsWith(matchDateOnly);
      const isSameTeam = m.homeTeam.id === selectedHomeTeamId || m.awayTeam.id === selectedHomeTeamId;
      return isSameDate && isSameTeam;
    });

    homeExistingMatches.forEach(m => {
      const mTime = m.matchDate.split(" ")[1] || "00:00";
      const [mHour, mMin] = mTime.split(":").map(Number);
      const mTotalMins = mHour * 60 + mMin;
      const diffMins = Math.abs(currentTotalMins - mTotalMins);
      const diffHours = Math.floor(diffMins / 60);
      const remMins = diffMins % 60;

      if (diffMins === 0) {
        warnings.push({
          type: "alert",
          message: `⚠️ Bentrok Waktu: Tim "${homeTeam?.name}" sudah memiliki partai di jam yang sama (${mTime})!`
        });
      } else if (diffMins < 120) {
        warnings.push({
          type: "warning",
          message: `⚠️ Jeda Istirahat: Tim "${homeTeam?.name}" bermain pada jam ${mTime} (Jeda ${diffHours} jam ${remMins} mnt). Standar turnamen disarankan minimal 2 jam.`
        });
      }
    });

    // Check same-day matches for Away Team
    const awayExistingMatches = $matchesStore.filter(m => {
      const isSameDate = m.matchDate.startsWith(matchDateOnly);
      const isSameTeam = m.homeTeam.id === selectedAwayTeamId || m.awayTeam.id === selectedAwayTeamId;
      return isSameDate && isSameTeam;
    });

    awayExistingMatches.forEach(m => {
      const mTime = m.matchDate.split(" ")[1] || "00:00";
      const [mHour, mMin] = mTime.split(":").map(Number);
      const mTotalMins = mHour * 60 + mMin;
      const diffMins = Math.abs(currentTotalMins - mTotalMins);
      const diffHours = Math.floor(diffMins / 60);
      const remMins = diffMins % 60;

      if (diffMins === 0) {
        warnings.push({
          type: "alert",
          message: `⚠️ Bentrok Waktu: Tim "${awayTeam?.name}" sudah memiliki partai di jam yang sama (${mTime})!`
        });
      } else if (diffMins < 120) {
        warnings.push({
          type: "warning",
          message: `⚠️ Jeda Istirahat: Tim "${awayTeam?.name}" bermain pada jam ${mTime} (Jeda ${diffHours} jam ${remMins} mnt). Disarankan minimal 2 jam.`
        });
      }
    });

    // Check Venue Slot Overlap
    const venueConflict = $matchesStore.find(m => {
      const isSameDate = m.matchDate.startsWith(matchDateOnly);
      const isSameVenue = m.venue.trim().toLowerCase() === activeVenue.trim().toLowerCase();
      const mTime = m.matchDate.split(" ")[1] || "";
      return isSameDate && isSameVenue && mTime === matchTime;
    });

    if (venueConflict) {
      warnings.push({
        type: "warning",
        message: `⚠️ Slot Lapangan Terisi: "${activeVenue}" pada ${matchTime} sudah terdaftar partai lain (${venueConflict.homeTeam.name} vs ${venueConflict.awayTeam.name}).`
      });
    }

    return warnings;
  })();

  async function saveMatchEntry(): Promise<boolean> {
    const homeTeam = allTeams.find(t => t.id === selectedHomeTeamId);
    const awayTeam = allTeams.find(t => t.id === selectedAwayTeamId);

    if (!homeTeam || !awayTeam || homeTeam.id === awayTeam.id) {
      alert("Harap pilih Tim Home dan Tim Away yang berbeda!");
      return false;
    }

    const newMatch: Match = {
      id: "m-" + Date.now(),
      competitionTitle,
      ageCategory,
      homeTeam,
      awayTeam,
      homeScore: 0,
      awayScore: 0,
      matchDate: fullMatchDate,
      venue: activeVenue,
      groupName: activeGroupName ? `${activeGroupName} (Partai #${matchNumber})` : `Partai #${matchNumber}`,
      status: "SCHEDULED",
      events: [],
    };

    // 1. Update Frontend Store
    matchesStore.update(list => [newMatch, ...list]);

    // If in localStorage deletedIds, un-delete it
    if (typeof localStorage !== "undefined") {
      try {
        const deletedIds: string[] = JSON.parse(localStorage.getItem("futsal_deleted_matches") || "[]");
        const filtered = deletedIds.filter(id => id !== newMatch.id);
        localStorage.setItem("futsal_deleted_matches", JSON.stringify(filtered));
      } catch {}
    }

    // 2. Persist to Backend API
    try {
      await apiFetch(`${API_BASE}/matches`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: newMatch.id,
          competitionId: selectedCompetition?.id || "comp-1",
          homeTeamId: homeTeam.id,
          awayTeamId: awayTeam.id,
          matchDate: fullMatchDate,
          venue: activeVenue,
          groupName: newMatch.groupName,
          matchWeek: Number(matchWeek),
        }),
      });
    } catch (err) {
      console.warn("Offline API mode:", err);
    }

    return true;
  }

  async function handleSaveAndClose() {
    const success = await saveMatchEntry();
    if (success) {
      onClose();
    }
  }

  async function handleSaveAndAddNext() {
    const success = await saveMatchEntry();
    if (!success) return;

    matchNumber += 1;
    advanceKickoffTime(45);

    if (activeTeamOptions.length > 2) {
      const homeIdx = activeTeamOptions.findIndex(t => t.id === selectedHomeTeamId);
      const nextHomeIdx = (homeIdx + 2) % activeTeamOptions.length;
      const nextAwayIdx = (nextHomeIdx + 1) % activeTeamOptions.length;
      selectedHomeTeamId = activeTeamOptions[nextHomeIdx].id;
      selectedAwayTeamId = activeTeamOptions[nextAwayIdx].id;
    }
  }
</script>

<!-- Outer Backdrop Overlay -->
<div class="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
  
  <!-- Main Modal Card Dialog -->
  <div class="w-full max-w-4xl bg-navy-950/95 border border-brand-500/30 rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8),0_0_50px_rgba(20,184,166,0.12)] flex flex-col max-h-[92vh] overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
    
    <!-- Fixed Header -->
    <header class="px-6 py-4 border-b border-brand-500/20 bg-gradient-to-r from-navy-900/90 via-navy-950/90 to-navy-900/90 flex items-center justify-between shrink-0">
      <div class="flex items-center space-x-3.5">
        <div class="w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-400 to-teal-600 text-navy-950 font-black flex items-center justify-center text-lg shadow-lg shadow-brand-500/25">
          ⚽
        </div>
        <div>
          <div class="flex items-center space-x-2">
            <h2 class="text-base sm:text-lg font-bold text-white font-heading tracking-tight">
              Input Jadwal Pertandingan Baru
            </h2>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-500/15 text-brand-300 border border-brand-500/30 font-mono">
              CRUD JADWAL
            </span>
          </div>
          <p class="text-xs text-teal-200/60 mt-0.5">
            Susun partai liga & turnamen, konfigurasi kick-off, rotasi lapangan dan deteksi bentrok otomatis
          </p>
        </div>
      </div>

      <button 
        type="button" 
        on:click={onClose} 
        aria-label="Tutup Modal"
        class="w-8 h-8 rounded-full bg-navy-900 border border-brand-500/20 hover:border-brand-400/50 hover:bg-brand-500/20 text-teal-300/70 hover:text-white flex items-center justify-center text-sm transition font-bold"
      >
        ✕
      </button>
    </header>

    <!-- Scrollable Modal Body Form -->
    <form on:submit|preventDefault={handleSaveAndClose} class="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-7 space-y-6">
      
      <!-- 1. Turnamen / Kompetisi Selector Card -->
      <div class="bg-navy-900/60 rounded-2xl p-4 border border-brand-500/20 shadow-inner relative space-y-2">
        <div class="flex items-center justify-between">
          <label class="text-xs font-bold text-teal-200 flex items-center space-x-2">
            <span class="text-brand-300">🏆</span>
            <span>Kompetisi & Kategori Usia Target</span>
          </label>
          <span class="text-[11px] font-mono text-brand-300/80">
            {$competitionsStore.length} Kompetisi Terdaftar
          </span>
        </div>

        <div class="relative">
          <button 
            type="button" 
            on:click={() => isCompetitionDropdownOpen = !isCompetitionDropdownOpen}
            class="w-full bg-navy-950/90 border border-brand-500/30 hover:border-brand-400 rounded-xl px-4 py-2.5 text-left flex items-center justify-between transition group shadow-sm"
          >
            <div class="flex items-center space-x-3 min-w-0">
              <div class="w-7 h-7 rounded-lg bg-brand-500/20 text-brand-300 flex items-center justify-center font-bold text-xs border border-brand-500/30 shrink-0">
                🏆
              </div>
              <div class="min-w-0 truncate">
                <span class="font-bold text-sm text-white group-hover:text-brand-200 transition truncate block">
                  {competitionTitle}
                </span>
                <span class="text-[11px] text-teal-300/60 flex items-center space-x-2 mt-0.5">
                  <span class="font-mono text-teal-300 font-bold bg-navy-900 px-1.5 py-0.2 rounded border border-brand-500/20">KU: {ageCategory}</span>
                  <span>•</span>
                  <span>Musim {selectedCompetition?.season || '2026'}</span>
                  <span>•</span>
                  <span>Format: {selectedCompetition?.format || 'LEAGUE'}</span>
                </span>
              </div>
            </div>
            <div class="flex items-center space-x-2 shrink-0 pl-2">
              <span class="text-xs text-brand-300 font-semibold hidden sm:inline">Ubah</span>
              <span class="text-xs text-teal-300/60">{isCompetitionDropdownOpen ? '▲' : '▼'}</span>
            </div>
          </button>

          <!-- Dropdown List with Search -->
          {#if isCompetitionDropdownOpen}
            <div class="absolute z-40 left-0 right-0 top-full mt-2 bg-navy-950 border border-brand-400/40 rounded-2xl p-2.5 shadow-2xl backdrop-blur-2xl space-y-2">
              <div class="relative">
                <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-teal-400/60 text-xs">🔍</span>
                <input 
                  type="text" 
                  bind:value={competitionSearch}
                  placeholder="Cari nama kompetisi, musim, atau KU..."
                  class="w-full bg-navy-900 border border-brand-500/30 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-teal-300/40 focus:outline-none focus:border-brand-400"
                  autoFocus
                />
              </div>

              <div class="max-h-48 overflow-y-auto custom-scrollbar space-y-1">
                {#if filteredCompetitions.length === 0}
                  <div class="p-3 text-center text-teal-300/50 text-xs">Tidak ada kompetisi ditemukan.</div>
                {/if}
                {#each filteredCompetitions as comp}
                  <button 
                    type="button" 
                    on:click={() => selectCompetition(comp)}
                    class="w-full text-left p-2.5 rounded-xl transition flex items-center justify-between group/item {selectedCompetition?.id === comp.id ? 'bg-brand-500/20 border border-brand-400/40 text-white' : 'hover:bg-brand-500/10 text-slate-200'}"
                  >
                    <div class="min-w-0">
                      <div class="font-bold text-xs group-hover/item:text-brand-300 transition truncate">
                        {comp.title}
                      </div>
                      <div class="text-[10px] text-teal-300/60 flex items-center space-x-2 mt-0.5">
                        <span>Musim {comp.season || '2026'}</span>
                        <span>•</span>
                        <span class="font-mono text-teal-300 font-bold">{comp.ageCategory || 'U16'}</span>
                        <span>•</span>
                        <span>{comp.venue || 'Venue Umum'}</span>
                      </div>
                    </div>
                    {#if selectedCompetition?.id === comp.id}
                      <span class="text-brand-300 font-bold text-xs ml-2">✓ Terpilih</span>
                    {/if}
                  </button>
                {/each}
              </div>
            </div>
          {/if}
        </div>
      </div>

      <!-- 2. Matchup Arena Card (Home vs Away with Glowing VS & Swap Button) -->
      <div class="bg-gradient-to-b from-navy-900/80 to-navy-950/90 rounded-2xl p-4 sm:p-5 border border-brand-500/25 shadow-lg space-y-4">
        
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-2">
            <span class="text-brand-400 font-black text-xs">⚔️</span>
            <span class="text-xs font-bold text-white tracking-wide uppercase">Arena Pasangan Pertandingan</span>
          </div>
          <span class="text-[11px] text-teal-200/70">
            Tersedia: <strong class="text-brand-300 font-mono">{activeTeamOptions.length} Tim</strong> ({ageCategory})
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-11 gap-3 sm:gap-4 items-center">
          
          <!-- HOME TEAM CARD (5 cols) -->
          <div class="md:col-span-5 bg-navy-950/90 rounded-2xl p-4 border border-brand-500/30 relative flex flex-col justify-between space-y-3 group hover:border-brand-400/60 transition shadow-inner">
            <div class="flex items-center justify-between">
              <span class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-brand-500/20 text-brand-300 border border-brand-400/30 flex items-center space-x-1">
                <span>🏠</span>
                <span>TUAN RUMAH (HOME)</span>
              </span>
              <span class="text-[10px] text-teal-300/50 font-mono">Slot A</span>
            </div>

            <!-- Team Identity Showcase -->
            <div class="flex items-center space-x-3.5 py-1">
              <img 
                src={selectedHomeTeam?.logoUrl} 
                alt="Logo Home" 
                class="w-14 h-14 rounded-2xl object-contain bg-navy-900 border border-brand-500/30 p-1.5 shrink-0 shadow-md group-hover:scale-105 transition duration-200"
              />
              <div class="min-w-0">
                <h4 class="font-black text-sm sm:text-base text-white truncate group-hover:text-brand-200 transition">
                  {selectedHomeTeam?.name || 'Pilih Tim Tuan Rumah'}
                </h4>
                <p class="text-[11px] text-teal-300/60 truncate mt-0.5">
                  {selectedHomeTeam?.headCoach ? `Pelatih: ${selectedHomeTeam.headCoach}` : `Kategori: ${selectedHomeTeam?.ageCategory || ageCategory}`}
                </p>
              </div>
            </div>

            <!-- Home Team Select Trigger -->
            <div class="relative">
              <button 
                type="button" 
                on:click={() => { isHomeDropdownOpen = !isHomeDropdownOpen; isAwayDropdownOpen = false; }}
                class="w-full bg-navy-900 hover:bg-brand-500/10 border border-brand-500/30 hover:border-brand-400 rounded-xl px-3 py-2 text-left flex items-center justify-between text-xs text-slate-200 transition"
              >
                <span class="truncate font-semibold">Ganti Tim Home...</span>
                <span class="text-teal-300/60 text-xs ml-2">{isHomeDropdownOpen ? '▲' : '▼'}</span>
              </button>

              <!-- Home Dropdown Menu -->
              {#if isHomeDropdownOpen}
                <div class="absolute z-40 left-0 right-0 top-full mt-2 bg-navy-950 border border-brand-400/50 rounded-2xl p-2.5 shadow-2xl backdrop-blur-2xl space-y-2">
                  <div class="relative">
                    <span class="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-teal-400/60 text-xs">🔍</span>
                    <input 
                      type="text" 
                      bind:value={homeTeamSearch}
                      placeholder="Ketik nama tim home..."
                      class="w-full bg-navy-900 border border-brand-500/30 rounded-lg pl-7 pr-2.5 py-1.5 text-xs text-white placeholder-teal-300/40 focus:outline-none focus:border-brand-400"
                      autoFocus
                    />
                  </div>
                  <div class="max-h-48 overflow-y-auto custom-scrollbar space-y-1">
                    {#if filteredHomeTeams.length === 0}
                      <div class="p-2 text-center text-teal-300/50 text-xs">Tidak ada tim ditemukan</div>
                    {/if}
                    {#each filteredHomeTeams as t}
                      <button 
                        type="button" 
                        on:click={() => selectHomeTeam(t)}
                        class="w-full text-left p-2 rounded-xl transition flex items-center justify-between {selectedHomeTeamId === t.id ? 'bg-brand-500/20 text-brand-300 font-bold border border-brand-500/30' : 'hover:bg-brand-500/10 text-slate-200'}"
                      >
                        <div class="flex items-center space-x-2.5 min-w-0">
                          <img src={t.logoUrl} alt={t.name} class="w-6 h-6 rounded-md object-contain bg-navy-900 p-0.5 shrink-0" />
                          <span class="text-xs truncate">{t.name}</span>
                        </div>
                        <span class="text-[10px] text-teal-300/70 font-mono shrink-0 ml-2">{t.ageCategory}</span>
                      </button>
                    {/each}
                  </div>
                </div>
              {/if}
            </div>
          </div>

          <!-- CENTER VS ARENA & SWAP (1 col) -->
          <div class="md:col-span-1 flex flex-row md:flex-col items-center justify-center gap-2 py-1">
            <div class="w-10 h-10 rounded-full bg-gradient-to-br from-brand-400 to-teal-600 text-navy-950 font-black text-xs flex items-center justify-center shadow-lg shadow-brand-500/30 shrink-0">
              VS
            </div>
            <button 
              type="button" 
              on:click={swapTeams}
              title="Tukar Tim Tuan Rumah (Home) & Tamu (Away)"
              class="px-2.5 py-1 rounded-full bg-navy-900 border border-brand-500/30 hover:border-brand-300 hover:bg-brand-500/20 text-brand-300 text-[10px] font-bold flex items-center space-x-1 transition shadow-sm"
            >
              <span>⇄</span>
              <span class="hidden md:inline text-[9px]">Tukar</span>
            </button>
          </div>

          <!-- AWAY TEAM CARD (5 cols) -->
          <div class="md:col-span-5 bg-navy-950/90 rounded-2xl p-4 border border-teal-500/30 relative flex flex-col justify-between space-y-3 group hover:border-teal-400/60 transition shadow-inner">
            <div class="flex items-center justify-between">
              <span class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-teal-500/20 text-teal-300 border border-teal-400/30 flex items-center space-x-1">
                <span>✈️</span>
                <span>TIM TAMU (AWAY)</span>
              </span>
              <span class="text-[10px] text-teal-300/50 font-mono">Slot B</span>
            </div>

            <!-- Team Identity Showcase -->
            <div class="flex items-center space-x-3.5 py-1">
              <img 
                src={selectedAwayTeam?.logoUrl} 
                alt="Logo Away" 
                class="w-14 h-14 rounded-2xl object-contain bg-navy-900 border border-teal-500/30 p-1.5 shrink-0 shadow-md group-hover:scale-105 transition duration-200"
              />
              <div class="min-w-0">
                <h4 class="font-black text-sm sm:text-base text-white truncate group-hover:text-teal-200 transition">
                  {selectedAwayTeam?.name || 'Pilih Tim Tamu'}
                </h4>
                <p class="text-[11px] text-teal-300/60 truncate mt-0.5">
                  {selectedAwayTeam?.headCoach ? `Pelatih: ${selectedAwayTeam.headCoach}` : `Kategori: ${selectedAwayTeam?.ageCategory || ageCategory}`}
                </p>
              </div>
            </div>

            <!-- Away Team Select Trigger -->
            <div class="relative">
              <button 
                type="button" 
                on:click={() => { isAwayDropdownOpen = !isAwayDropdownOpen; isHomeDropdownOpen = false; }}
                class="w-full bg-navy-900 hover:bg-teal-500/10 border border-teal-500/30 hover:border-teal-400 rounded-xl px-3 py-2 text-left flex items-center justify-between text-xs text-slate-200 transition"
              >
                <span class="truncate font-semibold">Ganti Tim Away...</span>
                <span class="text-teal-300/60 text-xs ml-2">{isAwayDropdownOpen ? '▲' : '▼'}</span>
              </button>

              <!-- Away Dropdown Menu -->
              {#if isAwayDropdownOpen}
                <div class="absolute z-40 left-0 right-0 top-full mt-2 bg-navy-950 border border-teal-400/50 rounded-2xl p-2.5 shadow-2xl backdrop-blur-2xl space-y-2">
                  <div class="relative">
                    <span class="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-teal-400/60 text-xs">🔍</span>
                    <input 
                      type="text" 
                      bind:value={awayTeamSearch}
                      placeholder="Ketik nama tim away..."
                      class="w-full bg-navy-900 border border-teal-500/30 rounded-lg pl-7 pr-2.5 py-1.5 text-xs text-white placeholder-teal-300/40 focus:outline-none focus:border-teal-400"
                      autoFocus
                    />
                  </div>
                  <div class="max-h-48 overflow-y-auto custom-scrollbar space-y-1">
                    {#if filteredAwayTeams.length === 0}
                      <div class="p-2 text-center text-teal-300/50 text-xs">Tidak ada tim ditemukan</div>
                    {/if}
                    {#each filteredAwayTeams as t}
                      <button 
                        type="button" 
                        on:click={() => selectAwayTeam(t)}
                        class="w-full text-left p-2 rounded-xl transition flex items-center justify-between {selectedAwayTeamId === t.id ? 'bg-teal-500/20 text-teal-300 font-bold border border-teal-500/30' : 'hover:bg-teal-500/10 text-slate-200'}"
                      >
                        <div class="flex items-center space-x-2.5 min-w-0">
                          <img src={t.logoUrl} alt={t.name} class="w-6 h-6 rounded-md object-contain bg-navy-900 p-0.5 shrink-0" />
                          <span class="text-xs truncate">{t.name}</span>
                        </div>
                        <span class="text-[10px] text-teal-300/70 font-mono shrink-0 ml-2">{t.ageCategory}</span>
                      </button>
                    {/each}
                  </div>
                </div>
              {/if}
            </div>
          </div>

        </div>
      </div>

      <!-- 3. Jadwal Tanggal, Waktu Kick-Off & Pekan Grid -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        <!-- Tanggal Main Column -->
        <div class="bg-navy-900/60 rounded-2xl p-4 border border-brand-500/20 space-y-2.5">
          <label class="text-xs font-bold text-teal-200 flex items-center justify-between">
            <span class="flex items-center space-x-1.5">
              <span>📅</span>
              <span>Tanggal Pertandingan *</span>
            </span>
          </label>

          <input 
            type="date" 
            bind:value={matchDateOnly} 
            required 
            class="custom-datetime-input w-full bg-navy-950 border border-brand-400/40 rounded-xl px-3.5 py-2.5 text-white font-mono font-bold focus:outline-none focus:border-brand-400 cursor-pointer shadow-inner text-xs"
          />

          <!-- Quick Date Presets -->
          <div class="flex flex-wrap gap-1.5 pt-1">
            <button 
              type="button" 
              on:click={() => setQuickDate(0)}
              class="px-2 py-1 rounded-lg bg-navy-950 hover:bg-brand-500/20 border border-brand-500/20 text-[10px] font-semibold text-teal-300 transition"
            >
              Hari Ini
            </button>
            <button 
              type="button" 
              on:click={() => setQuickDate(1)}
              class="px-2 py-1 rounded-lg bg-navy-950 hover:bg-brand-500/20 border border-brand-500/20 text-[10px] font-semibold text-teal-300 transition"
            >
              Besok
            </button>
            <button 
              type="button" 
              on:click={() => setQuickWeekend(false)}
              class="px-2 py-1 rounded-lg bg-navy-950 hover:bg-brand-500/20 border border-brand-500/20 text-[10px] font-semibold text-brand-300 transition"
            >
              Sabtu
            </button>
            <button 
              type="button" 
              on:click={() => setQuickWeekend(true)}
              class="px-2 py-1 rounded-lg bg-navy-950 hover:bg-brand-500/20 border border-brand-500/20 text-[10px] font-semibold text-brand-300 transition"
            >
              Minggu
            </button>
          </div>
        </div>

        <!-- Jam Kick-Off Column -->
        <div class="bg-navy-900/60 rounded-2xl p-4 border border-brand-500/20 space-y-2.5">
          <label class="text-xs font-bold text-teal-200 flex items-center justify-between">
            <span class="flex items-center space-x-1.5">
              <span>⏰</span>
              <span>Waktu Kick-Off *</span>
            </span>
            <span class="text-[10px] text-brand-300 font-mono">WITA / WIB</span>
          </label>

          <input 
            type="time" 
            bind:value={matchTime} 
            required 
            class="custom-datetime-input w-full bg-navy-950 border border-brand-400/40 rounded-xl px-3.5 py-2.5 text-brand-300 font-mono font-bold focus:outline-none focus:border-brand-400 cursor-pointer shadow-inner text-xs"
          />

          <!-- Quick Increment Buttons -->
          <div class="flex items-center space-x-1.5 pt-1">
            {#each [15, 30, 45, 60] as step}
              <button 
                type="button" 
                on:click={() => advanceKickoffTime(step)}
                class="flex-1 py-1 rounded-lg bg-navy-950 hover:bg-brand-500/25 border border-brand-500/20 text-[10px] font-bold text-teal-200 transition text-center"
              >
                +{step}m
              </button>
            {/each}
          </div>
        </div>

        <!-- Pekan & Nomor Match Column -->
        <div class="bg-navy-900/60 rounded-2xl p-4 border border-brand-500/20 space-y-2.5">
          <label class="text-xs font-bold text-teal-200 flex items-center justify-between">
            <span class="flex items-center space-x-1.5">
              <span>🏷️</span>
              <span>Pekan & Urutan Match</span>
            </span>
          </label>

          <div class="flex items-center space-x-2">
            <div class="relative flex-1">
              <span class="absolute left-3 top-2.5 text-teal-400/60 text-xs font-bold">Pekan</span>
              <input 
                type="number" 
                bind:value={matchWeek} 
                min="1" 
                max="50"
                class="w-full bg-navy-950 border border-brand-400/40 rounded-xl pl-16 pr-3 py-2.5 text-white font-mono font-bold focus:outline-none focus:border-brand-400 text-xs"
              />
            </div>
            <div class="px-3 py-2.5 rounded-xl bg-navy-950 border border-brand-500/20 text-brand-300 font-mono font-bold text-xs shrink-0">
              Partai #{matchNumber}
            </div>
          </div>

          <p class="text-[10px] text-teal-300/50 pt-1">
            Partai akan bertambah otomatis saat opsi Simpan & Lanjut dipilih.
          </p>
        </div>

      </div>

      <!-- 4. Venue & Lapangan + Fase/Babak Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        <!-- Venue & Lapangan Card -->
        <div class="bg-navy-900/60 rounded-2xl p-4 border border-brand-500/20 space-y-2.5">
          <div class="flex items-center justify-between">
            <label class="text-xs font-bold text-teal-200 flex items-center space-x-1.5">
              <span>🏟️</span>
              <span>Venue & Lapangan *</span>
            </label>
            <button 
              type="button" 
              on:click={() => isCustomVenue = !isCustomVenue}
              class="text-[11px] text-brand-300 hover:text-brand-200 font-medium transition"
            >
              {isCustomVenue ? 'Pilih Database ▾' : '+ Ketik Manual'}
            </button>
          </div>

          {#if isCustomVenue}
            <input 
              type="text" 
              bind:value={customVenueInput} 
              placeholder="Ketik nama venue / GOR baru..."
              class="w-full bg-navy-950 border border-brand-400/40 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-brand-400"
            />
          {:else}
            <select 
              bind:value={venue}
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-medium focus:outline-none focus:border-brand-400 cursor-pointer text-xs"
            >
              {#each $venuesStore as v}
                {#if v.pitches && v.pitches.length > 0}
                  {#each v.pitches as p}
                    <option value={`${v.name} - ${p.name}`}>{v.name} - {p.name} ({p.length}×{p.width}m • {p.surfaceType})</option>
                  {/each}
                {:else if v.pitchNames && v.pitchNames.length > 0}
                  {#each v.pitchNames as p}
                    <option value={`${v.name} - ${p}`}>{v.name} - {p} ({v.city})</option>
                  {/each}
                {:else}
                  <option value={`${v.name} - Lapangan 1`}>{v.name} - Lapangan 1 ({v.city})</option>
                {/if}
              {/each}
              {#each dbVenueNames.filter(n => !$venuesStore.some(v => n.startsWith(v.name))) as vName}
                <option value={vName}>{vName}</option>
              {/each}
            </select>
          {/if}

          <!-- Quick Pitches Contextual to Selected Venue -->
          <div class="flex flex-wrap items-center gap-1.5 pt-1">
            <span class="text-[10px] text-teal-300/50 mr-1">Pilih Lapangan:</span>
            {#each (($venuesStore.find(v => venue && venue.startsWith(v.name))?.pitches?.map(p => ({ name: p.name, desc: `${p.length}×${p.width}m` }))) || ($venuesStore.find(v => venue && venue.startsWith(v.name))?.pitchNames?.map(pn => ({ name: pn, desc: '' }))) || [{ name: "Lapangan 1", desc: "" }, { name: "Lapangan 2", desc: "" }, { name: "Lap. Utama", desc: "" }]) as pBtn}
              <button 
                type="button" 
                on:click={() => {
                  const baseVenue = venue.split(" - ")[0] || venue;
                  venue = `${baseVenue} - ${pBtn.name}`;
                  isCustomVenue = false;
                }}
                class="px-2 py-0.5 rounded-md bg-navy-950 hover:bg-brand-500/20 text-[10px] text-teal-300/80 hover:text-white border border-brand-500/20 transition {venue.includes(pBtn.name) ? 'border-brand-400 text-brand-300 bg-brand-500/15' : ''}"
              >
                {pBtn.name}{pBtn.desc ? ` (${pBtn.desc})` : ''}
              </button>
            {/each}
          </div>
        </div>

        <!-- Fase / Babak Card -->
        <div class="bg-navy-900/60 rounded-2xl p-4 border border-brand-500/20 space-y-2.5">
          <div class="flex items-center justify-between">
            <label class="text-xs font-bold text-teal-200 flex items-center space-x-1.5">
              <span>🏅</span>
              <span>Fase / Babak / Grup *</span>
            </label>
            <button 
              type="button" 
              on:click={() => isCustomPhase = !isCustomPhase}
              class="text-[11px] text-brand-300 hover:text-brand-200 font-medium transition"
            >
              {isCustomPhase ? 'Pilih dari Format ▾' : '+ Ketik Manual'}
            </button>
          </div>

          {#if isCustomPhase}
            <input 
              type="text" 
              bind:value={customPhaseInput} 
              placeholder="Contoh: Babak Playoff / Uji Coba Pra-Musim..."
              class="w-full bg-navy-950 border border-brand-400/40 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-brand-400"
            />
          {:else}
            <select 
              bind:value={groupName}
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-medium focus:outline-none focus:border-brand-400 cursor-pointer text-xs"
            >
              {#each phaseOptions as phase}
                <option value={phase}>{phase}</option>
              {/each}
            </select>
          {/if}

          <p class="text-[10px] text-teal-300/50 pt-1">
            Format Turnamen: <strong class="text-teal-200 font-mono">{selectedCompetition?.format || 'LEAGUE'}</strong>
          </p>
        </div>

      </div>

      <!-- Real-Time Conflict Alerts (if any) -->
      {#if scheduleWarnings.length > 0}
        <div class="p-4 rounded-2xl bg-navy-900/90 border border-brand-500/30 space-y-2">
          <div class="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center space-x-1.5">
            <span>⚠️</span>
            <span>Peringatan Jadwal & Rekomendasi Sistem</span>
          </div>
          <div class="space-y-1.5">
            {#each scheduleWarnings as warn}
              <div class="flex items-start space-x-2 text-xs {warn.type === 'alert' ? 'text-rose-300 font-semibold' : warn.type === 'warning' ? 'text-amber-200' : 'text-teal-200'}">
                <span class="shrink-0">{warn.type === 'alert' ? '🚫' : warn.type === 'warning' ? '⚠️' : 'ℹ️'}</span>
                <span>{warn.message}</span>
              </div>
            {/each}
          </div>
        </div>
      {/if}

      <!-- Bottom Spacer for smooth scrolling -->
      <div class="h-2"></div>
    </form>

    <!-- Fixed Footer Actions -->
    <footer class="px-6 py-4 border-t border-brand-500/20 bg-gradient-to-r from-navy-900/90 via-navy-950/90 to-navy-900/90 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
      <button 
        type="button" 
        on:click={onClose} 
        class="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-bold bg-navy-900 text-teal-200/70 border border-white/10 hover:bg-navy-800 hover:text-white transition"
      >
        Batal
      </button>

      <div class="flex items-center gap-3 w-full sm:w-auto justify-end">
        <button 
          type="button" 
          on:click={handleSaveAndAddNext}
          class="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold bg-navy-900 hover:bg-brand-500/20 text-brand-300 border border-brand-500/30 transition flex items-center justify-center space-x-2"
          title="Simpan partai ini dan langsung siapkan form untuk partai berikutnya (+45 menit)"
        >
          <span>💾</span>
          <span>Simpan & Tambah Partai (+45m)</span>
        </button>

        <button 
          type="button"
          on:click={handleSaveAndClose}
          class="flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-brand-500 via-teal-400 to-emerald-400 text-navy-950 shadow-lg shadow-brand-500/25 hover:shadow-brand-500/40 hover:brightness-110 active:scale-95 transition flex items-center justify-center space-x-2"
        >
          <span>✓</span>
          <span>Simpan Jadwal Pertandingan</span>
        </button>
      </div>
    </footer>

  </div>
</div>

<style>
  .custom-datetime-input {
    color-scheme: dark;
  }
  .custom-datetime-input::-webkit-calendar-picker-indicator {
    cursor: pointer;
    filter: invert(0.85) sepia(100%) saturate(600%) hue-rotate(130deg) brightness(1.2);
    opacity: 0.9;
    transition: all 0.2s ease;
  }
  .custom-datetime-input::-webkit-calendar-picker-indicator:hover {
    filter: invert(1) brightness(1.6);
    opacity: 1;
    transform: scale(1.1);
  }
</style>

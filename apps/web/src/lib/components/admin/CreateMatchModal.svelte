<script lang="ts">
  import { matchesStore, teamsStore, competitionsStore, venuesStore } from "../../stores/futsal";
  import type { Match, Team, Competition, Venue } from "../../types";

  export let onClose: () => void = () => {};

  // Competitions & Searchable Selector State
  let competitionSearch = "";
  let isCompetitionDropdownOpen = false;
  let selectedCompetition: Competition | null = $competitionsStore[0] || null;
  let competitionTitle = selectedCompetition ? selectedCompetition.title : "Liga AAFI Paser 2026";
  let ageCategory: Match["ageCategory"] = (selectedCompetition?.ageCategory as Match["ageCategory"]) || "U16";

  // Filtered competitions list for search
  $: filteredCompetitions = $competitionsStore.filter(c => {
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
        "Babak 32 Besar",
        "Babak 16 Besar",
        "Perempat Final (8 Besar)",
        "Semifinal",
        "Perebutan Juara 3",
        "Grand Final"
      ];
    }

    return [
      "Pekan 1 (Round Robin)",
      "Pekan 2 (Round Robin)",
      "Pekan 3 (Round Robin)",
      "Pekan 4 (Round Robin)",
      "Pekan 5 (Round Robin)",
      "Pekan 6 (Round Robin)",
      "Pekan 7 (Round Robin)",
      "Pekan 8 (Round Robin)",
      "Putaran 1",
      "Putaran 2"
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

  // Separated Date and Time Inputs State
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


  // Available Teams from database
  const defaultTeams: Team[] = [
    { id: "team-1", academyId: "acad-1", name: "Vamos Academy U-16", ageCategory: "U16", headCoach: "Coach Aryanto", coachLicense: "Level 2 AFC", logoUrl: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80" },
    { id: "team-2", academyId: "acad-2", name: "Black Steel Young U-16", ageCategory: "U16", headCoach: "Coach Yohan", coachLicense: "Level 2 AFC", logoUrl: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80" },
    { id: "team-3", academyId: "acad-3", name: "Bintang Timur U-16", ageCategory: "U16", headCoach: "Coach Dimas", coachLicense: "Level 1 AFC", logoUrl: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150&auto=format&fit=crop&q=80" },
    { id: "team-4", academyId: "acad-4", name: "Cosmo Junior U-16", ageCategory: "U16", headCoach: "Coach Ricky", coachLicense: "Level 1 AFC", logoUrl: "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=150&auto=format&fit=crop&q=80" },
    { id: "team-5", academyId: "acad-5", name: "Fafage Banua U-16", ageCategory: "U16", headCoach: "Coach Syaifullah", coachLicense: "Level 1 AFC", logoUrl: "https://images.unsplash.com/photo-1560272564-c83b66b1ad12?w=150&auto=format&fit=crop&q=80" },
    { id: "team-6", academyId: "acad-6", name: "Kancil WHW U-16", ageCategory: "U16", headCoach: "Coach Herman", coachLicense: "Level 1 AFC", logoUrl: "https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?w=150&auto=format&fit=crop&q=80" },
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

  // Combined full datetime (YYYY-MM-DD HH:mm)
  $: fullMatchDate = `${matchDateOnly} ${matchTime}`;

  $: activeVenue = isCustomVenue && customVenueInput.trim() ? customVenueInput.trim() : venue;
  $: activeGroupName = isCustomPhase && customPhaseInput.trim() ? customPhaseInput.trim() : groupName;

  // Smart Real-Time Conflict Detection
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
          message: `⚠️ Bentrok: Tim "${homeTeam?.name}" sudah terdaftar main di jam yang sama (${mTime})!`
        });
      } else if (diffMins < 120) {
        warnings.push({
          type: "warning",
          message: `⚠️ Jeda Istirahat Singkat: Tim "${homeTeam?.name}" bermain di jam ${mTime} (Jeda hanya ${diffHours} jam ${remMins} mnt). Disarankan minimal 2 jam.`
        });
      } else {
        warnings.push({
          type: "info",
          message: `ℹ️ Main 2x: Tim "${homeTeam?.name}" memiliki match lain pada jam ${mTime} (Jeda: ${diffHours} jam ${remMins} mnt).`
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
          message: `⚠️ Bentrok: Tim "${awayTeam?.name}" sudah terdaftar main di jam yang sama (${mTime})!`
        });
      } else if (diffMins < 120) {
        warnings.push({
          type: "warning",
          message: `⚠️ Jeda Istirahat Singkat: Tim "${awayTeam?.name}" bermain di jam ${mTime} (Jeda hanya ${diffHours} jam ${remMins} mnt). Disarankan minimal 2 jam.`
        });
      } else {
        warnings.push({
          type: "info",
          message: `ℹ️ Main 2x: Tim "${awayTeam?.name}" memiliki match lain pada jam ${mTime} (Jeda: ${diffHours} jam ${remMins} mnt).`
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
        message: `⚠️ Slot Lapangan: "${activeVenue}" pada pukul ${matchTime} sudah terisi (${venueConflict.homeTeam.name} vs ${venueConflict.awayTeam.name}).`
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
      await fetch("http://localhost:3001/api/matches", {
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

    // Advance match sequence & time (+45 mins)
    matchNumber += 1;
    advanceKickoffTime(45);

    // Swap / advance teams if possible
    if (activeTeamOptions.length > 2) {
      const homeIdx = activeTeamOptions.findIndex(t => t.id === selectedHomeTeamId);
      const nextHomeIdx = (homeIdx + 2) % activeTeamOptions.length;
      const nextAwayIdx = (nextHomeIdx + 1) % activeTeamOptions.length;
      selectedHomeTeamId = activeTeamOptions[nextHomeIdx].id;
      selectedAwayTeamId = activeTeamOptions[nextAwayIdx].id;
    }
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
  <div class="glass-panel max-w-2xl w-full rounded-3xl p-6 sm:p-8 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[94vh] overflow-y-auto custom-scrollbar">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
      <div class="flex items-center space-x-2.5">
        <span class="p-2.5 rounded-2xl bg-brand-500/15 text-brand-300 text-lg border border-brand-500/30">📅</span>
        <div>
          <h3 class="text-base font-bold text-white font-heading">Input Jadwal Pertandingan Manual</h3>
          <p class="text-xs text-teal-200/60">Searchable listbox tim, input tanggal & jam terpisah, dan database venue terpadu</p>
        </div>
      </div>
      <button on:click={onClose} class="w-8 h-8 rounded-full bg-navy-900 border border-brand-500/20 hover:bg-brand-500/20 text-teal-300/80 hover:text-white font-bold flex items-center justify-center text-sm transition">
        ✕
      </button>
    </div>

    <!-- Match Form -->
    <form on:submit|preventDefault={handleSaveAndClose} class="space-y-4 text-xs">
      
      <!-- 1. Searchable Competition Dropdown -->
      <div class="space-y-1.5">
        <label class="font-bold text-teal-200 flex items-center justify-between">
          <span class="flex items-center space-x-1.5">
            <span>🏆 Pilih Kompetisi / Turnamen Terdaftar *</span>
          </span>
          <span class="text-[10px] text-brand-300 font-mono">
            {$competitionsStore.length} Kompetisi di Database
          </span>
        </label>

        <!-- Searchable Select Trigger & Dropdown Menu -->
        <div class="relative">
          <button 
            type="button" 
            on:click={() => isCompetitionDropdownOpen = !isCompetitionDropdownOpen}
            class="w-full bg-navy-900 border border-brand-500/30 hover:border-brand-400/60 rounded-2xl px-4 py-3 text-left flex items-center justify-between text-white transition shadow-inner group"
          >
            <div class="flex items-center space-x-3 min-w-0">
              <span class="w-8 h-8 rounded-xl bg-brand-500/15 text-brand-300 border border-brand-500/30 flex items-center justify-center shrink-0 font-bold">
                🏆
              </span>
              <div class="truncate">
                <div class="font-bold text-white text-xs truncate">
                  {competitionTitle}
                </div>
                <div class="text-[10px] text-teal-300/60 flex items-center space-x-2 mt-0.5">
                  <span>KU: <strong class="text-teal-200">{ageCategory}</strong></span>
                  <span>•</span>
                  <span>Format: <strong class="text-teal-200">{selectedCompetition?.format || 'LEAGUE'}</strong></span>
                </div>
              </div>
            </div>
            <span class="text-teal-300/60 group-hover:text-white text-xs transition">
              {isCompetitionDropdownOpen ? '▲' : '▼'}
            </span>
          </button>

          <!-- Dropdown Menu with Live Search -->
          {#if isCompetitionDropdownOpen}
            <div class="absolute z-30 left-0 right-0 top-full mt-2 bg-navy-950/95 border border-brand-400/40 rounded-2xl p-2.5 shadow-2xl backdrop-blur-xl space-y-2">
              <div class="relative">
                <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-teal-400/60 text-xs">🔍</span>
                <input 
                  type="text" 
                  bind:value={competitionSearch}
                  placeholder="Ketik untuk mencari nama kompetisi, musim, atau KU..."
                  class="w-full bg-navy-900 border border-brand-500/30 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-teal-300/40 focus:outline-none focus:border-brand-400"
                  autoFocus
                />
              </div>

              <div class="max-h-48 overflow-y-auto custom-scrollbar space-y-1">
                {#if filteredCompetitions.length === 0}
                  <div class="p-3 text-center text-teal-300/50 text-[11px]">
                    Kompetisi tidak ditemukan.
                  </div>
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
                        <span>{comp.venue || 'Venue Belum Diisi'}</span>
                      </div>
                    </div>
                    {#if selectedCompetition?.id === comp.id}
                      <span class="text-brand-300 font-bold text-xs">✓</span>
                    {/if}
                  </button>
                {/each}
              </div>
            </div>
          {/if}
        </div>
      </div>

      <!-- 2. Searchable Home Team & Away Team Listboxes -->
      <div class="bg-navy-950/80 p-4 rounded-2xl border border-brand-500/20 space-y-3 shadow-inner">
        <div class="text-[11px] font-bold text-teal-300/80 uppercase tracking-wider flex items-center justify-between">
          <span>⚔️ Pasangan Pertandingan ({activeTeamOptions.length} Tim Tersedia)</span>
          <span class="text-[10px] text-teal-300/60 font-normal">
            Kategori: <strong class="text-brand-300">{ageCategory}</strong>
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          
          <!-- Searchable Home Team Listbox -->
          <div class="space-y-1 relative">
            <label class="font-bold text-brand-300 flex items-center space-x-1">
              <span>🏠 Tim Tuan Rumah (Home) *</span>
            </label>

            <button 
              type="button" 
              on:click={() => { isHomeDropdownOpen = !isHomeDropdownOpen; isAwayDropdownOpen = false; }}
              class="w-full bg-navy-900 border border-brand-400/40 hover:border-brand-400 rounded-xl px-3 py-2 text-left flex items-center justify-between text-white transition shadow-inner group"
            >
              <div class="flex items-center space-x-2 min-w-0">
                <img src={selectedHomeTeam?.logoUrl} alt="Logo" class="w-6 h-6 rounded-lg object-contain bg-navy-950 border border-brand-500/30 shrink-0" />
                <span class="font-bold text-xs truncate">{selectedHomeTeam?.name || 'Pilih Tim Home'}</span>
              </div>
              <span class="text-teal-300/60 text-xs">
                {isHomeDropdownOpen ? '▲' : '▼'}
              </span>
            </button>

            <!-- Search Dropdown Menu Home -->
            {#if isHomeDropdownOpen}
              <div class="absolute z-30 left-0 right-0 top-full mt-1 bg-navy-950/98 border border-brand-400/50 rounded-2xl p-2 shadow-2xl backdrop-blur-xl space-y-1.5">
                <div class="relative">
                  <span class="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-teal-400/60 text-xs">🔍</span>
                  <input 
                    type="text" 
                    bind:value={homeTeamSearch}
                    placeholder="Cari nama tim home..."
                    class="w-full bg-navy-900 border border-brand-500/30 rounded-lg pl-7 pr-2.5 py-1.5 text-xs text-white placeholder-teal-300/40 focus:outline-none focus:border-brand-400"
                    autoFocus
                  />
                </div>

                <div class="max-h-40 overflow-y-auto custom-scrollbar space-y-0.5">
                  {#if filteredHomeTeams.length === 0}
                    <div class="p-2 text-center text-teal-300/50 text-[11px]">Tidak ada tim ditemukan</div>
                  {/if}
                  {#each filteredHomeTeams as t}
                    <button 
                      type="button" 
                      on:click={() => selectHomeTeam(t)}
                      class="w-full text-left p-2 rounded-lg transition flex items-center justify-between {selectedHomeTeamId === t.id ? 'bg-brand-500/20 text-brand-300 font-bold' : 'hover:bg-brand-500/10 text-slate-200'}"
                    >
                      <div class="flex items-center space-x-2 min-w-0">
                        <img src={t.logoUrl} alt={t.name} class="w-5 h-5 rounded-md object-contain bg-navy-950 shrink-0" />
                        <span class="text-xs truncate">{t.name}</span>
                      </div>
                      <span class="text-[10px] text-teal-300/70 font-mono shrink-0 font-normal">{t.ageCategory}</span>
                    </button>
                  {/each}
                </div>
              </div>
            {/if}
          </div>

          <!-- Searchable Away Team Listbox -->
          <div class="space-y-1 relative">
            <label class="font-bold text-teal-300 flex items-center space-x-1">
              <span>✈️ Tim Tamu (Away) *</span>
            </label>

            <button 
              type="button" 
              on:click={() => { isAwayDropdownOpen = !isAwayDropdownOpen; isHomeDropdownOpen = false; }}
              class="w-full bg-navy-900 border border-brand-500/30 hover:border-brand-400 rounded-xl px-3 py-2 text-left flex items-center justify-between text-white transition shadow-inner group"
            >
              <div class="flex items-center space-x-2 min-w-0">
                <img src={selectedAwayTeam?.logoUrl} alt="Logo" class="w-6 h-6 rounded-lg object-contain bg-navy-950 border border-brand-500/30 shrink-0" />
                <span class="font-bold text-xs truncate">{selectedAwayTeam?.name || 'Pilih Tim Away'}</span>
              </div>
              <span class="text-teal-300/60 text-xs">
                {isAwayDropdownOpen ? '▲' : '▼'}
              </span>
            </button>

            <!-- Search Dropdown Menu Away -->
            {#if isAwayDropdownOpen}
              <div class="absolute z-30 left-0 right-0 top-full mt-1 bg-navy-950/98 border border-brand-400/50 rounded-2xl p-2 shadow-2xl backdrop-blur-xl space-y-1.5">
                <div class="relative">
                  <span class="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-teal-400/60 text-xs">🔍</span>
                  <input 
                    type="text" 
                    bind:value={awayTeamSearch}
                    placeholder="Cari nama tim away..."
                    class="w-full bg-navy-900 border border-brand-500/30 rounded-lg pl-7 pr-2.5 py-1.5 text-xs text-white placeholder-teal-300/40 focus:outline-none focus:border-brand-400"
                    autoFocus
                  />
                </div>

                <div class="max-h-40 overflow-y-auto custom-scrollbar space-y-0.5">
                  {#if filteredAwayTeams.length === 0}
                    <div class="p-2 text-center text-teal-300/50 text-[11px]">Tidak ada tim ditemukan</div>
                  {/if}
                  {#each filteredAwayTeams as t}
                    <button 
                      type="button" 
                      on:click={() => selectAwayTeam(t)}
                      class="w-full text-left p-2 rounded-lg transition flex items-center justify-between {selectedAwayTeamId === t.id ? 'bg-brand-500/20 text-brand-300 font-bold' : 'hover:bg-brand-500/10 text-slate-200'}"
                    >
                      <div class="flex items-center space-x-2 min-w-0">
                        <img src={t.logoUrl} alt={t.name} class="w-5 h-5 rounded-md object-contain bg-navy-950 shrink-0" />
                        <span class="text-xs truncate">{t.name}</span>
                      </div>
                      <span class="text-[10px] text-teal-300/70 font-mono shrink-0 font-normal">{t.ageCategory}</span>
                    </button>
                  {/each}
                </div>
              </div>
            {/if}
          </div>

        </div>
      </div>

      <!-- 3. Separated Tanggal Main, Jam Kick-off, & Quick Delay Buttons -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        
        <!-- Tanggal Main -->
        <div class="space-y-1">
          <label class="font-semibold text-teal-200">🗓️ Tanggal Main *</label>
          <div class="relative">
            <input 
              type="date" 
              bind:value={matchDateOnly} 
              required 
              class="custom-datetime-input w-full bg-navy-900 border border-brand-400/40 rounded-xl px-3.5 py-2.5 text-white font-mono font-bold focus:outline-none focus:border-brand-400 cursor-pointer shadow-inner"
            />
          </div>
        </div>

        <!-- Jam Kick-off & Quick Advances -->
        <div class="space-y-1">
          <div class="flex items-center justify-between">
            <label class="font-semibold text-teal-200">⏰ Jam Kick-off *</label>
            <div class="flex items-center space-x-1">
              <button 
                type="button" 
                on:click={() => advanceKickoffTime(15)}
                class="px-1.5 py-0.5 rounded bg-navy-950 hover:bg-brand-500/20 text-[10px] text-teal-300 border border-brand-500/20 transition"
              >
                +15m
              </button>
              <button 
                type="button" 
                on:click={() => advanceKickoffTime(30)}
                class="px-1.5 py-0.5 rounded bg-navy-950 hover:bg-brand-500/20 text-[10px] text-teal-300 border border-brand-500/20 transition"
              >
                +30m
              </button>
              <button 
                type="button" 
                on:click={() => advanceKickoffTime(45)}
                class="px-1.5 py-0.5 rounded bg-navy-950 hover:bg-brand-500/20 text-[10px] text-brand-300 font-bold border border-brand-400/30 transition"
              >
                +45m
              </button>
            </div>
          </div>

          <input 
            type="time" 
            bind:value={matchTime} 
            required 
            class="custom-datetime-input w-full bg-navy-900 border border-brand-400/40 rounded-xl px-3.5 py-2.5 text-brand-300 font-mono font-bold focus:outline-none focus:border-brand-400 cursor-pointer shadow-inner"
          />
        </div>

        <!-- Pekan / Sequence -->
        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Pekan / Nomor Match</label>
          <div class="flex items-center space-x-2">
            <input 
              type="number" 
              bind:value={matchWeek} 
              min="1" 
              max="50"
              class="w-20 bg-navy-900 border border-brand-500/25 rounded-xl px-3 py-2.5 text-white font-mono focus:outline-none focus:border-brand-400"
            />
            <span class="text-[10px] text-teal-300/60 font-mono">Partai #{matchNumber}</span>
          </div>
        </div>
      </div>

      <!-- 4. Venue from Database & 5. Fase/Babak from Format -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        
        <!-- Venue Database Dropdown -->
        <div class="space-y-1">
          <div class="flex items-center justify-between">
            <label class="font-semibold text-teal-200">🏟️ Venue / Lapangan *</label>
            <button 
              type="button" 
              on:click={() => isCustomVenue = !isCustomVenue}
              class="text-[10px] text-brand-300 hover:underline"
            >
              {isCustomVenue ? 'Pilih dari Database' : '+ Ketik Manual'}
            </button>
          </div>

          {#if isCustomVenue}
            <input 
              type="text" 
              bind:value={customVenueInput} 
              placeholder="Ketik nama GOR / Lapangan baru..."
              class="w-full bg-navy-900 border border-brand-400/40 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
            />
          {:else}
            <select 
              bind:value={venue}
              class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-brand-400 cursor-pointer text-xs"
            >
              {#each $venuesStore as v}
                {#if v.pitchNames && v.pitchNames.length > 0}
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

          <!-- Quick Pitch selection buttons -->
          <div class="flex flex-wrap gap-1 pt-1">
            {#each ["Lapangan 1", "Lapangan 2", "Lap. Utama", "Lap. A", "Lap. B"] as pitch}
              <button 
                type="button" 
                on:click={() => {
                  const baseVenue = venue.split(" - ")[0] || venue;
                  venue = `${baseVenue} - ${pitch}`;
                  isCustomVenue = false;
                }}
                class="px-2 py-0.5 rounded bg-navy-950 text-[10px] text-teal-300/70 hover:text-white border border-brand-500/20 transition"
              >
                +{pitch}
              </button>
            {/each}
          </div>
        </div>

        <!-- Fase / Babak / Grup from Competition Format -->
        <div class="space-y-1">
          <div class="flex items-center justify-between">
            <label class="font-semibold text-teal-200">🏷️ Fase / Babak / Grup *</label>
            <button 
              type="button" 
              on:click={() => isCustomPhase = !isCustomPhase}
              class="text-[10px] text-brand-300 hover:underline"
            >
              {isCustomPhase ? 'Pilih dari Format' : '+ Ketik Manual'}
            </button>
          </div>

          {#if isCustomPhase}
            <input 
              type="text" 
              bind:value={customPhaseInput} 
              placeholder="Contoh: Babak Playoff / Uji Coba..."
              class="w-full bg-navy-900 border border-brand-400/40 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
            />
          {:else}
            <select 
              bind:value={groupName}
              class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-brand-400 cursor-pointer"
            >
              {#each phaseOptions as phase}
                <option value={phase}>{phase}</option>
              {/each}
            </select>
          {/if}
          <div class="text-[10px] text-teal-300/50">
            Sesuai format: <strong class="text-teal-200">{selectedCompetition?.format || 'LEAGUE'}</strong>
          </div>
        </div>
      </div>

      <!-- Real-Time Schedule Warnings & Info Box -->
      {#if scheduleWarnings.length > 0}
        <div class="space-y-1.5 p-3.5 rounded-2xl bg-navy-950 border border-brand-500/30">
          {#each scheduleWarnings as warn}
            <div class="flex items-start space-x-2 text-[11px] {warn.type === 'alert' ? 'text-rose-300' : warn.type === 'warning' ? 'text-amber-300' : 'text-teal-200'}">
              <span class="shrink-0">{warn.type === 'alert' ? '🚫' : warn.type === 'warning' ? '⚠️' : 'ℹ️'}</span>
              <span>{warn.message}</span>
            </div>
          {/each}
        </div>
      {/if}

      <!-- Actions Toolbar -->
      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-brand-500/15">
        <button 
          type="button" 
          on:click={onClose} 
          class="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold bg-navy-900 text-teal-200/70 border border-white/10 hover:bg-navy-800 transition"
        >
          Batal
        </button>

        <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <button 
            type="button" 
            on:click={handleSaveAndAddNext}
            class="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold bg-navy-900 hover:bg-brand-500/20 text-brand-300 border border-brand-500/30 transition flex items-center justify-center space-x-1.5"
            title="Simpan partai ini dan langsung siapkan form untuk partai berikutnya (+45 menit)"
          >
            <span>💾 Simpan & Tambah Partai Berikutnya</span>
          </button>

          <button 
            type="submit" 
            class="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 text-navy-950 shadow-xl shadow-brand-500/30 hover:from-brand-500 hover:to-brand-300 transition flex items-center justify-center space-x-1.5"
          >
            <span>✓ Simpan & Selesai</span>
          </button>
        </div>
      </div>

    </form>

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


<script lang="ts">
  import { API_BASE, apiFetch } from "$lib/api";
  import { matchesStore, teamsStore, competitionsStore, venuesStore } from "../../stores/futsal";
  import type { Match, Team, Competition } from "../../types";

  export let match: Match;
  export let onClose: () => void = () => {};

  // Competitions & Searchable Selector State
  let competitionSearch = "";
  let isCompetitionDropdownOpen = false;
  let selectedCompetition: Competition | null = $competitionsStore.find(c => c.title === match.competitionTitle) || $competitionsStore[0] || null;
  let competitionTitle = match.competitionTitle || (selectedCompetition ? selectedCompetition.title : "Liga AAFI Paser 2026");
  let ageCategory = match.ageCategory || selectedCompetition?.ageCategory || "U16";

  // Filtered competitions list for search
  $: filteredCompetitions = ($competitionsStore || []).filter(c => {
    if (!competitionSearch.trim()) return true;
    const q = competitionSearch.toLowerCase();
    return c.title.toLowerCase().includes(q) || (c.season && c.season.toLowerCase().includes(q)) || (c.ageCategory && c.ageCategory.toLowerCase().includes(q));
  });

  // Dynamic Venues from venuesStore + competitions + matches
  $: dbVenueList = ($venuesStore && $venuesStore.length > 0) ? $venuesStore : [];
  $: dbVenueNames = Array.from(new Set([
    match.venue,
    ...dbVenueList.map(v => `${v.name} (${v.city})`),
    ...($competitionsStore || []).map(c => c.venue).filter(Boolean),
    ...($matchesStore || []).map(m => m.venue).filter(Boolean)
  ])).sort();

  let venue = match.venue || ($venuesStore[0] ? `${$venuesStore[0].name} - ${$venuesStore[0].pitchNames?.[0] || 'Lapangan 1'}` : "GOR Sadurengas Tana Paser - Lapangan 1");
  let isCustomVenue = false;
  let customVenueInput = "";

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

  let groupName = match.groupName || "Penyisihan Grup A";
  let isCustomPhase = false;
  let customPhaseInput = "";

  $: phaseOptions = getPhaseOptions(selectedCompetition);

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
  
  // Parse match.matchDate (YYYY-MM-DD HH:mm) into separate date & time
  const [initialDate, initialTime] = (match.matchDate || "2026-09-13 09:00").split(" ");
  let matchDateOnly = initialDate || new Date().toISOString().split("T")[0];
  let matchTime = initialTime || "09:00";
  
  let status: Match["status"] = match.status || "SCHEDULED";
  let homeScore = match.homeScore || 0;
  let awayScore = match.awayScore || 0;

  // Selected teams
  let selectedHomeTeamId = match.homeTeam.id;
  let selectedAwayTeamId = match.awayTeam.id;

  $: allTeams = $teamsStore.length > 0 ? $teamsStore : [match.homeTeam, match.awayTeam];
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

  let awayTeamSearch = "";
  let isAwayDropdownOpen = false;

  $: selectedHomeTeam = allTeams.find(t => t.id === selectedHomeTeamId) || match.homeTeam;
  $: selectedAwayTeam = allTeams.find(t => t.id === selectedAwayTeamId) || match.awayTeam;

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

  function delayKickoff(minutes: number) {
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

  $: activeVenue = isCustomVenue && customVenueInput.trim() ? customVenueInput.trim() : venue;
  $: activeGroupName = isCustomPhase && customPhaseInput.trim() ? customPhaseInput.trim() : groupName;
  $: formattedMatchDate = `${matchDateOnly} ${matchTime}`;

  async function handleUpdateMatch() {
    const homeTeam = allTeams.find(t => t.id === selectedHomeTeamId) || match.homeTeam;
    const awayTeam = allTeams.find(t => t.id === selectedAwayTeamId) || match.awayTeam;

    if (homeTeam.id === awayTeam.id) {
      alert("Tim Home dan Tim Away tidak boleh sama!");
      return;
    }

    const updatedMatch: Match = {
      ...match,
      competitionTitle,
      ageCategory,
      homeTeam,
      awayTeam,
      homeScore: Number(homeScore),
      awayScore: Number(awayScore),
      matchDate: formattedMatchDate,
      venue: activeVenue,
      groupName: activeGroupName,
      status,
    };

    // 1. Update Frontend Store
    matchesStore.update(list => list.map(m => m.id === match.id ? updatedMatch : m));

    // 2. Persist to API
    try {
      await apiFetch(`${API_BASE}/matches/${match.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          homeTeamId: homeTeam.id,
          awayTeamId: awayTeam.id,
          matchDate: formattedMatchDate,
          venue: activeVenue,
          groupName: activeGroupName,
          status,
          homeScore: Number(homeScore),
          awayScore: Number(awayScore),
        }),
      });
    } catch (err) {
      console.warn("Offline API mode:", err);
    }

    onClose();
  }
</script>

<!-- Outer Backdrop Overlay -->
<div class="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
  
  <!-- Main Modal Card Dialog -->
  <div class="w-full max-w-4xl bg-navy-950/95 border border-brand-500/30 rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8),0_0_50px_rgba(20,184,166,0.12)] flex flex-col max-h-[92vh] overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
    
    <!-- Fixed Header -->
    <header class="px-6 py-4 border-b border-brand-500/20 bg-gradient-to-r from-navy-900/90 via-navy-950/90 to-navy-900/90 flex items-center justify-between shrink-0">
      <div class="flex items-center space-x-3.5">
        <div class="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-navy-950 font-black flex items-center justify-center text-lg shadow-lg shadow-amber-500/25">
          ✏️
        </div>
        <div>
          <div class="flex items-center space-x-2">
            <h2 class="text-base sm:text-lg font-bold text-white font-heading tracking-tight">
              Edit / Reschedule Pertandingan
            </h2>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono">
              ID: {match.id}
            </span>
          </div>
          <p class="text-xs text-teal-200/60 mt-0.5">
            Perbarui waktu kick-off, rotasi venue, skor resmi, dan status pertandingan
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
    <form on:submit|preventDefault={handleUpdateMatch} class="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-7 space-y-6">
      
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
            <span class="text-xs font-bold text-white tracking-wide uppercase">Pasangan Tim Bertanding</span>
          </div>
          <span class="text-[11px] text-teal-200/70">
            Kategori: <strong class="text-brand-300 font-mono">{ageCategory}</strong>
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

      <!-- 3. Status Pertandingan & Skor Resmi (Khusus Edit) -->
      <div class="bg-navy-900/60 rounded-2xl p-4 border border-brand-500/20 space-y-3">
        <div class="flex items-center justify-between">
          <label class="text-xs font-bold text-teal-200 flex items-center space-x-1.5">
            <span>⏱️</span>
            <span>Status Pertandingan & Skor Akhir / Berjalan</span>
          </label>
          <span class="text-[11px] font-mono text-brand-300">
            Status: {status}
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="text-[11px] text-teal-300/80 mb-1 block">Status Match</label>
            <select 
              bind:value={status}
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-semibold text-xs focus:outline-none focus:border-brand-400"
            >
              <option value="SCHEDULED">📅 SCHEDULED (Terjadwal)</option>
              <option value="LIVE">🔴 LIVE (Sedang Berlangsung)</option>
              <option value="FT">✓ FT (Selesai Penuh)</option>
              <option value="POSTPONED">⚠️ POSTPONED (Ditunda)</option>
            </select>
          </div>

          <div>
            <label class="text-[11px] text-brand-300 mb-1 block">Skor {selectedHomeTeam?.name || 'Home'}</label>
            <input 
              type="number" 
              bind:value={homeScore} 
              min="0"
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-mono font-bold text-sm focus:outline-none focus:border-brand-400"
            />
          </div>

          <div>
            <label class="text-[11px] text-teal-300 mb-1 block">Skor {selectedAwayTeam?.name || 'Away'}</label>
            <input 
              type="number" 
              bind:value={awayScore} 
              min="0"
              class="w-full bg-navy-950 border border-teal-500/30 rounded-xl px-3 py-2 text-white font-mono font-bold text-sm focus:outline-none focus:border-teal-400"
            />
          </div>
        </div>
      </div>

      <!-- 4. Jadwal Tanggal, Waktu Kick-Off & Quick Delay Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        <!-- Tanggal Main Column -->
        <div class="bg-navy-900/60 rounded-2xl p-4 border border-brand-500/20 space-y-2.5">
          <label class="text-xs font-bold text-teal-200 flex items-center space-x-1.5">
            <span>📅</span>
            <span>Tanggal Pertandingan *</span>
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

          <!-- Quick Delay / Advance Buttons -->
          <div class="flex items-center space-x-1.5 pt-1">
            {#each [15, 30, 45, 60] as step}
              <button 
                type="button" 
                on:click={() => delayKickoff(step)}
                class="flex-1 py-1 rounded-lg bg-navy-950 hover:bg-brand-500/25 border border-brand-500/20 text-[10px] font-bold text-teal-200 transition text-center"
              >
                +{step}m
              </button>
            {/each}
          </div>
        </div>

      </div>

      <!-- 5. Venue & Lapangan + Fase/Babak Grid -->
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
          on:click={handleUpdateMatch}
          class="w-full sm:w-auto px-7 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-brand-500 via-teal-400 to-emerald-400 text-navy-950 shadow-lg shadow-brand-500/25 hover:shadow-brand-500/40 hover:brightness-110 active:scale-95 transition flex items-center justify-center space-x-2"
        >
          <span>✓</span>
          <span>Simpan Perubahan Pertandingan</span>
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

<script lang="ts">
  import { matchesStore, teamsStore, competitionsStore, venuesStore } from "../../stores/futsal";
  import type { Match, Team, Competition, Venue } from "../../types";

  export let match: Match;
  export let onClose: () => void = () => {};

  // Competitions & Searchable Selector State
  let competitionSearch = "";
  let isCompetitionDropdownOpen = false;
  let selectedCompetition: Competition | null = $competitionsStore.find(c => c.title === match.competitionTitle) || $competitionsStore[0] || null;
  let competitionTitle = match.competitionTitle || (selectedCompetition ? selectedCompetition.title : "Liga AAFI Paser 2026");
  let ageCategory = match.ageCategory || selectedCompetition?.ageCategory || "U16";

  // Filtered competitions list for search
  $: filteredCompetitions = $competitionsStore.filter(c => {
    if (!competitionSearch.trim()) return true;
    const q = competitionSearch.toLowerCase();
    return c.title.toLowerCase().includes(q) || (c.season && c.season.toLowerCase().includes(q)) || (c.ageCategory && c.ageCategory.toLowerCase().includes(q));
  });

  // Dynamic Venues from venuesStore + competitions + matches
  $: dbVenueList = $venuesStore.length > 0 ? $venuesStore : [];
  $: dbVenueNames = Array.from(new Set([
    match.venue,
    ...dbVenueList.map(v => `${v.name} (${v.city})`),
    ...$competitionsStore.map(c => c.venue).filter(Boolean),
    ...$matchesStore.map(m => m.venue).filter(Boolean)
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
  
  let status = match.status || "SCHEDULED";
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

  // Quick Reschedule helpers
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
      await fetch(`http://localhost:3001/api/matches/${match.id}`, {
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

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
  <div class="glass-panel max-w-2xl w-full rounded-3xl p-6 sm:p-8 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[94vh] overflow-y-auto custom-scrollbar">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
      <div class="flex items-center space-x-2.5">
        <span class="p-2.5 rounded-2xl bg-brand-500/15 text-brand-300 text-lg border border-brand-500/30">✏️</span>
        <div>
          <h3 class="text-base font-bold text-white font-heading">Edit / Reschedule Jadwal Pertandingan</h3>
          <p class="text-xs text-teal-200/60">Searchable listbox tim, input tanggal & jam terpisah, dan database venue terpadu</p>
        </div>
      </div>
      <button on:click={onClose} class="w-8 h-8 rounded-full bg-navy-900 border border-brand-500/20 hover:bg-brand-500/20 text-teal-300/80 hover:text-white font-bold flex items-center justify-center text-sm transition">
        ✕
      </button>
    </div>

    <!-- Edit Form -->
    <form on:submit|preventDefault={handleUpdateMatch} class="space-y-4 text-xs">
      
      <!-- 1. Searchable Competition Dropdown -->
      <div class="space-y-1.5">
        <label class="font-bold text-teal-200 flex items-center justify-between">
          <span class="flex items-center space-x-1.5">
            <span>🏆 Nama Kompetisi / Turnamen *</span>
          </span>
          <span class="text-[10px] text-brand-300 font-mono">
            {$competitionsStore.length} Kompetisi di Database
          </span>
        </label>

        <!-- Searchable Select Trigger & Dropdown Menu -->
        <div class="relative">
          <button 
            type="button" 
            on:click={() => { isCompetitionDropdownOpen = !isCompetitionDropdownOpen; isHomeDropdownOpen = false; isAwayDropdownOpen = false; }}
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

      <!-- Match Status & Score -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Status Pertandingan</label>
          <select 
            bind:value={status} 
            class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2.5 text-brand-300 font-bold focus:outline-none focus:border-brand-400 cursor-pointer"
          >
            <option value="SCHEDULED">📅 Terjadwal (Scheduled)</option>
            <option value="LIVE">🔴 Sedang Main (LIVE)</option>
            <option value="COMPLETED">✓ Selesai (Completed)</option>
            <option value="POSTPONED">⚠️ Ditunda (Postponed)</option>
          </select>
        </div>

        {#if status === 'COMPLETED' || status === 'LIVE'}
          <div class="space-y-1">
            <label class="font-semibold text-teal-200">Skor Pertandingan (Home - Away)</label>
            <div class="flex items-center space-x-2">
              <input type="number" min="0" bind:value={homeScore} class="w-20 text-center bg-navy-900 border border-brand-400/40 rounded-xl py-2 text-white font-bold" />
              <span class="text-white font-black">-</span>
              <input type="number" min="0" bind:value={awayScore} class="w-20 text-center bg-navy-900 border border-brand-400/40 rounded-xl py-2 text-white font-bold" />
            </div>
          </div>
        {/if}
      </div>

      <!-- 2. Searchable Home & Away Team Listboxes -->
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
              on:click={() => { isHomeDropdownOpen = !isHomeDropdownOpen; isAwayDropdownOpen = false; isCompetitionDropdownOpen = false; }}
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
              on:click={() => { isAwayDropdownOpen = !isAwayDropdownOpen; isHomeDropdownOpen = false; isCompetitionDropdownOpen = false; }}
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
        <div class="space-y-1">
          <label class="font-semibold text-teal-200">🗓️ Tanggal Pertandingan *</label>
          <input 
            type="date" 
            bind:value={matchDateOnly} 
            required 
            class="custom-datetime-input w-full bg-navy-900 border border-brand-400/40 rounded-xl px-3.5 py-2 text-white font-mono font-bold focus:outline-none focus:border-brand-400 cursor-pointer shadow-inner"
          />
        </div>

        <div class="space-y-1">
          <label class="font-semibold text-teal-200">⏰ Jam Kick-off *</label>
          <input 
            type="time" 
            bind:value={matchTime} 
            required 
            class="custom-datetime-input w-full bg-navy-900 border border-brand-400/40 rounded-xl px-3.5 py-2 text-brand-300 font-mono font-bold focus:outline-none focus:border-brand-400 cursor-pointer shadow-inner"
          />
        </div>

        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Mundurkan Kick-off</label>
          <div class="flex items-center space-x-1.5 pt-1">
            <button 
              type="button" 
              on:click={() => delayKickoff(15)}
              class="px-2.5 py-2 rounded-xl bg-navy-900 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold text-[11px] transition"
            >
              +15m
            </button>
            <button 
              type="button" 
              on:click={() => delayKickoff(30)}
              class="px-2.5 py-2 rounded-xl bg-navy-900 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold text-[11px] transition"
            >
              +30m
            </button>
            <button 
              type="button" 
              on:click={() => delayKickoff(45)}
              class="px-2.5 py-2 rounded-xl bg-navy-900 hover:bg-brand-500/20 text-brand-300 border border-brand-400/30 font-bold text-[11px] transition"
            >
              +45m
            </button>
            <button 
              type="button" 
              on:click={() => delayKickoff(60)}
              class="px-2.5 py-2 rounded-xl bg-navy-900 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold text-[11px] transition"
            >
              +1j
            </button>
          </div>
        </div>
      </div>

      <!-- 4. Venue from Database & 5. Fase/Babak from Format -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        
        <!-- Venue -->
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

          <!-- Quick Pitch buttons -->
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

        <!-- Fase / Babak / Grup -->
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
            Format: <strong class="text-teal-200">{selectedCompetition?.format || 'LEAGUE'}</strong>
          </div>
        </div>

      </div>

      <!-- Actions -->
      <div class="flex justify-end space-x-2 pt-3 border-t border-brand-500/15">
        <button 
          type="button" 
          on:click={onClose} 
          class="px-4 py-2.5 rounded-xl text-xs font-bold bg-navy-900 text-teal-200/70 border border-white/10 hover:bg-navy-800 transition"
        >
          Batal
        </button>

        <button 
          type="submit" 
          class="px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 text-navy-950 shadow-xl shadow-brand-500/30 hover:from-brand-500 hover:to-brand-300 transition"
        >
          💾 Simpan Perubahan Jadwal
        </button>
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


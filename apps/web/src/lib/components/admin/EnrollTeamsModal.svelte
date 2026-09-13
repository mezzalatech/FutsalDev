<script lang="ts">
  import { teamsStore, academiesStore, updateCompetitionEnrolledTeams, matchesStore, ageCategoriesStore } from "$lib/stores/futsal";
  import type { Competition, Team, Match } from "$lib/types";

  export let competition: Competition;
  export let onClose: () => void = () => {};

  let searchQuery = "";
  let selectedTeamIds: string[] = [...(competition.enrolledTeamIds || [])];
  let filterCategory: string = "ALL";
  let activeTab: "ALL" | "MATCHING_AGE" | "SELECTED_ONLY" = "ALL";

  const defaultFallbackLogo = "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";

  // Filter teams by search, age category, and active tab
  $: availableTeams = $teamsStore.filter(t => {
    const acad = $academiesStore.find(a => a.id === t.academyId);
    const acadName = t.academyName || acad?.name || "";
    const city = t.city || acad?.city || "";
    
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          acadName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          city.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = filterCategory === "ALL" || t.ageCategory === filterCategory;

    let matchesTab = true;
    if (activeTab === "MATCHING_AGE") {
      matchesTab = t.ageCategory === competition.ageCategory;
    } else if (activeTab === "SELECTED_ONLY") {
      matchesTab = selectedTeamIds.includes(t.id);
    }

    return matchesSearch && matchesCategory && matchesTab;
  });

  $: matchingAgeCount = $teamsStore.filter(t => t.ageCategory === competition.ageCategory).length;
  $: currentEnrolledCount = selectedTeamIds.length;
  $: isQuotaExceeded = currentEnrolledCount > competition.maxTeams;

  let saveSuccess = false;
  let scheduleGenerated = false;

  function toggleTeam(teamId: string) {
    if (selectedTeamIds.includes(teamId)) {
      selectedTeamIds = selectedTeamIds.filter(id => id !== teamId);
    } else {
      selectedTeamIds = [...selectedTeamIds, teamId];
    }
  }

  function handleSelectMatchingAge() {
    const matchingIds = $teamsStore.filter(t => t.ageCategory === competition.ageCategory).map(t => t.id);
    const newIds = new Set([...selectedTeamIds, ...matchingIds]);
    selectedTeamIds = Array.from(newIds).slice(0, competition.maxTeams);
  }

  function handleSelectAllVisible() {
    const newIds = new Set([...selectedTeamIds, ...availableTeams.map(t => t.id)]);
    selectedTeamIds = Array.from(newIds).slice(0, competition.maxTeams);
  }

  function handleClearAll() {
    selectedTeamIds = [];
  }

  function handleSaveEnrolledTeams() {
    updateCompetitionEnrolledTeams(competition.id, selectedTeamIds);
    saveSuccess = true;
    setTimeout(() => {
      saveSuccess = false;
    }, 2000);
  }

  function handleGenerateFixtures() {
    if (selectedTeamIds.length < 2) {
      alert("Minimal 2 tim harus dipilih untuk membuat jadwal pertandingan.");
      return;
    }

    const participatingTeams = $teamsStore.filter(t => selectedTeamIds.includes(t.id));
    const newMatches: Match[] = [];
    let matchIdx = 1;

    // Generate Single Round-Robin pairings
    for (let i = 0; i < participatingTeams.length; i++) {
      for (let j = i + 1; j < participatingTeams.length; j++) {
        const home = participatingTeams[i];
        const away = participatingTeams[j];
        
        newMatches.push({
          id: `match-auto-${competition.id}-${matchIdx}`,
          competitionTitle: competition.title,
          ageCategory: competition.ageCategory,
          homeTeam: home,
          awayTeam: away,
          homeScore: 0,
          awayScore: 0,
          matchDate: `2026-09-${(matchIdx % 28 + 1).toString().padStart(2, '0')} 16:00`,
          venue: competition.venue || "GOR Futsal Mataram",
          groupName: competition.format === "GROUP_KNOCKOUT" ? (matchIdx % 2 === 0 ? "Grup A" : "Grup B") : "Seri Liga",
          status: "SCHEDULED",
        });
        matchIdx++;
      }
    }

    // Save teams first
    updateCompetitionEnrolledTeams(competition.id, selectedTeamIds);

    // Append to matchesStore
    matchesStore.update(list => [...newMatches, ...list]);

    scheduleGenerated = true;
    setTimeout(() => {
      scheduleGenerated = false;
      onClose();
    }, 1800);
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
  <div class="glass-panel max-w-4xl w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
    
    <!-- Modal Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        <div class="w-11 h-11 rounded-2xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center text-2xl shadow-inner">
          🛡️
        </div>
        <div>
          <div class="flex items-center space-x-2">
            <span class="text-[10px] font-bold uppercase tracking-widest text-brand-300">Seleksi & Pendaftaran Tim Peserta</span>
            <span class="px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 font-mono text-[10px] font-bold">Kategori {competition.ageCategory}</span>
          </div>
          <h2 class="text-base sm:text-lg font-bold text-white font-heading">{competition.title} ({competition.season})</h2>
          <p class="text-xs text-teal-200/70">Pilih tim yang sah & lunas administrasi dari Master Database ({$teamsStore.length} Tim Terdaftar)</p>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold p-1 text-base">✕</button>
    </div>

    <!-- Quota & Enrollment Progress Banner -->
    <div class="p-4 rounded-2xl bg-navy-950/80 border border-brand-500/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 text-xs">
      <div class="flex items-center space-x-3">
        <span class="font-bold text-white">Status Kuota:</span>
        <span class="px-3 py-1.5 rounded-xl font-black font-mono text-xs {!isQuotaExceeded ? 'bg-brand-500/20 text-brand-300 border border-brand-400/30' : 'bg-rose-500/20 text-rose-300 border border-rose-400'}">
          {currentEnrolledCount} / {competition.maxTeams} Tim Terdaftar
        </span>
        {#if isQuotaExceeded}
          <span class="text-rose-400 font-bold animate-pulse">⚠️ Melebihi kuota maksimal ({competition.maxTeams} tim)</span>
        {:else if currentEnrolledCount === competition.maxTeams}
          <span class="text-emerald-400 font-bold">✓ Kuota Penuh ({competition.maxTeams} tim)</span>
        {/if}
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button 
          type="button"
          on:click={handleSelectMatchingAge}
          class="px-3 py-1.5 bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 text-xs font-bold rounded-xl border border-brand-400/30 transition shadow-sm"
          title={`Pilih semua tim dengan kategori usia ${competition.ageCategory}`}
        >
          ⚡ Pilih Sesuai Usia ({matchingAgeCount})
        </button>

        <button 
          type="button"
          on:click={handleSelectAllVisible}
          class="px-2.5 py-1.5 bg-navy-900 hover:bg-navy-800 text-teal-300 text-xs font-bold rounded-xl border border-brand-500/20 transition"
        >
          Pilih Semua Tampil
        </button>

        <button 
          type="button"
          on:click={handleClearAll}
          class="px-2.5 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-bold rounded-xl border border-rose-500/30 transition"
        >
          Kosongkan
        </button>
      </div>
    </div>

    <!-- Filter Tabs -->
    <div class="flex items-center space-x-2 border-b border-brand-500/15 pb-2">
      <button 
        type="button"
        on:click={() => activeTab = "ALL"}
        class="px-3 py-1.5 rounded-xl text-xs font-bold transition {activeTab === 'ALL' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 shadow-md' : 'bg-navy-900 text-teal-200/70 hover:text-white'}"
      >
        Semua Tim ({$teamsStore.length})
      </button>

      <button 
        type="button"
        on:click={() => activeTab = "MATCHING_AGE"}
        class="px-3 py-1.5 rounded-xl text-xs font-bold transition {activeTab === 'MATCHING_AGE' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 shadow-md' : 'bg-navy-900 text-teal-200/70 hover:text-white'}"
      >
        Khusus Usia {competition.ageCategory} ({matchingAgeCount})
      </button>

      <button 
        type="button"
        on:click={() => activeTab = "SELECTED_ONLY"}
        class="px-3 py-1.5 rounded-xl text-xs font-bold transition {activeTab === 'SELECTED_ONLY' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 shadow-md' : 'bg-navy-900 text-teal-200/70 hover:text-white'}"
      >
        Tim Terpilih ({selectedTeamIds.length})
      </button>
    </div>

    {#if saveSuccess}
      <div class="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold text-center animate-fadeIn">
        ✓ Daftar {currentEnrolledCount} Tim Peserta Resmi Berhasil Disimpan!
      </div>
    {/if}

    {#if scheduleGenerated}
      <div class="p-4 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black text-xs text-center shadow-lg animate-bounce">
        🎉 Jadwal Pertandingan Putaran Liga Otomatis Berhasil Dibuat untuk {currentEnrolledCount} Tim!
      </div>
    {/if}

    <!-- Search & Filter Controls -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
      <div class="sm:col-span-2">
        <input 
          type="text" 
          bind:value={searchQuery}
          placeholder="Cari nama tim, nama akademi klub, atau kota..." 
          class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 placeholder:text-teal-200/40"
        />
      </div>

      <div>
        <select 
          bind:value={filterCategory}
          class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2.5 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
        >
          <option value="ALL">Semua Kategori Usia</option>
          {#each $ageCategoriesStore.filter(c => c.isActive !== false) as cat}
            <option value={cat.code}>{cat.name}</option>
          {/each}
        </select>
      </div>
    </div>

    <!-- Master Teams Pool Grid with Checkboxes -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto custom-scrollbar p-1">
      {#each availableTeams as team}
        {@const isSelected = selectedTeamIds.includes(team.id)}
        {@const acad = $academiesStore.find(a => a.id === team.academyId)}
        {@const teamLogo = team.logoUrl || acad?.logoUrl || defaultFallbackLogo}
        {@const isAgeMatch = team.ageCategory === competition.ageCategory}
        
        <div 
          on:click={() => toggleTeam(team.id)}
          class="p-3.5 rounded-2xl border transition cursor-pointer flex items-center justify-between select-none {isSelected ? 'bg-brand-500/15 border-brand-400 shadow-md shadow-brand-500/15' : 'bg-navy-950/60 border-brand-500/15 hover:border-brand-400/40'}"
        >
          <div class="flex items-center space-x-3 min-w-0">
            <input 
              type="checkbox" 
              checked={isSelected}
              on:click|stopPropagation={() => toggleTeam(team.id)}
              class="rounded text-brand-500 focus:ring-0 w-4 h-4 cursor-pointer shrink-0"
            />

            <!-- Team / Academy Logo with onError Fallback -->
            <img 
              src={teamLogo} 
              alt={team.name} 
              class="w-10 h-10 rounded-xl object-cover border border-brand-400/40 bg-navy-900 shrink-0 shadow-sm"
              on:error={(e) => {
                const target = e.currentTarget;
                if (target instanceof HTMLImageElement) {
                  target.src = defaultFallbackLogo;
                }
              }}
            />

            <div class="min-w-0 flex-1">
              <div class="text-xs font-bold text-white leading-tight truncate">{team.name}</div>
              <div class="text-[11px] text-teal-300/80 truncate mt-0.5">
                🏢 {team.academyName || acad?.name || 'Akademi AAFI'}
              </div>
              <div class="text-[10px] text-teal-200/50 truncate">
                📍 {team.city || acad?.city || 'Indonesia'} • Pelatih: {team.headCoach || '-'}
              </div>
            </div>
          </div>

          <div class="shrink-0 ml-2">
            <span 
              class="px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono {isAgeMatch ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'}"
              title={isAgeMatch ? `Sesuai kategori usia kompetisi (${competition.ageCategory})` : `Kategori tim (${team.ageCategory}) berbeda dengan usia turnamen (${competition.ageCategory})`}
            >
              {isAgeMatch ? `✓ ${team.ageCategory}` : `⚠️ ${team.ageCategory}`}
            </span>
          </div>
        </div>
      {/each}

      {#if availableTeams.length === 0}
        <div class="col-span-2 text-center py-10 text-xs text-teal-200/50 italic bg-navy-900/30 rounded-2xl border border-dashed border-brand-500/15">
          Tidak ada tim di database yang cocok dengan kriteria pencarian & filter.
        </div>
      {/if}
    </div>

    <!-- Action Bottom Bar -->
    <div class="flex flex-col sm:flex-row justify-between items-center gap-3 pt-4 border-t border-brand-500/15">
      <div class="text-xs text-teal-200/70 font-mono">
        Terpilih: <strong class="text-brand-300 font-bold">{currentEnrolledCount}</strong> dari {competition.maxTeams} Tim Maksimal
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button 
          type="button" 
          on:click={onClose}
          class="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 text-xs font-bold transition border border-brand-500/20"
        >
          Tutup
        </button>

        <button 
          type="button" 
          on:click={handleSaveEnrolledTeams}
          class="px-4 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-brand-300 border border-brand-500/30 font-bold text-xs transition shadow"
        >
          💾 Simpan Tim Peserta
        </button>

        <button 
          type="button" 
          on:click={handleGenerateFixtures}
          disabled={currentEnrolledCount < 2 || isQuotaExceeded}
          class="px-5 py-2.5 rounded-xl font-black text-xs shadow-lg transition flex items-center space-x-1.5 {currentEnrolledCount < 2 || isQuotaExceeded ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-50' : 'bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 shadow-brand-500/25'}"
        >
          <span>⚡ Generate Jadwal Otomatis ({currentEnrolledCount} Tim)</span>
        </button>
      </div>
    </div>

  </div>
</div>

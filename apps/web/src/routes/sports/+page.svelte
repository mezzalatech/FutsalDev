<script lang="ts">
  import { 
    matchesStore, 
    standingsStore, 
    competitionsStore, 
    academiesStore, 
    playersStore, 
    computeStandingsFromMatches, 
    computeTopScorers 
  } from "$lib/stores/futsal";
  import StandingsTable from "$lib/components/StandingsTable.svelte";
  import TopScorers from "$lib/components/TopScorers.svelte";
  import TournamentBracket from "$lib/components/TournamentBracket.svelte";
  import type { Match } from "$lib/types";

  let activeTab: "MATCHES" | "STANDINGS" | "TOPSCORER" | "BRACKET" = "MATCHES";
  let selectedRound: string = "Pekan 1"; // Default to current week for focused UX
  let selectedCategory: string = "ALL";
  let selectedStatus: string = "ALL";
  let visibleMatchesCount = 6;
  let selectedDetailMatch: Match | null = null;

  $: dynamicStandings = $standingsStore && $standingsStore.length > 0 ? $standingsStore : computeStandingsFromMatches($matchesStore, $academiesStore);
  $: dynamicTopScorers = computeTopScorers($matchesStore, $playersStore, $academiesStore);

  const roundOptions = [
    { id: "ALL", label: "Semua Pekan" },
    { id: "Pekan 1", label: "Pekan 1 (Kick-off)" },
    { id: "Pekan 2", label: "Pekan 2" },
    { id: "Pekan 3", label: "Pekan 3" },
    { id: "Pekan 4", label: "Pekan 4 (Upcoming)" },
    { id: "Pekan 5", label: "Pekan 5" },
    { id: "Pekan 6", label: "Pekan 6 (Putaran 2)" },
    { id: "Pekan 7", label: "Pekan 7" },
    { id: "Pekan 8", label: "Pekan 8" },
    { id: "Pekan 9", label: "Pekan 9" },
    { id: "Pekan 10", label: "Pekan 10 (Final)" },
  ];

  const categoryOptions = [
    { id: "ALL", label: "Semua Kategori" },
    { id: "U16", label: "Liga U-16 (6 Tim)" },
    { id: "U13", label: "Liga U-13 (5 Tim)" },
  ];

  const statusOptions = [
    { id: "ALL", label: "Semua Status" },
    { id: "FT", label: "Selesai (FT)" },
    { id: "SCHEDULED", label: "Terjadwal" },
    { id: "LIVE", label: "Live Match" },
  ];

  $: filteredMatches = ($matchesStore || []).filter(m => {
    // Round / Week filter
    const roundMatch = selectedRound === "ALL" || m.phase === selectedRound || (m.round && m.round.includes(selectedRound));
    
    // Category filter
    const catMatch = selectedCategory === "ALL" || m.ageCategory === selectedCategory;
    
    // Status filter
    const statusMatch = selectedStatus === "ALL" || 
      (selectedStatus === "FT" && (m.status === "FT" || m.status === "FINISHED")) ||
      (selectedStatus === "SCHEDULED" && m.status === "SCHEDULED") ||
      (selectedStatus === "LIVE" && m.status === "LIVE");

    return roundMatch && catMatch && statusMatch;
  });

  // Limit visible items for better performance & clean layout
  $: displayedMatches = filteredMatches.slice(0, visibleMatchesCount);

  function resetLimit() {
    visibleMatchesCount = 6;
  }

  function loadMore() {
    visibleMatchesCount += 6;
  }

  function openDetailModal(m: Match) {
    selectedDetailMatch = m;
  }

  function closeDetailModal() {
    selectedDetailMatch = null;
  }
</script>

<svelte:head>
  <title>Match Center & Klasemen Resmi Paser Futsal Dev 2026</title>
  <meta name="description" content="Pusat live score pertandingan, jadwal pekan 1-10 liga U-16 & U-13, klasemen fairplay, dan top skor resmi Paser." />
</svelte:head>

<div class="relative w-full overflow-hidden bg-[#fafafa] min-h-screen pt-24 pb-20 px-4 sm:px-6">
  <div class="max-w-[1440px] mx-auto space-y-8">
    
    <!-- Hero Header Banner in Sapphire Dark Theme -->
    <div class="bg-gradient-to-br from-[#081838] via-[#06142e] to-[#030a17] text-white rounded-3xl p-8 sm:p-10 shadow-2xl border-2 border-brand-500/20 space-y-4">
      <div class="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider border border-brand-400/30">
        <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span>Match Center & Pusat Data Liga</span>
      </div>
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-white">
            Jadwal, Skor & Klasemen
          </h1>
          <p class="font-host-grotesk text-teal-100/70 text-sm sm:text-base max-w-2xl mt-1">
            Pantau jalannya Liga AAFI Paser U-16 (6 Tim) dan U-13 (5 Tim), kartu pencetak gol, susunan pemain resmi, dan klasemen fairplay.
          </p>
        </div>
        <div class="flex-shrink-0 flex items-center space-x-3">
          <div class="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-center">
            <div class="font-tilt-warp text-xl text-white">{$matchesStore.length}</div>
            <div class="text-[10px] text-teal-200/70 uppercase">Total Laga</div>
          </div>
          <div class="px-4 py-2.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-center">
            <div class="font-tilt-warp text-xl text-emerald-400">
              {$matchesStore.filter(m => m.status === 'FT' || m.status === 'FINISHED').length}
            </div>
            <div class="text-[10px] text-emerald-300 uppercase">Selesai</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Navigation Tabs -->
    <div class="flex flex-wrap items-center gap-2 border-b border-black/10 pb-4">
      <button 
        type="button"
        on:click={() => activeTab = 'MATCHES'}
        class="px-5 py-2.5 rounded-2xl font-host-grotesk text-xs font-bold uppercase tracking-wider transition {activeTab === 'MATCHES' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        ⚽ Jadwal & Match Center ({filteredMatches.length})
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'STANDINGS'}
        class="px-5 py-2.5 rounded-2xl font-host-grotesk text-xs font-bold uppercase tracking-wider transition {activeTab === 'STANDINGS' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        📊 Klasemen Liga ({$academiesStore.length} Klub)
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'TOPSCORER'}
        class="px-5 py-2.5 rounded-2xl font-host-grotesk text-xs font-bold uppercase tracking-wider transition {activeTab === 'TOPSCORER' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        👟 Top Skor & Disiplin
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'BRACKET'}
        class="px-5 py-2.5 rounded-2xl font-host-grotesk text-xs font-bold uppercase tracking-wider transition {activeTab === 'BRACKET' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        🏆 Bagan Turnamen
      </button>
    </div>

    <!-- 1. MATCHES TAB -->
    {#if activeTab === 'MATCHES'}
      <div class="space-y-6">
        
        <!-- Refined Week Selector & Category Filters Bar -->
        <div class="bg-white rounded-3xl p-6 border border-black/10 shadow-sm space-y-5">
          
          <!-- Top Row: Pekan Tabs with Horizontal Scroll -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold font-host-grotesk text-black uppercase tracking-wider flex items-center space-x-1.5">
                <span>🗓️</span>
                <span>Pilih Pekan Pertandingan:</span>
              </span>
              {#if selectedRound !== 'ALL'}
                <button 
                  type="button" 
                  on:click={() => { selectedRound = 'ALL'; resetLimit(); }}
                  class="text-[11px] text-rose-600 font-bold hover:underline"
                >
                  Tampilkan Semua Pekan
                </button>
              {/if}
            </div>

            <!-- Scrollable Pekan Pills -->
            <div class="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
              {#each roundOptions as opt}
                <button 
                  type="button"
                  on:click={() => { selectedRound = opt.id; resetLimit(); }}
                  class="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all {selectedRound === opt.id ? 'bg-black text-white shadow-md scale-105' : 'bg-black/5 text-black/70 hover:bg-black/10 hover:text-black'}"
                >
                  {opt.label}
                </button>
              {/each}
            </div>
          </div>

          <!-- Bottom Row: Sub-Filters (Category & Status) -->
          <div class="pt-4 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
            <!-- Category Pills -->
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-semibold text-black/50 mr-1">Kategori:</span>
              {#each categoryOptions as cat}
                <button 
                  type="button"
                  on:click={() => { selectedCategory = cat.id; resetLimit(); }}
                  class="px-3 py-1.5 rounded-lg text-xs font-bold transition {selectedCategory === cat.id ? 'bg-brand-500 text-white shadow-sm' : 'bg-black/5 text-black/60 hover:bg-black/10'}"
                >
                  {cat.label}
                </button>
              {/each}
            </div>

            <!-- Status Pills -->
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-semibold text-black/50 mr-1">Status:</span>
              {#each statusOptions as st}
                <button 
                  type="button"
                  on:click={() => { selectedStatus = st.id; resetLimit(); }}
                  class="px-3 py-1.5 rounded-lg text-xs font-bold transition {selectedStatus === st.id ? 'bg-neutral-800 text-white shadow-sm' : 'bg-black/5 text-black/60 hover:bg-black/10'}"
                >
                  {st.label}
                </button>
              {/each}
            </div>
          </div>

        </div>

        <!-- Matches Cards Grid -->
        {#if filteredMatches.length === 0}
          <div class="bg-white rounded-3xl p-12 text-center border border-black/10 space-y-3">
            <span class="text-4xl">⚽</span>
            <h3 class="font-tilt-warp text-xl text-black">Tidak Ada Pertandingan</h3>
            <p class="text-xs text-black/60 max-w-md mx-auto">
              Tidak ada data pertandingan untuk pilihan filter <strong>{selectedRound}</strong> ({selectedCategory}). Silakan pilih pekan atau kategori lain.
            </p>
          </div>
        {:else}
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {#each displayedMatches as match}
              <div class="bg-white rounded-3xl border border-black/10 p-6 shadow-sm hover:shadow-xl transition-all duration-300 space-y-5 flex flex-col justify-between group">
                
                <div>
                  <!-- Top Row: Competition, Phase & Status -->
                  <div class="flex items-center justify-between text-xs font-host-grotesk pb-3 border-b border-black/5">
                    <span class="font-bold text-black/70 uppercase truncate max-w-[180px]">
                      {match.ageCategory} • {match.phase || match.round || 'Liga Paser'}
                    </span>
                    {#if match.status === 'LIVE'}
                      <span class="px-2.5 py-0.5 rounded-full bg-rose-500 text-white font-black text-[10px] animate-pulse">
                        ● LIVE {match.currentMinute || '34'}'
                      </span>
                    {:else if match.status === 'FINISHED' || match.status === 'FT'}
                      <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-800 border border-emerald-500/30 font-bold text-[10px]">
                        FT (Selesai)
                      </span>
                    {:else}
                      <span class="px-2.5 py-0.5 rounded-full bg-brand-500/15 text-brand-900 font-bold text-[10px]">
                        {match.matchDate ? match.matchDate.split(' ')[0] : 'Terjadwal'}
                      </span>
                    {/if}
                  </div>

                  <!-- Team & Scoreboard Section with Logos -->
                  <div class="py-5 flex items-center justify-between gap-3">
                    
                    <!-- Home Team -->
                    <div class="flex-1 min-w-0 text-center space-y-2">
                      <img 
                        src={match.homeTeam?.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80"} 
                        alt={match.homeTeam?.name || 'Home'} 
                        class="w-12 h-12 rounded-2xl mx-auto object-cover border border-black/10 shadow-sm group-hover:scale-105 transition"
                        on:error={(e) => { const img = e.currentTarget; if (img instanceof HTMLImageElement) img.src = '/pfd.jpeg'; }}
                      />
                      <div class="font-host-grotesk font-bold text-sm text-black truncate" title={match.homeTeam?.name}>
                        {match.homeTeam?.name || 'Home Team'}
                      </div>
                      <span class="text-[10px] text-black/40 font-host-grotesk uppercase font-semibold block">Home</span>
                    </div>

                    <!-- Score Box -->
                    <div class="px-4 py-2.5 rounded-2xl bg-[#0d0d0d] text-white font-tilt-warp text-2xl flex-shrink-0 shadow-md text-center min-w-[76px]">
                      {#if match.status === 'FINISHED' || match.status === 'FT' || match.status === 'LIVE'}
                        {match.homeScore} : {match.awayScore}
                      {:else}
                        <span class="text-xs text-white/60 font-host-grotesk block">{match.matchDate ? match.matchDate.split(' ')[1] : 'VS'}</span>
                      {/if}
                    </div>

                    <!-- Away Team -->
                    <div class="flex-1 min-w-0 text-center space-y-2">
                      <img 
                        src={match.awayTeam?.logoUrl || "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80"} 
                        alt={match.awayTeam?.name || 'Away'} 
                        class="w-12 h-12 rounded-2xl mx-auto object-cover border border-black/10 shadow-sm group-hover:scale-105 transition"
                        on:error={(e) => { const img = e.currentTarget; if (img instanceof HTMLImageElement) img.src = '/pfd.jpeg'; }}
                      />
                      <div class="font-host-grotesk font-bold text-sm text-black truncate" title={match.awayTeam?.name}>
                        {match.awayTeam?.name || 'Away Team'}
                      </div>
                      <span class="text-[10px] text-black/40 font-host-grotesk uppercase font-semibold block">Away</span>
                    </div>

                  </div>

                  <!-- Goalscorers & Events Preview -->
                  {#if match.events && match.events.length > 0}
                    <div class="p-3 rounded-2xl bg-[#fafafa] border border-black/5 text-[11px] font-host-grotesk space-y-1 mt-2">
                      {#each match.events.slice(0, 3) as ev}
                        <div class="flex items-center justify-between text-black/70">
                          <span class="truncate">
                            {#if ev.eventType === 'GOAL'}⚽ {ev.playerName}{:else if ev.eventType === 'YELLOW_CARD'}🟨 {ev.playerName}{:else if ev.eventType === 'RED_CARD'}🟥 {ev.playerName}{:else}{ev.playerName}{/if}
                          </span>
                          <span class="font-mono font-bold text-black/40 ml-2">{ev.minute}'</span>
                        </div>
                      {/each}
                    </div>
                  {/if}
                </div>

                <!-- Footer: Venue & Action Button -->
                <div class="pt-3 border-t border-black/10 space-y-3">
                  <div class="flex items-center justify-between text-xs font-host-grotesk text-black/60">
                    <span class="truncate flex items-center space-x-1">
                      <span>📍</span>
                      <span class="truncate">{match.venue || 'GOR Sadurengas Paser'}</span>
                    </span>
                    <span class="font-semibold text-black/40 flex-shrink-0">
                      {match.matchDate ? match.matchDate.split(' ')[1] : '14:00'} WITA
                    </span>
                  </div>

                  <button 
                    type="button"
                    on:click={() => openDetailModal(match)}
                    class="w-full py-2 rounded-xl bg-black/5 hover:bg-black text-black hover:text-white font-host-grotesk text-xs font-bold transition flex items-center justify-center space-x-1.5"
                  >
                    <span>📄 Lembar Berita Acara / DSP</span>
                    <span>&rarr;</span>
                  </button>
                </div>

              </div>
            {/each}
          </div>

          <!-- Load More Button for Matches if needed -->
          {#if visibleMatchesCount < filteredMatches.length}
            <div class="flex justify-center pt-6">
              <button 
                type="button"
                on:click={loadMore}
                class="px-8 py-3.5 rounded-2xl bg-black text-white hover:bg-neutral-800 font-host-grotesk text-xs font-bold uppercase tracking-wider transition shadow-lg flex items-center space-x-2"
              >
                <span>Tampilkan Lebih Banyak Laga ({filteredMatches.length - visibleMatchesCount} tersisa)</span>
                <span>↓</span>
              </button>
            </div>
          {/if}
        {/if}

      </div>

    <!-- 2. STANDINGS TAB -->
    {:else if activeTab === 'STANDINGS'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Klasemen Resmi Liga AAFI Paser</h3>
          <p class="text-xs text-black/60 font-host-grotesk mt-1">
            Perhitungan otomatis poin, head-to-head, selisih gol, dan nilai disiplin kartu sesuai regulasi resmi.
          </p>
        </div>
        <StandingsTable standings={dynamicStandings} />
      </div>

    <!-- 3. TOP SCORER TAB -->
    {:else if activeTab === 'TOPSCORER'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Top Skor & Rekap Disiplin Kartu</h3>
          <p class="text-xs text-black/60 font-host-grotesk mt-1">
            Akumulasi gol dan kartu kuning/merah pemain resmi seluruh pekan pertandingan.
          </p>
        </div>
        <TopScorers scorers={dynamicTopScorers} />
      </div>

    <!-- 4. BRACKET TAB -->
    {:else if activeTab === 'BRACKET'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Bagan Fase Gugur / Turnamen Championship</h3>
          <p class="text-xs text-black/60 font-host-grotesk mt-1">
            Skema babak perempat final, semifinal hingga partai puncak final Piala Paser Futsal.
          </p>
        </div>
        <TournamentBracket />
      </div>
    {/if}

  </div>
</div>

<!-- Match Detail / DSP Modal -->
{#if selectedDetailMatch}
  <div class="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
    <div class="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-6 border border-black/10">
      
      <div class="flex items-center justify-between pb-4 border-b border-black/10">
        <div>
          <span class="text-[10px] font-bold uppercase tracking-wider text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full">
            {selectedDetailMatch.phase || 'Pekan Liga'} • {selectedDetailMatch.ageCategory}
          </span>
          <h3 class="font-tilt-warp text-2xl text-black mt-1">
            {selectedDetailMatch.homeTeam?.name} vs {selectedDetailMatch.awayTeam?.name}
          </h3>
        </div>
        <button 
          type="button" 
          on:click={closeDetailModal}
          class="w-8 h-8 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center text-black font-bold"
        >
          ✕
        </button>
      </div>

      <!-- Score Snapshot -->
      <div class="p-6 rounded-2xl bg-neutral-900 text-white flex items-center justify-between">
        <div class="text-center flex-1">
          <div class="font-bold text-base">{selectedDetailMatch.homeTeam?.name}</div>
          <span class="text-xs text-white/60">Tuan Rumah</span>
        </div>
        <div class="font-tilt-warp text-3xl px-6 text-amber-400">
          {selectedDetailMatch.status === 'FT' || selectedDetailMatch.status === 'LIVE' ? `${selectedDetailMatch.homeScore} - ${selectedDetailMatch.awayScore}` : 'VS'}
        </div>
        <div class="text-center flex-1">
          <div class="font-bold text-base">{selectedDetailMatch.awayTeam?.name}</div>
          <span class="text-xs text-white/60">Tamu</span>
        </div>
      </div>

      <!-- Details Matrix -->
      <div class="space-y-3 text-xs font-host-grotesk text-black/70">
        <div class="flex justify-between py-2 border-b border-black/5">
          <span class="font-bold text-black">Waktu & Tanggal:</span>
          <span>{selectedDetailMatch.matchDate} WITA</span>
        </div>
        <div class="flex justify-between py-2 border-b border-black/5">
          <span class="font-bold text-black">Venue Pertandingan:</span>
          <span>{selectedDetailMatch.venue}</span>
        </div>
        <div class="flex justify-between py-2 border-b border-black/5">
          <span class="font-bold text-black">Perangkat Pertandingan:</span>
          <span>{selectedDetailMatch.referee1 || 'Wasit FFI Paser'}</span>
        </div>
        <div class="flex justify-between py-2 border-b border-black/5">
          <span class="font-bold text-black">Status Pertandingan:</span>
          <span class="font-bold {selectedDetailMatch.status === 'FT' ? 'text-emerald-600' : 'text-blue-600'}">
            {selectedDetailMatch.status === 'FT' ? 'Selesai (Full Time)' : 'Terjadwal Resmi'}
          </span>
        </div>
      </div>

      <div class="pt-4 border-t border-black/10 flex justify-end">
        <button 
          type="button" 
          on:click={closeDetailModal}
          class="px-6 py-2.5 rounded-full bg-black text-white font-host-grotesk text-xs font-bold uppercase hover:bg-black/80 transition"
        >
          Tutup Rincian
        </button>
      </div>

    </div>
  </div>
{/if}

<script lang="ts">
  import { matchesStore, standingsStore, competitionsStore, academiesStore, playersStore, computeStandingsFromMatches, computeTopScorers } from "$lib/stores/futsal";
  import StandingsTable from "$lib/components/StandingsTable.svelte";
  import TopScorers from "$lib/components/TopScorers.svelte";
  import TournamentBracket from "$lib/components/TournamentBracket.svelte";
  import type { Match } from "$lib/types";

  let activeTab: "MATCHES" | "STANDINGS" | "TOPSCORER" | "BRACKET" = "MATCHES";
  let selectedRound: string = "ALL";

  $: dynamicStandings = $standingsStore && $standingsStore.length > 0 ? $standingsStore : computeStandingsFromMatches($matchesStore, $academiesStore);
  $: dynamicTopScorers = computeTopScorers($matchesStore, $playersStore, $academiesStore);

  const roundOptions = [
    { id: "ALL", label: "Semua Pekan" },
    { id: "Pekan 1", label: "Pekan 1 (Putaran 1)" },
    { id: "Pekan 2", label: "Pekan 2 (Putaran 1)" },
    { id: "Pekan 3", label: "Pekan 3 (Putaran 1)" },
    { id: "Pekan 4", label: "Pekan 4 (Putaran 1)" },
    { id: "Pekan 5", label: "Pekan 5 (Putaran 1)" },
    { id: "Pekan 6", label: "Pekan 6 (Putaran 1)" },
    { id: "Pekan 7", label: "Pekan 7 (Putaran 1)" },
    { id: "Pekan 8", label: "Pekan 8 (Putaran 1)" },
    { id: "Pekan 9", label: "Pekan 9 (Putaran 1)" },
    { id: "Pekan 10", label: "Pekan 10 (Putaran 2 Home-Away)" },
    { id: "Pekan 11", label: "Pekan 11 (Putaran 2)" },
    { id: "Pekan 12", label: "Pekan 12 (Putaran 2)" },
    { id: "Pekan 13", label: "Pekan 13 (Putaran 2)" },
    { id: "Pekan 14", label: "Pekan 14 (Putaran 2)" },
    { id: "Pekan 15", label: "Pekan 15 (Putaran 2)" },
    { id: "Pekan 16", label: "Pekan 16 (Putaran 2)" },
    { id: "Pekan 17", label: "Pekan 17 (Putaran 2)" },
    { id: "Pekan 18", label: "Pekan 18 (Putaran 2 Final)" },
  ];

  $: filteredMatches = $matchesStore.filter(m => {
    if (selectedRound === "ALL") return true;
    return m.phase === selectedRound || (m.round && m.round.includes(selectedRound));
  });
</script>

<svelte:head>
  <title>Match Center & Klasemen Paser Futsal Dev 2026</title>
  <meta name="description" content="Pusat live score pertandingan, jadwal pekan 1-18 liga 10 tim home-away, klasemen fairplay, dan top skor resmi." />
</svelte:head>

<div class="relative w-full overflow-hidden bg-[#fafafa] min-h-screen pt-24 pb-20 px-6">
  <div class="max-w-[1440px] mx-auto space-y-10">
    
    <!-- Hero Banner -->
    <div class="bg-[#0d0d0d] text-[#fafafa] rounded-3xl p-8 sm:p-12 shadow-2xl space-y-4">
      <div class="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-semibold uppercase tracking-wider font-host-grotesk border border-white/15">
        <span class="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
        <span>Match Center & Pusat Data Liga</span>
      </div>
      <h1 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-white">
        Jadwal, Skor & Klasemen
      </h1>
      <p class="font-host-grotesk text-white/70 text-base max-w-2xl">
        Pantau jalannya Liga Paser Futsal U-16 (Sistem Home & Away 18 Pekan), live match feed, kartu pencetak gol, dan klasemen poin fairplay.
      </p>
    </div>

    <!-- Navigation Tabs -->
    <div class="flex flex-wrap items-center gap-2 border-b border-black/10 pb-4">
      <button 
        type="button"
        on:click={() => activeTab = 'MATCHES'}
        class="px-5 py-2.5 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition {activeTab === 'MATCHES' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        ⚽ Jadwal & Live Score ({filteredMatches.length})
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'STANDINGS'}
        class="px-5 py-2.5 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition {activeTab === 'STANDINGS' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        📊 Klasemen Liga (10 Tim)
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'TOPSCORER'}
        class="px-5 py-2.5 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition {activeTab === 'TOPSCORER' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        👟 Top Skor & Disiplin
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'BRACKET'}
        class="px-5 py-2.5 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition {activeTab === 'BRACKET' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        🏆 Bagan Sistem Gugur
      </button>
    </div>

    <!-- 1. MATCHES TAB -->
    {#if activeTab === 'MATCHES'}
      <div class="space-y-6">
        <!-- Round Filter -->
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-2xl border border-black/10 shadow-sm">
          <span class="text-xs font-bold font-host-grotesk text-black uppercase">Pilih Pekan Pertandingan:</span>
          <select 
            bind:value={selectedRound}
            class="bg-[#fafafa] border border-black/20 rounded-xl px-4 py-2 text-xs font-bold font-host-grotesk text-black focus:outline-none focus:border-black"
          >
            {#each roundOptions as opt}
              <option value={opt.id}>{opt.label}</option>
            {/each}
          </select>
        </div>

        <!-- Matches Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {#each filteredMatches as match}
            <div class="bg-white rounded-3xl border border-black/10 p-6 shadow-sm hover:shadow-xl transition space-y-4">
              <!-- Top Row -->
              <div class="flex items-center justify-between text-xs font-host-grotesk">
                <span class="font-bold text-black/50 uppercase">{match.ageCategory} • {match.phase || 'Liga Paser'}</span>
                {#if match.status === 'LIVE'}
                  <span class="px-2.5 py-0.5 rounded-full bg-rose-500 text-white font-black text-[10px] animate-pulse">
                    ● LIVE {match.currentMinute || match.minute || '34'}'
                  </span>
                {:else if match.status === 'FINISHED' || match.status === 'FT'}
                  <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-800 border border-emerald-500/30 font-bold text-[10px]">
                    FT (Selesai)
                  </span>
                {:else}
                  <span class="px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-900 font-bold text-[10px]">
                    {match.matchDate || 'Terjadwal'}
                  </span>
                {/if}
              </div>

              <!-- Score Area -->
              <div class="py-4 border-y border-black/10 flex items-center justify-between">
                <!-- Home Team -->
                <div class="flex-1 min-w-0 pr-2 space-y-1">
                  <div class="font-host-grotesk font-bold text-base text-black truncate">{match.homeTeam.name}</div>
                  <span class="text-[10px] text-black/40 font-host-grotesk font-semibold block">Tuan Rumah (Home)</span>
                </div>

                <!-- Center Score Box -->
                <div class="px-4 py-2 rounded-2xl bg-[#0d0d0d] text-white font-tilt-warp text-2xl flex-shrink-0 shadow-md">
                  {#if match.status === 'FINISHED' || match.status === 'FT' || match.status === 'LIVE'}
                    {match.homeScore} : {match.awayScore}
                  {:else}
                    <span class="text-xs text-white/50 font-host-grotesk">VS</span>
                  {/if}
                </div>

                <!-- Away Team -->
                <div class="flex-1 min-w-0 pl-2 text-right space-y-1">
                  <div class="font-host-grotesk font-bold text-base text-black truncate">{match.awayTeam.name}</div>
                  <span class="text-[10px] text-black/40 font-host-grotesk font-semibold block">Tamu (Away)</span>
                </div>
              </div>

              <!-- Match Events if any -->
              {#if match.events && match.events.length > 0}
                <div class="p-2.5 rounded-xl bg-[#fafafa] border border-black/5 text-[11px] font-host-grotesk space-y-1">
                  {#each match.events.slice(0, 4) as ev}
                    <div class="flex items-center justify-between text-black/70">
                      <span class="truncate">
                        {#if ev.eventType === 'GOAL'}⚽ {ev.playerName}{:else if ev.eventType === 'YELLOW_CARD'}🟨 {ev.playerName}{:else if ev.eventType === 'RED_CARD'}🟥 {ev.playerName}{:else}{ev.playerName}{/if}
                      </span>
                      <span class="font-mono font-bold text-black/40 ml-2">{ev.minute}'</span>
                    </div>
                  {/each}
                </div>
              {/if}

              <!-- Location & Referee Details -->
              <div class="space-y-1 text-xs font-host-grotesk text-black/60 pt-1">
                <div class="flex items-center justify-between">
                  <span class="truncate">📍 {match.venue}</span>
                </div>
                {#if match.referee1 || match.referee}
                  <div class="text-[11px] text-black/40">
                    Wasit: {match.referee1 || match.referee}
                  </div>
                {/if}
              </div>
            </div>
          {/each}
        </div>
      </div>

    <!-- 2. STANDINGS TAB -->
    {:else if activeTab === 'STANDINGS'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Klasemen Resmi Liga Paser U-16</h3>
          <p class="text-xs text-black/60 font-host-grotesk mt-1">Perhitungan otomatis poin, head-to-head, selisih gol, dan fairplay kartu.</p>
        </div>
        <StandingsTable standings={dynamicStandings} />
      </div>

    <!-- 3. TOP SCORER TAB -->
    {:else if activeTab === 'TOPSCORER'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Daftar Pencetak Gol Terbanyak (Top Skor)</h3>
          <p class="text-xs text-black/60 font-host-grotesk mt-1">Akumulasi gol dan assist pemain resmi seluruh kompetisi.</p>
        </div>
        <TopScorers scorers={dynamicTopScorers} />
      </div>

    <!-- 4. BRACKET TAB -->
    {:else if activeTab === 'BRACKET'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Bagan Fase Gugur / Knockout Stage</h3>
          <p class="text-xs text-black/60 font-host-grotesk mt-1">Skema babak 16 besar, perempat final, semifinal hingga partai puncak final.</p>
        </div>
        <TournamentBracket />
      </div>
    {/if}

  </div>
</div>

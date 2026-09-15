<script lang="ts">
  import { onMount } from "svelte";
  import StandingsTable from "$lib/components/StandingsTable.svelte";
  import TopScorers from "$lib/components/TopScorers.svelte";
  import TournamentBracket from "$lib/components/TournamentBracket.svelte";
  import { standingsStore, matchesStore, academiesStore, playersStore, computeStandingsFromMatches, computeTopScorers, computeFairplay, computeSuspensions, syncStandings } from "$lib/stores/futsal";
  import { fetchFullStandings } from "$lib/api";
  import type { PointSystemRule, StandingRow, Competition } from "$lib/types";

  // Tab State: 'STANDINGS' | 'TOPSCORER' | 'FAIRPLAY' | 'H2H' | 'BRACKET'
  let activeTab: "STANDINGS" | "TOPSCORER" | "FAIRPLAY" | "H2H" | "BRACKET" = "STANDINGS";

  let selectedCompetitionId = "comp-1";
  let selectedCategory = "U16";
  let isLoading = false;

  // Dynamically computed stats
  $: dynamicStandings = $standingsStore && $standingsStore.length > 0 ? $standingsStore : computeStandingsFromMatches($matchesStore, $academiesStore);
  $: topScorersList = computeTopScorers($matchesStore, $playersStore, $academiesStore);
  $: fairplayList = computeFairplay($matchesStore, $academiesStore);
  $: suspensionsList = computeSuspensions($matchesStore, $playersStore);

  // Dynamic Highlights
  $: leader = dynamicStandings[0] || { teamName: "TPFA Futsal", points: 15, won: 5 };
  $: topScorerLeader = topScorersList[0] || { playerName: "M. Rizky Pratama", teamName: "TPFA", goals: 8, assists: 3 };
  $: fairplayLeader = fairplayList[0] || { academyName: "TPFA Futsal", yellowCards: 2, redCards: 0 };

  // Dynamic H2H Match Score
  function getH2HResult(homeAcadId: string, awayAcadId: string) {
    if (homeAcadId === awayAcadId) return "—";
    const m = $matchesStore.find(match => 
      (match.homeTeam?.id === homeAcadId || match.homeTeam?.academyId === homeAcadId || (match.homeTeam?.name && match.homeTeam.name.toLowerCase().includes(homeAcadId.replace('acad-', '').toLowerCase()))) &&
      (match.awayTeam?.id === awayAcadId || match.awayTeam?.academyId === awayAcadId || (match.awayTeam?.name && match.awayTeam.name.toLowerCase().includes(awayAcadId.replace('acad-', '').toLowerCase()))) &&
      (match.status === "FINISHED" || match.status === "FT" || match.status === "LIVE")
    );
    if (m) {
      return `${m.homeScore} - ${m.awayScore}`;
    }
    return "vs";
  }

  onMount(async () => {
    syncStandings();
    try {
      const res = await fetchFullStandings({});
      if (res?.standings && res.standings.length > 0) {
        standingsStore.set(res.standings);
      }
    } catch {
      // fallback to store
    }
  });
</script>

<svelte:head>
  <title>Klasemen, Top Skor & Disiplin Liga Futsal 2026 | Paser Futsal Dev</title>
  <meta name="description" content="Tabel klasemen lengkap 10 tim liga futsal home-away, top skor, poin fairplay disiplin kartu, dan bagan turnamen gugur." />
</svelte:head>

<div class="relative w-full overflow-hidden bg-[#fafafa] min-h-screen pt-24 pb-20 px-6">
  <div class="max-w-[1440px] mx-auto space-y-10">
    
    <!-- Hero Header Banner -->
    <div class="bg-[#0d0d0d] text-[#fafafa] rounded-3xl p-8 sm:p-12 shadow-2xl space-y-4">
      <div class="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-semibold uppercase tracking-wider font-host-grotesk border border-white/15">
        <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
        <span>📊 Data Resmi & Statistik Terpadu</span>
      </div>
      <h1 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-white">
        Klasemen, Top Skor & Disiplin
      </h1>
      <p class="font-host-grotesk text-white/70 text-base max-w-2xl">
        Informasi peringkat klasemen 10 tim peserta Liga Paser Futsal U-16 (18 Pekan Home-Away), daftar pencetak gol terbanyak, rekor poin fairplay, serta skema fase gugur.
      </p>
    </div>

    <!-- Quick Highlights Cards -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div class="bg-white p-5 rounded-2xl border border-black/10 shadow-sm space-y-1">
        <span class="text-[11px] font-bold text-black/50 uppercase font-host-grotesk">Pemuncak Klasemen</span>
        <div class="font-tilt-warp text-xl sm:text-2xl text-black truncate">{leader.teamName}</div>
        <span class="text-xs text-emerald-600 font-bold font-host-grotesk">{leader.points || 0} Poin • {leader.won || 0} Menang</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-black/10 shadow-sm space-y-1">
        <span class="text-[11px] font-bold text-black/50 uppercase font-host-grotesk">Top Skor Sementara</span>
        <div class="font-tilt-warp text-xl sm:text-2xl text-black truncate">{topScorerLeader.playerName}</div>
        <span class="text-xs text-rose-600 font-bold font-host-grotesk">{topScorerLeader.goals} Gol • {topScorerLeader.assists || 0} Assist</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-black/10 shadow-sm space-y-1">
        <span class="text-[11px] font-bold text-black/50 uppercase font-host-grotesk">Tim Ter-Fairplay</span>
        <div class="font-tilt-warp text-xl sm:text-2xl text-black truncate">{fairplayLeader.academyName}</div>
        <span class="text-xs text-blue-600 font-bold font-host-grotesk">{fairplayLeader.yellowCards} Kuning • {fairplayLeader.redCards} Merah</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-black/10 shadow-sm space-y-1">
        <span class="text-[11px] font-bold text-black/50 uppercase font-host-grotesk">Format Kompetisi</span>
        <div class="font-tilt-warp text-xl sm:text-2xl text-black">18 Pekan Home-Away</div>
        <span class="text-xs text-purple-600 font-bold font-host-grotesk">10 Akademi Paser</span>
      </div>
    </div>

    <!-- Main Navigation Tabs -->
    <div class="flex flex-wrap items-center gap-2 border-b border-black/10 pb-4">
      <button 
        type="button"
        on:click={() => activeTab = 'STANDINGS'}
        class="px-5 py-3 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 {activeTab === 'STANDINGS' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        <span>📊</span>
        <span>Klasemen Liga 10 Tim</span>
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'TOPSCORER'}
        class="px-5 py-3 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 {activeTab === 'TOPSCORER' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        <span>👟</span>
        <span>Top Skor & Assist</span>
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'FAIRPLAY'}
        class="px-5 py-3 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 {activeTab === 'FAIRPLAY' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        <span>⚖️</span>
        <span>Fairplay & Sanksi Kartu</span>
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'H2H'}
        class="px-5 py-3 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 {activeTab === 'H2H' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        <span>⚔️</span>
        <span>Head-to-Head (H2H)</span>
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'BRACKET'}
        class="px-5 py-3 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 {activeTab === 'BRACKET' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        <span>🏆</span>
        <span>Bagan Turnamen Gugur</span>
      </button>
    </div>

    <!-- TAB 1: KLASEMEN LIGA -->
    {#if activeTab === 'STANDINGS'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-black/10">
          <div>
            <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Tabel Klasemen Liga Paser U-16 (10 Tim)</h3>
            <p class="text-xs text-black/60 font-host-grotesk mt-1">
              Sistem Home & Away (Pekan 1 s/d 18). Perhitungan: Menang = 3, Seri Gol = 2, Seri Kacamata = 1, Kalah = 0.
            </p>
          </div>

          <div class="flex items-center space-x-2">
            <span class="text-xs font-bold text-black/60 uppercase font-host-grotesk">Kategori:</span>
            <select 
              bind:value={selectedCategory}
              class="bg-[#fafafa] border border-black/20 rounded-xl px-3 py-1.5 text-xs font-bold text-black focus:outline-none"
            >
              <option value="U16">U-16 (Kelahiran 2010-2011)</option>
              <option value="U14">U-14 (Kelahiran 2012-2013)</option>
            </select>
          </div>
        </div>

        <StandingsTable standings={dynamicStandings} />

        <!-- Tie Breaker Order Legend -->
        <div class="p-4 rounded-2xl bg-[#fafafa] border border-black/5 text-xs font-host-grotesk space-y-1.5">
          <span class="font-bold text-black block">Aturan Penentuan Peringkat Poin Kembar (Tie-Breaker):</span>
          <div class="text-black/60 flex flex-wrap items-center gap-4">
            <span>1. Head-to-Head (H2H)</span>
            <span>2. Selisih Gol (SG)</span>
            <span>3. Produktivitas Gol (GM)</span>
            <span>4. Poin Disiplin Fairplay (Kartu Kuning/Merah)</span>
          </div>
        </div>
      </div>

    <!-- TAB 2: TOP SKOR & ASSIST -->
    {:else if activeTab === 'TOPSCORER'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div class="pb-4 border-b border-black/10">
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Daftar Pencetak Gol Terbanyak (Top Skor)</h3>
          <p class="text-xs text-black/60 font-host-grotesk mt-1">Akumulasi seluruh gol dan assist resmi pertandingan Liga Paser U-16 & Turnamen AAFI.</p>
        </div>
        <TopScorers scorers={topScorersList} />
      </div>

    <!-- TAB 3: FAIRPLAY & DISIPLIN -->
    {:else if activeTab === 'FAIRPLAY'}
      <div class="space-y-6">
        
        <!-- Suspension Alert Box -->
        <div class="bg-white rounded-3xl border border-rose-500/20 p-6 shadow-sm space-y-4">
          <div class="flex items-center space-x-2 text-rose-700 font-bold font-host-grotesk text-sm">
            <span>⚠️</span>
            <span>Daftar Pemain Terkena Larangan Bertanding (Sanksi Pekan Ini)</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            {#each suspensionsList as susp}
              <div class="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/20 flex items-center justify-between text-xs font-host-grotesk">
                <div class="flex items-center space-x-3">
                  <span class="text-2xl">{susp.icon}</span>
                  <div>
                    <div class="font-bold text-black text-sm">{susp.playerName}</div>
                    <div class="text-black/60">{susp.teamName} • {susp.reason}</div>
                  </div>
                </div>
                <span class="px-2.5 py-1 rounded-full bg-rose-500 text-white font-bold text-[10px]">
                  Absen: {susp.banMatch}
                </span>
              </div>
            {/each}
          </div>
        </div>

        <!-- Fairplay Ranking Table -->
        <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-4">
          <div>
            <h3 class="font-tilt-warp text-2xl text-black">Klasemen Poin Fairplay & Rekor Disiplin</h3>
            <p class="text-xs text-black/60 font-host-grotesk mt-1">
              Perhitungan poin penalti: Kartu Kuning (-1 poin) & Kartu Merah (-3 poin). Tim dengan poin penalti terendah memuncaki peringkat fairplay.
            </p>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs font-host-grotesk">
              <thead class="bg-black/5 text-black font-bold uppercase border-b border-black/10">
                <tr>
                  <th class="py-3 px-4 text-center">Rank</th>
                  <th class="py-3 px-4">Nama Akademi / Tim</th>
                  <th class="py-3 px-4 text-center">🟨 Kartu Kuning</th>
                  <th class="py-3 px-4 text-center">🟥 Kartu Merah</th>
                  <th class="py-3 px-4 text-center">Total Penalti</th>
                  <th class="py-3 px-4 text-center">Status Fairplay</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-black/10">
                {#each fairplayList as fp}
                  <tr class="hover:bg-black/5 transition">
                    <td class="py-3 px-4 text-center font-bold font-tilt-warp">#{fp.rank}</td>
                    <td class="py-3 px-4 font-bold text-black text-sm">{fp.academyName}</td>
                    <td class="py-3 px-4 text-center font-bold text-amber-600">{fp.yellowCards}</td>
                    <td class="py-3 px-4 text-center font-bold text-rose-600">{fp.redCards}</td>
                    <td class="py-3 px-4 text-center font-mono font-bold text-black">{fp.penaltyPoints} Pts</td>
                    <td class="py-3 px-4 text-center">
                      <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase {fp.status === 'EXCELLENT' ? 'bg-emerald-500/15 text-emerald-800' : fp.status === 'GOOD' ? 'bg-blue-500/15 text-blue-800' : fp.status === 'WARNING' ? 'bg-amber-500/15 text-amber-800' : 'bg-rose-500/15 text-rose-800'}">
                        {fp.status}
                      </span>
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    <!-- TAB 4: HEAD TO HEAD MATRIX -->
    {:else if activeTab === 'H2H'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Matriks Pertemuan Langsung (Head-to-Head)</h3>
          <p class="text-xs text-black/60 font-host-grotesk mt-1">Hasil skor laga antar sesama tim 10 peserta Liga Paser Futsal U-16.</p>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-center text-xs font-host-grotesk border-collapse">
            <thead>
              <tr class="bg-black text-white font-bold text-[11px]">
                <th class="py-2.5 px-3 text-left">Tim (Home / Away)</th>
                {#each $academiesStore as acad}
                  <th class="py-2.5 px-2 truncate max-w-[80px]" title={acad.name}>{acad.name.substring(0, 6)}</th>
                {/each}
              </tr>
            </thead>
            <tbody class="divide-y divide-black/10">
              {#each $academiesStore as rowAcad, rowIdx}
                <tr class="hover:bg-black/5 transition">
                  <td class="py-2.5 px-3 font-bold text-black text-left truncate max-w-[140px]">{rowAcad.name}</td>
                  {#each $academiesStore as colAcad, colIdx}
                    <td class="py-2 px-2 font-mono text-[11px] {rowIdx === colIdx ? 'bg-black/10 text-black/30' : 'text-black'}">
                      {getH2HResult(rowAcad.id, colAcad.id)}
                    </td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>

    <!-- TAB 5: BRACKET -->
    {:else if activeTab === 'BRACKET'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Bagan Fase Gugur Turnamen</h3>
          <p class="text-xs text-black/60 font-host-grotesk mt-1">Skema bagan sistem gugur piala dan turnamen antar zona.</p>
        </div>
        <TournamentBracket />
      </div>
    {/if}

  </div>
</div>

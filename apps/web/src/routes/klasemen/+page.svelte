<script lang="ts">
  import { onMount } from "svelte";
  import StandingsTable from "$lib/components/StandingsTable.svelte";
  import TopScorers from "$lib/components/TopScorers.svelte";
  import TournamentBracket from "$lib/components/TournamentBracket.svelte";
  import { standingsStore } from "$lib/stores/futsal";
  import { fetchStandings } from "$lib/api";
  import { mockTopScorers, mockGroupAStandings, mockGroupBStandings } from "$lib/mock-data";
  import type { PointSystemRule, AgeCategory } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  const categories: AgeCategory[] = ["U10", "U12", "U14", "U16", "U18", "SENIOR"];
  let competitionFormat: "LEAGUE_SINGLE_ROUND" | "LEAGUE_HOME_AWAY" | "GROUPS" | "KNOCKOUT" = "LEAGUE_SINGLE_ROUND";
  let activeGroup: "ALL" | "GRUP_A" | "GRUP_B" = "ALL";
  let selectedCategory: AgeCategory = "U16";
  let globalPointRule: PointSystemRule = "AAFI_3_2_1_0"; // Default AAFI Shootout rule

  onMount(async () => {
    const standings = await fetchStandings();
    if (standings && standings.length > 0) {
      standingsStore.set(standings);
    }
  });
</script>

<svelte:head>
  <title>Klasemen & Format Turnamen | AAFI Superadmin</title>
</svelte:head>

<div class="space-y-6">
  <!-- Page Header -->
  <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <div class="flex items-center space-x-2">
        <span class="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 text-[10px] font-bold uppercase tracking-wider border border-brand-400/30">
          Engine Multi-Format Liga & Turnamen
        </span>
      </div>
      <h2 class="text-xl font-bold text-white font-heading mt-1">Klasemen Kompetisi & Bagan Turnamen</h2>
      <p class="text-xs text-teal-200/60">Mendukung Liga 1 Putaran (Seri Netral Grassroots), Liga Home-Away, Fase Grup, dan Sistem Gugur</p>
    </div>

    <!-- Competition Format Selector Buttons -->
    <div class="flex flex-wrap items-center gap-2">
      <div class="flex flex-wrap p-1 rounded-2xl bg-navy-900 border border-brand-500/20 shadow-md text-xs gap-1">
        
        <!-- Option 1: Liga 1 Putaran (Tanpa Home Away - Grassroots AAFI) -->
        <button 
          on:click={() => competitionFormat = 'LEAGUE_SINGLE_ROUND'}
          class="px-3 py-1.5 rounded-xl font-bold transition flex items-center space-x-1 {competitionFormat === 'LEAGUE_SINGLE_ROUND' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 shadow-md font-black' : 'text-teal-200/70 hover:text-white'}"
          title="Liga 1 Putaran / Seri Terpusat Venue Netral (Tanpa Home Away) - Standar Grassroots & Hemat Biaya"
        >
          <span>🏆 Liga 1 Putaran (Tanpa H/A)</span>
        </button>

        <!-- Option 2: Liga 2 Putaran Home & Away -->
        <button 
          on:click={() => competitionFormat = 'LEAGUE_HOME_AWAY'}
          class="px-3 py-1.5 rounded-xl font-bold transition flex items-center space-x-1 {competitionFormat === 'LEAGUE_HOME_AWAY' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 shadow-md font-black' : 'text-teal-200/70 hover:text-white'}"
          title="Liga Penuh 2 Putaran (Sistem Kandang & Tandang)"
        >
          <span>🏟️ Liga 2 Putaran (H & A)</span>
        </button>

        <!-- Option 3: Fase Grup + Knockout -->
        <button 
          on:click={() => competitionFormat = 'GROUPS'}
          class="px-3 py-1.5 rounded-xl font-bold transition flex items-center space-x-1 {competitionFormat === 'GROUPS' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 shadow-md font-black' : 'text-teal-200/70 hover:text-white'}"
        >
          <span>🛡️ Fase Grup (Setengah Komp)</span>
        </button>

        <!-- Option 4: Knockout Bracket -->
        <button 
          on:click={() => competitionFormat = 'KNOCKOUT'}
          class="px-3 py-1.5 rounded-xl font-bold transition flex items-center space-x-1 {competitionFormat === 'KNOCKOUT' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 shadow-md font-black' : 'text-teal-200/70 hover:text-white'}"
        >
          <span>⚔️ Bagan Babak Gugur</span>
        </button>

      </div>
    </div>
  </div>

  <!-- Filter & Settings Bar (Age Category & Point Rule) -->
  <div class="p-4 rounded-2xl bg-navy-950/80 border border-brand-500/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs">
    
    <!-- Age Category Selector -->
    <div class="flex items-center space-x-2">
      <span class="font-bold text-teal-300">Kelompok Usia:</span>
      <div class="flex flex-wrap gap-1">
        {#each categories as cat}
          <button 
            type="button"
            on:click={() => selectedCategory = cat}
            class="px-2.5 py-1 rounded-xl font-bold transition {selectedCategory === cat ? 'bg-brand-500 text-navy-950 shadow-sm' : 'bg-navy-900 text-teal-200/60 hover:text-white border border-brand-500/15'}"
          >
            {cat}
          </button>
        {/each}
      </div>
    </div>

    <!-- Point System Rule Switcher -->
    <div class="flex items-center space-x-2">
      <span class="font-bold text-teal-300">Aturan Poin:</span>
      <select 
        bind:value={globalPointRule}
        class="bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-1.5 text-xs text-brand-300 font-bold focus:outline-none focus:border-brand-400"
      >
        <option value="AAFI_3_2_1_0">⚡ Format AAFI: Menang (3), M.Penalti (2), K.Penalti (1), Kalah (0)</option>
        <option value="STANDARD_3_1_0">🌐 Format Standar FIFA: Menang (3), Seri (1), Kalah (0)</option>
      </select>
    </div>

  </div>

  <!-- Format Description Alert Banner -->
  {#if competitionFormat === 'LEAGUE_SINGLE_ROUND'}
    <div class="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 flex items-start space-x-3 text-xs text-emerald-200">
      <span class="text-xl">🌱</span>
      <div>
        <strong class="text-white block">Model Liga 1 Putaran / Seri Terpusat (Grassroots & Youth AAFI Standard)</strong>
        <p class="text-teal-200/80 mt-0.5 leading-relaxed">
          Setiap akademi saling bertemu <strong>1 kali saja (Single Round-Robin)</strong> di venue netral terpusat (Seri Pekanan) tanpa format kandang-tandang (Home/Away). Format ini dirancang khusus untuk efisiensi biaya akomodasi & transportasi pembinaan usia dini.
        </p>
      </div>
    </div>
  {:else if competitionFormat === 'LEAGUE_HOME_AWAY'}
    <div class="p-4 rounded-2xl bg-blue-500/10 border border-blue-400/30 flex items-start space-x-3 text-xs text-blue-200">
      <span class="text-xl">🏟️</span>
      <div>
        <strong class="text-white block">Model Liga 2 Putaran (Home & Away / Kandang & Tandang)</strong>
        <p class="text-teal-200/80 mt-0.5 leading-relaxed">
          Setiap tim bertanding <strong>2 kali pertemuan</strong> (Putaran 1 & Putaran 2) dengan sistem rotasi homebase kandang dan tandang penuh.
        </p>
      </div>
    </div>
  {/if}

  <!-- Main View based on Competition Format -->
  {#if competitionFormat === 'LEAGUE_SINGLE_ROUND' || competitionFormat === 'LEAGUE_HOME_AWAY'}
    <!-- LEAGUE SYSTEM -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-8">
        <StandingsTable 
          standings={$standingsStore} 
          title={competitionFormat === 'LEAGUE_SINGLE_ROUND' ? `Klasemen Liga 1 Putaran (${selectedCategory}) - Seri Terpusat AAFI` : `Klasemen Liga Penuh Home & Away (${selectedCategory})`}
          pointRule={globalPointRule}
        />
      </div>
      <div class="lg:col-span-4">
        <TopScorers scorers={mockTopScorers} />
      </div>
    </div>

  {:else if competitionFormat === 'GROUPS'}
    <!-- GROUP STAGE SYSTEM (Grup A, Grup B, etc) -->
    <div class="space-y-6">
      <div class="flex items-center space-x-2 pb-2">
        <span class="text-xs font-bold text-teal-200">Pilih Grup:</span>
        <div class="flex space-x-1.5">
          <button 
            on:click={() => activeGroup = "ALL"}
            class="px-3 py-1 rounded-xl text-xs font-bold transition {activeGroup === 'ALL' ? 'bg-brand-500 text-navy-950 font-black shadow' : 'bg-navy-900 text-teal-200/70'}"
          >
            Semua Grup
          </button>
          <button 
            on:click={() => activeGroup = "GRUP_A"}
            class="px-3 py-1 rounded-xl text-xs font-bold transition {activeGroup === 'GRUP_A' ? 'bg-brand-500 text-navy-950 font-black shadow' : 'bg-navy-900 text-teal-200/70'}"
          >
            Grup A (Wilayah Barat)
          </button>
          <button 
            on:click={() => activeGroup = "GRUP_B"}
            class="px-3 py-1 rounded-xl text-xs font-bold transition {activeGroup === 'GRUP_B' ? 'bg-brand-500 text-navy-950 font-black shadow' : 'bg-navy-900 text-teal-200/70'}"
          >
            Grup B (Wilayah Timur)
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 {activeGroup === 'ALL' ? 'lg:grid-cols-2' : 'grid-cols-1'} gap-6">
        {#if activeGroup === "ALL" || activeGroup === "GRUP_A"}
          <StandingsTable 
            standings={mockGroupAStandings} 
            title="Grup A - Kategori {selectedCategory}" 
            pointRule={globalPointRule}
          />
        {/if}

        {#if activeGroup === "ALL" || activeGroup === "GRUP_B"}
          <StandingsTable 
            standings={mockGroupBStandings} 
            title="Grup B - Kategori {selectedCategory}" 
            pointRule={globalPointRule}
          />
        {/if}
      </div>

      <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 text-xs text-teal-200/70 space-y-2">
        <h4 class="font-bold text-white text-sm">💡 Regulasi Kelolosan Babak Grup:</h4>
        <p>• Peringkat 1 & 2 dari masing-masing grup (Juara & Runner-Up) otomatis lolos ke Babak Semifinal / Babak Gugur Nasional.</p>
        <p>• Jika terdapat poin kembar (*tie-point*), sistem menggunakan urutan tie-breaker: <strong>Head-to-Head &rarr; Selisih Gol &rarr; Produktivitas Gol &rarr; Fairplay Disiplin</strong>.</p>
      </div>
    </div>

  {:else}
    <!-- KNOCKOUT SYSTEM (Single Elimination Tournament Bracket) -->
    <div class="space-y-6">
      <TournamentBracket title="Bagan Babak Gugur Nasional (Kategori {selectedCategory}) - Menuju Grand Final" />
    </div>
  {/if}

</div>

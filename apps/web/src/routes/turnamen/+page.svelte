<script lang="ts">
  import TournamentBracket from "$lib/components/TournamentBracket.svelte";
  import StandingsTable from "$lib/components/StandingsTable.svelte";
  import GroupDrawSimulator from "$lib/components/GroupDrawSimulator.svelte";
  import { standingsStore, matchesStore, competitionsStore, academiesStore, computeStandingsFromMatches } from "$lib/stores/futsal";

  export let data: any = undefined;
  export let params: any = undefined;

  let selectedFormat: "KNOCKOUT" | "GROUPS" = "KNOCKOUT";
  let showDrawModal = false;
  let selectedCompId = "";

  $: sortedCompetitions = [...($competitionsStore || [])].sort((a, b) => {
    const timeA = new Date(a.startDate || `${a.season || '2025'}-01-01`).getTime();
    const timeB = new Date(b.startDate || `${b.season || '2025'}-01-01`).getTime();
    return timeB - timeA;
  });

  $: if (!selectedCompId && sortedCompetitions.length > 0) {
    selectedCompId = sortedCompetitions[0].id;
  }
  $: activeComp = sortedCompetitions.find(c => c.id === selectedCompId) || sortedCompetitions[0];

  $: activeMatches = ($matchesStore || []).filter(m => {
    if (!activeComp) return true;
    return m.competitionId === activeComp.id || (m.competitionTitle && m.competitionTitle.toLowerCase().includes(activeComp.title.toLowerCase()));
  });

  $: activeStandings = computeStandingsFromMatches(
    activeMatches.length > 0 ? activeMatches : $matchesStore,
    $academiesStore,
    [],
    activeComp?.pointSystem || "AAFI_3_2_1_0"
  );
</script>

<svelte:head>
  <title>Bagan Babak Gugur & Turnamen | Paser Futsal Dev</title>
  <meta name="description" content="Skema bagan fase sistem gugur, babak perempat final, semifinal, dan final kompetisi resmi Paser." />
</svelte:head>

<div class="min-h-screen bg-[#fafafa] text-[#0d0d0d] pt-24 pb-20 px-6 font-host-grotesk">
  <div class="max-w-[1440px] mx-auto space-y-8">
    
    <!-- Hero Banner -->
    <div class="bg-gradient-to-br from-[#081838] via-[#06142e] to-[#030a17] text-white rounded-3xl p-8 sm:p-10 shadow-2xl border-2 border-brand-500/20 space-y-4">
      <div class="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider border border-brand-400/30">
        <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span>🏆 Skema Fase Gugur & Piala</span>
      </div>
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-white">
            Bagan Babak Gugur Turnamen
          </h1>
          <p class="text-teal-100/70 text-sm sm:text-base max-w-3xl mt-1">
            Visualisasi bagan eliminasi, hasil babak knock-out dari perempat final hingga laga Grand Final dan perebutan tempat ketiga.
          </p>
        </div>
        <div class="flex-shrink-0 flex items-center space-x-2">
          <button 
            type="button"
            on:click={() => showDrawModal = true}
            class="px-5 py-3 rounded-2xl bg-white text-black font-bold text-xs hover:bg-white/90 transition shadow-lg flex items-center space-x-2"
          >
            <span>🎲</span>
            <span>Simulator Undian Grup</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Format Switcher & Competition Pills -->
    <div class="bg-white rounded-3xl p-5 sm:p-6 border border-black/10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
      <!-- Format tabs -->
      <div class="flex items-center space-x-2">
        <button 
          type="button"
          on:click={() => selectedFormat = "KNOCKOUT"}
          class="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 {selectedFormat === 'KNOCKOUT' ? 'bg-black text-white shadow-md' : 'bg-black/5 text-black hover:bg-black/10'}"
        >
          <span>🏆</span>
          <span>Bagan Sistem Gugur</span>
        </button>
        <button 
          type="button"
          on:click={() => selectedFormat = "GROUPS"}
          class="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 {selectedFormat === 'GROUPS' ? 'bg-black text-white shadow-md' : 'bg-black/5 text-black hover:bg-black/10'}"
        >
          <span>📊</span>
          <span>Klasemen Fase Grup</span>
        </button>
      </div>

      <!-- Competition Dropdown / Selection -->
      <div class="flex items-center space-x-2">
        <span class="text-xs font-bold text-black/60 uppercase">Kompetisi:</span>
        <select 
          bind:value={selectedCompId}
          class="px-4 py-2 rounded-xl bg-black/5 text-black border border-black/10 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-black"
        >
          {#each sortedCompetitions as comp}
            <option value={comp.id}>{comp.title}</option>
          {/each}
        </select>
      </div>
    </div>

    <!-- Main Content Area -->
    {#if selectedFormat === "KNOCKOUT"}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm">
        <TournamentBracket />
      </div>
    {:else}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Klasemen Fase Grup: {activeComp?.title || ''}</h3>
          <p class="text-xs text-black/60 mt-1">Perhitungan poin klasemen dari pertandingan fase penyisihan grup.</p>
        </div>
        <StandingsTable 
          standings={activeStandings} 
          title="Klasemen {activeComp?.title || 'Fase Grup'}"
          pointRule={activeComp?.pointSystem || "AAFI_3_2_1_0"}
          subtitle="Pembaruan otomatis dari log pertandingan resmi"
        />
      </div>
    {/if}

  </div>
</div>

{#if showDrawModal}
  <GroupDrawSimulator onClose={() => showDrawModal = false} />
{/if}

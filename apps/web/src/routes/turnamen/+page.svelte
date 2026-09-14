<script lang="ts">
  import TournamentBracket from "$lib/components/TournamentBracket.svelte";
  import StandingsTable from "$lib/components/StandingsTable.svelte";
  import GroupDrawSimulator from "$lib/components/GroupDrawSimulator.svelte";
  import { standingsStore, matchesStore } from "$lib/stores/futsal";

  export let data: any = undefined;
  export let params: any = undefined;

  let selectedFormat: "KNOCKOUT" | "GROUPS" = "KNOCKOUT";
  let showDrawModal = false;
</script>

<svelte:head>
  <title>Bagan Turnamen & Sistem Gugur | AAFI Superadmin</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header & Filter -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <h2 class="text-xl font-bold text-white font-heading">Bagan Babak Gugur & Format Turnamen</h2>
      <p class="text-xs text-teal-200/60">Bagan sistem gugur (Knockout Stage), babak perempat final s/d Grand Final, dan undian grup</p>
    </div>

    <!-- Format & Action Controls -->
    <div class="flex flex-wrap items-center gap-2">
      <button 
        on:click={() => showDrawModal = true}
        class="px-4 py-2 rounded-xl bg-navy-900 hover:bg-brand-500/20 text-brand-300 font-bold text-xs border border-brand-500/30 transition shadow-md flex items-center space-x-1.5"
      >
        <span>🎲 Undian Grup (TM)</span>
      </button>

      <div class="flex space-x-1 bg-navy-900 p-1.5 rounded-2xl border border-brand-500/20 shadow-lg">
        <button 
          on:click={() => selectedFormat = "KNOCKOUT"}
          class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 {selectedFormat === 'KNOCKOUT' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-md' : 'text-teal-200 hover:text-white'}"
        >
          <span>🏆 Bagan Sistem Gugur</span>
        </button>
        <button 
          on:click={() => selectedFormat = "GROUPS"}
          class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 {selectedFormat === 'GROUPS' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-md' : 'text-teal-200 hover:text-white'}"
        >
          <span>📊 Klasemen Fase Grup</span>
        </button>
      </div>
    </div>
  </div>

  <!-- Main Content -->
  {#if selectedFormat === "KNOCKOUT"}
    <div class="space-y-6">
      <TournamentBracket matches={$matchesStore} title="AAFI Grand Champions Cup 2026 - Babak Eliminasi Nasional" />
    </div>
  {:else}
    <div class="space-y-6">
      <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 shadow-2xl">
        <h2 class="text-base font-bold text-white font-heading mb-4">Klasemen Kualifikasi Grup AAFI 2026</h2>
        <StandingsTable standings={$standingsStore} />
      </div>
    </div>
  {/if}

  {#if showDrawModal}
    <GroupDrawSimulator isOpen={showDrawModal} onClose={() => showDrawModal = false} />
  {/if}
</div>

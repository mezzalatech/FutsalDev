<script lang="ts">
  import { onMount } from "svelte";
  import MatchReportModal from "$lib/components/admin/MatchReportModal.svelte";
  import TicketModal from "$lib/components/TicketModal.svelte";
  import { matchesStore } from "$lib/stores/futsal";
  import { fetchMatches } from "$lib/api";
  import type { Match } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  let selectedReportMatch: Match | null = null;
  let selectedTicketMatch: Match | null = null;

  onMount(async () => {
    const matches = await fetchMatches();
    matchesStore.set(matches);
  });
</script>

<svelte:head>
  <title>Jadwal & Hasil Pertandingan | AAFI Superadmin</title>
</svelte:head>

<div class="space-y-6">
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <h2 class="text-xl font-bold text-white font-heading">Jadwal & Hasil Pertandingan</h2>
      <p class="text-xs text-teal-200/60">Informasi jam tanding, venue lapangan, skor langsung, e-ticket pass, dan cetak berita acara</p>
    </div>
    <a 
      href="/admin/pertandingan"
      class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 flex items-center space-x-1.5"
    >
      <span>⏱️ Buka Live Match Console</span>
    </a>
  </div>

  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {#each $matchesStore as match}
      <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 space-y-4 relative flex flex-col justify-between hover:border-brand-400/40 transition shadow-xl">
        <div>
          <div class="flex justify-between items-center text-xs text-teal-200/70 mb-3">
            <span class="font-medium text-brand-300">{match.competitionTitle}</span>
            <span class="px-2.5 py-0.5 rounded-full font-bold {match.status === 'LIVE' ? 'bg-red-500/20 text-red-400 animate-pulse border border-red-500/30' : match.status === 'FT' ? 'bg-brand-900/60 text-brand-300 border border-brand-500/20' : 'bg-brand-500/15 text-brand-300'}">
              {match.status} {match.status === 'LIVE' ? `(${match.currentMinute}')` : ''}
            </span>
          </div>

          <!-- Score match details -->
          <div class="space-y-3 py-2">
            <div class="flex items-center justify-between">
              <div class="flex items-center space-x-3">
                <img src={match.homeTeam.logoUrl} alt={match.homeTeam.name} class="w-8 h-8 rounded-full object-cover border border-brand-500/30" />
                <span class="text-sm font-bold text-white">{match.homeTeam.name}</span>
              </div>
              <span class="text-lg font-black text-brand-300 font-mono">{match.status === 'SCHEDULED' ? '-' : match.homeScore}</span>
            </div>

            <div class="flex items-center justify-between">
              <div class="flex items-center space-x-3">
                <img src={match.awayTeam.logoUrl} alt={match.awayTeam.name} class="w-8 h-8 rounded-full object-cover border border-brand-500/30" />
                <span class="text-sm font-bold text-white">{match.awayTeam.name}</span>
              </div>
              <span class="text-lg font-black text-brand-300 font-mono">{match.status === 'SCHEDULED' ? '-' : match.awayScore}</span>
            </div>
          </div>

          <div class="text-xs text-teal-300/60 pt-2 border-t border-brand-500/15 space-y-1">
            <div class="flex items-center space-x-1">
              <span>📍 {match.venue}</span>
            </div>
            <div class="flex items-center space-x-1">
              <span>📅 {match.matchDate}</span>
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex items-center space-x-2 pt-2">
          <button 
            on:click={() => selectedTicketMatch = match}
            class="flex-1 py-2 rounded-xl bg-navy-900/80 hover:bg-brand-500/20 text-brand-300 border border-brand-500/30 font-bold text-xs transition flex items-center justify-center space-x-1"
          >
            <span>🎟️ Tiket</span>
          </button>
          <button 
            on:click={() => selectedReportMatch = match}
            class="flex-1 py-2 rounded-xl bg-brand-500/15 hover:bg-brand-500/25 text-teal-200 border border-brand-400/30 font-bold text-xs transition flex items-center justify-center space-x-1"
          >
            <span>📄 Berita Acara & DSP</span>
          </button>
        </div>
      </div>
    {/each}
  </div>

  {#if selectedReportMatch}
    <MatchReportModal match={selectedReportMatch} onClose={() => selectedReportMatch = null} />
  {/if}

  {#if selectedTicketMatch}
    <TicketModal match={selectedTicketMatch} onClose={() => selectedTicketMatch = null} />
  {/if}
</div>

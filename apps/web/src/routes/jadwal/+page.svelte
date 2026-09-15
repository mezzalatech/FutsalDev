<script lang="ts">
  import { onMount } from "svelte";
  import TicketModal from "$lib/components/TicketModal.svelte";
  import MatchReportModal from "$lib/components/admin/MatchReportModal.svelte";
  import { matchesStore, competitionsStore, academiesStore } from "$lib/stores/futsal";
  import { fetchMatches } from "$lib/api";
  import type { Match } from "$lib/types";

  let selectedReportMatch: Match | null = null;
  let selectedTicketMatch: Match | null = null;
  let selectedCompetitionId = "ALL";
  let selectedStatus = "ALL";
  let searchQuery = "";

  onMount(async () => {
    try {
      const matches = await fetchMatches();
      if (matches && matches.length > 0) {
        matchesStore.set(matches);
      }
    } catch (e) {
      console.warn("Failed fetching matches in public page:", e);
    }
  });

  $: filteredMatches = ($matchesStore || []).filter(m => {
    const compMatch = selectedCompetitionId === "ALL" || m.competitionId === selectedCompetitionId || (m.competitionTitle && selectedCompetitionId && m.competitionTitle.toLowerCase().includes(selectedCompetitionId.toLowerCase()));
    const statusMatch = selectedStatus === "ALL" || (selectedStatus === "LIVE" && (m.status === "LIVE" || (m as any).isLive)) || (selectedStatus === "FT" && (m.status === "FT" || m.status === "FINISHED")) || (selectedStatus === "SCHEDULED" && m.status === "SCHEDULED");
    const q = searchQuery.toLowerCase().trim();
    const searchMatch = !q || 
      (m.homeTeam?.name && m.homeTeam.name.toLowerCase().includes(q)) ||
      (m.awayTeam?.name && m.awayTeam.name.toLowerCase().includes(q)) ||
      (m.venue && m.venue.toLowerCase().includes(q)) ||
      (m.round && m.round.toLowerCase().includes(q)) ||
      (m.competitionTitle && m.competitionTitle.toLowerCase().includes(q));

    return compMatch && statusMatch && searchMatch;
  });

  $: liveMatchesCount = ($matchesStore || []).filter(m => m.status === 'LIVE').length;
  $: completedMatchesCount = ($matchesStore || []).filter(m => m.status === 'FT' || m.status === 'FINISHED').length;
  $: scheduledMatchesCount = ($matchesStore || []).filter(m => m.status === 'SCHEDULED').length;
</script>

<svelte:head>
  <title>Jadwal & Hasil Pertandingan | Paser Futsal Dev</title>
  <meta name="description" content="Jadwal lengkap pertandingan futsal, hasil skor langsung, e-ticket pass, dan berita acara kompetisi resmi Paser." />
</svelte:head>

<div class="min-h-screen bg-[#fafafa] text-[#0d0d0d] pt-24 pb-20 px-6 font-host-grotesk">
  <div class="max-w-[1440px] mx-auto space-y-8">
    
    <!-- Hero Header Banner -->
    <div class="bg-gradient-to-br from-[#081838] via-[#06142e] to-[#030a17] text-white rounded-3xl p-8 sm:p-10 shadow-2xl border-2 border-brand-500/20 space-y-4">
      <div class="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider border border-brand-400/30">
        <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span>📅 Pusat Jadwal & Skor Resmi</span>
      </div>
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-white">
            Jadwal & Hasil Pertandingan
          </h1>
          <p class="text-teal-100/70 text-sm sm:text-base max-w-3xl mt-1">
            Pantau seluruh jadwal kick-off, lokasi GOR, skor live pertandingan, unduh e-ticket pass penonton, serta berita acara resmi.
          </p>
        </div>
        <div class="flex-shrink-0 flex items-center space-x-3">
          <div class="px-4 py-2 rounded-2xl bg-white/10 border border-white/15 text-center">
            <div class="font-tilt-warp text-xl text-white">{$matchesStore.length}</div>
            <div class="text-[10px] text-teal-200/70 uppercase">Total Laga</div>
          </div>
          <div class="px-4 py-2 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-center">
            <div class="font-tilt-warp text-xl text-emerald-400">{liveMatchesCount}</div>
            <div class="text-[10px] text-emerald-300 uppercase">Live</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Filter & Search Controls Bar -->
    <div class="bg-white rounded-3xl p-6 border border-black/10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div class="flex flex-wrap items-center gap-2">
        <button 
          type="button"
          on:click={() => selectedStatus = 'ALL'}
          class="px-4 py-2 rounded-xl text-xs font-bold transition {selectedStatus === 'ALL' ? 'bg-black text-white' : 'bg-black/5 text-black hover:bg-black/10'}"
        >
          Semua ({$matchesStore.length})
        </button>
        <button 
          type="button"
          on:click={() => selectedStatus = 'LIVE'}
          class="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 {selectedStatus === 'LIVE' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700 hover:bg-rose-100'}"
        >
          <span class="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
          <span>Sedang Tanding ({liveMatchesCount})</span>
        </button>
        <button 
          type="button"
          on:click={() => selectedStatus = 'FT'}
          class="px-4 py-2 rounded-xl text-xs font-bold transition {selectedStatus === 'FT' ? 'bg-black text-white' : 'bg-black/5 text-black hover:bg-black/10'}"
        >
          Selesai ({completedMatchesCount})
        </button>
        <button 
          type="button"
          on:click={() => selectedStatus = 'SCHEDULED'}
          class="px-4 py-2 rounded-xl text-xs font-bold transition {selectedStatus === 'SCHEDULED' ? 'bg-black text-white' : 'bg-black/5 text-black hover:bg-black/10'}"
        >
          Mendatang ({scheduledMatchesCount})
        </button>
      </div>

      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <!-- Competition Filter -->
        <select 
          bind:value={selectedCompetitionId}
          class="px-3.5 py-2 rounded-xl bg-black/5 text-black border border-black/10 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-black"
        >
          <option value="ALL">Semua Kompetisi</option>
          {#each $competitionsStore as comp}
            <option value={comp.id}>{comp.title}</option>
          {/each}
        </select>

        <!-- Search Bar -->
        <div class="relative">
          <input 
            type="text"
            bind:value={searchQuery}
            placeholder="Cari klub, venue, atau pekan..."
            class="pl-9 pr-4 py-2 rounded-xl bg-black/5 text-black border border-black/10 text-xs w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-black"
          />
          <span class="absolute left-3 top-2.5 text-black/40 text-xs">🔍</span>
        </div>
      </div>
    </div>

    <!-- Match Cards Grid -->
    {#if filteredMatches.length === 0}
      <div class="bg-white rounded-3xl p-12 text-center border border-black/10 space-y-3">
        <span class="text-4xl">⚽</span>
        <h3 class="font-tilt-warp text-xl text-black">Tidak Ada Pertandingan Ditemukan</h3>
        <p class="text-xs text-black/60 max-w-md mx-auto">Pertandingan untuk filter yang Anda pilih belum tersedia atau belum dijadwalkan.</p>
      </div>
    {:else}
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {#each filteredMatches as match}
          <div class="bg-white rounded-3xl border border-black/10 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-5">
            <div>
              <!-- Header info -->
              <div class="flex justify-between items-center text-xs pb-3 border-b border-black/5">
                <span class="font-bold text-black/70 truncate max-w-[200px]" title={match.competitionTitle}>
                  {match.competitionTitle || 'Kompetisi Resmi'}
                </span>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase {match.status === 'LIVE' ? 'bg-rose-500 text-white animate-pulse' : match.status === 'FT' || match.status === 'FINISHED' ? 'bg-black/10 text-black' : 'bg-emerald-500/15 text-emerald-800'}">
                  {match.status === 'LIVE' ? `LIVE (${match.currentMinute}')` : match.status === 'FT' || match.status === 'FINISHED' ? 'SELESAI' : 'JADWAL'}
                </span>
              </div>

              <!-- Round info -->
              {#if match.round || match.phase}
                <div class="text-[11px] font-bold text-brand-600 uppercase tracking-wider mt-2">
                  {match.round || match.phase}
                </div>
              {/if}

              <!-- Score & Teams -->
              <div class="space-y-3 py-3">
                <div class="flex items-center justify-between p-2 rounded-2xl bg-[#fafafa]">
                  <div class="flex items-center space-x-3 truncate">
                    <img 
                      src={match.homeTeam?.logoUrl || "/pfd.jpeg"} 
                      alt={match.homeTeam?.name} 
                      class="w-8 h-8 rounded-xl object-cover border border-black/10 bg-white" 
                    />
                    <span class="text-xs sm:text-sm font-bold text-black truncate">{match.homeTeam?.name || 'Tim Home'}</span>
                  </div>
                  <span class="text-xl font-tilt-warp text-black ml-2">{match.status === 'SCHEDULED' ? '-' : match.homeScore}</span>
                </div>

                <div class="flex items-center justify-between p-2 rounded-2xl bg-[#fafafa]">
                  <div class="flex items-center space-x-3 truncate">
                    <img 
                      src={match.awayTeam?.logoUrl || "/pfd.jpeg"} 
                      alt={match.awayTeam?.name} 
                      class="w-8 h-8 rounded-xl object-cover border border-black/10 bg-white" 
                    />
                    <span class="text-xs sm:text-sm font-bold text-black truncate">{match.awayTeam?.name || 'Tim Away'}</span>
                  </div>
                  <span class="text-xl font-tilt-warp text-black ml-2">{match.status === 'SCHEDULED' ? '-' : match.awayScore}</span>
                </div>
              </div>

              <!-- Match Venue & Date -->
              <div class="text-xs text-black/60 pt-2 border-t border-black/5 space-y-1">
                <div class="flex items-center space-x-1.5 truncate">
                  <span>📍</span>
                  <span class="truncate">{match.venue || 'GOR Sadurengas Tana Paser'}</span>
                </div>
                <div class="flex items-center space-x-1.5">
                  <span>📅</span>
                  <span>{match.matchDate}</span>
                </div>
              </div>
            </div>

            <!-- Action buttons -->
            <div class="flex items-center space-x-2 pt-2 border-t border-black/5">
              <button 
                type="button"
                on:click={() => selectedTicketMatch = match}
                class="flex-1 py-2.5 rounded-xl bg-black text-white hover:bg-black/80 font-bold text-xs transition flex items-center justify-center space-x-1.5 shadow-sm"
              >
                <span>🎟️</span>
                <span>E-Ticket Pass</span>
              </button>
              <button 
                type="button"
                on:click={() => selectedReportMatch = match}
                class="flex-1 py-2.5 rounded-xl bg-black/5 hover:bg-black/10 text-black font-bold text-xs transition flex items-center justify-center space-x-1.5 border border-black/10"
              >
                <span>📄</span>
                <span>DSP & Laporan</span>
              </button>
            </div>
          </div>
        {/each}
      </div>
    {/if}

  </div>
</div>

{#if selectedReportMatch}
  <MatchReportModal match={selectedReportMatch} onClose={() => selectedReportMatch = null} />
{/if}

{#if selectedTicketMatch}
  <TicketModal match={selectedTicketMatch} onClose={() => selectedTicketMatch = null} />
{/if}

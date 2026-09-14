<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import MatchManager from "$lib/components/admin/MatchManager.svelte";
  import MatchReportModal from "$lib/components/admin/MatchReportModal.svelte";
  import QrScannerModal from "$lib/components/admin/QrScannerModal.svelte";
  import CreateMatchModal from "$lib/components/admin/CreateMatchModal.svelte";
  import EditMatchModal from "$lib/components/admin/EditMatchModal.svelte";
  import DeleteMatchModal from "$lib/components/admin/DeleteMatchModal.svelte";
  import MatchDspSubmissionModal from "$lib/components/manager/MatchDspSubmissionModal.svelte";
  import QuickScoreModal from "$lib/components/admin/QuickScoreModal.svelte";
  import AutoBracketModal from "$lib/components/admin/AutoBracketModal.svelte";
  import { 
    matchesStore, 
    playersStore, 
    competitionsStore, 
    academiesStore,
    matchReportsStore 
  } from "$lib/stores/futsal";
  import { authStore } from "$lib/stores/auth";
  import type { Match } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  // Active Tab State: 'SCHEDULE' | 'LIVE_OPERATOR' | 'REPORTS'
  let activeTab: "SCHEDULE" | "LIVE_OPERATOR" | "REPORTS" = "SCHEDULE";

  // Check URL query param e.g. ?tab=operator
  $: if ($page.url.searchParams.get("tab") === "operator") {
    activeTab = "LIVE_OPERATOR";
  } else if ($page.url.searchParams.get("tab") === "reports") {
    activeTab = "REPORTS";
  }

  // Modals state
  let showCreateModal = false;
  let showAutoBracketModal = false;
  let editingMatch: Match | null = null;
  let deletingMatch: Match | null = null;
  let selectedReportMatch: Match | null = null;
  let showQrScanner = false;
  let dspPromptMatch: Match | null = null;
  let activeDspMatch: Match | null = null;
  let activeDspSide: "teamA" | "teamB" = "teamA";
  let scoringMatch: Match | null = null;

  // Filters for Schedule Tab
  let selectedCompetition = "ALL";
  let selectedCategory = "ALL";
  let selectedDate = "ALL";
  let selectedVenue = "ALL";
  let selectedStatus = "ALL";
  let searchQuery = "";

  // Dynamic filter options based on active competitions
  $: validCompTitles = new Set($competitionsStore.map(c => c.title));
  $: competitionOptions = Array.from(new Set([
    ...$competitionsStore.map(c => c.title).filter(Boolean)
  ]));

  // Auto reset filter if selected competition was deleted
  $: if (selectedCompetition !== "ALL" && !competitionOptions.includes(selectedCompetition)) {
    selectedCompetition = "ALL";
  }

  $: categoryOptions = ["U10", "U12", "U14", "U16", "U18"];
  $: dateOptions = Array.from(new Set($matchesStore.map(m => m.matchDate.split(" ")[0]).filter(Boolean))).sort();
  $: venueOptions = Array.from(new Set([
    ...$competitionsStore.map(c => c.venue).filter(Boolean),
    ...$matchesStore.map(m => m.venue).filter(Boolean)
  ])).sort();

  // Filtered & Sorted matches (excluding matches of deleted competitions)
  $: filteredMatches = $matchesStore
    .filter(m => {
      // If competitions exist in system, exclude orphan matches from deleted competitions
      if ($competitionsStore.length > 0) {
        const hasValidComp = (m.competitionId && $competitionsStore.some(c => c.id === m.competitionId)) || 
                             (m.competitionTitle && validCompTitles.has(m.competitionTitle));
        if (!hasValidComp) return false;
      }

      const matchComp = selectedCompetition === "ALL" || m.competitionTitle === selectedCompetition;
      const matchCat = selectedCategory === "ALL" || m.ageCategory === selectedCategory;
      const matchDate = selectedDate === "ALL" || m.matchDate.startsWith(selectedDate);
      const matchVenue = selectedVenue === "ALL" || m.venue === selectedVenue;
      const matchStatus = selectedStatus === "ALL" || m.status === selectedStatus;
      
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q || 
                          m.homeTeam.name.toLowerCase().includes(q) ||
                          m.awayTeam.name.toLowerCase().includes(q) ||
                          m.venue.toLowerCase().includes(q) ||
                          (m.groupName || "").toLowerCase().includes(q);

      return matchComp && matchCat && matchDate && matchVenue && matchStatus && matchSearch;
    })
    .sort((a, b) => (a.matchDate || "").localeCompare(b.matchDate || ""));

  // Pagination (Max 25 items per page)
  let currentPage = 1;
  let pageSize = 25;

  $: totalPages = Math.max(1, Math.ceil(filteredMatches.length / pageSize));
  $: {
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;
  }

  $: paginatedMatches = filteredMatches.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  $: pageStart = filteredMatches.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  $: pageEnd = Math.min(currentPage * pageSize, filteredMatches.length);

  function resetFilters() {
    selectedCompetition = "ALL";
    selectedCategory = "ALL";
    selectedDate = "ALL";
    selectedVenue = "ALL";
    selectedStatus = "ALL";
    searchQuery = "";
    currentPage = 1;
  }

  $: isFiltered = selectedCompetition !== "ALL" || selectedCategory !== "ALL" || selectedDate !== "ALL" || selectedVenue !== "ALL" || selectedStatus !== "ALL" || searchQuery.trim().length > 0;
</script>

<svelte:head>
  <title>Pusat Pertandingan & Live Operator | Paser Futsal Dev</title>
</svelte:head>

<div class="space-y-6">
  
  <!-- Header Bar -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <div class="flex items-center space-x-2">
        <span class="px-2.5 py-0.5 rounded-lg bg-brand-500/15 text-brand-300 font-mono text-xs font-bold border border-brand-500/30">
          PUSAT PERTANDINGAN TERPADU
        </span>
        {#if $matchesStore.some(m => m.status === 'LIVE')}
          <span class="px-2 py-0.5 rounded-full bg-rose-500 text-white font-mono text-[10px] font-black animate-pulse flex items-center space-x-1">
            <span class="w-1.5 h-1.5 rounded-full bg-white"></span>
            <span>LIVE MATCH BERLANGSUNG</span>
          </span>
        {/if}
      </div>
      <h2 class="text-xl font-bold text-white font-heading mt-1">Jadwal, Live Score & Laporan Laga</h2>
      <p class="text-xs text-teal-200/60">Satu pintu pengelolaan agenda pertandingan, operator wasit meja, input DSP, dan berita acara</p>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <!-- Auto Generate Knockout Bracket & BYE Button -->
      <button 
        on:click={() => showAutoBracketModal = true}
        class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-brand-600 via-brand-500 to-frost-400 hover:from-brand-500 hover:to-frost-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
      >
        <span>🎯 Generate Bagan & BYE</span>
      </button>

      <!-- Create Match Button -->
      <button 
        on:click={() => showCreateModal = true}
        class="px-3 py-2 rounded-xl bg-navy-900 hover:bg-brand-500/20 text-brand-300 font-bold text-xs border border-brand-500/30 transition flex items-center space-x-1.5 shadow-md"
      >
        <span>➕ Buat Jadwal Baru</span>
      </button>

      <!-- QR Scanner Screening button -->
      <button 
        on:click={() => showQrScanner = true}
        class="px-3 py-2 rounded-xl bg-navy-900 hover:bg-brand-500/20 text-brand-300 font-bold text-xs border border-brand-500/30 transition flex items-center space-x-1.5 shadow-md"
      >
        <span>📷 Scan QR Wasit</span>
      </button>

      <!-- Print Match Report / DSP button -->
      <button 
        on:click={() => selectedReportMatch = $matchesStore[0]}
        class="px-3 py-2 rounded-xl bg-navy-900/80 hover:bg-navy-800 text-teal-300 border border-teal-500/30 font-bold text-xs shadow-md transition flex items-center space-x-1.5"
      >
        <span>📄 Cetak Laporan (A4)</span>
      </button>
    </div>
  </div>

  <!-- Primary Tab Selector Buttons -->
  <div class="flex items-center space-x-2 p-1.5 bg-navy-950/80 rounded-2xl border border-brand-500/20 max-w-2xl">
    <button
      on:click={() => activeTab = "SCHEDULE"}
      class="flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 {activeTab === 'SCHEDULE' ? 'bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 shadow-md shadow-brand-500/20' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
    >
      <span>📅</span>
      <span>Agenda & Jadwal Match ({$matchesStore.length})</span>
    </button>

    <button
      on:click={() => activeTab = "LIVE_OPERATOR"}
      class="flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 {activeTab === 'LIVE_OPERATOR' ? 'bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 shadow-md shadow-brand-500/20' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
    >
      <span>⏱️</span>
      <span>Match Operator & Timer</span>
    </button>

    <button
      on:click={() => activeTab = "REPORTS"}
      class="flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 {activeTab === 'REPORTS' ? 'bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 shadow-md shadow-brand-500/20' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
    >
      <span>📄</span>
      <span>DSP & Berita Acara</span>
    </button>
  </div>

  <!-- TAB 1: AGENDA & JADWAL MATCH -->
  {#if activeTab === "SCHEDULE"}
    <div class="space-y-4 animate-in fade-in duration-150">
      <!-- Filter & Search Controls -->
      <div class="glass-panel p-4 rounded-3xl border border-brand-500/20 space-y-3 shadow-xl">
        <div class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          <!-- Search Box -->
          <div class="relative flex-1">
            <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-teal-400/60 text-xs">🔍</span>
            <input 
              type="text" 
              bind:value={searchQuery}
              placeholder="Cari tim, venue/lapangan, atau babak..."
              class="w-full bg-navy-950 border border-brand-500/25 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder-teal-300/40 focus:outline-none focus:border-brand-400 transition"
            />
          </div>

          <!-- Quick Filter Dropdowns -->
          <div class="flex flex-wrap items-center gap-2">
            <!-- Competition Selector -->
            <div class="flex items-center space-x-1">
              <span class="text-teal-300/60 text-[11px] font-semibold">🏆 Kompetisi:</span>
              <select 
                bind:value={selectedCompetition}
                class="bg-navy-950 border border-brand-500/30 rounded-xl px-2.5 py-1.5 text-xs text-teal-200 font-semibold focus:outline-none focus:border-brand-400"
              >
                <option value="ALL">Semua Kompetisi ({competitionOptions.length})</option>
                {#each competitionOptions as comp}
                  <option value={comp}>{comp}</option>
                {/each}
              </select>
            </div>

            <!-- Age Category Selector -->
            <div class="flex items-center space-x-1">
              <span class="text-teal-300/60 text-[11px] font-semibold">🎂 KU:</span>
              <select 
                bind:value={selectedCategory}
                class="bg-navy-950 border border-brand-500/30 rounded-xl px-2.5 py-1.5 text-xs text-teal-200 font-semibold focus:outline-none focus:border-brand-400"
              >
                <option value="ALL">Semua KU</option>
                {#each categoryOptions as cat}
                  <option value={cat}>KU-{cat.replace('U', '')} ({cat})</option>
                {/each}
              </select>
            </div>

            <!-- Date Selector -->
            <div class="flex items-center space-x-1">
              <span class="text-teal-300/60 text-[11px] font-semibold">📅 Tanggal:</span>
              <select 
                bind:value={selectedDate}
                class="bg-navy-950 border border-brand-500/30 rounded-xl px-2.5 py-1.5 text-xs text-teal-200 font-semibold focus:outline-none focus:border-brand-400"
              >
                <option value="ALL">Semua Tanggal</option>
                {#each dateOptions as d}
                  <option value={d}>{d}</option>
                {/each}
              </select>
            </div>

            <!-- Status Selector -->
            <div class="flex items-center space-x-1">
              <span class="text-brand-300/80 text-[11px] font-bold">⚡ Status:</span>
              <select 
                bind:value={selectedStatus}
                class="bg-navy-950 border border-brand-400/40 rounded-xl px-2.5 py-1.5 text-xs text-brand-300 font-bold focus:outline-none focus:border-brand-400"
              >
                <option value="ALL">Semua Status</option>
                <option value="SCHEDULED">📅 Terjadwal (Scheduled)</option>
                <option value="LIVE">🔴 Sedang Main (LIVE)</option>
                <option value="COMPLETED">✓ Selesai (Completed)</option>
                <option value="POSTPONED">⚠️ Ditunda (Postponed)</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Active Indicator & Reset -->
        <div class="flex items-center justify-between pt-2 border-t border-brand-500/10 text-xs">
          <div class="text-[11px] text-teal-300/80 font-mono">
            Ditemukan <strong class="text-white font-bold">{filteredMatches.length}</strong> partai pertandingan
          </div>

          {#if isFiltered}
            <button 
              on:click={resetFilters}
              class="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[10px] font-bold transition flex items-center space-x-1"
            >
              <span>🔄 Reset Filter</span>
            </button>
          {/if}
        </div>
      </div>

      <!-- Matches Table -->
      <div class="glass-panel rounded-3xl border border-brand-500/20 overflow-hidden shadow-2xl">
        <div class="overflow-x-auto custom-scrollbar">
          <table class="w-full text-left text-sm border-collapse">
            <thead class="bg-navy-950/90 border-b border-brand-500/20 text-[11px] uppercase tracking-wider text-teal-300/70 select-none">
              <tr>
                <th class="py-3.5 px-4">Waktu & Lapangan</th>
                <th class="py-3.5 px-3">Kompetisi & KU</th>
                <th class="py-3.5 px-4">Pertandingan (Home vs Away)</th>
                <th class="py-3.5 px-3">Skor / Status</th>
                <th class="py-3.5 px-4 text-right">Aksi Kelola</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-brand-500/10 text-slate-200">
              {#if filteredMatches.length === 0}
                <tr>
                  <td colspan="5" class="py-12 text-center text-teal-200/50 text-xs">
                    <div class="text-3xl mb-2">📅</div>
                    <div class="font-bold text-white text-sm">Tidak ada jadwal pertandingan ditemukan</div>
                    <p class="text-xs text-teal-300/60 mt-0.5">Coba ubah filter kompetisi, tanggal, atau buat jadwal baru.</p>
                  </td>
                </tr>
              {/if}

              {#each paginatedMatches as match (match.id)}
                {@const [mDate, mTime] = (match.matchDate || '').split(' ')}
                <tr class="hover:bg-brand-500/[0.04] transition group">
                  <!-- Time & Venue -->
                  <td class="py-3.5 px-4">
                    <div class="space-y-0.5">
                      <div class="flex items-center space-x-1.5">
                        <span class="text-xs text-white font-bold font-mono">{mTime || '09:00'} WIB</span>
                        <span class="text-slate-500">•</span>
                        <span class="text-[11px] text-teal-300 font-medium">{mDate}</span>
                      </div>
                      <div class="text-[11px] text-teal-200/70 flex items-center space-x-1">
                        <span>🏟️</span>
                        <span class="truncate max-w-[200px]">{match.venue}</span>
                      </div>
                    </div>
                  </td>

                  <!-- Competition & KU -->
                  <td class="py-3.5 px-3">
                    <div class="space-y-1">
                      <span class="px-2 py-0.5 rounded-md bg-navy-950 text-teal-300 border border-brand-500/30 text-[10px] font-bold font-mono inline-block">
                        {match.ageCategory || 'U16'}
                      </span>
                      <div class="text-[11px] text-white font-semibold truncate max-w-[180px]" title={match.competitionTitle}>
                        {match.competitionTitle}
                      </div>
                      {#if match.groupName}
                        <div class="text-[10px] text-teal-300/60">{match.groupName}</div>
                      {/if}
                    </div>
                  </td>

                  <!-- Matchup -->
                  <td class="py-3.5 px-4">
                    <div class="space-y-1.5 min-w-[220px]">
                      <div class="flex items-center space-x-2">
                        <img src={match.homeTeam.logoUrl} alt={match.homeTeam.name} class="w-5 h-5 rounded-md object-contain bg-navy-950 border border-brand-500/20" />
                        <span class="font-bold text-xs text-white truncate max-w-[170px]">{match.homeTeam.name}</span>
                        <span class="text-[9px] text-brand-300/80 font-mono px-1 rounded bg-navy-950">(H)</span>
                      </div>
                      <div class="flex items-center space-x-2">
                        <img src={match.awayTeam.logoUrl} alt={match.awayTeam.name} class="w-5 h-5 rounded-md object-contain bg-navy-950 border border-brand-500/20" />
                        <span class="font-bold text-xs text-teal-200 truncate max-w-[170px]">{match.awayTeam.name}</span>
                        <span class="text-[9px] text-teal-400/80 font-mono px-1 rounded bg-navy-950">(A)</span>
                      </div>
                    </div>
                  </td>

                  <!-- Status / Score -->
                  <td class="py-3.5 px-3">
                    <button 
                      type="button"
                      on:click={() => scoringMatch = match}
                      class="text-left group cursor-pointer hover:opacity-90 transition block"
                      title="Klik untuk input / update skor hasil pertandingan"
                    >
                      {#if match.status === 'LIVE'}
                        <div class="flex items-center space-x-2">
                          <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse shadow-sm">
                            🔴 LIVE
                          </span>
                          <span class="font-mono font-black text-sm text-brand-300">
                            {match.homeScore} - {match.awayScore}
                          </span>
                        </div>
                      {:else if match.status === 'COMPLETED' || match.status === 'FT'}
                        <div class="space-y-0.5">
                          <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                            ✓ FT (Selesai)
                          </span>
                          <div class="font-mono font-bold text-xs text-white group-hover:text-brand-300 transition">
                            {match.homeScore} - {match.awayScore}
                          </div>
                        </div>
                      {:else if match.status === 'POSTPONED'}
                        <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          ⚠️ Ditunda
                        </span>
                      {:else}
                        <div class="space-y-0.5">
                          <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-navy-950 text-teal-300/80 border border-brand-500/20 group-hover:border-brand-400/50">
                            📅 Terjadwal
                          </span>
                          <div class="text-[10px] text-teal-300/50 font-mono group-hover:text-brand-300 transition">
                            + Input Skor
                          </div>
                        </div>
                      {/if}
                    </button>
                  </td>

                  <!-- CRUD Actions -->
                  <td class="py-3.5 px-4 text-right">
                    <div class="flex items-center justify-end space-x-1.5">
                      <!-- Quick Score Input -->
                      <button 
                        on:click={() => scoringMatch = match}
                        class="p-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-400/40 transition text-xs font-bold"
                        title="Input & Perbarui Hasil Pertandingan / Skor (FT/LIVE)"
                      >
                        🏆
                      </button>

                      <!-- Input DSP Form -->
                      <button 
                        on:click={() => dspPromptMatch = match}
                        class="p-1.5 rounded-lg bg-brand-500/20 hover:bg-brand-500/35 text-brand-300 border border-brand-400/40 transition text-xs font-bold"
                        title="Input / Kelola DSP Pertandingan (Home & Away)"
                      >
                        📝
                      </button>

                      <!-- Print Official DSP / Match Report -->
                      <button 
                        on:click={() => selectedReportMatch = match}
                        class="p-1.5 rounded-lg bg-teal-500/15 hover:bg-teal-500/30 text-teal-300 border border-teal-400/30 transition text-xs"
                        title="Cetak Berita Acara & Form DSP Resmi (A4)"
                      >
                        📄
                      </button>

                      <!-- Edit Schedule -->
                      <button 
                        on:click={() => editingMatch = match}
                        class="p-1.5 rounded-lg bg-brand-500/15 hover:bg-brand-500/30 text-brand-300 border border-brand-400/30 transition text-xs"
                        title="Edit Jadwal / Reschedule Jam Kick-off"
                      >
                        ✏️
                      </button>

                      <!-- Delete Match -->
                      <button 
                        on:click={() => deletingMatch = match}
                        class="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border border-rose-400/30 transition text-xs"
                        title="Batalkan / Hapus Jadwal Pertandingan"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>

        <!-- Table Footer with Pagination Controls -->
        <div class="p-4 bg-navy-950 border-t border-brand-500/15 flex flex-col md:flex-row items-center justify-between text-xs text-teal-300/80 gap-3">
          <div class="flex items-center space-x-3">
            <span>
              Menampilkan <strong class="text-white font-mono">{pageStart} - {pageEnd}</strong> dari <strong class="text-white font-bold">{filteredMatches.length}</strong> partai
            </span>

            <div class="flex items-center space-x-1.5 pl-3 border-l border-brand-500/20">
              <span class="text-teal-300/60 text-[11px]">Tampilkan:</span>
              <select 
                bind:value={pageSize}
                on:change={() => currentPage = 1}
                class="bg-navy-900 border border-brand-500/30 rounded-lg px-2 py-1 text-xs text-brand-300 font-bold focus:outline-none"
              >
                <option value={10}>10 per hal</option>
                <option value={25}>25 per hal (Default)</option>
                <option value={50}>50 per hal</option>
                <option value={100}>100 per hal</option>
              </select>
            </div>
          </div>

          <!-- Pagination Buttons -->
          {#if totalPages > 1}
            <div class="flex items-center space-x-1">
              <button
                on:click={() => currentPage = 1}
                disabled={currentPage === 1}
                class="px-2.5 py-1.5 rounded-lg bg-navy-900 border border-brand-500/20 hover:bg-brand-500/20 text-teal-200 disabled:opacity-30 disabled:cursor-not-allowed text-xs transition"
              >
                ««
              </button>

              <button
                on:click={() => currentPage = Math.max(1, currentPage - 1)}
                disabled={currentPage === 1}
                class="px-3 py-1.5 rounded-lg bg-navy-900 border border-brand-500/20 hover:bg-brand-500/20 text-teal-200 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-semibold transition"
              >
                ‹ Prev
              </button>

              <div class="flex items-center px-2 space-x-1 text-xs font-mono">
                <span class="text-white font-bold">{currentPage}</span>
                <span class="text-slate-500">/</span>
                <span class="text-teal-300/80">{totalPages}</span>
              </div>

              <button
                on:click={() => currentPage = Math.min(totalPages, currentPage + 1)}
                disabled={currentPage === totalPages}
                class="px-3 py-1.5 rounded-lg bg-navy-900 border border-brand-500/20 hover:bg-brand-500/20 text-teal-200 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-semibold transition"
              >
                Next ›
              </button>

              <button
                on:click={() => currentPage = totalPages}
                disabled={currentPage === totalPages}
                class="px-2.5 py-1.5 rounded-lg bg-navy-900 border border-brand-500/20 hover:bg-brand-500/20 text-teal-200 disabled:opacity-30 disabled:cursor-not-allowed text-xs transition"
              >
                »»
              </button>
            </div>
          {/if}
        </div>
      </div>
    </div>
  {/if}

  <!-- TAB 2: MATCH OPERATOR & TIMER MEJA -->
  {#if activeTab === "LIVE_OPERATOR"}
    <div class="space-y-4 animate-in fade-in duration-150">
      <MatchManager matches={$matchesStore} />
    </div>
  {/if}

  <!-- TAB 3: DSP & BERITA ACARA RESMI -->
  {#if activeTab === "REPORTS"}
    <div class="space-y-6 animate-in fade-in duration-150">
      <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 space-y-4 shadow-xl">
        <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h3 class="text-lg font-bold text-white font-heading">Pusat Cetak DSP Lineup & Berita Acara</h3>
            <p class="text-xs text-teal-200/60 mt-0.5">Dokumen resmi cetak 1 lembar A4 portrait & landscape sesuai standar regulasi AFI Paser</p>
          </div>
          <div class="flex items-center space-x-2">
            <span class="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-400/30">
              ✓ Fixed 1 Halaman A4 Ready
            </span>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {#each $matchesStore as match}
            <div class="p-4 rounded-2xl bg-navy-950/80 border border-brand-500/20 hover:border-brand-400/40 transition space-y-3 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between text-[11px] text-teal-300 font-mono pb-2 border-b border-brand-500/10">
                  <span>{match.matchDate}</span>
                  <span class="px-1.5 py-0.5 rounded bg-brand-500/20 text-brand-300 font-bold">{match.ageCategory}</span>
                </div>
                <div class="py-2.5 space-y-1.5">
                  <div class="font-bold text-white text-sm truncate">{match.homeTeam.name}</div>
                  <div class="text-[10px] text-teal-400 font-mono">VS</div>
                  <div class="font-bold text-teal-200 text-sm truncate">{match.awayTeam.name}</div>
                </div>
                <div class="text-[11px] text-teal-200/60 truncate">🏟️ {match.venue}</div>
              </div>

              <div class="pt-3 border-t border-brand-500/10 flex items-center space-x-2">
                <button
                  on:click={() => selectedReportMatch = match}
                  class="flex-1 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-teal-500 hover:from-brand-500 hover:to-teal-400 text-navy-950 font-black text-xs shadow-md transition flex items-center justify-center space-x-1.5"
                >
                  <span>📄</span>
                  <span>Cetak Dokumen</span>
                </button>
                <button
                  on:click={() => dspPromptMatch = match}
                  class="px-3 py-2 rounded-xl bg-navy-900 hover:bg-brand-500/20 text-brand-300 border border-brand-500/30 font-bold text-xs transition"
                  title="Input DSP Tim"
                >
                  📝 DSP
                </button>
              </div>
            </div>
          {/each}
        </div>
      </div>
    </div>
  {/if}

  <!-- MODALS -->

  <!-- Create Match Modal -->
  {#if showCreateModal}
    <CreateMatchModal onClose={() => showCreateModal = false} />
  {/if}

  <!-- Edit Match Modal -->
  {#if editingMatch}
    <EditMatchModal match={editingMatch} onClose={() => editingMatch = null} />
  {/if}

  <!-- Delete Match Modal -->
  {#if deletingMatch}
    <DeleteMatchModal match={deletingMatch} onClose={() => deletingMatch = null} />
  {/if}

  <!-- Match Report & Printable Official Sheets Modal -->
  {#if selectedReportMatch}
    <MatchReportModal match={selectedReportMatch} onClose={() => selectedReportMatch = null} />
  {/if}

  <!-- QR Screening Scanner Modal -->
  {#if showQrScanner}
    <QrScannerModal players={$playersStore} onClose={() => showQrScanner = false} />
  {/if}

  <!-- Superadmin Prompt: Pilih Tim DSP (Home vs Away) -->
  {#if dspPromptMatch}
    <div class="fixed inset-0 z-50 bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="glass-panel max-w-md w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-4 text-center">
        <div class="flex justify-between items-center pb-2 border-b border-brand-500/15">
          <span class="text-xs font-bold text-brand-300 uppercase tracking-wider">📝 Kelola DSP (Daftar Susunan Pemain)</span>
          <button on:click={() => dspPromptMatch = null} class="text-teal-300/60 hover:text-white font-bold text-sm">✕</button>
        </div>

        <div>
          <h3 class="text-base font-bold text-white font-heading">{dspPromptMatch.competitionTitle}</h3>
          <p class="text-xs text-teal-200/60 mt-1">Pilih tim yang ingin Anda inputkan atau perbarui formulir DSP:</p>
        </div>

        <div class="grid grid-cols-1 gap-3 pt-2">
          <button 
            on:click={() => {
              activeDspMatch = dspPromptMatch;
              activeDspSide = "teamA";
              dspPromptMatch = null;
            }}
            class="p-3.5 rounded-2xl bg-navy-900/90 hover:bg-brand-500/20 border border-brand-500/30 text-left transition flex items-center justify-between group"
          >
            <div>
              <div class="text-[10px] text-teal-300/70 font-mono uppercase">Tuan Rumah (Home)</div>
              <div class="font-bold text-white text-sm group-hover:text-brand-300 transition">{dspPromptMatch.homeTeam.name}</div>
            </div>
            <span class="px-3 py-1.5 rounded-xl bg-brand-500/20 text-brand-300 text-xs font-bold border border-brand-400/30 group-hover:bg-brand-500 group-hover:text-navy-950 transition">
              Input DSP &rarr;
            </span>
          </button>

          <button 
            on:click={() => {
              activeDspMatch = dspPromptMatch;
              activeDspSide = "teamB";
              dspPromptMatch = null;
            }}
            class="p-3.5 rounded-2xl bg-navy-900/90 hover:bg-brand-500/20 border border-brand-500/30 text-left transition flex items-center justify-between group"
          >
            <div>
              <div class="text-[10px] text-teal-300/70 font-mono uppercase">Tim Tamu (Away)</div>
              <div class="font-bold text-white text-sm group-hover:text-brand-300 transition">{dspPromptMatch.awayTeam.name}</div>
            </div>
            <span class="px-3 py-1.5 rounded-xl bg-brand-500/20 text-brand-300 text-xs font-bold border border-brand-400/30 group-hover:bg-brand-500 group-hover:text-navy-950 transition">
              Input DSP &rarr;
            </span>
          </button>
        </div>

        <button 
          on:click={() => dspPromptMatch = null}
          class="w-full py-2 rounded-xl bg-navy-950 hover:bg-navy-900 text-teal-300/70 hover:text-white text-xs font-medium border border-brand-500/20 transition"
        >
          Batal
        </button>
      </div>
    </div>
  {/if}

  <!-- Active DSP Modal Submission -->
  {#if activeDspMatch}
    <MatchDspSubmissionModal
      match={activeDspMatch}
      teamSide={activeDspSide}
      currentTeamName={activeDspSide === "teamA" ? activeDspMatch.homeTeam.name : activeDspMatch.awayTeam.name}
      currentTeamId={activeDspSide === "teamA" ? activeDspMatch.homeTeam.id : activeDspMatch.awayTeam.id}
      academy={$academiesStore.find(a => 
        (activeDspSide === "teamA" ? activeDspMatch?.homeTeam.name : activeDspMatch?.awayTeam.name)?.toLowerCase().includes(a.name.toLowerCase()) ||
        a.id === (activeDspSide === "teamA" ? activeDspMatch?.homeTeam.id : activeDspMatch?.awayTeam.id)
      ) || null}
      onClose={() => { activeDspMatch = null; dspPromptMatch = null; }}
    />
  {/if}

  <!-- Auto Bracket Generator Modal (with BYE support) -->
  {#if showAutoBracketModal}
    <AutoBracketModal 
      onClose={() => showAutoBracketModal = false} 
      onGenerated={() => showAutoBracketModal = false} 
    />
  {/if}

  <!-- Quick Score Modal -->
  {#if scoringMatch}
    <QuickScoreModal match={scoringMatch} onClose={() => scoringMatch = null} />
  {/if}

</div>

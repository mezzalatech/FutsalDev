<script lang="ts">
  import PlayerIdCardModal from "$lib/components/admin/PlayerIdCardModal.svelte";
  import PlayerRadarModal from "$lib/components/PlayerRadarModal.svelte";
  import PlayerComparisonModal from "$lib/components/PlayerComparisonModal.svelte";
  import CreatePlayerModal from "$lib/components/admin/CreatePlayerModal.svelte";
  import { playersStore } from "$lib/stores/futsal";
  import type { Player } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  let searchQuery = "";
  let selectedPosition = "ALL";
  let selectedClub = "ALL";
  let sortBy: "NAME_ASC" | "NAME_DESC" | "AGE_ASC" | "AGE_DESC" | "NUMBER_ASC" = "NAME_ASC";
  let selectedKtaPlayer: Player | null = null;
  let selectedRadarPlayer: Player | null = null;
  let selectedComparePlayer: Player | null = null;
  let showCreatePlayerModal = false;

  $: clubList = Array.from(new Set($playersStore.map(p => p.teamName || p.academyName || "Tim Futsal").filter(Boolean))).sort();

  $: filteredPlayers = $playersStore
    .filter(p => {
      const matchSearch = p.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (p.nickname || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (p.teamName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (p.nisn || "").toLowerCase().includes(searchQuery.toLowerCase());
      const matchPos = selectedPosition === "ALL" || p.position === selectedPosition;
      const matchClub = selectedClub === "ALL" || (p.teamName || p.academyName) === selectedClub;
      return matchSearch && matchPos && matchClub;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "NAME_ASC": return a.fullName.localeCompare(b.fullName, "id");
        case "NAME_DESC": return b.fullName.localeCompare(a.fullName, "id");
        case "AGE_ASC": return (b.birthDate || "").localeCompare(a.birthDate || "");
        case "AGE_DESC": return (a.birthDate || "").localeCompare(b.birthDate || "");
        case "NUMBER_ASC": return (a.jerseyNumber || 0) - (b.jerseyNumber || 0);
        default: return 0;
      }
    });

  let currentPage = 1;
  let pageSize = 25;

  $: totalPages = Math.max(1, Math.ceil(filteredPlayers.length / pageSize));
  $: {
    if (currentPage > totalPages) {
      currentPage = totalPages;
    }
    if (currentPage < 1) {
      currentPage = 1;
    }
  }

  $: paginatedPlayers = filteredPlayers.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  $: pageStart = filteredPlayers.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  $: pageEnd = Math.min(currentPage * pageSize, filteredPlayers.length);
</script>

<svelte:head>
  <title>Database Pemain & Analitik Atlet | AAFI Superadmin</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header Bar -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <h2 class="text-xl font-bold text-white font-heading">Direktori Pemain & Scouting Talenta</h2>
      <p class="text-xs text-teal-200/60">Profil resmi atlet muda terverifikasi, radar skill, KTA QR Code, dan scouting compare</p>
    </div>
    <button 
      on:click={() => showCreatePlayerModal = true}
      class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 hover:to-brand-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
    >
      <span>➕ Registrasi Atlet Baru</span>
    </button>
  </div>

  <!-- Filters & Search -->
  <div class="flex flex-col gap-3 bg-navy-900/80 p-4 rounded-2xl border border-brand-500/20 shadow-xl">
    <div class="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
      <div class="relative flex-1">
        <input
          type="text"
          bind:value={searchQuery}
          placeholder="Cari nama pemain, panggilan, NISN, atau tim..."
          class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-xs text-white placeholder-teal-300/40 focus:outline-none focus:border-brand-400"
        />
      </div>

      <!-- Position Filter -->
      <div class="flex flex-wrap gap-1.5">
        {#each ["ALL", "GK", "ANCHOR", "FLANK", "PIVOT"] as pos}
          <button
            on:click={() => selectedPosition = pos}
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition {selectedPosition === pos ? 'bg-brand-500 text-navy-950 font-black shadow-md shadow-brand-500/20' : 'bg-navy-950 text-teal-200/70 hover:text-white border border-brand-500/20'}"
          >
            {pos === "ALL" ? "Semua Posisi" : pos}
          </button>
        {/each}
      </div>
    </div>

    <!-- Secondary Filter & Sort Row -->
    <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-brand-500/10 text-xs">
      <div class="flex flex-wrap items-center gap-3">
        <!-- Club Filter -->
        <div class="flex items-center space-x-1.5">
          <span class="text-teal-300/60 font-medium">🏟️ Tim/Klub:</span>
          <select 
            bind:value={selectedClub}
            class="bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-1.5 text-xs text-teal-200 font-semibold focus:outline-none focus:border-brand-400"
          >
            <option value="ALL">Semua Tim ({clubList.length})</option>
            {#each clubList as c}
              <option value={c}>{c}</option>
            {/each}
          </select>
        </div>

        <!-- Sort By -->
        <div class="flex items-center space-x-1.5">
          <span class="text-brand-300/80 font-bold">⇅ Urutkan:</span>
          <select 
            bind:value={sortBy}
            class="bg-navy-950 border border-brand-400/40 rounded-xl px-3 py-1.5 text-xs text-brand-300 font-bold focus:outline-none focus:border-brand-400"
          >
            <option value="NAME_ASC">Nama (A ➔ Z)</option>
            <option value="NAME_DESC">Nama (Z ➔ A)</option>
            <option value="AGE_ASC">Usia Termuda</option>
            <option value="AGE_DESC">Usia Tertua</option>
            <option value="NUMBER_ASC">No. Punggung (1 - 99)</option>
          </select>
        </div>
      </div>

      <div class="text-[11px] text-teal-300/80 font-mono">
        Menemukan <strong class="text-white font-bold">{filteredPlayers.length}</strong> atlet
      </div>
    </div>
  </div>

  <!-- Players Grid -->
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
    {#each paginatedPlayers as player}
      <div class="glass-panel p-5 rounded-3xl border border-brand-500/20 flex flex-col justify-between shadow-xl hover:border-brand-400/40 transition">
        <div>
          <div class="flex items-start space-x-4">
            <div class="relative">
              <img src={player.photoUrl} alt={player.fullName} class="w-16 h-16 rounded-2xl object-cover border border-brand-500/30 shadow-md bg-navy-900" />
              <span class="absolute -bottom-2 -right-2 px-1.5 py-0.5 rounded-md bg-brand-500 text-[10px] font-black text-navy-950 shadow-md">
                #{player.jerseyNumber}
              </span>
            </div>

            <div class="flex-1 min-w-0">
              <h3 class="font-bold text-white text-base truncate font-heading">{player.fullName}</h3>
              <p class="text-xs text-teal-300/70 truncate">{player.teamName || 'Tim AAFI'}</p>
              
              <div class="flex items-center space-x-2 mt-2">
                <span class="px-2 py-0.5 rounded-md bg-brand-500/15 text-brand-300 text-[10px] font-bold">
                  {player.position}
                </span>
                <span class="text-[10px] text-teal-300/60 font-mono">
                  Lahir: {player.birthDate}
                </span>
              </div>
            </div>
          </div>

          <div class="mt-4 p-3 rounded-2xl bg-navy-950/80 border border-brand-500/10 text-xs text-teal-200 space-y-1">
            <div class="flex justify-between">
              <span class="text-teal-300/50">Status:</span>
              <span class="font-bold {player.verificationStatus === 'APPROVED' ? 'text-emerald-300' : 'text-amber-300'}">
                {player.verificationStatus === 'APPROVED' ? '✓ Sah / Verified' : '⏳ Pending Review'}
              </span>
            </div>
            <div class="flex justify-between">
              <span class="text-teal-300/50">Domisili:</span>
              <span>{player.birthPlace}</span>
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-brand-500/15">
          <button 
            on:click={() => selectedKtaPlayer = player}
            class="py-2 rounded-xl bg-navy-900/80 hover:bg-brand-500/20 text-teal-300 border border-brand-500/25 text-[11px] font-bold transition flex items-center justify-center space-x-1"
          >
            <span>🪪 KTA</span>
          </button>
          
          <button 
            on:click={() => selectedRadarPlayer = player}
            class="py-2 rounded-xl bg-navy-900/80 hover:bg-brand-500/20 text-brand-300 border border-brand-500/25 text-[11px] font-bold transition flex items-center justify-center space-x-1"
          >
            <span>📊 Radar</span>
          </button>

          <button 
            on:click={() => selectedComparePlayer = player}
            class="py-2 rounded-xl bg-brand-500/15 hover:bg-brand-500/30 text-amber-300 border border-brand-500/30 text-[11px] font-bold transition flex items-center justify-center space-x-1"
          >
            <span>⚡ Scout</span>
          </button>
        </div>
      </div>
    {/each}
  </div>

  <!-- Pagination Bar -->
  <div class="p-4 bg-navy-900/80 rounded-2xl border border-brand-500/20 flex flex-col sm:flex-row items-center justify-between text-xs text-teal-300/80 gap-3">
    <div>
      Menampilkan <strong class="text-white font-mono">{pageStart} - {pageEnd}</strong> dari <strong class="text-white font-bold">{filteredPlayers.length}</strong> atlet (Max 25 per halaman)
    </div>

    {#if totalPages > 1}
      <div class="flex items-center space-x-1">
        <button
          on:click={() => currentPage = 1}
          disabled={currentPage === 1}
          class="px-2.5 py-1.5 rounded-lg bg-navy-950 border border-brand-500/20 hover:bg-brand-500/20 text-teal-200 disabled:opacity-30 disabled:cursor-not-allowed text-xs transition"
          title="Halaman Pertama"
        >
          ««
        </button>

        <button
          on:click={() => currentPage = Math.max(1, currentPage - 1)}
          disabled={currentPage === 1}
          class="px-3 py-1.5 rounded-lg bg-navy-950 border border-brand-500/20 hover:bg-brand-500/20 text-teal-200 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-semibold transition"
          title="Halaman Sebelumnya"
        >
          ‹ Sebelumnya
        </button>

        <div class="flex items-center px-2 space-x-1 text-xs font-mono">
          <span class="text-white font-bold">{currentPage}</span>
          <span class="text-slate-500">/</span>
          <span class="text-teal-300/80">{totalPages}</span>
        </div>

        <button
          on:click={() => currentPage = Math.min(totalPages, currentPage + 1)}
          disabled={currentPage === totalPages}
          class="px-3 py-1.5 rounded-lg bg-navy-950 border border-brand-500/20 hover:bg-brand-500/20 text-teal-200 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-semibold transition"
          title="Halaman Selanjutnya"
        >
          Berikutnya ›
        </button>

        <button
          on:click={() => currentPage = totalPages}
          disabled={currentPage === totalPages}
          class="px-2.5 py-1.5 rounded-lg bg-navy-950 border border-brand-500/20 hover:bg-brand-500/20 text-teal-200 disabled:opacity-30 disabled:cursor-not-allowed text-xs transition"
          title="Halaman Terakhir"
        >
          »»
        </button>
      </div>
    {/if}
  </div>

  {#if selectedKtaPlayer}
    <PlayerIdCardModal player={selectedKtaPlayer} onClose={() => selectedKtaPlayer = null} />
  {/if}

  {#if selectedRadarPlayer}
    <PlayerRadarModal player={selectedRadarPlayer} onClose={() => selectedRadarPlayer = null} />
  {/if}

  {#if selectedComparePlayer}
    <PlayerComparisonModal player1={selectedComparePlayer} onClose={() => selectedComparePlayer = null} />
  {/if}

  {#if showCreatePlayerModal}
    <CreatePlayerModal onClose={() => showCreatePlayerModal = false} />
  {/if}
</div>

<script lang="ts">
  import type { Player } from "../../types";
  import { setPlayerVerification, teamsStore, playersStore } from "../../stores/futsal";
  import { validatePlayerAge, parseMaxAgeFromCategory, getNaturalCategory } from "../../age-validator";
  import { updatePlayerApi } from "../../api";
  import DrivePhotoModal from "./DrivePhotoModal.svelte";

  export let players: Player[] = [];
  export let onView: (player: Player) => void = () => {};
  export let onEdit: (player: Player) => void = () => {};
  export let onDelete: (player: Player) => void = () => {};
  export let onKta: (player: Player) => void = () => {};
  export let onRadar: (player: Player) => void = () => {};

  let activePhotoPlayer: Player | null = null;

  async function handleUpdatePlayerPhoto(newUrl: string) {
    if (!activePhotoPlayer) return;
    const pId = activePhotoPlayer.id;
    playersStore.update(list => list.map(p => p.id === pId ? { ...p, photoUrl: newUrl } : p));
    try {
      await updatePlayerApi(pId, { photoUrl: newUrl });
    } catch {
      // offline fallback
    }
  }

  type SortKey = "name" | "birthDate" | "club" | "status";
  let sortColumn: SortKey = "name";
  let sortDirection: "asc" | "desc" = "asc";
  let searchQuery = "";
  let filterTab: "ALL" | "PLAYING_UP" | "MULTI_CAT" | "TRANSFERRED" | "PENDING" | "APPROVED" | "REJECTED" = "ALL";
  let filterClub = "ALL";
  let filterCategory = "ALL";
  let filterDocStatus = "ALL";
  let sortBy = "NAME_ASC";

  function handleHeaderSort(col: SortKey) {
    if (sortColumn === col) {
      sortDirection = sortDirection === "asc" ? "desc" : "asc";
    } else {
      sortColumn = col;
      sortDirection = "asc";
    }
    if (col === "name") {
      sortBy = sortDirection === "asc" ? "NAME_ASC" : "NAME_DESC";
    } else if (col === "birthDate") {
      sortBy = sortDirection === "asc" ? "AGE_DESC" : "AGE_ASC";
    } else if (col === "club") {
      sortBy = "CLUB_ASC";
    } else if (col === "status") {
      sortBy = "PENDING_FIRST";
    }
  }

  function onDropdownSortChange(e: Event) {
    const val = (e.target as HTMLSelectElement).value;
    sortBy = val;
    if (val === "NAME_ASC") {
      sortColumn = "name";
      sortDirection = "asc";
    } else if (val === "NAME_DESC") {
      sortColumn = "name";
      sortDirection = "desc";
    } else if (val === "AGE_ASC") {
      sortColumn = "birthDate";
      sortDirection = "desc";
    } else if (val === "AGE_DESC") {
      sortColumn = "birthDate";
      sortDirection = "asc";
    } else if (val === "CLUB_ASC") {
      sortColumn = "club";
      sortDirection = "asc";
    } else if (val === "PENDING_FIRST") {
      sortColumn = "status";
      sortDirection = "asc";
    }
  }

  // Dynamic lists for filter dropdowns
  $: clubList = Array.from(new Set(players.map(p => p.academyName || p.teamName || "Tim Futsal").filter(Boolean))).sort();
  $: categoryList = Array.from(new Set(players.map(p => playerMetaMap.get(p.id)?.teamCategory || playerMetaMap.get(p.id)?.naturalCategory || "U16").filter(Boolean))).sort();

  // Helper to get comprehensive athlete analysis
  function getAthleteMeta(player: Player) {
    const team = $teamsStore.find(t => t.id === player.teamId);
    const teamCategory = team?.ageCategory || "U16";
    const validation = validatePlayerAge(player.birthDate, teamCategory);

    // Check multi-category presence by matching NISN/NIK or exact name in same club
    const matches = players.filter(p => {
      const matchNisn = player.nisn && p.nisn && p.nisn.trim() === player.nisn.trim() && player.nisn.trim().length > 3;
      const matchName = p.fullName.trim().toLowerCase() === player.fullName.trim().toLowerCase();
      return matchNisn || (matchName && p.teamName === player.teamName);
    });

    const isMultiCategory = matches.length > 1;
    const enrolledTeams = Array.from(new Set(matches.map(m => m.teamName || 'Tim Futsal')));

    return {
      age: validation.age,
      birthYear: validation.birthYear,
      naturalCategory: validation.naturalCategory,
      teamCategory,
      isPlayingUp: validation.isPlayingUp,
      playingUpDiff: validation.playingUpDiff,
      isMultiCategory,
      enrolledTeams,
      matchCount: matches.length,
      transferStatus: player.transferStatus || "HOMEGROWN",
      originClub: player.originClub || "",
      registrationSeason: player.registrationSeason || "2026"
    };
  }

  $: playerMetaMap = new Map(players.map(p => [p.id, getAthleteMeta(p)]));

  $: playingUpCount = players.filter(p => playerMetaMap.get(p.id)?.isPlayingUp).length;
  $: multiCatCount = players.filter(p => playerMetaMap.get(p.id)?.isMultiCategory).length;
  $: transferCount = players.filter(p => p.transferStatus === "TRANSFERRED" || p.transferStatus === "LOAN").length;
  $: pendingCount = players.filter(p => p.verificationStatus === "PENDING").length;
  $: approvedCount = players.filter(p => p.verificationStatus === "APPROVED").length;
  $: rejectedCount = players.filter(p => p.verificationStatus === "REJECTED").length;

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

  $: isFiltered = filterTab !== "ALL" || filterClub !== "ALL" || filterCategory !== "ALL" || filterDocStatus !== "ALL" || searchQuery.trim().length > 0 || sortColumn !== "name" || sortDirection !== "asc";

  function resetAllFilters() {
    filterTab = "ALL";
    filterClub = "ALL";
    filterCategory = "ALL";
    filterDocStatus = "ALL";
    sortColumn = "name";
    sortDirection = "asc";
    searchQuery = "";
    currentPage = 1;
  }

  $: filteredPlayers = players
    .filter(p => {
      const meta = playerMetaMap.get(p.id);

      // Filter by Quick Tab
      if (filterTab === "PLAYING_UP" && !meta?.isPlayingUp) return false;
      if (filterTab === "MULTI_CAT" && !meta?.isMultiCategory) return false;
      if (filterTab === "TRANSFERRED" && p.transferStatus !== "TRANSFERRED" && p.transferStatus !== "LOAN") return false;
      if (filterTab === "PENDING" && p.verificationStatus !== "PENDING") return false;
      if (filterTab === "APPROVED" && p.verificationStatus !== "APPROVED") return false;
      if (filterTab === "REJECTED" && p.verificationStatus !== "REJECTED") return false;

      // Filter by Club / Academy
      if (filterClub !== "ALL") {
        const pClub = p.academyName || p.teamName || "Tim Futsal";
        if (pClub !== filterClub) return false;
      }

      // Filter by Age Category
      if (filterCategory !== "ALL") {
        if (meta?.teamCategory !== filterCategory && meta?.naturalCategory !== filterCategory) return false;
      }

      // Filter by Document / Google Drive Status
      if (filterDocStatus === "HAS_DRIVE" && !p.documentDriveUrl) return false;
      if (filterDocStatus === "NO_DRIVE" && p.documentDriveUrl) return false;

      // Filter by search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = p.fullName.toLowerCase().includes(q);
        const nicknameMatch = p.nickname?.toLowerCase().includes(q);
        const teamMatch = p.teamName?.toLowerCase().includes(q);
        const academyMatch = p.academyName?.toLowerCase().includes(q);
        const originMatch = p.originClub?.toLowerCase().includes(q);
        const nisnMatch = p.nisn?.toLowerCase().includes(q) || p.documentNisnUrl?.toLowerCase().includes(q);
        const placeMatch = p.birthPlace.toLowerCase().includes(q);
        const naturalCatMatch = meta?.naturalCategory.toLowerCase().includes(q);
        return nameMatch || nicknameMatch || teamMatch || academyMatch || originMatch || nisnMatch || placeMatch || naturalCatMatch;
      }
      return true;
    })
    .sort((a, b) => {
      let res = 0;
      if (sortColumn === "name") {
        res = a.fullName.localeCompare(b.fullName, "id");
      } else if (sortColumn === "birthDate") {
        res = (a.birthDate || "").localeCompare(b.birthDate || "");
      } else if (sortColumn === "club") {
        const clubA = a.academyName || a.teamName || "";
        const clubB = b.academyName || b.teamName || "";
        res = clubA.localeCompare(clubB, "id");
      } else if (sortColumn === "status") {
        const score = (status: string) => status === "PENDING" ? 0 : status === "APPROVED" ? 1 : 2;
        res = score(a.verificationStatus) - score(b.verificationStatus);
      }
      return sortDirection === "asc" ? res : -res;
    });

  function handleQuickVerification(playerId: string, status: "APPROVED" | "REJECTED") {
    setPlayerVerification(playerId, status);
  }
</script>

<div class="space-y-4">
  
  <!-- Search & Primary Status Tab Bar -->
  <div class="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3">
    <!-- Status Filter Buttons -->
    <div class="flex flex-wrap items-center gap-1.5 text-xs font-bold">
      <button 
        on:click={() => filterTab = 'ALL'} 
        class="px-3 py-1.5 rounded-xl transition {filterTab === 'ALL' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 shadow-md font-black' : 'bg-navy-900 text-teal-200/70 hover:text-white border border-brand-500/15'}"
      >
        Semua ({players.length})
      </button>

      <button 
        on:click={() => filterTab = 'PLAYING_UP'} 
        class="px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 {filterTab === 'PLAYING_UP' ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-navy-950 shadow-md font-black' : 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-400/30'}"
        title="Pemain yang berusia lebih muda dan bermain di kelompok usia di atasnya"
      >
        <span>🚀 Playing Up</span>
        <span class="px-1.5 py-0.2 rounded-full bg-emerald-950 text-emerald-300 text-[10px] font-mono">{playingUpCount}</span>
      </button>

      <button 
        on:click={() => filterTab = 'MULTI_CAT'} 
        class="px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 {filterTab === 'MULTI_CAT' ? 'bg-gradient-to-r from-amber-500 to-amber-300 text-navy-950 shadow-md font-black' : 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-400/30'}"
        title="Atlet yang terdaftar di 2 atau lebih kategori umur"
      >
        <span>⚡ Multi-KU</span>
        <span class="px-1.5 py-0.2 rounded-full bg-amber-950 text-amber-300 text-[10px] font-mono">{multiCatCount}</span>
      </button>

      {#if transferCount > 0}
        <button 
          on:click={() => filterTab = 'TRANSFERRED'} 
          class="px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 {filterTab === 'TRANSFERRED' ? 'bg-gradient-to-r from-purple-500 to-indigo-400 text-white shadow-md font-black' : 'bg-purple-500/15 text-purple-300 hover:bg-purple-500/25 border border-purple-400/30'}"
          title="Pemain hasil transfer atau mutasi antar-klub"
        >
          <span>🔄 Mutasi/Transfer</span>
          <span class="px-1.5 py-0.2 rounded-full bg-purple-950 text-purple-300 text-[10px] font-mono">{transferCount}</span>
        </button>
      {/if}

      <button 
        on:click={() => filterTab = 'PENDING'} 
        class="px-3 py-1.5 rounded-xl transition {filterTab === 'PENDING' ? 'bg-amber-500 text-navy-950 shadow-md font-black' : 'bg-navy-900 text-teal-200/70 hover:text-white border border-brand-500/15'}"
      >
        ⏳ Menunggu ({pendingCount})
      </button>
      <button 
        on:click={() => filterTab = 'APPROVED'} 
        class="px-3 py-1.5 rounded-xl transition {filterTab === 'APPROVED' ? 'bg-emerald-400 text-navy-950 shadow-md font-black' : 'bg-navy-900 text-teal-200/70 hover:text-white border border-brand-500/15'}"
      >
        ✓ Terverifikasi ({approvedCount})
      </button>
      <button 
        on:click={() => filterTab = 'REJECTED'} 
        class="px-3 py-1.5 rounded-xl transition {filterTab === 'REJECTED' ? 'bg-rose-500 text-white shadow-md font-black' : 'bg-navy-900 text-teal-200/70 hover:text-white border border-brand-500/15'}"
      >
        ✕ Ditolak ({rejectedCount})
      </button>
    </div>

    <!-- Search Input -->
    <div class="relative min-w-[260px]">
      <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-teal-400/60 text-xs">
        🔍
      </span>
      <input 
        type="text" 
        bind:value={searchQuery}
        placeholder="Cari nama, NISN, klub, mutasi..." 
        class="w-full bg-navy-900/90 border border-brand-500/25 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder:text-teal-300/40 focus:outline-none focus:border-brand-400 transition"
      />
      {#if searchQuery}
        <button 
          on:click={() => searchQuery = ""}
          class="absolute inset-y-0 right-0 pr-2.5 flex items-center text-teal-400/60 hover:text-white text-xs font-bold"
        >
          ✕
        </button>
      {/if}
    </div>
  </div>

  <!-- Advanced Secondary Filter & Sort Control Bar -->
  <div class="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-2xl bg-navy-900/80 border border-brand-500/20 text-xs shadow-inner">
    <div class="flex flex-wrap items-center gap-2">
      <!-- Club/Academy Filter -->
      <div class="flex items-center space-x-1.5">
        <span class="text-teal-300/60 text-[11px] font-semibold">🏟️ Klub:</span>
        <select 
          bind:value={filterClub}
          class="bg-navy-950 border border-brand-500/30 rounded-xl px-2.5 py-1.5 text-xs text-teal-200 font-semibold focus:outline-none focus:border-brand-400 transition"
        >
          <option value="ALL">Semua Klub ({clubList.length})</option>
          {#each clubList as club}
            <option value={club}>{club}</option>
          {/each}
        </select>
      </div>

      <!-- Age Category Filter -->
      <div class="flex items-center space-x-1.5">
        <span class="text-teal-300/60 text-[11px] font-semibold">🎂 Kategori Usia:</span>
        <select 
          bind:value={filterCategory}
          class="bg-navy-950 border border-brand-500/30 rounded-xl px-2.5 py-1.5 text-xs text-teal-200 font-semibold focus:outline-none focus:border-brand-400 transition"
        >
          <option value="ALL">Semua KU</option>
          {#each categoryList as cat}
            <option value={cat}>{cat}</option>
          {/each}
        </select>
      </div>

      <!-- Document / Google Drive Screening Filter -->
      <div class="flex items-center space-x-1.5">
        <span class="text-teal-300/60 text-[11px] font-semibold">📁 Berkas:</span>
        <select 
          bind:value={filterDocStatus}
          class="bg-navy-950 border border-brand-500/30 rounded-xl px-2.5 py-1.5 text-xs text-teal-200 font-semibold focus:outline-none focus:border-brand-400 transition"
        >
          <option value="ALL">Semua Berkas</option>
          <option value="HAS_DRIVE">📁 Ada Link Drive</option>
          <option value="NO_DRIVE">⚠️ Belum Ada Berkas</option>
        </select>
      </div>

      <!-- Sort By Dropdown -->
      <div class="flex items-center space-x-1.5">
        <span class="text-brand-300/80 text-[11px] font-bold">⇅ Urutkan:</span>
        <select 
          bind:value={sortBy}
          on:change={onDropdownSortChange}
          class="bg-navy-950 border border-brand-400/40 rounded-xl px-2.5 py-1.5 text-xs text-brand-300 font-bold focus:outline-none focus:border-brand-400 transition"
        >
          <option value="NAME_ASC">Nama Atlet (A ➔ Z)</option>
          <option value="NAME_DESC">Nama Atlet (Z ➔ A)</option>
          <option value="AGE_ASC">Usia Termuda (Kelahiran Baru)</option>
          <option value="AGE_DESC">Usia Tertua (Kelahiran Lama)</option>
          <option value="CLUB_ASC">Klub / Akademi (A ➔ Z)</option>
          <option value="PENDING_FIRST">Status: Menunggu Verifikasi Dulu</option>
        </select>
      </div>
    </div>

    <!-- Active Filter Indicator & Reset -->
    <div class="flex items-center space-x-2">
      <span class="text-[11px] text-teal-300/80 font-mono">
        Menampilkan <strong class="text-white font-bold">{filteredPlayers.length}</strong> dari {players.length} atlet
      </span>

      {#if isFiltered}
        <button 
          on:click={resetAllFilters}
          class="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[10px] font-bold transition flex items-center space-x-1"
          title="Reset semua filter dan pengurutan ke awal"
        >
          <span>🔄 Reset</span>
        </button>
      {/if}
    </div>
  </div>

  <!-- Main Players Table -->
  <div class="glass-panel rounded-3xl border border-brand-500/20 overflow-hidden shadow-2xl">
    <div class="overflow-x-auto custom-scrollbar">
      <table class="w-full text-left text-sm border-collapse">
        <thead class="bg-navy-950/90 border-b border-brand-500/20 text-[11px] uppercase tracking-wider text-teal-300/70 select-none">
          <tr>
            <!-- Col 1: Name Sort -->
            <th 
              on:click={() => handleHeaderSort('name')}
              class="py-3.5 px-4 cursor-pointer hover:bg-brand-500/10 transition group/th {sortColumn === 'name' ? 'bg-brand-500/15 text-white font-black' : ''}"
              title="Klik untuk sortir berdasarkan Nama Atlet"
            >
              <div class="flex items-center space-x-1.5">
                <span class="group-hover/th:text-white transition">Identitas Atlet (Paspor)</span>
                {#if sortColumn === 'name'}
                  <span class="px-1.5 py-0.5 rounded bg-brand-500 text-navy-950 text-[10px] font-black shadow-sm flex items-center">
                    {sortDirection === 'asc' ? 'A ➔ Z ▲' : 'Z ➔ A ▼'}
                  </span>
                {:else}
                  <span class="text-teal-300/30 group-hover/th:text-teal-300 text-xs transition">⇅</span>
                {/if}
              </div>
            </th>

            <!-- Col 2: Birth Date / Age Sort -->
            <th 
              on:click={() => handleHeaderSort('birthDate')}
              class="py-3.5 px-3 cursor-pointer hover:bg-brand-500/10 transition group/th {sortColumn === 'birthDate' ? 'bg-brand-500/15 text-white font-black' : ''}"
              title="Klik untuk sortir berdasarkan Tanggal Lahir / Usia"
            >
              <div class="flex items-center space-x-1.5">
                <span class="group-hover/th:text-white transition">Tgl Lahir & KU Asli</span>
                {#if sortColumn === 'birthDate'}
                  <span class="px-1.5 py-0.5 rounded bg-brand-500 text-navy-950 text-[10px] font-black shadow-sm flex items-center">
                    {sortDirection === 'asc' ? 'Tertua ▲' : 'Termuda ▼'}
                  </span>
                {:else}
                  <span class="text-teal-300/30 group-hover/th:text-teal-300 text-xs transition">⇅</span>
                {/if}
              </div>
            </th>

            <!-- Col 3: Club Sort -->
            <th 
              on:click={() => handleHeaderSort('club')}
              class="py-3.5 px-3 cursor-pointer hover:bg-brand-500/10 transition group/th {sortColumn === 'club' ? 'bg-brand-500/15 text-white font-black' : ''}"
              title="Klik untuk sortir berdasarkan Nama Klub / Akademi"
            >
              <div class="flex items-center space-x-1.5">
                <span class="group-hover/th:text-white transition">Klub Aktif & Status Mutasi</span>
                {#if sortColumn === 'club'}
                  <span class="px-1.5 py-0.5 rounded bg-brand-500 text-navy-950 text-[10px] font-black shadow-sm flex items-center">
                    {sortDirection === 'asc' ? 'A ➔ Z ▲' : 'Z ➔ A ▼'}
                  </span>
                {:else}
                  <span class="text-teal-300/30 group-hover/th:text-teal-300 text-xs transition">⇅</span>
                {/if}
              </div>
            </th>

            <!-- Col 4: Verification Status Sort -->
            <th 
              on:click={() => handleHeaderSort('status')}
              class="py-3.5 px-3 cursor-pointer hover:bg-brand-500/10 transition group/th {sortColumn === 'status' ? 'bg-brand-500/15 text-white font-black' : ''}"
              title="Klik untuk sortir berdasarkan Status Verifikasi Atlet"
            >
              <div class="flex items-center space-x-1.5">
                <span class="group-hover/th:text-white transition">Status Screening & Dokumen</span>
                {#if sortColumn === 'status'}
                  <span class="px-1.5 py-0.5 rounded bg-brand-500 text-navy-950 text-[10px] font-black shadow-sm flex items-center">
                    {sortDirection === 'asc' ? 'Pending ▲' : 'Approved ▼'}
                  </span>
                {:else}
                  <span class="text-teal-300/30 group-hover/th:text-teal-300 text-xs transition">⇅</span>
                {/if}
              </div>
            </th>

            <th class="py-3.5 px-4 text-right text-teal-300/70">Aksi Kelola & Verifikasi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-brand-500/10 text-slate-200">
          {#if filteredPlayers.length === 0}
            <tr>
              <td colspan="5" class="py-12 text-center text-teal-200/50 text-xs">
                <div class="text-3xl mb-2">🏃</div>
                <div class="font-bold text-white text-sm">Tidak ada data atlet ditemukan</div>
                <p class="text-xs text-teal-300/60 mt-0.5">Coba ubah kata kunci pencarian atau ganti filter kategori.</p>
              </td>
            </tr>
          {/if}

          {#each paginatedPlayers as player (player.id)}
            {@const meta = playerMetaMap.get(player.id)}
            <tr class="hover:bg-brand-500/[0.04] transition group">
              
              <!-- Player info -->
              <td class="py-3.5 px-4">
                <div class="flex items-center space-x-3">
                  <div class="relative cursor-pointer shrink-0 group/photo" on:click|stopPropagation={() => activePhotoPlayer = player} title="Klik untuk upload / ganti foto via Google Drive">
                    <img 
                      src={player.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"} 
                      alt={player.fullName} 
                      class="w-11 h-11 rounded-2xl object-cover border border-brand-500/30 shadow-sm group-hover/photo:border-teal-300 transition bg-navy-950" 
                    />
                    <span class="absolute inset-0 rounded-2xl bg-black/50 opacity-0 group-hover/photo:opacity-100 flex items-center justify-center text-[10px] text-white font-bold transition">
                      📷
                    </span>
                    <span class="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-navy-950 text-brand-300 flex items-center justify-center text-[9px] border border-brand-500/40 shadow">
                      🆔
                    </span>
                  </div>
                  <div>
                    <div 
                      on:click={() => onView(player)}
                      class="font-bold text-white text-xs hover:text-brand-300 cursor-pointer transition flex items-center space-x-1.5"
                    >
                      <span>{player.fullName}</span>
                      {#if player.nickname}
                        <span class="text-[11px] text-teal-300 font-normal">({player.nickname})</span>
                      {/if}
                    </div>
                    
                    <div class="text-[11px] text-teal-200/70 flex flex-wrap items-center gap-1.5 mt-0.5">
                      <span class="font-medium text-slate-300">{player.birthPlace}</span>
                      {#if player.nisn}
                        <span class="text-[9px] text-teal-300/80 font-mono bg-navy-950 px-1.5 py-0.2 rounded border border-brand-500/20" title="Nomor Induk Siswa Nasional / Paspor Atlet">
                          NISN: {player.nisn}
                        </span>
                      {/if}
                    </div>
                  </div>
                </div>
              </td>

              <!-- Birth Date, Natural Category & Playing Up Badges -->
              <td class="py-3.5 px-3">
                <div class="space-y-1">
                  <div class="text-xs text-white font-medium flex items-center space-x-1.5">
                    <span>{player.birthDate}</span>
                    <span class="text-slate-500">•</span>
                    <span class="text-brand-300 font-bold">{meta?.age || 16} Thn</span>
                  </div>

                  <!-- Category Eligibility Tags -->
                  <div class="flex flex-wrap items-center gap-1 text-[10px]">
                    <!-- Natural Category Badge -->
                    <span class="px-2 py-0.5 rounded-md bg-navy-950 text-teal-300 border border-brand-500/30 font-bold font-mono">
                      KU Asli: {meta?.naturalCategory || 'U16'}
                    </span>

                    <!-- Playing Up Badge -->
                    {#if meta?.isPlayingUp}
                      <span 
                        class="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 font-bold flex items-center space-x-1"
                        title={`Atlet usia ${meta.age} thn (${meta.naturalCategory}) bermain naik kategori di tim ${meta.teamCategory}`}
                      >
                        <span>🚀 Naik KU ({meta.teamCategory})</span>
                      </span>
                    {/if}

                    <!-- Multi-Category Badge -->
                    {#if meta?.isMultiCategory}
                      <span 
                        class="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-400/40 font-bold flex items-center space-x-1"
                        title={`Atlet ini terdaftar pada ${meta.matchCount} tim kategori: ${meta.enrolledTeams.join(', ')}`}
                      >
                        <span>⚡ Multi-KU ({meta.matchCount} Tim)</span>
                      </span>
                    {/if}
                  </div>
                </div>
              </td>

              <!-- Klub Aktif & Status Mutasi (Replaces No & Posisi) -->
              <td class="py-3.5 px-3">
                <div class="space-y-1">
                  <div class="text-xs font-bold text-white flex items-center space-x-1.5">
                    <span class="text-brand-300">🏟️</span>
                    <span>{player.academyName || player.teamName || "Akademi Futsal"}</span>
                  </div>

                  <!-- Transfer / Mutation Status Badges -->
                  <div class="flex flex-wrap items-center gap-1 text-[10px]">
                    {#if player.transferStatus === 'TRANSFERRED'}
                      <span class="px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-400/30 font-bold flex items-center space-x-1" title={player.originClub ? `Transfer dari ${player.originClub}` : 'Transfer Pemain Antar-Klub'}>
                        <span>🔄 Transfer Masuk</span>
                      </span>
                    {:else if player.transferStatus === 'LOAN'}
                      <span class="px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 border border-sky-400/30 font-bold flex items-center space-x-1">
                        <span>⏱️ Pinjaman (Loan)</span>
                      </span>
                    {:else if player.transferStatus === 'FREE_AGENT'}
                      <span class="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-600 font-bold flex items-center space-x-1">
                        <span>🟢 Bebas Transfer</span>
                      </span>
                    {:else}
                      <span class="px-2 py-0.5 rounded-md bg-navy-950 text-teal-300/90 border border-brand-500/20 font-medium flex items-center space-x-1" title="Pemain binaan asli akademi terdaftar">
                        <span>🏠 Homegrown (Klub Asal)</span>
                      </span>
                    {/if}

                    <span class="px-1.5 py-0.5 rounded-md bg-navy-950 text-slate-400 font-mono text-[9px] border border-brand-500/15">
                      Musim 2026
                    </span>
                  </div>
                </div>
              </td>

              <!-- Status Screening & Drive Document -->
              <td class="py-3.5 px-3">
                <div class="space-y-1.5">
                  <div class="flex items-center space-x-1.5">
                    {#if player.verificationStatus === 'APPROVED'}
                      <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 flex items-center space-x-1 shadow-sm">
                        <span>✓ Terverifikasi</span>
                      </span>
                    {:else if player.verificationStatus === 'PENDING'}
                      <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center space-x-1">
                        <span>⏳ Periksa Berkas</span>
                      </span>
                    {:else}
                      <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center space-x-1">
                        <span>✕ Ditolak</span>
                      </span>
                    {/if}
                  </div>

                  {#if player.documentDriveUrl}
                    <a 
                      href={player.documentDriveUrl} 
                      target="_blank" 
                      rel="noreferrer" 
                      class="text-[10px] text-teal-300 font-semibold flex items-center space-x-1 hover:text-brand-300 transition"
                      title="Buka Google Drive screening atlet"
                    >
                      <span>📁 Berkas Drive</span>
                      <span>↗</span>
                    </a>
                  {/if}
                </div>
              </td>

              <!-- Actions -->
              <td class="py-3.5 px-4 text-right">
                <div class="flex items-center justify-end space-x-1.5">
                  <!-- Quick Approve / Reject Toggle -->
                  {#if player.verificationStatus !== 'APPROVED'}
                    <button 
                      on:click={() => handleQuickVerification(player.id, 'APPROVED')}
                      class="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/30 transition text-xs font-bold"
                      title="Sahkan & Verifikasi Atlet"
                    >
                      ✓
                    </button>
                  {/if}

                  {#if player.verificationStatus !== 'REJECTED'}
                    <button 
                      on:click={() => handleQuickVerification(player.id, 'REJECTED')}
                      class="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border border-rose-400/30 transition text-xs font-bold"
                      title="Tolak Verifikasi"
                    >
                      ✕
                    </button>
                  {/if}

                  <!-- View Modal Button -->
                  <button 
                    on:click={() => onView(player)}
                    class="p-1.5 rounded-lg bg-brand-500/15 hover:bg-brand-500/30 text-brand-300 border border-brand-400/30 transition text-xs"
                    title="Lihat Detail Profil Atlet"
                  >
                    👁️
                  </button>

                  <!-- Radar Ability Button -->
                  <button 
                    on:click={() => onRadar(player)}
                    class="p-1.5 rounded-lg bg-teal-500/15 hover:bg-teal-500/30 text-teal-300 border border-teal-400/30 transition text-xs"
                    title="Radar Statistik Atlet"
                  >
                    📊
                  </button>

                  <!-- Print KTA Button -->
                  <button 
                    on:click={() => onKta(player)}
                    class="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 border border-amber-400/30 transition text-xs"
                    title="Cetak KTA Atlet Digital"
                  >
                    🪪
                  </button>

                  <!-- Edit Button -->
                  <button 
                    on:click={() => onEdit(player)}
                    class="p-1.5 rounded-lg bg-brand-500/15 hover:bg-brand-500/30 text-brand-300 border border-brand-400/30 transition text-xs"
                    title="Edit Data Atlet"
                  >
                    ✏️
                  </button>

                  <!-- Delete Button -->
                  <button 
                    on:click={() => onDelete(player)}
                    class="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border border-rose-400/30 transition text-xs"
                    title="Hapus Atlet"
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
      <div class="flex flex-wrap items-center gap-3">
        <div>
          Menampilkan <strong class="text-white font-mono">{pageStart} - {pageEnd}</strong> dari <strong class="text-white font-bold">{filteredPlayers.length}</strong> atlet
        </div>

        <div class="flex items-center space-x-1.5 pl-3 border-l border-brand-500/20 text-xs">
          <span class="text-teal-300/60">Tampilkan:</span>
          <select 
            bind:value={pageSize}
            on:change={() => currentPage = 1}
            class="bg-navy-900 border border-brand-500/30 rounded-lg px-2 py-1 text-xs text-brand-300 font-bold focus:outline-none focus:border-brand-400 cursor-pointer"
          >
            <option value={10}>10 per hal</option>
            <option value={25}>25 per hal (Default)</option>
            <option value={50}>50 per hal</option>
            <option value={100}>100 per hal</option>
          </select>
        </div>
      </div>

      <!-- Pagination Navigation Buttons -->
      {#if totalPages > 1}
        <div class="flex items-center space-x-1">
          <button
            on:click={() => currentPage = 1}
            disabled={currentPage === 1}
            class="px-2.5 py-1.5 rounded-lg bg-navy-900 border border-brand-500/20 hover:bg-brand-500/20 text-teal-200 disabled:opacity-30 disabled:cursor-not-allowed text-xs transition"
            title="Halaman Pertama"
          >
            ««
          </button>

          <button
            on:click={() => currentPage = Math.max(1, currentPage - 1)}
            disabled={currentPage === 1}
            class="px-3 py-1.5 rounded-lg bg-navy-900 border border-brand-500/20 hover:bg-brand-500/20 text-teal-200 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-semibold transition"
            title="Halaman Sebelumnya"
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
            title="Halaman Selanjutnya"
          >
            Next ›
          </button>

          <button
            on:click={() => currentPage = totalPages}
            disabled={currentPage === totalPages}
            class="px-2.5 py-1.5 rounded-lg bg-navy-900 border border-brand-500/20 hover:bg-brand-500/20 text-teal-200 disabled:opacity-30 disabled:cursor-not-allowed text-xs transition"
            title="Halaman Terakhir"
          >
            »»
          </button>
        </div>
      {/if}

      <div class="hidden lg:flex items-center space-x-3 text-[11px]">
        <span class="flex items-center space-x-1">
          <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span>🚀 {playingUpCount} Naik KU</span>
        </span>
        <span class="flex items-center space-x-1">
          <span class="w-2 h-2 rounded-full bg-amber-400"></span>
          <span>⚡ {multiCatCount} Multi-KU</span>
        </span>
      </div>
    </div>
  </div>

  {#if activePhotoPlayer}
    <DrivePhotoModal 
      currentPhoto={activePhotoPlayer.photoUrl}
      playerName={activePhotoPlayer.fullName}
      onSave={handleUpdatePlayerPhoto}
      onClose={() => activePhotoPlayer = null}
    />
  {/if}
</div>

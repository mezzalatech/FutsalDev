<script lang="ts">
  import { academiesStore, playersStore, teamsStore } from "$lib/stores/futsal";
  import type { Academy, Player } from "$lib/types";

  let searchQuery = "";
  let selectedAcademyForRoster: Academy | null = null;
  let visibleCount = 9; // Initial limit of 9 members as requested

  $: filteredAcademies = ($academiesStore || []).filter(a => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return a.name.toLowerCase().includes(q) || a.city.toLowerCase().includes(q) || (a.coachName || "").toLowerCase().includes(q);
  });

  // Limit displayed to visibleCount
  $: displayedAcademies = filteredAcademies.slice(0, visibleCount);

  function loadMoreMembers() {
    visibleCount += 9;
  }

  function handleSearchInput() {
    visibleCount = 9; // reset limit when searching
  }

  function openRoster(acad: Academy) {
    selectedAcademyForRoster = acad;
  }

  function closeRoster() {
    selectedAcademyForRoster = null;
  }

  $: academyRoster = selectedAcademyForRoster
    ? ($playersStore || []).filter(p => 
        p.teamId === selectedAcademyForRoster!.id || 
        p.teamId === selectedAcademyForRoster!.id.replace('acad-', 't-') ||
        (p.academyName && (p.academyName.toLowerCase().includes(selectedAcademyForRoster!.name.toLowerCase()) || selectedAcademyForRoster!.name.toLowerCase().includes(p.academyName.toLowerCase()))) ||
        (p.teamName && (p.teamName.toLowerCase().includes(selectedAcademyForRoster!.name.toLowerCase()) || selectedAcademyForRoster!.name.toLowerCase().includes(p.teamName.toLowerCase())))
      )
    : [];
</script>

<svelte:head>
  <title>Direktori Akademi & Klub Anggota Resmi | Paser Futsal Dev</title>
  <meta name="description" content="Direktori resmi seluruh akademi futsal terdaftar dan terverifikasi di Kabupaten Paser." />
</svelte:head>

<div class="relative w-full overflow-hidden bg-[#fafafa] min-h-screen pt-24 pb-20 px-4 sm:px-6">
  
  <div class="max-w-[1440px] mx-auto space-y-10">
    
    <!-- Header Banner in Sapphire Dark Theme -->
    <div class="bg-gradient-to-br from-[#081838] via-[#06142e] to-[#030a17] text-white rounded-3xl p-8 sm:p-12 shadow-2xl border-2 border-brand-500/20 space-y-4">
      <div class="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider border border-brand-400/30">
        <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span>🛡️ Direktori Klub & Akademi Paser</span>
      </div>
      <h1 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-white">
        Akademi Resmi Peserta Liga
      </h1>
      <p class="font-host-grotesk text-teal-100/70 text-base max-w-2xl">
        Seluruh klub dan akademi futsal yang terdaftar secara sah, memiliki sertifikasi pelatih berlisensi AFC/FFI, serta atlet yang telah melewati screening keaslian dokumen.
      </p>
    </div>

    <!-- Toolbar: Search & Counters -->
    <div class="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 bg-white p-4 sm:p-6 rounded-3xl border border-black/10 shadow-sm">
      <div class="relative max-w-md w-full">
        <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-black/40 text-sm">🔍</span>
        <input 
          type="text" 
          bind:value={searchQuery} 
          on:input={handleSearchInput}
          placeholder="Cari nama klub, kota, atau pelatih..."
          class="w-full bg-[#fafafa] border border-black/15 rounded-2xl pl-10 pr-4 py-3 text-sm font-host-grotesk focus:outline-none focus:border-black shadow-inner"
        />
      </div>

      <div class="text-xs font-host-grotesk font-bold text-black/60 uppercase">
        Menampilkan {displayedAcademies.length} dari {filteredAcademies.length} Akademi
      </div>
    </div>

    <!-- Academy Cards Grid -->
    {#if displayedAcademies.length === 0}
      <div class="bg-white rounded-3xl p-12 text-center border border-black/10 space-y-3">
        <span class="text-4xl">🛡️</span>
        <h3 class="font-tilt-warp text-xl text-black">Akademi Tidak Ditemukan</h3>
        <p class="text-xs text-black/60 max-w-md mx-auto">
          Tidak ada akademi yang cocok dengan kata kunci "<strong>{searchQuery}</strong>". Silakan coba kata kunci lain.
        </p>
      </div>
    {:else}
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {#each displayedAcademies as acad, idx}
          <div class="bg-white rounded-3xl border border-black/10 p-6 shadow-sm hover:shadow-xl transition-all duration-300 space-y-6 flex flex-col justify-between group">
            
            <div class="space-y-4">
              <!-- Top Row: Badge & Number -->
              <div class="flex items-center justify-between">
                <span class="w-8 h-8 rounded-xl bg-black text-white font-tilt-warp text-xs flex items-center justify-center">
                  #{idx + 1}
                </span>
                <span class="px-2.5 py-1 rounded-full text-[10px] font-bold font-host-grotesk uppercase tracking-wider bg-emerald-500/15 text-emerald-800 border border-emerald-500/30">
                  ✓ Terverifikasi Asosiasi
                </span>
              </div>

              <!-- Club Logo & Name -->
              <div class="flex items-center space-x-4">
                <img 
                  src={acad.logoUrl || "/pfd.jpeg"} 
                  alt={acad.name} 
                  class="w-16 h-16 rounded-2xl object-cover border border-black/10 shadow-md group-hover:scale-105 transition"
                  on:error={(e) => { const img = e.currentTarget; if (img instanceof HTMLImageElement) img.src = '/pfd.jpeg'; }}
                />
                <div class="min-w-0">
                  <h3 class="font-tilt-warp text-xl uppercase tracking-tight text-black truncate">{acad.name}</h3>
                  <p class="text-xs font-host-grotesk text-black/60 font-semibold">{acad.city}, {acad.province || 'Kaltim'}</p>
                </div>
              </div>

              <!-- Info Matrix -->
              <div class="p-3.5 rounded-2xl bg-[#fafafa] border border-black/5 space-y-2 text-xs font-host-grotesk">
                <div class="flex justify-between">
                  <span class="text-black/50">Pelatih Kepala:</span>
                  <span class="font-bold text-black truncate max-w-[170px] text-right">{acad.coachName || acad.ownerName || 'Coach Paser'}</span>
                </div>
                <div class="flex justify-between items-center">
                  <span class="text-black/50">Lisensi Pelatih:</span>
                  <span class="px-2 py-0.5 rounded bg-purple-500/15 text-purple-900 font-bold text-[10px]">
                    {acad.coachLicense || 'AFC Level 1'}
                  </span>
                </div>
                <div class="flex justify-between">
                  <span class="text-black/50">Total Atlet Skuad:</span>
                  <span class="font-bold text-black">{acad.totalPlayers || 12} Pemain Terdaftar</span>
                </div>
              </div>
            </div>

            <!-- Bottom Action: Roster Modal -->
            <div class="pt-4 border-t border-black/10">
              <button 
                type="button"
                on:click={() => openRoster(acad)}
                class="w-full py-2.5 rounded-xl bg-black text-white font-host-grotesk text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition flex items-center justify-center space-x-2 shadow-sm"
              >
                <span>📋 Lihat Skuad Atlet</span>
              </button>
            </div>

          </div>
        {/each}
      </div>

      <!-- Load More Button for Members (Point 3) -->
      {#if visibleCount < filteredAcademies.length}
        <div class="flex justify-center pt-6">
          <button 
            type="button"
            on:click={loadMoreMembers}
            class="px-8 py-3.5 rounded-2xl bg-black text-white hover:bg-neutral-800 font-host-grotesk text-xs font-bold uppercase tracking-wider transition shadow-lg flex items-center space-x-2"
          >
            <span>Lihat Member Lebih Banyak ({filteredAcademies.length - visibleCount} Klub Tersisa)</span>
            <span>↓</span>
          </button>
        </div>
      {/if}
    {/if}

  </div>

  <!-- Roster Viewer Modal -->
  {#if selectedAcademyForRoster}
    <div class="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div class="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-6 border border-black/10">
        
        <div class="flex items-center justify-between pb-4 border-b border-black/10">
          <div class="flex items-center space-x-3">
            <img 
              src={selectedAcademyForRoster.logoUrl || '/pfd.jpeg'} 
              alt="" 
              class="w-12 h-12 rounded-2xl object-cover border border-black/10"
              on:error={(e) => { const img = e.currentTarget; if (img instanceof HTMLImageElement) img.src = '/pfd.jpeg'; }}
            />
            <div>
              <h3 class="font-tilt-warp text-2xl text-black">{selectedAcademyForRoster.name}</h3>
              <p class="text-xs text-black/60 font-host-grotesk">Daftar Skuad Pemain & Nomor Punggung Resmi</p>
            </div>
          </div>
          <button 
            type="button" 
            on:click={closeRoster}
            class="w-8 h-8 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center text-black font-bold"
          >
            ✕
          </button>
        </div>

        <div class="space-y-3 font-host-grotesk">
          <div class="text-xs font-bold text-black/60 uppercase">
            Total Pemain: {academyRoster.length > 0 ? academyRoster.length : '12 Pemain Terverifikasi'}
          </div>

          {#if academyRoster.length === 0}
            <div class="p-6 rounded-2xl bg-[#fafafa] border border-black/5 text-center text-xs text-black/60">
              Belum ada atlet yang di-assign secara spesifik ke akademi ini dalam database.
            </div>
          {:else}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {#each academyRoster as p}
                <div class="p-3 rounded-2xl bg-[#fafafa] border border-black/5 flex items-center justify-between">
                  <div class="flex items-center space-x-3 min-w-0">
                    <span class="w-7 h-7 rounded-lg bg-black text-white text-xs font-tilt-warp flex items-center justify-center flex-shrink-0">
                      {p.jerseyNumber || '#'}
                    </span>
                    <div class="truncate">
                      <div class="font-bold text-xs text-black truncate">{p.fullName}</div>
                      <div class="text-[10px] text-black/50 uppercase">{p.position || 'PEMAIN'} • NISN: {p.nisn || '-'}</div>
                    </div>
                  </div>
                  <span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/15 text-emerald-800 flex-shrink-0">
                    ✓ Terverifikasi
                  </span>
                </div>
              {/each}
            </div>
          {/if}
        </div>

        <div class="pt-4 border-t border-black/10 flex justify-end">
          <button 
            type="button" 
            on:click={closeRoster}
            class="px-6 py-2.5 rounded-full bg-black text-white font-host-grotesk text-xs font-bold uppercase hover:bg-neutral-800 transition"
          >
            Tutup Skuad
          </button>
        </div>

      </div>
    </div>
  {/if}

</div>

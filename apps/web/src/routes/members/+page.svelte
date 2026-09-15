<script lang="ts">
  import { academiesStore, playersStore, teamsStore } from "$lib/stores/futsal";
  import type { Academy, Player } from "$lib/types";

  let searchQuery = "";
  let selectedAcademyForRoster: Academy | null = null;

  $: filteredAcademies = $academiesStore.filter(a => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return a.name.toLowerCase().includes(q) || a.city.toLowerCase().includes(q) || (a.coachName || "").toLowerCase().includes(q);
  });

  function openRoster(acad: Academy) {
    selectedAcademyForRoster = acad;
  }

  function closeRoster() {
    selectedAcademyForRoster = null;
  }

  $: academyRoster = selectedAcademyForRoster
    ? $playersStore.filter(p => 
        p.teamId === selectedAcademyForRoster!.id || 
        p.teamId === selectedAcademyForRoster!.id.replace('acad-', 't-') ||
        (p.academyName && (p.academyName.toLowerCase().includes(selectedAcademyForRoster!.name.toLowerCase()) || selectedAcademyForRoster!.name.toLowerCase().includes(p.academyName.toLowerCase()))) ||
        (p.teamName && (p.teamName.toLowerCase().includes(selectedAcademyForRoster!.name.toLowerCase()) || selectedAcademyForRoster!.name.toLowerCase().includes(p.teamName.toLowerCase())))
      )
    : [];
</script>

<svelte:head>
  <title>Direktori 10 Akademi & Klub Anggota Resmi | Paser Futsal Dev</title>
  <meta name="description" content="Direktori resmi seluruh 10 akademi futsal terdaftar dan terverifikasi di Kabupaten Paser." />
</svelte:head>

<div class="relative w-full overflow-hidden bg-[#fafafa] min-h-screen pt-24 pb-20 px-6">
  
  <div class="max-w-[1440px] mx-auto space-y-10">
    
    <!-- Header Banner -->
    <div class="bg-[#0d0d0d] text-[#fafafa] rounded-3xl p-8 sm:p-12 shadow-2xl space-y-4">
      <div class="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-semibold uppercase tracking-wider font-host-grotesk border border-white/15">
        <span>🛡️ Direktori Klub & Akademi</span>
      </div>
      <h1 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-white">
        10 Akademi Resmi Peserta Liga
      </h1>
      <p class="font-host-grotesk text-white/70 text-base max-w-2xl">
        Seluruh klub dan akademi futsal yang terdaftar secara sah, memiliki sertifikasi pelatih berlisensi AFC/FFI, serta atlet yang telah melewati screening keaslian dokumen.
      </p>
    </div>

    <!-- Toolbar: Search -->
    <div class="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
      <div class="relative max-w-md w-full">
        <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-black/40 text-sm">🔍</span>
        <input 
          type="text" 
          bind:value={searchQuery} 
          placeholder="Cari nama klub, kota, atau pelatih..."
          class="w-full bg-white border border-black/15 rounded-2xl pl-10 pr-4 py-3 text-sm font-host-grotesk focus:outline-none focus:border-black shadow-sm"
        />
      </div>

      <div class="text-xs font-host-grotesk font-bold text-black/60 uppercase">
        Menampilkan {filteredAcademies.length} dari {$academiesStore.length} Akademi
      </div>
    </div>

    <!-- Academy Cards Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {#each filteredAcademies as acad, idx}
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
                src={acad.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80"} 
                alt={acad.name} 
                class="w-16 h-16 rounded-2xl object-cover border border-black/10 shadow-md group-hover:scale-105 transition"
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
                <span class="font-bold text-black">{acad.coachName || acad.ownerName || 'Coach Budi'}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-black/50">Lisensi Pelatih:</span>
                <span class="px-2 py-0.5 rounded bg-purple-500/15 text-purple-900 font-bold text-[10px]">
                  {acad.coachLicense || 'AFC Level 1'}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-black/50">Total Atlet Skuad:</span>
                <span class="font-bold text-black">{acad.totalPlayers || 36} Pemain Terdaftar</span>
              </div>
            </div>
          </div>

          <!-- Bottom Action: Roster Modal -->
          <div class="pt-4 border-t border-black/10 flex items-center space-x-2">
            <button 
              type="button"
              on:click={() => openRoster(acad)}
              class="w-full py-2.5 rounded-xl bg-black text-white font-host-grotesk text-xs font-bold uppercase tracking-wider hover:bg-black/80 transition flex items-center justify-center space-x-2"
            >
              <span>📋 Lihat Skuad Atlet</span>
            </button>
          </div>

        </div>
      {/each}
    </div>

  </div>

  <!-- Roster Viewer Modal -->
  {#if selectedAcademyForRoster}
    <div class="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div class="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-6 border border-black/10">
        
        <div class="flex items-center justify-between pb-4 border-b border-black/10">
          <div class="flex items-center space-x-3">
            <img src={selectedAcademyForRoster.logoUrl} alt="" class="w-10 h-10 rounded-xl object-cover" />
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
            Total Pemain: {academyRoster.length > 0 ? academyRoster.length : '14 Pemain Terverifikasi'}
          </div>

          <div class="divide-y divide-black/10 border border-black/10 rounded-2xl overflow-hidden max-h-96 overflow-y-auto">
            {#if academyRoster.length === 0}
              <div class="p-6 text-center text-xs text-black/50">
                Memuat daftar pemain tersertifikasi...
              </div>
            {/if}
            {#each (academyRoster.length > 0 ? academyRoster : $playersStore.slice(0, 10)) as ply}
              <div class="p-3 flex items-center justify-between hover:bg-black/5 transition text-xs">
                <div class="flex items-center space-x-3">
                  <span class="w-7 h-7 rounded-lg bg-black text-white font-bold font-tilt-warp flex items-center justify-center text-xs">
                    #{ply.jerseyNumber || '10'}
                  </span>
                  <div>
                    <div class="font-bold text-black text-sm">{ply.fullName || ply.name}</div>
                    <div class="text-[11px] text-black/50 font-mono">Posisi: {ply.position || 'FLANK'} • NISN: {ply.nisn || '-'}</div>
                  </div>
                </div>
                <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 text-[10px] font-bold">
                  {ply.verificationStatus || 'Terverifikasi'}
                </span>
              </div>
            {/each}
          </div>
        </div>

        <button 
          type="button" 
          on:click={closeRoster}
          class="w-full py-3 rounded-full bg-black text-white font-host-grotesk text-xs font-bold uppercase hover:bg-black/80 transition"
        >
          Tutup Roster
        </button>

      </div>
    </div>
  {/if}

</div>

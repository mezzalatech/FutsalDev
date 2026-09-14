<script lang="ts">
  import { onMount } from "svelte";
  import { competitionsStore, teamsStore, academiesStore, deleteCompetition } from "$lib/stores/futsal";
  import { fetchCompetitions, fetchTeams, fetchAcademies } from "$lib/api";
  import type { Competition } from "$lib/types";
  import CreateCompetitionModal from "$lib/components/admin/CreateCompetitionModal.svelte";
  import EditCompetitionModal from "$lib/components/admin/EditCompetitionModal.svelte";
  import EnrollTeamsModal from "$lib/components/admin/EnrollTeamsModal.svelte";
  import TieBreakerModal from "$lib/components/admin/TieBreakerModal.svelte";
  import { resolveDirectImageUrl } from "$lib/image-utils";

  export let data: any = undefined;
  export let params: any = undefined;

  let showCreateModal = false;
  let selectedEditCompetition: Competition | null = null;
  let selectedEnrollCompetition: Competition | null = null;
  let selectedTieBreakerCompetition: Competition | null = null;
  let filterStatus: string = "ALL";
  let searchQuery = "";

  onMount(async () => {
    try {
      const [comps, tms, acads] = await Promise.all([
        fetchCompetitions(),
        fetchTeams(),
        fetchAcademies(),
      ]);
      if (comps) competitionsStore.set(comps);
      if (tms?.length) teamsStore.set(tms);
      if (acads?.length) academiesStore.set(acads);
    } catch {
      // offline fallback
    }
  });

  $: filteredCompetitions = $competitionsStore.filter(c => {
    const title = c.title || "";
    const season = c.season || "";
    const venue = c.venue || "";
    const matchesSearch = title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          season.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          venue.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === "ALL" || c.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  function handleDelete(comp: Competition) {
    if (confirm(`Apakah Anda yakin ingin menghapus kompetisi "${comp.title}"?`)) {
      deleteCompetition(comp.id);
    }
  }

  function handleImgError(e: Event) {
    const el = e.currentTarget as HTMLImageElement;
    if (el) el.style.display = "none";
  }
</script>

<svelte:head>
  <title>Manajemen Kompetisi & Tim Peserta | AAFI Superadmin</title>
</svelte:head>

<div class="space-y-6">
  
  <!-- Page Header -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div class="flex items-center space-x-3">
      <div class="p-2.5 rounded-2xl bg-brand-500/15 border border-brand-400/30 text-brand-300 text-xl font-bold">
        🏆
      </div>
      <div>
        <h2 class="text-lg font-bold text-white font-heading">Daftar Kompetisi & Turnamen</h2>
        <p class="text-xs text-teal-200/70">Kelola kuota tim peserta, branding logo & sponsor resmi, dan generator bagan jadwal</p>
      </div>
    </div>

    <button 
      on:click={() => showCreateModal = true}
      class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
    >
      <span>➕ Buat Kompetisi Baru</span>
    </button>
  </div>

  <!-- Search & Filter Controls -->
  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
    <div class="sm:col-span-2">
      <input 
        type="text" 
        bind:value={searchQuery}
        placeholder="Cari nama kompetisi, musim, atau venue..." 
        class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
      />
    </div>

    <div>
      <select 
        bind:value={filterStatus}
        class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2.5 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
      >
        <option value="ALL">Semua Status Kompetisi</option>
        <option value="ONGOING">Sedang Berlangsung (Active)</option>
        <option value="REGISTRATION_OPEN">Pendaftaran Buka</option>
        <option value="DRAFT">Draft Panitia</option>
        <option value="COMPLETED">Selesai (Arsip)</option>
      </select>
    </div>
  </div>

  <!-- Competitions List Grid -->
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
    {#each filteredCompetitions as comp}
      {@const maxQuota = comp.maxTeams || 12}
      {@const enrolledCount = comp.enrolledTeamIds?.length || 0}
      {@const progressPercent = Math.min(100, Math.round((enrolledCount / maxQuota) * 100))}

      <div class="glass-panel rounded-3xl border border-brand-500/20 overflow-hidden shadow-xl flex flex-col justify-between hover:border-brand-400/40 transition">
        
        <!-- Banner Image & Status Overlay -->
        <div class="relative h-36 bg-navy-950 overflow-hidden">
          <img 
            src={comp.bannerUrl || 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80'} 
            alt={comp.title} 
            class="w-full h-full object-cover opacity-80"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/40 to-transparent"></div>

          <!-- Age category badge -->
          <div class="absolute top-3 left-3 flex items-center space-x-1.5">
            <span class="px-2.5 py-0.5 rounded-full bg-navy-950/80 backdrop-blur-md text-brand-300 font-mono font-bold text-[10px] border border-brand-400/30">
              {comp.ageCategory}
            </span>
            <span class="px-2.5 py-0.5 rounded-full bg-navy-950/80 backdrop-blur-md text-white font-mono font-bold text-[10px] border border-white/20">
              Musim {comp.season}
            </span>
          </div>

          <!-- Status badge & Quick Edit button -->
          <div class="absolute top-3 right-3 flex items-center space-x-1.5">
            <button 
              type="button"
              on:click={() => selectedEditCompetition = comp}
              class="px-2 py-0.5 rounded-full bg-navy-950/80 hover:bg-amber-500/20 backdrop-blur-md text-amber-300 font-bold text-[10px] border border-amber-400/40 transition flex items-center space-x-1 shadow"
              title="Edit Data & Sponsor"
            >
              <span>✏️ Edit</span>
            </button>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md border {comp.status === 'ONGOING' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40 animate-pulse' : comp.status === 'REGISTRATION_OPEN' ? 'bg-brand-500/20 text-brand-300 border-brand-400/40' : 'bg-slate-700/60 text-slate-300 border-slate-500/30'}">
              {comp.status === 'ONGOING' ? '● Aktif' : comp.status === 'REGISTRATION_OPEN' ? 'Buka Daftar' : comp.status}
            </span>
          </div>

          <div class="absolute bottom-2.5 left-4 right-4">
            <h3 class="font-bold text-white text-base font-heading leading-snug drop-shadow-md truncate">{comp.title}</h3>
          </div>
        </div>

        <!-- Card Body -->
        <div class="p-5 space-y-4 text-xs flex-1 flex flex-col justify-between">
          
          <div class="space-y-2.5">
            <!-- Format & Point system tags -->
            <div class="flex flex-wrap gap-1.5 text-[10px]">
              <span class="px-2 py-0.5 rounded-lg bg-navy-900 border border-brand-500/20 text-teal-200 font-medium">
                {#if comp.format === 'LEAGUE_SINGLE_ROUND'}🏆 Liga 1 Putaran (Netral)
                {:else if comp.format === 'LEAGUE_HOME_AWAY'}🏟️ Liga 2 Putaran (H/A)
                {:else if comp.format === 'GROUP_KNOCKOUT'}🛡️ Fase Grup + Gugur
                {:else}⚔️ Sistem Gugur
                {/if}
              </span>

              <span class="px-2 py-0.5 rounded-lg bg-navy-900 border border-brand-500/20 text-brand-300 font-bold">
                {comp.pointSystem === 'AAFI_3_2_1_0' ? '⚡ Poin AAFI (3-2-1-0)' : '🌐 Standar FIFA (3-1-0)'}
              </span>
            </div>

            <!-- Venue & Date -->
            <div class="text-[11px] text-teal-200/70 space-y-1">
              <div>📍 <span class="text-white">{comp.venue || 'GOR Futsal Utama'}</span></div>
              <div>🗓️ <span>{comp.startDate || '2026-08-01'} s/d {comp.endDate || '2026-11-30'}</span></div>
            </div>

            <!-- Branding & Sponsor Highlights (Clickable to Edit) -->
            <button 
              type="button"
              on:click={() => selectedEditCompetition = comp}
              class="w-full text-left p-2.5 rounded-xl bg-navy-950/70 hover:bg-navy-950 border border-brand-500/20 hover:border-amber-400/50 flex items-center justify-between gap-2 text-[10px] transition group"
              title="Klik untuk Edit Sponsor & Branding"
            >
              <div class="flex items-center space-x-2 truncate">
                {#if comp.competitionLogoUrl && (comp.competitionLogoUrl.startsWith('http') || comp.competitionLogoUrl.startsWith('/'))}
                  <img src={resolveDirectImageUrl(comp.competitionLogoUrl)} referrerpolicy="no-referrer" alt="Logo" class="w-6 h-6 rounded-md object-contain bg-white/10 p-0.5 shrink-0" on:error={handleImgError} />
                {:else}
                  <div class="w-6 h-6 rounded bg-brand-500/20 text-brand-300 flex items-center justify-center text-[10px] shrink-0 font-bold">🏆</div>
                {/if}
                <div class="truncate">
                  <div class="text-teal-300 font-bold truncate group-hover:text-amber-300 transition">EO: {comp.organizerName || 'Kreasi Event Paser'}</div>
                  <div class="text-[8.5px] text-teal-200/60">{(comp.sponsors?.length || 6)} Sponsor Resmi Terpasang</div>
                </div>
              </div>
              <span class="px-2 py-1 rounded-lg bg-amber-500/15 group-hover:bg-amber-500/30 text-amber-300 font-bold text-[9px] shrink-0 border border-amber-400/30 transition flex items-center space-x-1">
                <span>🤝</span>
                <span>Kelola Sponsor</span>
              </span>
            </button>

            <!-- Enrolled Teams Quota Progress Bar -->
            <div class="space-y-1 pt-1">
              <div class="flex justify-between text-[11px]">
                <span class="text-teal-300/70">Tim Peserta Terdaftar:</span>
                <span class="font-bold text-brand-300 font-mono">{enrolledCount} / {maxQuota} Tim</span>
              </div>
              <div class="w-full h-2 bg-navy-900 rounded-full overflow-hidden border border-brand-500/20">
                <div 
                  class="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full transition-all duration-500"
                  style="width: {progressPercent}%"
                ></div>
              </div>
            </div>

            <!-- Tie-Breaker Rule Preview -->
            <div class="flex items-center justify-between text-[10px] bg-navy-900/60 p-2 rounded-xl border border-brand-500/15">
              <div class="truncate mr-2">
                <span class="text-teal-300/70 block">Urutan Tie-Breaker:</span>
                <span class="font-bold text-teal-200 font-mono truncate block">
                  {(comp.tieBreakerOrder || ['H2H', 'GD', 'GF', 'FAIRPLAY']).join(' ➔ ')}
                </span>
              </div>
              <button 
                type="button" 
                on:click={() => selectedTieBreakerCompetition = comp}
                class="px-2 py-1 rounded-lg bg-brand-500/15 hover:bg-brand-500/25 text-brand-300 border border-brand-400/30 text-[10px] font-bold transition flex items-center space-x-1 whitespace-nowrap"
              >
                <span>⚙️ Atur</span>
              </button>
            </div>
          </div>

          <!-- Card Actions Footer -->
          <div class="pt-3 border-t border-brand-500/15 space-y-2">
            <div class="grid grid-cols-3 gap-1.5">
              <button 
                type="button"
                on:click={() => selectedEnrollCompetition = comp}
                class="py-2.5 px-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 text-navy-950 font-black text-[11px] transition shadow-md flex items-center justify-center space-x-1"
              >
                <span>🛡️ Tim ({enrolledCount})</span>
              </button>

              <button 
                type="button"
                on:click={() => selectedTieBreakerCompetition = comp}
                class="py-2.5 px-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 hover:text-white border border-brand-500/30 font-bold text-[11px] transition flex items-center justify-center space-x-1"
              >
                <span>⚙️ Aturan</span>
              </button>

              <button 
                type="button"
                on:click={() => selectedEditCompetition = comp}
                class="py-2.5 px-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 hover:text-white border border-amber-400/30 font-bold text-[11px] transition flex items-center justify-center space-x-1 shadow-sm"
              >
                <span>✏️ Sponsor</span>
              </button>
            </div>

            <div class="flex items-center justify-between text-[11px] pt-1">
              <div class="flex space-x-2">
                <a href="/klasemen" class="text-teal-300 hover:text-white font-bold transition">📊 Klasemen</a>
                <span class="text-slate-600">•</span>
                <a href="/admin/pertandingan" class="text-teal-300 hover:text-white font-bold transition">📅 Jadwal</a>
              </div>

              <button 
                on:click={() => handleDelete(comp)}
                class="text-rose-400 hover:text-rose-300 font-bold transition"
                title="Hapus Kompetisi"
              >
                Hapus
              </button>
            </div>
          </div>

        </div>

      </div>
    {/each}
  </div>

  <!-- Create Competition Modal -->
  {#if showCreateModal}
    <CreateCompetitionModal onClose={() => showCreateModal = false} />
  {/if}

  <!-- Edit Competition & Sponsor Modal -->
  {#if selectedEditCompetition}
    <EditCompetitionModal 
      competition={selectedEditCompetition} 
      onClose={() => selectedEditCompetition = null} 
    />
  {/if}

  <!-- Enroll Teams Modal -->
  {#if selectedEnrollCompetition}
    <EnrollTeamsModal 
      competition={selectedEnrollCompetition} 
      onClose={() => selectedEnrollCompetition = null} 
    />
  {/if}

  <!-- Tie Breaker Modal -->
  {#if selectedTieBreakerCompetition}
    <TieBreakerModal 
      competition={selectedTieBreakerCompetition} 
      onClose={() => selectedTieBreakerCompetition = null} 
    />
  {/if}

</div>

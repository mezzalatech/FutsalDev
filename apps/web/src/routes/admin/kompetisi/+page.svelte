<script lang="ts">
  import { onMount } from "svelte";
  import { 
    competitionsStore, 
    teamsStore, 
    academiesStore, 
    organizersStore,
    deleteCompetition,
    createOrganizer,
    updateOrganizer,
    deleteOrganizer
  } from "$lib/stores/futsal";
  import { 
    fetchCompetitions, 
    fetchTeams, 
    fetchAcademies, 
    fetchOrganizers,
    fetchCompetitionMembers,
    assignCompetitionMemberApi,
    removeCompetitionMemberApi
  } from "$lib/api";
  import type { Competition, Organizer, CompetitionMember } from "$lib/types";
  import CreateCompetitionModal from "$lib/components/admin/CreateCompetitionModal.svelte";
  import EditCompetitionModal from "$lib/components/admin/EditCompetitionModal.svelte";
  import EnrollTeamsModal from "$lib/components/admin/EnrollTeamsModal.svelte";
  import TieBreakerModal from "$lib/components/admin/TieBreakerModal.svelte";
  import { resolveDirectImageUrl } from "$lib/image-utils";

  export let data: any = undefined;
  export let params: any = undefined;

  let activeTab: "COMPETITIONS" | "ORGANIZERS" | "DELEGATIONS" = "COMPETITIONS";

  // Modals state
  let showCreateModal = false;
  let selectedEditCompetition: Competition | null = null;
  let selectedEnrollCompetition: Competition | null = null;
  let selectedTieBreakerCompetition: Competition | null = null;
  let filterStatus: string = "ALL";
  let searchQuery = "";

  // Organizers modal & state
  let showOrganizerModal = false;
  let editingOrganizer: Organizer | null = null;
  let orgForm = {
    name: "",
    slug: "",
    contactPerson: "",
    phone: "",
    email: "",
    address: "",
    status: "ACTIVE" as "ACTIVE" | "VERIFIED" | "INACTIVE",
  };

  // Delegations state
  let selectedCompForDelegation = "";
  let compMembersList: CompetitionMember[] = [];
  let isFetchingMembers = false;
  let showAssignModal = false;
  let assignForm = {
    userId: "usr-2",
    userName: "Operator GOR Sadurengas",
    role: "MATCH_OPERATOR",
    expiresAt: "",
  };

  const availableUsers = [
    { id: "usr-1", name: "Super Admin Paser Futsal Dev", email: "admin@paserfutsal.dev", role: "SUPERADMIN" },
    { id: "usr-2", name: "Operator GOR Sadurengas", email: "operator@paserfutsal.dev", role: "OPERATOR" },
    { id: "usr-6", name: "Ketua Panitia Piala Bupati Open", email: "eo.bupati@paser.dev", role: "ORGANIZER_ADMIN" },
    { id: "usr-7", name: "Operator Lapangan Turnamen Open", email: "operator.open@paser.dev", role: "OPERATOR" },
  ];

  onMount(async () => {
    try {
      const [comps, tms, acads, orgs] = await Promise.all([
        fetchCompetitions(),
        fetchTeams(),
        fetchAcademies(),
        fetchOrganizers(),
      ]);
      if (comps) competitionsStore.set(comps);
      if (tms?.length) teamsStore.set(tms);
      if (acads?.length) academiesStore.set(acads);
      if (orgs?.length) organizersStore.set(orgs);
    } catch {
      // offline fallback
    }

    if ($competitionsStore.length > 0) {
      selectedCompForDelegation = $competitionsStore[0].id;
      loadCompMembers(selectedCompForDelegation);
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

  async function loadCompMembers(compId: string) {
    if (!compId) return;
    isFetchingMembers = true;
    try {
      compMembersList = await fetchCompetitionMembers(compId);
    } catch {
      compMembersList = [];
    } finally {
      isFetchingMembers = false;
    }
  }

  function handleDelete(comp: Competition) {
    if (confirm(`Apakah Anda yakin ingin menghapus kompetisi "${comp.title}"?`)) {
      deleteCompetition(comp.id);
    }
  }

  function openCreateOrg() {
    editingOrganizer = null;
    orgForm = { name: "", slug: "", contactPerson: "", phone: "", email: "", address: "", status: "ACTIVE" };
    showOrganizerModal = true;
  }

  function openEditOrg(org: Organizer) {
    editingOrganizer = org;
    orgForm = {
      name: org.name,
      slug: org.slug,
      contactPerson: org.contactPerson || "",
      phone: org.phone || "",
      email: org.email || "",
      address: org.address || "",
      status: org.status || "ACTIVE",
    };
    showOrganizerModal = true;
  }

  function saveOrganizer() {
    if (!orgForm.name.trim()) return alert("Nama penyelenggara wajib diisi");

    if (editingOrganizer) {
      updateOrganizer({
        ...editingOrganizer,
        ...orgForm,
      });
    } else {
      const newOrg: Organizer = {
        id: "org-" + Date.now(),
        ...orgForm,
        slug: orgForm.slug || orgForm.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        competitionCount: 0,
        createdAt: new Date().toISOString().split("T")[0],
      };
      createOrganizer(newOrg);
    }
    showOrganizerModal = false;
  }

  function handleRemoveOrg(org: Organizer) {
    if (confirm(`Hapus EO "${org.name}"?`)) {
      deleteOrganizer(org.id);
    }
  }

  async function handleAssignMember() {
    if (!selectedCompForDelegation) return alert("Pilih turnamen terlebih dahulu");
    const u = availableUsers.find(x => x.id === assignForm.userId);
    
    await assignCompetitionMemberApi({
      competitionId: selectedCompForDelegation,
      userId: assignForm.userId,
      role: assignForm.role,
      expiresAt: assignForm.expiresAt || undefined,
    });

    showAssignModal = false;
    await loadCompMembers(selectedCompForDelegation);
  }

  async function handleRevokeMember(mId: string) {
    if (confirm("Cabut hak akses panitia ini?")) {
      await removeCompetitionMemberApi(mId);
      await loadCompMembers(selectedCompForDelegation);
    }
  }

  function handleImgError(e: Event) {
    const el = e.currentTarget as HTMLImageElement;
    if (el) el.style.display = "none";
  }
</script>

<svelte:head>
  <title>Manajemen Kompetisi & Multi-EO | Portal Superadmin</title>
</svelte:head>

<div class="space-y-6">
  
  <!-- Page Header -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div class="flex items-center space-x-3">
      <div class="p-2.5 rounded-2xl bg-brand-500/15 border border-brand-400/30 text-brand-300 text-xl font-bold">
        🏆
      </div>
      <div>
        <h2 class="text-lg font-bold text-white font-heading">Kompetisi, Turnamen & Multi-EO</h2>
        <p class="text-xs text-teal-200/70">Kelola kompetisi resmi AAFI, open tournament panitia eksternal, dan delegasi hak akses operator</p>
      </div>
    </div>

    <div class="flex items-center space-x-2">
      {#if activeTab === 'COMPETITIONS'}
        <button 
          on:click={() => showCreateModal = true}
          class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
        >
          <span>➕ Buat Kompetisi Baru</span>
        </button>
      {:else if activeTab === 'ORGANIZERS'}
        <button 
          on:click={openCreateOrg}
          class="px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
        >
          <span>🏢 Daftarkan EO Baru</span>
        </button>
      {/if}
    </div>
  </div>

  <!-- Sub-Tabs Navigation -->
  <div class="flex flex-wrap items-center gap-2 border-b border-brand-500/20 pb-3">
    <button 
      type="button"
      on:click={() => activeTab = 'COMPETITIONS'}
      class="px-4 py-2 rounded-xl text-xs font-bold transition {activeTab === 'COMPETITIONS' ? 'bg-brand-500 text-navy-950 shadow-md font-black' : 'bg-navy-900 text-teal-200/70 hover:text-white border border-brand-500/20'}"
    >
      🏆 Daftar Kompetisi ({$competitionsStore.length})
    </button>

    <button 
      type="button"
      on:click={() => activeTab = 'ORGANIZERS'}
      class="px-4 py-2 rounded-xl text-xs font-bold transition {activeTab === 'ORGANIZERS' ? 'bg-brand-500 text-navy-950 shadow-md font-black' : 'bg-navy-900 text-teal-200/70 hover:text-white border border-brand-500/20'}"
    >
      🏢 Event Organizer / EO ({$organizersStore.length})
    </button>

    <button 
      type="button"
      on:click={() => { activeTab = 'DELEGATIONS'; if (selectedCompForDelegation) loadCompMembers(selectedCompForDelegation); }}
      class="px-4 py-2 rounded-xl text-xs font-bold transition {activeTab === 'DELEGATIONS' ? 'bg-brand-500 text-navy-950 shadow-md font-black' : 'bg-navy-900 text-teal-200/70 hover:text-white border border-brand-500/20'}"
    >
      👥 Delegasi Panitia & Operator Lapangan
    </button>
  </div>

  <!-- 1. TAB: COMPETITIONS -->
  {#if activeTab === 'COMPETITIONS'}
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
                  {comp.format === 'LEAGUE_DOUBLE_ROUND' ? '🏟️ Liga Home & Away' : '🏆 Liga Putaran Tunggal'}
                </span>

                <span class="px-2 py-0.5 rounded-lg bg-navy-900 border border-brand-500/20 text-brand-300 font-bold">
                  {comp.pointSystem === 'AAFI_3_2_1_0' ? '⚡ Poin AAFI (3-2-1-0)' : '🌐 Standar FIFA'}
                </span>
              </div>

              <!-- Venue & Date -->
              <div class="text-[11px] text-teal-200/70 space-y-1">
                <div>📍 <span class="text-white">{comp.venue || 'GOR Sadurengas Paser'}</span></div>
                <div>🗓️ <span>{comp.startDate || 'Sep 2026'} s/d {comp.endDate || 'Des 2026'}</span></div>
              </div>

              <!-- Organizer Badge -->
              <div class="p-2.5 rounded-xl bg-navy-950/70 border border-brand-500/20 text-[10px] flex items-center justify-between">
                <span class="text-teal-200/60">Penyelenggara / EO:</span>
                <span class="font-bold text-amber-300">{comp.organizerName || 'Asosiasi Futsal Paser'}</span>
              </div>
            </div>

            <!-- Quota & Enrolled Teams Meter -->
            <div class="space-y-1.5 pt-3 border-t border-brand-500/15">
              <div class="flex justify-between text-[11px]">
                <span class="text-teal-200/60">Tim Terdaftar:</span>
                <span class="font-mono font-bold text-brand-300">{enrolledCount} / {maxQuota} Tim</span>
              </div>
              <div class="w-full bg-navy-950 rounded-full h-2 overflow-hidden border border-brand-500/20">
                <div class="bg-gradient-to-r from-brand-500 to-teal-400 h-full rounded-full transition-all" style="width: {progressPercent}%"></div>
              </div>
            </div>

            <!-- Actions Row -->
            <div class="pt-3 border-t border-brand-500/15 flex items-center justify-between gap-2">
              <button 
                type="button"
                on:click={() => selectedEnrollCompetition = comp}
                class="flex-1 py-2 rounded-xl bg-brand-500/15 hover:bg-brand-500/30 text-brand-300 border border-brand-400/30 font-bold text-xs transition"
              >
                👥 Kelola Tim ({enrolledCount})
              </button>

              <button 
                type="button"
                on:click={() => { selectedCompForDelegation = comp.id; activeTab = 'DELEGATIONS'; loadCompMembers(comp.id); }}
                class="px-3 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/30 text-purple-300 border border-purple-400/30 font-bold text-xs transition"
                title="Atur Panitia & Operator"
              >
                👮 Panitia
              </button>

              <button 
                type="button"
                on:click={() => handleDelete(comp)}
                class="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition"
                title="Hapus Kompetisi"
              >
                🗑️
              </button>
            </div>

          </div>

        </div>
      {/each}
    </div>

  <!-- 2. TAB: ORGANIZERS -->
  {:else if activeTab === 'ORGANIZERS'}
    <div class="space-y-4">
      <div class="p-4 rounded-2xl bg-navy-900/60 border border-brand-500/20 text-xs text-teal-200/80 leading-relaxed">
        💡 <strong>Arsitektur Multi-EO:</strong> Setiap Event Organizer (EO) memiliki profil dan kontak resmi tersendiri. Ketika ada turnamen open baru (seperti Piala Bupati, Festival Ramadhan, dsb.), Superadmin dapat mendaftarkan EO baru dan mendelegasikan hak akses tanpa mengganggu data kompetisi AAFI.
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
        {#each $organizersStore as org}
          <div class="glass-panel rounded-3xl border border-brand-500/20 p-6 space-y-4 flex flex-col justify-between hover:border-brand-400/40 transition">
            
            <div class="space-y-4">
              <!-- Top Row: Badge & Status -->
              <div class="flex items-center justify-between">
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                  {org.status === 'ACTIVE' ? '✓ Aktif Resmi' : 'Non-Aktif'}
                </span>
                <span class="text-[10px] font-mono text-teal-200/50">ID: {org.id.substring(0, 10)}</span>
              </div>

              <!-- Org Info -->
              <div class="flex items-center space-x-3.5">
                <img 
                  src={org.logoUrl || '/pfd.jpeg'} 
                  alt="" 
                  class="w-12 h-12 rounded-2xl object-cover border border-brand-500/20 p-1 bg-navy-950 shrink-0" 
                  on:error={handleImgError}
                />
                <div class="min-w-0">
                  <h3 class="font-bold text-white text-sm truncate">{org.name}</h3>
                  <p class="text-[11px] text-teal-200/60 truncate">👤 {org.contactPerson || 'Penanggung Jawab'}</p>
                </div>
              </div>

              <!-- Matrix -->
              <div class="p-3 rounded-2xl bg-navy-950/60 border border-brand-500/15 space-y-1.5 text-[11px] text-teal-200/70">
                <div class="flex justify-between">
                  <span>Kontak / WA:</span>
                  <span class="font-mono text-white">{org.phone || '-'}</span>
                </div>
                <div class="flex justify-between">
                  <span>Email Resmi:</span>
                  <span class="text-white truncate max-w-[150px]">{org.email || '-'}</span>
                </div>
                <div class="flex justify-between">
                  <span>Lokasi Sekretariat:</span>
                  <span class="text-white truncate max-w-[150px]">{org.address || 'Kabupaten Paser'}</span>
                </div>
              </div>
            </div>

            <!-- Actions -->
            <div class="pt-4 border-t border-brand-500/15 flex items-center justify-between gap-2">
              <button 
                type="button"
                on:click={() => openEditOrg(org)}
                class="flex-1 py-2 rounded-xl bg-brand-500/15 hover:bg-brand-500/30 text-brand-300 font-bold text-xs border border-brand-400/30 transition"
              >
                ✏️ Edit Profil EO
              </button>
              <button 
                type="button"
                on:click={() => handleRemoveOrg(org)}
                class="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition"
              >
                🗑️
              </button>
            </div>

          </div>
        {/each}
      </div>
    </div>

  <!-- 3. TAB: DELEGATIONS -->
  {:else if activeTab === 'DELEGATIONS'}
    <div class="space-y-6">
      
      <!-- Tournament Selector Bar -->
      <div class="p-5 rounded-3xl bg-navy-900 border border-brand-500/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div class="space-y-1 flex-1">
          <label class="text-xs font-bold text-teal-200 block">Pilih Turnamen / Kompetisi untuk Delegasi Akses:</label>
          <select 
            bind:value={selectedCompForDelegation}
            on:change={() => loadCompMembers(selectedCompForDelegation)}
            class="w-full max-w-md bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-brand-400"
          >
            {#each $competitionsStore as c}
              <option value={c.id}>{c.title} ({c.ageCategory})</option>
            {/each}
          </select>
        </div>

        <button 
          type="button"
          on:click={() => showAssignModal = true}
          class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 font-black text-xs shadow-lg transition flex items-center space-x-1.5"
        >
          <span>➕ Tugaskan Panitia / Operator Baru</span>
        </button>
      </div>

      <!-- Delegated Members Table -->
      <div class="glass-panel rounded-3xl border border-brand-500/20 overflow-hidden shadow-xl">
        <div class="p-4 bg-navy-900/80 border-b border-brand-500/15 flex justify-between items-center text-xs">
          <span class="font-bold text-white">Daftar Panitia, Wasit & Operator Aktif ({compMembersList.length})</span>
          <span class="text-teal-200/60">Turnamen ID: {selectedCompForDelegation}</span>
        </div>

        {#if isFetchingMembers}
          <div class="p-8 text-center text-xs text-teal-200/60">Memuat data panitia...</div>
        {:else if compMembersList.length === 0}
          <div class="p-8 text-center text-xs text-teal-200/60 space-y-2">
            <div>Belum ada panitia atau operator yang didelegasikan secara khusus pada turnamen ini.</div>
            <button 
              type="button" 
              on:click={() => showAssignModal = true}
              class="px-3 py-1.5 rounded-lg bg-brand-500/20 text-brand-300 font-bold text-xs"
            >
              + Tugaskan Sekarang
            </button>
          </div>
        {:else}
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs font-sans">
              <thead class="bg-navy-950/80 text-teal-200/70 border-b border-brand-500/15">
                <tr>
                  <th class="p-3.5">Nama Petugas</th>
                  <th class="p-3.5">Email Akun</th>
                  <th class="p-3.5">Peran Turnamen (Scoped Role)</th>
                  <th class="p-3.5">Status Akses</th>
                  <th class="p-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-brand-500/10 text-white">
                {#each compMembersList as member}
                  <tr class="hover:bg-brand-500/5 transition">
                    <td class="p-3.5 font-bold flex items-center space-x-2">
                      <div class="w-7 h-7 rounded-lg bg-brand-500/20 text-brand-300 flex items-center justify-center font-bold text-xs">
                        👤
                      </div>
                      <span>{member.userName}</span>
                    </td>
                    <td class="p-3.5 font-mono text-teal-200/80">{member.userEmail}</td>
                    <td class="p-3.5">
                      <span class="px-2.5 py-1 rounded-full text-[10px] font-bold font-mono {member.role === 'ORGANIZER_ADMIN' ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30' : member.role === 'MATCH_OPERATOR' ? 'bg-brand-500/20 text-brand-300 border border-brand-400/30' : 'bg-purple-500/20 text-purple-300 border border-purple-400/30'}">
                        {member.role === 'ORGANIZER_ADMIN' ? '👑 Ketua Panitia (EO)' : member.role === 'MATCH_OPERATOR' ? '⚽ Operator Lapangan' : member.role === 'REFEREE' ? '🚩 Wasit Resmi' : '👁️ Viewer'}
                      </span>
                    </td>
                    <td class="p-3.5">
                      <span class="text-emerald-400 font-bold text-[11px]">✓ Aktif</span>
                    </td>
                    <td class="p-3.5 text-right">
                      <button 
                        type="button"
                        on:click={() => handleRevokeMember(member.id)}
                        class="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[11px] font-bold transition"
                      >
                        Cabut Akses
                      </button>
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
      </div>

    </div>
  {/if}

</div>

<!-- ORGANIZER MODAL (Create/Edit) -->
{#if showOrganizerModal}
  <div class="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
    <div class="bg-navy-900 border border-brand-500/30 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-5 text-white">
      
      <div class="flex items-center justify-between pb-3 border-b border-brand-500/20">
        <h3 class="font-bold text-base text-white font-heading">
          {editingOrganizer ? 'Edit Profil Event Organizer' : 'Daftarkan Event Organizer Baru'}
        </h3>
        <button on:click={() => showOrganizerModal = false} class="text-teal-200/50 hover:text-white font-bold">✕</button>
      </div>

      <div class="space-y-3 text-xs">
        <div>
          <label class="font-bold text-teal-200 block mb-1">Nama Organisasi / EO *</label>
          <input 
            type="text" 
            bind:value={orgForm.name} 
            placeholder="Contoh: Panitia Piala Pelajar Paser"
            class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400"
          />
        </div>

        <div>
          <label class="font-bold text-teal-200 block mb-1">Penanggung Jawab / Ketua EO</label>
          <input 
            type="text" 
            bind:value={orgForm.contactPerson} 
            placeholder="Contoh: Hendra Saputra, S.Pd"
            class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400"
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="font-bold text-teal-200 block mb-1">Nomor Telepon / WA</label>
            <input 
              type="text" 
              bind:value={orgForm.phone} 
              placeholder="081234567890"
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400"
            />
          </div>
          <div>
            <label class="font-bold text-teal-200 block mb-1">Email Resmi</label>
            <input 
              type="email" 
              bind:value={orgForm.email} 
              placeholder="eo@paser.dev"
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400"
            />
          </div>
        </div>

        <div>
          <label class="font-bold text-teal-200 block mb-1">Alamat Sekretariat</label>
          <input 
            type="text" 
            bind:value={orgForm.address} 
            placeholder="Tanah Grogot, Kabupaten Paser"
            class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400"
          />
        </div>
      </div>

      <div class="pt-4 border-t border-brand-500/20 flex justify-end space-x-2">
        <button 
          type="button" 
          on:click={() => showOrganizerModal = false}
          class="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs"
        >
          Batal
        </button>
        <button 
          type="button" 
          on:click={saveOrganizer}
          class="px-5 py-2 rounded-xl bg-brand-500 text-navy-950 font-bold text-xs hover:bg-brand-400"
        >
          Simpan EO
        </button>
      </div>

    </div>
  </div>
{/if}

<!-- ASSIGN OPERATOR / MEMBER MODAL -->
{#if showAssignModal}
  <div class="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
    <div class="bg-navy-900 border border-brand-500/30 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-white">
      
      <div class="flex items-center justify-between pb-3 border-b border-brand-500/20">
        <h3 class="font-bold text-sm text-white font-heading">Tugaskan Petugas ke Turnamen</h3>
        <button on:click={() => showAssignModal = false} class="text-teal-200/50 hover:text-white font-bold">✕</button>
      </div>

      <div class="space-y-3 text-xs">
        <div>
          <label class="font-bold text-teal-200 block mb-1">Pilih Akun Petugas *</label>
          <select 
            bind:value={assignForm.userId}
            class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400"
          >
            {#each availableUsers as u}
              <option value={u.id}>{u.name} ({u.email})</option>
            {/each}
          </select>
        </div>

        <div>
          <label class="font-bold text-teal-200 block mb-1">Peran Akses pada Turnamen Ini *</label>
          <select 
            bind:value={assignForm.role}
            class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 font-bold text-brand-300"
          >
            <option value="ORGANIZER_ADMIN">👑 Ketua Pelaksana (Full Edit Turnamen)</option>
            <option value="MATCH_OPERATOR">⚽ Operator Lapangan (Live Score & DSP)</option>
            <option value="REFEREE">🚩 Wasit Resmi (Berita Acara)</option>
            <option value="VIEWER">👁️ Tim Medis / Media (Read Only)</option>
          </select>
        </div>
      </div>

      <div class="pt-3 border-t border-brand-500/20 flex justify-end space-x-2">
        <button 
          type="button" 
          on:click={() => showAssignModal = false}
          class="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs"
        >
          Batal
        </button>
        <button 
          type="button" 
          on:click={handleAssignMember}
          class="px-5 py-2 rounded-xl bg-brand-500 text-navy-950 font-bold text-xs hover:bg-brand-400"
        >
          Tugaskan
        </button>
      </div>

    </div>
  </div>
{/if}

<!-- Modals -->
{#if showCreateModal}
  <CreateCompetitionModal onClose={() => showCreateModal = false} />
{/if}

{#if selectedEditCompetition}
  <EditCompetitionModal competition={selectedEditCompetition} onClose={() => selectedEditCompetition = null} />
{/if}

{#if selectedEnrollCompetition}
  <EnrollTeamsModal competition={selectedEnrollCompetition} onClose={() => selectedEnrollCompetition = null} />
{/if}

{#if selectedTieBreakerCompetition}
  <TieBreakerModal competition={selectedTieBreakerCompetition} onClose={() => selectedTieBreakerCompetition = null} />
{/if}

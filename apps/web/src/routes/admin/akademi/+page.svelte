<script lang="ts">
  import { API_BASE, apiFetch } from "$lib/api";
  import { onMount } from "svelte";
  import { academiesStore, teamsStore, playersStore, ageCategoriesStore, coachLicensesStore, officialsStore, matchesStore } from "$lib/stores/futsal";
  import { fetchAcademies, fetchTeams, fetchPlayers, fetchOfficials, deleteAcademyApi, deleteTeamApi, createAcademyApi, createTeamApi } from "$lib/api";
  import type { AgeCategory, Team, Academy, TeamOfficial } from "$lib/types";
  import CreatePlayerModal from "$lib/components/admin/CreatePlayerModal.svelte";
  import EditAcademyModal from "$lib/components/admin/EditAcademyModal.svelte";
  import EditTeamModal from "$lib/components/admin/EditTeamModal.svelte";
  import LogoInput from "$lib/components/LogoInput.svelte";
  import LogoSelectorModal from "$lib/components/LogoSelectorModal.svelte";

  export let data: any = undefined;
  export let params: any = undefined;

  let showCreateAcademyModal = false;
  let showCreateTeamModal = false;
  let showCreatePlayerModal = false;
  let selectedAcademyForTeam = "";

  // Edit Modals Target
  let editingAcademyTarget: Academy | null = null;
  let editingTeamTarget: Team | null = null;

  // Logo Editing Modal Target
  let editingLogoTarget: { type: "academy" | "team", id: string, name: string, currentLogo: string } | null = null;

  // Academy Form
  let newName = "";
  let newOwner = "";
  let newPhone = "";
  let newEmail = "";
  let newCity = "";
  let newProvince = "DKI Jakarta";
  let newLogo = "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";

  // Team Form
  let targetAcademyId = "";
  let teamName = "";
  let ageCategory: AgeCategory = "U16";
  let headCoach = "";
  let coachLicense = "Lisensi Level 1 Nasional";
  let teamLogoUrl = "";

  onMount(async () => {
    try {
      const [acads, tms, pls] = await Promise.all([
        fetchAcademies(),
        fetchTeams(),
        fetchPlayers(),
      ]);
      if (acads?.length) academiesStore.set(acads);
      if (tms?.length) teamsStore.set(tms);
      if (pls?.length) playersStore.set(pls);
    } catch {
      // offline fallback
    }
  });

  function toggleVerify(id: string) {
    const acad = $academiesStore.find(a => a.id === id);
    if (!acad) return;
    const newStatus = !acad.isVerified;
    academiesStore.update(list => list.map(a => a.id === id ? { ...a, isVerified: newStatus } : a));
    apiFetch(`${API_BASE}/academies/${id}/verify`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVerified: newStatus }),
    }).catch(() => {});
  }

  function handleSaveLogo(newUrl: string) {
    if (!editingLogoTarget) return;

    if (editingLogoTarget.type === "academy") {
      const acadId = editingLogoTarget.id;
      academiesStore.update(list => list.map(a => a.id === acadId ? { ...a, logoUrl: newUrl } : a));
      teamsStore.update(list => list.map(t => t.academyId === acadId ? { ...t, logoUrl: newUrl } : t));

      apiFetch(`${API_BASE}/academies/${acadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logoUrl: newUrl }),
      }).catch(() => {});
    } else {
      const teamId = editingLogoTarget.id;
      teamsStore.update(list => list.map(t => t.id === teamId ? { ...t, logoUrl: newUrl } : t));
    }
    editingLogoTarget = null;
  }

  async function handleCreateAcademy() {
    if (!newName.trim()) return;

    const payload: Partial<Academy> = {
      name: newName.trim(),
      ownerName: newOwner.trim() || "Head Coach",
      phone: newPhone.trim() || "0812-3456-7890",
      email: newEmail.trim() || "info@akademi.com",
      address: "Kompleks Olahraga",
      city: newCity.trim() || "Jakarta",
      province: newProvince,
      logoUrl: newLogo || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80",
      isVerified: true,
    };

    try {
      const savedAcad = await createAcademyApi(payload) || {
        ...payload,
        id: "acad-" + Date.now(),
        slug: newName.toLowerCase().replace(/\s+/g, '-'),
        isVerified: true,
      } as Academy;

      academiesStore.update(list => [savedAcad, ...list]);

      // Create default team
      try {
        const teamPayload = {
          name: `${savedAcad.name} U-16`,
          ageCategory: "U16" as AgeCategory,
          headCoach: savedAcad.ownerName,
          coachLicense: "Lisensi Level 1 Nasional",
        };
        const savedTeam = await createTeamApi(savedAcad.id, teamPayload) || {
          ...teamPayload,
          id: "t-" + Date.now(),
          academyId: savedAcad.id,
          academyName: savedAcad.name,
          logoUrl: savedAcad.logoUrl,
        };
        teamsStore.update(list => [...list, savedTeam]);
      } catch (teamErr) {
        console.warn("Gagal membuat default team:", teamErr);
      }

      showCreateAcademyModal = false;
      newName = "";
      newOwner = "";
      newPhone = "";
      newEmail = "";
      newCity = "";
    } catch (err) {
      console.error("Gagal menambah akademi:", err);
    }
  }

  function openAddTeamModal(academyId: string) {
    targetAcademyId = academyId;
    const acad = $academiesStore.find(a => a.id === academyId);
    teamName = acad ? `${acad.name} U-14` : "Tim Baru";
    
    // Find existing coach in academy or default to owner
    const existingCoach = $officialsStore.find(o => o.academyId === academyId && (o.role === "HEAD_COACH" || o.role.includes("PELATIH")));
    if (existingCoach) {
      headCoach = existingCoach.fullName;
      if (existingCoach.license) coachLicense = existingCoach.license;
    } else {
      headCoach = acad ? acad.ownerName : "Pelatih Kepala";
    }
    
    teamLogoUrl = acad?.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";
    showCreateTeamModal = true;
  }

  async function handleCreateTeam() {
    if (!targetAcademyId) return;
    const acad = $academiesStore.find(a => a.id === targetAcademyId);
    const finalCoach = headCoach.trim() || acad?.ownerName || "Coach Futsal";
    const teamPayload = {
      name: teamName || `${acad?.name} ${ageCategory}`,
      ageCategory,
      headCoach: finalCoach,
      coachLicense,
    };

    try {
      const savedTeam = await createTeamApi(targetAcademyId, teamPayload) || {
        ...teamPayload,
        id: "t-" + Date.now(),
        academyId: targetAcademyId,
        academyName: acad?.name,
        logoUrl: teamLogoUrl || acad?.logoUrl,
      };

      teamsStore.update(list => [...list, savedTeam]);

      // Auto-sync into officialsStore in real-time
      if (finalCoach && finalCoach !== "-") {
        const newOfficial: TeamOfficial = {
          id: "off-" + Date.now(),
          teamId: savedTeam.id,
          teamName: savedTeam.name,
          academyId: targetAcademyId,
          academyName: acad?.name,
          fullName: finalCoach,
          role: "HEAD_COACH",
          license: coachLicense || "Lisensi Level 1 Nasional",
          photoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
          verificationStatus: "APPROVED",
          notes: "Terdaftar otomatis dari Kelola Tim & Akademi",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        officialsStore.update(list => [newOfficial, ...list]);
      }

      showCreateTeamModal = false;
    } catch (err) {
      console.error("Gagal menambah tim:", err);
    }
  }

  function handleSelectCoachForNewTeam(e: Event) {
    const select = e.target as HTMLSelectElement;
    const offId = select.value;
    if (offId && offId !== "custom") {
      const off = $officialsStore.find(o => o.id === offId);
      if (off) {
        headCoach = off.fullName;
        if (off.license && off.license !== "Non-Lisensi") {
          coachLicense = off.license;
        }
      }
    }
  }

  async function deleteTeam(teamId: string) {
    if (confirm("Hapus divisi tim ini beserta seluruh data pemain & jadwal di dalamnya?")) {
      teamsStore.update(list => list.filter(t => t.id !== teamId));
      playersStore.update(list => list.filter(p => p.teamId !== teamId));
      matchesStore.update(list => list.filter(m => m.homeTeam.id !== teamId && m.awayTeam.id !== teamId));
      deleteTeamApi(teamId);
    }
  }

  async function deleteAcademy(academyId: string) {
    if (confirm("Hapus akademi ini beserta seluruh divisi tim, pemain, dan jadwalnya secara permanen?")) {
      const teamIds = $teamsStore.filter(t => t.academyId === academyId).map(t => t.id);
      academiesStore.update(list => list.filter(a => a.id !== academyId));
      teamsStore.update(list => list.filter(t => t.academyId !== academyId));
      playersStore.update(list => list.filter(p => !teamIds.includes(p.teamId)));
      matchesStore.update(list => list.filter(m => !teamIds.includes(m.homeTeam.id) && !teamIds.includes(m.awayTeam.id)));
      deleteAcademyApi(academyId);
    }
  }
</script>

<svelte:head>
  <title>Direktori Akademi & Manajemen Tim | AAFI Admin</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header Action Bar -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div class="flex items-center space-x-3">
      <div class="p-2.5 rounded-2xl bg-brand-500/15 border border-brand-400/30 text-brand-300 text-xl font-bold">
        🏢
      </div>
      <div>
        <h2 class="text-lg font-bold text-white font-heading">Direktori Klub & Akademi Terdaftar</h2>
        <p class="text-xs text-teal-200/70">Total {$academiesStore.length} klub terafiliasi resmi dengan {$teamsStore.length} divisi kelompok usia</p>
      </div>
    </div>
    <div class="flex flex-wrap gap-2.5">
      <button 
        on:click={() => { targetAcademyId = $academiesStore[0]?.id || ''; showCreateTeamModal = true; }}
        class="px-4 py-2 rounded-xl bg-navy-900 hover:bg-brand-500/20 text-brand-300 font-bold text-xs border border-brand-500/30 transition flex items-center space-x-1.5 shadow-md"
      >
        <span>⚽ Tambah Tim (Kelompok Usia)</span>
      </button>

      <button 
        on:click={() => showCreateAcademyModal = true}
        class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 hover:to-brand-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
      >
        <span>➕ Tambah Akademi Baru</span>
      </button>
    </div>
  </div>

  <!-- Academy Cards Grid -->
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    {#each $academiesStore as item}
      {@const academyTeams = $teamsStore.filter(t => t.academyId === item.id)}
      {@const totalPlayers = $playersStore.filter(p => academyTeams.some(t => t.id === p.teamId)).length}

      <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 space-y-5 relative flex flex-col justify-between shadow-xl hover:border-brand-400/30 transition">
        <div>
          <!-- Top Info -->
          <div class="flex items-start justify-between gap-3 mb-4">
            <div class="flex items-center space-x-3.5">
              <div class="relative group">
                <img 
                  src={item.logoUrl} 
                  alt={item.name} 
                  class="w-14 h-14 rounded-2xl object-cover border-2 border-brand-400/40 shadow-md bg-navy-900 group-hover:brightness-75 transition" 
                  on:error={(e) => {
                    const target = e.currentTarget;
                    if (target instanceof HTMLImageElement) {
                      target.src = "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";
                    }
                  }}
                />
                <button 
                  on:click={() => editingLogoTarget = { type: "academy", id: item.id, name: item.name, currentLogo: item.logoUrl || '' }}
                  class="absolute inset-0 rounded-2xl bg-navy-950/70 text-brand-300 font-bold text-[10px] opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition border border-brand-400/60"
                  title="Klik untuk ubah logo"
                >
                  <span>📷</span>
                  <span>Ubah</span>
                </button>
              </div>

              <div>
                <div class="flex items-center space-x-2">
                  <h3 class="font-bold text-white text-base font-heading">{item.name}</h3>
                  <button 
                    on:click={() => editingLogoTarget = { type: "academy", id: item.id, name: item.name, currentLogo: item.logoUrl || '' }}
                    class="text-[10px] text-brand-300 hover:text-brand-200 bg-brand-500/15 hover:bg-brand-500/25 px-2 py-0.5 rounded-full border border-brand-400/30 transition font-semibold"
                  >
                    ✏️ Ganti Logo
                  </button>
                </div>
                <p class="text-xs text-teal-300/70">{item.city}, {item.province}</p>
                <div class="flex items-center space-x-2 mt-1">
                  <span class="px-2 py-0.5 rounded-md bg-brand-500/15 text-brand-300 text-[10px] font-bold">
                    {academyTeams.length} Kategori Tim
                  </span>
                  <span class="px-2 py-0.5 rounded-md bg-teal-500/15 text-teal-300 text-[10px] font-bold">
                    {totalPlayers} Pemain Terdaftar
                  </span>
                </div>
              </div>
            </div>

            <div class="flex items-center space-x-1.5">
              <button 
                on:click={() => editingAcademyTarget = item}
                class="text-[11px] text-brand-300 hover:text-brand-200 bg-brand-500/20 hover:bg-brand-500/30 px-2.5 py-1 rounded-xl border border-brand-400/40 transition font-bold flex items-center space-x-1"
                title="Edit Struktur Pengurus, Alamat, Kontak, dan Legalitas Akademi"
              >
                <span>✏️ Edit Pengurus</span>
              </button>

              <button 
                on:click={() => editingLogoTarget = { type: "academy", id: item.id, name: item.name, currentLogo: item.logoUrl || '' }}
                class="text-[11px] text-teal-300 hover:text-white bg-navy-900 hover:bg-navy-800 px-2 py-1 rounded-xl border border-brand-500/20 transition font-semibold"
                title="Ganti Logo Klub"
              >
                📷 Logo
              </button>

              <button 
                on:click={() => deleteAcademy(item.id)}
                title="Hapus Akademi"
                class="text-rose-400 hover:text-rose-300 p-1.5 rounded-xl hover:bg-rose-500/20 border border-rose-500/20 transition text-xs"
              >
                🗑️
              </button>
            </div>
          </div>

          <!-- Meta Detail -->
          <div class="grid grid-cols-2 gap-2 text-xs text-teal-100 bg-navy-950/80 p-3.5 rounded-2xl border border-brand-500/10 mb-4">
            <div><span class="text-teal-300/50 block text-[10px]">Penanggung Jawab / Ketua:</span> <strong class="text-brand-300 font-bold">{item.ownerName}</strong></div>
            <div><span class="text-teal-300/50 block text-[10px]">Kontak WhatsApp:</span> {item.phone}</div>
            <div><span class="text-teal-300/50 block text-[10px]">Email Klub:</span> {item.email}</div>
            <div><span class="text-teal-300/50 block text-[10px]">Status Asosiasi:</span> <span class="font-bold {item.isVerified ? 'text-emerald-300' : 'text-amber-300'}">{item.isVerified ? '✓ Sah / Verified' : '⏳ Pending'}</span></div>
          </div>

          <!-- Teams under this Academy -->
          <div class="space-y-2">
            <div class="flex items-center justify-between text-xs font-bold text-teal-200">
              <span>📋 Divisi & Kelompok Usia Tim:</span>
              <button 
                on:click={() => openAddTeamModal(item.id)}
                class="text-[11px] text-brand-300 hover:text-brand-200 font-bold underline"
              >
                + Tambah Kelompok Usia
              </button>
            </div>

            {#if academyTeams.length > 0}
              <div class="space-y-2">
                {#each academyTeams as team}
                  {@const pCount = $playersStore.filter(p => p.teamId === team.id).length}
                  <div class="flex items-center justify-between p-2.5 rounded-xl bg-navy-900/90 border border-brand-500/15 text-xs">
                    <div class="flex items-center space-x-2.5">
                      <div class="relative group">
                        <img 
                          src={team.logoUrl || item.logoUrl} 
                          alt={team.name} 
                          class="w-7 h-7 rounded-lg object-cover border border-brand-500/30 bg-navy-950" 
                        />
                        <button 
                          on:click={() => editingLogoTarget = { type: "team", id: team.id, name: team.name, currentLogo: team.logoUrl || item.logoUrl || '' }}
                          class="absolute inset-0 bg-navy-950/80 rounded-lg text-[9px] text-brand-300 opacity-0 group-hover:opacity-100 flex items-center justify-center font-bold"
                          title="Ganti logo divisi"
                        >
                          📷
                        </button>
                      </div>

                      <span class="px-2 py-0.5 rounded bg-brand-500/20 text-brand-300 font-mono font-black text-[10px]">
                        {team.ageCategory}
                      </span>
                      <div>
                        <div class="font-bold text-white text-xs flex items-center space-x-2">
                          <span>{team.name}</span>
                        </div>
                        <div class="text-[10px] text-teal-300/60">Pelatih: {team.headCoach} ({team.coachLicense})</div>
                      </div>
                    </div>

                    <div class="flex items-center space-x-2">
                      <span class="text-[11px] font-bold text-teal-200">{pCount} Pemain</span>
                      <button 
                        on:click={() => editingTeamTarget = team}
                        class="text-brand-300 hover:text-brand-200 bg-brand-500/15 hover:bg-brand-500/25 px-2 py-1 rounded-lg border border-brand-400/30 text-[10px] font-bold transition"
                        title="Edit Tim & Pelatih"
                      >
                        ✏️ Edit
                      </button>
                      <button 
                        on:click={() => deleteTeam(team.id)}
                        class="text-rose-400 hover:text-rose-300 hover:bg-rose-500/20 rounded-lg text-[10px] p-1 transition"
                        title="Hapus Tim"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                {/each}
              </div>
            {:else}
              <div class="p-3 text-center rounded-xl bg-navy-900/50 border border-dashed border-brand-500/20 text-xs text-teal-200/50">
                Belum ada divisi usia. Klik tombol di atas untuk menambahkan.
              </div>
            {/if}
          </div>
        </div>

        <!-- Footer Verification Action -->
        <div class="pt-4 border-t border-brand-500/15 flex items-center justify-between">
          <button 
            on:click={() => toggleVerify(item.id)}
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition {item.isVerified ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30' : 'bg-emerald-500 text-navy-950 font-black hover:bg-emerald-400'}"
          >
            {item.isVerified ? 'Cabut Verifikasi' : '✓ Sahkan Akademi'}
          </button>
          
          <button 
            on:click={() => editingAcademyTarget = item}
            class="px-3.5 py-1.5 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 font-bold text-xs border border-brand-500/30 transition"
          >
            ⚙️ Kelola Pengurus
          </button>
        </div>
      </div>
    {/each}
  </div>

  <!-- Create Academy Modal -->
  {#if showCreateAcademyModal}
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-md">
      <div class="glass-panel p-6 rounded-3xl border border-brand-500/30 max-w-md w-full space-y-4 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
          <h3 class="text-base font-bold text-white font-heading">Tambah Akademi Baru</h3>
          <button on:click={() => showCreateAcademyModal = false} class="text-teal-200/60 hover:text-white">✕</button>
        </div>

        <form on:submit|preventDefault={handleCreateAcademy} class="space-y-3 text-xs">
          <div>
            <label class="font-semibold text-teal-200">Nama Akademi Futsal *</label>
            <input type="text" bind:value={newName} required placeholder="Contoh: Radit FC Futsal Academy" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1" />
          </div>

          <!-- Logo Input with upload and preset -->
          <LogoInput bind:value={newLogo} label="Logo Lambang Klub / Akademi *" modalTitle="Pilih / Upload Logo Akademi Baru" />

          <div>
            <label class="font-semibold text-teal-200">Nama Penanggung Jawab / Owner *</label>
            <input type="text" bind:value={newOwner} required placeholder="Coach / Manajer" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1" />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="font-semibold text-teal-200">No. WhatsApp</label>
              <input type="tel" bind:value={newPhone} placeholder="081234567890" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1" />
            </div>
            <div>
              <label class="font-semibold text-teal-200">Kota Homebase</label>
              <input type="text" bind:value={newCity} placeholder="Pontianak" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1" />
            </div>
          </div>

          <div>
            <label class="font-semibold text-teal-200">Provinsi</label>
            <input type="text" bind:value={newProvince} placeholder="Kalimantan Barat" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1" />
          </div>

          <div class="pt-2 flex space-x-2">
            <button type="button" on:click={() => showCreateAcademyModal = false} class="w-1/2 py-2.5 rounded-xl bg-navy-900 text-teal-200 font-bold border border-brand-500/20">
              Batal
            </button>
            <button type="submit" class="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25">
              Simpan Akademi
            </button>
          </div>
        </form>
      </div>
    </div>
  {/if}

  <!-- Create Team (Kelompok Usia) Modal -->
  {#if showCreateTeamModal}
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-md">
      <div class="glass-panel p-6 rounded-3xl border border-brand-500/30 max-w-md w-full space-y-4 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
          <h3 class="text-base font-bold text-white font-heading">Tambah Divisi / Kelompok Usia Tim</h3>
          <button on:click={() => showCreateTeamModal = false} class="text-teal-200/60 hover:text-white">✕</button>
        </div>

        <form on:submit|preventDefault={handleCreateTeam} class="space-y-3 text-xs">
          <div>
            <label class="font-semibold text-teal-200">Pilih Akademi Induk *</label>
            <select 
              bind:value={targetAcademyId}
              required
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-brand-400 mt-1"
            >
              {#each $academiesStore as acad}
                <option value={acad.id}>{acad.name} ({acad.city})</option>
              {/each}
            </select>
          </div>

          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="font-semibold text-teal-200">Kategori Usia Liga *</label>
              <a href="/admin/kategori-usia" class="text-[10px] text-brand-400 hover:text-teal-200 underline">⚙️ Kelola</a>
            </div>
            <select 
              bind:value={ageCategory}
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
            >
              {#each $ageCategoriesStore.filter(c => c.isActive !== false) as cat}
                <option value={cat.code}>
                  {cat.name} {cat.maxAge ? `(Maks ${cat.maxAge} Tahun)` : ''}
                </option>
              {/each}
            </select>
          </div>

          <div>
            <label class="font-semibold text-teal-200">Nama Tim Resmi *</label>
            <input 
              type="text" 
              bind:value={teamName} 
              required 
              placeholder="Contoh: Vamos Academy U-14" 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1" 
            />
          </div>

          <!-- Team Custom Logo -->
          <LogoInput bind:value={teamLogoUrl} label="Logo Tim Divisi" modalTitle="Pilih / Upload Logo Tim Divisi" />

          <!-- Linked Official Selector from Database -->
          <div class="p-3 rounded-2xl bg-navy-900 border border-amber-500/25 space-y-2">
            <div class="flex items-center justify-between">
              <label class="font-bold text-amber-300 text-xs flex items-center space-x-1.5">
                <span>👔</span>
                <span>Pilih dari Database Official & Pelatih</span>
              </label>
              <a href="/admin/official" class="text-[10px] text-amber-400 hover:text-amber-200 underline font-semibold">
                Menu Official ↗
              </a>
            </div>

            <select 
              on:change={handleSelectCoachForNewTeam}
              class="w-full bg-navy-950 border border-amber-500/30 rounded-xl px-3 py-2 text-white text-xs font-medium focus:outline-none focus:border-amber-400"
            >
              <option value="custom">✍️ Input Bebas / Pelatih Baru</option>
              {#if targetAcademyId}
                {@const acadOfficials = $officialsStore.filter(o => o.academyId === targetAcademyId)}
                {#if acadOfficials.length > 0}
                  <optgroup label="Official Klub Ini:">
                    {#each acadOfficials as off}
                      <option value={off.id} selected={off.fullName.toLowerCase() === headCoach.toLowerCase()}>
                        {off.role === 'HEAD_COACH' ? '⭐ Head Coach' : off.role}: {off.fullName} ({off.license || 'Non-Lisensi'})
                      </option>
                    {/each}
                  </optgroup>
                {/if}
              {/if}
              <optgroup label="Semua Pelatih Terdaftar di AAFI:">
                {#each $officialsStore.filter(o => o.role === 'HEAD_COACH' || o.role.includes('PELATIH')) as coach}
                  <option value={coach.id} selected={coach.fullName.toLowerCase() === headCoach.toLowerCase()}>
                    {coach.fullName} ({coach.license || 'Lisensi'} - {coach.teamName || 'Tim'})
                  </option>
                {/each}
              </optgroup>
            </select>

            <div>
              <label class="font-semibold text-teal-200 text-xs">Nama Pelatih Kepala (Head Coach) *</label>
              <input 
                type="text" 
                bind:value={headCoach} 
                required
                placeholder="Nama Coach" 
                class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1" 
              />
            </div>

            <div class="flex items-center space-x-1.5 text-[10px] text-teal-300/70 pt-0.5">
              <span class="text-amber-400">⚡</span>
              <span>Otomatis terdaftar ke <strong>Menu Official & Staf Tim</strong> tanpa perlu input 2x.</span>
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="font-semibold text-teal-200">Lisensi Kepelatihan</label>
              <a href="/admin/lisensi-pelatih" class="text-[10px] text-brand-400 hover:text-teal-200 underline">⚙️ Kelola</a>
            </div>
            <select 
              bind:value={coachLicense}
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400"
            >
              {#each $coachLicensesStore.filter(l => l.isActive !== false) as lic}
                <option value={lic.name}>{lic.name}</option>
              {/each}
            </select>
          </div>

          <div class="pt-2 flex space-x-2">
            <button type="button" on:click={() => showCreateTeamModal = false} class="w-1/2 py-2.5 rounded-xl bg-navy-900 text-teal-200 font-bold border border-brand-500/20">
              Batal
            </button>
            <button type="submit" class="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25">
              Simpan Tim
            </button>
          </div>
        </form>
      </div>
    </div>
  {/if}

  <!-- Global Logo Selector Modal (When Clicking "Ganti Logo" anywhere) -->
  {#if editingLogoTarget}
    <LogoSelectorModal 
      currentLogo={editingLogoTarget.currentLogo}
      title={`Ubah Logo: ${editingLogoTarget.name}`}
      subtitle={editingLogoTarget.type === "academy" ? "Logo ini akan menjadi identitas utama klub dan semua divisi terkait" : "Logo khusus untuk divisi kelompok usia ini"}
      onSave={handleSaveLogo}
      onClose={() => editingLogoTarget = null}
    />
  {/if}

  <!-- Edit Academy Modal -->
  {#if editingAcademyTarget}
    <EditAcademyModal 
      academy={editingAcademyTarget} 
      onClose={() => editingAcademyTarget = null} 
    />
  {/if}

  <!-- Edit Team Modal -->
  {#if editingTeamTarget}
    <EditTeamModal 
      team={editingTeamTarget} 
      onClose={() => editingTeamTarget = null} 
    />
  {/if}

  <!-- Create Player Modal -->
  {#if showCreatePlayerModal}
    <CreatePlayerModal onClose={() => showCreatePlayerModal = false} />
  {/if}
</div>


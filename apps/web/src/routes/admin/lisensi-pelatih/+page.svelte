<script lang="ts">
  import { onMount } from "svelte";
  import { coachLicensesStore, teamsStore } from "$lib/stores/futsal";
  import { fetchCoachLicenses, createCoachLicenseApi, updateCoachLicenseApi, deleteCoachLicenseApi, fetchTeams } from "$lib/api";
  import type { MasterCoachLicense } from "$lib/types";

  let loading = false;
  let searchQuery = "";
  let filterStatus = "ALL"; // ALL, ACTIVE, INACTIVE

  // Modals state
  let showCreateModal = false;
  let showEditModal = false;
  let showDeleteModal = false;
  let selectedLicense: MasterCoachLicense | null = null;

  // Form fields
  let formId = "";
  let formCode = "";
  let formName = "";
  let formOrg = "PSSI / FFI";
  let formGrade = "Nasional Dasar";
  let formDescription = "";
  let formIsActive = true;
  let formSortOrder = 1;

  let formError = "";
  let isSubmitting = false;
  let notificationMsg = "";

  const orgOptions = [
    "PSSI / FFI",
    "AFC (Asian Football Confederation)",
    "FIFA",
    "Kemenpora / Asosiasi Pelatih"
  ];

  onMount(async () => {
    await loadLicenses();
  });

  async function loadLicenses() {
    loading = true;
    try {
      const [lics, tms] = await Promise.all([
        fetchCoachLicenses(),
        fetchTeams(),
      ]);
      if (lics && lics.length > 0) {
        coachLicensesStore.set(lics);
      }
      if (tms && tms.length > 0) teamsStore.set(tms);
    } catch (err) {
      console.warn("Offline fallback for coach licenses");
    } finally {
      loading = false;
    }
  }

  function openCreateModal() {
    formId = "";
    formCode = "";
    formName = "";
    formOrg = "PSSI / FFI";
    formGrade = "Nasional Dasar";
    formDescription = "";
    formIsActive = true;
    formSortOrder = $coachLicensesStore.length + 1;
    formError = "";
    showCreateModal = true;
  }

  function openEditModal(lic: MasterCoachLicense) {
    selectedLicense = lic;
    formId = lic.id;
    formCode = lic.code;
    formName = lic.name;
    formOrg = lic.issuingOrganization || "PSSI / FFI";
    formGrade = lic.levelGrade || "Nasional Dasar";
    formDescription = lic.description || "";
    formIsActive = lic.isActive;
    formSortOrder = lic.sortOrder || 0;
    formError = "";
    showEditModal = true;
  }

  function openDeleteModal(lic: MasterCoachLicense) {
    selectedLicense = lic;
    showDeleteModal = true;
  }

  function handleNameInput() {
    if (!formCode && formName) {
      formCode = formName
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "_")
        .replace(/_+/g, "_")
        .slice(0, 20);
    }
  }

  async function handleSaveCreate() {
    if (!formCode.trim() || !formName.trim()) {
      formError = "Kode dan Nama Lisensi wajib diisi.";
      return;
    }

    isSubmitting = true;
    formError = "";

    try {
      const payload: Partial<MasterCoachLicense> = {
        code: formCode.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_"),
        name: formName.trim(),
        issuingOrganization: formOrg.trim(),
        levelGrade: formGrade.trim(),
        description: formDescription.trim(),
        isActive: formIsActive,
        sortOrder: Number(formSortOrder) || 0,
      };

      const result = await createCoachLicenseApi(payload);
      if (result) {
        coachLicensesStore.update((list) => [...list, result]);
      } else {
        const localNew: MasterCoachLicense = {
          id: "lic-" + Date.now(),
          ...payload,
        } as MasterCoachLicense;
        coachLicensesStore.update((list) => [...list, localNew]);
      }

      showCreateModal = false;
      showNotification(`Lisensi ${payload.name} berhasil ditambahkan!`);
      await loadLicenses();
    } catch (err: any) {
      formError = err.message || "Gagal menyimpan lisensi kepelatihan.";
    } finally {
      isSubmitting = false;
    }
  }

  async function handleSaveEdit() {
    if (!formCode.trim() || !formName.trim() || !selectedLicense) {
      formError = "Kode dan Nama Lisensi wajib diisi.";
      return;
    }

    isSubmitting = true;
    formError = "";

    try {
      const updates: Partial<MasterCoachLicense> = {
        code: formCode.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_"),
        name: formName.trim(),
        issuingOrganization: formOrg.trim(),
        levelGrade: formGrade.trim(),
        description: formDescription.trim(),
        isActive: formIsActive,
        sortOrder: Number(formSortOrder) || 0,
      };

      const result = await updateCoachLicenseApi(selectedLicense.id, updates);

      coachLicensesStore.update((list) =>
        list.map((c) =>
          c.id === selectedLicense?.id ? { ...c, ...updates, ...(result || {}) } : c
        )
      );

      showEditModal = false;
      showNotification(`Lisensi ${formName} berhasil diperbarui!`);
      await loadLicenses();
    } catch (err: any) {
      formError = err.message || "Gagal memperbarui lisensi kepelatihan.";
    } finally {
      isSubmitting = false;
    }
  }

  async function handleToggleActive(lic: MasterCoachLicense) {
    const updatedStatus = !lic.isActive;
    try {
      await updateCoachLicenseApi(lic.id, { isActive: updatedStatus });
      coachLicensesStore.update((list) =>
        list.map((c) => (c.id === lic.id ? { ...c, isActive: updatedStatus } : c))
      );
      showNotification(
        `Lisensi ${lic.name} ${updatedStatus ? "diaktifkan" : "dinonaktifkan"}`
      );
    } catch (err) {
      coachLicensesStore.update((list) =>
        list.map((c) => (c.id === lic.id ? { ...c, isActive: updatedStatus } : c))
      );
    }
  }

  async function handleConfirmDelete() {
    if (!selectedLicense) return;
    isSubmitting = true;
    try {
      await deleteCoachLicenseApi(selectedLicense.id);
      coachLicensesStore.update((list) =>
        list.filter((c) => c.id !== selectedLicense?.id)
      );
      showDeleteModal = false;
      showNotification(`Lisensi ${selectedLicense.name} berhasil dihapus.`);
      await loadLicenses();
    } catch (err: any) {
      alert(err.message || "Gagal menghapus lisensi.");
    } finally {
      isSubmitting = false;
    }
  }

  function showNotification(msg: string) {
    notificationMsg = msg;
    setTimeout(() => {
      notificationMsg = "";
    }, 4000);
  }

  $: filteredLicenses = $coachLicensesStore
    .filter((lic) => {
      const matchesSearch =
        lic.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lic.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (lic.issuingOrganization || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (lic.levelGrade || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (lic.description || "").toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        filterStatus === "ALL"
          ? true
          : filterStatus === "ACTIVE"
          ? lic.isActive
          : !lic.isActive;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || a.name.localeCompare(b.name));

  $: totalActive = $coachLicensesStore.filter((l) => l.isActive).length;
  $: totalCoaches = $coachLicensesStore.reduce(
    (acc, curr) => acc + (curr.coachCount || 0),
    0
  );
</script>

<svelte:head>
  <title>Master Lisensi Kepelatihan | AAFI Admin Panel</title>
</svelte:head>

<div class="space-y-6">
  <!-- Toast Notification -->
  {#if notificationMsg}
    <div class="fixed top-5 right-5 z-50 p-4 rounded-2xl bg-emerald-500/95 border border-emerald-400 text-slate-950 font-bold text-sm shadow-2xl flex items-center space-x-2 animate-bounce">
      <span>✓</span>
      <span>{notificationMsg}</span>
    </div>
  {/if}

  <!-- Header & Description -->
  <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-brand-500/15">
    <div class="flex items-center space-x-3.5">
      <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-500/20 to-teal-500/30 border border-brand-400/40 flex items-center justify-center text-2xl shadow-inner shrink-0">
        🎓
      </div>
      <div>
        <div class="flex items-center space-x-2">
          <h1 class="text-xl sm:text-2xl font-black text-white font-heading tracking-wide">
            Master Data Lisensi Kepelatihan
          </h1>
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-brand-500/20 text-brand-300 border border-brand-500/30">
            Dinamis & Fleksibel
          </span>
        </div>
        <p class="text-xs text-teal-200/70 mt-0.5">
          Atur standarisasi sertifikasi pelatih: Lisensi Level 1 Nasional, AFC Level 1, AFC Level 2, AFC Level 3, serta lisensi spesialis kiper/fisik.
        </p>
      </div>
    </div>

    <!-- Top Action Buttons -->
    <div class="flex flex-wrap items-center gap-2">
      <button
        on:click={loadLicenses}
        class="px-3.5 py-2 rounded-xl bg-navy-900/90 hover:bg-white/10 text-teal-200 text-xs font-bold border border-brand-500/20 transition flex items-center space-x-1.5 shadow-sm"
        title="Refresh data dari server"
      >
        <span>🔄</span>
        <span>{loading ? 'Memuat...' : 'Sinkronkan'}</span>
      </button>

      <button
        on:click={openCreateModal}
        class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
      >
        <span>➕</span>
        <span>Tambah Lisensi Baru</span>
      </button>
    </div>
  </div>

  <!-- Summary Metric Cards -->
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <!-- Card 1: Total Lisensi -->
    <div class="glass-panel rounded-2xl p-4 border border-brand-500/20 bg-navy-950/60 shadow-md flex items-center justify-between">
      <div>
        <div class="text-[11px] font-bold text-teal-200/70 uppercase tracking-wider">Total Lisensi Terdaftar</div>
        <div class="text-2xl font-black text-white mt-1">{$coachLicensesStore.length} <span class="text-xs font-normal text-teal-300/70">Kategori Lisensi</span></div>
      </div>
      <div class="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-lg">
        📜
      </div>
    </div>

    <!-- Card 2: Lisensi Aktif -->
    <div class="glass-panel rounded-2xl p-4 border border-emerald-500/20 bg-navy-950/60 shadow-md flex items-center justify-between">
      <div>
        <div class="text-[11px] font-bold text-emerald-300/70 uppercase tracking-wider">Lisensi Aktif</div>
        <div class="text-2xl font-black text-emerald-300 mt-1">{totalActive} <span class="text-xs font-normal text-emerald-400/60">Bisa Dipilih</span></div>
      </div>
      <div class="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-lg">
        🟢
      </div>
    </div>

    <!-- Card 3: Pelatih Aktif Menggunakan -->
    <div class="glass-panel rounded-2xl p-4 border border-teal-500/20 bg-navy-950/60 shadow-md flex items-center justify-between">
      <div>
        <div class="text-[11px] font-bold text-teal-300/70 uppercase tracking-wider">Pelatih Terdaftar</div>
        <div class="text-2xl font-black text-teal-200 mt-1">{totalCoaches} <span class="text-xs font-normal text-teal-400/60">Coach Terdata</span></div>
      </div>
      <div class="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-lg">
        ⚽
      </div>
    </div>

    <!-- Card 4: Standar Regulasi -->
    <div class="glass-panel rounded-2xl p-4 border border-brand-500/20 bg-navy-950/60 shadow-md flex items-center justify-between">
      <div>
        <div class="text-[11px] font-bold text-brand-300/70 uppercase tracking-wider">Standar Asosiasi</div>
        <div class="text-2xl font-black text-brand-300 mt-1">FFI & AFC <span class="text-xs font-normal text-brand-400/60">Akreditasi</span></div>
      </div>
      <div class="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-lg">
        ⭐
      </div>
    </div>
  </div>

  <!-- Filter & Search Toolbar -->
  <div class="glass-panel rounded-2xl p-3 border border-brand-500/20 bg-navy-950/70 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-md">
    <div class="relative flex-1 max-w-md">
      <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-teal-400/60 text-xs">
        🔍
      </span>
      <input
        type="text"
        bind:value={searchQuery}
        placeholder="Cari nama lisensi (Level 1 Nasional, AFC Level 1/2/3), kode, atau organisasi..."
        class="w-full pl-9 pr-4 py-2 bg-navy-900/90 border border-brand-500/20 rounded-xl text-xs text-white placeholder-teal-200/40 focus:outline-none focus:border-brand-400 font-medium"
      />
    </div>

    <div class="flex items-center space-x-2">
      <span class="text-xs text-teal-200/60 font-semibold">Filter Status:</span>
      <div class="p-1 rounded-xl bg-navy-900/90 border border-brand-500/20 flex space-x-1 text-xs font-bold">
        <button
          on:click={() => (filterStatus = "ALL")}
          class="px-3 py-1 rounded-lg transition {filterStatus === 'ALL' ? 'bg-brand-500 text-navy-950 font-black' : 'text-teal-200 hover:text-white'}"
        >
          Semua ({$coachLicensesStore.length})
        </button>
        <button
          on:click={() => (filterStatus = "ACTIVE")}
          class="px-3 py-1 rounded-lg transition {filterStatus === 'ACTIVE' ? 'bg-emerald-500 text-navy-950 font-black' : 'text-teal-200 hover:text-white'}"
        >
          Aktif ({totalActive})
        </button>
        <button
          on:click={() => (filterStatus = "INACTIVE")}
          class="px-3 py-1 rounded-lg transition {filterStatus === 'INACTIVE' ? 'bg-rose-500 text-white font-black' : 'text-teal-200 hover:text-white'}"
        >
          Nonaktif ({$coachLicensesStore.length - totalActive})
        </button>
      </div>
    </div>
  </div>

  <!-- Main Coach Licenses Master Table -->
  <div class="glass-panel rounded-3xl border border-brand-500/20 bg-navy-950/70 overflow-hidden shadow-xl">
    <div class="overflow-x-auto">
      <table class="w-full text-left text-xs border-collapse">
        <thead>
          <tr class="bg-navy-900/90 border-b border-brand-500/20 text-teal-300 font-bold uppercase tracking-wider text-[10px]">
            <th class="py-3.5 px-4 w-12 text-center">Urutan</th>
            <th class="py-3.5 px-4 w-32">Kode Lisensi</th>
            <th class="py-3.5 px-4">Nama Lisensi Kepelatihan</th>
            <th class="py-3.5 px-4 w-40">Organisasi Penerbit</th>
            <th class="py-3.5 px-4 w-36">Tingkat / Grade</th>
            <th class="py-3.5 px-4 w-28 text-center">Pelatih Aktif</th>
            <th class="py-3.5 px-4 w-28 text-center">Status</th>
            <th class="py-3.5 px-4 w-36 text-center">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-brand-500/10 text-slate-200">
          {#if filteredLicenses.length === 0}
            <tr>
              <td colspan="8" class="text-center py-10 text-teal-200/50">
                Tidak ada data lisensi kepelatihan yang sesuai filter.
              </td>
            </tr>
          {:else}
            {#each filteredLicenses as lic, idx}
              <tr class="hover:bg-brand-500/5 transition-colors group">
                <!-- Sort order -->
                <td class="py-3.5 px-4 text-center text-teal-300/60 font-mono">
                  {lic.sortOrder || idx + 1}
                </td>

                <!-- Code Badge -->
                <td class="py-3.5 px-4">
                  <span class="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-black bg-brand-500/15 text-brand-300 border border-brand-400/30 font-mono tracking-wider">
                    {lic.code}
                  </span>
                </td>

                <!-- Name & Description -->
                <td class="py-3.5 px-4">
                  <div class="font-bold text-white text-sm">{lic.name}</div>
                  {#if lic.description}
                    <div class="text-[11px] text-teal-200/60 mt-0.5 line-clamp-1">{lic.description}</div>
                  {/if}
                </td>

                <!-- Issuing Organization -->
                <td class="py-3.5 px-4 font-semibold text-teal-200">
                  <span class="px-2.5 py-1 rounded-md bg-navy-900 border border-brand-500/20 text-[11px]">
                    🏛️ {lic.issuingOrganization}
                  </span>
                </td>

                <!-- Level Grade -->
                <td class="py-3.5 px-4">
                  <span class="px-2 py-0.5 rounded-md bg-navy-900/80 border border-white/10 text-brand-300 font-medium text-[11px]">
                    {lic.levelGrade || 'Standar'}
                  </span>
                </td>

                <!-- Coaches Count -->
                <td class="py-3.5 px-4 text-center">
                  {#if (lic.coachCount || 0) > 0}
                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                      👤 {lic.coachCount} Pelatih
                    </span>
                  {:else}
                    <span class="text-teal-200/40 text-[11px]">0 Pelatih</span>
                  {/if}
                </td>

                <!-- Status Toggle -->
                <td class="py-3.5 px-4 text-center">
                  <button
                    on:click={() => handleToggleActive(lic)}
                    class="px-2.5 py-1 rounded-xl text-[11px] font-bold border transition inline-flex items-center space-x-1.5 {lic.isActive ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30 hover:bg-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border-rose-400/30 hover:bg-rose-500/30'}"
                    title="Klik untuk mengubah status aktif"
                  >
                    <span>{lic.isActive ? '🟢 Aktif' : '⚪ Nonaktif'}</span>
                  </button>
                </td>

                <!-- Actions -->
                <td class="py-3.5 px-4 text-center">
                  <div class="flex items-center justify-center space-x-1.5">
                    <button
                      on:click={() => openEditModal(lic)}
                      class="p-1.5 rounded-lg bg-navy-900 hover:bg-brand-500/20 text-brand-300 border border-brand-500/20 transition"
                      title="Edit Lisensi"
                    >
                      ✏️
                    </button>
                    <button
                      on:click={() => openDeleteModal(lic)}
                      class="p-1.5 rounded-lg bg-navy-900 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 transition"
                      title="Hapus Lisensi"
                    >
                      🗑️
                    </button>
                  </div>
                </td>
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>
    </div>
  </div>
</div>

<!-- MODAL: Tambah Lisensi Kepelatihan -->
{#if showCreateModal}
  <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
    <div class="glass-panel max-w-lg w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
      <div class="flex justify-between items-center pb-4 border-b border-brand-500/15">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-2xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center text-xl">
            ➕
          </div>
          <div>
            <h2 class="text-base font-bold text-white font-heading">Tambah Lisensi Kepelatihan Baru</h2>
            <p class="text-xs text-teal-200/60">Buat standarisasi lisensi pelatih baru</p>
          </div>
        </div>
        <button on:click={() => (showCreateModal = false)} class="text-teal-300/60 hover:text-white font-bold p-1">✕</button>
      </div>

      {#if formError}
        <div class="p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-bold">
          ⚠️ {formError}
        </div>
      {/if}

      <form on:submit|preventDefault={handleSaveCreate} class="space-y-4 text-xs">
        <div>
          <label class="font-bold text-teal-200 block mb-1">Nama Lisensi Kepelatihan *</label>
          <input
            type="text"
            bind:value={formName}
            on:input={handleNameInput}
            required
            placeholder="Contoh: AFC Level 1 / Lisensi Level 1 Nasional"
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-brand-400"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="font-bold text-teal-200 block mb-1">Kode Lisensi (ID) *</label>
            <input
              type="text"
              bind:value={formCode}
              required
              placeholder="Contoh: AFC_LEVEL_1"
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-brand-300 font-black focus:outline-none focus:border-brand-400 uppercase font-mono"
            />
          </div>

          <div>
            <label class="font-bold text-teal-200 block mb-1">Urutan Tampilan</label>
            <input
              type="number"
              bind:value={formSortOrder}
              min="1"
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 font-bold"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="font-bold text-teal-200 block mb-1">Organisasi Penerbit *</label>
            <select
              bind:value={formOrg}
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
            >
              {#each orgOptions as org}
                <option value={org}>{org}</option>
              {/each}
            </select>
          </div>

          <div>
            <label class="font-bold text-teal-200 block mb-1">Tingkat / Grade *</label>
            <input
              type="text"
              bind:value={formGrade}
              placeholder="Contoh: Kontinental Tingkat 1 / Nasional Dasar"
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white font-semibold focus:outline-none focus:border-brand-400"
            />
          </div>
        </div>

        <div>
          <label class="font-bold text-teal-200 block mb-1">Keterangan / Wewenang Melatih</label>
          <textarea
            bind:value={formDescription}
            rows="2"
            placeholder="Contoh: Lisensi standar pelatih liga regional dan tim pembinaan usia muda"
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 resize-none"
          ></textarea>
        </div>

        <div class="flex items-center space-x-2 pt-1">
          <input
            type="checkbox"
            id="createActiveLic"
            bind:checked={formIsActive}
            class="w-4 h-4 rounded text-brand-400 focus:ring-0 bg-navy-900 border-brand-500/30 cursor-pointer"
          />
          <label for="createActiveLic" class="font-bold text-teal-200 cursor-pointer">
            Aktifkan lisensi ini pada form pendaftaran tim & pelatih
          </label>
        </div>

        <div class="flex justify-end space-x-2.5 pt-4 border-t border-brand-500/15">
          <button
            type="button"
            on:click={() => (showCreateModal = false)}
            class="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 font-bold transition border border-brand-500/20"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black shadow-lg shadow-brand-500/25 transition"
          >
            {isSubmitting ? 'Menyimpan...' : '💾 Simpan Lisensi'}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- MODAL: Edit Lisensi Kepelatihan -->
{#if showEditModal && selectedLicense}
  <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
    <div class="glass-panel max-w-lg w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
      <div class="flex justify-between items-center pb-4 border-b border-brand-500/15">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-2xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center text-xl">
            ✏️
          </div>
          <div>
            <h2 class="text-base font-bold text-white font-heading">Edit Lisensi Kepelatihan</h2>
            <p class="text-xs text-teal-200/60">ID: {selectedLicense.id} • {selectedLicense.code}</p>
          </div>
        </div>
        <button on:click={() => (showEditModal = false)} class="text-teal-300/60 hover:text-white font-bold p-1">✕</button>
      </div>

      {#if formError}
        <div class="p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-bold">
          ⚠️ {formError}
        </div>
      {/if}

      <form on:submit|preventDefault={handleSaveEdit} class="space-y-4 text-xs">
        <div>
          <label class="font-bold text-teal-200 block mb-1">Nama Lisensi Kepelatihan *</label>
          <input
            type="text"
            bind:value={formName}
            required
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-brand-400"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="font-bold text-teal-200 block mb-1">Kode Lisensi *</label>
            <input
              type="text"
              bind:value={formCode}
              required
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-brand-300 font-black focus:outline-none focus:border-brand-400 uppercase font-mono"
            />
          </div>

          <div>
            <label class="font-bold text-teal-200 block mb-1">Urutan Tampilan</label>
            <input
              type="number"
              bind:value={formSortOrder}
              min="1"
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 font-bold"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="font-bold text-teal-200 block mb-1">Organisasi Penerbit *</label>
            <select
              bind:value={formOrg}
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
            >
              {#each orgOptions as org}
                <option value={org}>{org}</option>
              {/each}
            </select>
          </div>

          <div>
            <label class="font-bold text-teal-200 block mb-1">Tingkat / Grade *</label>
            <input
              type="text"
              bind:value={formGrade}
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white font-semibold focus:outline-none focus:border-brand-400"
            />
          </div>
        </div>

        <div>
          <label class="font-bold text-teal-200 block mb-1">Keterangan / Wewenang Melatih</label>
          <textarea
            bind:value={formDescription}
            rows="2"
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 resize-none"
          ></textarea>
        </div>

        <div class="flex items-center space-x-2 pt-1">
          <input
            type="checkbox"
            id="editActiveLic"
            bind:checked={formIsActive}
            class="w-4 h-4 rounded text-brand-400 focus:ring-0 bg-navy-900 border-brand-500/30 cursor-pointer"
          />
          <label for="editActiveLic" class="font-bold text-teal-200 cursor-pointer">
            Lisensi ini aktif & dapat dipilih
          </label>
        </div>

        <div class="flex justify-end space-x-2.5 pt-4 border-t border-brand-500/15">
          <button
            type="button"
            on:click={() => (showEditModal = false)}
            class="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 font-bold transition border border-brand-500/20"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black shadow-lg shadow-brand-500/25 transition"
          >
            {isSubmitting ? 'Menyimpan...' : '💾 Simpan Perubahan'}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- MODAL: Hapus Lisensi Kepelatihan -->
{#if showDeleteModal && selectedLicense}
  <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
    <div class="glass-panel max-w-md w-full rounded-3xl p-6 border border-rose-500/30 shadow-2xl space-y-4 text-slate-100">
      <div class="flex items-center space-x-3 text-rose-400">
        <div class="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-xl">
          ⚠️
        </div>
        <div>
          <h2 class="text-base font-bold text-white font-heading">Hapus Lisensi Kepelatihan</h2>
          <p class="text-xs text-rose-200/70">Konfirmasi penghapusan data master</p>
        </div>
      </div>

      <p class="text-xs text-slate-300 leading-relaxed">
        Apakah Anda yakin ingin menghapus lisensi <span class="font-bold text-white">"{selectedLicense.name}"</span>?
      </p>

      {#if (selectedLicense.coachCount || 0) > 0}
        <div class="p-3 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-semibold">
          ⚠️ Terdapat {selectedLicense.coachCount} tim/pelatih yang sedang terdaftar dengan lisensi ini.
        </div>
      {/if}

      <div class="flex justify-end space-x-2.5 pt-3 border-t border-brand-500/15">
        <button
          type="button"
          on:click={() => (showDeleteModal = false)}
          class="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 text-xs font-bold transition border border-brand-500/20"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={isSubmitting}
          on:click={handleConfirmDelete}
          class="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black shadow-lg shadow-rose-600/30 transition"
        >
          {isSubmitting ? 'Menyimpan...' : '🗑️ Ya, Hapus Lisensi'}
        </button>
      </div>
    </div>
  </div>
{/if}

<script lang="ts">
  import { onMount } from "svelte";
  import { ageCategoriesStore, teamsStore, competitionsStore } from "$lib/stores/futsal";
  import { fetchAgeCategories, createAgeCategoryApi, updateAgeCategoryApi, deleteAgeCategoryApi, fetchTeams, fetchCompetitions } from "$lib/api";
  import type { MasterAgeCategory } from "$lib/types";

  let loading = false;
  let searchQuery = "";
  let filterStatus = "ALL"; // ALL, ACTIVE, INACTIVE

  // Modals state
  let showCreateModal = false;
  let showEditModal = false;
  let showDeleteModal = false;
  let selectedCategory: MasterAgeCategory | null = null;

  // Form fields
  let formId = "";
  let formCode = "";
  let formName = "";
  let formMinAge: number | null = null;
  let formMaxAge: number | null = null;
  let formBirthYearMin: number | null = null;
  let formBirthYearMax: number | null = null;
  let formDescription = "";
  let formIsActive = true;
  let formSortOrder = 1;

  let formError = "";
  let isSubmitting = false;
  let notificationMsg = "";

  const CURRENT_YEAR = 2026;

  onMount(async () => {
    await loadCategories();
  });

  async function loadCategories() {
    loading = true;
    try {
      const [cats, tms, comps] = await Promise.all([
        fetchAgeCategories(),
        fetchTeams(),
        fetchCompetitions(),
      ]);
      if (cats && cats.length > 0) {
        ageCategoriesStore.set(cats);
      }
      if (tms && tms.length > 0) teamsStore.set(tms);
      if (comps && comps.length > 0) competitionsStore.set(comps);
    } catch (err) {
      console.warn("Offline fallback for age categories");
    } finally {
      loading = false;
    }
  }

  function openCreateModal() {
    formId = "";
    formCode = "";
    formName = "";
    formMinAge = 14;
    formMaxAge = 16;
    formBirthYearMin = CURRENT_YEAR - 16;
    formBirthYearMax = CURRENT_YEAR - 14;
    formDescription = "";
    formIsActive = true;
    formSortOrder = $ageCategoriesStore.length + 1;
    formError = "";
    showCreateModal = true;
  }

  function openEditModal(cat: MasterAgeCategory) {
    selectedCategory = cat;
    formId = cat.id;
    formCode = cat.code;
    formName = cat.name;
    formMinAge = cat.minAge ?? null;
    formMaxAge = cat.maxAge ?? null;
    formBirthYearMin = cat.birthYearMin ?? null;
    formBirthYearMax = cat.birthYearMax ?? null;
    formDescription = cat.description || "";
    formIsActive = cat.isActive;
    formSortOrder = cat.sortOrder || 0;
    formError = "";
    showEditModal = true;
  }

  function openDeleteModal(cat: MasterAgeCategory) {
    selectedCategory = cat;
    showDeleteModal = true;
  }

  // Auto-calculate birth years when maxAge or code changes
  function handleMaxAgeChange() {
    if (formMaxAge) {
      formBirthYearMin = CURRENT_YEAR - formMaxAge;
      if (formMinAge) {
        formBirthYearMax = CURRENT_YEAR - formMinAge;
      }
    }
  }

  function handleCodeInput() {
    const clean = formCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
    formCode = clean;
    if (clean.startsWith("U") && clean.length > 1) {
      const num = parseInt(clean.substring(1));
      if (!isNaN(num)) {
        formMaxAge = num;
        formMinAge = Math.max(0, num - 2);
        formBirthYearMin = CURRENT_YEAR - num;
        formBirthYearMax = CURRENT_YEAR - (num - 2);
        if (!formName || formName.startsWith("Kategori")) {
          formName = `Kategori U-${num}`;
        }
      }
    }
  }

  async function handleSaveCreate() {
    if (!formCode.trim() || !formName.trim()) {
      formError = "Kode dan Nama Kategori wajib diisi.";
      return;
    }

    isSubmitting = true;
    formError = "";

    try {
      const payload: Partial<MasterAgeCategory> = {
        code: formCode.trim().toUpperCase(),
        name: formName.trim(),
        minAge: formMinAge,
        maxAge: formMaxAge,
        birthYearMin: formBirthYearMin,
        birthYearMax: formBirthYearMax,
        description: formDescription.trim(),
        isActive: formIsActive,
        sortOrder: Number(formSortOrder) || 0,
      };

      const result = await createAgeCategoryApi(payload);
      if (result) {
        ageCategoriesStore.update((list) => [...list, result]);
      } else {
        // Local fallback
        const localNew: MasterAgeCategory = {
          id: "cat-" + Date.now(),
          ...payload,
        } as MasterAgeCategory;
        ageCategoriesStore.update((list) => [...list, localNew]);
      }

      showCreateModal = false;
      showNotification(`Kategori ${payload.name} (${payload.code}) berhasil ditambahkan!`);
      await loadCategories();
    } catch (err: any) {
      formError = err.message || "Gagal menyimpan kategori usia.";
    } finally {
      isSubmitting = false;
    }
  }

  async function handleSaveEdit() {
    if (!formCode.trim() || !formName.trim() || !selectedCategory) {
      formError = "Kode dan Nama Kategori wajib diisi.";
      return;
    }

    isSubmitting = true;
    formError = "";

    try {
      const updates: Partial<MasterAgeCategory> = {
        code: formCode.trim().toUpperCase(),
        name: formName.trim(),
        minAge: formMinAge,
        maxAge: formMaxAge,
        birthYearMin: formBirthYearMin,
        birthYearMax: formBirthYearMax,
        description: formDescription.trim(),
        isActive: formIsActive,
        sortOrder: Number(formSortOrder) || 0,
      };

      const result = await updateAgeCategoryApi(selectedCategory.id, updates);

      ageCategoriesStore.update((list) =>
        list.map((c) =>
          c.id === selectedCategory?.id ? { ...c, ...updates, ...(result || {}) } : c
        )
      );

      showEditModal = false;
      showNotification(`Kategori ${formName} berhasil diperbarui!`);
      await loadCategories();
    } catch (err: any) {
      formError = err.message || "Gagal memperbarui kategori usia.";
    } finally {
      isSubmitting = false;
    }
  }

  async function handleToggleActive(cat: MasterAgeCategory) {
    const updatedStatus = !cat.isActive;
    try {
      await updateAgeCategoryApi(cat.id, { isActive: updatedStatus });
      ageCategoriesStore.update((list) =>
        list.map((c) => (c.id === cat.id ? { ...c, isActive: updatedStatus } : c))
      );
      showNotification(
        `Kategori ${cat.code} ${updatedStatus ? "diaktifkan" : "dinonaktifkan"}`
      );
    } catch (err) {
      // optimistic fallback
      ageCategoriesStore.update((list) =>
        list.map((c) => (c.id === cat.id ? { ...c, isActive: updatedStatus } : c))
      );
    }
  }

  async function handleConfirmDelete() {
    if (!selectedCategory) return;
    isSubmitting = true;
    try {
      await deleteAgeCategoryApi(selectedCategory.id);
      ageCategoriesStore.update((list) =>
        list.filter((c) => c.id !== selectedCategory?.id)
      );
      showDeleteModal = false;
      showNotification(`Kategori ${selectedCategory.name} berhasil dihapus.`);
      await loadCategories();
    } catch (err: any) {
      alert(err.message || "Gagal menghapus kategori.");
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

  // Reactive filters and sorting
  $: filteredCategories = $ageCategoriesStore
    .filter((cat) => {
      const matchesSearch =
        cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cat.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (cat.description || "").toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        filterStatus === "ALL"
          ? true
          : filterStatus === "ACTIVE"
          ? cat.isActive
          : !cat.isActive;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || a.code.localeCompare(b.code));

  $: totalActive = $ageCategoriesStore.filter((c) => c.isActive).length;
  $: totalTeamsAcross = $ageCategoriesStore.reduce(
    (acc, curr) => acc + (curr.teamCount || 0),
    0
  );
</script>

<svelte:head>
  <title>Master Kategori Usia | AAFI Admin Panel</title>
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
        ⚙️
      </div>
      <div>
        <div class="flex items-center space-x-2">
          <h1 class="text-xl sm:text-2xl font-black text-white font-heading tracking-wide">
            Master Data Kategori Usia (KU)
          </h1>
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-brand-500/20 text-brand-300 border border-brand-500/30">
            Dinamis & Fleksibel
          </span>
        </div>
        <p class="text-xs text-teal-200/70 mt-0.5">
          Atur regulasi kelompok umur (U-8 s/d Senior/Veteran), batas tahun kelahiran atlet, dan sinkronisasi ke seluruh menu pendaftaran liga.
        </p>
      </div>
    </div>

    <!-- Top Action Buttons -->
    <div class="flex flex-wrap items-center gap-2">
      <button
        on:click={loadCategories}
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
        <span>Tambah Kategori Usia</span>
      </button>
    </div>
  </div>

  <!-- Summary Metric Cards -->
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <!-- Card 1: Total KU -->
    <div class="glass-panel rounded-2xl p-4 border border-brand-500/20 bg-navy-950/60 shadow-md flex items-center justify-between">
      <div>
        <div class="text-[11px] font-bold text-teal-200/70 uppercase tracking-wider">Total Kategori Usia</div>
        <div class="text-2xl font-black text-white mt-1">{$ageCategoriesStore.length} <span class="text-xs font-normal text-teal-300/70">Kelompok</span></div>
      </div>
      <div class="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-lg">
        📋
      </div>
    </div>

    <!-- Card 2: KU Aktif -->
    <div class="glass-panel rounded-2xl p-4 border border-emerald-500/20 bg-navy-950/60 shadow-md flex items-center justify-between">
      <div>
        <div class="text-[11px] font-bold text-emerald-300/70 uppercase tracking-wider">Kategori Aktif</div>
        <div class="text-2xl font-black text-emerald-300 mt-1">{totalActive} <span class="text-xs font-normal text-emerald-400/60">Aktif</span></div>
      </div>
      <div class="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-lg">
        🟢
      </div>
    </div>

    <!-- Card 3: Total Tim Terafiliasi -->
    <div class="glass-panel rounded-2xl p-4 border border-teal-500/20 bg-navy-950/60 shadow-md flex items-center justify-between">
      <div>
        <div class="text-[11px] font-bold text-teal-300/70 uppercase tracking-wider">Total Tim Terdaftar</div>
        <div class="text-2xl font-black text-teal-200 mt-1">{totalTeamsAcross} <span class="text-xs font-normal text-teal-400/60">Tim di DB</span></div>
      </div>
      <div class="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-lg">
        ⚽
      </div>
    </div>

    <!-- Card 4: Tahun Acuan -->
    <div class="glass-panel rounded-2xl p-4 border border-brand-500/20 bg-navy-950/60 shadow-md flex items-center justify-between">
      <div>
        <div class="text-[11px] font-bold text-brand-300/70 uppercase tracking-wider">Tahun Acuan Musim</div>
        <div class="text-2xl font-black text-brand-300 mt-1">{CURRENT_YEAR} <span class="text-xs font-normal text-brand-400/60">Regulasi AAFI</span></div>
      </div>
      <div class="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-lg">
        📅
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
        placeholder="Cari kode (U-16, U-14), nama, atau keterangan regulasi..."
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
          Semua ({$ageCategoriesStore.length})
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
          Nonaktif ({$ageCategoriesStore.length - totalActive})
        </button>
      </div>
    </div>
  </div>

  <!-- Main Age Categories Master Table -->
  <div class="glass-panel rounded-3xl border border-brand-500/20 bg-navy-950/70 overflow-hidden shadow-xl">
    <div class="overflow-x-auto">
      <table class="w-full text-left text-xs border-collapse">
        <thead>
          <tr class="bg-navy-900/90 border-b border-brand-500/20 text-teal-300 font-bold uppercase tracking-wider text-[10px]">
            <th class="py-3.5 px-4 w-12 text-center">Urutan</th>
            <th class="py-3.5 px-4 w-28">Kode KU</th>
            <th class="py-3.5 px-4">Nama Kategori Usia</th>
            <th class="py-3.5 px-4 w-32">Rentang Usia</th>
            <th class="py-3.5 px-4 w-44">Batas Kelahiran (Tahun)</th>
            <th class="py-3.5 px-4 w-28 text-center">Tim Aktif</th>
            <th class="py-3.5 px-4 w-28 text-center">Status</th>
            <th class="py-3.5 px-4 w-36 text-center">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-brand-500/10 text-slate-200">
          {#if filteredCategories.length === 0}
            <tr>
              <td colspan="8" class="text-center py-10 text-teal-200/50">
                Tidak ada data kategori usia yang sesuai filter.
              </td>
            </tr>
          {:else}
            {#each filteredCategories as cat, idx}
              <tr class="hover:bg-brand-500/5 transition-colors group">
                <!-- Sort order -->
                <td class="py-3.5 px-4 text-center text-teal-300/60 font-mono">
                  {cat.sortOrder || idx + 1}
                </td>

                <!-- Code Badge -->
                <td class="py-3.5 px-4">
                  <span class="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-black bg-brand-500/15 text-brand-300 border border-brand-400/30 font-mono tracking-wider">
                    {cat.code}
                  </span>
                </td>

                <!-- Name & Description -->
                <td class="py-3.5 px-4">
                  <div class="font-bold text-white text-sm">{cat.name}</div>
                  {#if cat.description}
                    <div class="text-[11px] text-teal-200/60 mt-0.5 line-clamp-1">{cat.description}</div>
                  {/if}
                </td>

                <!-- Age Range -->
                <td class="py-3.5 px-4 font-medium">
                  {#if cat.minAge && cat.maxAge}
                    <span class="px-2 py-0.5 rounded-md bg-navy-900 border border-white/10 text-teal-200">
                      {cat.minAge} – {cat.maxAge} Thn
                    </span>
                  {:else if cat.maxAge}
                    <span class="px-2 py-0.5 rounded-md bg-navy-900 border border-white/10 text-teal-200">
                      Maks. {cat.maxAge} Thn
                    </span>
                  {:else}
                    <span class="text-teal-300/40">Bebas</span>
                  {/if}
                </td>

                <!-- Birth Year Cutoff -->
                <td class="py-3.5 px-4 font-mono text-xs">
                  {#if cat.birthYearMin && cat.birthYearMax}
                    <span class="text-brand-300 font-bold">
                      {cat.birthYearMin} – {cat.birthYearMax}
                    </span>
                  {:else if cat.birthYearMin}
                    <span class="text-brand-300 font-bold">
                      Kelahiran ≥ {cat.birthYearMin}
                    </span>
                  {:else}
                    <span class="text-teal-300/40">-</span>
                  {/if}
                </td>

                <!-- Teams Count -->
                <td class="py-3.5 px-4 text-center">
                  {#if (cat.teamCount || 0) > 0}
                    <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                      ⚽ {cat.teamCount} Tim
                    </span>
                  {:else}
                    <span class="text-teal-200/40 text-[11px]">0 Tim</span>
                  {/if}
                </td>

                <!-- Status Toggle -->
                <td class="py-3.5 px-4 text-center">
                  <button
                    on:click={() => handleToggleActive(cat)}
                    class="px-2.5 py-1 rounded-xl text-[11px] font-bold border transition inline-flex items-center space-x-1.5 {cat.isActive ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30 hover:bg-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border-rose-400/30 hover:bg-rose-500/30'}"
                    title="Klik untuk mengubah status aktif"
                  >
                    <span>{cat.isActive ? '🟢 Aktif' : '⚪ Nonaktif'}</span>
                  </button>
                </td>

                <!-- Actions -->
                <td class="py-3.5 px-4 text-center">
                  <div class="flex items-center justify-center space-x-1.5">
                    <button
                      on:click={() => openEditModal(cat)}
                      class="p-1.5 rounded-lg bg-navy-900 hover:bg-brand-500/20 text-brand-300 border border-brand-500/20 transition"
                      title="Edit Kategori Usia"
                    >
                      ✏️
                    </button>
                    <button
                      on:click={() => openDeleteModal(cat)}
                      class="p-1.5 rounded-lg bg-navy-900 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 transition"
                      title="Hapus Kategori Usia"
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

<!-- MODAL: Tambah Kategori Usia -->
{#if showCreateModal}
  <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
    <div class="glass-panel max-w-lg w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
      <div class="flex justify-between items-center pb-4 border-b border-brand-500/15">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-2xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center text-xl">
            ➕
          </div>
          <div>
            <h2 class="text-base font-bold text-white font-heading">Tambah Kategori Usia Baru</h2>
            <p class="text-xs text-teal-200/60">Buat regulasi KU baru untuk liga & pendaftaran tim</p>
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
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="font-bold text-teal-200 block mb-1">Kode Kategori (ID) *</label>
            <input
              type="text"
              bind:value={formCode}
              on:input={handleCodeInput}
              required
              placeholder="Contoh: U15, U17, SENIOR"
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-brand-300 font-black focus:outline-none focus:border-brand-400 uppercase font-mono"
            />
            <span class="text-[10px] text-teal-200/50 mt-1 block">Ketik 'U15' utk otomatis isi rentang usia</span>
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

        <div>
          <label class="font-bold text-teal-200 block mb-1">Nama Lengkap Kategori *</label>
          <input
            type="text"
            bind:value={formName}
            required
            placeholder="Contoh: Kategori U-15 (Pemula Lanjut)"
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-brand-400"
          />
        </div>

        <div class="p-3.5 rounded-2xl bg-navy-900/60 border border-brand-500/15 space-y-3">
          <div class="text-[11px] font-bold text-brand-300 uppercase tracking-wider">
            📏 Batasan Usia & Tahun Kelahiran (Musim {CURRENT_YEAR})
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label class="text-[10px] text-teal-200/70 block mb-1">Usia Min (Thn)</label>
              <input
                type="number"
                bind:value={formMinAge}
                on:change={handleMaxAgeChange}
                placeholder="13"
                class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-2.5 py-2 text-white text-center font-bold focus:outline-none focus:border-brand-400"
              />
            </div>

            <div>
              <label class="text-[10px] text-teal-200/70 block mb-1">Usia Maks (Thn)</label>
              <input
                type="number"
                bind:value={formMaxAge}
                on:change={handleMaxAgeChange}
                placeholder="15"
                class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-2.5 py-2 text-white text-center font-bold focus:outline-none focus:border-brand-400"
              />
            </div>

            <div>
              <label class="text-[10px] text-teal-200/70 block mb-1">Tahun Lahir Min</label>
              <input
                type="number"
                bind:value={formBirthYearMin}
                placeholder="2011"
                class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-2.5 py-2 text-brand-300 text-center font-bold font-mono focus:outline-none focus:border-brand-400"
              />
            </div>

            <div>
              <label class="text-[10px] text-teal-200/70 block mb-1">Tahun Lahir Maks</label>
              <input
                type="number"
                bind:value={formBirthYearMax}
                placeholder="2013"
                class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-2.5 py-2 text-brand-300 text-center font-bold font-mono focus:outline-none focus:border-brand-400"
              />
            </div>
          </div>
        </div>

        <div>
          <label class="font-bold text-teal-200 block mb-1">Keterangan / Regulasi Kompetisi</label>
          <textarea
            bind:value={formDescription}
            rows="2"
            placeholder="Contoh: Kompetisi resmi AAFI Paser Kelompok Umur 15 Tahun"
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 resize-none"
          ></textarea>
        </div>

        <div class="flex items-center space-x-2 pt-1">
          <input
            type="checkbox"
            id="createActive"
            bind:checked={formIsActive}
            class="w-4 h-4 rounded text-brand-400 focus:ring-0 bg-navy-900 border-brand-500/30 cursor-pointer"
          />
          <label for="createActive" class="font-bold text-teal-200 cursor-pointer">
            Aktifkan kategori ini segera pada pendaftaran tim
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
            {isSubmitting ? 'Menyimpan...' : '💾 Simpan Kategori'}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- MODAL: Edit Kategori Usia -->
{#if showEditModal && selectedCategory}
  <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
    <div class="glass-panel max-w-lg w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
      <div class="flex justify-between items-center pb-4 border-b border-brand-500/15">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-2xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center text-xl">
            ✏️
          </div>
          <div>
            <h2 class="text-base font-bold text-white font-heading">Edit Kategori Usia</h2>
            <p class="text-xs text-teal-200/60">ID: {selectedCategory.id} • {selectedCategory.code}</p>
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
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="font-bold text-teal-200 block mb-1">Kode Kategori *</label>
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

        <div>
          <label class="font-bold text-teal-200 block mb-1">Nama Lengkap Kategori *</label>
          <input
            type="text"
            bind:value={formName}
            required
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-brand-400"
          />
        </div>

        <div class="p-3.5 rounded-2xl bg-navy-900/60 border border-brand-500/15 space-y-3">
          <div class="text-[11px] font-bold text-brand-300 uppercase tracking-wider">
            📏 Batasan Usia & Tahun Kelahiran
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label class="text-[10px] text-teal-200/70 block mb-1">Usia Min (Thn)</label>
              <input
                type="number"
                bind:value={formMinAge}
                class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-2.5 py-2 text-white text-center font-bold focus:outline-none focus:border-brand-400"
              />
            </div>

            <div>
              <label class="text-[10px] text-teal-200/70 block mb-1">Usia Maks (Thn)</label>
              <input
                type="number"
                bind:value={formMaxAge}
                class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-2.5 py-2 text-white text-center font-bold focus:outline-none focus:border-brand-400"
              />
            </div>

            <div>
              <label class="text-[10px] text-teal-200/70 block mb-1">Tahun Lahir Min</label>
              <input
                type="number"
                bind:value={formBirthYearMin}
                class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-2.5 py-2 text-brand-300 text-center font-bold font-mono focus:outline-none focus:border-brand-400"
              />
            </div>

            <div>
              <label class="text-[10px] text-teal-200/70 block mb-1">Tahun Lahir Maks</label>
              <input
                type="number"
                bind:value={formBirthYearMax}
                class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-2.5 py-2 text-brand-300 text-center font-bold font-mono focus:outline-none focus:border-brand-400"
              />
            </div>
          </div>
        </div>

        <div>
          <label class="font-bold text-teal-200 block mb-1">Keterangan / Regulasi Kompetisi</label>
          <textarea
            bind:value={formDescription}
            rows="2"
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 resize-none"
          ></textarea>
        </div>

        <div class="flex items-center space-x-2 pt-1">
          <input
            type="checkbox"
            id="editActive"
            bind:checked={formIsActive}
            class="w-4 h-4 rounded text-brand-400 focus:ring-0 bg-navy-900 border-brand-500/30 cursor-pointer"
          />
          <label for="editActive" class="font-bold text-teal-200 cursor-pointer">
            Kategori ini aktif & dapat dipilih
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

<!-- MODAL: Hapus Kategori Usia -->
{#if showDeleteModal && selectedCategory}
  <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
    <div class="glass-panel max-w-md w-full rounded-3xl p-6 border border-rose-500/30 shadow-2xl space-y-4 text-slate-100">
      <div class="flex items-center space-x-3 text-rose-400">
        <div class="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-xl">
          ⚠️
        </div>
        <div>
          <h2 class="text-base font-bold text-white font-heading">Hapus Kategori Usia</h2>
          <p class="text-xs text-rose-200/70">Konfirmasi penghapusan data master</p>
        </div>
      </div>

      <p class="text-xs text-slate-300 leading-relaxed">
        Apakah Anda yakin ingin menghapus kategori <span class="font-bold text-white">"{selectedCategory.name}" ({selectedCategory.code})</span>?
      </p>

      {#if (selectedCategory.teamCount || 0) > 0}
        <div class="p-3 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-semibold">
          ⚠️ Peringatan: Terdapat {selectedCategory.teamCount} tim yang sedang terhubung ke kategori ini. Menghapus kategori ini dapat mempengaruhi filter tim terkait.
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
          {isSubmitting ? 'Menghapus...' : '🗑️ Ya, Hapus Kategori'}
        </button>
      </div>
    </div>
  </div>
{/if}

<script lang="ts">
  import { onMount } from "svelte";
  import {
    authStore,
    managedUsersStore,
    roleDescriptions,
    type UserRole,
    type ManagedUser,
  } from "$lib/stores/auth";
  import { academiesStore, organizersStore } from "$lib/stores/futsal";
  import { fetchUsersApi, createUserApi, updateUserApi, deleteUserApi } from "$lib/api";

  export let data: any = undefined;
  export let params: any = undefined;

  let isLoading = false;
  let feedback = "";
  let errorMsg = "";

  let showAddModal = false;
  let editingUser: ManagedUser | null = null;
  let searchQuery = "";
  let selectedRoleFilter: string = "ALL";

  // Form State
  let formName = "";
  let formEmail = "";
  let formPassword = "";
  let formRole: UserRole = "ACADEMY_ADMIN";
  let formPhone = "";
  let formAcademyId = "";
  let formOrganizerId = "";

  async function loadUsers() {
    isLoading = true;
    errorMsg = "";
    const res = await fetchUsersApi();
    if (res.success && Array.isArray(res.data)) {
      managedUsersStore.set(res.data);
    } else {
      errorMsg = res.message || "Gagal memuat daftar pengguna dari server";
    }
    isLoading = false;
  }

  onMount(loadUsers);

  $: filteredUsers = $managedUsersStore.filter((u) => {
    const q = searchQuery.toLowerCase().trim();
    const entity = (u.academyName || u.organizerName || "").toLowerCase();
    const matchSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      entity.includes(q);
    const matchRole = selectedRoleFilter === "ALL" || u.role === selectedRoleFilter;
    return matchSearch && matchRole;
  });

  function showToast(msg: string) {
    feedback = msg;
    setTimeout(() => (feedback = ""), 3500);
  }

  function openAddModal() {
    editingUser = null;
    formName = "";
    formEmail = "";
    formPassword = "";
    formRole = "ACADEMY_ADMIN";
    formPhone = "";
    formAcademyId = $academiesStore[0]?.id || "";
    formOrganizerId = "";
    errorMsg = "";
    showAddModal = true;
  }

  function handleEditUser(u: ManagedUser) {
    editingUser = u;
    formName = u.name;
    formEmail = u.email;
    formPassword = "";
    formRole = u.role;
    formPhone = u.phone || "";
    formAcademyId = u.academyId || "";
    formOrganizerId = u.organizerId || "";
    errorMsg = "";
    showAddModal = true;
  }

  async function handleSaveUser() {
    errorMsg = "";
    if (!formName.trim() || !formEmail.trim()) {
      errorMsg = "Nama dan Email wajib diisi.";
      return;
    }

    const payload: Record<string, any> = {
      name: formName.trim(),
      email: formEmail.trim().toLowerCase(),
      role: formRole,
      phone: formPhone.trim() || null,
      academyId: formRole === "ACADEMY_ADMIN" ? formAcademyId || null : null,
      organizerId:
        formRole === "ORGANIZER_ADMIN" || formRole === "OPERATOR"
          ? formOrganizerId || null
          : null,
    };

    if (formPassword.trim()) {
      payload.password = formPassword.trim();
    }

    if (editingUser) {
      const res = await updateUserApi(editingUser.id, payload);
      if (!res.success) {
        errorMsg = res.message || "Gagal memperbarui pengguna";
        return;
      }
      showToast("Data pengguna berhasil diperbarui.");
    } else {
      const res = await createUserApi({
        ...(payload as any),
        status: "ACTIVE",
      });
      if (!res.success) {
        errorMsg = res.message || "Gagal menambahkan pengguna";
        return;
      }
      showToast("Pengguna baru berhasil ditambahkan.");
    }

    showAddModal = false;
    await loadUsers();
  }

  async function handleDeleteUser(u: ManagedUser) {
    if (u.id === $authStore?.id) {
      errorMsg = "Tidak dapat menghapus akun sendiri yang sedang aktif.";
      return;
    }
    if (!confirm(`Apakah Anda yakin ingin menghapus akun ${u.name}?`)) return;
    const res = await deleteUserApi(u.id);
    if (!res.success) {
      errorMsg = res.message || "Gagal menghapus pengguna";
      return;
    }
    showToast("Akun berhasil dihapus.");
    await loadUsers();
  }

  async function handleToggleStatus(u: ManagedUser) {
    const newStatus = u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const res = await updateUserApi(u.id, { status: newStatus });
    if (!res.success) {
      errorMsg = res.message || "Gagal mengubah status akun";
      return;
    }
    await loadUsers();
  }
</script>

<svelte:head>
  <title>Manajemen User & Hak Akses (RBAC) | Paser Futsal Dev</title>
</svelte:head>

<div class="space-y-6 select-none">
  <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-wider border border-emerald-400/30">
        Role-Based Access Control (RBAC)
      </span>
      <h2 class="text-2xl font-bold text-white font-heading mt-1">Manajemen Pengguna & Hak Akses</h2>
      <p class="text-xs text-teal-200/60">
        Kelola akun Superadmin, Event Organizer, Operator/Wasit, dan Manajer Akademi langsung dari database backend.
      </p>
    </div>

    <div class="flex items-center gap-2">
      <button
        type="button"
        on:click={loadUsers}
        class="px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 border border-teal-500/30 font-bold text-xs transition"
      >
        Muat Ulang
      </button>
      <button
        type="button"
        on:click={openAddModal}
        class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition"
      >
        + Tambah Pengguna Baru
      </button>
    </div>
  </div>

  {#if feedback}
    <div class="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
      {feedback}
    </div>
  {/if}
  {#if errorMsg && !showAddModal}
    <div class="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-bold">
      {errorMsg}
    </div>
  {/if}

  <!-- Role Overview -->
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    {#each Object.entries(roleDescriptions) as [roleKey, meta]}
      <div class="glass-panel p-4 rounded-2xl border border-brand-500/20 space-y-2">
        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border {meta.badgeColor}">
          {roleKey}
        </span>
        <h4 class="font-bold text-white text-sm font-heading">{meta.label}</h4>
        <p class="text-[11px] text-teal-200/70 leading-relaxed">{meta.description}</p>
      </div>
    {/each}
  </div>

  <!-- User Table -->
  <div class="glass-panel rounded-3xl border border-brand-500/20 overflow-hidden shadow-2xl">
    <div class="p-4 bg-navy-900/80 border-b border-brand-500/20 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 text-xs">
      <input
        type="text"
        bind:value={searchQuery}
        placeholder="Cari nama, email, akademi, atau EO..."
        class="flex-1 max-w-sm bg-navy-950 border border-brand-500/25 rounded-xl px-3.5 py-2 text-white placeholder-teal-300/40 text-xs focus:outline-none focus:border-brand-400"
      />
      <select
        bind:value={selectedRoleFilter}
        class="bg-navy-950 border border-brand-500/25 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
      >
        <option value="ALL">Semua Role</option>
        <option value="SUPERADMIN">Super Administrator</option>
        <option value="ORGANIZER_ADMIN">Event Organizer (EO)</option>
        <option value="OPERATOR">Operator / Wasit</option>
        <option value="ACADEMY_ADMIN">Manajer Akademi</option>
        <option value="PLAYER">Pemain / Atlet</option>
      </select>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-left text-xs">
        <thead class="bg-navy-950/80 text-teal-300/70 uppercase text-[10px] tracking-wider border-b border-brand-500/15">
          <tr>
            <th class="px-4 py-3">Pengguna</th>
            <th class="px-4 py-3">Role</th>
            <th class="px-4 py-3">Entitas</th>
            <th class="px-4 py-3">Telepon</th>
            <th class="px-4 py-3">Status</th>
            <th class="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-brand-500/10">
          {#if isLoading}
            <tr>
              <td colspan="6" class="px-4 py-8 text-center text-teal-300/60">Memuat data pengguna...</td>
            </tr>
          {:else if filteredUsers.length === 0}
            <tr>
              <td colspan="6" class="px-4 py-8 text-center text-teal-300/60">Tidak ada pengguna ditemukan.</td>
            </tr>
          {:else}
            {#each filteredUsers as u (u.id)}
              {@const roleInfo = roleDescriptions[u.role] || roleDescriptions.ACADEMY_ADMIN}
              <tr class="hover:bg-white/5 transition">
                <td class="px-4 py-3">
                  <div class="font-bold text-white">{u.name}</div>
                  <div class="text-[10px] text-teal-300/60 font-mono">{u.email}</div>
                </td>
                <td class="px-4 py-3">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border {roleInfo.badgeColor}">
                    {roleInfo.label}
                  </span>
                </td>
                <td class="px-4 py-3 text-teal-100/80">
                  {u.academyName || u.organizerName || "-"}
                </td>
                <td class="px-4 py-3 text-teal-200/70 font-mono">{u.phone || "-"}</td>
                <td class="px-4 py-3">
                  <button
                    type="button"
                    on:click={() => handleToggleStatus(u)}
                    class="px-2 py-0.5 rounded-full text-[10px] font-bold border {u.status === 'ACTIVE'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : 'bg-rose-500/20 text-rose-300 border-rose-500/30'}"
                  >
                    {u.status}
                  </button>
                </td>
                <td class="px-4 py-3 text-right space-x-1.5">
                  <button
                    type="button"
                    on:click={() => handleEditUser(u)}
                    class="px-2.5 py-1 rounded-lg bg-navy-900 border border-brand-500/25 text-teal-200 hover:text-white font-bold"
                  >
                    Edit
                  </button>
                  {#if u.id !== $authStore?.id}
                    <button
                      type="button"
                      on:click={() => handleDeleteUser(u)}
                      class="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 hover:bg-rose-500/25 font-bold"
                    >
                      Hapus
                    </button>
                  {/if}
                </td>
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>
    </div>
  </div>
</div>

{#if showAddModal}
  <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4">
    <div class="w-full max-w-md bg-navy-900 border border-brand-500/30 rounded-3xl p-6 shadow-2xl space-y-4">
      <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
        <h3 class="text-lg font-bold text-white font-heading">
          {editingUser ? "Edit Pengguna" : "Tambah Pengguna Baru"}
        </h3>
        <button type="button" on:click={() => (showAddModal = false)} class="text-teal-200/70 hover:text-white">✕</button>
      </div>

      {#if errorMsg}
        <div class="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-semibold">
          {errorMsg}
        </div>
      {/if}

      <form on:submit|preventDefault={handleSaveUser} class="space-y-3 text-xs">
        <div>
          <label class="block font-bold text-teal-200 mb-1">Nama Lengkap *</label>
          <input type="text" bind:value={formName} required class="w-full bg-navy-950 border border-brand-500/25 rounded-xl px-3 py-2 text-white" />
        </div>
        <div>
          <label class="block font-bold text-teal-200 mb-1">Email *</label>
          <input type="email" bind:value={formEmail} required class="w-full bg-navy-950 border border-brand-500/25 rounded-xl px-3 py-2 text-white" />
        </div>
        <div>
          <label class="block font-bold text-teal-200 mb-1">
            Kata Sandi {editingUser ? "(kosongkan jika tidak diubah)" : "(opsional)"}
          </label>
          <input type="password" bind:value={formPassword} class="w-full bg-navy-950 border border-brand-500/25 rounded-xl px-3 py-2 text-white" />
        </div>
        <div>
          <label class="block font-bold text-teal-200 mb-1">No. Telepon</label>
          <input type="text" bind:value={formPhone} class="w-full bg-navy-950 border border-brand-500/25 rounded-xl px-3 py-2 text-white" />
        </div>
        <div>
          <label class="block font-bold text-teal-200 mb-1">Role *</label>
          <select bind:value={formRole} class="w-full bg-navy-950 border border-brand-500/25 rounded-xl px-3 py-2 text-white">
            <option value="SUPERADMIN">Super Administrator</option>
            <option value="ORGANIZER_ADMIN">Event Organizer (EO)</option>
            <option value="OPERATOR">Operator / Wasit</option>
            <option value="ACADEMY_ADMIN">Manajer Akademi / Tim</option>
            <option value="PLAYER">Pemain / Atlet</option>
          </select>
        </div>

        {#if formRole === "ACADEMY_ADMIN"}
          <div>
            <label class="block font-bold text-teal-200 mb-1">Akademi</label>
            <select bind:value={formAcademyId} class="w-full bg-navy-950 border border-brand-500/25 rounded-xl px-3 py-2 text-white">
              <option value="">-- Pilih Akademi --</option>
              {#each $academiesStore as acad}
                <option value={acad.id}>{acad.name}</option>
              {/each}
            </select>
          </div>
        {:else if formRole === "ORGANIZER_ADMIN" || formRole === "OPERATOR"}
          <div>
            <label class="block font-bold text-teal-200 mb-1">Event Organizer (EO)</label>
            <select bind:value={formOrganizerId} class="w-full bg-navy-950 border border-brand-500/25 rounded-xl px-3 py-2 text-white">
              <option value="">-- Pilih EO --</option>
              {#each $organizersStore as org}
                <option value={org.id}>{org.name}</option>
              {/each}
            </select>
          </div>
        {/if}

        <div class="flex justify-end gap-2 pt-3 border-t border-brand-500/15">
          <button type="button" on:click={() => (showAddModal = false)} class="px-4 py-2 rounded-xl bg-white/5 text-teal-200 font-bold">
            Batal
          </button>
          <button type="submit" class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 font-black">
            Simpan
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

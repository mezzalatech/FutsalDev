<script lang="ts">
  import { 
    authStore, 
    managedUsersStore, 
    roleDescriptions, 
    addManagedUser, 
    deleteManagedUser, 
    updateManagedUser,
    loginAsRole,
    loginAsClub,
    syncAcademyAccounts,
    clubAccounts,
    type UserRole, 
    type ManagedUser 
  } from "$lib/stores/auth";
  import { academiesStore, competitionsStore } from "$lib/stores/futsal";
  import { goto } from "$app/navigation";

  export let data: any = undefined;

  let showAddModal = false;
  let editingUser: ManagedUser | null = null;
  let searchQuery = "";
  let selectedRoleFilter: string = "ALL";
  let copyFeedback = false;

  // Form State
  let formName = "";
  let formEmail = "";
  let formRole: UserRole = "TEAM_MANAGER";
  let formPhone = "";
  let formEntityName = "";

  $: filteredUsers = $managedUsersStore.filter(u => {
    const q = searchQuery.toLowerCase().trim();
    const matchSearch = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.assignedEntityName || "").toLowerCase().includes(q);
    const matchRole = selectedRoleFilter === "ALL" || u.role === selectedRoleFilter;
    return matchSearch && matchRole;
  });

  $: clubManagerUsers = $managedUsersStore.filter(u => u.role === "TEAM_MANAGER" || u.role === "ACADEMY_ADMIN");

  function openAddModal() {
    formName = "";
    formEmail = "";
    formRole = "TEAM_MANAGER";
    formPhone = "";
    formEntityName = $academiesStore[0]?.name || "TPFA Futsal Academy";
    editingUser = null;
    showAddModal = true;
  }

  function handleSaveUser() {
    if (!formName.trim() || !formEmail.trim()) {
      alert("Nama dan Email wajib diisi.");
      return;
    }

    if (editingUser) {
      updateManagedUser(editingUser.id, {
        name: formName,
        email: formEmail,
        role: formRole,
        phone: formPhone,
        assignedEntityName: formEntityName,
      });
    } else {
      addManagedUser({
        name: formName,
        email: formEmail,
        role: formRole,
        phone: formPhone,
        status: "ACTIVE",
        assignedEntityName: formEntityName,
      });
    }
    showAddModal = false;
  }

  function handleEditUser(u: ManagedUser) {
    editingUser = u;
    formName = u.name;
    formEmail = u.email;
    formRole = u.role;
    formPhone = u.phone || "";
    formEntityName = u.assignedEntityName || "";
    showAddModal = true;
  }

  function handleDeleteUser(id: string) {
    if (confirm("Apakah Anda yakin ingin menghapus akun pengguna ini?")) {
      deleteManagedUser(id);
    }
  }

  function handleToggleStatus(u: ManagedUser) {
    const newStatus = u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    updateManagedUser(u.id, { status: newStatus });
  }

  function handleSyncAllAcademies() {
    syncAcademyAccounts($academiesStore);
    alert(`Berhasil mensinkronkan akun untuk ${$academiesStore.length} akademi terdaftar!`);
  }

  function handleLoginAsClubManager(email: string) {
    loginAsClub(email);
    goto("/manager");
  }

  function copyAllClubCredentials() {
    const lines = [
      "*📋 DAFTAR AKUN RESMI & KREDENSIAL MANAJER KLUB PASER FUTSAL DEV 2026*",
      "Website / Login: http://localhost:3000/login",
      "---------------------------------------------",
    ];

    $managedUsersStore.filter(u => u.role === "TEAM_MANAGER" || u.role === "ACADEMY_ADMIN").forEach((u, i) => {
      lines.push(`${i + 1}. *${u.assignedEntityName || u.name}*`);
      lines.push(`   👤 Manager: ${u.name}`);
      lines.push(`   📧 Email: ${u.email}`);
      lines.push(`   🔑 Password Default: klub123`);
      lines.push(`   📱 Kontak: ${u.phone || '-'}`);
      lines.push("");
    });

    lines.push("Gunakan akun di atas untuk login ke Portal Manajer Tim dan mengisi DSP sebelum kick-off.");

    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      copyFeedback = true;
      setTimeout(() => copyFeedback = false, 3000);
    });
  }
</script>

<svelte:head>
  <title>Manajemen User & Hak Akses (RBAC) | AFI Paser Admin</title>
</svelte:head>

<div class="space-y-6 select-none">
  
  <!-- Header Bar -->
  <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <div class="flex items-center space-x-2">
        <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-wider border border-emerald-400/30 flex items-center space-x-1.5">
          <span>👥</span>
          <span>ROLE-BASED ACCESS CONTROL (RBAC)</span>
        </span>
        <span class="text-xs text-teal-300/60 font-mono">10 Akun Klub & 4 Peran Resmi</span>
      </div>
      <h2 class="text-2xl font-bold text-white font-heading mt-1">Manajemen Pengguna & Akun Klub</h2>
      <p class="text-xs text-teal-200/60">
        Pengaturan akun resmi seluruh akademi futsal, login Manajer Tim untuk input DSP Mobile, Superadmin AFI, EO, dan Wasit/Match Commissioner.
      </p>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <!-- Sync Button -->
      <button 
        type="button"
        on:click={handleSyncAllAcademies}
        class="px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 border border-teal-500/30 font-bold text-xs transition flex items-center space-x-1.5 shadow-md"
        title="Sinkronkan akun manajer otomatis untuk seluruh akademi terdaftar"
      >
        <span>🔄</span>
        <span>Sinkronkan Akun Akademi</span>
      </button>

      <!-- Copy Credentials Button -->
      <button 
        type="button"
        on:click={copyAllClubCredentials}
        class="px-3.5 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-400/40 font-bold text-xs transition flex items-center space-x-1.5 shadow-md"
      >
        <span>{copyFeedback ? '✓ Tersalin!' : '📋 Salin Kredensial (WA)'}</span>
      </button>

      <!-- Add User Button -->
      <button 
        type="button"
        on:click={openAddModal}
        class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
      >
        <span>➕ Tambah Pengguna Baru</span>
      </button>
    </div>
  </div>

  <!-- Role Matrix Cards (4 Roles Overview) -->
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <!-- 1. Superadmin -->
    <div class="glass-panel p-4 rounded-2xl border border-emerald-500/30 bg-gradient-to-b from-emerald-500/10 to-navy-950/60 shadow-xl space-y-2">
      <div class="flex items-center justify-between">
        <span class="text-xl">👑</span>
        <span class="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-mono font-bold text-[10px]">Tier 1</span>
      </div>
      <h4 class="font-bold text-white text-sm font-heading">Superadmin AFI</h4>
      <p class="text-[11px] text-teal-200/70 leading-relaxed">
        Akses mutlak ke seluruh data master asosiasi, validasi atlet, kelola turnamen, reset password, dan backup basis data.
      </p>
      <div class="pt-2 border-t border-emerald-500/20 text-[10px] font-mono text-emerald-400 font-bold">
        ✓ Otoritas Penuh
      </div>
    </div>

    <!-- 2. Event Organizer -->
    <div class="glass-panel p-4 rounded-2xl border border-purple-500/30 bg-gradient-to-b from-purple-500/10 to-navy-950/60 shadow-xl space-y-2">
      <div class="flex items-center justify-between">
        <span class="text-xl">🎪</span>
        <span class="px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 font-mono font-bold text-[10px]">Tier 2</span>
      </div>
      <h4 class="font-bold text-white text-sm font-heading">Event Organizer (EO)</h4>
      <p class="text-[11px] text-teal-200/70 leading-relaxed">
        Mengelola turnamen yang ditugaskan, penjadwalan partai laga, penetapan venue/lapangan, dan logo sponsor/promotor.
      </p>
      <div class="pt-2 border-t border-purple-500/20 text-[10px] font-mono text-purple-300 font-bold">
        ✓ Kelola Turnamen & Jadwal
      </div>
    </div>

    <!-- 3. Match Commissioner -->
    <div class="glass-panel p-4 rounded-2xl border border-blue-500/30 bg-gradient-to-b from-blue-500/10 to-navy-950/60 shadow-xl space-y-2">
      <div class="flex items-center justify-between">
        <span class="text-xl">⚖️</span>
        <span class="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 font-mono font-bold text-[10px]">Tier 3</span>
      </div>
      <h4 class="font-bold text-white text-sm font-heading">Match Comm & Wasit</h4>
      <p class="text-[11px] text-teal-200/70 leading-relaxed">
        Memeriksa & mengunci DSP tim sebelum kick-off, menjalankan live score & timer laga, mencatat gol/kartu, serta mengesahkan Berita Acara.
      </p>
      <div class="pt-2 border-t border-blue-500/20 text-[10px] font-mono text-blue-300 font-bold">
        ✓ Pengesahan & Operator Laga
      </div>
    </div>

    <!-- 4. Team Manager -->
    <div class="glass-panel p-4 rounded-2xl border border-amber-500/30 bg-gradient-to-b from-amber-500/10 to-navy-950/60 shadow-xl space-y-2">
      <div class="flex items-center justify-between">
        <span class="text-xl">🛡️</span>
        <span class="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono font-bold text-[10px]">Tier 4</span>
      </div>
      <h4 class="font-bold text-white text-sm font-heading">Manajer Tim / Klub</h4>
      <p class="text-[11px] text-teal-200/70 leading-relaxed">
        Mengisi susunan pemain (DSP) tim lewat HP/Tablet sebelum laga, mengatur warna jersey, dan melihat riwayat timnya sendiri.
      </p>
      <div class="pt-2 border-t border-amber-500/20 text-[10px] font-mono text-amber-300 font-bold">
        ✓ Input DSP Mandiri (Mobile)
      </div>
    </div>
  </div>

  <!-- Dedicated 10 Official Academy Accounts Showcase -->
  <div class="glass-panel rounded-3xl p-5 border border-amber-500/30 bg-gradient-to-b from-amber-500/10 via-navy-950/80 to-navy-950 shadow-2xl space-y-4">
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-amber-500/20">
      <div>
        <div class="flex items-center space-x-2">
          <span class="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono font-bold text-[10px] uppercase">
            ⚡ Portal DSP Mobile
          </span>
          <span class="text-xs text-amber-200/70 font-mono">10 Akademi Terverifikasi</span>
        </div>
        <h3 class="text-lg font-bold text-white font-heading mt-0.5">Akun Resmi Manajer Seluruh Akademi ({clubManagerUsers.length} Klub)</h3>
        <p class="text-[11px] text-teal-200/70">
          Akun khusus manajer tim untuk login ke Portal Manajer, mendaftarkan pemain, dan input Line-up DSP sebelum kick-off.
        </p>
      </div>

      <div class="flex items-center space-x-2">
        <div class="px-3 py-1.5 rounded-xl bg-navy-900/90 border border-amber-500/30 text-[11px] text-amber-300 font-mono flex items-center space-x-1.5">
          <span>🔑 Sandi Default:</span>
          <span class="font-black text-white bg-amber-500/20 px-1.5 py-0.5 rounded border border-amber-400/40">klub123</span>
        </div>
      </div>
    </div>

    <!-- 10 Academy Grid Cards -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
      {#each clubManagerUsers as clubUser, idx}
        {@const acadObj = $academiesStore.find(a => a.id === clubUser.assignedEntityId || a.name === clubUser.assignedEntityName)}
        <div class="p-3.5 rounded-2xl bg-navy-900/80 border border-amber-500/25 hover:border-amber-400/50 transition shadow-lg space-y-2.5 flex flex-col justify-between">
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-300 font-mono text-[10px] font-black flex items-center justify-center border border-amber-500/30">
                #{idx + 1}
              </span>
              <span class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Aktif
              </span>
            </div>

            <!-- Club Info -->
            <div class="flex items-center space-x-2.5">
              <img 
                src={acadObj?.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80"} 
                alt={clubUser.assignedEntityName} 
                class="w-8 h-8 rounded-xl object-cover bg-navy-950 border border-amber-500/30 flex-shrink-0"
              />
              <div class="min-w-0">
                <div class="text-xs font-bold text-white truncate">{clubUser.assignedEntityName || clubUser.name}</div>
                <div class="text-[10px] text-teal-300/60 truncate">{acadObj?.city || 'Kabupaten Paser'}</div>
              </div>
            </div>

            <!-- Credentials Box -->
            <div class="p-2 rounded-xl bg-navy-950 border border-brand-500/20 text-[10px] space-y-1 font-mono">
              <div class="text-teal-200/70 truncate">📧 {clubUser.email}</div>
              <div class="text-amber-300/90 truncate">👤 {clubUser.name.split('(')[0].trim()}</div>
              <div class="text-teal-400/60 truncate">📱 {clubUser.phone || '-'}</div>
            </div>
          </div>

          <!-- Action: Direct Login to Manager Portal -->
          <button 
            type="button"
            on:click={() => handleLoginAsClubManager(clubUser.email)}
            class="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-navy-950 font-black text-[11px] shadow-md transition flex items-center justify-center space-x-1.5"
          >
            <span>🚀</span>
            <span>Masuk Portal DSP</span>
          </button>
        </div>
      {/each}
    </div>
  </div>

  <!-- User Table & Filters -->
  <div class="glass-panel rounded-3xl border border-brand-500/20 overflow-hidden shadow-2xl">
    
    <!-- Table Toolbar -->
    <div class="p-4 bg-navy-900/80 border-b border-brand-500/20 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 text-xs">
      <div class="relative flex-1 max-w-sm">
        <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-teal-400/50">🔍</span>
        <input 
          type="text" 
          bind:value={searchQuery}
          placeholder="Cari nama, email, atau klub..."
          class="w-full bg-navy-950 border border-brand-500/25 rounded-xl pl-9 pr-3 py-2 text-white placeholder-teal-300/40 text-xs focus:outline-none focus:border-brand-400"
        />
      </div>

      <div class="flex items-center space-x-2">
        <span class="text-teal-300/70 font-bold">Filter Peran:</span>
        <select 
          bind:value={selectedRoleFilter}
          class="bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-1.5 text-brand-300 font-bold focus:outline-none text-xs"
        >
          <option value="ALL">Semua Peran ({$managedUsersStore.length})</option>
          <option value="SUPERADMIN">👑 Super Administrator</option>
          <option value="EO">🎪 Event Organizer</option>
          <option value="MATCH_COMM">⚖️ Match Commissioner</option>
          <option value="TEAM_MANAGER">🛡️ Manajer Tim</option>
        </select>
      </div>
    </div>

    <!-- Users List Table -->
    <div class="overflow-x-auto">
      <table class="w-full text-left text-xs text-teal-100">
        <thead class="bg-navy-950/90 text-[11px] uppercase tracking-wider text-brand-300 font-bold border-b border-brand-500/15">
          <tr>
            <th class="py-3.5 px-4">Nama Pengguna</th>
            <th class="py-3.5 px-4">Email & Kontak</th>
            <th class="py-3.5 px-4 text-center">Peran & Hak Akses</th>
            <th class="py-3.5 px-4">Afiliasi / Klub / Event</th>
            <th class="py-3.5 px-4 text-center">Status Akun</th>
            <th class="py-3.5 px-4 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-brand-500/10 font-medium">
          {#if filteredUsers.length === 0}
            <tr>
              <td colspan="6" class="py-12 text-center text-teal-300/50">
                <div class="text-3xl mb-1">👥</div>
                Tidak ada pengguna yang cocok dengan kriteria pencarian
              </td>
            </tr>
          {/if}

          {#each filteredUsers as u}
            {@const roleInfo = roleDescriptions[u.role] || roleDescriptions.SUPERADMIN}
            <tr class="hover:bg-brand-500/5 transition">
              <!-- Name -->
              <td class="py-3.5 px-4">
                <div class="flex items-center space-x-3">
                  <div class="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 to-teal-400 text-navy-950 font-black text-xs flex items-center justify-center shadow-md">
                    {u.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div class="font-bold text-white text-sm">{u.name}</div>
                    <div class="text-[10px] text-teal-300/50 font-mono">Dibuat: {u.createdAt}</div>
                  </div>
                </div>
              </td>

              <!-- Email & Phone -->
              <td class="py-3.5 px-4">
                <div class="text-white font-mono">{u.email}</div>
                <div class="text-[11px] text-teal-300/70">{u.phone || '-'}</div>
              </td>

              <!-- Role Badge -->
              <td class="py-3.5 px-4 text-center">
                <span class="px-2.5 py-1 rounded-full text-[10px] font-bold border {roleInfo.badgeColor}">
                  {roleInfo.label}
                </span>
              </td>

              <!-- Affiliation -->
              <td class="py-3.5 px-4">
                <div class="font-medium text-white truncate max-w-[200px]">{u.assignedEntityName || '-'}</div>
              </td>

              <!-- Status -->
              <td class="py-3.5 px-4 text-center">
                <button 
                  type="button"
                  on:click={() => handleToggleStatus(u)}
                  class="px-2 py-0.5 rounded-md text-[10px] font-bold transition {u.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30' : 'bg-slate-800 text-slate-400 border border-slate-700'}"
                >
                  {u.status === 'ACTIVE' ? '● Aktif' : '○ Nonaktif'}
                </button>
              </td>

              <!-- Action Buttons -->
              <td class="py-3.5 px-4 text-right">
                <div class="flex items-center justify-end space-x-1.5">
                  <!-- Simulasi Login Sebagai Role Ini -->
                  <button 
                    type="button"
                    on:click={() => loginAsRole(u.role)}
                    class="p-1.5 rounded-lg bg-brand-500/15 hover:bg-brand-500/30 text-brand-300 border border-brand-400/30 text-xs font-bold transition"
                    title="Simulasi Login Sebagai Pengguna Ini"
                  >
                    🔑
                  </button>

                  <!-- Edit User -->
                  <button 
                    type="button"
                    on:click={() => handleEditUser(u)}
                    class="p-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-teal-300 border border-teal-500/20 text-xs transition"
                    title="Edit Pengguna"
                  >
                    ✏️
                  </button>

                  <!-- Delete User -->
                  {#if u.role !== 'SUPERADMIN'}
                    <button 
                      type="button"
                      on:click={() => handleDeleteUser(u.id)}
                      class="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border border-rose-400/30 text-xs transition"
                      title="Hapus Pengguna"
                    >
                      🗑️
                    </button>
                  {/if}
                </div>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

  </div>

  <!-- Add / Edit User Modal -->
  {#if showAddModal}
    <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div class="glass-panel max-w-md w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-4">
        <div class="flex justify-between items-center pb-2 border-b border-brand-500/15">
          <span class="text-xs font-bold text-brand-300 uppercase tracking-wider">
            {editingUser ? '✏️ Edit Akun Pengguna' : '➕ Tambah Pengguna Baru'}
          </span>
          <button type="button" on:click={() => showAddModal = false} class="text-teal-300/60 hover:text-white font-bold text-sm">✕</button>
        </div>

        <div class="space-y-3 text-xs">
          <!-- Nama Lengkap -->
          <div>
            <label class="font-bold text-teal-300/80 block mb-1">Nama Lengkap / Penanggung Jawab:</label>
            <input 
              type="text" 
              bind:value={formName}
              placeholder="Contoh: Hendra Wijaya"
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white placeholder-teal-300/30 text-xs focus:outline-none focus:border-brand-400"
            />
          </div>

          <!-- Email Login -->
          <div>
            <label class="font-bold text-teal-300/80 block mb-1">Email Login:</label>
            <input 
              type="email" 
              bind:value={formEmail}
              placeholder="Contoh: manager@tpfa.id"
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white placeholder-teal-300/30 text-xs focus:outline-none focus:border-brand-400"
            />
          </div>

          <!-- Peran & Hak Akses -->
          <div>
            <label class="font-bold text-teal-300/80 block mb-1">Peran & Hak Akses (Role):</label>
            <select 
              bind:value={formRole}
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-brand-300 font-bold text-xs focus:outline-none focus:border-brand-400"
            >
              <option value="SUPERADMIN">👑 Super Administrator (AFI)</option>
              <option value="EO">🎪 Event Organizer (Panitia Turnamen)</option>
              <option value="MATCH_COMM">⚖️ Match Commissioner & Wasit</option>
              <option value="TEAM_MANAGER">🛡️ Manajer Tim / Klub</option>
            </select>
          </div>

          <!-- No Telepon / WhatsApp -->
          <div>
            <label class="font-bold text-teal-300/80 block mb-1">Nomor WhatsApp / HP:</label>
            <input 
              type="text" 
              bind:value={formPhone}
              placeholder="Contoh: 0812-3456-7890"
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white placeholder-teal-300/30 text-xs focus:outline-none focus:border-brand-400"
            />
          </div>

          <!-- Afiliasi / Klub / Turnamen -->
          <div>
            <label class="font-bold text-teal-300/80 block mb-1">Afiliasi Entitas (Klub / Turnamen):</label>
            <input 
              type="text" 
              bind:value={formEntityName}
              placeholder="Contoh: TPFA U-13 atau LIGA PASER 2026"
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white placeholder-teal-300/30 text-xs focus:outline-none focus:border-brand-400"
            />
          </div>
        </div>

        <div class="flex items-center space-x-2 pt-2">
          <button 
            type="button"
            on:click={() => showAddModal = false}
            class="w-1/2 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 text-xs font-bold transition"
          >
            Batal
          </button>
          <button 
            type="button"
            on:click={handleSaveUser}
            class="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition"
          >
            {editingUser ? 'Simpan Perubahan' : 'Tambah Akun'}
          </button>
        </div>
      </div>
    </div>
  {/if}

</div>

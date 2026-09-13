<script lang="ts">
  import { onMount } from "svelte";
  import { fetchOfficers, createOfficerApi, deleteOfficerApi } from "$lib/api";

  export let data: any = undefined;
  export let params: any = undefined;

  let officers: any[] = [];
  let loading = true;

  onMount(async () => {
    try {
      const res = await fetchOfficers();
      officers = res.map(o => ({
        ...o,
        roleLabel: o.role === "MATCH_COMMISSIONER" ? "Match Commissioner" : o.role === "REFEREE" ? "Wasit (Referee)" : o.role === "REFEREE_ASSESSOR" ? "Referee Assessor" : "Media Officer",
        assignedMatches: o.assignedMatchesCount ?? o.assignedMatches ?? 0,
      }));
    } finally {
      loading = false;
    }
  });

  let showAddModal = false;
  let newName = "";
  let newRole: "MATCH_COMMISSIONER" | "REFEREE" | "REFEREE_ASSESSOR" | "MEDIA_OFFICER" = "REFEREE";
  let newLicense = "";
  let newPhone = "";
  let newEmail = "";

  async function handleAddOfficer() {
    if (!newName.trim()) return;
    const newOfficer = {
      name: newName.trim(),
      role: newRole,
      license: newLicense.trim() || "Lisensi Nasional FFI",
      gender: "Laki-laki",
      phone: newPhone.trim() || "0812-0000-0000",
      email: newEmail.trim() || `${newName.toLowerCase().replace(/\s+/g, '')}@aafi.id`,
      status: "ACTIVE",
    };

    const saved = await createOfficerApi(newOfficer);
    const addedItem = {
      ...(saved || newOfficer),
      id: saved?.id || "off-" + Date.now(),
      roleLabel: newRole === "MATCH_COMMISSIONER" ? "Match Commissioner" : newRole === "REFEREE" ? "Wasit (Referee)" : newRole === "REFEREE_ASSESSOR" ? "Referee Assessor" : "Media Officer",
      assignedMatches: 0,
    };

    officers = [addedItem, ...officers];
    showAddModal = false;
    newName = "";
    newLicense = "";
    newPhone = "";
    newEmail = "";
  }

  async function handleDeleteOfficer(id: string) {
    if (confirm("Apakah Anda yakin ingin menghapus perangkat pertandingan ini?")) {
      officers = officers.filter(o => o.id !== id);
      await deleteOfficerApi(id);
    }
  }
</script>

<svelte:head>
  <title>Perangkat Pertandingan | AAFI Admin</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <h2 class="text-xl font-bold text-white font-heading">Perangkat Pertandingan (Match Officers)</h2>
      <p class="text-xs text-teal-200/60">Registrasi, lisensi, dan penugasan resmi Pengawas Pertandingan, Wasit, Assessor, & Media Officer</p>
    </div>
    
    <button 
      on:click={() => showAddModal = true}
      class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
    >
      <span>➕ Tambah Perangkat</span>
    </button>
  </div>

  <!-- Summary Statistics Grid -->
  <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
    <div class="glass-panel p-4 rounded-2xl border border-brand-500/20 text-center space-y-1">
      <span class="text-[10px] text-teal-200/70 font-bold uppercase block">Match Commissioner</span>
      <span class="text-2xl font-black text-brand-300 font-mono">
        {officers.filter(o => o.role === 'MATCH_COMMISSIONER').length}
      </span>
    </div>
    <div class="glass-panel p-4 rounded-2xl border border-brand-500/20 text-center space-y-1">
      <span class="text-[10px] text-teal-200/70 font-bold uppercase block">Wasit (Referee)</span>
      <span class="text-2xl font-black text-teal-300 font-mono">
        {officers.filter(o => o.role === 'REFEREE').length}
      </span>
    </div>
    <div class="glass-panel p-4 rounded-2xl border border-brand-500/20 text-center space-y-1">
      <span class="text-[10px] text-teal-200/70 font-bold uppercase block">Referee Assessor</span>
      <span class="text-2xl font-black text-amber-300 font-mono">
        {officers.filter(o => o.role === 'REFEREE_ASSESSOR').length}
      </span>
    </div>
    <div class="glass-panel p-4 rounded-2xl border border-brand-500/20 text-center space-y-1">
      <span class="text-[10px] text-teal-200/70 font-bold uppercase block">Media Officer</span>
      <span class="text-2xl font-black text-emerald-300 font-mono">
        {officers.filter(o => o.role === 'MEDIA_OFFICER').length}
      </span>
    </div>
  </div>

  <!-- Officers Table -->
  <div class="glass-panel rounded-2xl border border-brand-500/20 overflow-hidden shadow-xl">
    <div class="px-6 py-4 bg-navy-900/80 border-b border-brand-500/20 flex justify-between items-center">
      <h3 class="text-sm font-bold text-white font-heading">Daftar Perangkat Pertandingan Terdaftar</h3>
      <span class="text-xs text-teal-200/60">{officers.length} Petugas Aktif</span>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-left text-xs text-teal-100">
        <thead class="bg-navy-950/80 text-[11px] uppercase tracking-wider text-brand-300 font-bold border-b border-brand-500/15">
          <tr>
            <th class="py-3.5 px-4">Nama Petugas</th>
            <th class="py-3.5 px-4">Peran & Penugasan</th>
            <th class="py-3.5 px-4">Lisensi Resmi</th>
            <th class="py-3.5 px-4">Kontak / Telepon</th>
            <th class="py-3.5 px-4 text-center">Total Laga</th>
            <th class="py-3.5 px-4 text-center">Status</th>
            <th class="py-3.5 px-4 text-center">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-brand-500/10 font-medium">
          {#each officers as o}
            <tr class="hover:bg-brand-500/5 transition">
              <td class="py-3 px-4 font-bold text-white">
                <div>{o.name}</div>
                <div class="text-[10px] text-teal-200/50">{o.email}</div>
              </td>
              <td class="py-3 px-4">
                <span class="px-2.5 py-0.5 rounded-full bg-brand-500/15 text-brand-300 text-[10px] font-bold border border-brand-400/20">
                  {o.roleLabel}
                </span>
              </td>
              <td class="py-3 px-4 text-teal-200 font-mono text-xs">{o.license}</td>
              <td class="py-3 px-4 text-teal-200/80 font-mono">{o.phone}</td>
              <td class="py-3 px-4 text-center font-bold text-white font-mono">{o.assignedMatches} laga</td>
              <td class="py-3 px-4 text-center">
                <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                  ✓ Siap Tugas
                </span>
              </td>
              <td class="py-3 px-4 text-center">
                <button 
                  on:click={() => handleDeleteOfficer(o.id)}
                  title="Hapus Perangkat"
                  class="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition text-xs"
                >
                  🗑️
                </button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>

  <!-- Add Officer Modal -->
  {#if showAddModal}
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-md">
      <div class="relative w-full max-w-lg bg-navy-900 border border-brand-500/30 rounded-3xl p-6 space-y-5 shadow-2xl">
        <div class="flex justify-between items-center pb-3 border-b border-brand-500/20">
          <h3 class="text-base font-bold text-white font-heading">Tambah Perangkat Pertandingan Baru</h3>
          <button on:click={() => showAddModal = false} class="text-teal-200 hover:text-white font-bold text-sm">✕</button>
        </div>

        <div class="space-y-4 text-xs">
          <div>
            <label class="block text-teal-200/80 mb-1 font-semibold">Nama Lengkap & Gelar</label>
            <input 
              type="text" 
              bind:value={newName} 
              placeholder="Contoh: Ahmad Junaedi, S.Pd"
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-400"
            />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-teal-200/80 mb-1 font-semibold">Penugasan / Peran</label>
              <select 
                bind:value={newRole}
                class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-400"
              >
                <option value="MATCH_COMMISSIONER">Match Commissioner</option>
                <option value="REFEREE">Wasit (Referee)</option>
                <option value="REFEREE_ASSESSOR">Referee Assessor</option>
                <option value="MEDIA_OFFICER">Media Officer</option>
              </select>
            </div>

            <div>
              <label class="block text-teal-200/80 mb-1 font-semibold">Lisensi</label>
              <input 
                type="text" 
                bind:value={newLicense}
                placeholder="Contoh: Lisensi Wasit Level 1"
                class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-400"
              />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-teal-200/80 mb-1 font-semibold">Nomor WhatsApp/HP</label>
              <input 
                type="text" 
                bind:value={newPhone}
                placeholder="0812-xxxx-xxxx"
                class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-400 font-mono"
              />
            </div>
            <div>
              <label class="block text-teal-200/80 mb-1 font-semibold">Email</label>
              <input 
                type="email" 
                bind:value={newEmail}
                placeholder="nama@aafi.id"
                class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-400 font-mono"
              />
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-brand-500/20 flex justify-end space-x-2">
          <button 
            on:click={() => showAddModal = false}
            class="px-4 py-2 rounded-xl bg-navy-800 text-teal-200 text-xs font-bold hover:bg-navy-700"
          >
            Batal
          </button>
          <button 
            on:click={handleAddOfficer}
            class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 text-xs font-black hover:from-brand-400 hover:to-teal-300 shadow-md"
          >
            Simpan Perangkat
          </button>
        </div>
      </div>
    </div>
  {/if}
</div>

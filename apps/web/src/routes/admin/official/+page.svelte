<script lang="ts">
  import { API_BASE, apiFetch } from "$lib/api";
  import { onMount } from "svelte";
  import * as XLSX from "xlsx";
  import { officialsStore, academiesStore, teamsStore, coachLicensesStore } from "$lib/stores/futsal";
  import { fetchOfficials, fetchAcademies, fetchTeams, fetchCoachLicenses } from "$lib/api";
  import type { TeamOfficial, OfficialRole } from "$lib/types";

  import CreateOfficialModal from "$lib/components/admin/CreateOfficialModal.svelte";
  import EditOfficialModal from "$lib/components/admin/EditOfficialModal.svelte";
  import OfficialIdCardModal from "$lib/components/admin/OfficialIdCardModal.svelte";
  import ImportOfficialModal from "$lib/components/admin/ImportOfficialModal.svelte";

  let searchQuery = "";
  let selectedTeamFilter = "ALL";
  let selectedRoleFilter = "ALL";
  let selectedStatusFilter = "ALL";

  let showCreateModal = false;
  let showImportModal = false;
  let selectedEditOfficial: TeamOfficial | null = null;
  let selectedIdCardOfficial: TeamOfficial | null = null;
  let selectedDeleteOfficial: TeamOfficial | null = null;
  let isDeleting = false;

  onMount(async () => {
    try {
      const [offs, acads, tms, lics] = await Promise.all([
        fetchOfficials(),
        fetchAcademies(),
        fetchTeams(),
        fetchCoachLicenses()
      ]);
      if (offs?.length) officialsStore.set(offs);
      if (acads?.length) academiesStore.set(acads);
      if (tms?.length) teamsStore.set(tms);
      if (lics?.length) coachLicensesStore.set(lics);
    } catch {
      // Offline fallback handled by stores
    }
  });

  // Filtered officials calculation
  $: filteredOfficials = $officialsStore.filter(o => {
    const matchesSearch = 
      !searchQuery.trim() ||
      o.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (o.teamName && o.teamName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (o.license && o.license.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (o.identityNumber && o.identityNumber.includes(searchQuery)) ||
      (o.phone && o.phone.includes(searchQuery));

    const matchesTeam = selectedTeamFilter === "ALL" || o.teamId === selectedTeamFilter;
    const matchesRole = selectedRoleFilter === "ALL" || o.role === selectedRoleFilter;
    const matchesStatus = selectedStatusFilter === "ALL" || o.verificationStatus === selectedStatusFilter;

    return matchesSearch && matchesTeam && matchesRole && matchesStatus;
  });

  // Role metadata helper
  function getRoleTitle(role: string): string {
    const roles: Record<string, string> = {
      MANAJER: "MANAJER TIM",
      HEAD_COACH: "HEAD COACH",
      ASISTEN_PELATIH: "ASISTEN PELATIH",
      PELATIH_KIPER: "PELATIH KIPER",
      PELATIH_FISIK: "PELATIH FISIK",
      MEDIS_FISIO: "MEDIS / FISIO",
      KITMAN: "KITMAN",
      MEDIA_OFFICER: "MEDIA OFFICER"
    };
    return roles[role] || role;
  }

  function getRoleBadgeColor(role: string): string {
    switch (role) {
      case "HEAD_COACH":
        return "bg-emerald-500/20 text-emerald-300 border-emerald-400/40";
      case "MANAJER":
        return "bg-amber-500/20 text-amber-300 border-amber-400/40";
      case "MEDIS_FISIO":
        return "bg-rose-500/20 text-rose-300 border-rose-400/40";
      case "ASISTEN_PELATIH":
      case "PELATIH_KIPER":
      case "PELATIH_FISIK":
        return "bg-teal-500/20 text-teal-300 border-teal-400/40";
      default:
        return "bg-sky-500/20 text-sky-300 border-sky-400/40";
    }
  }

  // Quick verification status toggle
  async function toggleVerification(official: TeamOfficial, newStatus: "VERIFIED" | "PENDING" | "REJECTED") {
    try {
      const res = await apiFetch(`${API_BASE}/officials/${official.id}/verify`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          notes: newStatus === "VERIFIED" ? "Disahkan oleh Superadmin." : "Status verifikasi diubah."
        })
      });
      if (res.ok) {
        officialsStore.update(list => list.map(o => o.id === official.id ? { ...o, verificationStatus: newStatus } : o));
      }
    } catch (err) {
      console.error("Gagal toggle status verifikasi:", err);
    }
  }

  // Delete official
  async function confirmDeleteOfficial() {
    if (!selectedDeleteOfficial) return;
    isDeleting = true;
    try {
      const res = await apiFetch(`${API_BASE}/officials/${selectedDeleteOfficial.id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        officialsStore.update(list => list.filter(o => o.id !== selectedDeleteOfficial!.id));
        selectedDeleteOfficial = null;
      }
    } catch (err) {
      console.error("Gagal menghapus official:", err);
    } finally {
      isDeleting = false;
    }
  }

  // Export all officials to real Excel (.xlsx) file
  function exportOfficialsToExcel() {
    const header = [
      "NAMA TIM",
      "NAMA LENGKAP OFFICIAL",
      "JABATAN / ROLE",
      "NIK / IDENTITAS",
      "NO HP / WHATSAPP",
      "LISENSI / SERTIFIKASI",
      "LINK FOTO RESMI",
      "LINK GOOGLE DRIVE (SK & BERKAS RESMI)",
      "STATUS VERIFIKASI",
      "CATATAN SCREENING"
    ];

    const rows = $officialsStore.map(o => [
      o.teamName || "Tim Peserta",
      o.fullName,
      o.role,
      o.identityNumber || "",
      o.phone || "",
      o.license || "Non-Lisensi",
      o.photoUrl || "",
      o.documentDriveUrl || "",
      o.verificationStatus || "VERIFIED",
      o.notes || ""
    ]);

    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
    ws["!cols"] = [
      { wch: 28 }, // NAMA TIM
      { wch: 28 }, // NAMA OFFICIAL
      { wch: 20 }, // ROLE
      { wch: 20 }, // NIK
      { wch: 18 }, // PHONE
      { wch: 28 }, // LISENSI
      { wch: 45 }, // LINK FOTO
      { wch: 45 }, // LINK GOOGLE DRIVE
      { wch: 16 }, // STATUS
      { wch: 30 }, // CATATAN
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Database Official AAFI");
    XLSX.writeFile(wb, `Database_Official_AAFI_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  // Download blank 8-column Excel template (Real Excel .xlsx format)
  function downloadTemplateExcel() {
    const data = [
      [
        "NAMA TIM",
        "NAMA LENGKAP OFFICIAL",
        "JABATAN / ROLE",
        "NIK / IDENTITAS",
        "NO HP / WHATSAPP",
        "LISENSI / SERTIFIKASI",
        "LINK FOTO RESMI",
        "LINK GOOGLE DRIVE (SK & BERKAS RESMI)"
      ],
      [
        "Seratai Academy U-16",
        "Coach Hendra Wijaya, S.Pd",
        "HEAD_COACH",
        "640201198501010001",
        "081234567890",
        "Lisensi Level 1 AFC / Nasional",
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb",
        "https://drive.google.com/drive/folders/contoh-sk-hendra"
      ],
      [
        "TPFA Futsal Academy U-16",
        "H. Ahmad Fauzi",
        "MANAJER",
        "640201198005120002",
        "081398765432",
        "Non-Lisensi",
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d",
        "https://drive.google.com/drive/folders/contoh-sk-fauzi"
      ],
      [
        "Vamos Academy U-16",
        "dr. Rizky Pratama",
        "MEDIS_FISIO",
        "640201199002140003",
        "082155443322",
        "Sertifikasi Medis & Fisioterapi Olahraga",
        "https://images.unsplash.com/photo-1500648767791-00dcc994a43e",
        "https://drive.google.com/drive/folders/contoh-sk-rizky"
      ]
    ];

    const ws = XLSX.utils.aoa_to_sheet(data);
    ws["!cols"] = [
      { wch: 28 }, // NAMA TIM
      { wch: 28 }, // NAMA OFFICIAL
      { wch: 20 }, // ROLE
      { wch: 20 }, // NIK
      { wch: 18 }, // PHONE
      { wch: 30 }, // LISENSI
      { wch: 45 }, // LINK FOTO
      { wch: 45 }, // LINK GOOGLE DRIVE
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Official");
    XLSX.writeFile(wb, "Template_Import_Official_AAFI.xlsx");
  }
</script>

<div class="space-y-6">
  <!-- Top Header Toolbar -->
  <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-brand-500/15">
    <div class="flex items-center space-x-3">
      <div class="p-3 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-300 text-2xl font-bold shadow-md shrink-0">
        👔
      </div>
      <div>
        <h2 class="text-xl font-bold text-white font-heading">Database Official & Staf Tim</h2>
        <p class="text-xs text-teal-200/70">
          Manajemen data Manajer, Head Coach, Asisten Pelatih, Medis & Kitman dengan integrasi SK & Pas Akreditasi Bench
        </p>
      </div>
    </div>

    <!-- Action Buttons -->
    <div class="flex flex-wrap items-center gap-2">
      <div class="flex items-center space-x-1.5 p-1 rounded-2xl bg-navy-900/90 border border-brand-500/20 shadow-sm">
        <button 
          on:click={() => showCreateModal = true}
          class="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-brand-400 hover:from-amber-400 hover:to-brand-300 text-navy-950 font-black text-xs shadow-md transition flex items-center space-x-1.5"
          title="Tambah official baru secara manual"
        >
          <span>➕ Tambah Official</span>
        </button>

        <button 
          on:click={() => showImportModal = true}
          class="px-3 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-400/30 font-bold text-xs transition flex items-center space-x-1.5"
          title="Buka Spreadsheet Grid & Upload File Excel .xlsx"
        >
          <span>📊 Import Excel</span>
        </button>

        <button 
          on:click={exportOfficialsToExcel}
          class="px-3 py-1.5 rounded-xl bg-brand-500/15 hover:bg-brand-500/25 text-brand-300 border border-brand-400/25 font-bold text-xs transition flex items-center space-x-1.5"
          title="Download semua data official ke file Excel (.xlsx)"
        >
          <span>📤 Export Excel</span>
        </button>

        <button 
          on:click={downloadTemplateExcel}
          class="px-2.5 py-1.5 rounded-xl bg-navy-950/80 hover:bg-navy-800 text-slate-300 hover:text-white border border-brand-500/20 font-medium text-xs transition flex items-center space-x-1"
          title="Download format template Excel resmi"
        >
          <span>📥 Template</span>
        </button>
      </div>
    </div>
  </div>

  <!-- Statistics Cards -->
  <div class="grid grid-cols-2 md:grid-cols-4 gap-3.5">
    <div class="glass-card p-4 rounded-2xl border border-brand-500/20 relative overflow-hidden">
      <div class="flex justify-between items-center">
        <span class="text-xs font-bold text-teal-300/80">Total Official</span>
        <span class="text-lg">👔</span>
      </div>
      <div class="text-2xl font-black text-white font-heading mt-2">{$officialsStore.length}</div>
      <div class="text-[10px] text-teal-400/60 font-medium mt-0.5">Terdaftar dalam sistem</div>
    </div>

    <div class="glass-card p-4 rounded-2xl border border-emerald-500/20 relative overflow-hidden">
      <div class="flex justify-between items-center">
        <span class="text-xs font-bold text-emerald-300/80">Head Coach & Pelatih</span>
        <span class="text-lg">📋</span>
      </div>
      <div class="text-2xl font-black text-emerald-400 font-heading mt-2">
        {$officialsStore.filter(o => o.role === 'HEAD_COACH' || o.role.includes('PELATIH')).length}
      </div>
      <div class="text-[10px] text-emerald-400/60 font-medium mt-0.5">Pelatih berlisensi resmi</div>
    </div>

    <div class="glass-card p-4 rounded-2xl border border-amber-500/20 relative overflow-hidden">
      <div class="flex justify-between items-center">
        <span class="text-xs font-bold text-amber-300/80">Manajer Tim</span>
        <span class="text-lg">💼</span>
      </div>
      <div class="text-2xl font-black text-amber-400 font-heading mt-2">
        {$officialsStore.filter(o => o.role === 'MANAJER').length}
      </div>
      <div class="text-[10px] text-amber-400/60 font-medium mt-0.5">Penanggung jawab tim</div>
    </div>

    <div class="glass-card p-4 rounded-2xl border border-teal-500/20 relative overflow-hidden">
      <div class="flex justify-between items-center">
        <span class="text-xs font-bold text-teal-300/80">Disahkan / Verified</span>
        <span class="text-lg">✅</span>
      </div>
      <div class="text-2xl font-black text-teal-300 font-heading mt-2">
        {$officialsStore.filter(o => o.verificationStatus === 'VERIFIED').length}
      </div>
      <div class="text-[10px] text-teal-400/60 font-medium mt-0.5">Lolos screening panitia</div>
    </div>
  </div>

  <!-- Search & Filter Controls -->
  <div class="glass-card p-4 rounded-2xl border border-brand-500/20 flex flex-col md:flex-row gap-3 items-center justify-between">
    <!-- Search Input -->
    <div class="relative w-full md:w-80">
      <input 
        type="text" 
        bind:value={searchQuery}
        placeholder="Cari nama, NIK, tim, lisensi..." 
        class="w-full bg-navy-900/90 border border-brand-500/25 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder-teal-300/40 focus:outline-none focus:border-brand-400 font-medium"
      />
      <span class="absolute left-3 top-2.5 text-teal-300/50 text-xs">🔍</span>
    </div>

    <!-- Dropdown Filters -->
    <div class="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
      <!-- Team Filter -->
      <select 
        bind:value={selectedTeamFilter}
        class="bg-navy-900/90 border border-brand-500/25 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-400 font-semibold"
      >
        <option value="ALL">Semua Tim ({$teamsStore.length})</option>
        {#each $teamsStore as team}
          <option value={team.id}>{team.name} ({team.ageCategory})</option>
        {/each}
      </select>

      <!-- Role Filter -->
      <select 
        bind:value={selectedRoleFilter}
        class="bg-navy-900/90 border border-brand-500/25 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-400 font-semibold"
      >
        <option value="ALL">Semua Jabatan</option>
        <option value="HEAD_COACH">📋 Head Coach</option>
        <option value="MANAJER">👔 Manajer Tim</option>
        <option value="ASISTEN_PELATIH">⏱️ Asisten Pelatih</option>
        <option value="PELATIH_KIPER">🧤 Pelatih Kiper</option>
        <option value="PELATIH_FISIK">💪 Pelatih Fisik</option>
        <option value="MEDIS_FISIO">🩺 Medis / Fisio</option>
        <option value="KITMAN">👕 Kitman</option>
        <option value="MEDIA_OFFICER">📷 Media Officer</option>
      </select>

      <!-- Verification Status Filter -->
      <select 
        bind:value={selectedStatusFilter}
        class="bg-navy-900/90 border border-brand-500/25 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-400 font-semibold"
      >
        <option value="ALL">Semua Status</option>
        <option value="VERIFIED">✅ Verified</option>
        <option value="PENDING">⏳ Pending</option>
        <option value="REJECTED">❌ Rejected</option>
      </select>
    </div>
  </div>

  <!-- Officials Roster Table -->
  <div class="glass-panel rounded-3xl border border-brand-500/20 overflow-hidden shadow-xl">
    <div class="overflow-x-auto custom-scrollbar">
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-navy-900/80 border-b border-brand-500/20 text-[11px] uppercase tracking-wider text-teal-300/80 font-heading">
            <th class="py-3.5 px-4">Official & Foto</th>
            <th class="py-3.5 px-4">Tim & Akademi</th>
            <th class="py-3.5 px-4">Jabatan / Role</th>
            <th class="py-3.5 px-4">Lisensi / Sertifikasi</th>
            <th class="py-3.5 px-4">Kontak & NIK</th>
            <th class="py-3.5 px-4 text-center">Berkas Drive</th>
            <th class="py-3.5 px-4 text-center">Status</th>
            <th class="py-3.5 px-4 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-brand-500/10 text-slate-200">
          {#if filteredOfficials.length === 0}
            <tr>
              <td colspan="8" class="text-center py-12 text-teal-300/60">
                <div class="text-3xl mb-2">👔</div>
                <div class="font-bold text-sm text-white">Tidak ada data official ditemukan</div>
                <p class="text-xs mt-1">Gunakan tombol "Tambah Official" atau "Import Excel" untuk menambahkan staf tim.</p>
              </td>
            </tr>
          {:else}
            {#each filteredOfficials as off (off.id)}
              <tr class="hover:bg-brand-500/5 transition duration-150">
                <!-- Photo & Name -->
                <td class="py-3.5 px-4">
                  <div class="flex items-center space-x-3">
                    <div class="w-11 h-11 rounded-xl overflow-hidden border border-brand-400/30 bg-navy-950 shrink-0 shadow-md">
                      <img 
                        src={off.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'} 
                        alt={off.fullName} 
                        class="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <div class="font-bold text-white text-xs">{off.fullName}</div>
                      <div class="text-[10px] text-teal-300/60 font-mono">ID: {off.id.slice(0, 8)}</div>
                    </div>
                  </div>
                </td>

                <!-- Team & Academy -->
                <td class="py-3.5 px-4">
                  <div class="font-bold text-brand-300">{off.teamName || 'Tim Peserta'}</div>
                  <div class="text-[10px] text-teal-300/60">{off.academyName || 'Akademi'}</div>
                </td>

                <!-- Role -->
                <td class="py-3.5 px-4">
                  <span class="inline-block px-2.5 py-1 rounded-lg text-[10px] font-black border uppercase {getRoleBadgeColor(off.role)}">
                    {getRoleTitle(off.role)}
                  </span>
                </td>

                <!-- License -->
                <td class="py-3.5 px-4">
                  <div class="font-bold text-slate-100">{off.license || 'Non-Lisensi'}</div>
                  <div class="text-[10px] text-emerald-400/80 font-semibold">Tervalidasi</div>
                </td>

                <!-- Contact & NIK -->
                <td class="py-3.5 px-4">
                  {#if off.phone}
                    <div class="font-mono text-teal-300 flex items-center space-x-1">
                      <span>📱</span>
                      <span>{off.phone}</span>
                    </div>
                  {/if}
                  {#if off.identityNumber}
                    <div class="text-[10px] text-teal-300/50 font-mono">NIK: {off.identityNumber}</div>
                  {/if}
                </td>

                <!-- Drive Link -->
                <td class="py-3.5 px-4 text-center">
                  {#if off.documentDriveUrl}
                    <a 
                      href={off.documentDriveUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      class="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-brand-500/20 text-brand-300 hover:bg-brand-500/40 border border-brand-400/30 text-[10px] font-bold transition"
                      title="Buka Berkas Google Drive SK Official"
                    >
                      <span>📁</span>
                      <span>Buka SK ↗</span>
                    </a>
                  {:else}
                    <span class="text-teal-300/40 text-[10px] italic">Tidak ada</span>
                  {/if}
                </td>

                <!-- Status & Toggle -->
                <td class="py-3.5 px-4 text-center">
                  {#if off.verificationStatus === 'VERIFIED'}
                    <button 
                      on:click={() => toggleVerification(off, 'PENDING')}
                      class="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[10px] font-black hover:bg-emerald-500/30 transition"
                      title="Klik untuk ubah ke Pending"
                    >
                      ✓ VERIFIED
                    </button>
                  {:else if off.verificationStatus === 'REJECTED'}
                    <button 
                      on:click={() => toggleVerification(off, 'VERIFIED')}
                      class="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-400/40 text-[10px] font-black hover:bg-rose-500/30 transition"
                      title="Klik untuk sahkan"
                    >
                      ✕ REJECTED
                    </button>
                  {:else}
                    <button 
                      on:click={() => toggleVerification(off, 'VERIFIED')}
                      class="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[10px] font-black hover:bg-amber-500/30 transition"
                      title="Klik untuk sahkan"
                    >
                      ⏳ PENDING
                    </button>
                  {/if}
                </td>

                <!-- Action Buttons -->
                <td class="py-3.5 px-4 text-right">
                  <div class="flex items-center justify-end space-x-1.5">
                    <!-- ID Card Pass Button -->
                    <button 
                      on:click={() => selectedIdCardOfficial = off}
                      class="p-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 border border-amber-400/20 transition"
                      title="Cetak ID Card Pass Official"
                    >
                      🪪
                    </button>

                    <!-- Edit Button -->
                    <button 
                      on:click={() => selectedEditOfficial = off}
                      class="p-2 rounded-xl bg-brand-500/15 hover:bg-brand-500/30 text-brand-300 border border-brand-400/20 transition"
                      title="Edit Official"
                    >
                      ✏️
                    </button>

                    <!-- Delete Button -->
                    <button 
                      on:click={() => selectedDeleteOfficial = off}
                      class="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border border-rose-400/20 transition"
                      title="Hapus Official"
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

    <!-- Table Footer Summary -->
    <div class="p-4 bg-navy-900/60 border-t border-brand-500/15 flex flex-col sm:flex-row items-center justify-between text-xs text-teal-300/70 gap-2">
      <div>
        Menampilkan <span class="text-white font-bold">{filteredOfficials.length}</span> dari <span class="text-white font-bold">{$officialsStore.length}</span> official terdaftar
      </div>
      <div class="flex items-center space-x-2">
        <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
        <span class="text-[11px] font-medium">Data tersinkronisasi otomatis dengan server</span>
      </div>
    </div>
  </div>
</div>

<!-- MODALS -->

<!-- Single Create Modal -->
{#if showCreateModal}
  <CreateOfficialModal onClose={() => showCreateModal = false} />
{/if}

<!-- Edit Official Modal -->
{#if selectedEditOfficial}
  <EditOfficialModal official={selectedEditOfficial} onClose={() => selectedEditOfficial = null} />
{/if}

<!-- ID Pass Card Modal -->
{#if selectedIdCardOfficial}
  <OfficialIdCardModal official={selectedIdCardOfficial} onClose={() => selectedIdCardOfficial = null} />
{/if}

<!-- Import Official Excel Modal -->
{#if showImportModal}
  <ImportOfficialModal onClose={() => showImportModal = false} />
{/if}

<!-- Delete Confirmation Modal -->
{#if selectedDeleteOfficial}
  <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4">
    <div class="glass-panel max-w-md w-full rounded-3xl p-6 border border-rose-500/30 shadow-2xl space-y-4 text-slate-100">
      <div class="flex items-center space-x-3 text-rose-400">
        <span class="text-2xl">⚠️</span>
        <h3 class="text-base font-bold text-white">Hapus Official Tim?</h3>
      </div>
      <p class="text-xs text-slate-300">
        Apakah Anda yakin ingin menghapus data official <strong class="text-white">{selectedDeleteOfficial.fullName}</strong> ({selectedDeleteOfficial.role}) dari tim <strong class="text-amber-300">{selectedDeleteOfficial.teamName}</strong>? Tindakan ini tidak dapat dibatalkan.
      </p>
      <div class="flex justify-end space-x-3 pt-3">
        <button 
          on:click={() => selectedDeleteOfficial = null}
          class="px-4 py-2 rounded-xl text-xs font-bold bg-navy-900 text-teal-200/70 border border-brand-500/20 hover:text-white"
        >
          Batal
        </button>
        <button 
          on:click={confirmDeleteOfficial}
          disabled={isDeleting}
          class="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 disabled:opacity-50 flex items-center space-x-1.5"
        >
          {#if isDeleting}
            <span class="animate-spin">🌀</span>
            <span>Menghapus...</span>
          {:else}
            <span>🗑️ Ya, Hapus</span>
          {/if}
        </button>
      </div>
    </div>
  </div>
{/if}

<script lang="ts">
  import { onMount } from "svelte";
  import * as XLSX from "xlsx";
  import PlayerVerification from "$lib/components/admin/PlayerVerification.svelte";
  import PlayerIdCardModal from "$lib/components/admin/PlayerIdCardModal.svelte";
  import QrScannerModal from "$lib/components/admin/QrScannerModal.svelte";
  import CreatePlayerModal from "$lib/components/admin/CreatePlayerModal.svelte";
  import ImportPlayerModal from "$lib/components/admin/ImportPlayerModal.svelte";
  import EditPlayerModal from "$lib/components/admin/EditPlayerModal.svelte";
  import ViewPlayerModal from "$lib/components/admin/ViewPlayerModal.svelte";
  import DeletePlayerModal from "$lib/components/admin/DeletePlayerModal.svelte";
  import PlayerRadarModal from "$lib/components/PlayerRadarModal.svelte";
  import { playersStore, academiesStore, teamsStore } from "$lib/stores/futsal";
  import {
    fetchPlayers,
    fetchAcademies,
    fetchTeams,
    deduplicatePlayersApi,
    fetchPendingCompetitionRostersApi,
    verifyCompetitionRosterApi,
  } from "$lib/api";
  import type { Player, CompetitionRosterItem } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  let selectedViewPlayer: Player | null = null;
  let selectedEditPlayer: Player | null = null;
  let selectedDeletePlayer: Player | null = null;
  let selectedKtaPlayer: Player | null = null;
  let selectedRadarPlayer: Player | null = null;
  let showQrScanner = false;
  let showCreatePlayerModal = false;
  let showImportModal = false;
  let isDeduplicating = false;
  let deduplicateNotice = "";
  let tournamentRosters: CompetitionRosterItem[] = [];

  async function loadTournamentRosters() {
    tournamentRosters = await fetchPendingCompetitionRostersApi();
  }

  async function handleVerifyRoster(id: string, status: "APPROVED" | "REJECTED") {
    const res = await verifyCompetitionRosterApi(id, status);
    if (res.success) {
      await loadTournamentRosters();
    }
  }

  onMount(async () => {
    try {
      const [pls, acads, tms] = await Promise.all([
        fetchPlayers(),
        fetchAcademies(),
        fetchTeams(),
      ]);
      if (pls?.length) playersStore.set(pls);
      if (acads?.length) academiesStore.set(acads);
      if (tms?.length) teamsStore.set(tms);
      await loadTournamentRosters();
    } catch {
      // offline fallback
    }
  });

  async function handleDeduplicate() {
    isDeduplicating = true;
    deduplicateNotice = "";
    try {
      const res = await deduplicatePlayersApi();
      const fresh = await fetchPlayers();
      if (fresh?.length) playersStore.set(fresh);
      deduplicateNotice = `🧹 ${res.message || 'Data duplikat berhasil dibersihkan!'}`;
      setTimeout(() => deduplicateNotice = "", 4000);
    } catch (err) {
      // Local store deduplicate fallback
      playersStore.update(list => {
        const seen = new Set<string>();
        return list.filter(p => {
          const key = p.nisn && p.nisn.length > 3 ? p.nisn.trim() : (p.fullName.trim().toLowerCase() + "_" + p.teamId);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      });
      deduplicateNotice = "🧹 Duplikat berhasil dibersihkan secara lokal!";
      setTimeout(() => deduplicateNotice = "", 4000);
    } finally {
      isDeduplicating = false;
    }
  }

  function handleOpenView(player: Player) {
    selectedViewPlayer = player;
  }

  function handleOpenEdit(player: Player) {
    selectedEditPlayer = player;
  }

  function handleOpenDelete(player: Player) {
    selectedDeletePlayer = player;
  }

  function handleOpenKta(player: Player) {
    selectedKtaPlayer = player;
  }

  function handleOpenRadar(player: Player) {
    selectedRadarPlayer = player;
  }

  // Export all players to real Excel (.xlsx) file
  function exportPlayersToExcel() {
    const header = ["NAMA TIM / KLUB", "NAMA PEMAIN", "NISN/NIK", "TEMPAT LAHIR", "TANGGAL LAHIR", "STATUS MUTASI", "KLUB ASAL", "STATUS VERIFIKASI", "LINK FOTO (PAS FOTO ATLET)", "LINK GOOGLE DRIVE (BERKAS SCREENING)"];
    const rows = $playersStore.map(p => [
      p.teamName || p.academyName || "Tim Futsal",
      p.fullName,
      p.nisn || p.documentNisnUrl || "",
      p.birthPlace,
      p.birthDate,
      p.transferStatus || "HOMEGROWN",
      p.originClub || "-",
      p.verificationStatus,
      p.photoUrl || "",
      p.documentDriveUrl || ""
    ]);

    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
    ws["!cols"] = [
      { wch: 28 }, // NAMA TIM
      { wch: 26 }, // NAMA PEMAIN
      { wch: 18 }, // NISN/NIK
      { wch: 18 }, // TEMPAT LAHIR
      { wch: 16 }, // TANGGAL LAHIR
      { wch: 16 }, // STATUS MUTASI
      { wch: 24 }, // KLUB ASAL
      { wch: 20 }, // STATUS
      { wch: 45 }, // LINK FOTO
      { wch: 45 }, // LINK GOOGLE DRIVE
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Database Pemain AAFI");
    XLSX.writeFile(wb, `Database_Pemain_AAFI_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  // Download blank 7-column Excel template (Real Excel .xlsx format)
  function downloadTemplateExcel() {
    const data = [
      ["NAMA TIM", "NAMA PEMAIN", "NISN/NIK", "TEMPAT LAHIR", "TANGGAL LAHIR", "STATUS MUTASI (HOMEGROWN/TRANSFERRED/LOAN/FREE_AGENT)", "KLUB ASAL (JIKA TRANSFER)", "LINK FOTO (PAS FOTO ATLET)", "LINK GOOGLE DRIVE (BERKAS SCREENING)"],
      ["TPFA Futsal Academy U-16", "Fajar Pratama", "0081234567", "Paser", "2010-05-12", "HOMEGROWN", "", "https://images.unsplash.com/photo-1534528741775-53994a69daeb", "https://drive.google.com/drive/folders/contoh-folder-fajar"],
      ["Vamos Academy U-16", "Andi Saputra", "0089876543", "Paser", "2010-09-20", "TRANSFERRED", "Akademi Sebelumnya", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d", "https://drive.google.com/drive/folders/contoh-folder-andi"],
      ["RMA Group U-16", "Rian Hidayat", "0083344556", "Paser", "2010-11-08", "HOMEGROWN", "", "", "https://drive.google.com/drive/folders/contoh-folder-rian"],
    ];

    const ws = XLSX.utils.aoa_to_sheet(data);
    ws["!cols"] = [
      { wch: 28 }, // NAMA TIM
      { wch: 26 }, // NAMA PEMAIN
      { wch: 18 }, // NISN/NIK
      { wch: 18 }, // TEMPAT LAHIR
      { wch: 16 }, // TANGGAL LAHIR
      { wch: 24 }, // STATUS MUTASI
      { wch: 26 }, // KLUB ASAL
      { wch: 45 }, // LINK FOTO
      { wch: 45 }, // LINK GOOGLE DRIVE
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Import");
    XLSX.writeFile(wb, "Template_Import_Pemain_AAFI.xlsx");
  }
</script>

<div class="space-y-6">
  <!-- Top Header Toolbar (Clean 1-line Layout) -->
  <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-brand-500/15">
    <div class="flex items-center space-x-3">
      <div class="p-3 rounded-2xl bg-teal-500/15 border border-teal-400/30 text-teal-300 text-2xl font-bold shadow-md shrink-0">
        🏃
      </div>
      <div>
        <h2 class="text-xl font-bold text-white font-heading">Database Atlet & Screening Pemain</h2>
        <p class="text-xs text-teal-200/70">
          Pemeriksaan integritas dokumen identitas atlet (NISN Kemdikbud / NIK / Akte) & manajemen data liga
        </p>
      </div>
    </div>

    <!-- Sleek Single-Row Action Buttons -->
    <div class="flex flex-wrap items-center gap-2">
      <!-- Data Management Group: Add, Import, Export, Template -->
      <div class="flex items-center space-x-1.5 p-1 rounded-2xl bg-navy-900/90 border border-brand-500/20 shadow-sm">
        <button 
          on:click={() => showCreatePlayerModal = true}
          class="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-md transition flex items-center space-x-1.5"
          title="Tambah atlet baru secara manual"
        >
          <span>➕ Tambah Atlet</span>
        </button>

        <button 
          on:click={() => showImportModal = true}
          class="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold text-xs border border-emerald-500/30 transition flex items-center space-x-1"
          title="Buka tabel import spreadsheet (sesuai format Excel)"
        >
          <span>📊 Import Excel</span>
        </button>

        <button 
          on:click={exportPlayersToExcel}
          class="px-3 py-1.5 rounded-xl bg-navy-950 hover:bg-white/10 text-teal-200 font-bold text-xs border border-white/10 transition flex items-center space-x-1"
          title="Unduh seluruh data database pemain ke file Excel (.xlsx)"
        >
          <span>📤 Export Excel (.xlsx)</span>
        </button>

        <button 
          on:click={downloadTemplateExcel}
          class="px-2.5 py-1.5 rounded-xl bg-navy-950 hover:bg-white/10 text-teal-300/80 hover:text-teal-200 font-medium text-xs border border-white/10 transition flex items-center space-x-1"
          title="Unduh file template Excel kosong (.xlsx)"
        >
          <span>📥 Template Excel (.xlsx)</span>
        </button>

        <!-- Auto Deduplicate Button -->
        <button 
          on:click={handleDeduplicate}
          disabled={isDeduplicating}
          class="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 font-bold text-xs border border-purple-400/30 transition flex items-center space-x-1 shadow-sm"
          title="Bersihkan data atlet duplikat dan gabungkan ke satu data resmi"
        >
          {#if isDeduplicating}
            <span class="animate-spin text-xs">⏳</span>
            <span>Membersihkan...</span>
          {:else}
            <span>🧹 Bersihkan Duplikat</span>
          {/if}
        </button>
      </div>

      <!-- Utilities Group: Scan QR, Cetak KTA, Radar -->
      <div class="flex items-center space-x-1.5 p-1 rounded-2xl bg-navy-900/90 border border-brand-500/20 shadow-sm">
        <button 
          on:click={() => showQrScanner = true}
          class="px-3 py-1.5 rounded-xl bg-navy-950 hover:bg-brand-500/20 text-brand-300 font-bold text-xs border border-brand-500/20 transition flex items-center space-x-1"
          title="Scan QR Code kartu atlet untuk screening wasit"
        >
          <span>📷 Scan QR</span>
        </button>

        <button 
          on:click={() => selectedKtaPlayer = $playersStore[0]}
          class="px-3 py-1.5 rounded-xl bg-navy-950 hover:bg-brand-500/20 text-teal-300 font-bold text-xs border border-teal-500/20 transition flex items-center space-x-1"
          title="Preview & Cetak KTA Digital"
        >
          <span>🪪 Cetak KTA</span>
        </button>

        <button 
          on:click={() => selectedRadarPlayer = $playersStore[0]}
          class="px-3 py-1.5 rounded-xl bg-navy-950 hover:bg-brand-500/20 text-teal-300 font-bold text-xs border border-teal-500/20 transition flex items-center space-x-1"
          title="Buka analitik radar skill atlet"
        >
          <span>📈 Radar</span>
        </button>
      </div>
    </div>
  </div>

  {#if deduplicateNotice}
    <div class="p-3.5 rounded-2xl bg-purple-500/20 border border-purple-400/40 text-purple-200 text-xs font-bold flex items-center justify-between shadow-lg">
      <div class="flex items-center space-x-2">
        <span>✨</span>
        <span>{deduplicateNotice}</span>
      </div>
      <button on:click={() => deduplicateNotice = ""} class="text-purple-300 hover:text-white font-bold text-xs">✕</button>
    </div>
  {/if}

  <!-- Player Verification Table with View/Edit/Delete actions -->
  <PlayerVerification 
    players={$playersStore}
    onView={handleOpenView}
    onEdit={handleOpenEdit}
    onDelete={handleOpenDelete}
    onKta={handleOpenKta}
    onRadar={handleOpenRadar}
  />

  <!-- Verifikasi Roster Turnamen Sekolah / Multi-Tim -->
  {#if tournamentRosters.length > 0}
    <div class="glass-panel rounded-3xl p-5 border border-brand-500/20 space-y-3">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-sm font-black text-white font-heading">Verifikasi Roster Turnamen Sekolah / Multi-Tim</h3>
          <p class="text-[11px] text-teal-200/70">Persetujuan pemain per turnamen (riwayat SD → SMP → SMA tanpa menduplikasi profil).</p>
        </div>
        <button type="button" on:click={loadTournamentRosters} class="px-3 py-1 rounded-lg bg-navy-900 border border-brand-500/20 text-[11px] text-teal-200 font-bold">
          Muat Ulang
        </button>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="text-[10px] uppercase text-teal-300/70 border-b border-brand-500/15">
            <tr>
              <th class="py-2 pr-3">Pemain</th>
              <th class="py-2 pr-3">Turnamen</th>
              <th class="py-2 pr-3">Tim / Sekolah</th>
              <th class="py-2 pr-3">Jenjang</th>
              <th class="py-2 pr-3">Status</th>
              <th class="py-2 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-brand-500/10">
            {#each tournamentRosters as r (r.id)}
              <tr>
                <td class="py-2.5 pr-3">
                  <div class="font-bold text-white">{r.playerName}</div>
                  <div class="text-[10px] text-teal-300/60 font-mono">#{r.jerseyNumber} {r.playerNisn ? `• ${r.playerNisn}` : ""}</div>
                </td>
                <td class="py-2.5 pr-3 text-teal-100">{r.competitionTitle}</td>
                <td class="py-2.5 pr-3 text-teal-100">{r.schoolName || r.teamName}</td>
                <td class="py-2.5 pr-3 font-mono text-amber-300">{r.schoolLevel || "-"}</td>
                <td class="py-2.5 pr-3">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border {r.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : r.status === 'REJECTED' ? 'bg-rose-500/20 text-rose-300 border-rose-500/30' : 'bg-amber-500/20 text-amber-300 border-amber-500/30'}">
                    {r.status}
                  </span>
                </td>
                <td class="py-2.5 text-right space-x-1.5">
                  {#if r.supportingDocUrl}
                    <a href={r.supportingDocUrl} target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded-lg bg-navy-900 border border-brand-500/20 text-brand-300 font-bold">Bukti</a>
                  {/if}
                  <button type="button" on:click={() => handleVerifyRoster(r.id, "APPROVED")} class="px-2 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold">Setujui</button>
                  <button type="button" on:click={() => handleVerifyRoster(r.id, "REJECTED")} class="px-2 py-1 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-300 font-bold">Tolak</button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  {/if}

  <!-- Import Spreadsheet Modal (Image 2) -->
  {#if showImportModal}
    <ImportPlayerModal onClose={() => showImportModal = false} />
  {/if}

  <!-- Create Player Modal -->
  {#if showCreatePlayerModal}
    <CreatePlayerModal onClose={() => showCreatePlayerModal = false} />
  {/if}

  <!-- View Player Details Modal -->
  {#if selectedViewPlayer}
    <ViewPlayerModal 
      player={selectedViewPlayer} 
      onClose={() => selectedViewPlayer = null}
      onEdit={handleOpenEdit}
      onDelete={handleOpenDelete}
      onOpenKta={handleOpenKta}
      onOpenRadar={handleOpenRadar}
    />
  {/if}

  <!-- Edit Player Modal -->
  {#if selectedEditPlayer}
    <EditPlayerModal 
      player={selectedEditPlayer} 
      onClose={() => selectedEditPlayer = null} 
    />
  {/if}

  <!-- Delete Player Modal -->
  {#if selectedDeletePlayer}
    <DeletePlayerModal 
      player={selectedDeletePlayer} 
      onClose={() => selectedDeletePlayer = null} 
    />
  {/if}

  <!-- Radar Modal -->
  {#if selectedRadarPlayer}
    <PlayerRadarModal player={selectedRadarPlayer} onClose={() => selectedRadarPlayer = null} />
  {/if}

  <!-- KTA Card Modal -->
  {#if selectedKtaPlayer}
    <PlayerIdCardModal player={selectedKtaPlayer} onClose={() => selectedKtaPlayer = null} />
  {/if}

  <!-- QR Screening Scanner Modal -->
  {#if showQrScanner}
    <QrScannerModal players={$playersStore} onClose={() => showQrScanner = false} />
  {/if}
</div>

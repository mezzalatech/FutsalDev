<script lang="ts">
  import MatchManager from "$lib/components/admin/MatchManager.svelte";
  import MatchReportModal from "$lib/components/admin/MatchReportModal.svelte";
  import QrScannerModal from "$lib/components/admin/QrScannerModal.svelte";
  import CreateMatchModal from "$lib/components/admin/CreateMatchModal.svelte";
  import { matchesStore, playersStore } from "$lib/stores/futsal";
  import type { Match } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  let selectedReportMatch: Match | null = null;
  let showQrScanner = false;
  let showCreateMatchModal = false;
</script>

<div class="space-y-6">
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <h2 class="text-xl font-bold text-white font-heading">Jadwal & Live Score Operator</h2>
      <p class="text-xs text-teal-200/60">Pencatatan real-time untuk operator di lapangan, wasit meja, dan cetak berita acara</p>
    </div>
    <div class="flex flex-wrap gap-2">
      <!-- Create Match Button -->
      <button 
        on:click={() => showCreateMatchModal = true}
        class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
      >
        <span>➕ Buat Jadwal Baru</span>
      </button>

      <!-- QR Scanner Screening button -->
      <button 
        on:click={() => showQrScanner = true}
        class="px-4 py-2 rounded-xl bg-navy-900 hover:bg-brand-500/20 text-brand-300 font-bold text-xs border border-brand-500/30 transition flex items-center space-x-1.5 shadow-md"
      >
        <span>📷 Scan QR Wasit</span>
      </button>

      <!-- Print Match Report / DSP button -->
      <button 
        on:click={() => selectedReportMatch = $matchesStore[0]}
        class="px-4 py-2 rounded-xl bg-navy-900/80 hover:bg-navy-800 text-teal-300 border border-teal-500/30 font-bold text-xs shadow-md transition flex items-center space-x-1.5"
      >
        <span>📄 Cetak DSP (A4)</span>
      </button>
    </div>
  </div>

  <MatchManager matches={$matchesStore} />

  <!-- Create Match Modal -->
  {#if showCreateMatchModal}
    <CreateMatchModal onClose={() => showCreateMatchModal = false} />
  {/if}

  <!-- Match Report Modal -->
  {#if selectedReportMatch}
    <MatchReportModal match={selectedReportMatch} onClose={() => selectedReportMatch = null} />
  {/if}

  <!-- QR Screening Scanner Modal -->
  {#if showQrScanner}
    <QrScannerModal players={$playersStore} onClose={() => showQrScanner = false} />
  {/if}
</div>

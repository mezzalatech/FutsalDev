<script lang="ts">
  import type { Player } from "../../types";
  export let players: Player[] = [];
  export let onClose: () => void = () => {};

  let scannedCode = "";
  let scanResult: Player | null = null;
  let notFound = false;

  function handleScan(idToTest?: string) {
    const code = idToTest || scannedCode.trim().toLowerCase();
    const found = players.find(p => p.id.toLowerCase() === code || p.fullName.toLowerCase().includes(code));
    if (found) {
      scanResult = found;
      notFound = false;
    } else {
      scanResult = null;
      notFound = true;
    }
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4">
  <div class="glass-panel max-w-lg w-full rounded-3xl p-6 sm:p-8 border border-brand-500/30 shadow-2xl space-y-6 text-slate-100">
    
    <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
      <div>
        <h3 class="text-base font-bold text-white font-heading">Screening Fisik Atlet (QR Scanner)</h3>
        <p class="text-xs text-teal-200/60">Pemeriksaan Keabsahan Identitas di Meja Wasit</p>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold text-sm">✕</button>
    </div>

    <!-- Scanner Viewfinder Box -->
    <div class="relative bg-navy-950 rounded-2xl p-6 border border-brand-500/20 text-center space-y-4">
      <div class="w-44 h-44 mx-auto border-2 border-dashed border-brand-400 rounded-2xl relative flex items-center justify-center p-4 bg-brand-500/5">
        <div class="absolute inset-x-2 top-2 h-0.5 bg-brand-400 animate-bounce shadow-md shadow-brand-400"></div>
        <div class="text-[11px] text-teal-300/70 font-semibold">
          Arahkan Kamera ke QR Code KTA Atlet
        </div>
      </div>

      <!-- Quick Scan buttons for testing -->
      <div class="space-y-2">
        <span class="text-[10px] text-teal-300/60 uppercase tracking-wider block">Uji Coba Scan Cepat:</span>
        <div class="flex flex-wrap gap-2 justify-center">
          {#each players.slice(0, 3) as p}
            <button 
              on:click={() => handleScan(p.id)}
              class="px-2.5 py-1 rounded-lg bg-navy-900 border border-brand-500/20 text-[10px] text-brand-300 hover:bg-brand-500/20 font-mono transition"
            >
              Scan {p.nickname || p.fullName}
            </button>
          {/each}
        </div>
      </div>
    </div>

    <!-- Scan Results Display -->
    {#if scanResult}
      <div class="p-4 rounded-2xl bg-brand-500/15 border border-brand-400/40 space-y-3">
        <div class="flex items-center space-x-3">
          <img src={scanResult.photoUrl} alt={scanResult.fullName} class="w-12 h-12 rounded-xl object-cover border border-brand-400 shadow-md" />
          <div>
            <div class="text-sm font-black text-white">{scanResult.fullName}</div>
            <div class="text-xs text-brand-300">{scanResult.teamName || 'Vamos U-16'} • #{scanResult.jerseyNumber}</div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-brand-500/20">
          <div><span class="text-teal-300/60">Tgl Lahir:</span> <strong class="text-white">{scanResult.birthDate}</strong></div>
          <div><span class="text-teal-300/60">Posisi:</span> <strong class="text-brand-300">{scanResult.position}</strong></div>
        </div>

        <div class="p-2 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold text-center">
          ✓ STATUS: SAH & LAYAK TANDING (ELIGIBLE)
        </div>
      </div>
    {:else if notFound}
      <div class="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs text-center font-bold">
        ✕ ID Atlet Tidak Terdaftar / Tidak Valid
      </div>
    {/if}

    <div class="flex justify-end pt-2">
      <button on:click={onClose} class="px-5 py-2.5 rounded-xl text-xs font-bold bg-navy-900 text-teal-200/70 border border-brand-500/20">
        Selesai
      </button>
    </div>

  </div>
</div>

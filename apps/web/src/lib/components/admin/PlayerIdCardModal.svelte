<script lang="ts">
  import type { Player } from "../../types";
  import { validatePlayerAge } from "../../age-validator";
  import { teamsStore } from "../../stores/futsal";

  export let player: Player | null = null;
  export let onClose: () => void = () => {};

  function handlePrint() {
    window.print();
  }

  $: team = player ? $teamsStore.find(t => t.id === player.teamId) : null;
  $: targetCategory = team?.ageCategory || "U16";
  $: ageValidation = player ? validatePlayerAge(player.birthDate, targetCategory) : null;
</script>

{#if player}
  <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
    <div class="glass-panel max-w-lg w-full rounded-3xl p-6 sm:p-8 border border-brand-500/30 shadow-2xl space-y-6 text-slate-100">
      
      <!-- Modal Header -->
      <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
        <div>
          <h3 class="text-base font-bold text-white font-heading">KTA Digital Atlet AAFI</h3>
          <p class="text-xs text-teal-200/60">Kartu Tanda Anggota Resmi Pembinaan Futsal Usia Dini</p>
        </div>
        <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold text-sm">✕</button>
      </div>

      <!-- THE ID CARD GRAPHIC (Ready to Print/Display) -->
      <div id="printable-kta-card" class="relative rounded-3xl p-6 bg-gradient-to-br from-navy-900 via-navy-850 to-navy-950 border-2 border-brand-400 shadow-2xl overflow-hidden">
        
        <!-- Background Hologram Watermark Pattern -->
        <div class="absolute inset-0 opacity-10 bg-[radial-gradient(#00CED1_2px,transparent_2px)] [background-size:16px_16px]"></div>
        <div class="absolute -right-10 -bottom-10 w-44 h-44 bg-brand-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <!-- Card Header: Logo & Title -->
        <div class="flex justify-between items-center pb-4 border-b border-brand-500/20 relative z-10">
          <div class="flex items-center space-x-2.5">
            <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-700 to-brand-300 flex items-center justify-center font-black text-navy-950 text-base shadow-md">
              AAFI
            </div>
            <div>
              <div class="text-xs font-black tracking-wider text-white font-heading">AAFI NASIONAL</div>
              <div class="text-[9px] uppercase tracking-widest text-brand-300 font-semibold">Official Athlete Pass</div>
            </div>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-brand-500/20 text-brand-300 font-black text-[10px] uppercase border border-brand-400/40">
            MUSIM 2026
          </span>
        </div>

        <!-- Card Body: Photo & Athlete Profile -->
        <div class="grid grid-cols-12 gap-4 py-5 items-center relative z-10">
          <!-- Athlete Photo -->
          <div class="col-span-5 text-center">
            <div class="relative w-28 h-28 mx-auto rounded-2xl overflow-hidden border-2 border-brand-400 shadow-xl shadow-brand-500/20 bg-navy-950">
              <img src={player.photoUrl} alt={player.fullName} class="w-full h-full object-cover" />
              <div class="absolute bottom-0 inset-x-0 bg-navy-950/90 py-0.5 text-[9px] font-bold text-brand-300 uppercase">
                #{player.jerseyNumber} • {player.position}
              </div>
            </div>
          </div>

          <!-- Info Details -->
          <div class="col-span-7 space-y-1.5 text-left">
            <div>
              <div class="text-[9px] uppercase text-teal-300/60 font-semibold">Nama Lengkap:</div>
              <div class="text-sm font-black text-white font-heading leading-tight truncate">{player.fullName}</div>
            </div>

            <div>
              <div class="text-[9px] uppercase text-teal-300/60 font-semibold">Akademi / Tim:</div>
              <div class="text-xs font-bold text-brand-300 truncate">{player.teamName || 'Tim Peserta AAFI'}</div>
            </div>

            <div class="grid grid-cols-2 gap-2 pt-1">
              <div>
                <div class="text-[8px] uppercase text-teal-300/60">Tgl Lahir / Usia:</div>
                <div class="text-[11px] font-bold text-white font-mono">{player.birthDate} ({ageValidation?.age || 16} Thn)</div>
              </div>
              <div>
                <div class="text-[8px] uppercase text-teal-300/60">Kategori Tim:</div>
                <div class="text-[11px] font-black text-brand-400">{targetCategory}</div>
              </div>
            </div>

            {#if ageValidation?.isPlayingUp}
              <div class="pt-1">
                <span class="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-bold text-emerald-300">
                  <span>🚀 Naik Kategori ({ageValidation.naturalCategory} ➔ {targetCategory})</span>
                </span>
              </div>
            {/if}
          </div>
        </div>

        <!-- Card Footer: Verification Badge & QR Code Stamp -->
        <div class="pt-3 border-t border-brand-500/20 flex justify-between items-center relative z-10 text-[10px]">
          <div>
            <span class="text-emerald-400 font-bold flex items-center space-x-1">
              <span>✓ TERVERIFIKASI RESMI</span>
            </span>
            <div class="text-[8px] text-teal-300/50 font-mono">ID: {player.id.toUpperCase()}</div>
          </div>

          <!-- QR Code Stamp Graphic -->
          <div class="flex items-center space-x-2 bg-navy-950/80 p-1.5 rounded-xl border border-brand-500/30">
            <div class="w-7 h-7 bg-white rounded p-0.5 flex flex-col justify-between items-center">
              <div class="grid grid-cols-3 gap-0.5 w-full h-full">
                <div class="bg-navy-950"></div><div class="bg-navy-950"></div><div class="bg-white"></div>
                <div class="bg-white"></div><div class="bg-navy-950"></div><div class="bg-navy-950"></div>
                <div class="bg-navy-950"></div><div class="bg-white"></div><div class="bg-navy-950"></div>
              </div>
            </div>
            <span class="text-[8px] text-brand-300 font-mono font-bold">QR VALID</span>
          </div>
        </div>

      </div>

      <!-- Action Buttons -->
      <div class="flex justify-end space-x-3 pt-2">
        <button on:click={onClose} class="px-4 py-2.5 rounded-xl text-xs font-bold bg-navy-900 text-teal-200/70 border border-brand-500/20">
          Tutup
        </button>
        <button on:click={handlePrint} class="px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 text-navy-950 shadow-xl shadow-brand-500/30 hover:from-brand-500 hover:to-brand-300 transition flex items-center space-x-2">
          <span>🖨️ Cetak / Download KTA</span>
        </button>
      </div>

    </div>
  </div>
{/if}

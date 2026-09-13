<script lang="ts">
  import type { TeamOfficial } from "../../types";
  import { coachLicensesStore } from "$lib/stores/futsal";

  export let official: TeamOfficial | null = null;
  export let onClose: () => void = () => {};

  function handlePrint() {
    window.print();
  }

  function getRoleTitle(role: string): string {
    const roles: Record<string, string> = {
      MANAJER: "MANAJER TIM",
      HEAD_COACH: "PELATIH KEPALA (HEAD COACH)",
      ASISTEN_PELATIH: "ASISTEN PELATIH",
      PELATIH_KIPER: "PELATIH KIPER",
      PELATIH_FISIK: "PELATIH FISIK",
      MEDIS_FISIO: "MEDIS & FISIOTERAPIS",
      KITMAN: "KITMAN / PERLENGKAPAN",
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
</script>

{#if official}
  <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
    <div class="glass-panel max-w-lg w-full rounded-3xl p-6 sm:p-8 border border-brand-500/30 shadow-2xl space-y-6 text-slate-100">
      
      <!-- Modal Header -->
      <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
        <div>
          <h3 class="text-base font-bold text-white font-heading">ID Pass Official & Staf Tim</h3>
          <p class="text-xs text-teal-200/60">Kartu Akreditasi & Tanda Akses Bench Pertandingan Resmi AAFI</p>
        </div>
        <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold text-sm">✕</button>
      </div>

      <!-- THE ID CARD GRAPHIC (Ready to Print/Display) -->
      <div id="printable-official-card" class="relative rounded-3xl p-6 bg-gradient-to-br from-navy-900 via-navy-850 to-navy-950 border-2 border-amber-400 shadow-2xl overflow-hidden">
        
        <!-- Background Hologram Watermark Pattern -->
        <div class="absolute inset-0 opacity-10 bg-[radial-gradient(#F59E0B_2px,transparent_2px)] [background-size:16px_16px]"></div>
        <div class="absolute -right-10 -bottom-10 w-44 h-44 bg-amber-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <!-- Card Header: Logo & Title -->
        <div class="flex justify-between items-center pb-4 border-b border-amber-500/20 relative z-10">
          <div class="flex items-center space-x-2.5">
            <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-600 via-amber-500 to-amber-300 flex items-center justify-center font-black text-navy-950 text-base shadow-md">
              👔
            </div>
            <div>
              <div class="text-xs font-black tracking-wider text-white font-heading">AAFI OFFICIAL PASS</div>
              <div class="text-[9px] uppercase tracking-widest text-amber-300 font-semibold">Official Team Technical Area Pass</div>
            </div>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 font-black text-[10px] uppercase border border-amber-400/40">
            MUSIM 2026
          </span>
        </div>

        <!-- Card Body: Photo & Official Profile -->
        <div class="grid grid-cols-12 gap-4 py-5 items-center relative z-10">
          <!-- Official Photo -->
          <div class="col-span-5 text-center">
            <div class="relative w-28 h-28 mx-auto rounded-2xl overflow-hidden border-2 border-amber-400 shadow-xl shadow-amber-500/20 bg-navy-950">
              <img 
                src={official.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400'} 
                alt={official.fullName} 
                class="w-full h-full object-cover" 
              />
              <div class="absolute bottom-0 inset-x-0 bg-navy-950/90 py-0.5 text-[8px] font-black text-amber-300 uppercase truncate px-1">
                {official.role}
              </div>
            </div>
          </div>

          <!-- Info Details -->
          <div class="col-span-7 space-y-1.5 text-left">
            <div>
              <div class="text-[9px] uppercase text-teal-300/60 font-semibold">Nama Lengkap:</div>
              <div class="text-sm font-black text-white font-heading leading-tight truncate">{official.fullName}</div>
            </div>

            <div>
              <div class="text-[9px] uppercase text-teal-300/60 font-semibold">Jabatan / Role:</div>
              <span class="inline-block px-2 py-0.5 mt-0.5 rounded text-[10px] font-black border uppercase {getRoleBadgeColor(official.role)}">
                {getRoleTitle(official.role)}
              </span>
            </div>

            <div>
              <div class="text-[9px] uppercase text-teal-300/60 font-semibold">Akademi / Tim:</div>
              <div class="text-xs font-bold text-amber-300 truncate">{official.teamName || 'Tim Peserta AAFI'}</div>
            </div>

            <div class="grid grid-cols-2 gap-2 pt-1">
              <div>
                <div class="text-[8px] uppercase text-teal-300/60">Lisensi:</div>
                <div class="text-[11px] font-bold text-white font-mono truncate">{official.license || 'Non-Lisensi'}</div>
              </div>
              <div>
                <div class="text-[8px] uppercase text-teal-300/60">Status Akses:</div>
                <div class="text-[11px] font-black text-emerald-400">BENCH RESMI</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Card Footer: Verification Badge & QR Code Stamp -->
        <div class="pt-3 border-t border-amber-500/20 flex justify-between items-center relative z-10 text-[10px]">
          <div>
            <span class="text-emerald-400 font-bold flex items-center space-x-1">
              <span>✓ TERVERIFIKASI PANITIA</span>
            </span>
            <div class="text-[8px] text-teal-300/50 font-mono">ID: {official.id.toUpperCase()}</div>
          </div>

          <!-- QR Code Stamp Graphic -->
          <div class="flex items-center space-x-2 bg-navy-950/80 p-1.5 rounded-xl border border-amber-500/30">
            <div class="w-7 h-7 bg-white rounded p-0.5 flex flex-col justify-between items-center">
              <div class="grid grid-cols-3 gap-0.5 w-full h-full">
                <div class="bg-navy-950"></div><div class="bg-amber-600"></div><div class="bg-navy-950"></div>
                <div class="bg-navy-950"></div><div class="bg-white"></div><div class="bg-navy-950"></div>
                <div class="bg-white"></div><div class="bg-navy-950"></div><div class="bg-navy-950"></div>
              </div>
            </div>
            <span class="text-[8px] text-amber-300 font-mono font-bold">AKSES VALID</span>
          </div>
        </div>

      </div>

      <!-- Action Buttons -->
      <div class="flex justify-end space-x-3 pt-2">
        <button on:click={onClose} class="px-4 py-2.5 rounded-xl text-xs font-bold bg-navy-900 text-teal-200/70 border border-brand-500/20">
          Tutup
        </button>
        <button on:click={handlePrint} class="px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-amber-600 via-amber-500 to-amber-400 text-navy-950 shadow-xl shadow-amber-500/30 hover:from-amber-500 hover:to-amber-300 transition flex items-center space-x-2">
          <span>🖨️ Cetak / Download Pass Official</span>
        </button>
      </div>

    </div>
  </div>
{/if}

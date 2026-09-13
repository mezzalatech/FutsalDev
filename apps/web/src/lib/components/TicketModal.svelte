<script lang="ts">
  import type { Match } from "../types";

  export let match: Match;
  export let isOpen = false;
  export let onClose: () => void;

  let ticketHolder = "Ahmad Fajar Pratama";
  let ticketTier: "TRIBUN_BARAT" | "TRIBUN_TIMUR" | "VIP_RING_1" = "VIP_RING_1";
  let qrSeed = `AAFI-TICKET-${match.id}-${Math.floor(Math.random() * 899999 + 100000)}`;

  function handlePrintTicket() {
    window.print();
  }
</script>

{#if isOpen}
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-md">
    <div class="glass-panel max-w-md w-full rounded-3xl border-2 border-brand-400 p-6 space-y-5 shadow-2xl relative bg-gradient-to-b from-navy-900 to-navy-950 print:bg-white print:text-black print:p-0 print:border-none">
      
      <!-- Modal Header (Hidden on print) -->
      <div class="print:hidden flex justify-between items-center pb-3 border-b border-brand-500/15">
        <div class="flex items-center space-x-2">
          <span class="text-xl text-brand-300">🎟️</span>
          <div>
            <h3 class="text-sm font-bold text-white font-heading">E-Ticket & QR Gate Pass Resmi</h3>
            <p class="text-[10px] text-teal-200/60">Akses masuk venue pertandingan liga futsal</p>
          </div>
        </div>
        <button on:click={onClose} class="text-teal-200/60 hover:text-white text-sm">✕</button>
      </div>

      <!-- Ticket Card Mockup -->
      <div class="rounded-2xl border-2 border-brand-400/50 bg-navy-950 print:bg-slate-100 p-5 space-y-4 shadow-xl relative overflow-hidden">
        <!-- Ticket Header -->
        <div class="flex justify-between items-start border-b border-dashed border-brand-500/30 pb-3">
          <div>
            <span class="text-[9px] font-black uppercase tracking-widest text-brand-400 block">TIKET PERTANDINGAN RESMI</span>
            <h4 class="text-xs font-bold text-white print:text-black font-heading">{match.competitionTitle}</h4>
          </div>
          <span class="px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 print:text-black text-[9px] font-black uppercase border border-brand-400/40">
            {ticketTier.replace('_', ' ')}
          </span>
        </div>

        <!-- Match Info -->
        <div class="text-center space-y-1.5 py-1">
          <div class="text-sm font-black text-white print:text-black font-heading flex justify-center items-center space-x-2">
            <span>{match.homeTeam.name}</span>
            <span class="text-brand-300 font-mono text-xs">VS</span>
            <span>{match.awayTeam.name}</span>
          </div>
          <div class="text-[11px] text-teal-200 print:text-slate-700">📍 {match.venue}</div>
          <div class="text-[10px] text-teal-300/60 print:text-slate-500 font-mono">📅 {match.matchDate}</div>
        </div>

        <!-- QR Code Gate Pass -->
        <div class="p-3 bg-white rounded-xl flex items-center justify-between shadow-inner">
          <img 
            src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data={encodeURIComponent(qrSeed)}" 
            alt="Ticket QR Code" 
            class="w-20 h-20 rounded-lg"
          />
          <div class="text-right space-y-1 text-navy-950 font-mono">
            <div class="text-[10px] font-black uppercase text-teal-900">GATE 1 • SECTION A</div>
            <div class="text-[11px] font-bold text-slate-800">Nama: {ticketHolder}</div>
            <div class="text-[9px] text-slate-500 font-mono">{qrSeed}</div>
            <span class="inline-block px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[8px] font-bold">VERIFIED TICKET</span>
          </div>
        </div>
      </div>

      <!-- Actions (Hidden on print) -->
      <div class="print:hidden flex space-x-2 text-xs">
        <button 
          on:click={onClose}
          class="w-1/3 py-2.5 rounded-xl bg-navy-900 text-teal-200 font-bold border border-brand-500/20"
        >
          Tutup
        </button>
        <button 
          on:click={handlePrintTicket}
          class="w-2/3 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25 flex items-center justify-center space-x-1.5"
        >
          <span>📥 Cetak / Unduh E-Ticket (PDF)</span>
        </button>
      </div>

    </div>
  </div>
{/if}

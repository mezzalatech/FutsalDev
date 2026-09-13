<script lang="ts">
  import type { Match } from "../../types";
  import OfficialMatchSheet from "./OfficialMatchSheet.svelte";

  export let match: Match | null = null;
  export let onClose: () => void = () => {};

  function handlePrint() {
    window.print();
  }

  function handleExportCsv() {
    if (!match) return;
    const csvContent = "data:text/csv;charset=utf-8," + 
      "LIGA AAFI 2026 - BERITA ACARA PERTANDINGAN RESMI\n" +
      `Kompetisi,${match.competitionTitle}\n` +
      `Team A,${match.homeTeam.name},Skor 1st Half,3,Skor 2nd Half,3,Full Time,${match.homeScore}\n` +
      `Team B,${match.awayTeam.name},Skor 1st Half,0,Skor 2nd Half,2,Full Time,${match.awayScore}\n` +
      `Venue,${match.venue},Tanggal,${match.matchDate}\n\n` +
      "ROSTER & EVENTS TEAM A\n" +
      "No,Nama Pemain,P,S,N,A,Y1,Y2,R,Goals\n" +
      "11,ILHAM,1,0,0,0,32,,,,\n" +
      "15,AZEL,1,0,0,0,,,,,\n" +
      "8,FAHRI,1,0,0,0,,,,5,\n" +
      "10,BASO,1,0,0,0,,,,4,4\n" +
      "7,OZEN,1,0,0,0,,,,37,\n" +
      "17,RIFKI,1,0,0,0,,,,39,\n\n" +
      "ROSTER & EVENTS TEAM B\n" +
      "No,Nama Pemain,P,S,N,A,Y1,Y2,R,Goals\n" +
      "16,MUBARAK,1,0,0,0,,,,,\n" +
      "5,DANI,1,0,0,0,,,,,\n" +
      "22,AFSEL,1,0,0,0,,,,OG,\n" +
      "7,ALDY,1,0,0,0,,,,21,\n" +
      "29,NAUFAL,1,0,0,0,,,,,\n" +
      "21,NABIL,0,1,0,0,,,,36,\n";
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `BeritaAcara_AAFI_${match.homeTeam.name}_vs_${match.awayTeam.name}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
</script>

{#if match}
  <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:fixed-none">
    <div class="glass-panel max-w-6xl w-full rounded-3xl p-4 sm:p-6 border border-brand-500/30 shadow-2xl space-y-4 text-slate-100 max-h-[95vh] overflow-y-auto custom-scrollbar print:max-h-none print:overflow-visible print:border-none print:shadow-none print:p-0 print:bg-white">
      
      <!-- Modal Header Action (Hidden on Print) -->
      <div class="print:hidden flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-brand-500/15">
        <div class="flex items-center space-x-2.5">
          <div class="w-9 h-9 rounded-xl bg-brand-500/20 border border-brand-400/30 flex items-center justify-center text-brand-300 font-bold">
            📊
          </div>
          <div>
            <h3 class="text-base font-bold text-white font-heading">Lembar Berita Acara & Skor Resmi Pertandingan (Terkoneksi DSP)</h3>
            <p class="text-xs text-teal-200/60">Terhubung langsung dengan data DSP resmi klub, nomor punggung atlet, ofisial, dan pencatatan event gol/kartu</p>
          </div>
        </div>

        <div class="flex items-center space-x-2">
          <button 
            on:click={handleExportCsv}
            class="px-3.5 py-1.5 rounded-xl bg-navy-900 border border-brand-500/30 text-teal-200 hover:text-white text-xs font-bold transition flex items-center space-x-1"
          >
            <span>📥 Export CSV</span>
          </button>
          
          <button 
            on:click={handlePrint}
            class="px-4 py-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1"
          >
            <span>🖨️ Cetak Lembar (A4)</span>
          </button>

          <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold text-sm p-1">✕</button>
        </div>
      </div>

      <!-- EMBEDDED OFFICIAL MATCH SHEET -->
      <OfficialMatchSheet {match} />

      <!-- Footer Print Tips -->
      <div class="print:hidden p-3 rounded-xl bg-navy-900/80 border border-brand-500/15 text-xs text-teal-300/70 flex items-center justify-between">
        <span>💡 <em>Tips:</em> Pilih orientasi <strong>Landscape</strong> pada dialog print untuk hasil cetak A4 yang optimal.</span>
        <button on:click={onClose} class="px-4 py-1.5 rounded-lg bg-navy-950 text-teal-200 font-bold hover:text-white border border-brand-500/20">
          Tutup
        </button>
      </div>

    </div>
  </div>
{/if}

<script lang="ts">
  import { onMount } from "svelte";
  import { playersStore, academiesStore, matchesStore, standingsStore } from "$lib/stores/futsal";
  import OfficialMatchSheet from "$lib/components/admin/OfficialMatchSheet.svelte";
  import OfficialDspLineupSheet from "$lib/components/admin/OfficialDspLineupSheet.svelte";
  import type { Match } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  let reportType: "PLAYERS" | "OFFICIALS" | "CLUBS" | "STANDINGS" | "MATCH_DSP" | "DSP_LINEUP" = "DSP_LINEUP";
  let selectedCategory = "Men's U-16";
  let selectedMatchId = $matchesStore[0]?.id || "";
  $: selectedMatch = $matchesStore.find(m => m.id === selectedMatchId) || $matchesStore[0];

  function updateDynamicPrintStyle(type: string) {
    if (typeof document === "undefined") return;
    let styleEl = document.getElementById("paser-dynamic-print-page-style");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "paser-dynamic-print-page-style";
      document.head.appendChild(styleEl);
    }
    if (type === "MATCH_DSP") {
      styleEl.innerHTML = `
        @page {
          size: A4 landscape !important;
          margin: 3mm 4mm 3mm 4mm !important;
        }
        @media print {
          html, body {
            width: 100% !important;
            max-width: 100% !important;
            height: auto !important;
            max-height: 100% !important;
            overflow: hidden !important;
            margin: 0 !important;
            padding: 0 !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
        }
      `;
    } else {
      styleEl.innerHTML = `
        @page {
          size: A4 portrait !important;
          margin: 3mm 4mm 3mm 4mm !important;
        }
        @media print {
          html, body {
            width: 100% !important;
            max-width: 100% !important;
            height: auto !important;
            max-height: 100% !important;
            overflow: hidden !important;
            margin: 0 !important;
            padding: 0 !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
        }
      `;
    }
  }

  $: if (typeof document !== "undefined") {
    updateDynamicPrintStyle(reportType);
  }

  onMount(() => {
    updateDynamicPrintStyle(reportType);
    const onBeforePrint = () => updateDynamicPrintStyle(reportType);
    window.addEventListener("beforeprint", onBeforePrint);
    return () => {
      window.removeEventListener("beforeprint", onBeforePrint);
    };
  });

  function handlePrint() {
    updateDynamicPrintStyle(reportType);
    setTimeout(() => {
      window.print();
    }, 50);
  }

  function handleExportCSV(name: string) {
    let csvContent = "data:text/csv;charset=utf-8,";
    if (reportType === "PLAYERS") {
      csvContent += "No,Nama Lengkap,Klub,Posisi,Nomor Punggung,Tgl Lahir,Status\n";
      $playersStore.forEach((p, idx) => {
        csvContent += `${idx + 1},"${p.fullName}","${p.teamName}","${p.position}",${p.jerseyNumber},"${p.birthDate}","${p.verificationStatus}"\n`;
      });
    } else if (reportType === "CLUBS") {
      csvContent += "No,Nama Akademi,Kota,Provinsi,Status\n";
      $academiesStore.forEach((a, idx) => {
        csvContent += `${idx + 1},"${a.name}","${a.city}","${a.province}","${a.isVerified ? 'VERIFIED' : 'PENDING'}"\n`;
      });
    } else if (reportType === "STANDINGS") {
      csvContent += "Pos,Klub,Main,M,S,K,GM,GK,SG,Poin\n";
      $standingsStore.forEach((s, idx) => {
        csvContent += `${idx + 1},"${s.teamName || s.team?.name || 'Tim'}",${s.played},${s.won},${s.drawn},${s.lost},${s.goalsFor},${s.goalsAgainst},${s.goalDifference},${s.points}\n`;
      });
    } else {
      csvContent += "LIGA AFI PASER 2026 - DAFTAR SUSUNAN PEMAIN & BERITA ACARA\n";
      if (selectedMatch) {
        csvContent += `Kompetisi,${selectedMatch.competitionTitle}\n`;
        csvContent += `Team A,${selectedMatch.homeTeam.name},Skor FT,${selectedMatch.homeScore}\n`;
        csvContent += `Team B,${selectedMatch.awayTeam.name},Skor FT,${selectedMatch.awayScore}\n`;
        csvContent += `Venue,${selectedMatch.venue},Tanggal,${selectedMatch.matchDate}\n`;
      }
    }
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Laporan_AFI_${reportType}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
</script>

<svelte:head>
  <title>Pusat Laporan & Cetak DSP Resmi | Paser Futsal Dev</title>
</svelte:head>

<div class="space-y-6 print:space-y-0 print:m-0 print:p-0">
  <!-- Header (Hidden on print) -->
  <div class="print:hidden flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <h2 class="text-xl font-bold text-white font-heading">Pusat Laporan & Cetak Berkas Resmi Paser Futsal Dev</h2>
      <p class="text-xs text-teal-200/60">Generate dan cetak Lembar DSP Resmi (Lineup & Media Sheet), Berita Acara Pertandingan, serta Rekapitulasi Liga.</p>
    </div>
  </div>

  <!-- Report Categories Selector Grid (Hidden on print) -->
  <div class="print:hidden grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
    <button
      on:click={() => reportType = "DSP_LINEUP"}
      class="p-4 rounded-2xl border text-left transition flex flex-col justify-between space-y-2 {reportType === 'DSP_LINEUP' ? 'bg-brand-500/25 border-brand-400 text-white shadow-xl shadow-brand-500/20 ring-1 ring-brand-400' : 'bg-navy-900/60 border-brand-500/15 text-teal-200/70 hover:bg-navy-800'}"
    >
      <span class="text-2xl">📋</span>
      <div>
        <h4 class="text-xs font-bold font-heading text-amber-300">Lembar DSP Lineup</h4>
        <p class="text-[10px] opacity-80">Start List Media & Sponsor</p>
      </div>
    </button>

    <button
      on:click={() => reportType = "MATCH_DSP"}
      class="p-4 rounded-2xl border text-left transition flex flex-col justify-between space-y-2 {reportType === 'MATCH_DSP' ? 'bg-brand-500/20 border-brand-400 text-white shadow-lg shadow-brand-500/15' : 'bg-navy-900/60 border-brand-500/15 text-teal-200/70 hover:bg-navy-800'}"
    >
      <span class="text-xl">📄</span>
      <div>
        <h4 class="text-xs font-bold font-heading">Berita Acara Laga</h4>
        <p class="text-[10px] opacity-70">Skor, Gol, Kartu & Wasit</p>
      </div>
    </button>

    <button
      on:click={() => reportType = "PLAYERS"}
      class="p-4 rounded-2xl border text-left transition flex flex-col justify-between space-y-2 {reportType === 'PLAYERS' ? 'bg-brand-500/20 border-brand-400 text-white shadow-lg shadow-brand-500/15' : 'bg-navy-900/60 border-brand-500/15 text-teal-200/70 hover:bg-navy-800'}"
    >
      <span class="text-xl">🏃</span>
      <div>
        <h4 class="text-xs font-bold font-heading">Laporan Pemain</h4>
        <p class="text-[10px] opacity-70">Biodata, NISN & Usia</p>
      </div>
    </button>

    <button
      on:click={() => reportType = "OFFICIALS"}
      class="p-4 rounded-2xl border text-left transition flex flex-col justify-between space-y-2 {reportType === 'OFFICIALS' ? 'bg-brand-500/20 border-brand-400 text-white shadow-lg shadow-brand-500/15' : 'bg-navy-900/60 border-brand-500/15 text-teal-200/70 hover:bg-navy-800'}"
    >
      <span class="text-xl">👔</span>
      <div>
        <h4 class="text-xs font-bold font-heading">Laporan Official</h4>
        <p class="text-[10px] opacity-70">Pelatih & Staf Klub</p>
      </div>
    </button>

    <button
      on:click={() => reportType = "CLUBS"}
      class="p-4 rounded-2xl border text-left transition flex flex-col justify-between space-y-2 {reportType === 'CLUBS' ? 'bg-brand-500/20 border-brand-400 text-white shadow-lg shadow-brand-500/15' : 'bg-navy-900/60 border-brand-500/15 text-teal-200/70 hover:bg-navy-800'}"
    >
      <span class="text-xl">🛡️</span>
      <div>
        <h4 class="text-xs font-bold font-heading">Laporan Klub</h4>
        <p class="text-[10px] opacity-70">Akademi Terdaftar</p>
      </div>
    </button>

    <button
      on:click={() => reportType = "STANDINGS"}
      class="p-4 rounded-2xl border text-left transition flex flex-col justify-between space-y-2 {reportType === 'STANDINGS' ? 'bg-brand-500/20 border-brand-400 text-white shadow-lg shadow-brand-500/15' : 'bg-navy-900/60 border-brand-500/15 text-teal-200/70 hover:bg-navy-800'}"
    >
      <span class="text-xl">🏆</span>
      <div>
        <h4 class="text-xs font-bold font-heading">Rekap Klasemen</h4>
        <p class="text-[10px] opacity-70">Poin & Selisih Gol</p>
      </div>
    </button>
  </div>

  <!-- Printable Official Document Container -->
  <div class="glass-panel p-6 sm:p-8 rounded-3xl border border-brand-500/25 space-y-6 shadow-2xl print:bg-white print:text-black print:p-0 print:m-0 print:border-none print:shadow-none print:space-y-0">
    
    <!-- Actions Top Bar (Hidden on print) -->
    <div class="print:hidden flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
      <div class="space-y-1">
        <div class="flex items-center space-x-2">
          <span class="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 text-[10px] font-bold uppercase tracking-wider border border-brand-400/30">
            {reportType === 'DSP_LINEUP' ? '📄 Lembar DSP Tim Resmi (A4 Portrait - 20 Pemain)' : reportType === 'MATCH_DSP' ? 'Format Resmi Match Report (A4 Landscape)' : 'Format Standar A4'}
          </span>
        </div>
        <h3 class="text-lg font-bold text-white font-heading">
          {#if reportType === 'DSP_LINEUP'}Daftar Susunan Pemain (DSP) Resmi Klub
          {:else if reportType === 'PLAYERS'}Laporan Rekapitulasi Data Pemain Liga
          {:else if reportType === 'OFFICIALS'}Laporan Rekapitulasi Official & Pelatih
          {:else if reportType === 'CLUBS'}Laporan Profil & Legalitas Klub / Akademi
          {:else if reportType === 'STANDINGS'}Laporan Klasemen Resmi & Rekap Fairplay
          {:else}Berita Acara Pertandingan & Skor Resmi AFI Paser
          {/if}
        </h3>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        {#if reportType === 'MATCH_DSP' || reportType === 'DSP_LINEUP'}
          <select 
            bind:value={selectedMatchId}
            class="bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-400"
          >
            {#each $matchesStore as match}
              <option value={match.id}>{match.homeTeam.name} vs {match.awayTeam.name} ({match.status})</option>
            {/each}
          </select>
        {/if}

        <button
          on:click={() => handleExportCSV(reportType)}
          class="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-300 border border-teal-500/30 text-xs font-bold transition flex items-center space-x-1.5 shadow-md"
        >
          <span>📊 Export CSV</span>
        </button>
        <button
          on:click={handlePrint}
          class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/30 transition flex items-center space-x-1.5"
        >
          <span>{reportType === 'DSP_LINEUP' ? '🖨️ Cetak DSP (A4 Portrait)' : '🖨️ Cetak PDF (A4 Landscape)'}</span>
        </button>
      </div>
    </div>

    <!-- Report Body Preview -->
    {#if reportType === 'DSP_LINEUP'}
      <!-- OFFICIAL DSP START LIST & MEDIA SHEET -->
      <OfficialDspLineupSheet match={selectedMatch} />
    {:else if reportType === 'MATCH_DSP'}
      <!-- OFFICIAL EXCEL REPLICA SHEET (MATCH REPORT) -->
      <OfficialMatchSheet match={selectedMatch} />
    {:else}
      <!-- KOP SURAT RESMI AFI KABUPATEN PASER (Print Only for Data Reports) -->
      <div class="hidden print:block pb-2 mb-3 border-b-2 border-black">
        <div class="flex items-center justify-between gap-4">
          <div class="flex items-center justify-center shrink-0">
            <img src="/ffilogo.png" alt="FFI Logo" class="h-14 w-auto max-w-[140px] object-contain" />
          </div>
          <div class="text-center flex-1 space-y-0.5">
            <h1 class="text-base sm:text-lg font-black tracking-tight uppercase font-heading text-black leading-tight">
              ASOSIASI FUTSAL INDONESIA (AFI) KABUPATEN PASER
            </h1>
            <p class="text-[8px] text-slate-800 leading-tight">
              Jln. D.I. Panjaitan (Kompleks GOR Sadurengas), Kel. Tanah Grogot, Kec. Tanah Grogot
            </p>
            <p class="text-[8px] text-slate-800 leading-tight">
              Telp. 0853-5055-4113 Email. afkabpaser.gmai.com
            </p>
            <p class="text-[8.5px] font-extrabold text-black leading-tight">
              Tana Paser
            </p>
          </div>
          <div class="w-20 py-1 rounded-lg border-2 border-black bg-slate-100 flex flex-col items-center justify-center font-mono shrink-0">
            <span class="text-[8px] font-bold uppercase">Musim</span>
            <span class="text-xs font-black">2026</span>
          </div>
        </div>
        <div class="mt-1.5 border-b border-black"></div>
        <div class="text-center py-1 mt-2 bg-slate-100 border border-black rounded">
          <h3 class="text-xs font-black tracking-wider uppercase font-heading">
            {#if reportType === 'PLAYERS'}DOKUMEN RESMI REKAPITULASI ATLET & VERIFIKASI BERKAS
            {:else if reportType === 'OFFICIALS'}DOKUMEN RESMI REKAPITULASI OFISIAL & LISENSI PELATIH
            {:else if reportType === 'CLUBS'}DOKUMEN RESMI DIREKTORI AKADEMI & KEANGGOTAAN KLUB
            {:else if reportType === 'STANDINGS'}DOKUMEN RESMI REKAPITULASI KLASEMEN & FAIR PLAY
            {/if}
          </h3>
        </div>
      </div>

      {#if reportType === 'PLAYERS'}
        <div class="overflow-x-auto rounded-2xl border border-brand-500/15 print:border-black print:rounded-none">
          <table class="w-full text-left text-xs text-teal-100 print:text-black print:text-[9.5px]">
            <thead class="bg-navy-950/90 print:bg-slate-200 text-[11px] print:text-[9px] uppercase tracking-wider text-brand-300 print:text-black font-bold border-b border-brand-500/20 print:border-black">
              <tr>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black text-center w-8">#</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">Nama Lengkap</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">Klub / Tim</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">Posisi & No</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">Tgl Lahir</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">NISN / NIK</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-brand-500/10 print:divide-slate-300">
              {#each $playersStore as p, idx}
                <tr class="hover:bg-brand-500/5 print:hover:bg-transparent {idx % 2 === 1 ? 'print:bg-slate-50' : ''}">
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black font-mono text-teal-200/60 print:text-black text-center">{idx + 1}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black font-bold text-white print:text-black">{p.fullName}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black text-teal-200 print:text-black">{p.teamName}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black font-mono">#{p.jerseyNumber} ({p.position})</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black">{p.birthDate}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black font-mono text-xs print:text-[9px]">0098412831</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 text-center">
                    <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 print:text-black print:bg-transparent print:font-bold text-[10px] font-bold">
                      {p.verificationStatus}
                    </span>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else if reportType === 'OFFICIALS'}
        <div class="overflow-x-auto rounded-2xl border border-brand-500/15 print:border-black print:rounded-none">
          <table class="w-full text-left text-xs text-teal-100 print:text-black print:text-[9.5px]">
            <thead class="bg-navy-950/90 print:bg-slate-200 text-[11px] print:text-[9px] uppercase tracking-wider text-brand-300 print:text-black font-bold border-b border-brand-500/20 print:border-black">
              <tr>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black text-center w-8">#</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">Nama Official</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">Klub / Akademi</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">Peran / Jabatan</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">Lisensi Pelatih</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 text-center">Status ID</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-brand-500/10 print:divide-slate-300">
              {#each $academiesStore as a, idx}
                <tr class="hover:bg-brand-500/5 print:hover:bg-transparent {idx % 2 === 1 ? 'print:bg-slate-50' : ''}">
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black font-mono text-teal-200/60 print:text-black text-center">{idx + 1}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black font-bold text-white print:text-black">{a.coachName || 'Coach ' + a.name}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black text-teal-200 print:text-black">{a.name}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black">Head Coach</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black font-mono font-bold text-brand-300 print:text-black">{a.coachLicense || 'AFC Level 1'}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 text-center">
                    <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 print:text-black print:bg-transparent print:font-bold text-[10px] font-bold">
                      VERIFIED
                    </span>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else if reportType === 'CLUBS'}
        <div class="overflow-x-auto rounded-2xl border border-brand-500/15 print:border-black print:rounded-none">
          <table class="w-full text-left text-xs text-teal-100 print:text-black print:text-[9.5px]">
            <thead class="bg-navy-950/90 print:bg-slate-200 text-[11px] print:text-[9px] uppercase tracking-wider text-brand-300 print:text-black font-bold border-b border-brand-500/20 print:border-black">
              <tr>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black text-center w-8">#</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">Nama Akademi / Klub</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">Homebase & Kota</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">Head Coach</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">Lisensi</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 text-center">Status Keanggotaan</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-brand-500/10 print:divide-slate-300">
              {#each $academiesStore as t, idx}
                <tr class="hover:bg-brand-500/5 print:hover:bg-transparent {idx % 2 === 1 ? 'print:bg-slate-50' : ''}">
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black font-mono text-teal-200/60 print:text-black text-center">{idx + 1}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black font-bold text-white print:text-black">{t.name}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black text-teal-200 print:text-black">{t.city}, {t.province}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black">{t.coachName || '-'}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black font-mono">{t.coachLicense || 'Nasional 1'}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 text-center">
                    <span class="px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 print:text-black print:bg-transparent print:font-bold text-[10px] font-bold">
                      AAFI Terdaftar
                    </span>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else if reportType === 'STANDINGS'}
        <div class="overflow-x-auto rounded-2xl border border-brand-500/15 print:border-black print:rounded-none">
          <table class="w-full text-left text-xs text-teal-100 print:text-black print:text-[9.5px]">
            <thead class="bg-navy-950/90 print:bg-slate-200 text-[11px] print:text-[9px] uppercase tracking-wider text-brand-300 print:text-black font-bold border-b border-brand-500/20 print:border-black">
              <tr>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black text-center w-8">Pos</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 print:border-r print:border-black">Klub / Tim</th>
                <th class="py-2.5 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center">Main</th>
                <th class="py-2.5 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center">M</th>
                <th class="py-2.5 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center">S</th>
                <th class="py-2.5 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center">K</th>
                <th class="py-2.5 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center">GM</th>
                <th class="py-2.5 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center">GK</th>
                <th class="py-2.5 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center">SG</th>
                <th class="py-2.5 px-3 print:py-1 print:px-2 text-center font-black">Poin</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-brand-500/10 print:divide-slate-300">
              {#each $standingsStore as s, idx}
                <tr class="hover:bg-brand-500/5 print:hover:bg-transparent {idx % 2 === 1 ? 'print:bg-slate-50' : ''}">
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black font-mono font-bold text-center">{idx + 1}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 print:border-r print:border-black font-bold text-white print:text-black">{s.teamName || s.team?.name || 'Tim'}</td>
                  <td class="py-2 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center">{s.played}</td>
                  <td class="py-2 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center">{s.won}</td>
                  <td class="py-2 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center">{s.drawn}</td>
                  <td class="py-2 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center">{s.lost}</td>
                  <td class="py-2 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center">{s.goalsFor}</td>
                  <td class="py-2 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center">{s.goalsAgainst}</td>
                  <td class="py-2 px-2 print:py-1 print:px-2 print:border-r print:border-black text-center font-mono">{s.goalDifference > 0 ? `+${s.goalDifference}` : s.goalDifference}</td>
                  <td class="py-2 px-3 print:py-1 print:px-2 text-center font-black text-brand-300 print:text-black font-mono">{s.points}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}

      <!-- Official Signatures Footer (Visible in Print & Non-DSP tables) -->
      <div class="pt-8 border-t border-brand-500/20 print:border-t-2 print:border-black print:pt-4 grid grid-cols-3 gap-4 text-center text-xs text-teal-200 print:text-black print:text-[9px] page-break-inside-avoid">
        <div class="space-y-12 print:space-y-8">
          <div>Pengawas Pertandingan (Match Comm)</div>
          <div class="font-bold border-t border-slate-600 print:border-black pt-1 max-w-[160px] mx-auto">( Drs. H. Bambang Suherman )</div>
        </div>
        <div class="space-y-12 print:space-y-8">
          <div>Wasit Utama (Referee 1)</div>
          <div class="font-bold border-t border-slate-600 print:border-black pt-1 max-w-[160px] mx-auto">( Ahmad Junaedi, S.Pd )</div>
        </div>
        <div class="space-y-12 print:space-y-8">
          <div>Sekretariat AAFI Nasional</div>
          <div class="font-bold border-t border-slate-600 print:border-black pt-1 max-w-[160px] mx-auto">( Sekretaris Eksekutif )</div>
        </div>
      </div>
    {/if}

  </div>
</div>

<style>
  @media print {
    :global(body), :global(html) {
      background: #ffffff !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
    }
    :global(main) {
      padding: 0 !important;
      margin: 0 !important;
      overflow: visible !important;
    }
    :global(.space-y-6) {
      margin: 0 !important;
      padding: 0 !important;
    }
  }
</style>

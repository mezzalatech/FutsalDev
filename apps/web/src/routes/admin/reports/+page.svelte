<script lang="ts">
  import { playersStore, academiesStore, matchesStore, standingsStore } from "$lib/stores/futsal";
  import OfficialMatchSheet from "$lib/components/admin/OfficialMatchSheet.svelte";
  import type { Match } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  let reportType: "PLAYERS" | "OFFICIALS" | "CLUBS" | "STANDINGS" | "MATCH_DSP" = "MATCH_DSP";
  let selectedCategory = "Men's U-16";
  let selectedMatchId = $matchesStore[0]?.id || "";
  $: selectedMatch = $matchesStore.find(m => m.id === selectedMatchId) || $matchesStore[0];

  function handlePrint() {
    window.print();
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
      csvContent += "LIGA AAFI 2026 - BERITA ACARA PERTANDINGAN RESMI\n";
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
    link.setAttribute("download", `Laporan_AAFI_${reportType}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
</script>

<svelte:head>
  <title>Pusat Laporan & Cetak Berkas Resmi | AAFI Admin</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header (Hidden on print) -->
  <div class="print:hidden flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <h2 class="text-xl font-bold text-white font-heading">Pusat Laporan & Ekspor Berkas Resmi (Reports Center)</h2>
      <p class="text-xs text-teal-200/60">Generate dan cetak dokumen resmi liga (Format Standar AAFI & Excel) untuk panitia, pengawas, dan arsip liga</p>
    </div>
  </div>

  <!-- Report Categories Selector Grid (Hidden on print) -->
  <div class="print:hidden grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
    <button
      on:click={() => reportType = "MATCH_DSP"}
      class="p-4 rounded-2xl border text-left transition flex flex-col justify-between space-y-2 {reportType === 'MATCH_DSP' ? 'bg-brand-500/20 border-brand-400 text-white shadow-lg shadow-brand-500/15' : 'bg-navy-900/60 border-brand-500/15 text-teal-200/70 hover:bg-navy-800'}"
    >
      <span class="text-xl">📄</span>
      <div>
        <h4 class="text-xs font-bold font-heading">Berita Acara AAFI</h4>
        <p class="text-[10px] opacity-70">Excel Match Sheet Lapangan</p>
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
      <span class="text-xl">📋</span>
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
  <div class="glass-panel p-6 sm:p-8 rounded-3xl border border-brand-500/25 space-y-6 shadow-2xl print:bg-white print:text-black print:p-0 print:border-none print:shadow-none">
    
    <!-- Actions Top Bar (Hidden on print) -->
    <div class="print:hidden flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
      <div class="space-y-1">
        <div class="flex items-center space-x-2">
          <span class="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 text-[10px] font-bold uppercase tracking-wider border border-brand-400/30">
            {reportType === 'MATCH_DSP' ? 'Format Resmi LIGA AAFI 2026.xlsx' : 'Format Standar A4'}
          </span>
        </div>
        <h3 class="text-lg font-bold text-white font-heading">
          {#if reportType === 'PLAYERS'}Laporan Rekapitulasi Data Pemain Liga
          {:else if reportType === 'OFFICIALS'}Laporan Rekapitulasi Official & Pelatih
          {:else if reportType === 'CLUBS'}Laporan Profil & Legalitas Klub / Akademi
          {:else if reportType === 'STANDINGS'}Laporan Klasemen Resmi & Rekap Fairplay
          {:else}Berita Acara Pertandingan & Skor Resmi AAFI
          {/if}
        </h3>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        {#if reportType === 'MATCH_DSP'}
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
          <span>📊 Export Excel (CSV)</span>
        </button>
        <button
          on:click={handlePrint}
          class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/30 transition flex items-center space-x-1.5"
        >
          <span>🖨️ Cetak / Print PDF (A4)</span>
        </button>
      </div>
    </div>

    <!-- Report Body Preview -->
    {#if reportType === 'MATCH_DSP'}
      <!-- OFFICIAL EXCEL REPLICA SHEET -->
      <OfficialMatchSheet match={selectedMatch} />
    {:else if reportType === 'PLAYERS'}
      <div class="overflow-x-auto rounded-2xl border border-brand-500/15 print:border-slate-300">
        <table class="w-full text-left text-xs text-teal-100 print:text-black">
          <thead class="bg-navy-950/90 print:bg-slate-100 text-[11px] uppercase tracking-wider text-brand-300 print:text-black font-bold border-b border-brand-500/20 print:border-slate-300">
            <tr>
              <th class="py-2.5 px-3">#</th>
              <th class="py-2.5 px-3">Nama Lengkap</th>
              <th class="py-2.5 px-3">Klub / Tim</th>
              <th class="py-2.5 px-3">Posisi & No</th>
              <th class="py-2.5 px-3">Tgl Lahir</th>
              <th class="py-2.5 px-3">NISN / NIK</th>
              <th class="py-2.5 px-3 text-center">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-brand-500/10 print:divide-slate-200">
            {#each $playersStore as p, idx}
              <tr class="hover:bg-brand-500/5 print:hover:bg-transparent">
                <td class="py-2 px-3 font-mono text-teal-200/60 print:text-slate-600">{idx + 1}</td>
                <td class="py-2 px-3 font-bold text-white print:text-black">{p.fullName}</td>
                <td class="py-2 px-3 text-teal-200 print:text-black">{p.teamName}</td>
                <td class="py-2 px-3 font-mono">#{p.jerseyNumber} ({p.position})</td>
                <td class="py-2 px-3">{p.birthDate}</td>
                <td class="py-2 px-3 font-mono text-xs">0098412831</td>
                <td class="py-2 px-3 text-center">
                  <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 print:text-black print:bg-slate-200 text-[10px] font-bold">
                    {p.verificationStatus}
                  </span>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else if reportType === 'OFFICIALS'}
      <div class="overflow-x-auto rounded-2xl border border-brand-500/15 print:border-slate-300">
        <table class="w-full text-left text-xs text-teal-100 print:text-black">
          <thead class="bg-navy-950/90 print:bg-slate-100 text-[11px] uppercase tracking-wider text-brand-300 print:text-black font-bold border-b border-brand-500/20 print:border-slate-300">
            <tr>
              <th class="py-2.5 px-3">#</th>
              <th class="py-2.5 px-3">Nama Official</th>
              <th class="py-2.5 px-3">Klub / Akademi</th>
              <th class="py-2.5 px-3">Peran / Jabatan</th>
              <th class="py-2.5 px-3">Lisensi Pelatih</th>
              <th class="py-2.5 px-3 text-center">Status ID</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-brand-500/10 print:divide-slate-200">
            {#each $academiesStore as a, idx}
              <tr class="hover:bg-brand-500/5 print:hover:bg-transparent">
                <td class="py-2 px-3 font-mono text-teal-200/60 print:text-slate-600">{idx + 1}</td>
                <td class="py-2 px-3 font-bold text-white print:text-black">{a.coachName || 'Coach ' + a.name}</td>
                <td class="py-2 px-3 text-teal-200 print:text-black">{a.name}</td>
                <td class="py-2 px-3">Head Coach</td>
                <td class="py-2 px-3 font-mono font-bold text-brand-300 print:text-black">{a.coachLicense || 'AFC Level 1'}</td>
                <td class="py-2 px-3 text-center">
                  <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 print:text-black print:bg-slate-200 text-[10px] font-bold">
                    VERIFIED
                  </span>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else if reportType === 'CLUBS'}
      <div class="overflow-x-auto rounded-2xl border border-brand-500/15 print:border-slate-300">
        <table class="w-full text-left text-xs text-teal-100 print:text-black">
          <thead class="bg-navy-950/90 print:bg-slate-100 text-[11px] uppercase tracking-wider text-brand-300 print:text-black font-bold border-b border-brand-500/20 print:border-slate-300">
            <tr>
              <th class="py-2.5 px-3">#</th>
              <th class="py-2.5 px-3">Nama Akademi / Klub</th>
              <th class="py-2.5 px-3">Homebase & Kota</th>
              <th class="py-2.5 px-3">Head Coach</th>
              <th class="py-2.5 px-3">Lisensi</th>
              <th class="py-2.5 px-3 text-center">Status Keanggotaan</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-brand-500/10 print:divide-slate-200">
            {#each $academiesStore as t, idx}
              <tr class="hover:bg-brand-500/5 print:hover:bg-transparent">
                <td class="py-2 px-3 font-mono text-teal-200/60 print:text-slate-600">{idx + 1}</td>
                <td class="py-2 px-3 font-bold text-white print:text-black">{t.name}</td>
                <td class="py-2 px-3 text-teal-200 print:text-black">{t.city}, {t.province}</td>
                <td class="py-2 px-3">{t.coachName || '-'}</td>
                <td class="py-2 px-3 font-mono">{t.coachLicense || 'Nasional 1'}</td>
                <td class="py-2 px-3 text-center">
                  <span class="px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 print:text-black print:bg-slate-200 text-[10px] font-bold">
                    AAFI Terdaftar
                  </span>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else if reportType === 'STANDINGS'}
      <div class="overflow-x-auto rounded-2xl border border-brand-500/15 print:border-slate-300">
        <table class="w-full text-left text-xs text-teal-100 print:text-black">
          <thead class="bg-navy-950/90 print:bg-slate-100 text-[11px] uppercase tracking-wider text-brand-300 print:text-black font-bold border-b border-brand-500/20 print:border-slate-300">
            <tr>
              <th class="py-2.5 px-3">Pos</th>
              <th class="py-2.5 px-3">Klub / Tim</th>
              <th class="py-2.5 px-2 text-center">Main</th>
              <th class="py-2.5 px-2 text-center">M</th>
              <th class="py-2.5 px-2 text-center">S</th>
              <th class="py-2.5 px-2 text-center">K</th>
              <th class="py-2.5 px-2 text-center">GM</th>
              <th class="py-2.5 px-2 text-center">GK</th>
              <th class="py-2.5 px-2 text-center">SG</th>
              <th class="py-2.5 px-3 text-center font-black">Poin</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-brand-500/10 print:divide-slate-200">
            {#each $standingsStore as s, idx}
              <tr class="hover:bg-brand-500/5 print:hover:bg-transparent">
                <td class="py-2 px-3 font-mono font-bold">{idx + 1}</td>
                <td class="py-2 px-3 font-bold text-white print:text-black">{s.teamName || s.team?.name || 'Tim'}</td>
                <td class="py-2 px-2 text-center">{s.played}</td>
                <td class="py-2 px-2 text-center">{s.won}</td>
                <td class="py-2 px-2 text-center">{s.drawn}</td>
                <td class="py-2 px-2 text-center">{s.lost}</td>
                <td class="py-2 px-2 text-center">{s.goalsFor}</td>
                <td class="py-2 px-2 text-center">{s.goalsAgainst}</td>
                <td class="py-2 px-2 text-center font-mono">{s.goalDifference > 0 ? `+${s.goalDifference}` : s.goalDifference}</td>
                <td class="py-2 px-3 text-center font-black text-brand-300 print:text-black font-mono">{s.points}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}

    <!-- Official Signatures Footer (Visible in Print & Non-DSP tables) -->
    {#if reportType !== 'MATCH_DSP'}
      <div class="pt-8 border-t border-brand-500/20 print:border-slate-400 grid grid-cols-3 gap-4 text-center text-xs text-teal-200 print:text-black">
        <div class="space-y-12">
          <div>Pengawas Pertandingan (Match Comm)</div>
          <div class="font-bold border-t border-slate-600 print:border-black pt-1 max-w-[160px] mx-auto">( Drs. H. Bambang Suherman )</div>
        </div>
        <div class="space-y-12">
          <div>Wasit Utama (Referee 1)</div>
          <div class="font-bold border-t border-slate-600 print:border-black pt-1 max-w-[160px] mx-auto">( Ahmad Junaedi, S.Pd )</div>
        </div>
        <div class="space-y-12">
          <div>Sekretariat AAFI Nasional</div>
          <div class="font-bold border-t border-slate-600 print:border-black pt-1 max-w-[160px] mx-auto">( Sekretaris Eksekutif )</div>
        </div>
      </div>
    {/if}

  </div>
</div>

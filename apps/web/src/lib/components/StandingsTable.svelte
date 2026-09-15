<script lang="ts">
  import type { StandingRow, PointSystemRule } from "../types";
  import { standingsStore } from "../stores/futsal";
  
  export let standings: StandingRow[] = [];
  export let title = "Klasemen Sementara Liga AAFI 2026";
  export let subtitle = "Diperbarui otomatis berdasarkan hasil pertandingan resmi";
  export let allowRuleSwitch = true;
  export let pointRule: PointSystemRule = "AAFI_3_2_1_0";
  export let competitionFormat: string = "LEAGUE_SINGLE_ROUND";
  export let tieBreakerOrder: string[] = ["H2H", "GD", "GF", "FAIRPLAY"];
  export let onRefresh: (() => void) | undefined = undefined;

  let searchQuery = "";
  let viewMode: "FULL" | "HOME_AWAY" | "FAIRPLAY" | "FORM" = "FULL";
  let sortField: keyof StandingRow | "computedPoints" | "fairplayScore" = "computedPoints";
  let sortDirection: "asc" | "desc" = "desc";
  let selectedTeamDetail: StandingRow | null = null;
  let hoveredFormMatch: any = null;

  $: activeData = standings && standings.length > 0 ? standings : $standingsStore;

  // Re-calculate points dynamically based on selected rule
  $: processedStandings = activeData.map((row) => {
    let pts = 0;
    const mn = row.regularWon ?? row.won ?? 0;
    const mp = row.penaltyWon ?? 0;
    const kp = row.penaltyLost ?? 0;
    const kn = row.regularLost ?? row.lost ?? 0;

    if (pointRule === "AAFI_3_2_1_0") {
      pts = mn * 3 + mp * 2 + kp * 1 + kn * 0;
    } else {
      pts = (row.won ?? 0) * 3 + (row.drawn ?? 0) * 1;
    }

    const yellow = row.yellowCards ?? 0;
    const red = row.redCards ?? 0;
    const fairplayScore = row.fairplayScore !== undefined ? row.fairplayScore : yellow * -1 + red * -3;

    return {
      ...row,
      computedPoints: pts,
      mn,
      mp,
      kp,
      kn,
      yellow,
      red,
      fairplayScore,
    };
  });

  // Filter & sort
  $: filteredStandings = processedStandings
    .filter((row) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        row.teamName.toLowerCase().includes(q) ||
        (row.academyName && row.academyName.toLowerCase().includes(q)) ||
        (row.city && row.city.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      if (sortField === "computedPoints") {
        if (b.computedPoints !== a.computedPoints) {
          return sortDirection === "desc" ? b.computedPoints - a.computedPoints : a.computedPoints - b.computedPoints;
        }

        // Apply tieBreakerOrder sequence
        for (const rule of tieBreakerOrder) {
          if (rule === "H2H") {
            const direct = (b.recentMatches || []).find((m) => m.opponentName === a.teamName);
            if (direct) {
              if (direct.result === "W") return sortDirection === "desc" ? 1 : -1;
              if (direct.result === "L") return sortDirection === "desc" ? -1 : 1;
            }
          } else if (rule === "GD") {
            if (b.goalDifference !== a.goalDifference) {
              return sortDirection === "desc" ? b.goalDifference - a.goalDifference : a.goalDifference - b.goalDifference;
            }
          } else if (rule === "GF") {
            if (b.goalsFor !== a.goalsFor) {
              return sortDirection === "desc" ? b.goalsFor - a.goalsFor : a.goalsFor - b.goalsFor;
            }
          } else if (rule === "FAIRPLAY") {
            if (b.fairplayScore !== a.fairplayScore) {
              return sortDirection === "desc" ? b.fairplayScore - a.fairplayScore : a.fairplayScore - b.fairplayScore;
            }
          }
        }

        return a.teamName.localeCompare(b.teamName);
      }

      const valA = (a as any)[sortField] ?? 0;
      const valB = (b as any)[sortField] ?? 0;

      if (typeof valA === "string") {
        return sortDirection === "desc" ? valB.localeCompare(valA) : valA.localeCompare(valB);
      }
      return sortDirection === "desc" ? valB - valA : valA - valB;
    })
    .map((row, idx) => ({ ...row, dynamicRank: idx + 1 }));

  function handleSort(field: any) {
    if (sortField === field) {
      sortDirection = sortDirection === "desc" ? "asc" : "desc";
    } else {
      sortField = field;
      sortDirection = "desc";
    }
  }

  function exportCsv() {
    const headers = [
      "Pos",
      "Klub / Tim",
      "Kota",
      "Main",
      pointRule === "AAFI_3_2_1_0" ? "MN" : "M",
      pointRule === "AAFI_3_2_1_0" ? "MP" : "S",
      pointRule === "AAFI_3_2_1_0" ? "KP" : "K",
      pointRule === "AAFI_3_2_1_0" ? "KN" : "",
      "GM",
      "GK",
      "SG",
      "Poin",
      "Kartu Kuning",
      "Kartu Merah",
      "Skor Fairplay",
    ].filter(Boolean);

    const rows = filteredStandings.map((r) => [
      r.dynamicRank,
      `"${r.teamName}"`,
      `"${r.city || 'Paser'}"`,
      r.played,
      pointRule === "AAFI_3_2_1_0" ? r.mn : r.won,
      pointRule === "AAFI_3_2_1_0" ? r.mp : r.drawn,
      pointRule === "AAFI_3_2_1_0" ? r.kp : r.lost,
      pointRule === "AAFI_3_2_1_0" ? r.kn : undefined,
      r.goalsFor,
      r.goalsAgainst,
      r.goalDifference,
      r.computedPoints,
      r.yellow,
      r.red,
      r.fairplayScore,
    ].filter((v) => v !== undefined));

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Klasemen_AAFI_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function printStandings() {
    window.print();
  }
</script>

<div class="print:hidden glass-panel rounded-3xl p-5 md:p-7 border border-brand-500/20 shadow-2xl space-y-5 backdrop-blur-xl relative overflow-hidden">
  
  <!-- Ambient background glow -->
  <div class="absolute -top-32 -right-32 w-80 h-80 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>
  <div class="absolute -bottom-32 -left-32 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none"></div>

  <!-- Header & Title Section -->
  <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center pb-5 border-b border-brand-500/15 gap-4 relative z-10">
    <div class="space-y-1">
      <div class="flex flex-wrap items-center gap-2">
        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider {pointRule === 'AAFI_3_2_1_0' ? 'bg-gradient-to-r from-brand-600/30 to-brand-400/30 text-brand-300 border border-brand-400/40' : 'bg-blue-500/20 text-blue-300 border border-blue-400/30'}">
          {pointRule === 'AAFI_3_2_1_0' ? '⚡ Aturan Khusus AAFI (3-2-1-0 Shootout)' : '🌐 Standar FIFA (3-1-0)'}
        </span>
        {#if competitionFormat}
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-teal-200/80 bg-navy-900 border border-teal-500/20">
            {competitionFormat === 'LEAGUE_SINGLE_ROUND' ? '🌱 Liga 1 Putaran (Seri Netral)' : competitionFormat === 'LEAGUE_HOME_AWAY' ? '🏟️ Liga 2 Putaran (H&A)' : '🏆 Kompetisi Resmi'}
          </span>
        {/if}
        {#if onRefresh}
          <button 
            type="button"
            on:click={onRefresh}
            class="p-1 rounded-lg text-teal-300 hover:text-white hover:bg-navy-900 transition border border-brand-500/20 text-xs flex items-center space-x-1 px-2"
            title="Muat ulang klasemen dari server"
          >
            <span>🔄</span>
            <span class="text-[10px] font-bold">Sinkronkan</span>
          </button>
        {/if}
      </div>
      <h3 class="text-xl md:text-2xl font-black text-white font-heading tracking-tight flex items-center gap-2">
        <span>{title}</span>
      </h3>
      <p class="text-xs text-teal-200/70">
        {subtitle}
      </p>
    </div>

    <!-- Quick Action Controls -->
    <div class="flex flex-wrap items-center gap-2 w-full lg:w-auto">
      <!-- Export & Print Buttons -->
      <div class="flex items-center gap-1.5">
        <button 
          type="button"
          on:click={exportCsv}
          class="px-3 py-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 hover:text-white border border-brand-500/30 text-xs font-bold transition flex items-center space-x-1 shadow-sm"
          title="Unduh file tabel Excel / CSV"
        >
          <span>📥</span>
          <span class="hidden sm:inline">CSV</span>
        </button>
        <button 
          type="button"
          on:click={printStandings}
          class="px-3 py-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 hover:text-white border border-brand-500/30 text-xs font-bold transition flex items-center space-x-1 shadow-sm"
          title="Cetak lembar klasemen"
        >
          <span>🖨️</span>
          <span class="hidden sm:inline">Cetak</span>
        </button>
      </div>
    </div>
  </div>

  <!-- Secondary Bar: View Modes & Search Filter -->
  <div class="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 relative z-10">
    
    <!-- View Mode Tabs -->
    <div class="flex overflow-x-auto p-1 bg-navy-950/80 rounded-2xl border border-brand-500/20 gap-1 text-xs">
      <button 
        type="button"
        on:click={() => viewMode = "FULL"}
        class="px-3.5 py-1.5 rounded-xl font-bold transition flex items-center space-x-1.5 whitespace-nowrap {viewMode === 'FULL' ? 'bg-brand-500 text-navy-950 font-black shadow-sm' : 'text-teal-200/70 hover:text-white'}"
      >
        <span>📊 Klasemen Penuh</span>
      </button>

      <button 
        type="button"
        on:click={() => viewMode = "HOME_AWAY"}
        class="px-3.5 py-1.5 rounded-xl font-bold transition flex items-center space-x-1.5 whitespace-nowrap {viewMode === 'HOME_AWAY' ? 'bg-brand-500 text-navy-950 font-black shadow-sm' : 'text-teal-200/70 hover:text-white'}"
      >
        <span>🏠 Kandang / Tandang</span>
      </button>

      <button 
        type="button"
        on:click={() => viewMode = "FAIRPLAY"}
        class="px-3.5 py-1.5 rounded-xl font-bold transition flex items-center space-x-1.5 whitespace-nowrap {viewMode === 'FAIRPLAY' ? 'bg-brand-500 text-navy-950 font-black shadow-sm' : 'text-teal-200/70 hover:text-white'}"
      >
        <span>⚖️ Disiplin & Fairplay</span>
      </button>

      <button 
        type="button"
        on:click={() => viewMode = "FORM"}
        class="px-3.5 py-1.5 rounded-xl font-bold transition flex items-center space-x-1.5 whitespace-nowrap {viewMode === 'FORM' ? 'bg-brand-500 text-navy-950 font-black shadow-sm' : 'text-teal-200/70 hover:text-white'}"
      >
        <span>📈 Tren & Performa</span>
      </button>
    </div>

    <!-- Search Box -->
    <div class="relative w-full md:w-64">
      <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-teal-400/60 text-xs">
        🔍
      </span>
      <input 
        type="text"
        bind:value={searchQuery}
        placeholder="Cari nama klub/tim..."
        class="w-full pl-8 pr-3 py-1.5 rounded-xl bg-navy-950 border border-brand-500/25 text-xs text-white placeholder-teal-300/40 focus:outline-none focus:border-brand-400 focus:ring-1 focus:ring-brand-400 transition"
      />
      {#if searchQuery}
        <button 
          type="button"
          on:click={() => searchQuery = ""}
          class="absolute inset-y-0 right-0 pr-2.5 flex items-center text-teal-400/60 hover:text-white text-xs"
        >
          ✕
        </button>
      {/if}
    </div>

  </div>

  <!-- Main Table Container -->
  <div class="overflow-x-auto rounded-2xl border border-brand-500/20 bg-navy-950/40 shadow-inner relative z-10">
    <table class="w-full text-left text-xs">
      
      <!-- Table Header -->
      <thead class="bg-navy-950/95 text-teal-300 font-bold uppercase tracking-wider text-[11px] border-b border-brand-500/25 sticky top-0 z-20 select-none">
        <tr>
          <!-- Position -->
          <th 
            class="py-3 px-3 text-center w-12 cursor-pointer hover:text-white transition"
            on:click={() => handleSort("position")}
          >
            Pos
          </th>

          <!-- Team Column (Sticky left on scroll) -->
          <th 
            class="py-3 px-4 min-w-[200px] cursor-pointer hover:text-white transition"
            on:click={() => handleSort("teamName")}
          >
            Klub / Tim Akademi
          </th>

          <!-- Main (Played) -->
          <th 
            class="py-3 px-2.5 text-center cursor-pointer hover:text-white transition" 
            title="Total Pertandingan Dimainkan (Played)"
            on:click={() => handleSort("played")}
          >
            Main
          </th>

          {#if viewMode === "FULL"}
            {#if pointRule === 'AAFI_3_2_1_0'}
              <!-- AAFI 4-Column Breakdown -->
              <th class="py-3 px-2 text-center text-emerald-400 font-bold cursor-pointer" title="Menang Waktu Normal (3 Poin)" on:click={() => handleSort("regularWon")}>MN</th>
              <th class="py-3 px-2 text-center text-teal-300 font-bold cursor-pointer" title="Menang Adu Penalti (2 Poin)" on:click={() => handleSort("penaltyWon")}>MP</th>
              <th class="py-3 px-2 text-center text-amber-300 font-bold cursor-pointer" title="Kalah Adu Penalti (1 Poin)" on:click={() => handleSort("penaltyLost")}>KP</th>
              <th class="py-3 px-2 text-center text-rose-400 font-bold cursor-pointer" title="Kalah Waktu Normal (0 Poin)" on:click={() => handleSort("regularLost")}>KN</th>
            {:else}
              <!-- FIFA Standard 3-Column Breakdown -->
              <th class="py-3 px-2 text-center text-emerald-400 font-bold cursor-pointer" title="Menang (3 Poin)" on:click={() => handleSort("won")}>M</th>
              <th class="py-3 px-2 text-center text-amber-300 font-bold cursor-pointer" title="Seri / Imbang (1 Poin)" on:click={() => handleSort("drawn")}>S</th>
              <th class="py-3 px-2 text-center text-rose-400 font-bold cursor-pointer" title="Kalah (0 Poin)" on:click={() => handleSort("lost")}>K</th>
            {/if}

            <th class="py-3 px-2 text-center font-mono cursor-pointer" title="Gol Memasukkan (GM)" on:click={() => handleSort("goalsFor")}>GM</th>
            <th class="py-3 px-2 text-center font-mono cursor-pointer" title="Gol Kemasukan (GK)" on:click={() => handleSort("goalsAgainst")}>GK</th>
            <th class="py-3 px-2 text-center font-mono cursor-pointer font-black" title="Selisih Gol (Goal Difference)" on:click={() => handleSort("goalDifference")}>SG</th>
            
            <th class="py-3 px-3.5 text-center font-black text-brand-300 text-sm bg-brand-500/15 border-x border-brand-500/20 cursor-pointer" title="Total Poin" on:click={() => handleSort("computedPoints")}>
              Poin
            </th>

            <th class="py-3 px-3 text-center hidden md:table-cell">5 Laga Terakhir</th>
          
          {:else if viewMode === "HOME_AWAY"}
            <!-- Home Stats -->
            <th class="py-3 px-2 text-center text-blue-300 font-bold bg-blue-500/10 border-l border-blue-500/20" title="Main di Kandang">M (K)</th>
            <th class="py-3 px-2 text-center text-blue-300 bg-blue-500/10" title="Menang-Seri-Kalah di Kandang">M-S-K (K)</th>
            <th class="py-3 px-2 text-center text-blue-300 font-mono bg-blue-500/10" title="Gol di Kandang">GM-GK</th>
            <th class="py-3 px-2.5 text-center text-blue-200 font-black bg-blue-500/20 border-r border-blue-500/20" title="Poin Kandang">Pts (K)</th>

            <!-- Away Stats -->
            <th class="py-3 px-2 text-center text-purple-300 font-bold bg-purple-500/10" title="Main di Tandang">M (T)</th>
            <th class="py-3 px-2 text-center text-purple-300 bg-purple-500/10" title="Menang-Seri-Kalah di Tandang">M-S-K (T)</th>
            <th class="py-3 px-2 text-center text-purple-300 font-mono bg-purple-500/10" title="Gol di Tandang">GM-GK</th>
            <th class="py-3 px-2.5 text-center text-purple-200 font-black bg-purple-500/20 border-r border-purple-500/20" title="Poin Tandang">Pts (T)</th>

            <th class="py-3 px-3.5 text-center font-black text-brand-300 text-sm bg-brand-500/15 border-x border-brand-500/20 cursor-pointer" on:click={() => handleSort("computedPoints")}>
              Total Poin
            </th>

          {:else if viewMode === "FAIRPLAY"}
            <!-- Fairplay Discipline -->
            <th class="py-3 px-2.5 text-center text-amber-300 font-bold cursor-pointer" title="Total Kartu Kuning (-1 poin per kartu)" on:click={() => handleSort("yellow")}>
              🟨 Kuning (-1)
            </th>
            <th class="py-3 px-2.5 text-center text-rose-400 font-bold cursor-pointer" title="Total Kartu Merah (-3 poin per kartu)" on:click={() => handleSort("red")}>
              🟥 Merah (-3)
            </th>
            <th class="py-3 px-3 text-center font-bold text-emerald-300 cursor-pointer" title="Skor Disiplin Fairplay (Makin tinggi semakin baik)" on:click={() => handleSort("fairplayScore")}>
              Poin Fairplay
            </th>
            <th class="py-3 px-3.5 text-center font-black text-brand-300 text-sm bg-brand-500/15 border-x border-brand-500/20 cursor-pointer" on:click={() => handleSort("computedPoints")}>
              Poin Liga
            </th>
            <th class="py-3 px-3 text-center">Status Disiplin</th>

          {:else if viewMode === "FORM"}
            <!-- Form & Streak -->
            <th class="py-3 px-3 text-center">Riwayat 5 Laga Terakhir</th>
            <th class="py-3 px-3 text-center font-bold text-teal-200" title="Persentase Kemenangan">% Menang</th>
            <th class="py-3 px-3 text-center font-mono" title="Clean Sheets / Tanpa Kebobolan">Clean Sheets</th>
            <th class="py-3 px-3.5 text-center font-black text-brand-300 text-sm bg-brand-500/15 border-x border-brand-500/20 cursor-pointer" on:click={() => handleSort("computedPoints")}>
              Poin Liga
            </th>
            <th class="py-3 px-3 text-center">Aksi</th>
          {/if}

        </tr>
      </thead>

      <!-- Table Body -->
      <tbody class="divide-y divide-brand-500/10">
        {#if filteredStandings.length === 0}
          <tr>
            <td colspan="15" class="py-8 text-center text-teal-200/60 text-xs">
              Tidak ada data tim yang cocok dengan pencarian "{searchQuery}".
            </td>
          </tr>
        {:else}
          {#each filteredStandings as row}
            <tr 
              class="hover:bg-brand-500/[0.08] transition-colors group"
            >
              <!-- Position / Rank -->
              <td class="py-3 px-3 text-center">
                <span class="text-teal-300/80 font-bold font-mono text-xs">{row.dynamicRank}</span>
              </td>

              <!-- Team Name & Logo -->
              <td class="py-3 px-4 font-semibold text-white">
                <button 
                  type="button" 
                  on:click={() => selectedTeamDetail = row}
                  class="flex items-center space-x-3 text-left hover:text-brand-300 transition group/team"
                >
                  <img 
                    src={row.academyLogo || '/pfd.jpeg'} 
                    alt={row.teamName} 
                    class="w-7 h-7 rounded-full object-cover border border-brand-500/30 shadow-sm group-hover/team:scale-105 transition-transform" 
                    on:error={(e) => { const img = e.currentTarget; if (img instanceof HTMLImageElement) img.src = '/pfd.jpeg'; }}
                  />
                  <div class="truncate max-w-[180px] sm:max-w-[240px]">
                    <span class="font-bold text-sm block group-hover/team:text-brand-300 transition-colors">{row.teamName}</span>
                    <span class="text-[10px] text-teal-200/60 flex items-center gap-1">
                      <span>{row.academyName || 'Akademi'}</span>
                      {#if row.city}
                        <span>• {row.city}</span>
                      {/if}
                    </span>
                  </div>
                </button>
              </td>

              <!-- Played -->
              <td class="py-3 px-2.5 text-center text-teal-100 font-mono font-bold">{row.played}</td>

              {#if viewMode === "FULL"}
                {#if pointRule === 'AAFI_3_2_1_0'}
                  <!-- AAFI Stats -->
                  <td class="py-3 px-2 text-center font-mono font-bold text-emerald-300 bg-emerald-500/[0.04]">{row.mn}</td>
                  <td class="py-3 px-2 text-center font-mono font-bold text-teal-300 bg-teal-500/[0.04]">{row.mp}</td>
                  <td class="py-3 px-2 text-center font-mono font-bold text-amber-300 bg-amber-500/[0.04]">{row.kp}</td>
                  <td class="py-3 px-2 text-center font-mono text-rose-300/80">{row.kn}</td>
                {:else}
                  <!-- FIFA Standard Stats -->
                  <td class="py-3 px-2 text-center font-mono font-bold text-emerald-300">{row.won}</td>
                  <td class="py-3 px-2 text-center font-mono text-amber-300">{row.drawn}</td>
                  <td class="py-3 px-2 text-center font-mono text-rose-300/80">{row.lost}</td>
                {/if}

                <td class="py-3 px-2 text-center font-mono text-teal-200/90">{row.goalsFor}</td>
                <td class="py-3 px-2 text-center font-mono text-teal-200/90">{row.goalsAgainst}</td>
                <td class="py-3 px-2 text-center font-mono font-bold {row.goalDifference > 0 ? 'text-emerald-400' : row.goalDifference < 0 ? 'text-rose-400' : 'text-slate-400'}">
                  {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                </td>

                <!-- Points Highlight Column -->
                <td class="py-3 px-3.5 text-center font-black text-brand-300 text-base font-mono bg-brand-500/10 border-x border-brand-500/20">
                  {row.computedPoints}
                </td>

                <!-- 5 Form Streak -->
                <td class="py-3 px-3 text-center hidden md:table-cell">
                  <div class="flex items-center justify-center space-x-1">
                    {#if row.form && row.form.length > 0}
                      {#each row.form as item, i}
                        <span 
                          class="w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center transition-transform hover:scale-110 shadow-sm cursor-help {item === 'W' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shadow-emerald-500/10' : item === 'D' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-amber-500/10' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-rose-500/10'}"
                          title="{item === 'W' ? 'Menang' : item === 'D' ? 'Seri' : 'Kalah'} (Laga #{i + 1})"
                        >
                          {item}
                        </span>
                      {/each}
                    {:else}
                      <span class="text-teal-400/40 text-[10px] italic">Belum bertanding</span>
                    {/if}
                  </div>
                </td>

              {:else if viewMode === "HOME_AWAY"}
                <!-- Home Stats -->
                <td class="py-3 px-2 text-center font-mono text-blue-200 bg-blue-500/[0.04] border-l border-blue-500/20">
                  {row.home?.played ?? 0}
                </td>
                <td class="py-3 px-2 text-center font-mono text-blue-200 bg-blue-500/[0.04]">
                  {row.home?.won ?? 0}-{row.home?.drawn ?? 0}-{row.home?.lost ?? 0}
                </td>
                <td class="py-3 px-2 text-center font-mono text-blue-200 bg-blue-500/[0.04]">
                  {row.home?.goalsFor ?? 0}-{row.home?.goalsAgainst ?? 0}
                </td>
                <td class="py-3 px-2.5 text-center font-mono font-bold text-blue-300 bg-blue-500/15 border-r border-blue-500/20">
                  {row.home?.points ?? 0}
                </td>

                <!-- Away Stats -->
                <td class="py-3 px-2 text-center font-mono text-purple-200 bg-purple-500/[0.04]">
                  {row.away?.played ?? 0}
                </td>
                <td class="py-3 px-2 text-center font-mono text-purple-200 bg-purple-500/[0.04]">
                  {row.away?.won ?? 0}-{row.away?.drawn ?? 0}-{row.away?.lost ?? 0}
                </td>
                <td class="py-3 px-2 text-center font-mono text-purple-200 bg-purple-500/[0.04]">
                  {row.away?.goalsFor ?? 0}-{row.away?.goalsAgainst ?? 0}
                </td>
                <td class="py-3 px-2.5 text-center font-mono font-bold text-purple-300 bg-purple-500/15 border-r border-purple-500/20">
                  {row.away?.points ?? 0}
                </td>

                <!-- Total Points -->
                <td class="py-3 px-3.5 text-center font-black text-brand-300 text-base font-mono bg-brand-500/10 border-x border-brand-500/20">
                  {row.computedPoints}
                </td>

              {:else if viewMode === "FAIRPLAY"}
                <!-- Discipline Breakdown -->
                <td class="py-3 px-2.5 text-center text-amber-300 font-mono font-bold">{row.yellow}</td>
                <td class="py-3 px-2.5 text-center text-rose-400 font-mono font-bold">{row.red}</td>
                <td class="py-3 px-3 text-center font-mono font-black text-emerald-300 text-sm">
                  {row.fairplayScore}
                </td>
                <td class="py-3 px-3.5 text-center font-black text-brand-300 text-base font-mono bg-brand-500/10 border-x border-brand-500/20">
                  {row.computedPoints}
                </td>
                <td class="py-3 px-3 text-center">
                  {#if row.red > 0}
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      Sanksi Disiplin
                    </span>
                  {:else if row.yellow > 2}
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Peringatan Kartu
                    </span>
                  {:else}
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Sangat Baik
                    </span>
                  {/if}
                </td>

              {:else if viewMode === "FORM"}
                <!-- Form Detail -->
                <td class="py-3 px-3 text-center">
                  <div class="flex items-center justify-center space-x-1">
                    {#if row.form && row.form.length > 0}
                      {#each row.form as item}
                        <span class="w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center {item === 'W' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40' : item === 'D' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'}">
                          {item}
                        </span>
                      {/each}
                    {:else}
                      <span class="text-teal-400/40 text-[10px]">N/A</span>
                    {/if}
                  </div>
                </td>
                <td class="py-3 px-3 text-center font-mono font-bold text-teal-200">
                  {row.played > 0 ? `${Math.round((row.won / row.played) * 100)}%` : '0%'}
                </td>
                <td class="py-3 px-3 text-center font-mono text-emerald-300 font-bold">
                  {row.cleanSheets ?? 0}
                </td>
                <td class="py-3 px-3.5 text-center font-black text-brand-300 text-base font-mono bg-brand-500/10 border-x border-brand-500/20">
                  {row.computedPoints}
                </td>
                <td class="py-3 px-3 text-center">
                  <button 
                    type="button" 
                    on:click={() => selectedTeamDetail = row}
                    class="px-2.5 py-1 rounded-lg bg-brand-500/15 hover:bg-brand-500/25 text-brand-300 border border-brand-400/30 text-[10px] font-bold transition"
                  >
                    Detail Laga &rarr;
                  </button>
                </td>
              {/if}

            </tr>
          {/each}
        {/if}
      </tbody>
    </table>
  </div>

  <!-- Regulatory Information Footer -->
  <div class="pt-4 border-t border-brand-500/15 flex flex-col md:flex-row items-start md:items-center justify-end gap-4 text-xs text-teal-200/70 relative z-10">
    <!-- Formula Breakdown & Tie-breaker -->
    <div class="flex flex-wrap items-center gap-3">
      {#if pointRule === 'AAFI_3_2_1_0'}
        <span class="text-[10px] text-brand-300 font-mono bg-navy-950 px-2.5 py-1 rounded-lg border border-brand-500/30">
          Rumus AAFI: <strong>(MN × 3) + (MP × 2) + (KP × 1)</strong>
        </span>
      {:else}
        <span class="text-[10px] text-teal-300 font-mono bg-navy-950 px-2.5 py-1 rounded-lg border border-brand-500/30">
          Rumus Standar: <strong>(M × 3) + (S × 1)</strong>
        </span>
      {/if}
      <span class="text-[10px] text-teal-300/80 font-mono bg-navy-950 px-2.5 py-1 rounded-lg border border-brand-500/30 flex items-center gap-1.5">
        <span class="text-brand-300 font-bold">Tie-Breaker:</span>
        <span class="text-teal-200">
          {tieBreakerOrder.map(r => r === 'H2H' ? 'Head-to-Head' : r === 'GD' ? 'Selisih Gol' : r === 'GF' ? 'Produktivitas Gol' : 'Fair Play').join(' ➔ ')}
        </span>
      </span>
    </div>
  </div>

</div>

<!-- Team Detail Modal / Slide-over -->
{#if selectedTeamDetail}
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-in fade-in duration-200">
    <div class="glass-panel w-full max-w-xl rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-5 bg-navy-900/95 relative max-h-[90vh] overflow-y-auto">
      
      <!-- Close Button -->
      <button 
        type="button"
        on:click={() => selectedTeamDetail = null}
        class="absolute top-5 right-5 w-8 h-8 rounded-full bg-navy-950 border border-brand-500/30 text-teal-300 hover:text-white flex items-center justify-center font-bold text-sm transition"
      >
        ✕
      </button>

      <!-- Modal Header -->
      <div class="flex items-center space-x-4 pr-10">
        <img 
          src={selectedTeamDetail.academyLogo || '/pfd.jpeg'} 
          alt={selectedTeamDetail.teamName} 
          class="w-14 h-14 rounded-2xl object-cover border-2 border-brand-500/40 shadow-lg"
          on:error={(e) => { const img = e.currentTarget; if (img instanceof HTMLImageElement) img.src = '/pfd.jpeg'; }}
        />
        <div>
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded-md bg-brand-500/20 text-brand-300 text-[10px] font-black border border-brand-400/30">
              Peringkat #{selectedTeamDetail.dynamicRank ?? selectedTeamDetail.position}
            </span>
            <span class="text-xs text-teal-300/80 font-bold">{selectedTeamDetail.city || 'Paser'}</span>
          </div>
          <h3 class="text-lg font-black text-white font-heading mt-0.5">{selectedTeamDetail.teamName}</h3>
          <p class="text-xs text-teal-200/60">{selectedTeamDetail.academyName || 'Akademi Futsal Anggota AAFI'}</p>
        </div>
      </div>

      <!-- Quick Stats Grid -->
      <div class="grid grid-cols-4 gap-2.5 text-center text-xs">
        <div class="p-3 rounded-2xl bg-navy-950 border border-brand-500/20">
          <span class="text-teal-300/60 text-[10px] block font-bold">Main</span>
          <span class="text-base font-black text-white font-mono">{selectedTeamDetail.played}</span>
        </div>
        <div class="p-3 rounded-2xl bg-navy-950 border border-brand-500/20">
          <span class="text-teal-300/60 text-[10px] block font-bold">Menang / Seri / Kalah</span>
          <span class="text-sm font-black text-emerald-400 font-mono">
            {selectedTeamDetail.won}-{selectedTeamDetail.drawn}-{selectedTeamDetail.lost}
          </span>
        </div>
        <div class="p-3 rounded-2xl bg-navy-950 border border-brand-500/20">
          <span class="text-teal-300/60 text-[10px] block font-bold">Gol (SG)</span>
          <span class="text-sm font-black text-teal-200 font-mono">
            {selectedTeamDetail.goalsFor}-{selectedTeamDetail.goalsAgainst} ({selectedTeamDetail.goalDifference > 0 ? `+${selectedTeamDetail.goalDifference}` : selectedTeamDetail.goalDifference})
          </span>
        </div>
        <div class="p-3 rounded-2xl bg-brand-500/15 border border-brand-500/30">
          <span class="text-brand-300/80 text-[10px] block font-black">Total Poin</span>
          <span class="text-lg font-black text-brand-300 font-mono">{selectedTeamDetail.computedPoints}</span>
        </div>
      </div>

      <!-- Recent Matches List -->
      <div class="space-y-2">
        <h4 class="text-xs font-black text-teal-300 uppercase tracking-wider flex items-center gap-1.5">
          <span>⚽ Riwayat Pertandingan di Liga</span>
        </h4>

        {#if selectedTeamDetail.recentMatches && selectedTeamDetail.recentMatches.length > 0}
          <div class="space-y-2">
            {#each selectedTeamDetail.recentMatches as rm}
              <div class="p-3 rounded-2xl bg-navy-950/80 border border-brand-500/15 flex items-center justify-between text-xs">
                <div class="flex items-center space-x-3">
                  <span class="w-6 h-6 rounded-md font-black text-xs flex items-center justify-center {rm.result === 'W' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40' : rm.result === 'D' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'}">
                    {rm.result}
                  </span>
                  <div>
                    <span class="font-bold text-white block">
                      {rm.isHome ? 'vs' : '@'} {rm.opponentName}
                    </span>
                    <span class="text-[10px] text-teal-200/50">{rm.date || 'Laga Pekanan'} • {rm.isHome ? 'Kandang' : 'Tandang'}</span>
                  </div>
                </div>

                <div class="font-mono font-black text-sm px-3 py-1 rounded-xl bg-navy-900 border border-brand-500/20 text-white">
                  {rm.teamScore} - {rm.opponentScore}
                </div>
              </div>
            {/each}
          </div>
        {:else}
          <div class="p-4 rounded-2xl bg-navy-950/40 border border-brand-500/10 text-center text-teal-200/50 text-xs">
            Tim ini belum memiliki riwayat pertandingan yang telah selesai (FT).
          </div>
        {/if}
      </div>

      <!-- Discipline Stats Breakdown -->
      <div class="p-3.5 rounded-2xl bg-navy-950/60 border border-brand-500/20 flex items-center justify-between text-xs">
        <div class="flex items-center space-x-3">
          <span class="text-base">⚖️</span>
          <div>
            <strong class="text-white block">Catatan Disiplin Fairplay</strong>
            <span class="text-[10px] text-teal-200/60">🟨 {selectedTeamDetail.yellow} Kuning • 🟥 {selectedTeamDetail.red} Merah</span>
          </div>
        </div>
        <div class="text-right">
          <span class="text-xs font-black text-emerald-300 block font-mono">Skor: {selectedTeamDetail.fairplayScore}</span>
          <span class="text-[10px] text-teal-200/50">Fairplay Points</span>
        </div>
      </div>

      <!-- Action Footer -->
      <div class="pt-2 flex justify-end">
        <button 
          type="button" 
          on:click={() => selectedTeamDetail = null}
          class="px-4 py-2 rounded-xl bg-brand-500 text-navy-950 font-black text-xs hover:bg-brand-400 transition"
        >
          Tutup
        </button>
      </div>

    </div>
  </div>
{/if}

<!-- ================= OFFICIAL PRINTABLE STANDINGS SHEET (EXECUTIVE A4 LANDSCAPE) ================= -->
<div class="hidden print:block official-standings-print-sheet bg-white text-slate-900 font-sans text-[8px] leading-tight">
  
  <!-- 1. KOP SURAT RESMI AFI KABUPATEN PASER & FFI -->
  <div class="pb-1 mb-1 border-b-2 border-slate-950">
    <div class="flex items-center justify-between gap-3">
      <!-- Logo FFI Kiri -->
      <div class="flex items-center justify-center shrink-0">
        <img src="/ffilogo.png" alt="FFI Logo" class="h-10 w-auto max-w-[110px] object-contain" />
      </div>

      <!-- Teks Kop Tengah Resmi Paser -->
      <div class="text-center flex-1 space-y-0.5 px-2">
        <h1 class="text-sm font-black tracking-tight uppercase font-heading text-slate-950 leading-tight">
          ASOSIASI FUTSAL INDONESIA (AFI) KABUPATEN PASER
        </h1>
        <div class="text-[9px] font-black text-[#002d80] uppercase tracking-wider">
          🏆 REKAPITULASI KLASEMEN RESMI PERTANDINGAN LIGA
        </div>
        <p class="text-[7.5px] text-slate-700 leading-tight">
          Jln. D.I. Panjaitan (Kompleks GOR Sadurengas), Kel. Tanah Grogot, Kec. Tanah Grogot • Telp. 0853-5055-4113 • Tana Paser
        </p>
      </div>

      <!-- Kotak Kategori Usia -->
      <div class="w-24 py-1 rounded bg-blue-50 border-2 border-blue-400 text-blue-950 flex flex-col items-center justify-center font-mono shadow-xs text-center shrink-0">
        <span class="text-[6.5px] font-extrabold uppercase text-blue-800 tracking-wider">KOMPETISI</span>
        <span class="text-[9.5px] font-black text-[#002d80] leading-none my-0.5">{title.includes('U1') || title.includes('U-') ? title.split('(')[1]?.replace(')', '') || 'LIGA AAFI' : 'AAFI 2026'}</span>
        <span class="text-[6px] text-slate-600 font-bold border-t border-blue-200 w-full pt-0.5">RESMI PASER</span>
      </div>
    </div>
  </div>

  <!-- 2. JUDUL DOKUMEN & SUB-META -->
  <div class="flex items-center justify-between py-1 px-2 mb-1.5 bg-[#002d80] text-white rounded text-[8px] font-bold">
    <div class="flex items-center space-x-2">
      <span class="font-black tracking-wider uppercase text-amber-300">📋 {title}</span>
    </div>
    <div class="text-right font-mono text-[7.5px] text-blue-100">
      <span>Sistem Poin: <strong>{pointRule === 'AAFI_3_2_1_0' ? 'AAFI 3-2-1-0 (Shootout)' : 'Standar FIFA (3-1-0)'}</strong></span> • 
      <span>Tanggal Cetak: <strong>{new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</strong></span>
    </div>
  </div>

  <!-- 3. TABEL KLASEMEN RESMI CETAK (HIGH CONTRAST) -->
  <div class="border border-slate-400 rounded overflow-hidden mb-1.5 shadow-xs">
    <table class="w-full text-left text-[8px] border-collapse">
      <thead class="bg-[#002266] text-white font-bold uppercase text-[7.5px] border-b border-slate-900">
        <tr>
          <th class="py-1 px-1.5 text-center w-8 border-r border-blue-800">POS</th>
          <th class="py-1 px-2 border-r border-blue-800">KLUB / TIM AKADEMI</th>
          <th class="py-1 px-1.5 text-center w-10 border-r border-blue-800">MAIN</th>
          {#if pointRule === 'AAFI_3_2_1_0'}
            <th class="py-1 px-1 text-center w-8 bg-blue-900/60 border-r border-blue-800 text-emerald-300" title="Menang Normal (3)">MN</th>
            <th class="py-1 px-1 text-center w-8 bg-blue-900/60 border-r border-blue-800 text-teal-300" title="Menang Penalti (2)">MP</th>
            <th class="py-1 px-1 text-center w-8 bg-blue-900/60 border-r border-blue-800 text-amber-300" title="Kalah Penalti (1)">KP</th>
            <th class="py-1 px-1 text-center w-8 bg-blue-900/60 border-r border-blue-800 text-rose-300" title="Kalah Normal (0)">KN</th>
          {:else}
            <th class="py-1 px-1 text-center w-8 border-r border-blue-800 text-emerald-300">M</th>
            <th class="py-1 px-1 text-center w-8 border-r border-blue-800 text-amber-300">S</th>
            <th class="py-1 px-1 text-center w-8 border-r border-blue-800 text-rose-300">K</th>
          {/if}
          <th class="py-1 px-1 text-center w-8 border-r border-blue-800 font-mono">GM</th>
          <th class="py-1 px-1 text-center w-8 border-r border-blue-800 font-mono">GK</th>
          <th class="py-1 px-1.5 text-center w-9 border-r border-blue-800 font-mono font-black">SG</th>
          <th class="py-1 px-2 text-center w-12 bg-amber-400 text-navy-950 font-black text-[9px] border-r border-amber-500">POIN</th>
          <th class="py-1 px-1.5 text-center w-10 border-r border-blue-800">🟨/🟥</th>
          <th class="py-1 px-1.5 text-center w-12 border-r border-blue-800">FAIRPLAY</th>
          <th class="py-1 px-2 text-center w-24">5 LAGA TERAKHIR</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-300 text-slate-900 font-medium">
        {#each filteredStandings as r, idx}
          <tr class="{idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'} {idx < 3 ? 'font-bold' : ''}">
            <td class="py-1 px-1.5 text-center font-mono border-r border-slate-200 {idx === 0 ? 'bg-amber-100 text-amber-900 font-black' : idx === 1 ? 'bg-slate-200 text-slate-900 font-black' : idx === 2 ? 'bg-amber-50 text-amber-800 font-black' : ''}">
              {idx + 1}
            </td>
            <td class="py-1 px-2 border-r border-slate-200">
              <span class="font-bold text-slate-950">{r.teamName}</span>
              <span class="text-[7px] text-slate-500 ml-1">({r.city || 'Paser'})</span>
            </td>
            <td class="py-1 px-1.5 text-center font-mono border-r border-slate-200 font-bold">{r.played}</td>
            {#if pointRule === 'AAFI_3_2_1_0'}
              <td class="py-1 px-1 text-center font-mono border-r border-slate-200 text-emerald-800 font-bold">{r.mn}</td>
              <td class="py-1 px-1 text-center font-mono border-r border-slate-200 text-teal-800 font-bold">{r.mp}</td>
              <td class="py-1 px-1 text-center font-mono border-r border-slate-200 text-amber-800 font-bold">{r.kp}</td>
              <td class="py-1 px-1 text-center font-mono border-r border-slate-200 text-rose-800 font-bold">{r.kn}</td>
            {:else}
              <td class="py-1 px-1 text-center font-mono border-r border-slate-200 text-emerald-800">{r.won}</td>
              <td class="py-1 px-1 text-center font-mono border-r border-slate-200 text-amber-800">{r.drawn}</td>
              <td class="py-1 px-1 text-center font-mono border-r border-slate-200 text-rose-800">{r.lost}</td>
            {/if}
            <td class="py-1 px-1 text-center font-mono border-r border-slate-200">{r.goalsFor}</td>
            <td class="py-1 px-1 text-center font-mono border-r border-slate-200">{r.goalsAgainst}</td>
            <td class="py-1 px-1.5 text-center font-mono font-black border-r border-slate-200 {r.goalDifference > 0 ? 'text-emerald-700' : r.goalDifference < 0 ? 'text-rose-700' : 'text-slate-700'}">
              {r.goalDifference > 0 ? `+${r.goalDifference}` : r.goalDifference}
            </td>
            <td class="py-1 px-2 text-center font-mono font-black text-[9px] bg-blue-50 text-[#002d80] border-r border-slate-300">
              {r.computedPoints}
            </td>
            <td class="py-1 px-1.5 text-center font-mono text-[7px] border-r border-slate-200">
              {r.yellow}K / {r.red}M
            </td>
            <td class="py-1 px-1.5 text-center font-mono font-bold text-[7.5px] border-r border-slate-200 {r.fairplayScore < 0 ? 'text-rose-700' : 'text-emerald-700'}">
              {r.fairplayScore}
            </td>
            <td class="py-1 px-2 text-center">
              <div class="flex items-center justify-center space-x-0.5">
                {#each (r.recentMatches || []).slice(0, 5) as rm}
                  <span class="w-3.5 h-3.5 rounded-xs text-[6.5px] font-mono font-bold flex items-center justify-center text-white {rm.result === 'W' ? 'bg-emerald-600' : rm.result === 'D' ? 'bg-amber-600' : 'bg-rose-600'}">
                    {rm.result}
                  </span>
                {/each}
              </div>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <!-- 4. FOOTER REGULASI & URUTAN TIE-BREAKER -->
  <div class="grid grid-cols-2 gap-2 text-[7.5px] border border-slate-300 rounded p-1.5 bg-slate-50 text-slate-700 mt-auto">
    <div>
      <strong class="text-slate-950 block text-[8px]">⚡ Aturan Penghitungan Poin AAFI:</strong>
      <span>Menang Normal (MN) = 3 Poin • Menang Penalti (MP) = 2 Poin • Kalah Penalti (KP) = 1 Poin • Kalah Normal (KN) = 0 Poin</span>
    </div>
    <div>
      <strong class="text-slate-950 block text-[8px]">⚖️ Kriteria Penentuan Peringkat (Tie-Breaker):</strong>
      <span>Total Poin ➔ Head-to-Head (H2H) ➔ Selisih Gol (SG) ➔ Produktivitas Gol (GM) ➔ Nilai Fairplay Kartu</span>
    </div>
  </div>

</div>

<style>
  @media print {
    .official-standings-print-sheet {
      width: 286mm !important;
      max-width: 286mm !important;
      height: 198mm !important;
      max-height: 198mm !important;
      padding: 1.5mm 2mm !important;
      margin: 0 auto !important;
      border: none !important;
      box-shadow: none !important;
      page-break-inside: avoid !important;
      page-break-before: avoid !important;
      page-break-after: avoid !important;
      break-inside: avoid !important;
      overflow: hidden !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
    }
  }
</style>

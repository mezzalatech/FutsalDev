<script lang="ts">
  import type { StandingRow, PointSystemRule } from "../types";
  
  export let standings: StandingRow[] = [];
  export let title = "Klasemen Sementara Liga AAFI 2026";
  export let allowRuleSwitch = true;
  export let pointRule: PointSystemRule = "AAFI_3_2_1_0"; // default to AAFI

  let viewMode: "STANDARD" | "FAIRPLAY" = "STANDARD";

  // Re-calculate points dynamically based on selected rule
  $: computedStandings = standings.map(row => {
    let pts = 0;
    const mn = row.regularWon ?? row.won;
    const mp = row.penaltyWon ?? 0;
    const kp = row.penaltyLost ?? 0;
    const kn = row.regularLost ?? row.lost;

    if (pointRule === "AAFI_3_2_1_0") {
      // Menang Normal = 3, Menang Penalti = 2, Kalah Penalti = 1, Kalah Normal = 0
      pts = (mn * 3) + (mp * 2) + (kp * 1) + (kn * 0);
    } else {
      // Standar FIFA: Menang = 3, Imbang = 1, Kalah = 0
      pts = (row.won * 3) + (row.drawn * 1);
    }

    const yellow = row.yellowCards ?? 0;
    const red = row.redCards ?? 0;
    const fairplayScore = (yellow * -1) + (red * -3);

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
  }).sort((a, b) => {
    // Sort by: Points -> Goal Difference -> Goals For -> Fairplay
    if (b.computedPoints !== a.computedPoints) return b.computedPoints - a.computedPoints;
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return b.fairplayScore - a.fairplayScore;
  }).map((row, idx) => ({ ...row, dynamicRank: idx + 1 }));
</script>

<div class="glass-panel rounded-3xl p-6 border border-brand-500/20 shadow-2xl space-y-4">
  
  <!-- Table Header & Controls -->
  <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center pb-4 border-b border-brand-500/15 gap-4">
    <div>
      <div class="flex items-center space-x-2">
        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider {pointRule === 'AAFI_3_2_1_0' ? 'bg-brand-500/20 text-brand-300 border border-brand-400/30' : 'bg-blue-500/20 text-blue-300 border border-blue-400/30'}">
          {pointRule === 'AAFI_3_2_1_0' ? 'Aturan Khusus AAFI (3-2-1-0)' : 'Aturan Standar FIFA (3-1-0)'}
        </span>
      </div>
      <h3 class="text-lg font-bold text-white font-heading mt-1">{title}</h3>
      <p class="text-xs text-teal-200/60">
        {#if pointRule === 'AAFI_3_2_1_0'}
          Menang Normal: <strong>3 Poin</strong> • Menang Penalti: <strong>2 Poin</strong> • Kalah Penalti: <strong>1 Poin</strong> • Kalah Normal: <strong>0 Poin</strong>
        {:else}
          Menang: <strong>3 Poin</strong> • Imbang: <strong>1 Poin</strong> • Kalah: <strong>0 Poin</strong>
        {/if}
      </p>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      {#if allowRuleSwitch}
        <!-- Point Rule Switcher -->
        <div class="flex bg-navy-950 p-1 rounded-2xl border border-brand-500/20">
          <button 
            type="button"
            on:click={() => pointRule = "AAFI_3_2_1_0"}
            class="px-3 py-1.5 text-xs rounded-xl font-bold transition {pointRule === 'AAFI_3_2_1_0' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-md' : 'text-teal-200/70 hover:text-white'}"
            title="Sistem Poin AAFI: MN(3), MP(2), KP(1), KN(0)"
          >
            ⚡ AAFI (3-2-1-0)
          </button>
          <button 
            type="button"
            on:click={() => pointRule = "STANDARD_3_1_0"}
            class="px-3 py-1.5 text-xs rounded-xl font-bold transition {pointRule === 'STANDARD_3_1_0' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-md' : 'text-teal-200/70 hover:text-white'}"
            title="Sistem Poin Standar: M(3), S(1), K(0)"
          >
            🌐 Standar (3-1-0)
          </button>
        </div>
      {/if}

      <!-- View Mode (Standard vs Fairplay) -->
      <button 
        type="button"
        on:click={() => viewMode = viewMode === "STANDARD" ? "FAIRPLAY" : "STANDARD"}
        class="px-3 py-1.5 text-xs rounded-xl transition font-bold border {viewMode === 'FAIRPLAY' ? 'bg-emerald-500 text-navy-950 border-emerald-400 shadow-md font-black' : 'bg-navy-900 border-brand-500/30 text-teal-200 hover:bg-navy-800'}"
      >
        {viewMode === "FAIRPLAY" ? '✓ Skor Fairplay Aktif' : '⚖️ Cek Fairplay'}
      </button>
    </div>
  </div>

  <!-- Standings Table Container -->
  <div class="overflow-x-auto rounded-2xl border border-brand-500/15">
    <table class="w-full text-left text-xs">
      <thead class="bg-navy-950 text-teal-300 font-bold uppercase tracking-wider text-[11px] border-b border-brand-500/20">
        <tr>
          <th class="py-3 px-3 text-center w-10">Pos</th>
          <th class="py-3 px-4">Klub / Tim Akademi</th>
          <th class="py-3 px-2 text-center" title="Total Pertandingan Dimainkan">Main</th>
          
          {#if pointRule === 'AAFI_3_2_1_0'}
            <!-- AAFI 4-Columns Breakdown -->
            <th class="py-3 px-2 text-center text-emerald-400 font-bold" title="Menang Waktu Normal (3 Poin)">MN (3)</th>
            <th class="py-3 px-2 text-center text-teal-300 font-bold" title="Menang Adu Penalti (2 Poin)">MP (2)</th>
            <th class="py-3 px-2 text-center text-amber-300 font-bold" title="Kalah Adu Penalti (1 Poin)">KP (1)</th>
            <th class="py-3 px-2 text-center text-rose-400 font-bold" title="Kalah Waktu Normal (0 Poin)">KN (0)</th>
          {:else}
            <!-- FIFA Standard 3-Columns Breakdown -->
            <th class="py-3 px-2 text-center text-emerald-400 font-bold" title="Menang (3 Poin)">M</th>
            <th class="py-3 px-2 text-center text-amber-300 font-bold" title="Seri / Imbang (1 Poin)">S</th>
            <th class="py-3 px-2 text-center text-rose-400 font-bold" title="Kalah (0 Poin)">K</th>
          {/if}

          <th class="py-3 px-2 text-center font-mono" title="Gol Memasukkan - Gol Kemasukan">GM-GK</th>
          <th class="py-3 px-2 text-center font-mono" title="Selisih Gol">SG</th>
          <th class="py-3 px-3 text-center font-black text-brand-300 text-sm bg-brand-500/10 border-x border-brand-500/20">Poin</th>

          {#if viewMode === "FAIRPLAY"}
            <th class="py-3 px-2 text-center text-amber-300">🟨 (-1)</th>
            <th class="py-3 px-2 text-center text-rose-400">🟥 (-3)</th>
            <th class="py-3 px-3 text-center font-bold text-emerald-300">Fairplay</th>
          {:else}
            <th class="py-3 px-3 text-center hidden md:table-cell">5 Laga Terakhir</th>
          {/if}
        </tr>
      </thead>
      <tbody class="divide-y divide-brand-500/10">
        {#each computedStandings as row}
          <tr class="hover:bg-brand-500/[0.06] transition {row.dynamicRank <= 2 ? 'bg-brand-500/[0.03]' : ''}">
            
            <!-- Dynamic Rank -->
            <td class="py-3 px-3 text-center">
              {#if row.dynamicRank <= 2}
                <span class="w-6 h-6 rounded-full bg-gradient-to-tr from-brand-600 to-brand-400 text-navy-950 font-black text-xs inline-flex items-center justify-center shadow-md shadow-brand-500/30">
                  {row.dynamicRank}
                </span>
              {:else}
                <span class="text-teal-300/60 font-bold font-mono">{row.dynamicRank}</span>
              {/if}
            </td>

            <!-- Team Name & Logo -->
            <td class="py-3 px-4 font-semibold text-white flex items-center space-x-2.5">
              <img src={row.academyLogo} alt={row.teamName} class="w-7 h-7 rounded-full object-cover border border-brand-500/30 shadow-sm" />
              <span class="truncate max-w-[200px] font-bold">{row.teamName}</span>
            </td>

            <td class="py-3 px-2 text-center text-teal-100/90 font-mono">{row.played}</td>

            {#if pointRule === 'AAFI_3_2_1_0'}
              <!-- AAFI Stats -->
              <td class="py-3 px-2 text-center font-mono font-bold text-emerald-300 bg-emerald-500/5">{row.mn}</td>
              <td class="py-3 px-2 text-center font-mono font-bold text-teal-300 bg-teal-500/5">{row.mp}</td>
              <td class="py-3 px-2 text-center font-mono font-bold text-amber-300 bg-amber-500/5">{row.kp}</td>
              <td class="py-3 px-2 text-center font-mono text-rose-300/80">{row.kn}</td>
            {:else}
              <!-- Standard Stats -->
              <td class="py-3 px-2 text-center font-mono font-bold text-emerald-300">{row.won}</td>
              <td class="py-3 px-2 text-center font-mono text-amber-300">{row.drawn}</td>
              <td class="py-3 px-2 text-center font-mono text-rose-300/80">{row.lost}</td>
            {/if}

            <td class="py-3 px-2 text-center font-mono text-teal-200/80">{row.goalsFor}-{row.goalsAgainst}</td>
            <td class="py-3 px-2 text-center font-mono font-bold {row.goalDifference > 0 ? 'text-brand-300' : row.goalDifference < 0 ? 'text-rose-400' : 'text-slate-400'}">
              {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
            </td>
            
            <!-- Calculated Total Points -->
            <td class="py-3 px-3 text-center font-black text-brand-300 text-base font-mono bg-brand-500/10 border-x border-brand-500/20">
              {row.computedPoints}
            </td>

            {#if viewMode === "FAIRPLAY"}
              <td class="py-3 px-2 text-center text-amber-300 font-mono">{row.yellow}</td>
              <td class="py-3 px-2 text-center text-rose-400 font-mono">{row.red}</td>
              <td class="py-3 px-3 text-center font-mono font-bold text-emerald-300">
                {row.fairplayScore}
              </td>
            {:else}
              <!-- 5 Laga Terakhir -->
              <td class="py-3 px-3 text-center hidden md:table-cell">
                <div class="flex items-center justify-center space-x-1">
                  {#if row.form}
                    {#each row.form as item}
                      <span class="w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center {item === 'W' ? 'bg-brand-500/20 text-brand-300 border border-brand-400/40' : item === 'D' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'}">
                        {item}
                      </span>
                    {/each}
                  {/if}
                </div>
              </td>
            {/if}

          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <!-- Legend Footer -->
  <div class="pt-3 border-t border-brand-500/15 flex flex-wrap items-center justify-between gap-3 text-xs text-teal-200/70">
    <div class="flex flex-wrap items-center gap-4">
      <div class="flex items-center space-x-1.5">
        <span class="w-2.5 h-2.5 rounded-full bg-brand-400 shadow-sm shadow-brand-400"></span>
        <span>Zona Lolos Babak Gugur / Semifinal</span>
      </div>
      {#if pointRule === 'AAFI_3_2_1_0'}
        <span class="text-[10px] text-brand-300/80 font-mono bg-navy-950 px-2 py-0.5 rounded border border-brand-500/20">
          Rumus: (MN x 3) + (MP x 2) + (KP x 1)
        </span>
      {:else}
        <span class="text-[10px] text-teal-300/80 font-mono bg-navy-950 px-2 py-0.5 rounded border border-brand-500/20">
          Rumus: (Menang x 3) + (Seri x 1)
        </span>
      {/if}
    </div>

    <div class="text-[11px] text-teal-300/60 italic">
      *Tie-breaker: Poin &rarr; Selisih Gol &rarr; Produktivitas Gol &rarr; Skor Fairplay
    </div>
  </div>

</div>

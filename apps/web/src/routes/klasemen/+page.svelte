<script lang="ts">
  import { onMount } from "svelte";
  import StandingsTable from "$lib/components/StandingsTable.svelte";
  import TopScorers from "$lib/components/TopScorers.svelte";
  import TournamentBracket from "$lib/components/TournamentBracket.svelte";
  import { 
    standingsStore, 
    matchesStore, 
    academiesStore, 
    playersStore, 
    competitionsStore,
    computeStandingsFromMatches, 
    computeTopScorers, 
    computeFairplay, 
    computeSuspensions, 
    syncStandings 
  } from "$lib/stores/futsal";
  import { fetchFullStandings } from "$lib/api";
  import type { PointSystemRule, StandingRow, Competition } from "$lib/types";

  // Tab State: 'STANDINGS' | 'TOPSCORER' | 'FAIRPLAY' | 'H2H' | 'BRACKET'
  let activeTab: "STANDINGS" | "TOPSCORER" | "FAIRPLAY" | "H2H" | "BRACKET" = "STANDINGS";

  // 1. Sort all competitions from newest to oldest (by startDate or season)
  $: sortedCompetitions = [...($competitionsStore || [])].sort((a, b) => {
    const timeA = new Date(a.startDate || `${a.season || '2025'}-01-01`).getTime();
    const timeB = new Date(b.startDate || `${b.season || '2025'}-01-01`).getTime();
    return timeB - timeA;
  });

  let selectedCompetitionId = "";
  $: if (!selectedCompetitionId && sortedCompetitions.length > 0) {
    selectedCompetitionId = sortedCompetitions[0].id;
  }
  $: activeCompetition = sortedCompetitions.find(c => c.id === selectedCompetitionId) || sortedCompetitions[0];

  // 2. Filter matches for the selected competition
  $: activeCompetitionMatches = ($matchesStore || []).filter(m => {
    if (!activeCompetition) return true;
    const matchByCompId = m.competitionId === activeCompetition.id;
    const matchByTitle = m.competitionTitle && activeCompetition.title && m.competitionTitle.toLowerCase().includes(activeCompetition.title.toLowerCase());
    const matchByCategory = !m.competitionId && activeCompetition.ageCategory && m.ageCategory === activeCompetition.ageCategory;
    return matchByCompId || matchByTitle || matchByCategory;
  });

  // 3. Standings Data directly from $standingsStore (Single Source of Truth from Admin Panel)
  $: displayedStandings = (() => {
    if (!$standingsStore || $standingsStore.length === 0) return [];
    if (!activeCompetition || selectedCompetitionId === "ALL") return $standingsStore;
    const filtered = $standingsStore.filter(s => 
      !s.competitionId || 
      s.competitionId === activeCompetition.id ||
      (s.ageCategory && activeCompetition.ageCategory && s.ageCategory.toUpperCase() === activeCompetition.ageCategory.toUpperCase())
    );
    return filtered.length > 0 ? filtered : $standingsStore;
  })();

  // 4. Top Scorers, Fairplay, & Disciplinary Data from Admin Panel
  $: topScorersList = (() => {
    const fromPlayers = ($playersStore || [])
      .filter(p => (Number(p.goals) || 0) > 0)
      .map(p => ({
        playerId: p.id,
        playerName: p.fullName || (p as any).name || "Pemain Paser",
        teamName: p.teamName || p.academyName || "Akademi Paser",
        photoUrl: p.photoUrl,
        jerseyNumber: p.jerseyNumber,
        goals: Number(p.goals || 0),
        assists: Number(p.assists || 0)
      }))
      .sort((a, b) => b.goals - a.goals || b.assists - a.assists);
    return fromPlayers.length > 0 ? fromPlayers : computeTopScorers(activeCompetitionMatches, $playersStore, $academiesStore);
  })();

  $: fairplayList = computeFairplay(activeCompetitionMatches.length > 0 ? activeCompetitionMatches : $matchesStore, $academiesStore);
  $: suspensionsList = computeSuspensions(activeCompetitionMatches.length > 0 ? activeCompetitionMatches : $matchesStore, $playersStore);

  // Dynamic Highlights for active competition
  $: leader = displayedStandings[0] || { teamName: "Vamos Academy U-16", points: 9, won: 3 };
  $: topScorerLeader = topScorersList[0] || { playerName: "M. Rizky Pratama", teamName: "TPFA", goals: 8, assists: 3 };
  $: fairplayLeader = fairplayList[0] || { academyName: "TPFA Futsal Academy", yellowCards: 2, redCards: 0 };

  // Dynamic H2H Match Score for active competition
  function getH2HResult(homeAcadId: string, awayAcadId: string) {
    if (homeAcadId === awayAcadId) return "—";
    const m = (activeCompetitionMatches.length > 0 ? activeCompetitionMatches : $matchesStore).find(match => 
      (match.homeTeam?.id === homeAcadId || match.homeTeam?.academyId === homeAcadId || (match.homeTeam?.name && match.homeTeam.name.toLowerCase().includes(homeAcadId.replace('acad-', '').toLowerCase()))) &&
      (match.awayTeam?.id === awayAcadId || match.awayTeam?.academyId === awayAcadId || (match.awayTeam?.name && match.awayTeam.name.toLowerCase().includes(awayAcadId.replace('acad-', '').toLowerCase()))) &&
      (match.status === "FINISHED" || match.status === "FT" || match.status === "LIVE")
    );
    if (m) {
      return `${m.homeScore} - ${m.awayScore}`;
    }
    return "vs";
  }
</script>

<svelte:head>
  <title>Klasemen Semua Kompetisi & Top Skor | Paser Futsal Dev</title>
  <meta name="description" content="Tabel klasemen lengkap seluruh kompetisi futsal Paser dari musim terbaru ke yang lama, rekor top skor, dan fairplay." />
</svelte:head>

<div class="relative w-full overflow-hidden bg-[#fafafa] min-h-screen pt-24 pb-20 px-6">
  <div class="max-w-[1440px] mx-auto space-y-8">
    
    <!-- Hero Header Banner with Competition Context -->
    <div class="bg-gradient-to-br from-[#081838] via-[#06142e] to-[#030a17] text-[#fafafa] rounded-3xl p-8 sm:p-10 shadow-2xl border-2 border-brand-500/20 space-y-4">
      <div class="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider font-host-grotesk border border-brand-400/30">
        <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span>📊 Pusat Klasemen & Statistik Terpadu</span>
      </div>
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-white">
            {activeCompetition?.title || 'Klasemen Semua Kompetisi'}
          </h1>
          <p class="font-host-grotesk text-teal-100/70 text-sm sm:text-base max-w-3xl mt-1">
            {activeCompetition?.description || 'Daftar peringkat, rekor gol, catatan kartu disiplin, dan skema pertandingan seluruh kompetisi resmi Paser Futsal Dev.'}
          </p>
        </div>
        <div class="flex-shrink-0 flex items-center space-x-2">
          <span class="px-3 py-1.5 rounded-xl bg-brand-500/20 text-brand-300 text-xs font-bold font-host-grotesk border border-brand-400/30">
            Musim {activeCompetition?.season || '2026'}
          </span>
          <span class="px-3 py-1.5 rounded-xl {activeCompetition?.status === 'ONGOING' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' : 'bg-white/10 text-white/70 border border-white/15'} text-xs font-bold font-host-grotesk">
            {activeCompetition?.status === 'ONGOING' ? '🟢 SEDANG BERLANGSUNG' : activeCompetition?.status === 'FINISHED' ? '🏁 SELESAI' : '📅 PENDAFTARAN'}
          </span>
        </div>
      </div>
    </div>

    <!-- Multi-Competition Selector Bar (Urutan Terbaru ke Lama) -->
    <div class="bg-white rounded-3xl p-5 sm:p-6 border border-black/10 shadow-md space-y-3">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-black/10">
        <div class="flex items-center space-x-2">
          <span class="text-base">🏆</span>
          <span class="text-xs font-bold uppercase tracking-wider font-host-grotesk text-black">
            Pilih Kompetisi (Terbaru &rarr; Terdahulu):
          </span>
        </div>
        <span class="text-[11px] text-black/50 font-host-grotesk font-semibold">
          Total {sortedCompetitions.length} Kompetisi Tersedia
        </span>
      </div>

      <!-- Horizontal Competition Pills -->
      <div class="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-thin">
        {#each sortedCompetitions as comp, idx}
          <button 
            type="button"
            on:click={() => selectedCompetitionId = comp.id}
            class="flex-shrink-0 p-3.5 rounded-2xl text-left transition duration-200 border flex items-center space-x-3 group {selectedCompetitionId === comp.id ? 'bg-gradient-to-r from-[#081838] to-[#040e24] text-white border-brand-400 shadow-lg' : 'bg-[#fafafa] hover:bg-black/5 text-black border-black/10'}"
          >
            <span class="w-8 h-8 rounded-xl font-tilt-warp text-xs flex items-center justify-center {selectedCompetitionId === comp.id ? 'bg-brand-500 text-white shadow-md' : 'bg-black/10 text-black/70'}">
              #{idx + 1}
            </span>
            <div>
              <div class="font-bold text-xs sm:text-sm font-host-grotesk line-clamp-1 {selectedCompetitionId === comp.id ? 'text-white' : 'text-black'}">
                {comp.title}
              </div>
              <div class="text-[10px] font-host-grotesk flex items-center space-x-2 mt-0.5 {selectedCompetitionId === comp.id ? 'text-teal-200/80' : 'text-black/50'}">
                <span class="font-bold uppercase text-brand-500">{comp.ageCategory}</span>
                <span>•</span>
                <span>Musim {comp.season}</span>
                <span>•</span>
                <span>{comp.status === 'ONGOING' ? 'Live' : comp.status === 'FINISHED' ? 'Final' : 'Upcoming'}</span>
              </div>
            </div>
          </button>
        {/each}
      </div>
    </div>

    <!-- Quick Highlights Cards -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div class="bg-white p-5 rounded-2xl border border-black/10 shadow-sm space-y-1">
        <span class="text-[11px] font-bold text-black/50 uppercase font-host-grotesk">Pemuncak Klasemen</span>
        <div class="font-tilt-warp text-xl sm:text-2xl text-black truncate">{leader.teamName}</div>
        <span class="text-xs text-emerald-600 font-bold font-host-grotesk">{leader.points || 0} Poin • {leader.won || 0} Menang</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-black/10 shadow-sm space-y-1">
        <span class="text-[11px] font-bold text-black/50 uppercase font-host-grotesk">Top Skor Sementara</span>
        <div class="font-tilt-warp text-xl sm:text-2xl text-black truncate">{topScorerLeader.playerName}</div>
        <span class="text-xs text-rose-600 font-bold font-host-grotesk">{topScorerLeader.goals} Gol • {topScorerLeader.assists || 0} Assist</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-black/10 shadow-sm space-y-1">
        <span class="text-[11px] font-bold text-black/50 uppercase font-host-grotesk">Tim Ter-Fairplay</span>
        <div class="font-tilt-warp text-xl sm:text-2xl text-black truncate">{fairplayLeader.academyName}</div>
        <span class="text-xs text-blue-600 font-bold font-host-grotesk">{fairplayLeader.yellowCards} Kuning • {fairplayLeader.redCards} Merah</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-black/10 shadow-sm space-y-1">
        <span class="text-[11px] font-bold text-black/50 uppercase font-host-grotesk">Format Kompetisi</span>
        <div class="font-tilt-warp text-xl sm:text-2xl text-black truncate">{activeCompetition?.format === 'LEAGUE_DOUBLE_ROUND' ? '18 Pekan Home-Away' : activeCompetition?.format === 'GROUP_KNOCKOUT' ? 'Grup & Gugur' : 'Sistem Liga'}</div>
        <span class="text-xs text-purple-600 font-bold font-host-grotesk">{activeCompetition?.maxTeams || 10} Tim Peserta</span>
      </div>
    </div>

    <!-- Main Navigation Tabs -->
    <div class="flex flex-wrap items-center gap-2 border-b border-black/10 pb-4">
      <button 
        type="button"
        on:click={() => activeTab = 'STANDINGS'}
        class="px-5 py-3 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 {activeTab === 'STANDINGS' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        <span>📊</span>
        <span>Klasemen Liga 10 Tim</span>
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'TOPSCORER'}
        class="px-5 py-3 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 {activeTab === 'TOPSCORER' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        <span>👟</span>
        <span>Top Skor & Assist</span>
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'FAIRPLAY'}
        class="px-5 py-3 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 {activeTab === 'FAIRPLAY' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        <span>⚖️</span>
        <span>Fairplay & Sanksi Kartu</span>
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'H2H'}
        class="px-5 py-3 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 {activeTab === 'H2H' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        <span>⚔️</span>
        <span>Head-to-Head (H2H)</span>
      </button>

      <button 
        type="button"
        on:click={() => activeTab = 'BRACKET'}
        class="px-5 py-3 rounded-full font-host-grotesk text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 {activeTab === 'BRACKET' ? 'bg-black text-white shadow-md' : 'bg-white text-black/70 hover:text-black border border-black/10'}"
      >
        <span>🏆</span>
        <span>Bagan Turnamen Gugur</span>
      </button>
    </div>

    <!-- TAB 1: KLASEMEN LIGA -->
    {#if activeTab === 'STANDINGS'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-black/10">
          <div>
            <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Tabel Klasemen: {activeCompetition?.title || 'Liga Paser 2026'}</h3>
            <p class="text-xs text-black/60 font-host-grotesk mt-1">
              Kategori {activeCompetition?.ageCategory || 'U16'} • Musim {activeCompetition?.season || '2026'} • Format: {activeCompetition?.format === 'LEAGUE_DOUBLE_ROUND' ? '18 Pekan Home & Away' : activeCompetition?.format === 'GROUP_KNOCKOUT' ? 'Grup & Eliminasi' : 'Sistem Liga'}
            </p>
          </div>

          <div class="flex items-center space-x-2">
            <span class="text-xs font-bold text-black/60 uppercase font-host-grotesk">Format Poin:</span>
            <span class="px-3 py-1 rounded-xl bg-black text-white text-xs font-bold font-host-grotesk">
              {activeCompetition?.pointSystem === 'AAFI_3_2_1_0' ? 'Aturan AAFI (3-2-1-0)' : 'Standar (3-1-0)'}
            </span>
          </div>
        </div>

        <StandingsTable 
          standings={displayedStandings} 
          title="Klasemen {activeCompetition?.title || ''}"
          pointRule={activeCompetition?.pointSystem || "AAFI_3_2_1_0"}
          subtitle="Pembaruan otomatis dari log pertandingan resmi {activeCompetition?.season || '2026'}"
        />

        <!-- Tie Breaker Order Legend -->
        <div class="p-4 rounded-2xl bg-[#fafafa] border border-black/5 text-xs font-host-grotesk space-y-1.5">
          <span class="font-bold text-black block">Aturan Penentuan Peringkat Poin Kembar (Tie-Breaker):</span>
          <div class="text-black/60 flex flex-wrap items-center gap-4">
            <span>1. Head-to-Head (H2H)</span>
            <span>2. Selisih Gol (SG)</span>
            <span>3. Produktivitas Gol (GM)</span>
            <span>4. Poin Disiplin Fairplay (Kartu Kuning/Merah)</span>
          </div>
        </div>
      </div>

    <!-- TAB 2: TOP SKOR & ASSIST -->
    {:else if activeTab === 'TOPSCORER'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div class="pb-4 border-b border-black/10">
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Daftar Pencetak Gol Terbanyak (Top Skor)</h3>
          <p class="text-xs text-black/60 font-host-grotesk mt-1">Akumulasi seluruh gol dan assist resmi pertandingan Liga Paser U-16 & Turnamen AAFI.</p>
        </div>
        <TopScorers scorers={topScorersList} />
      </div>

    <!-- TAB 3: FAIRPLAY & DISIPLIN -->
    {:else if activeTab === 'FAIRPLAY'}
      <div class="space-y-6">
        
        <!-- Suspension Alert Box -->
        <div class="bg-white rounded-3xl border border-rose-500/20 p-6 shadow-sm space-y-4">
          <div class="flex items-center space-x-2 text-rose-700 font-bold font-host-grotesk text-sm">
            <span>⚠️</span>
            <span>Daftar Pemain Terkena Larangan Bertanding (Sanksi Pekan Ini)</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            {#each suspensionsList as susp}
              <div class="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/20 flex items-center justify-between text-xs font-host-grotesk">
                <div class="flex items-center space-x-3">
                  <span class="text-2xl">{susp.icon}</span>
                  <div>
                    <div class="font-bold text-black text-sm">{susp.playerName}</div>
                    <div class="text-black/60">{susp.teamName} • {susp.reason}</div>
                  </div>
                </div>
                <span class="px-2.5 py-1 rounded-full bg-rose-500 text-white font-bold text-[10px]">
                  Absen: {susp.banMatch}
                </span>
              </div>
            {/each}
          </div>
        </div>

        <!-- Fairplay Ranking Table -->
        <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-4">
          <div>
            <h3 class="font-tilt-warp text-2xl text-black">Klasemen Poin Fairplay & Rekor Disiplin</h3>
            <p class="text-xs text-black/60 font-host-grotesk mt-1">
              Perhitungan poin penalti: Kartu Kuning (-1 poin) & Kartu Merah (-3 poin). Tim dengan poin penalti terendah memuncaki peringkat fairplay.
            </p>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs font-host-grotesk">
              <thead class="bg-black/5 text-black font-bold uppercase border-b border-black/10">
                <tr>
                  <th class="py-3 px-4 text-center">Rank</th>
                  <th class="py-3 px-4">Nama Akademi / Tim</th>
                  <th class="py-3 px-4 text-center">🟨 Kartu Kuning</th>
                  <th class="py-3 px-4 text-center">🟥 Kartu Merah</th>
                  <th class="py-3 px-4 text-center">Total Penalti</th>
                  <th class="py-3 px-4 text-center">Status Fairplay</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-black/10">
                {#each fairplayList as fp}
                  <tr class="hover:bg-black/5 transition">
                    <td class="py-3 px-4 text-center font-bold font-tilt-warp">#{fp.rank}</td>
                    <td class="py-3 px-4 font-bold text-black text-sm">{fp.academyName}</td>
                    <td class="py-3 px-4 text-center font-bold text-amber-600">{fp.yellowCards}</td>
                    <td class="py-3 px-4 text-center font-bold text-rose-600">{fp.redCards}</td>
                    <td class="py-3 px-4 text-center font-mono font-bold text-black">{fp.penaltyPoints} Pts</td>
                    <td class="py-3 px-4 text-center">
                      <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase {fp.status === 'EXCELLENT' ? 'bg-emerald-500/15 text-emerald-800' : fp.status === 'GOOD' ? 'bg-blue-500/15 text-blue-800' : fp.status === 'WARNING' ? 'bg-amber-500/15 text-amber-800' : 'bg-rose-500/15 text-rose-800'}">
                        {fp.status}
                      </span>
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    <!-- TAB 4: HEAD TO HEAD MATRIX -->
    {:else if activeTab === 'H2H'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Matriks Pertemuan Langsung (Head-to-Head)</h3>
          <p class="text-xs text-black/60 font-host-grotesk mt-1">Hasil skor laga antar sesama tim 10 peserta Liga Paser Futsal U-16.</p>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-center text-xs font-host-grotesk border-collapse">
            <thead>
              <tr class="bg-black text-white font-bold text-[11px]">
                <th class="py-2.5 px-3 text-left">Tim (Home / Away)</th>
                {#each $academiesStore as acad}
                  <th class="py-2.5 px-2 truncate max-w-[80px]" title={acad.name}>{acad.name.substring(0, 6)}</th>
                {/each}
              </tr>
            </thead>
            <tbody class="divide-y divide-black/10">
              {#each $academiesStore as rowAcad, rowIdx}
                <tr class="hover:bg-black/5 transition">
                  <td class="py-2.5 px-3 font-bold text-black text-left truncate max-w-[140px]">{rowAcad.name}</td>
                  {#each $academiesStore as colAcad, colIdx}
                    <td class="py-2 px-2 font-mono text-[11px] {rowIdx === colIdx ? 'bg-black/10 text-black/30' : 'text-black'}">
                      {getH2HResult(rowAcad.id, colAcad.id)}
                    </td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>

    <!-- TAB 5: BRACKET -->
    {:else if activeTab === 'BRACKET'}
      <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Bagan Fase Gugur Turnamen</h3>
          <p class="text-xs text-black/60 font-host-grotesk mt-1">Skema bagan sistem gugur piala dan turnamen antar zona.</p>
        </div>
        <TournamentBracket />
      </div>
    {/if}

  </div>
</div>

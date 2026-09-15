<script lang="ts">
  import { onMount } from "svelte";
  import { 
    standingsStore, 
    playersStore, 
    competitionsStore, 
    matchesStore, 
    matchReportsStore,
    teamsStore
  } from "$lib/stores/futsal";
  import StandingsTable from "$lib/components/StandingsTable.svelte";
  import TournamentBracket from "$lib/components/TournamentBracket.svelte";
  import { fetchFullStandings } from "$lib/api";
  import { mockStandings } from "$lib/mock-data";
  import type { PointSystemRule, TopScorer, StandingRow, Match } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  let activeTab: "KLASEMEN" | "KNOCKOUT" | "TOPSKOR" | "DISIPLIN" = "KLASEMEN";
  let isLoading = false;

  let selectedCompetitionId = "comp-paser-u16";
  let selectedCategory = "ALL";
  let standingsData: StandingRow[] = [];
  let globalPointRule: PointSystemRule = "AAFI_3_2_1_0";

  // Available categories discovered from competitions and standings
  $: categoryOptions = Array.from(
    new Set([
      "ALL",
      "U10",
      "U12",
      "U13",
      "U14",
      "U16",
      "U18",
      ...$competitionsStore.map(c => c.ageCategory?.toUpperCase()).filter(Boolean),
      ...$standingsStore.map(s => s.ageCategory?.toUpperCase()).filter(Boolean)
    ])
  );

  // Selected Competition Object & Name
  $: currentCompetition = $competitionsStore.find(c => c.id === selectedCompetitionId);
  $: activeCompName = currentCompetition ? currentCompetition.title : "Liga AAFI U-16 Regional Paser 2026";

  // Filtered Standings
  $: displayedStandings = (() => {
    const source = standingsData.length > 0 ? standingsData : ($standingsStore.length > 0 ? $standingsStore : mockStandings);
    const filtered = source.filter(row => {
      const matchComp = selectedCompetitionId === "ALL" || !row.competitionId || row.competitionId === selectedCompetitionId;
      const matchCat = selectedCategory === "ALL" || !row.ageCategory || (row.ageCategory && row.ageCategory.toUpperCase() === selectedCategory.toUpperCase());
      return matchComp && matchCat;
    });
    return filtered.length > 0 ? filtered : mockStandings;
  })();

  // Filtered Knockout Matches for Tab 2
  $: filteredKnockoutMatches = $matchesStore.filter(m => {
    const matchComp = selectedCompetitionId === "ALL" || 
                      m.competitionId === selectedCompetitionId || 
                      (currentCompetition && m.competitionTitle === currentCompetition.title);
    
    const mCat = (m.ageCategory || m.category || (m.homeTeam as any)?.ageCategory || "").toUpperCase();
    const matchCat = selectedCategory === "ALL" || !mCat || mCat === selectedCategory.toUpperCase() || mCat.includes(selectedCategory.toUpperCase());
    
    return matchComp && matchCat;
  });

  // Dynamic Top Scorers calculation per selected competition & category
  $: competitionTopScorers = (() => {
    const scorersMap = new Map<string, {
      playerId: string;
      playerName: string;
      photoUrl?: string;
      jerseyNumber?: number;
      teamId: string;
      teamName: string;
      teamLogo?: string;
      category: string;
      goals: number;
      assists: number;
      penalties: number;
      matchesPlayed: number;
    }>();

    // 1. Gather goals from match events matching competition & category
    const relevantMatches = $matchesStore.filter(m => {
      const matchComp = selectedCompetitionId === "ALL" || m.competitionId === selectedCompetitionId;
      const matchCat = selectedCategory === "ALL" || (m.category && m.category.toUpperCase() === selectedCategory.toUpperCase());
      return matchComp && matchCat;
    });

    const matchPlayedCounts = new Map<string, Set<string>>(); // playerId -> Set of matchIds

    relevantMatches.forEach(m => {
      if (Array.isArray(m.events)) {
        m.events.forEach(ev => {
          if ((ev.type === "GOAL" || ev.type === "PENALTY") && ev.playerName) {
            const pid = ev.playerId || `name-${ev.playerName}`;
            const isPen = ev.type === "PENALTY";
            const team = ev.teamId === m.homeTeam?.id ? m.homeTeam : m.awayTeam;
            
            const existing = scorersMap.get(pid) || {
              playerId: pid,
              playerName: ev.playerName,
              photoUrl: "",
              jerseyNumber: undefined,
              teamId: ev.teamId || team?.id || "",
              teamName: team?.name || "Klub",
              teamLogo: team?.logoUrl || "",
              category: m.category || "U16",
              goals: 0,
              assists: 0,
              penalties: 0,
              matchesPlayed: 1
            };

            existing.goals += 1;
            if (isPen) existing.penalties += 1;
            scorersMap.set(pid, existing);

            if (!matchPlayedCounts.has(pid)) {
              matchPlayedCounts.set(pid, new Set());
            }
            matchPlayedCounts.get(pid)?.add(m.id);
          }
        });
      }
    });

    // 2. Also check players in the database that belong to teams in this competition
    $playersStore.forEach(p => {
      const goals = Number(p.goals || 0);
      const assists = Number(p.assists || 0);
      const yellow = Number(p.yellowCards || 0);
      const red = Number(p.redCards || 0);

      // Check if player's team or category matches filter
      const matchCat = selectedCategory === "ALL" || (p.ageCategory && p.ageCategory.toUpperCase() === selectedCategory.toUpperCase());
      
      // If competition filter is active, check if player belongs to team enrolled in this competition
      let matchComp = true;
      if (selectedCompetitionId !== "ALL" && currentCompetition) {
        const enrolled = currentCompetition.enrolledTeamIds || [];
        matchComp = enrolled.length === 0 || enrolled.includes(p.teamId || "") || enrolled.includes(p.academyId || "");
      }

      if (matchCat && matchComp && goals > 0) {
        const existing = scorersMap.get(p.id);
        if (existing) {
          existing.photoUrl = p.photoUrl || existing.photoUrl;
          existing.jerseyNumber = p.jerseyNumber || existing.jerseyNumber;
          existing.assists = Math.max(existing.assists, assists);
          existing.goals = Math.max(existing.goals, goals);
        } else {
          scorersMap.set(p.id, {
            playerId: p.id,
            playerName: p.fullName || p.name || "Pemain",
            photoUrl: p.photoUrl,
            jerseyNumber: p.jerseyNumber,
            teamId: p.teamId || "",
            teamName: p.teamName || p.academyName || "Klub",
            teamLogo: p.teamLogoUrl || "",
            category: p.ageCategory || "U16",
            goals: goals,
            assists: assists,
            penalties: 0,
            matchesPlayed: p.matchesPlayed || 1
          });
        }
      }
    });

    // Sort by total goals desc, assists desc
    const list = Array.from(scorersMap.values()).sort((a, b) => {
      if (b.goals !== a.goals) return b.goals - a.goals;
      return b.assists - a.assists;
    });

    return list;
  })();

  // Filtered Disciplinary Records per selected competition & category
  $: disciplinaryRecords = (() => {
    const recordsMap = new Map<string, {
      playerId: string;
      playerName: string;
      teamName: string;
      category: string;
      yellowCards: number;
      redCards: number;
      isSuspended: boolean;
      suspensionReason?: string;
    }>();

    // Scan players store with competition & category filtering
    $playersStore.forEach(p => {
      const matchCat = selectedCategory === "ALL" || (p.ageCategory && p.ageCategory.toUpperCase() === selectedCategory.toUpperCase());
      
      let matchComp = true;
      if (selectedCompetitionId !== "ALL" && currentCompetition) {
        const enrolled = currentCompetition.enrolledTeamIds || [];
        matchComp = enrolled.length === 0 || enrolled.includes(p.teamId || "") || enrolled.includes(p.academyId || "");
      }

      if (matchCat && matchComp) {
        const yellow = Number(p.yellowCards || 0);
        const red = Number(p.redCards || 0);
        const isSuspended = yellow >= 2 || red >= 1 || p.status === 'SUSPENDED';
        let suspensionReason = '';
        if (red >= 1) suspensionReason = 'Kartu Merah Langsung (Larangan 1 Laga)';
        else if (yellow >= 2) suspensionReason = 'Akumulasi 2 Kartu Kuning (Larangan 1 Laga)';

        if (yellow > 0 || red > 0 || isSuspended) {
          recordsMap.set(p.id, {
            playerId: p.id,
            playerName: p.fullName || p.name || 'Pemain',
            teamName: p.teamName || p.academyName || 'Tim',
            category: p.ageCategory || 'U16',
            yellowCards: yellow,
            redCards: red,
            isSuspended,
            suspensionReason
          });
        }
      }
    });

    // Also scan relevant match reports
    const relevantMatches = $matchesStore.filter(m => {
      const matchComp = selectedCompetitionId === "ALL" || m.competitionId === selectedCompetitionId;
      const matchCat = selectedCategory === "ALL" || (m.category && m.category.toUpperCase() === selectedCategory.toUpperCase());
      return matchComp && matchCat;
    });

    const relevantMatchIds = new Set(relevantMatches.map(m => m.id));

    Object.entries($matchReportsStore || {}).forEach(([matchId, rep]: [string, any]) => {
      if (relevantMatchIds.has(matchId) && rep && Array.isArray(rep.cards)) {
        rep.cards.forEach((c: any) => {
          if (!c.playerId) return;
          const existing = recordsMap.get(c.playerId) || {
            playerId: c.playerId,
            playerName: c.playerName || 'Pemain',
            teamName: c.teamName || 'Tim',
            category: selectedCategory !== 'ALL' ? selectedCategory : 'U16',
            yellowCards: 0,
            redCards: 0,
            isSuspended: false
          };
          if (c.type === 'YELLOW' || c.type === 'KUNING') existing.yellowCards++;
          if (c.type === 'RED' || c.type === 'MERAH') existing.redCards++;
          if (existing.yellowCards >= 2 || existing.redCards >= 1) {
            existing.isSuspended = true;
            existing.suspensionReason = existing.redCards >= 1 ? 'Kartu Merah Langsung (Larangan 1 Laga)' : 'Akumulasi 2 Kartu Kuning (Larangan 1 Laga)';
          }
          recordsMap.set(c.playerId, existing);
        });
      }
    });

    return Array.from(recordsMap.values()).sort((a, b) => (b.redCards * 3 + b.yellowCards) - (a.redCards * 3 + a.yellowCards));
  })();

  async function loadData() {
    isLoading = true;
    try {
      const standingsRes = await fetchFullStandings({
        competitionId: selectedCompetitionId !== "ALL" ? selectedCompetitionId : undefined,
        ageCategory: selectedCategory !== "ALL" && selectedCompetitionId === "ALL" ? selectedCategory : undefined,
      });

      if (standingsRes.standings && standingsRes.standings.length > 0) {
        standingsData = standingsRes.standings;
        standingsStore.set(standingsRes.standings);
      } else if ($standingsStore.length === 0) {
        standingsData = mockStandings;
        standingsStore.set(mockStandings);
      }
    } catch (e) {
      console.warn("Fallback to offline store for standings", e);
      if ($standingsStore.length === 0) {
        standingsStore.set(mockStandings);
      }
      standingsData = $standingsStore;
    } finally {
      isLoading = false;
    }
  }

  onMount(() => {
    loadData();
  });
</script>

<svelte:head>
  <title>Portal Klasemen & Statistik - Paser Futsal Dev</title>
</svelte:head>

<div class="space-y-6">
  <!-- Top Banner (Hidden on Print) -->
  <div class="print:hidden relative rounded-3xl bg-gradient-to-r from-navy-900 via-navy-900 to-navy-950 border border-brand-500/20 p-6 lg:p-8 overflow-hidden shadow-2xl">
    <div class="absolute -right-16 -top-16 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>
    <div class="absolute right-32 bottom-0 w-48 h-48 bg-teal-500/10 rounded-full blur-3xl pointer-events-none"></div>

    <div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <div class="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-300 text-xs font-bold mb-3">
          <span>📊</span>
          <span>Pusat Statistik Liga & Turnamen AAFI</span>
        </div>
        <h1 class="text-2xl lg:text-3xl font-black text-white font-heading tracking-wide">
          Klasemen & Statistik Terpadu
        </h1>
        <p class="text-teal-200/70 text-sm mt-1 max-w-2xl">
          Rekapitulasi performa per-kompetisi: Klasemen poin AAFI (Shootout 3-2-1-0), bagan gugur, peringkat pencetak gol, serta sanksi kartu.
        </p>
      </div>

      <!-- Quick Action / Print -->
      <div class="flex items-center space-x-3 shrink-0">
        <a
          href="/admin/reports"
          class="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-teal-300 hover:text-white border border-white/10 text-xs font-bold transition flex items-center space-x-2"
        >
          <span>🖨️</span>
          <span>Cetak Rekap Resmi</span>
        </a>
      </div>
    </div>

    <!-- Navigation Tabs (4 Core Modules) -->
    <div class="mt-6 pt-4 border-t border-brand-500/15 flex items-center space-x-2 overflow-x-auto pb-1 custom-scrollbar">
      <button
        on:click={() => activeTab = "KLASEMEN"}
        class="px-4 py-2.5 rounded-xl text-xs font-black transition flex items-center space-x-2 shrink-0 {activeTab === 'KLASEMEN' ? 'bg-gradient-to-r from-brand-500 to-amber-400 text-navy-950 shadow-lg shadow-brand-500/25' : 'bg-navy-950/60 text-teal-200/70 hover:text-white hover:bg-navy-950'}"
      >
        <span>🏆</span>
        <span>Klasemen Liga & Fairplay</span>
      </button>

      <button
        on:click={() => activeTab = "KNOCKOUT"}
        class="px-4 py-2.5 rounded-xl text-xs font-black transition flex items-center space-x-2 shrink-0 {activeTab === 'KNOCKOUT' ? 'bg-gradient-to-r from-brand-500 to-amber-400 text-navy-950 shadow-lg shadow-brand-500/25' : 'bg-navy-950/60 text-teal-200/70 hover:text-white hover:bg-navy-950'}"
      >
        <span>⚔️</span>
        <span>Bagan Sistem Gugur (Knockout)</span>
      </button>

      <button
        on:click={() => activeTab = "TOPSKOR"}
        class="px-4 py-2.5 rounded-xl text-xs font-black transition flex items-center space-x-2 shrink-0 {activeTab === 'TOPSKOR' ? 'bg-gradient-to-r from-brand-500 to-amber-400 text-navy-950 shadow-lg shadow-brand-500/25' : 'bg-navy-950/60 text-teal-200/70 hover:text-white hover:bg-navy-950'}"
      >
        <span>⚽</span>
        <span>Pencetak Gol & Top Skor</span>
      </button>

      <button
        on:click={() => activeTab = "DISIPLIN"}
        class="px-4 py-2.5 rounded-xl text-xs font-black transition flex items-center space-x-2 shrink-0 {activeTab === 'DISIPLIN' ? 'bg-gradient-to-r from-brand-500 to-amber-400 text-navy-950 shadow-lg shadow-brand-500/25' : 'bg-navy-950/60 text-teal-200/70 hover:text-white hover:bg-navy-950'}"
      >
        <span>🟨</span>
        <span>Disiplin & Sanksi Kartu</span>
      </button>
    </div>
  </div>

  <!-- SHARED FILTER BAR: FILTER PER-KOMPETISI & KATEGORI USIA (Hidden on Print) -->
  <div class="print:hidden p-4 rounded-3xl bg-navy-950/80 border border-brand-500/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs shadow-xl">
    <div class="flex items-center space-x-2 flex-wrap gap-y-2">
      <span class="text-teal-300 font-bold flex items-center space-x-1.5">
        <span>🎯</span>
        <span>Kategori Usia:</span>
      </span>
      <div class="flex flex-wrap gap-1.5">
        {#each categoryOptions as cat}
          <button 
            type="button"
            on:click={() => selectedCategory = cat}
            class="px-3 py-1 rounded-xl font-bold text-xs transition border {selectedCategory === cat ? 'bg-brand-500 text-navy-950 border-brand-400 font-black shadow-md' : 'bg-navy-900 text-teal-200/70 hover:text-white border-brand-500/20'}"
          >
            {cat === 'ALL' ? 'Semua KU' : cat}
          </button>
        {/each}
      </div>
    </div>

    {#if $competitionsStore.length > 0}
      <div class="flex items-center space-x-2 shrink-0">
        <span class="text-teal-300/80 text-[11px] font-semibold">Kompetisi:</span>
        <select
          bind:value={selectedCompetitionId}
          class="bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-1.5 text-xs text-brand-300 font-bold focus:outline-none focus:border-brand-400"
        >
          <option value="ALL">Semua Kompetisi / Turnamen</option>
          {#each $competitionsStore as c}
            <option value={c.id}>{c.title}</option>
          {/each}
        </select>
      </div>
    {/if}
  </div>

  <!-- TAB 1: KLASEMEN LIGA -->
  {#if activeTab === "KLASEMEN"}
    <div class="space-y-4 animate-in fade-in duration-200">
      <StandingsTable
        standings={displayedStandings}
        pointRule={globalPointRule}
        title={selectedCategory === "ALL" ? `Klasemen: ${activeCompName}` : `Klasemen ${activeCompName} (Kategori ${selectedCategory})`}
        subtitle="Perhitungan poin resmi AAFI (Menang: 3, Menang Shootout: 2, Kalah Shootout: 1, Kalah: 0)"
        onRefresh={loadData}
      />
    </div>
  {/if}

  <!-- TAB 2: BAGAN SISTEM GUGUR (KNOCKOUT BRACKET) -->
  {#if activeTab === "KNOCKOUT"}
    <div class="space-y-4 animate-in fade-in duration-200">
      <TournamentBracket 
        matches={filteredKnockoutMatches}
        competitionName={activeCompName}
        category={selectedCategory}
      />
    </div>
  {/if}

  <!-- TAB 3: PENCETAK GOL (TOP SKOR PER-KOMPETISI) -->
  {#if activeTab === "TOPSKOR"}
    <div class="space-y-4 animate-in fade-in duration-200">
      
      <!-- Top Scorer Leaderboard Table -->
      <div class="glass-panel rounded-3xl border border-brand-500/20 overflow-hidden shadow-2xl">
        <div class="p-4 sm:p-6 bg-navy-950/80 border-b border-brand-500/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div class="flex items-center space-x-3">
            <div class="w-10 h-10 rounded-2xl bg-amber-400/20 text-amber-300 font-bold flex items-center justify-center text-xl border border-amber-400/30 shrink-0">
              ⚽
            </div>
            <div>
              <h3 class="font-bold text-white text-base font-heading">
                Peringkat Pencetak Gol (Top Scorer)
              </h3>
              <p class="text-xs text-teal-200/60">
                Statistik gol resmi {activeCompName} {selectedCategory !== 'ALL' ? `• Kategori ${selectedCategory}` : ''}
              </p>
            </div>
          </div>

          <div class="flex items-center space-x-2">
            <span class="px-3 py-1 rounded-full text-xs font-bold bg-amber-400/10 text-amber-300 border border-amber-400/30">
              Total {competitionTopScorers.length} Pencetak Gol
            </span>
          </div>
        </div>

        {#if competitionTopScorers.length === 0}
          <div class="p-12 text-center space-y-3">
            <div class="text-3xl">⚽</div>
            <h4 class="text-sm font-bold text-white">Belum Ada Gol Tercatat</h4>
            <p class="text-xs text-teal-200/60 max-w-md mx-auto">
              Belum ada data gol yang diinput untuk {activeCompName} {selectedCategory !== 'ALL' ? `pada kategori ${selectedCategory}` : ''}. Gol akan otomatis tercatat saat pertandingan diinput melalui DSP Pertandingan.
            </p>
          </div>
        {:else}
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs border-collapse">
              <thead class="bg-navy-950 text-teal-300/80 text-[11px] uppercase tracking-wider border-b border-brand-500/20">
                <tr>
                  <th class="py-3 px-4 text-center w-12">Pos</th>
                  <th class="py-3 px-4">Nama Pemain</th>
                  <th class="py-3 px-4">Klub / Tim</th>
                  <th class="py-3 px-3 text-center">KU</th>
                  <th class="py-3 px-3 text-center">Main</th>
                  <th class="py-3 px-3 text-center text-amber-300 font-black">Gol (⚽)</th>
                  <th class="py-3 px-3 text-center">Assist (👟)</th>
                  <th class="py-3 px-3 text-center">Penalti (🎯)</th>
                  <th class="py-3 px-4 text-center">Rasio / Laga</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-brand-500/10 text-slate-200">
                {#each competitionTopScorers as scorer, index}
                  <tr class="hover:bg-brand-500/5 transition {index === 0 ? 'bg-amber-500/5' : ''}">
                    <!-- Rank Column -->
                    <td class="py-3 px-4 text-center">
                      {#if index === 0}
                        <span class="w-7 h-7 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-navy-950 font-black text-xs inline-flex items-center justify-center shadow-lg shadow-amber-500/30">
                          1🥇
                        </span>
                      {:else if index === 1}
                        <span class="w-7 h-7 rounded-xl bg-slate-300 text-navy-950 font-black text-xs inline-flex items-center justify-center shadow">
                          2🥈
                        </span>
                      {:else if index === 2}
                        <span class="w-7 h-7 rounded-xl bg-amber-700 text-white font-black text-xs inline-flex items-center justify-center shadow">
                          3🥉
                        </span>
                      {:else}
                        <span class="font-mono font-bold text-teal-300/80 text-xs">
                          #{index + 1}
                        </span>
                      {/if}
                    </td>

                    <!-- Player Info -->
                    <td class="py-3 px-4">
                      <div class="flex items-center space-x-3">
                        <div class="w-8 h-8 rounded-full bg-brand-500/20 border border-brand-500/30 overflow-hidden shrink-0 flex items-center justify-center">
                          {#if scorer.photoUrl}
                            <img src={scorer.photoUrl} alt={scorer.playerName} class="w-full h-full object-cover" />
                          {:else}
                            <span class="text-[10px] font-bold text-brand-300">
                              {scorer.playerName.substring(0, 2).toUpperCase()}
                            </span>
                          {/if}
                        </div>
                        <div>
                          <div class="font-bold text-white flex items-center space-x-1.5">
                            <span>{scorer.playerName}</span>
                            {#if scorer.jerseyNumber}
                              <span class="text-[10px] font-mono text-teal-300/60 font-normal">
                                #{scorer.jerseyNumber}
                              </span>
                            {/if}
                          </div>
                        </div>
                      </div>
                    </td>

                    <!-- Team Info -->
                    <td class="py-3 px-4">
                      <div class="flex items-center space-x-2">
                        {#if scorer.teamLogo}
                          <img src={scorer.teamLogo} alt={scorer.teamName} class="w-5 h-5 rounded-full object-cover" />
                        {/if}
                        <span class="text-teal-200 font-semibold">{scorer.teamName}</span>
                      </div>
                    </td>

                    <!-- Category -->
                    <td class="py-3 px-3 text-center">
                      <span class="px-2 py-0.5 rounded-lg bg-navy-900 border border-brand-500/20 text-[10px] font-mono text-brand-300">
                        {scorer.category}
                      </span>
                    </td>

                    <!-- Matches Played -->
                    <td class="py-3 px-3 text-center font-mono text-slate-400">
                      {scorer.matchesPlayed}
                    </td>

                    <!-- Goals -->
                    <td class="py-3 px-3 text-center font-mono font-black text-sm text-amber-300">
                      {scorer.goals}
                    </td>

                    <!-- Assists -->
                    <td class="py-3 px-3 text-center font-mono text-teal-300">
                      {scorer.assists}
                    </td>

                    <!-- Penalties -->
                    <td class="py-3 px-3 text-center font-mono text-slate-300">
                      {scorer.penalties}
                    </td>

                    <!-- Ratio -->
                    <td class="py-3 px-4 text-center font-mono text-brand-300 font-bold">
                      {(scorer.goals / Math.max(1, scorer.matchesPlayed)).toFixed(2)}
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
      </div>
    </div>
  {/if}

  <!-- TAB 4: DISIPLIN & AKUMULASI KARTU PER-KOMPETISI -->
  {#if activeTab === "DISIPLIN"}
    <div class="space-y-4 animate-in fade-in duration-200">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <!-- Stat Kartu Kuning -->
        <div class="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
          <div>
            <div class="text-[11px] text-amber-300 font-bold uppercase tracking-wider">Total Kartu Kuning</div>
            <div class="text-2xl font-black text-white font-mono mt-1">
              {disciplinaryRecords.reduce((acc, r) => acc + r.yellowCards, 0)}
            </div>
            <div class="text-[10px] text-teal-200/60 mt-0.5">Denda: Rp {(disciplinaryRecords.reduce((acc, r) => acc + r.yellowCards, 0) * 50000).toLocaleString('id-ID')}</div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-xl">
            🟨
          </div>
        </div>

        <!-- Stat Kartu Merah -->
        <div class="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between">
          <div>
            <div class="text-[11px] text-rose-300 font-bold uppercase tracking-wider">Total Kartu Merah</div>
            <div class="text-2xl font-black text-white font-mono mt-1">
              {disciplinaryRecords.reduce((acc, r) => acc + r.redCards, 0)}
            </div>
            <div class="text-[10px] text-teal-200/60 mt-0.5">Denda: Rp {(disciplinaryRecords.reduce((acc, r) => acc + r.redCards, 0) * 100000).toLocaleString('id-ID')}</div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-rose-500/20 flex items-center justify-center text-xl">
            🟥
          </div>
        </div>

        <!-- Pemain Terkena Sanksi -->
        <div class="p-5 rounded-2xl bg-navy-950 border border-brand-500/30 flex items-center justify-between">
          <div>
            <div class="text-[11px] text-teal-300 font-bold uppercase tracking-wider">Pemain Suspensi Laga</div>
            <div class="text-2xl font-black text-brand-300 font-mono mt-1">
              {disciplinaryRecords.filter(r => r.isSuspended).length} Pemain
            </div>
            <div class="text-[10px] text-teal-200/60 mt-0.5">Dilarang masuk DSP laga berikutnya</div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-brand-500/20 flex items-center justify-center text-xl">
            ⛔
          </div>
        </div>
      </div>

      <!-- Disciplinary Table (Matching Standings View) -->
      <div class="glass-panel rounded-3xl border border-brand-500/20 overflow-hidden shadow-2xl">
        <div class="p-4 sm:p-6 bg-navy-950/80 border-b border-brand-500/20 flex items-center justify-between">
          <div>
            <h3 class="font-bold text-white text-base font-heading">
              Rekap Sanksi Disiplin & Akumulasi Kartu
            </h3>
            <p class="text-xs text-teal-200/60">
              Data pelanggaran resmi {activeCompName} {selectedCategory !== 'ALL' ? `• Kategori ${selectedCategory}` : ''}
            </p>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead class="bg-navy-950 text-teal-300/80 text-[11px] uppercase tracking-wider border-b border-brand-500/20">
              <tr>
                <th class="py-3 px-4">Nama Atlet</th>
                <th class="py-3 px-4">Klub / Tim</th>
                <th class="py-3 px-3 text-center">KU</th>
                <th class="py-3 px-3 text-center">Kartu Kuning (🟨)</th>
                <th class="py-3 px-3 text-center">Kartu Merah (🟥)</th>
                <th class="py-3 px-4 text-center">Status Kelayakan Laga</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-brand-500/10 text-slate-200">
              {#if disciplinaryRecords.length === 0}
                <tr>
                  <td colspan="6" class="py-12 text-center text-teal-200/50">
                    <div class="text-2xl mb-1">🕊️</div>
                    <div class="font-bold text-white text-xs">Fairplay Sempurna</div>
                    <p class="text-[11px] text-teal-300/60 mt-0.5">
                      Belum ada catatan kartu disiplin untuk {activeCompName} {selectedCategory !== 'ALL' ? `(KU ${selectedCategory})` : ''}.
                    </p>
                  </td>
                </tr>
              {:else}
                {#each disciplinaryRecords as r}
                  <tr class="hover:bg-brand-500/5 transition">
                    <td class="py-3 px-4 font-bold text-white">
                      {r.playerName}
                    </td>
                    <td class="py-3 px-4 text-teal-200">
                      {r.teamName}
                    </td>
                    <td class="py-3 px-3 text-center">
                      <span class="px-2 py-0.5 rounded bg-navy-900 border border-brand-500/20 text-[10px] font-mono text-brand-300">
                        {r.category}
                      </span>
                    </td>
                    <td class="py-3 px-3 text-center font-mono font-bold {r.yellowCards > 0 ? 'text-amber-300' : 'text-slate-500'}">
                      {r.yellowCards}
                    </td>
                    <td class="py-3 px-3 text-center font-mono font-bold {r.redCards > 0 ? 'text-rose-400' : 'text-slate-500'}">
                      {r.redCards}
                    </td>
                    <td class="py-3 px-4 text-center">
                      {#if r.isSuspended}
                        <span class="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-bold">
                          ⛔ Suspensi: {r.suspensionReason || 'Larangan 1 Laga'}
                        </span>
                      {:else}
                        <span class="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                          ✓ Layak Tanding (Eligible)
                        </span>
                      {/if}
                    </td>
                  </tr>
                {/each}
              {/if}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  {/if}
</div>

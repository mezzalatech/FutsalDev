<script lang="ts">
  import { onMount } from "svelte";
  import StandingsTable from "$lib/components/StandingsTable.svelte";
  import TournamentBracket from "$lib/components/TournamentBracket.svelte";
  import { standingsStore } from "$lib/stores/futsal";
  import { fetchFullStandings, updateCompetitionApi } from "$lib/api";
  import type { PointSystemRule, AgeCategory, StandingRow, Competition } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  let isLoading = true;
  let competitionsList: any[] = [];
  let selectedCompetitionId: string = "ALL";
  let selectedCategory: string = "U13";
  let competitionFormat: "LEAGUE_SINGLE_ROUND" | "LEAGUE_HOME_AWAY" | "GROUPS" | "KNOCKOUT" = "LEAGUE_SINGLE_ROUND";
  let activeGroup: "ALL" | "GRUP_A" | "GRUP_B" = "ALL";
  let globalPointRule: PointSystemRule = "AAFI_3_2_1_0"; // Standar AAFI Shootout

  let fullStandingsData: StandingRow[] = [];
  let currentTieBreakerOrder: string[] = ["H2H", "GD", "GF", "FAIRPLAY"];
  let tieBreakerSavedSuccess = false;
  let isSavingTieBreaker = false;

  const tieBreakerMeta: Record<string, { label: string; short: string; desc: string; icon: string }> = {
    H2H: {
      label: "Head-to-Head (H2H)",
      short: "H2H",
      desc: "Hasil pertandingan langsung antar tim yang memiliki poin kembar",
      icon: "⚔️",
    },
    GD: {
      label: "Selisih Gol (SG)",
      short: "SG",
      desc: "Selisih total gol memasukkan dikurangi gol kemasukan (GM - GK)",
      icon: "⚽",
    },
    GF: {
      label: "Produktivitas Gol (GM)",
      short: "GM",
      desc: "Jumlah total seluruh gol yang berhasil dicetak oleh tim",
      icon: "🎯",
    },
    FAIRPLAY: {
      label: "Poin Fair Play (Disiplin)",
      short: "Fairplay",
      desc: "Rekor kartu disiplin tim: Kartu Kuning (-1 pt) & Kartu Merah (-3 pts)",
      icon: "⚖️",
    },
  };

  // Available categories discovered from database + defaults
  $: availableCategories = Array.from(
    new Set([
      "U13",
      "U16",
      ...competitionsList.map((c) => c.ageCategory?.toUpperCase()).filter(Boolean),
    ])
  );

  async function loadData() {
    isLoading = true;
    try {
      const res = await fetchFullStandings({
        competitionId: selectedCompetitionId !== "ALL" ? selectedCompetitionId : undefined,
        ageCategory: selectedCategory !== "ALL" && selectedCompetitionId === "ALL" ? selectedCategory : undefined,
      });

      fullStandingsData = res.standings || [];
      competitionsList = res.competitions || [];

      if (fullStandingsData.length > 0) {
        standingsStore.set(fullStandingsData);
      }

      // Automatically select active competition if currently set to ALL
      if (selectedCompetitionId === "ALL" && competitionsList.length > 0) {
        const u13Comp = competitionsList.find((c) => c.ageCategory?.toUpperCase() === "U13");
        if (u13Comp) {
          selectedCompetitionId = u13Comp.id;
          selectedCategory = u13Comp.ageCategory?.toUpperCase() || "U13";
          if (u13Comp.pointSystem) globalPointRule = u13Comp.pointSystem as PointSystemRule;
          if (u13Comp.format) competitionFormat = u13Comp.format as any;
          if (u13Comp.tieBreakerOrder && Array.isArray(u13Comp.tieBreakerOrder)) {
            currentTieBreakerOrder = [...u13Comp.tieBreakerOrder];
          }
        }
      }
    } catch (err) {
      console.error("Gagal memuat data klasemen:", err);
    } finally {
      isLoading = false;
    }
  }

  onMount(() => {
    loadData();
  });

  // Current active competition object
  $: currentCompetition = competitionsList.find((c) => c.id === selectedCompetitionId);

  // Sync tieBreakerOrder whenever active competition changes
  $: if (currentCompetition?.tieBreakerOrder && Array.isArray(currentCompetition.tieBreakerOrder)) {
    currentTieBreakerOrder = [...currentCompetition.tieBreakerOrder];
  }

  function handleSelectCompetition(comp: any) {
    if (comp === "ALL") {
      selectedCompetitionId = "ALL";
      currentTieBreakerOrder = ["H2H", "GD", "GF", "FAIRPLAY"];
      loadData();
      return;
    }
    selectedCompetitionId = comp.id;
    selectedCategory = comp.ageCategory?.toUpperCase() || selectedCategory;
    if (comp.pointSystem) {
      globalPointRule = comp.pointSystem as PointSystemRule;
    }
    if (comp.format) {
      competitionFormat = comp.format as any;
    }
    if (comp.tieBreakerOrder && Array.isArray(comp.tieBreakerOrder)) {
      currentTieBreakerOrder = [...comp.tieBreakerOrder];
    }
    loadData();
  }

  function handleSelectCategory(cat: string) {
    selectedCategory = cat;
    const matchingComp = competitionsList.find((c) => c.ageCategory?.toUpperCase() === cat.toUpperCase());
    if (matchingComp) {
      selectedCompetitionId = matchingComp.id;
      if (matchingComp.pointSystem) globalPointRule = matchingComp.pointSystem as PointSystemRule;
      if (matchingComp.format) competitionFormat = matchingComp.format as any;
      if (matchingComp.tieBreakerOrder && Array.isArray(matchingComp.tieBreakerOrder)) {
        currentTieBreakerOrder = [...matchingComp.tieBreakerOrder];
      }
    } else {
      selectedCompetitionId = "ALL";
    }
    loadData();
  }

  // Filtered standings for the selected view
  $: displayedStandings = (() => {
    let list = fullStandingsData;
    if (selectedCompetitionId !== "ALL") {
      list = list.filter((r) => r.competitionId === selectedCompetitionId);
    } else if (selectedCategory !== "ALL") {
      list = list.filter((r) => r.ageCategory?.toUpperCase() === selectedCategory.toUpperCase());
    }
    return list.length > 0 ? list : fullStandingsData;
  })();

  // Dynamically compute stats for the currently selected competition
  $: currentLeader = displayedStandings.length > 0 ? displayedStandings[0] : null;
  $: leaderPoints = currentLeader ? (currentLeader.computedPoints ?? currentLeader.points ?? 0) : 0;

  $: activeCompetitionStats = (() => {
    const totalMatchesPlayed = Math.floor(
      displayedStandings.reduce((acc, r) => acc + (r.played || 0), 0) / 2
    );
    const totalGoalsScored = displayedStandings.reduce((acc, r) => acc + (r.goalsFor || 0), 0);
    const bestAttack =
      displayedStandings.length > 0
        ? [...displayedStandings].sort((a, b) => (b.goalsFor || 0) - (a.goalsFor || 0))[0]
        : null;
    const bestDefense =
      displayedStandings.length > 0
        ? [...displayedStandings]
            .filter((t) => (t.played || 0) > 0)
            .sort((a, b) => (a.goalsAgainst || 0) - (b.goalsAgainst || 0))[0]
        : null;

    return {
      totalMatches: totalMatchesPlayed,
      totalGoals: totalGoalsScored,
      avgGoals: totalMatchesPlayed > 0 ? (totalGoalsScored / totalMatchesPlayed).toFixed(1) : "0.0",
      bestAttack: bestAttack ? { name: bestAttack.teamName, goals: bestAttack.goalsFor, logo: bestAttack.academyLogo } : null,
      bestDefense: bestDefense ? { name: bestDefense.teamName, goalsAgainst: bestDefense.goalsAgainst, logo: bestDefense.academyLogo } : null,
    };
  })();



  // Grouped standings for Group stage view
  $: groupAStandings = displayedStandings.filter((_, idx) => idx % 2 === 0);
  $: groupBStandings = displayedStandings.filter((_, idx) => idx % 2 === 1);
</script>

<svelte:head>
  <title>Klasemen & Poin Fairplay | AAFI Futsal League 2026</title>
  <meta name="description" content="Klasemen resmi liga futsal AAFI, live match score sheet, rekor fairplay, dan penentuan peringkat tie-breaker." />
</svelte:head>

<div class="space-y-6 pb-12">

  <!-- Main Top Banner & Title -->
  <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 shadow-2xl relative overflow-hidden backdrop-blur-xl">
    
    <!-- Background glow shapes -->
    <div class="absolute -right-20 -top-20 w-72 h-72 bg-gradient-to-bl from-brand-500/20 to-teal-500/0 rounded-full blur-3xl pointer-events-none"></div>
    <div class="absolute -left-20 -bottom-20 w-72 h-72 bg-gradient-to-tr from-emerald-500/15 to-blue-500/0 rounded-full blur-3xl pointer-events-none"></div>

    <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 relative z-10">
      
      <div class="space-y-1.5 max-w-2xl">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-3 py-0.5 rounded-full bg-gradient-to-r from-brand-600/30 to-brand-400/30 text-brand-300 text-[10px] font-black uppercase tracking-wider border border-brand-400/40 shadow-sm flex items-center gap-1.5">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Platform Resmi AAFI Nasional</span>
          </span>
          <span class="px-2.5 py-0.5 rounded-full bg-navy-900/90 text-teal-200/80 text-[10px] font-bold border border-teal-500/20">
            Musim 2026
          </span>
          <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
            ✓ Klasemen Live Terkoneksi
          </span>
        </div>

        <h1 class="text-2xl md:text-3xl font-black text-white font-heading tracking-tight">
          Klasemen & Poin Fairplay
        </h1>
        <p class="text-xs md:text-sm text-teal-200/70 leading-relaxed">
          Tabel klasemen otomatis terintegrasi langsung dengan hasil pertandingan (*Match Sheet*), sistem poin Shootout AAFI, serta prioritas tie-breaker jika poin kembar.
        </p>
      </div>

      <!-- Format Quick Switcher Buttons -->
      <div class="w-full lg:w-auto">
        <span class="text-[11px] font-black text-teal-300 uppercase tracking-wider block mb-1.5">Pilih Format Kompetisi:</span>
        <div class="flex flex-wrap p-1.5 rounded-2xl bg-navy-950/90 border border-brand-500/25 shadow-inner gap-1 text-xs">
          
          <button 
            type="button"
            on:click={() => competitionFormat = 'LEAGUE_SINGLE_ROUND'}
            class="px-3 py-1.5 rounded-xl font-bold transition flex items-center space-x-1.5 {competitionFormat === 'LEAGUE_SINGLE_ROUND' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 shadow-md font-black' : 'text-teal-200/70 hover:text-white'}"
            title="Sistem Seri Terpusat Venue Netral tanpa Home-Away (Grassroots AAFI)"
          >
            <span>🏆 Liga 1 Putaran</span>
          </button>

          <button 
            type="button"
            on:click={() => competitionFormat = 'LEAGUE_HOME_AWAY'}
            class="px-3 py-1.5 rounded-xl font-bold transition flex items-center space-x-1.5 {competitionFormat === 'LEAGUE_HOME_AWAY' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 shadow-md font-black' : 'text-teal-200/70 hover:text-white'}"
            title="Sistem 2 Putaran Kandang & Tandang Penuh"
          >
            <span>🏟️ Liga 2 Putaran (H&A)</span>
          </button>

          <button 
            type="button"
            on:click={() => competitionFormat = 'GROUPS'}
            class="px-3 py-1.5 rounded-xl font-bold transition flex items-center space-x-1.5 {competitionFormat === 'GROUPS' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 shadow-md font-black' : 'text-teal-200/70 hover:text-white'}"
            title="Sistem Babak Grup (Grup A & Grup B)"
          >
            <span>🛡️ Babak Grup</span>
          </button>

          <button 
            type="button"
            on:click={() => competitionFormat = 'KNOCKOUT'}
            class="px-3 py-1.5 rounded-xl font-bold transition flex items-center space-x-1.5 {competitionFormat === 'KNOCKOUT' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 shadow-md font-black' : 'text-teal-200/70 hover:text-white'}"
            title="Bagan Babak Gugur Sistem Single Elimination"
          >
            <span>⚔️ Babak Gugur</span>
          </button>

        </div>
      </div>

    </div>

  </div>

  <!-- Competition & Category Filter Hub -->
  <div class="p-4 md:p-5 rounded-3xl bg-navy-950/80 border border-brand-500/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs shadow-xl backdrop-blur-md">
    
    <!-- Active Competitions Picker -->
    <div class="space-y-1.5 w-full md:w-auto">
      <span class="font-black text-teal-300 uppercase tracking-wider text-[11px] block">Pilih Kompetisi / Turnamen:</span>
      <div class="flex flex-wrap gap-2">
        
        {#each competitionsList as comp}
          <button 
            type="button"
            on:click={() => handleSelectCompetition(comp)}
            class="px-3.5 py-1.5 rounded-xl font-bold transition flex items-center space-x-2 border shadow-sm {selectedCompetitionId === comp.id ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 border-brand-400 font-black shadow-brand-500/20' : 'bg-navy-900/90 text-teal-200 hover:text-white border-brand-500/20 hover:border-brand-400/40'}"
          >
            <span>⚽</span>
            <span>{comp.title}</span>
            <span class="px-1.5 py-0.2 text-[9px] font-black rounded-md {selectedCompetitionId === comp.id ? 'bg-navy-950/40 text-navy-950' : 'bg-brand-500/20 text-brand-300'}">
              {comp.ageCategory}
            </span>
          </button>
        {/each}

        <button 
          type="button"
          on:click={() => handleSelectCompetition("ALL")}
          class="px-3.5 py-1.5 rounded-xl font-bold transition border {selectedCompetitionId === 'ALL' ? 'bg-brand-500 text-navy-950 border-brand-400 font-black' : 'bg-navy-900/90 text-teal-200 hover:text-white border-brand-500/20'}"
        >
          🌐 Semua Kompetisi
        </button>

      </div>
    </div>

    <!-- Category Pills -->
    <div class="flex flex-wrap items-center gap-3 w-full md:w-auto md:justify-end">
      <div class="space-y-1">
        <span class="font-bold text-teal-300/80 text-[11px] block">Kategori Usia:</span>
        <div class="flex flex-wrap gap-1">
          {#each availableCategories as cat}
            <button 
              type="button"
              on:click={() => handleSelectCategory(cat)}
              class="px-2.5 py-1 rounded-xl font-bold text-xs transition border {selectedCategory === cat ? 'bg-brand-500 text-navy-950 border-brand-400 font-black shadow-sm' : 'bg-navy-900 text-teal-200/60 hover:text-white border-brand-500/15'}"
            >
              {cat}
            </button>
          {/each}
        </div>
      </div>
    </div>

  </div>

  <!-- Hero Summary Stats Strip (Strictly bound to selected competition) -->
  <div class="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
    
    <!-- Stat 1: Leader -->
    <div class="glass-panel p-4 rounded-3xl border border-brand-500/20 shadow-lg bg-navy-950/50 flex items-center space-x-3.5">
      {#if currentLeader}
        <img 
          src={currentLeader.academyLogo} 
          alt={currentLeader.teamName} 
          class="w-11 h-11 rounded-2xl object-cover border-2 border-brand-400/40 shadow-md"
        />
        <div class="truncate">
          <span class="text-[10px] font-black text-brand-300 uppercase tracking-wider block">👑 Pemuncak Klasemen</span>
          <span class="text-sm font-black text-white block truncate">{currentLeader.teamName}</span>
          <span class="text-[11px] text-teal-200/70 font-mono">
            {leaderPoints} Poin • {currentLeader.played} Laga
          </span>
        </div>
      {:else}
        <div class="w-10 h-10 rounded-2xl bg-navy-900 flex items-center justify-center text-lg">🏆</div>
        <div>
          <span class="text-[10px] text-teal-300/60 block">Pemuncak Klasemen</span>
          <span class="text-xs font-bold text-white">-</span>
        </div>
      {/if}
    </div>

    <!-- Stat 2: Total Matches & Goals -->
    <div class="glass-panel p-4 rounded-3xl border border-brand-500/20 shadow-lg bg-navy-950/50 flex items-center space-x-3.5">
      <div class="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-xl shadow-inner">
        ⚽
      </div>
      <div>
        <span class="text-[10px] font-black text-emerald-300 uppercase tracking-wider block">Produktivitas Gol</span>
        <span class="text-base font-black text-white font-mono">{activeCompetitionStats.totalGoals} Gol</span>
        <span class="text-[11px] text-teal-200/70 font-mono">Rerata: {activeCompetitionStats.avgGoals} gol/laga</span>
      </div>
    </div>

    <!-- Stat 3: Best Attack -->
    <div class="glass-panel p-4 rounded-3xl border border-brand-500/20 shadow-lg bg-navy-950/50 flex items-center space-x-3.5">
      <div class="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-xl shadow-inner">
        🔥
      </div>
      <div class="truncate">
        <span class="text-[10px] font-black text-amber-300 uppercase tracking-wider block">Tim Tertajam</span>
        <span class="text-sm font-black text-white block truncate">
          {activeCompetitionStats.bestAttack ? activeCompetitionStats.bestAttack.name : (displayedStandings[0]?.teamName || '-')}
        </span>
        <span class="text-[11px] text-teal-200/70 font-mono">
          {activeCompetitionStats.bestAttack ? `${activeCompetitionStats.bestAttack.goals} Gol Dicetak` : '-'}
        </span>
      </div>
    </div>

    <!-- Stat 4: Best Defense / Clean Sheets -->
    <div class="glass-panel p-4 rounded-3xl border border-brand-500/20 shadow-lg bg-navy-950/50 flex items-center space-x-3.5">
      <div class="w-11 h-11 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-xl shadow-inner">
        🛡️
      </div>
      <div class="truncate">
        <span class="text-[10px] font-black text-blue-300 uppercase tracking-wider block">Pertahanan Terbaik</span>
        <span class="text-sm font-black text-white block truncate">
          {activeCompetitionStats.bestDefense ? activeCompetitionStats.bestDefense.name : (displayedStandings[0]?.teamName || '-')}
        </span>
        <span class="text-[11px] text-teal-200/70 font-mono">
          {activeCompetitionStats.bestDefense ? `Kebobolan: ${activeCompetitionStats.bestDefense.goalsAgainst} gol` : '-'}
        </span>
      </div>
    </div>

  </div>

  <!-- Format Description Alert Banner -->
  {#if competitionFormat === 'LEAGUE_SINGLE_ROUND'}
    <div class="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 flex items-start space-x-3 text-xs text-emerald-200">
      <span class="text-xl">🌱</span>
      <div>
        <strong class="text-white block">Format Liga 1 Putaran (Seri Netral Terpusat - Standar Grassroots AAFI)</strong>
        <p class="text-teal-200/80 mt-0.5 leading-relaxed">
          Setiap akademi saling bertemu <strong>1 kali pertandingan (Single Round-Robin)</strong> di venue netral resmi (GOR Futsal) tanpa sistem kandang-tandang. Seluruh data hasil laga tercatat langsung di server live match sheet.
        </p>
      </div>
    </div>
  {:else if competitionFormat === 'LEAGUE_HOME_AWAY'}
    <div class="p-4 rounded-2xl bg-blue-500/10 border border-blue-400/30 flex items-start space-x-3 text-xs text-blue-200">
      <span class="text-xl">🏟️</span>
      <div>
        <strong class="text-white block">Format Liga Penuh 2 Putaran (Home & Away)</strong>
        <p class="text-teal-200/80 mt-0.5 leading-relaxed">
          Setiap tim bertanding <strong>2 kali pertemuan</strong> (Putaran 1 & Putaran 2) dengan rotasi homebase kandang dan tandang penuh. Tab Kandang/Tandang dapat dilihat pada tabel klasemen.
        </p>
      </div>
    </div>
  {/if}

  <!-- Main View based on Competition Format -->
  {#if competitionFormat === 'LEAGUE_SINGLE_ROUND' || competitionFormat === 'LEAGUE_HOME_AWAY'}
    
    <!-- LEAGUE SYSTEM VIEW: Single Full-Width Layer (Satu Kotak / Layer Penuh) -->
    <div class="space-y-6">
      
      <!-- Full Standings Table (Full Width) -->
      {#if isLoading}
        <div class="glass-panel p-8 rounded-3xl border border-brand-500/20 text-center space-y-3">
          <div class="w-8 h-8 border-2 border-brand-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p class="text-xs text-teal-200/70">Memperbarui data klasemen live dari database...</p>
        </div>
      {:else}
        <StandingsTable 
          standings={displayedStandings} 
          title={currentCompetition ? currentCompetition.title : `Klasemen Liga (${selectedCategory}) - Seri Terpusat AAFI`}
          subtitle={currentCompetition?.description || "Diperbarui otomatis berdasarkan hasil pertandingan resmi"}
          pointRule={globalPointRule}
          competitionFormat={competitionFormat}
          tieBreakerOrder={currentTieBreakerOrder}
          onRefresh={loadData}
        />
      {/if}

      <!-- Informational Regulations & Tie-Breaker Card (Sesuai Gambar 2) -->
      <div class="glass-panel p-6 sm:p-7 rounded-3xl border border-brand-500/20 shadow-xl space-y-4 text-xs backdrop-blur-xl">
        
        <div class="flex items-center space-x-2.5 pb-3 border-b border-brand-500/15">
          <span class="text-xl">📜</span>
          <h4 class="font-black text-white text-base font-heading">Regulasi Klasemen & Penentuan Juara</h4>
        </div>

        <div class="space-y-3 text-teal-200/90 leading-relaxed text-sm">
          <div class="flex items-start space-x-3">
            <span class="font-black text-brand-300 font-mono text-base leading-none pt-0.5">1.</span>
            <p>
              {#if globalPointRule === 'AAFI_3_2_1_0'}
                <strong class="text-white">Sistem Poin AAFI Shootout (3-2-1-0)</strong>: MN = 3 poin, MP = 2 poin, KP = 1 poin, KN = 0 poin.
              {:else}
                <strong class="text-white">Sistem Poin Standar (3-1-0)</strong>: M = 3 poin, S = 1 poin, K = 0 poin.
              {/if}
            </p>
          </div>

          <div class="flex items-start space-x-3">
            <span class="font-black text-brand-300 font-mono text-base leading-none pt-0.5">2.</span>
            <p>
              Jika terdapat poin sama (<em>*Tie-Points*</em>), urutan penentuan peringkat adalah: 
              <strong class="text-brand-300 font-bold">
                {currentTieBreakerOrder.map(r => tieBreakerMeta[r]?.label || r).join(' ➔ ')}
              </strong>.
            </p>
          </div>
        </div>

        <div class="pt-3 border-t border-brand-500/15 flex items-center justify-between flex-wrap gap-3">
          <a 
            href="/jadwal" 
            class="py-2.5 px-6 rounded-2xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 hover:to-teal-300 text-navy-950 font-black text-xs inline-flex items-center justify-center space-x-2 shadow-lg shadow-brand-500/25 transition"
          >
            <span>🎟️ Lihat Jadwal & Unduh E-Ticket</span>
            <span>&rarr;</span>
          </a>

          <span class="text-[11px] text-teal-300/60 italic">
            *Pengaturan urutan tie-breaker dikelola melalui menu <a href="/admin/kompetisi" class="text-brand-300 underline font-bold hover:text-white">Manajemen Kompetisi</a>
          </span>
        </div>

      </div>

    </div>

  {:else if competitionFormat === 'GROUPS'}
    
    <!-- GROUP STAGE SYSTEM (Grup A & Grup B) -->
    <div class="space-y-6">
      
      <!-- Group Selector Tabs -->
      <div class="flex items-center space-x-2 pb-1">
        <span class="text-xs font-black text-teal-200 uppercase tracking-wider">Tampilkan Grup:</span>
        <div class="flex space-x-1.5 p-1 rounded-2xl bg-navy-950 border border-brand-500/20 text-xs">
          <button 
            type="button"
            on:click={() => activeGroup = "ALL"}
            class="px-3.5 py-1.5 rounded-xl font-bold transition {activeGroup === 'ALL' ? 'bg-brand-500 text-navy-950 font-black shadow-sm' : 'text-teal-200/70 hover:text-white'}"
          >
            Semua Grup (A & B)
          </button>
          <button 
            type="button"
            on:click={() => activeGroup = "GRUP_A"}
            class="px-3.5 py-1.5 rounded-xl font-bold transition {activeGroup === 'GRUP_A' ? 'bg-brand-500 text-navy-950 font-black shadow-sm' : 'text-teal-200/70 hover:text-white'}"
          >
            Grup A (Wilayah Barat)
          </button>
          <button 
            type="button"
            on:click={() => activeGroup = "GRUP_B"}
            class="px-3.5 py-1.5 rounded-xl font-bold transition {activeGroup === 'GRUP_B' ? 'bg-brand-500 text-navy-950 font-black shadow-sm' : 'text-teal-200/70 hover:text-white'}"
          >
            Grup B (Wilayah Timur)
          </button>
        </div>
      </div>

      <!-- Group Tables Grid -->
      <div class="grid grid-cols-1 {activeGroup === 'ALL' ? 'lg:grid-cols-2' : 'grid-cols-1'} gap-6">
        {#if activeGroup === "ALL" || activeGroup === "GRUP_A"}
          <StandingsTable 
            standings={groupAStandings} 
            title="Grup A - Kategori {selectedCategory}" 
            subtitle="Wilayah Barat / Pool A"
            pointRule={globalPointRule}
            competitionFormat={competitionFormat}
            tieBreakerOrder={currentTieBreakerOrder}
            onRefresh={loadData}
          />
        {/if}

        {#if activeGroup === "ALL" || activeGroup === "GRUP_B"}
          <StandingsTable 
            standings={groupBStandings} 
            title="Grup B - Kategori {selectedCategory}" 
            subtitle="Wilayah Timur / Pool B"
            pointRule={globalPointRule}
            competitionFormat={competitionFormat}
            tieBreakerOrder={currentTieBreakerOrder}
            onRefresh={loadData}
          />
        {/if}
      </div>

      <!-- Group Stage Regulation Card -->
      <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 text-xs text-teal-200/80 space-y-2">
        <h4 class="font-black text-white text-sm flex items-center gap-2">
          <span>💡 Regulasi Kelolosan Babak Grup:</span>
        </h4>
        <p>• Peringkat 1 & 2 dari masing-masing grup (Juara & Runner-Up) otomatis lolos ke Babak Semifinal / Babak Gugur Nasional.</p>
        <p>• Penentuan posisi klasemen menerapkan sistem tie-breaker: <strong>{currentTieBreakerOrder.map(r => tieBreakerMeta[r]?.label || r).join(' ➔ ')}</strong>.</p>
      </div>

    </div>

  {:else}
    
    <!-- KNOCKOUT SYSTEM (Tournament Bracket) -->
    <div class="space-y-6">
      <TournamentBracket title="Bagan Babak Gugur Nasional ({selectedCategory}) - Road to Grand Final" />
    </div>

  {/if}

</div>

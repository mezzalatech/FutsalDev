<script lang="ts">
  import { onMount } from "svelte";
  import { 
    matchesStore, 
    playersStore, 
    academiesStore, 
    teamsStore,
    standingsStore, 
    competitionsStore,
    articlesStore,
    matchReportsStore 
  } from "$lib/stores/futsal";
  import { fetchMatches, fetchPlayers, fetchAcademies, fetchStandings } from "$lib/api";
  import type { Match, Competition } from "$lib/types";
  import MatchReportModal from "$lib/components/admin/MatchReportModal.svelte";
  import CreateMatchModal from "$lib/components/admin/CreateMatchModal.svelte";
  import CreateCompetitionModal from "$lib/components/admin/CreateCompetitionModal.svelte";

  export let data: any = undefined;
  export let params: any = undefined;

  let selectedReportMatch: Match | null = null;
  let showCreateMatchModal = false;
  let showCreateCompModal = false;

  onMount(async () => {
    try {
      const [matches, players, academies, standings] = await Promise.all([
        fetchMatches(),
        fetchPlayers(),
        fetchAcademies(),
        fetchStandings(),
      ]);
      if (matches?.length) matchesStore.set(matches);
      if (players?.length) playersStore.set(players);
      if (academies?.length) academiesStore.set(academies);
      if (standings?.length) standingsStore.set(standings);
    } catch {
      // offline fallback
    }
  });

  $: liveMatches = $matchesStore.filter(m => m.status === "LIVE");
  $: upcomingMatches = $matchesStore.filter(m => m.status === "SCHEDULED");
  $: pendingPlayers = $playersStore.filter(p => p.verificationStatus === "PENDING");
  $: approvedPlayers = $playersStore.filter(p => p.verificationStatus === "APPROVED");
  $: activeCompetitions = $competitionsStore.filter(c => c.status === "ONGOING" || c.status === "REGISTRATION_OPEN");
</script>

<svelte:head>
  <title>Command Center Superadmin | AAFI Futsal League</title>
</svelte:head>

<div class="space-y-8">
  
  <!-- Top Executive Banner -->
  <div class="glass-panel p-6 sm:p-8 rounded-3xl border border-brand-500/25 shadow-2xl relative overflow-hidden flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
    <div class="space-y-2 max-w-2xl">
      <div class="flex flex-wrap items-center gap-2">
        <span class="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[10px] font-black uppercase tracking-wider flex items-center space-x-1.5">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>Sistem Kompetisi AAFI 2026 Aktif</span>
        </span>
        <span class="px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 border border-brand-400/30 text-[10px] font-bold font-mono">
          Engine Poin 3-2-1-0 & 3-1-0
        </span>
      </div>

      <h1 class="text-2xl sm:text-3xl font-black text-white font-heading tracking-wide">
        Pusat Komando & Operasional Liga
      </h1>
      <p class="text-xs text-teal-200/70 leading-relaxed">
        Selamat datang di Superadmin AAFI. Kelola kompetisi, pantau skor lapangan, verifikasi data atlet, dan buat Berita Acara resmi format spreadsheet secara terintegrasi.
      </p>
    </div>

    <!-- Fast Action Buttons -->
    <div class="flex flex-wrap gap-2.5 shrink-0">
      <button 
        on:click={() => showCreateCompModal = true}
        class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
      >
        <span>➕ Buat Kompetisi</span>
      </button>

      <button 
        on:click={() => showCreateMatchModal = true}
        class="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 border border-brand-500/30 font-bold text-xs transition flex items-center space-x-1.5 shadow-md"
      >
        <span>📅 Buat Jadwal Laga</span>
      </button>

      <a 
        href="/admin/reports"
        class="px-4 py-2.5 rounded-xl bg-navy-900/90 hover:bg-navy-800 text-brand-300 border border-brand-500/30 font-bold text-xs transition flex items-center space-x-1.5 shadow-md"
      >
        <span>📄 Lembar Berita Acara</span>
      </a>
    </div>
  </div>

  <!-- Metric KPI Cards (6 Key Pillars) -->
  <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
    
    <!-- KPI 1: Kompetisi Aktif -->
    <a href="/admin/kompetisi" class="glass-panel p-4 rounded-2xl border border-brand-500/20 hover:border-brand-400/50 transition flex flex-col justify-between space-y-2 shadow-md">
      <div class="flex justify-between items-start">
        <span class="text-[11px] text-teal-300/70 font-semibold">Kompetisi</span>
        <span class="p-1.5 rounded-xl bg-brand-500/15 text-brand-300 text-sm">🏆</span>
      </div>
      <div>
        <h3 class="text-xl font-black text-white font-mono">{$competitionsStore.length}</h3>
        <p class="text-[10px] text-brand-300 font-bold mt-0.5">{activeCompetitions.length} Aktif / Buka</p>
      </div>
    </a>

    <!-- KPI 2: Akademi Master -->
    <a href="/admin/akademi" class="glass-panel p-4 rounded-2xl border border-brand-500/20 hover:border-brand-400/50 transition flex flex-col justify-between space-y-2 shadow-md">
      <div class="flex justify-between items-start">
        <span class="text-[11px] text-teal-300/70 font-semibold">Akademi</span>
        <span class="p-1.5 rounded-xl bg-brand-500/15 text-brand-300 text-sm">🏢</span>
      </div>
      <div>
        <h3 class="text-xl font-black text-white font-mono">{$academiesStore.length}</h3>
        <p class="text-[10px] text-teal-300/80 font-bold mt-0.5">{$teamsStore.length} Tim KU Terdaftar</p>
      </div>
    </a>

    <!-- KPI 3: Pemain & Verifikasi -->
    <a href="/admin/pemain" class="glass-panel p-4 rounded-2xl border border-brand-500/20 hover:border-brand-400/50 transition flex flex-col justify-between space-y-2 shadow-md">
      <div class="flex justify-between items-start">
        <span class="text-[11px] text-teal-300/70 font-semibold">Total Atlet</span>
        <span class="p-1.5 rounded-xl bg-teal-500/15 text-teal-300 text-sm">🏃</span>
      </div>
      <div>
        <h3 class="text-xl font-black text-white font-mono">{$playersStore.length}</h3>
        <p class="text-[10px] text-amber-300 font-bold mt-0.5">⏳ {pendingPlayers.length} Butuh Review</p>
      </div>
    </a>

    <!-- KPI 4: Match Hari Ini -->
    <a href="/admin/pertandingan" class="glass-panel p-4 rounded-2xl border border-brand-500/20 hover:border-brand-400/50 transition flex flex-col justify-between space-y-2 shadow-md">
      <div class="flex justify-between items-start">
        <span class="text-[11px] text-teal-300/70 font-semibold">Pertandingan</span>
        <span class="p-1.5 rounded-xl bg-rose-500/15 text-rose-300 text-sm">⏱️</span>
      </div>
      <div>
        <h3 class="text-xl font-black text-white font-mono">{$matchesStore.length}</h3>
        <p class="text-[10px] {liveMatches.length > 0 ? 'text-rose-400 font-black animate-pulse' : 'text-teal-300/70'} mt-0.5">
          {liveMatches.length > 0 ? `🔴 ${liveMatches.length} Live Sekarang` : `${upcomingMatches.length} Terjadwal`}
        </p>
      </div>
    </a>

    <!-- KPI 5: Berita Acara & DSP -->
    <a href="/admin/reports" class="glass-panel p-4 rounded-2xl border border-brand-500/20 hover:border-brand-400/50 transition flex flex-col justify-between space-y-2 shadow-md">
      <div class="flex justify-between items-start">
        <span class="text-[11px] text-teal-300/70 font-semibold">Berita Acara</span>
        <span class="p-1.5 rounded-xl bg-blue-500/15 text-blue-300 text-sm">📋</span>
      </div>
      <div>
        <h3 class="text-xl font-black text-white font-mono">Format AAFI</h3>
        <p class="text-[10px] text-emerald-300 font-bold mt-0.5">✓ Excel & PDF A4</p>
      </div>
    </a>

    <!-- KPI 6: Publikasi Berita -->
    <a href="/admin/berita" class="glass-panel p-4 rounded-2xl border border-brand-500/20 hover:border-brand-400/50 transition flex flex-col justify-between space-y-2 shadow-md">
      <div class="flex justify-between items-start">
        <span class="text-[11px] text-teal-300/70 font-semibold">CMS Berita</span>
        <span class="p-1.5 rounded-xl bg-amber-500/15 text-amber-300 text-sm">📰</span>
      </div>
      <div>
        <h3 class="text-xl font-black text-white font-mono">{$articlesStore.length}</h3>
        <p class="text-[10px] text-teal-300/80 font-bold mt-0.5">Artikel Terbit</p>
      </div>
    </a>

  </div>

  <!-- Quick Action Hub (Tombol Akses Cepat Alur Kerja) -->
  <div class="glass-panel p-5 rounded-3xl border border-brand-500/20 shadow-xl space-y-3">
    <div class="flex justify-between items-center pb-2 border-b border-brand-500/15">
      <div class="flex items-center space-x-2">
        <span class="text-lg">⚡</span>
        <h3 class="text-sm font-bold text-white font-heading uppercase tracking-wider">Aksi Cepat & Navigasi Operasional</h3>
      </div>
      <span class="text-[11px] text-teal-300/60 font-mono">Pintasan Superadmin</span>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      <a href="/admin/kompetisi" class="p-3 rounded-2xl bg-navy-950/70 border border-brand-500/15 hover:border-brand-400 hover:bg-brand-500/10 transition text-center space-y-1 block">
        <span class="text-xl block">🏆</span>
        <span class="text-xs font-bold text-white block">Seleksi Tim Peserta</span>
        <span class="text-[10px] text-teal-300/60 block">Pilih dari Master</span>
      </a>

      <a href="/admin/pertandingan" class="p-3 rounded-2xl bg-navy-950/70 border border-brand-500/15 hover:border-brand-400 hover:bg-brand-500/10 transition text-center space-y-1 block">
        <span class="text-xl block">⏱️</span>
        <span class="text-xs font-bold text-white block">Operator Wasit Meja</span>
        <span class="text-[10px] text-teal-300/60 block">Timer & Buzzer</span>
      </a>

      <a href="/admin/reports" class="p-3 rounded-2xl bg-navy-950/70 border border-brand-500/15 hover:border-brand-400 hover:bg-brand-500/10 transition text-center space-y-1 block">
        <span class="text-xl block">📄</span>
        <span class="text-xs font-bold text-white block">Berita Acara Excel</span>
        <span class="text-[10px] text-teal-300/60 block">Cetak Lembar A4</span>
      </a>

      <a href="/admin/pemain" class="p-3 rounded-2xl bg-navy-950/70 border border-brand-500/15 hover:border-brand-400 hover:bg-brand-500/10 transition text-center space-y-1 block">
        <span class="text-xl block">🔍</span>
        <span class="text-xs font-bold text-white block">Verifikasi Usia Atlet</span>
        <span class="text-[10px] text-amber-300 block">{pendingPlayers.length} Menunggu</span>
      </a>

      <a href="/klasemen" class="p-3 rounded-2xl bg-navy-950/70 border border-brand-500/15 hover:border-brand-400 hover:bg-brand-500/10 transition text-center space-y-1 block">
        <span class="text-xl block">📊</span>
        <span class="text-xs font-bold text-white block">Klasemen Multi-Sistem</span>
        <span class="text-[10px] text-teal-300/60 block">Liga 1 Putaran / H-A</span>
      </a>

      <a href="/admin/berita" class="p-3 rounded-2xl bg-navy-950/70 border border-brand-500/15 hover:border-brand-400 hover:bg-brand-500/10 transition text-center space-y-1 block">
        <span class="text-xl block">✍️</span>
        <span class="text-xs font-bold text-white block">Posting Berita Liga</span>
        <span class="text-[10px] text-teal-300/60 block">CMS & Publikasi</span>
      </a>
    </div>
  </div>

  <!-- Live & Upcoming Matches Central Feed -->
  <div class="space-y-4">
    <div class="flex justify-between items-center">
      <div>
        <h2 class="text-base font-bold text-white font-heading">Pusat Pertandingan & Skor Terkini</h2>
        <p class="text-xs text-teal-200/60">Laga langsung, jadwal hari ini, dan akses cetak Berita Acara</p>
      </div>
      <a href="/admin/pertandingan" class="text-xs font-bold text-brand-400 hover:text-brand-300 transition">
        Buka Console Operator &rarr;
      </a>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {#each $matchesStore.slice(0, 6) as match}
        <div class="glass-panel p-4 rounded-2xl border border-brand-500/20 space-y-3 flex flex-col justify-between hover:border-brand-400/40 transition">
          <div class="flex justify-between items-center text-[10px]">
            <span class="px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-300 font-bold border border-brand-400/30 truncate max-w-[180px]">
              {match.competitionTitle}
            </span>
            <span class="px-2 py-0.5 rounded-full font-bold {match.status === 'LIVE' ? 'bg-red-500/20 text-red-400 animate-pulse border border-red-500/30 font-black' : match.status === 'FT' ? 'bg-brand-900/80 text-brand-300' : 'bg-navy-900 text-teal-300/70'}">
              {match.status} {match.status === 'LIVE' ? `${match.currentMinute || 15}'` : ''}
            </span>
          </div>

          <div class="flex items-center justify-between py-1">
            <div class="text-center w-5/12 space-y-1">
              <img src={match.homeTeam.logoUrl} alt={match.homeTeam.name} class="w-10 h-10 rounded-full mx-auto object-cover border border-brand-400/40" />
              <div class="text-xs font-bold text-white truncate">{match.homeTeam.name}</div>
            </div>

            <div class="text-center w-2/12 space-y-0.5">
              <div class="font-mono text-xl font-black text-brand-300">
                {match.homeScore} - {match.awayScore}
              </div>
              <div class="text-[9px] text-teal-300/50 uppercase font-mono">VS</div>
            </div>

            <div class="text-center w-5/12 space-y-1">
              <img src={match.awayTeam.logoUrl} alt={match.awayTeam.name} class="w-10 h-10 rounded-full mx-auto object-cover border border-brand-400/40" />
              <div class="text-xs font-bold text-white truncate">{match.awayTeam.name}</div>
            </div>
          </div>

          <div class="pt-2 border-t border-brand-500/10 flex items-center justify-between text-[10px] text-teal-200/60">
            <span>📍 {match.venue}</span>
            <div class="flex space-x-1.5">
              <button 
                on:click={() => selectedReportMatch = match}
                class="px-2 py-1 rounded-lg bg-navy-900 hover:bg-navy-800 text-teal-200 font-bold border border-brand-500/20"
                title="Buka Berita Acara Excel AAFI"
              >
                📄 Berita Acara
              </button>
            </div>
          </div>
        </div>
      {/each}
    </div>
  </div>

  <!-- Two-Column Operational Highlights -->
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
    
    <!-- Left Column: Active Competitions Summary (Col 7) -->
    <div class="lg:col-span-7">
      <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 shadow-xl space-y-4">
        <div class="flex justify-between items-center pb-2 border-b border-brand-500/15">
          <div>
            <h3 class="text-base font-bold text-white font-heading">Kompetisi Sedang Berjalan & Terdaftar</h3>
            <p class="text-xs text-teal-200/60">Monitoring kuota tim peserta dan format kompetisi</p>
          </div>
          <a href="/admin/kompetisi" class="text-xs font-bold text-brand-400 hover:text-brand-300">Kelola &rarr;</a>
        </div>

        <div class="space-y-3">
          {#each $competitionsStore as comp}
            {@const enrolled = comp.enrolledTeamIds?.length || 0}
            <div class="p-4 rounded-2xl bg-navy-950/70 border border-brand-500/15 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:border-brand-400/30 transition">
              <div class="space-y-1">
                <div class="flex items-center space-x-2">
                  <span class="px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 text-[10px] font-bold font-mono">
                    {comp.ageCategory}
                  </span>
                  <h4 class="font-bold text-white text-xs">{comp.title}</h4>
                </div>
                <div class="text-[11px] text-teal-300/60">
                  Format: <span class="text-teal-200">{comp.format === 'LEAGUE_SINGLE_ROUND' ? 'Liga 1 Putaran (Netral)' : comp.format === 'GROUP_KNOCKOUT' ? 'Grup + Gugur' : 'Sistem Gugur'}</span> • Aturan Poin: <span class="text-brand-300 font-bold">{comp.pointSystem === 'AAFI_3_2_1_0' ? 'AAFI (3-2-1-0)' : 'FIFA (3-1-0)'}</span>
                </div>
              </div>

              <div class="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
                <span class="font-mono text-xs font-bold text-brand-300 bg-navy-900 px-2.5 py-1 rounded-xl border border-brand-500/20">
                  {enrolled} / {comp.maxTeams} Tim
                </span>
                <a 
                  href="/admin/kompetisi" 
                  class="px-3 py-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 text-xs font-bold border border-brand-500/20"
                >
                  Tim Peserta
                </a>
              </div>
            </div>
          {/each}
        </div>
      </div>
    </div>

    <!-- Right Column: Verification Queue & Recent Articles (Col 5) -->
    <div class="lg:col-span-5 space-y-6">
      
      <!-- Pending Verification Card -->
      <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 shadow-xl space-y-4">
        <div class="flex justify-between items-center pb-2 border-b border-brand-500/15">
          <div>
            <h3 class="text-base font-bold text-white font-heading">Antrean Verifikasi Dokumen</h3>
            <p class="text-xs text-teal-200/60">Pemeriksaan NISN, Akte, & Batas Usia</p>
          </div>
          <span class="px-2 py-0.5 rounded-full text-xs font-black bg-amber-500/20 text-amber-300 border border-amber-500/30">
            {pendingPlayers.length} Pending
          </span>
        </div>

        {#if pendingPlayers.length > 0}
          <div class="space-y-2.5">
            {#each pendingPlayers.slice(0, 3) as player}
              <div class="p-3 rounded-2xl bg-navy-950/70 border border-brand-500/15 flex items-center justify-between">
                <div class="flex items-center space-x-2.5">
                  <img src={player.photoUrl} alt={player.fullName} class="w-8 h-8 rounded-full object-cover border border-brand-500/30" />
                  <div>
                    <div class="text-xs font-bold text-white">{player.fullName}</div>
                    <div class="text-[10px] text-teal-300/60 font-mono">#{player.jerseyNumber} • {player.teamName || 'Akademi'}</div>
                  </div>
                </div>
                <a href="/admin/pemain" class="px-2.5 py-1 rounded-lg bg-brand-500 text-navy-950 font-black text-[10px] shadow">
                  Periksa
                </a>
              </div>
            {/each}
          </div>
        {:else}
          <div class="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/20 text-center text-xs text-emerald-300">
            ✓ Seluruh dokumen atlet telah diverifikasi sah.
          </div>
        {/if}

        <div class="pt-2">
          <a href="/admin/pemain" class="w-full py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 font-bold text-xs flex items-center justify-center transition border border-brand-500/20">
            Buka Panel Verifikasi Pemain &rarr;
          </a>
        </div>
      </div>

    </div>

  </div>

  <!-- Modals -->
  {#if showCreateCompModal}
    <CreateCompetitionModal onClose={() => showCreateCompModal = false} />
  {/if}

  {#if showCreateMatchModal}
    <CreateMatchModal onClose={() => showCreateMatchModal = false} />
  {/if}

  {#if selectedReportMatch}
    <MatchReportModal match={selectedReportMatch} onClose={() => selectedReportMatch = null} />
  {/if}

</div>

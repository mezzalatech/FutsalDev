<script lang="ts">
  import { 
    competitionsStore, 
    matchesStore, 
    standingsStore, 
    academiesStore, 
    playersStore, 
    teamsStore 
  } from "$lib/stores/futsal";
  import { authStore } from "$lib/stores/auth";
  import type { Competition, Match } from "$lib/types";

  // Category filter
  let selectedCategory: string = "ALL";
  let selectedEventModal: Competition | null = null;

  // Real store bindings
  $: liveOrUpcomingMatches = ($matchesStore || []).slice(0, 6);
  $: activeCompetitions = $competitionsStore || [];

  $: filteredCompetitions = activeCompetitions.filter(comp => {
    if (selectedCategory === "ALL") return true;
    if (selectedCategory === "U16") return comp.ageCategory === "U16";
    if (selectedCategory === "U13") return comp.ageCategory === "U13";
    if (selectedCategory === "LEAGUE") return comp.format === "LEAGUE_DOUBLE_ROUND" || comp.format === "LEAGUE_SINGLE_ROUND";
    return true;
  });

  // Limit to top 4 newest competitions for homepage
  $: displayedCompetitions = filteredCompetitions.slice(0, 4);

  // Category pills list matching official competitions
  const categoryFilters = [
    { id: "ALL", label: "Semua Kompetisi" },
    { id: "U16", label: "Liga U-16 (6 Tim)" },
    { id: "U13", label: "Liga U-13 (5 Tim)" },
  ];

  // Dynamic leader
  $: currentLeader = ($standingsStore && $standingsStore.length > 0) 
    ? $standingsStore[0] 
    : { teamName: "AMYM", points: 6 };

  function openCompetitionModal(comp: Competition) {
    selectedEventModal = comp;
  }

  function closeCompetitionModal() {
    selectedEventModal = null;
  }
</script>

<svelte:head>
  <title>Paser Futsal Development – Portal Resmi Liga & Turnamen AAFI Paser</title>
  <meta name="description" content="Pusat informasi resmi kompetisi, jadwal laga, live score, klasemen, dan direktori akademi futsal Paser Futsal Development 2026." />
</svelte:head>

<div class="relative w-full min-h-screen bg-gradient-to-b from-[#06142e] via-[#040d1f] to-[#020712] text-white">
  
  <!-- Hero Section in Sapphire Frost Theme (2-Column Layout) -->
  <section class="relative pt-24 pb-12 px-6 max-w-[1440px] mx-auto">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
      
      <!-- Left Hero Main Card (8 cols) -->
      <div class="lg:col-span-8 bg-gradient-to-br from-[#081838] via-[#06142e] to-[#030a17] text-white rounded-3xl p-8 sm:p-12 shadow-2xl border-2 border-brand-500/30 space-y-6 backdrop-blur-xl flex flex-col justify-between">
        
        <div class="space-y-6">
          <!-- Tagline Pill with Official Crest & Pride Colors -->
          <div class="inline-flex items-center space-x-2.5 px-4 py-1.5 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider font-host-grotesk border border-brand-400/40 shadow-inner">
            <img src="/pfd.jpeg" alt="Logo" class="w-4 h-4 rounded-full object-cover" />
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Paser Futsal Development • Pusat Kompetisi Resmi</span>
          </div>

          <!-- Main Headline in Tilt Warp -->
          <h1 class="font-tilt-warp text-4xl sm:text-6xl uppercase tracking-tight leading-[0.95] text-white">
            Official Futsal Leagues & Tournaments
          </h1>

          <p class="font-host-grotesk text-teal-100/80 text-base sm:text-lg max-w-2xl font-normal leading-relaxed">
            Pusat kompetisi pembinaan futsal usia dini dan remaja Kabupaten Paser. Menyelenggarakan <strong>Liga AAFI Paser U-16 (6 Tim)</strong> dan <strong>Liga AAFI Paser U-13 (5 Tim)</strong> dengan klasemen otomatis, berita acara wasit, dan direktori klub terverifikasi.
          </p>
        </div>

        <!-- Action Buttons with Sliding Arrows in Sapphire Theme -->
        <div class="flex flex-wrap items-center gap-4 pt-4 border-t border-brand-500/20">
          <!-- Primary CTA Button -->
          <a 
            href="/klasemen" 
            class="athletix-btn athletix-btn-primary group"
          >
            <span>Buka Klasemen Semua Kompetisi</span>
            <div class="athletix-arrow-circle">
              <svg class="w-4 h-4 athletix-arrow-icon first" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="7" y1="17" x2="17" y2="7"></line>
                <polyline points="7 7 17 7 17 17"></polyline>
              </svg>
              <svg class="w-4 h-4 athletix-arrow-icon second" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="7" y1="17" x2="17" y2="7"></line>
                <polyline points="7 7 17 7 17 17"></polyline>
              </svg>
            </div>
          </a>

          <!-- Secondary Button -->
          <a 
            href="/sports" 
            class="athletix-btn athletix-btn-secondary group"
          >
            <span>Match Center & Live Score</span>
            <div class="athletix-arrow-circle">
              <svg class="w-4 h-4 athletix-arrow-icon first" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="7" y1="17" x2="17" y2="7"></line>
                <polyline points="7 7 17 7 17 17"></polyline>
              </svg>
              <svg class="w-4 h-4 athletix-arrow-icon second" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="7" y1="17" x2="17" y2="7"></line>
                <polyline points="7 7 17 7 17 17"></polyline>
              </svg>
            </div>
          </a>
        </div>

      </div>

      <!-- Right Side Live Highlights Widget (4 cols) -->
      <div class="lg:col-span-4 bg-gradient-to-br from-[#06142e] to-[#020712] text-white rounded-3xl p-6 sm:p-7 shadow-2xl border-2 border-brand-500/20 flex flex-col justify-between space-y-6">
        
        <div>
          <div class="flex items-center justify-between pb-3 border-b border-brand-500/20">
            <span class="text-xs font-bold font-host-grotesk text-brand-300 uppercase tracking-wider flex items-center space-x-1.5">
              <span class="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              <span>Laga Pekan Ini</span>
            </span>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-brand-500/20 text-teal-300 border border-brand-400/30">
              LIGA AAFI PASER
            </span>
          </div>

          <!-- Featured Match Strip -->
          <div class="mt-4 space-y-3">
            {#each liveOrUpcomingMatches.slice(0, 2) as m}
              <div class="p-3.5 rounded-2xl bg-navy-950/80 border border-brand-500/15 space-y-2 hover:border-brand-400/30 transition">
                <div class="flex items-center justify-between text-[11px] text-teal-200/70 font-host-grotesk">
                  <span>{m.phase || m.round || 'Pekan Liga'}</span>
                  <span class="px-2 py-0.5 rounded-full {m.status === 'LIVE' ? 'bg-rose-500 text-white font-bold animate-pulse' : 'bg-brand-500/20 text-brand-300 font-semibold'}">
                    {m.status === 'LIVE' ? '● LIVE' : m.status === 'FINISHED' || m.status === 'FT' ? 'FT' : `${m.date || ''} ${m.time || ''}`}
                  </span>
                </div>
                <div class="flex items-center justify-between font-host-grotesk">
                  <div class="font-bold text-sm text-white truncate max-w-[110px]">{m.homeTeam?.name || 'Tim Home'}</div>
                  <div class="font-tilt-warp text-base text-brand-300 bg-black/40 px-2.5 py-0.5 rounded-lg border border-brand-500/30">
                    {m.status === 'FINISHED' || m.status === 'FT' || m.status === 'LIVE' ? `${m.homeScore} - ${m.awayScore}` : 'VS'}
                  </div>
                  <div class="font-bold text-sm text-white truncate max-w-[110px] text-right">{m.awayTeam?.name || 'Tim Away'}</div>
                </div>
              </div>
            {/each}
          </div>
        </div>

        <!-- Quick Leaderboard Snapshot -->
        <div class="pt-4 border-t border-brand-500/20 space-y-2">
          <div class="flex justify-between items-center text-xs font-host-grotesk">
            <span class="text-teal-200/70 font-semibold">Pemuncak Klasemen Liga:</span>
            <span class="font-bold text-amber-300">{currentLeader.teamName} ({currentLeader.points} Pts)</span>
          </div>
          <div class="flex justify-between items-center text-xs font-host-grotesk">
            <span class="text-teal-200/70 font-semibold">Total Tim Terdaftar:</span>
            <span class="font-bold text-brand-300">{$teamsStore.length} Tim</span>
          </div>
          <a 
            href="/klasemen" 
            class="w-full py-2 rounded-xl bg-brand-500/15 hover:bg-brand-500/30 text-brand-300 text-xs font-bold text-center border border-brand-400/30 block transition mt-2"
          >
            Lihat Tabel Klasemen Lengkap &rarr;
          </a>
        </div>

      </div>

    </div>
  </section>

  <!-- Quick Stats Showcase in Dark Sapphire Theme -->
  <section class="relative px-6 max-w-[1440px] mx-auto -mt-2 mb-12">
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div class="bg-navy-900/90 p-5 rounded-2xl border border-brand-500/20 shadow-xl flex flex-col justify-between">
        <span class="text-xs font-semibold text-teal-200/60 uppercase tracking-wider font-host-grotesk">Klub / Akademi</span>
        <div class="font-tilt-warp text-3xl sm:text-4xl text-white mt-2">{$academiesStore.length} Klub</div>
        <span class="text-[11px] text-emerald-400 font-bold mt-1 font-host-grotesk">✓ 100% Paser Terverifikasi</span>
      </div>

      <div class="bg-navy-900/90 p-5 rounded-2xl border border-brand-500/20 shadow-xl flex flex-col justify-between">
        <span class="text-xs font-semibold text-teal-200/60 uppercase tracking-wider font-host-grotesk">Kompetisi Resmi</span>
        <div class="font-tilt-warp text-3xl sm:text-4xl text-brand-400 mt-2">2 Kategori</div>
        <span class="text-[11px] text-teal-300 font-bold mt-1 font-host-grotesk">U-16 (6 Tim) & U-13 (5 Tim)</span>
      </div>

      <div class="bg-navy-900/90 p-5 rounded-2xl border border-brand-500/20 shadow-xl flex flex-col justify-between">
        <span class="text-xs font-semibold text-teal-200/60 uppercase tracking-wider font-host-grotesk">Atlet Terdaftar</span>
        <div class="font-tilt-warp text-3xl sm:text-4xl text-white mt-2">{$playersStore.length}+ Atlet</div>
        <span class="text-[11px] text-brand-300 font-bold mt-1 font-host-grotesk">Screening NISN & Akte Valid</span>
      </div>

      <div class="bg-navy-900/90 p-5 rounded-2xl border border-brand-500/20 shadow-xl flex flex-col justify-between">
        <span class="text-xs font-semibold text-teal-200/60 uppercase tracking-wider font-host-grotesk">Venue Utama</span>
        <div class="font-tilt-warp text-3xl sm:text-4xl text-white mt-2">2 Arena</div>
        <span class="text-[11px] text-purple-300 font-bold mt-1 font-host-grotesk">GOR Sadurengas & GOR Tana Paser</span>
      </div>
    </div>
  </section>

  <!-- Live / Recent Matches Strip -->
  <section class="relative bg-navy-950/60 py-12 px-6 border-y border-brand-500/15">
    <div class="max-w-[1440px] mx-auto space-y-6">
      
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-3">
          <span class="w-3 h-3 rounded-full bg-rose-500 animate-ping"></span>
          <h3 class="font-tilt-warp text-2xl uppercase tracking-tight text-white">
            Laga Terbaru & Jadwal Pekan Berjalan
          </h3>
        </div>
        <a href="/sports" class="text-xs font-bold text-brand-300 uppercase tracking-wider hover:text-brand-200 font-host-grotesk flex items-center space-x-1">
          <span>Lihat Semua Jadwal</span>
          <span>→</span>
        </a>
      </div>

      <!-- Match Cards Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {#each liveOrUpcomingMatches as match}
          <div class="p-4 rounded-2xl bg-navy-900/80 border border-brand-500/20 hover:border-brand-400/40 transition shadow-lg space-y-3">
            <!-- Header: Category & Status -->
            <div class="flex items-center justify-between text-xs font-host-grotesk">
              <span class="font-bold text-teal-200/80 uppercase">{match.ageCategory || 'U16'} • {match.phase || 'Liga Paser'}</span>
              {#if match.status === 'LIVE'}
                <span class="px-2 py-0.5 rounded-full bg-rose-500 text-white font-bold text-[10px] animate-pulse">
                  ● LIVE {match.currentMinute || match.minute || '34'}'
                </span>
              {:else if match.status === 'FINISHED' || match.status === 'FT'}
                <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold text-[10px]">
                  FT Selesai
                </span>
              {:else}
                <span class="px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 font-bold text-[10px]">
                  {match.matchDate || 'Terjadwal'}
                </span>
              {/if}
            </div>

            <!-- Scoreboard Row -->
            <div class="flex items-center justify-between py-2 border-y border-brand-500/10">
              <!-- Home Team -->
              <div class="flex items-center space-x-2.5 flex-1 min-w-0">
                <div class="w-8 h-8 rounded-lg bg-navy-950 border border-brand-500/30 flex items-center justify-center font-bold text-xs">
                  ⚽
                </div>
                <span class="font-host-grotesk font-bold text-sm text-white truncate">{match.homeTeam?.name || 'Tim A'}</span>
              </div>

              <!-- Score -->
              <div class="px-4 font-tilt-warp text-xl text-brand-300 flex-shrink-0">
                {#if match.status === 'FINISHED' || match.status === 'FT' || match.status === 'LIVE'}
                  {match.homeScore} - {match.awayScore}
                {:else}
                  <span class="text-xs text-teal-200/40 font-host-grotesk font-bold">VS</span>
                {/if}
              </div>

              <!-- Away Team -->
              <div class="flex items-center space-x-2.5 flex-1 min-w-0 justify-end">
                <span class="font-host-grotesk font-bold text-sm text-white truncate text-right">{match.awayTeam?.name || 'Tim B'}</span>
                <div class="w-8 h-8 rounded-lg bg-navy-950 border border-brand-500/30 flex items-center justify-center font-bold text-xs">
                  🛡️
                </div>
              </div>
            </div>

            <!-- Venue Footer -->
            <div class="text-[11px] text-teal-200/60 font-host-grotesk flex items-center justify-between">
              <span>📍 {match.venue || 'GOR Sadurengas Paser'}</span>
              <span class="text-brand-300 font-semibold">{match.court || 'Court 1'}</span>
            </div>
          </div>
        {/each}
      </div>

    </div>
  </section>

  <!-- Events & Competitions Grid Section (Real Store Data) -->
  <section class="relative py-16 px-6 border-b border-brand-500/15">
    <div class="max-w-[1440px] mx-auto space-y-12">
      
      <!-- Section Heading & Filter Bar -->
      <div class="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div class="space-y-2">
          <h2 class="font-tilt-warp text-3xl sm:text-5xl uppercase tracking-tight text-white">
            Kompetisi Resmi Paser
          </h2>
          <p class="font-host-grotesk text-teal-200/70 text-base max-w-xl">
            Daftar kompetisi resmi pembinaan usia muda Paser Futsal Development kategori U-16 dan U-13.
          </p>
        </div>

        <!-- Filter Category Tabs -->
        <div class="flex flex-wrap items-center gap-2 bg-navy-900 p-1.5 rounded-2xl border border-brand-500/20">
          {#each categoryFilters as cat}
            <button 
              type="button"
              on:click={() => selectedCategory = cat.id}
              class="px-3.5 py-1.5 rounded-xl font-host-grotesk text-xs font-semibold uppercase tracking-wider transition {selectedCategory === cat.id ? 'bg-brand-500 text-navy-950 font-black shadow-md' : 'text-teal-200/70 hover:text-white'}"
            >
              {cat.label}
            </button>
          {/each}
        </div>
      </div>

      <!-- Competitions Grid (Max 4 newest) -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
        {#each displayedCompetitions as comp}
          <div 
            on:click={() => openCompetitionModal(comp)}
            on:keydown={(e) => e.key === 'Enter' && openCompetitionModal(comp)}
            tabindex="0"
            role="button"
            class="athletix-event-card group cursor-pointer text-left focus:outline-none bg-navy-900/90 border border-brand-500/25 hover:border-brand-400/50 transition rounded-3xl overflow-hidden shadow-2xl"
          >
            <!-- Event Thumbnail Image -->
            <div class="relative w-full pt-[55%] overflow-hidden bg-navy-950">
              <img 
                src={comp.bannerUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80"} 
                alt={comp.title} 
                class="card-img absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
                on:error={(e) => { const img = e.currentTarget; if (img instanceof HTMLImageElement) img.src = '/pfd.jpeg'; }}
              />
              <div class="absolute top-3 right-3 px-3 py-1 rounded-full bg-navy-950/85 backdrop-blur-md text-brand-300 text-xs font-bold font-host-grotesk uppercase border border-brand-400/30">
                {comp.status === 'ONGOING' ? 'Sedang Berjalan' : comp.status === 'REGISTRATION_OPEN' ? 'Pendaftaran Dibuka' : 'Draft / Terjadwal'}
              </div>
            </div>

            <!-- Card Content Body -->
            <div class="p-6 sm:p-7 flex flex-col justify-between flex-1 space-y-6">
              <div class="space-y-3">
                <!-- Pill Badge -->
                <div class="flex items-center space-x-2">
                  <div class="athletix-pill bg-brand-500/20 text-brand-300 border border-brand-400/30 px-3 py-0.5 rounded-full text-xs font-bold">
                    Kategori {comp.ageCategory || 'U16'}
                  </div>
                  <span class="text-xs text-teal-200/60 font-host-grotesk font-semibold">
                    {comp.maxTeams || (comp.ageCategory === 'U16' ? 6 : 5)} Tim Peserta
                  </span>
                </div>

                <!-- Title -->
                <h3 class="font-tilt-warp text-2xl sm:text-3xl uppercase tracking-tight text-white group-hover:text-brand-300 transition-colors">
                  {comp.title}
                </h3>

                <p class="font-host-grotesk text-teal-100/80 text-sm line-clamp-2">
                  {comp.description || 'Kompetisi resmi pembinaan futsal asosiasi.'}
                </p>
              </div>

              <!-- Location Row with Map Pin -->
              <div class="pt-4 border-t border-brand-500/20 flex items-center justify-between text-sm text-teal-200/70 font-host-grotesk">
                <div class="flex items-center space-x-1.5 truncate">
                  <svg class="w-4 h-4 text-brand-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  <span class="truncate">{comp.venue || 'GOR Sadurengas Paser'}</span>
                </div>
                <span class="text-xs font-bold text-brand-300 group-hover:text-brand-200 transition flex-shrink-0">
                  Lihat Klasemen & Detail →
                </span>
              </div>
            </div>
          </div>
        {/each}
      </div>

    </div>
  </section>

  <!-- Navigation Callout Banners Section in Dark Sapphire Style -->
  <section class="relative py-16 px-6">
    <div class="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
      
      <!-- 1. Banner: Daftar Klub Terdaftar -->
      <div class="athletix-nav-banner group bg-gradient-to-br from-navy-900 to-navy-950 border border-brand-500/30 rounded-3xl p-8 relative overflow-hidden shadow-2xl">
        <div class="relative z-20 space-y-6">
          <div class="w-12 h-12 rounded-2xl bg-brand-500/20 border border-brand-400/30 flex items-center justify-center text-white text-xl">
            🛡️
          </div>

          <div class="space-y-3">
            <h2 class="font-tilt-warp text-3xl sm:text-4xl uppercase tracking-tight text-white">
              Direktori Klub Resmi Paser
            </h2>
            <p class="font-host-grotesk text-teal-100/80 text-sm sm:text-base max-w-md">
              Akses profil 8 klub futsal resmi anggota Paser Futsal Development dengan lisensi pelatih dan data pemain.
            </p>
          </div>
        </div>

        <!-- Banner Button -->
        <div class="relative z-20 pt-6">
          <a 
            href="/members" 
            class="athletix-btn athletix-btn-primary group inline-flex"
          >
            <span>Lihat Direktori Klub ({$academiesStore.length})</span>
            <div class="athletix-arrow-circle">
              <svg class="w-4 h-4 athletix-arrow-icon first" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="7" y1="17" x2="17" y2="7"></line>
                <polyline points="7 7 17 7 17 17"></polyline>
              </svg>
              <svg class="w-4 h-4 athletix-arrow-icon second" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="7" y1="17" x2="17" y2="7"></line>
                <polyline points="7 7 17 7 17 17"></polyline>
              </svg>
            </div>
          </a>
        </div>
      </div>

      <!-- 2. Banner: Masuk Portal Pengurus / Admin -->
      <div class="athletix-nav-banner group bg-gradient-to-br from-[#06142e] to-[#030a17] border border-brand-500/30 rounded-3xl p-8 relative overflow-hidden shadow-2xl">
        <div class="relative z-20 space-y-6">
          <div class="w-12 h-12 rounded-2xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-white text-xl">
            👑
          </div>

          <div class="space-y-3">
            <h2 class="font-tilt-warp text-3xl sm:text-4xl uppercase tracking-tight text-white">
              Portal Admin & Pengurus
            </h2>
            <p class="font-host-grotesk text-teal-100/80 text-sm sm:text-base max-w-md">
              Akses panel manajemen kompetisi, verifikasi berkas atlet, pencetakan lembar DSP resmi, dan live score wasit.
            </p>
          </div>
        </div>

        <!-- Banner Button -->
        <div class="relative z-20 pt-6">
          <a 
            href="/admin" 
            class="athletix-btn athletix-btn-secondary group inline-flex"
          >
            <span>Masuk Panel Pengurus</span>
            <div class="athletix-arrow-circle">
              <svg class="w-4 h-4 athletix-arrow-icon first" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="7" y1="17" x2="17" y2="7"></line>
                <polyline points="7 7 17 7 17 17"></polyline>
              </svg>
              <svg class="w-4 h-4 athletix-arrow-icon second" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="7" y1="17" x2="17" y2="7"></line>
                <polyline points="7 7 17 7 17 17"></polyline>
              </svg>
            </div>
          </a>
        </div>
      </div>

    </div>
  </section>

  <!-- Interactive Event Detail Modal -->
  {#if selectedEventModal}
    <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div class="bg-navy-900 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-6 border border-brand-500/30 text-white">
        
        <div class="flex items-start justify-between pb-4 border-b border-brand-500/20">
          <div>
            <span class="px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold border border-brand-400/30">
              Kategori {selectedEventModal.ageCategory || 'U16'}
            </span>
            <h3 class="font-tilt-warp text-2xl sm:text-3xl text-white mt-2">{selectedEventModal.title}</h3>
            <p class="text-xs text-teal-200/70 font-host-grotesk mt-1">
              {selectedEventModal.startDate || ''} s/d {selectedEventModal.endDate || ''} • {selectedEventModal.venue || 'GOR Sadurengas'}
            </p>
          </div>
          <button 
            type="button" 
            on:click={closeCompetitionModal}
            class="w-8 h-8 rounded-full bg-navy-950 border border-brand-500/30 hover:border-brand-400 flex items-center justify-center text-teal-200 font-bold"
          >
            ✕
          </button>
        </div>

        <div class="space-y-4 text-sm font-host-grotesk text-teal-100/90">
          <div>
            <h4 class="font-bold text-brand-300 uppercase text-xs tracking-wider mb-1">Deskripsi Turnamen</h4>
            <p class="leading-relaxed">{selectedEventModal.description || 'Kompetisi resmi pembinaan futsal asosiasi.'}</p>
          </div>

          <div class="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-navy-950/80 border border-brand-500/20 text-xs">
            <div>
              <span class="text-teal-200/60 block">Format Pertandingan:</span>
              <strong class="text-white text-sm">{selectedEventModal.format === 'LEAGUE_DOUBLE_ROUND' ? 'Liga Sistem Home & Away' : 'Sistem Kompetisi Penuh'}</strong>
            </div>
            <div>
              <span class="text-teal-200/60 block">Sistem Poin:</span>
              <strong class="text-white text-sm">Regulasi AAFI (Menang 3, MP 2, KP 1, Kalah 0)</strong>
            </div>
          </div>
        </div>

        <div class="flex items-center space-x-3 pt-4 border-t border-brand-500/20">
          <a 
            href="/klasemen" 
            class="flex-1 py-3 rounded-full bg-brand-500 text-navy-950 font-host-grotesk text-xs font-bold text-center uppercase tracking-wider hover:bg-brand-400 transition"
          >
            Buka Klasemen Kompetisi Ini →
          </a>
          <button 
            type="button" 
            on:click={closeCompetitionModal}
            class="px-5 py-3 rounded-full bg-navy-950 border border-brand-500/30 text-teal-200 font-host-grotesk text-xs font-bold uppercase hover:text-white transition"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  {/if}

</div>

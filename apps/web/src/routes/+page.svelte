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

  // Selected week for live match ticker
  $: liveOrUpcomingMatches = $matchesStore.slice(0, 6);
  $: activeCompetitions = $competitionsStore;

  $: filteredCompetitions = activeCompetitions.filter(comp => {
    if (selectedCategory === "ALL") return true;
    if (selectedCategory === "Futsal") return comp.title.toLowerCase().includes("futsal") || comp.title.toLowerCase().includes("aafi");
    if (selectedCategory === "U16") return comp.ageCategory === "U16";
    if (selectedCategory === "U14") return comp.ageCategory === "U14";
    if (selectedCategory === "LEAGUE") return comp.format === "LEAGUE_SINGLE_ROUND" || comp.format === "LEAGUE_HOME_AWAY";
    if (selectedCategory === "KNOCKOUT") return comp.format === "KNOCKOUT" || comp.format === "GROUP_KNOCKOUT";
    return true;
  });

  // Category pills list
  const categoryFilters = [
    { id: "ALL", label: "Semua Kompetisi" },
    { id: "Futsal", label: "Liga AAFI Paser" },
    { id: "U16", label: "Kategori U-16" },
    { id: "U14", label: "Kategori U-14" },
    { id: "LEAGUE", label: "Format Liga (10 Tim)" },
    { id: "KNOCKOUT", label: "Piala Gugur" },
  ];

  function openCompetitionModal(comp: Competition) {
    selectedEventModal = comp;
  }

  function closeCompetitionModal() {
    selectedEventModal = null;
  }
</script>

<svelte:head>
  <title>Paser Futsal Development – Official League & Tournament Portal</title>
  <meta name="description" content="Pusat informasi resmi kompetisi, jadwal laga, live score, klasemen, dan direktori 10 akademi futsal Paser Futsal Development 2026." />
</svelte:head>

<div class="relative w-full overflow-hidden bg-[#fafafa]">
  
  <!-- Fixed Dynamic Pattern Canvas Background in Sapphire Frost Pride Colors -->
  <div class="fixed inset-0 z-0 bg-gradient-to-br from-[#0b224d] via-[#071630] to-[#030a17] pointer-events-none flex items-center justify-center">
    <svg class="w-full h-full opacity-20 object-cover" viewBox="0 0 1000 1000" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M0 200 Q 250 100 500 200 T 1000 200" stroke="#38bdf8" stroke-width="2"/>
      <path d="M0 400 Q 250 300 500 400 T 1000 400" stroke="#2563eb" stroke-width="2"/>
      <path d="M0 600 Q 250 500 500 600 T 1000 600" stroke="#38bdf8" stroke-width="2"/>
      <path d="M0 800 Q 250 700 500 800 T 1000 800" stroke="#2563eb" stroke-width="2"/>
    </svg>
    <!-- Cyan Glow Orbs -->
    <div class="absolute top-1/4 left-1/3 w-96 h-96 rounded-full bg-brand-500/15 blur-3xl pointer-events-none"></div>
    <div class="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none"></div>
  </div>

  <!-- Hero Section in Sapphire Frost Theme (2-Column Dense Layout) -->
  <section class="relative z-10 pt-24 pb-8 md:pt-28 md:pb-12 px-6 max-w-[1440px] mx-auto">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
      
      <!-- Left Hero Main Card (8 cols) -->
      <div class="lg:col-span-8 bg-gradient-to-br from-[#081838] via-[#06142e] to-[#030a17] text-[#fafafa] rounded-3xl p-8 sm:p-12 shadow-2xl border-2 border-brand-500/30 space-y-6 backdrop-blur-xl flex flex-col justify-between">
        
        <div class="space-y-6">
          <!-- Tagline Pill with Official Crest & Pride Colors -->
          <div class="inline-flex items-center space-x-2.5 px-4 py-1.5 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider font-host-grotesk border border-brand-400/40 shadow-inner">
            <img src="/pfd.jpeg" alt="Logo" class="w-4 h-4 rounded-full object-cover" />
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Paser Futsal Development • Pusat Kompetisi Resmi</span>
          </div>

          <!-- Main Headline in Tilt Warp -->
          <h1 class="font-tilt-warp text-4xl sm:text-6xl uppercase tracking-tight leading-[0.95] text-white">
            Official Futsal Leagues, Tournaments & Club Hub
          </h1>

          <p class="font-host-grotesk text-teal-100/80 text-base sm:text-lg max-w-2xl font-normal leading-relaxed">
            Pusat kompetisi pembinaan futsal usia dini dan remaja Kabupaten Paser. Menghadirkan sistem liga 10 tim home-away, klasemen otomatis, berita acara digital wasit, dan direktori akademi terverifikasi.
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
              18 PEKAN LIGA
            </span>
          </div>

          <!-- Featured Match Strip -->
          <div class="mt-4 space-y-3">
            {#each $matchesStore.slice(0, 2) as m}
              <div class="p-3.5 rounded-2xl bg-navy-950/80 border border-brand-500/15 space-y-2 hover:border-brand-400/30 transition">
                <div class="flex items-center justify-between text-[11px] text-teal-200/70 font-host-grotesk">
                  <span>{m.phase || m.round || 'Pekan Liga'}</span>
                  <span class="px-2 py-0.5 rounded-full {m.status === 'LIVE' ? 'bg-rose-500 text-white font-bold animate-pulse' : 'bg-brand-500/20 text-brand-300 font-semibold'}">
                    {m.status === 'LIVE' ? '● LIVE' : m.status === 'FINISHED' ? 'FT' : `${m.date} ${m.time}`}
                  </span>
                </div>
                <div class="flex items-center justify-between font-host-grotesk">
                  <div class="font-bold text-sm text-white truncate max-w-[110px]">{m.homeTeam.name}</div>
                  <div class="font-tilt-warp text-base text-brand-300 bg-black/40 px-2.5 py-0.5 rounded-lg border border-brand-500/30">
                    {m.status === 'FINISHED' || m.status === 'LIVE' ? `${m.homeScore} - ${m.awayScore}` : 'VS'}
                  </div>
                  <div class="font-bold text-sm text-white truncate max-w-[110px] text-right">{m.awayTeam.name}</div>
                </div>
              </div>
            {/each}
          </div>
        </div>

        <!-- Quick Leaderboard Snapshot -->
        <div class="pt-4 border-t border-brand-500/20 space-y-2">
          <div class="flex justify-between items-center text-xs font-host-grotesk">
            <span class="text-teal-200/70 font-semibold">Pemuncak Klasemen Liga:</span>
            <span class="font-bold text-amber-300">TPFA Futsal (15 Pts)</span>
          </div>
          <div class="flex justify-between items-center text-xs font-host-grotesk">
            <span class="text-teal-200/70 font-semibold">Top Skor Sementara:</span>
            <span class="font-bold text-brand-300">M. Rizky (8 Gol)</span>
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

  <!-- Live Matches Ticker & Quick Stats Showcase -->
  <section class="relative z-10 px-6 max-w-[1440px] mx-auto -mt-6 mb-12">
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div class="bg-white p-5 rounded-2xl border border-black/10 shadow-lg flex flex-col justify-between">
        <span class="text-xs font-semibold text-black/50 uppercase tracking-wider font-host-grotesk">Klub Peserta</span>
        <div class="font-tilt-warp text-3xl sm:text-4xl text-black mt-2">{$academiesStore.length} Akademi</div>
        <span class="text-[11px] text-emerald-600 font-bold mt-1 font-host-grotesk">✓ 100% Terverifikasi</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-black/10 shadow-lg flex flex-col justify-between">
        <span class="text-xs font-semibold text-black/50 uppercase tracking-wider font-host-grotesk">Sistem Liga</span>
        <div class="font-tilt-warp text-3xl sm:text-4xl text-black mt-2">18 Pekan</div>
        <span class="text-[11px] text-brand-600 font-bold mt-1 font-host-grotesk">Home & Away Putaran 1-2</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-black/10 shadow-lg flex flex-col justify-between">
        <span class="text-xs font-semibold text-black/50 uppercase tracking-wider font-host-grotesk">Atlet Terdaftar</span>
        <div class="font-tilt-warp text-3xl sm:text-4xl text-black mt-2">{$playersStore.length}+ Pemain</div>
        <span class="text-[11px] text-blue-600 font-bold mt-1 font-host-grotesk">Screening NISN & Akte</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-black/10 shadow-lg flex flex-col justify-between">
        <span class="text-xs font-semibold text-black/50 uppercase tracking-wider font-host-grotesk">Venue Resmi</span>
        <div class="font-tilt-warp text-3xl sm:text-4xl text-black mt-2">3 Arena</div>
        <span class="text-[11px] text-purple-600 font-bold mt-1 font-host-grotesk">GOR Sadurengas & POPKI</span>
      </div>
    </div>
  </section>

  <!-- Live / Recent Matches Strip -->
  <section class="relative z-10 bg-white py-12 px-6 border-y border-[#0d0d0d]/10">
    <div class="max-w-[1440px] mx-auto space-y-6">
      
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-3">
          <span class="w-3 h-3 rounded-full bg-rose-500 animate-ping"></span>
          <h3 class="font-tilt-warp text-2xl uppercase tracking-tight text-black">
            Laga Terbaru & Jadwal Pekan Berjalan
          </h3>
        </div>
        <a href="/sports" class="text-xs font-bold text-black uppercase tracking-wider hover:text-black/60 font-host-grotesk flex items-center space-x-1">
          <span>Lihat Semua Jadwal</span>
          <span>→</span>
        </a>
      </div>

      <!-- Match Cards Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {#each liveOrUpcomingMatches as match}
          <div class="p-4 rounded-2xl bg-[#fafafa] border border-black/10 hover:border-black/30 transition shadow-sm space-y-3">
            <!-- Header: Category & Status -->
            <div class="flex items-center justify-between text-xs font-host-grotesk">
              <span class="font-bold text-black/60 uppercase">{match.ageCategory} • {match.phase || 'Liga Paser'}</span>
              {#if match.status === 'LIVE'}
                <span class="px-2 py-0.5 rounded-full bg-rose-500 text-white font-bold text-[10px] animate-pulse">
                  ● LIVE {match.currentMinute || match.minute || '34'}'
                </span>
              {:else if match.status === 'FINISHED' || match.status === 'FT'}
                <span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-800 border border-emerald-500/30 font-bold text-[10px]">
                  FT Selesai
                </span>
              {:else}
                <span class="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-800 font-bold text-[10px]">
                  {match.matchDate || 'Terjadwal'}
                </span>
              {/if}
            </div>

            <!-- Scoreboard Row -->
            <div class="flex items-center justify-between py-2 border-y border-black/5">
              <!-- Home Team -->
              <div class="flex items-center space-x-2.5 flex-1 min-w-0">
                <div class="w-8 h-8 rounded-lg bg-black/5 flex items-center justify-center font-bold text-xs">
                  ⚽
                </div>
                <span class="font-host-grotesk font-bold text-sm text-black truncate">{match.homeTeam.name}</span>
              </div>

              <!-- Score -->
              <div class="px-4 font-tilt-warp text-xl text-black flex-shrink-0">
                {#if match.status === 'FINISHED' || match.status === 'FT' || match.status === 'LIVE'}
                  {match.homeScore} - {match.awayScore}
                {:else}
                  <span class="text-xs text-black/40 font-host-grotesk font-bold">VS</span>
                {/if}
              </div>

              <!-- Away Team -->
              <div class="flex items-center space-x-2.5 flex-1 min-w-0 justify-end">
                <span class="font-host-grotesk font-bold text-sm text-black truncate text-right">{match.awayTeam.name}</span>
                <div class="w-8 h-8 rounded-lg bg-black/5 flex items-center justify-center font-bold text-xs">
                  🛡️
                </div>
              </div>
            </div>

            <!-- Venue Footer -->
            <div class="text-[11px] text-black/50 font-host-grotesk flex items-center justify-between">
              <span>📍 {match.venue}</span>
              <span class="text-black/70 font-semibold">{match.court || 'Court 1'}</span>
            </div>
          </div>
        {/each}
      </div>

    </div>
  </section>

  <!-- Events & Competitions Grid Section (Real Store Data) -->
  <section class="relative z-10 bg-[#fafafa] py-16 px-6 border-b border-[#0d0d0d]/10">
    <div class="max-w-[1440px] mx-auto space-y-12">
      
      <!-- Section Heading & Filter Bar -->
      <div class="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div class="space-y-2">
          <h2 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-black">
            Events and Competitions
          </h2>
          <p class="font-host-grotesk text-black/60 text-base max-w-xl">
            Daftar turnamen resmi, liga reguler 10 tim home-away, serta festival pembinaan futsal usia dini Paser Futsal Development.
          </p>
        </div>

        <!-- Filter Category Tabs -->
        <div class="flex flex-wrap items-center gap-2 bg-black/5 p-1.5 rounded-2xl">
          {#each categoryFilters as cat}
            <button 
              type="button"
              on:click={() => selectedCategory = cat.id}
              class="px-3.5 py-1.5 rounded-xl font-host-grotesk text-xs font-semibold uppercase tracking-wider transition {selectedCategory === cat.id ? 'bg-black text-white shadow-sm' : 'text-black/70 hover:text-black'}"
            >
              {cat.label}
            </button>
          {/each}
        </div>
      </div>

      <!-- Competitions Grid (.event-blocks.full-blocks) -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        {#each filteredCompetitions as comp}
          <div 
            on:click={() => openCompetitionModal(comp)}
            on:keydown={(e) => e.key === 'Enter' && openCompetitionModal(comp)}
            tabindex="0"
            role="button"
            class="athletix-event-card group cursor-pointer text-left focus:outline-none"
          >
            <!-- Event Thumbnail Image -->
            <div class="relative w-full pt-[62%] overflow-hidden bg-black/5">
              <img 
                src={comp.bannerUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80"} 
                alt={comp.title} 
                class="card-img absolute inset-0 w-full h-full object-cover"
                loading="lazy"
              />
              <div class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-[10px] font-bold font-host-grotesk uppercase">
                {comp.status === 'ONGOING' ? 'Sedang Berjalan' : comp.status === 'REGISTRATION_OPEN' ? 'Pendaftaran Dibuka' : 'Draft / Terjadwal'}
              </div>
            </div>

            <!-- Card Content Body -->
            <div class="p-6 sm:p-7 flex flex-col justify-between flex-1 space-y-6">
              <div class="space-y-3">
                <!-- Pill Badge -->
                <div class="flex items-center space-x-2">
                  <div class="athletix-pill">
                    {comp.ageCategory || 'U-16'}
                  </div>
                  <span class="text-xs text-black/50 font-host-grotesk font-semibold">
                    {comp.format === 'LEAGUE_HOME_AWAY' ? '10 Tim Home-Away' : comp.format === 'LEAGUE_SINGLE_ROUND' ? 'Single Round' : 'Sistem Gugur'}
                  </span>
                </div>

                <!-- Date in Tilt Warp -->
                <h3 class="font-tilt-warp text-2xl sm:text-3xl uppercase tracking-tight text-black">
                  {comp.startDate} – {comp.endDate}
                </h3>

                <!-- Title -->
                <p class="font-host-grotesk text-black text-lg sm:text-xl font-medium leading-snug">
                  {comp.title}
                </p>

                <p class="font-host-grotesk text-black/60 text-xs line-clamp-2">
                  {comp.description || 'Kompetisi resmi pembinaan futsal asosiasi.'}
                </p>
              </div>

              <!-- Location Row with Map Pin -->
              <div class="pt-4 border-t border-black/10 flex items-center justify-between text-sm text-black/60 font-host-grotesk">
                <div class="flex items-center space-x-1.5 truncate">
                  <svg class="w-4 h-4 text-black/40 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  <span class="truncate">{comp.venue || 'GOR Sadurengas Paser'}</span>
                </div>
                <span class="text-xs font-bold text-black group-hover:text-rose-600 transition flex-shrink-0">
                  Detail →
                </span>
              </div>
            </div>
          </div>
        {/each}
      </div>

    </div>
  </section>

  <!-- Navigation Callout Banners Section -->
  <section class="relative z-10 bg-[#fafafa] py-16 px-6">
    <div class="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
      
      <!-- 1. Banner: Join the Association -->
      <div class="athletix-nav-banner group bg-black/90 relative">
        <img 
          src="https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=1200&auto=format&fit=crop&q=80" 
          alt="Athlete" 
          class="banner-bg-img absolute inset-0 w-full h-full object-cover opacity-40 z-0"
          loading="lazy"
        />
        <div class="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10"></div>

        <!-- Banner Content Top -->
        <div class="relative z-20 space-y-6">
          <div class="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white text-xl">
            🚩
          </div>

          <div class="space-y-3">
            <h2 class="font-tilt-warp text-3xl sm:text-5xl uppercase tracking-tight text-white">
              Daftarkan Akademi Anda
            </h2>
            <p class="font-host-grotesk text-white/80 text-base sm:text-lg max-w-md">
              Bergabunglah ke dalam ekosistem resmi Paser Futsal Development. Dapatkan akses verifikasi atlet dan ikuti kompetisi resmi.
            </p>
          </div>
        </div>

        <!-- Banner Button -->
        <div class="relative z-20 pt-8">
          <a 
            href="/members" 
            class="athletix-btn athletix-btn-primary group"
          >
            <span>Lihat Klub Terdaftar ({$academiesStore.length})</span>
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

      <!-- 2. Banner: Reach Out to Our Team -->
      <div class="athletix-nav-banner group bg-black/90 relative">
        <img 
          src="https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1200&auto=format&fit=crop&q=80" 
          alt="Soccer player" 
          class="banner-bg-img absolute inset-0 w-full h-full object-cover opacity-40 z-0"
          loading="lazy"
        />
        <div class="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10"></div>

        <!-- Banner Content Top -->
        <div class="relative z-20 space-y-6">
          <div class="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white text-xl">
            ✏️
          </div>

          <div class="space-y-3">
            <h2 class="font-tilt-warp text-3xl sm:text-5xl uppercase tracking-tight text-white">
              Sekretariat & Panpel
            </h2>
            <p class="font-host-grotesk text-white/80 text-base sm:text-lg max-w-md">
              Hubungi sekretariat Paser Futsal Dev untuk rekomendasi event, jadwal pertandingan, dan kemitraan sponsorship.
            </p>
          </div>
        </div>

        <!-- Banner Button -->
        <div class="relative z-20 pt-8">
          <a 
            href="/contact" 
            class="athletix-btn athletix-btn-secondary group"
          >
            <span>Hubungi Panitia</span>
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
    <div class="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div class="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-6 border border-black/10">
        
        <div class="flex items-start justify-between pb-4 border-b border-black/10">
          <div>
            <span class="athletix-pill">{selectedEventModal.ageCategory || 'U-16'}</span>
            <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black mt-2">{selectedEventModal.title}</h3>
            <p class="text-xs text-black/60 font-host-grotesk mt-1">
              {selectedEventModal.startDate} s/d {selectedEventModal.endDate} • {selectedEventModal.venue}
            </p>
          </div>
          <button 
            type="button" 
            on:click={closeCompetitionModal}
            class="w-8 h-8 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center text-black font-bold"
          >
            ✕
          </button>
        </div>

        <div class="space-y-4 text-sm font-host-grotesk text-black/80">
          <div>
            <h4 class="font-bold text-black uppercase text-xs tracking-wider mb-1">Deskripsi Turnamen</h4>
            <p class="leading-relaxed">{selectedEventModal.description || 'Kompetisi resmi pembinaan futsal usia dini dan remaja.'}</p>
          </div>

          <div class="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-[#fafafa] border border-black/10 text-xs">
            <div>
              <span class="text-black/50 block">Format Pertandingan:</span>
              <strong class="text-black text-sm">{selectedEventModal.format === 'LEAGUE_HOME_AWAY' ? 'Liga 10 Tim (Home & Away 18 Pekan)' : selectedEventModal.format === 'LEAGUE_SINGLE_ROUND' ? 'Single Round' : 'Sistem Gugur / Knockout'}</strong>
            </div>
            <div>
              <span class="text-black/50 block">Sistem Poin:</span>
              <strong class="text-black text-sm">{selectedEventModal.pointSystem === 'AAFI_3_2_1_0' ? 'Menang 3, Seri Gol 2, Seri Kacamata 1, Kalah 0' : 'Standar FIFA (3, 1, 0)'}</strong>
            </div>
          </div>

          <!-- 10 Participating Clubs -->
          <div>
            <h4 class="font-bold text-black uppercase text-xs tracking-wider mb-2">10 Akademi / Klub Peserta</h4>
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {#each $academiesStore as acad}
                <div class="p-2 rounded-xl bg-[#fafafa] border border-black/10 text-center space-y-1">
                  <img src={acad.logoUrl} alt={acad.name} class="w-8 h-8 mx-auto rounded-lg object-cover" />
                  <div class="text-[10px] font-bold text-black truncate">{acad.name}</div>
                </div>
              {/each}
            </div>
          </div>
        </div>

        <div class="flex items-center space-x-3 pt-4 border-t border-black/10">
          <a 
            href="/sports" 
            class="flex-1 py-3 rounded-full bg-black text-white font-host-grotesk text-xs font-bold text-center uppercase tracking-wider hover:bg-black/80 transition"
          >
            Buka Match Center & Jadwal Lengkap →
          </a>
          <button 
            type="button" 
            on:click={closeCompetitionModal}
            class="px-5 py-3 rounded-full bg-black/5 text-black font-host-grotesk text-xs font-bold uppercase hover:bg-black/10 transition"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  {/if}

</div>

<script lang="ts">
  import { competitionsStore, academiesStore } from "$lib/stores/futsal";
  import type { Competition } from "$lib/types";

  let searchQuery = "";
  let selectedCategory = "ALL";
  let selectedStatus = "ALL";
  let selectedMonth = "ALL";
  let selectedDateFilter = "";
  let visibleCount = 6;
  let selectedEventModal: Competition | null = null;

  const monthOptions = [
    { id: "ALL", label: "Semua Bulan" },
    { id: "2026-09", label: "September 2026" },
    { id: "2026-10", label: "Oktober 2026" },
    { id: "2026-11", label: "November 2026" },
    { id: "2026-12", label: "Desember 2026" },
  ];

  const categoryOptions = [
    { id: "ALL", label: "Semua Kategori" },
    { id: "U16", label: "Kategori U-16" },
    { id: "U13", label: "Kategori U-13" },
    { id: "SENIOR", label: "Kategori Senior/Umum" },
  ];

  const statusOptions = [
    { id: "ALL", label: "Semua Status" },
    { id: "ONGOING", label: "Sedang Berjalan" },
    { id: "REGISTRATION_OPEN", label: "Pendaftaran Dibuka" },
    { id: "COMPLETED", label: "Selesai" },
    { id: "DRAFT", label: "Mendatang / Terjadwal" },
  ];

  $: filteredCompetitions = ($competitionsStore || []).filter(comp => {
    // Search query
    const q = searchQuery.toLowerCase().trim();
    const searchMatch = !q || 
      comp.title.toLowerCase().includes(q) || 
      (comp.venue || "").toLowerCase().includes(q) ||
      (comp.organizerName || "").toLowerCase().includes(q) ||
      (comp.description || "").toLowerCase().includes(q);

    // Category
    const catMatch = selectedCategory === "ALL" || comp.ageCategory === selectedCategory;

    // Status
    const statusMatch = selectedStatus === "ALL" || 
      (selectedStatus === "ONGOING" && comp.status === "ONGOING") ||
      (selectedStatus === "REGISTRATION_OPEN" && comp.status === "REGISTRATION_OPEN") ||
      (selectedStatus === "COMPLETED" && (comp.status === "COMPLETED" || comp.status === "FINISHED")) ||
      (selectedStatus === "DRAFT" && (comp.status === "DRAFT" || comp.status === "UPCOMING"));

    // Month filter
    let monthMatch = true;
    if (selectedMonth !== "ALL") {
      const compDate = comp.startDate || "";
      monthMatch = compDate.startsWith(selectedMonth);
    }

    // Exact Date filter if provided
    let dateMatch = true;
    if (selectedDateFilter) {
      const start = comp.startDate || "";
      const end = comp.endDate || "";
      if (start && end) {
        dateMatch = selectedDateFilter >= start && selectedDateFilter <= end;
      } else if (start) {
        dateMatch = selectedDateFilter >= start;
      }
    }

    return searchMatch && catMatch && statusMatch && monthMatch && dateMatch;
  });

  // Limit visible items
  $: displayedCompetitions = filteredCompetitions.slice(0, visibleCount);

  function loadMore() {
    visibleCount += 6;
  }

  function handleFilterChange() {
    visibleCount = 6;
  }

  function openEventModal(comp: Competition) {
    selectedEventModal = comp;
  }

  function closeEventModal() {
    selectedEventModal = null;
  }
</script>

<svelte:head>
  <title>Kalender Event & Turnamen Resmi | Paser Futsal Dev</title>
  <meta name="description" content="Daftar kompetisi resmi, kejuaraan, festival futsal usia dini, dan turnamen terbuka Kabupaten Paser 2026." />
</svelte:head>

<div class="relative w-full overflow-hidden bg-[#fafafa] min-h-screen pt-24 pb-20 px-4 sm:px-6">
  <div class="max-w-[1440px] mx-auto space-y-8">
    
    <!-- Hero Header Banner in Sapphire Dark Theme -->
    <div class="bg-gradient-to-br from-[#081838] via-[#06142e] to-[#030a17] text-white rounded-3xl p-8 sm:p-10 shadow-2xl border-2 border-brand-500/20 space-y-4">
      <div class="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider border border-brand-400/30">
        <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span>🏆 Pusat Kompetisi & Turnamen Paser</span>
      </div>
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-white">
            Event & Kompetisi Resmi
          </h1>
          <p class="font-host-grotesk text-teal-100/70 text-sm sm:text-base max-w-2xl mt-1">
            Temukan jadwal liga pembinaan, kejuaraan piala bergilir, dan festival futsal usia dini se-Kabupaten Paser.
          </p>
        </div>
        <div class="flex-shrink-0 flex items-center space-x-3">
          <div class="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-center">
            <div class="font-tilt-warp text-xl text-white">{$competitionsStore.length}</div>
            <div class="text-[10px] text-teal-200/70 uppercase">Total Event</div>
          </div>
          <div class="px-4 py-2.5 rounded-2xl bg-brand-500/20 border border-brand-400/30 text-center">
            <div class="font-tilt-warp text-xl text-brand-300">
              {$competitionsStore.filter(c => c.status === 'ONGOING').length}
            </div>
            <div class="text-[10px] text-brand-200 uppercase">Sedang Berjalan</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Filter Matrix & Date Bar (Point 4) -->
    <div class="bg-white rounded-3xl p-6 border border-black/10 shadow-sm space-y-5">
      
      <!-- Top Row: Search & Date Range Picker -->
      <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        
        <!-- Search Input (5 cols) -->
        <div class="md:col-span-5 relative">
          <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-black/40 text-sm">🔍</span>
          <input 
            type="text" 
            bind:value={searchQuery}
            on:input={handleFilterChange}
            placeholder="Cari event, venue GOR, atau penyelenggara..."
            class="w-full bg-[#fafafa] border border-black/15 rounded-2xl pl-10 pr-4 py-2.5 text-xs font-host-grotesk focus:outline-none focus:border-black"
          />
        </div>

        <!-- Month Filter Tabs (4 cols) -->
        <div class="md:col-span-4">
          <select 
            bind:value={selectedMonth}
            on:change={handleFilterChange}
            class="w-full bg-[#fafafa] border border-black/15 rounded-2xl px-3.5 py-2.5 text-xs font-bold font-host-grotesk text-black focus:outline-none focus:border-black"
          >
            {#each monthOptions as m}
              <option value={m.id}>{m.label}</option>
            {/each}
          </select>
        </div>

        <!-- Specific Date Picker Filter (3 cols) -->
        <div class="md:col-span-3 flex items-center space-x-2">
          <input 
            type="date"
            bind:value={selectedDateFilter}
            on:change={handleFilterChange}
            class="w-full bg-[#fafafa] border border-black/15 rounded-2xl px-3 py-2 text-xs font-host-grotesk text-black focus:outline-none focus:border-black"
            title="Filter tanggal spesifik"
          />
          {#if selectedDateFilter}
            <button 
              type="button" 
              on:click={() => { selectedDateFilter = ''; handleFilterChange(); }}
              class="p-2 rounded-xl bg-black/5 hover:bg-black/10 text-xs font-bold text-black"
              title="Reset tanggal"
            >
              ✕
            </button>
          {/if}
        </div>

      </div>

      <!-- Bottom Row: Category & Status Filter Pills -->
      <div class="pt-4 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
        
        <!-- Category Pills -->
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-semibold text-black/50 mr-1">Kategori:</span>
          {#each categoryOptions as cat}
            <button 
              type="button"
              on:click={() => { selectedCategory = cat.id; handleFilterChange(); }}
              class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition {selectedCategory === cat.id ? 'bg-brand-500 text-white shadow-sm' : 'bg-black/5 text-black/60 hover:bg-black/10'}"
            >
              {cat.label}
            </button>
          {/each}
        </div>

        <!-- Status Pills -->
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-semibold text-black/50 mr-1">Status:</span>
          {#each statusOptions as st}
            <button 
              type="button"
              on:click={() => { selectedStatus = st.id; handleFilterChange(); }}
              class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition {selectedStatus === st.id ? 'bg-neutral-800 text-white shadow-sm' : 'bg-black/5 text-black/60 hover:bg-black/10'}"
            >
              {st.label}
            </button>
          {/each}
        </div>

      </div>

    </div>

    <!-- Events Grid Section -->
    {#if filteredCompetitions.length === 0}
      <div class="bg-white rounded-3xl p-12 text-center border border-black/10 space-y-3">
        <span class="text-4xl">🏆</span>
        <h3 class="font-tilt-warp text-xl text-black">Event Tidak Ditemukan</h3>
        <p class="text-xs text-black/60 max-w-md mx-auto">
          Tidak ada event yang sesuai dengan filter yang dipilih. Silakan ubah filter tanggal, kategori usia, atau status kompetisi.
        </p>
      </div>
    {:else}
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {#each displayedCompetitions as comp}
          <div 
            on:click={() => openEventModal(comp)}
            on:keydown={(e) => e.key === 'Enter' && openEventModal(comp)}
            tabindex="0"
            role="button"
            class="athletix-event-card group cursor-pointer text-left focus:outline-none bg-white rounded-3xl border border-black/10 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
          >
            <!-- Thumbnail Image with Status Badge -->
            <div>
              <div class="relative w-full pt-[55%] overflow-hidden bg-neutral-900">
                <img 
                  src={comp.bannerUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80"} 
                  alt={comp.title} 
                  class="card-img absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                  on:error={(e) => { const img = e.currentTarget; if (img instanceof HTMLImageElement) img.src = '/pfd.jpeg'; }}
                />
                <div class="absolute top-3 right-3 px-3 py-1 rounded-full bg-neutral-950/85 backdrop-blur-md text-brand-300 text-xs font-bold font-host-grotesk uppercase border border-brand-400/30">
                  {comp.status === 'ONGOING' ? 'Sedang Berjalan' : comp.status === 'REGISTRATION_OPEN' ? 'Pendaftaran Dibuka' : 'Terjadwal'}
                </div>
              </div>

              <!-- Card Content Body -->
              <div class="p-6 space-y-4">
                <!-- Pills -->
                <div class="flex items-center space-x-2">
                  <span class="px-2.5 py-0.5 rounded-full bg-black/5 text-black font-bold text-xs">
                    Kategori {comp.ageCategory || 'U16'}
                  </span>
                  <span class="text-xs text-black/50 font-semibold font-host-grotesk">
                    {comp.maxTeams || 6} Tim Peserta
                  </span>
                </div>

                <!-- Title -->
                <h3 class="font-tilt-warp text-xl uppercase tracking-tight text-black group-hover:text-rose-600 transition-colors">
                  {comp.title}
                </h3>

                <p class="font-host-grotesk text-black/70 text-xs line-clamp-2 leading-relaxed">
                  {comp.description || 'Kompetisi resmi pembinaan usia muda futsal Paser.'}
                </p>
              </div>
            </div>

            <!-- Footer: Location & Action -->
            <div class="p-6 pt-0 border-t border-black/5 mt-4 space-y-3">
              <div class="flex items-center justify-between text-xs text-black/60 font-host-grotesk pt-3">
                <span class="truncate flex items-center space-x-1">
                  <span>📍</span>
                  <span class="truncate">{comp.venue || 'GOR Sadurengas Paser'}</span>
                </span>
                <span class="text-[11px] font-bold text-black/40 flex-shrink-0">
                  {comp.season || '2026'}
                </span>
              </div>

              <div class="w-full py-2.5 rounded-xl bg-black text-white font-host-grotesk text-xs font-bold text-center group-hover:bg-neutral-800 transition">
                Rincian & Jadwal Kompetisi &rarr;
              </div>
            </div>

          </div>
        {/each}
      </div>

      <!-- Load More Button for Events (Point 4) -->
      {#if visibleCount < filteredCompetitions.length}
        <div class="flex justify-center pt-6">
          <button 
            type="button"
            on:click={loadMore}
            class="px-8 py-3.5 rounded-2xl bg-black text-white hover:bg-neutral-800 font-host-grotesk text-xs font-bold uppercase tracking-wider transition shadow-lg flex items-center space-x-2"
          >
            <span>Lihat Event Lebih Banyak ({filteredCompetitions.length - visibleCount} Event Tersisa)</span>
            <span>↓</span>
          </button>
        </div>
      {/if}
    {/if}

  </div>
</div>

<!-- Event Detail Modal -->
{#if selectedEventModal}
  <div class="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
    <div class="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-6 border border-black/10">
      
      <div class="flex items-start justify-between pb-4 border-b border-black/10">
        <div class="space-y-1">
          <div class="flex items-center space-x-2">
            <span class="px-2.5 py-0.5 rounded-full bg-black text-white text-[10px] font-bold uppercase">
              Kategori {selectedEventModal.ageCategory}
            </span>
            <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-800 text-[10px] font-bold uppercase">
              {selectedEventModal.status === 'ONGOING' ? 'Sedang Berjalan' : 'Pendaftaran Dibuka'}
            </span>
          </div>
          <h2 class="font-tilt-warp text-2xl sm:text-3xl text-black mt-2">{selectedEventModal.title}</h2>
        </div>
        <button 
          type="button" 
          on:click={closeEventModal}
          class="w-8 h-8 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center text-black font-bold flex-shrink-0 ml-4"
        >
          ✕
        </button>
      </div>

      {#if selectedEventModal.bannerUrl}
        <div class="rounded-2xl overflow-hidden max-h-60 w-full bg-neutral-900">
          <img src={selectedEventModal.bannerUrl} alt="" class="w-full h-full object-cover" />
        </div>
      {/if}

      <div class="space-y-4 font-host-grotesk text-sm text-black/80 leading-relaxed">
        <p>{selectedEventModal.description || 'Kompetisi resmi pembinaan futsal Kabupaten Paser.'}</p>
        
        <div class="p-4 rounded-2xl bg-[#fafafa] border border-black/5 grid grid-cols-2 gap-4 text-xs">
          <div>
            <span class="text-black/50 block">Venue Pertandingan:</span>
            <span class="font-bold text-black">{selectedEventModal.venue || 'GOR Sadurengas Tana Paser'}</span>
          </div>
          <div>
            <span class="text-black/50 block">Periode Tanggal:</span>
            <span class="font-bold text-black">{selectedEventModal.startDate || 'Sep 2026'} s/d {selectedEventModal.endDate || 'Des 2026'}</span>
          </div>
          <div>
            <span class="text-black/50 block">Format Kompetisi:</span>
            <span class="font-bold text-black">{selectedEventModal.format === 'LEAGUE_DOUBLE_ROUND' ? 'Kompetisi Penuh (Home-Away)' : 'Single Round-Robin'}</span>
          </div>
          <div>
            <span class="text-black/50 block">Penyelenggara:</span>
            <span class="font-bold text-black">{selectedEventModal.organizerName || 'Asosiasi Futsal Paser'}</span>
          </div>
        </div>
      </div>

      <div class="pt-4 border-t border-black/10 flex flex-wrap items-center justify-between gap-3">
        <a 
          href="/sports"
          class="px-5 py-2.5 rounded-xl bg-brand-500 text-white font-host-grotesk text-xs font-bold hover:bg-brand-600 transition"
        >
          ⚽ Buka Match Center & Klasemen
        </a>
        <button 
          type="button" 
          on:click={closeEventModal}
          class="px-6 py-2.5 rounded-xl bg-black text-white font-host-grotesk text-xs font-bold uppercase hover:bg-neutral-800 transition"
        >
          Tutup Rincian
        </button>
      </div>

    </div>
  </div>
{/if}

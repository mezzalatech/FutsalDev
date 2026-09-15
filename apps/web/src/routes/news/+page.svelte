<script lang="ts">
  import { articlesStore } from "$lib/stores/futsal";
  import type { Article } from "$lib/types";

  let selectedCategory: string = "ALL";
  let searchQuery: string = "";
  let selectedArticle: Article | null = null;
  let visibleArticlesCount = 6;

  const categories = [
    { id: "ALL", label: "Semua Berita" },
    { id: "KOMPETISI", label: "Kompetisi & Liga" },
    { id: "AKADEMI", label: "Akademi & Pembinaan" },
    { id: "REGULASI", label: "Regulasi & Disiplin" },
    { id: "PENGUMUMAN", label: "Pengumuman Panpel" },
    { id: "MATCH_REPORT", label: "Match Report & Ulasan" },
    { id: "EDUKASI", label: "Edukasi & Taktik" },
  ];

  $: filteredArticles = ($articlesStore || []).filter(art => {
    // Category match
    const catMatch = selectedCategory === "ALL" || 
      (art.category && art.category.toUpperCase() === selectedCategory.toUpperCase());

    // Search query match
    const q = searchQuery.toLowerCase().trim();
    const searchMatch = !q || 
      art.title.toLowerCase().includes(q) || 
      (art.summary || "").toLowerCase().includes(q) ||
      (art.content || "").toLowerCase().includes(q) ||
      (art.authorName || "").toLowerCase().includes(q);

    return catMatch && searchMatch;
  });

  $: featuredArticle = filteredArticles.length > 0 ? filteredArticles[0] : null;
  $: otherArticles = filteredArticles.length > 1 ? filteredArticles.slice(1, visibleArticlesCount) : [];

  function handleFilterChange() {
    visibleArticlesCount = 6;
  }

  function loadMoreArticles() {
    visibleArticlesCount += 6;
  }

  function openArticle(art: Article) {
    selectedArticle = art;
  }

  function closeArticle() {
    selectedArticle = null;
  }
</script>

<svelte:head>
  <title>Media Center, Berita & Publikasi Resmi | Paser Futsal Dev</title>
  <meta name="description" content="Pusat informasi berita resmi, regulasi disiplin, rilis pers, ulasan pertandingan, dan modul taktik kepelatihan Paser Futsal Dev." />
</svelte:head>

<div class="relative w-full overflow-hidden bg-[#fafafa] min-h-screen pt-24 pb-20 px-4 sm:px-6">
  <div class="max-w-[1440px] mx-auto space-y-10">
    
    <!-- Hero Header in Sapphire Dark Theme -->
    <div class="bg-gradient-to-br from-[#081838] via-[#06142e] to-[#030a17] text-white rounded-3xl p-8 sm:p-12 shadow-2xl border-2 border-brand-500/20 space-y-4">
      <div class="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider border border-brand-400/30">
        <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span>📰 Media Center & Publikasi Resmi</span>
      </div>
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-white">
            Berita & Publikasi Liga
          </h1>
          <p class="font-host-grotesk text-teal-100/70 text-base max-w-2xl mt-1">
            Informasi resmi seputar jalannya kompetisi, ulasan taktik, hasil sidang komisi disiplin, dan regulasi pembinaan atlet Paser.
          </p>
        </div>
        <div class="flex-shrink-0 flex items-center space-x-3">
          <div class="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-center">
            <div class="font-tilt-warp text-xl text-white">{$articlesStore.length}</div>
            <div class="text-[10px] text-teal-200/70 uppercase">Total Rilis</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Category Filter Bar & Search Toolbar (Point 5) -->
    <div class="bg-white rounded-3xl p-6 border border-black/10 shadow-sm space-y-4">
      
      <!-- Top Row: Search Input -->
      <div class="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
        <div class="relative max-w-md w-full">
          <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-black/40 text-sm">🔍</span>
          <input 
            type="text" 
            bind:value={searchQuery}
            on:input={handleFilterChange}
            placeholder="Cari berita, regulasi, atau penulis..."
            class="w-full bg-[#fafafa] border border-black/15 rounded-2xl pl-10 pr-4 py-2.5 text-xs font-host-grotesk focus:outline-none focus:border-black"
          />
        </div>

        <div class="text-xs font-host-grotesk font-bold text-black/60 uppercase">
          Menampilkan {filteredArticles.length} dari {$articlesStore.length} Berita
        </div>
      </div>

      <!-- Category Filter Pills (Point 5) -->
      <div class="pt-3 border-t border-black/10 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {#each categories as cat}
          <button 
            type="button"
            on:click={() => { selectedCategory = cat.id; handleFilterChange(); }}
            class="px-4 py-2 rounded-xl font-host-grotesk text-xs font-bold whitespace-nowrap transition-all {selectedCategory === cat.id ? 'bg-black text-white shadow-md scale-105' : 'bg-black/5 text-black/70 hover:bg-black/10 hover:text-black'}"
          >
            {cat.label}
          </button>
        {/each}
      </div>

    </div>

    <!-- No Articles Fallback -->
    {#if filteredArticles.length === 0}
      <div class="bg-white rounded-3xl p-12 text-center border border-black/10 space-y-3">
        <span class="text-4xl">📰</span>
        <h3 class="font-tilt-warp text-xl text-black">Tidak Ada Berita Ditemukan</h3>
        <p class="text-xs text-black/60 max-w-md mx-auto">
          Tidak ada artikel atau pengumuman pada kategori <strong>{selectedCategory}</strong> dengan kata kunci "<strong>{searchQuery}</strong>".
        </p>
      </div>
    {:else}

      <!-- Featured Top Article -->
      {#if featuredArticle}
        <div 
          on:click={() => openArticle(featuredArticle)}
          on:keydown={(e) => e.key === 'Enter' && openArticle(featuredArticle)}
          tabindex="0"
          role="button"
          class="bg-white rounded-3xl border border-black/10 overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 grid grid-cols-1 lg:grid-cols-12 cursor-pointer group text-left focus:outline-none"
        >
          <!-- Banner Image (7 cols) -->
          <div class="lg:col-span-7 relative min-h-[300px] lg:min-h-[420px] overflow-hidden bg-neutral-900">
            <img 
              src={featuredArticle.coverImageUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1200&auto=format&fit=crop&q=80"} 
              alt={featuredArticle.title} 
              class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
              on:error={(e) => { const img = e.currentTarget; if (img instanceof HTMLImageElement) img.src = '/pfd.jpeg'; }}
            />
            <div class="absolute top-4 left-4 px-3.5 py-1 rounded-full bg-black/80 backdrop-blur-md text-white text-xs font-bold font-host-grotesk uppercase border border-white/20">
              ⭐ Berita Utama
            </div>
          </div>

          <!-- Body (5 cols) -->
          <div class="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between space-y-6">
            <div class="space-y-4">
              <div class="flex items-center space-x-3">
                <span class="px-3 py-1 rounded-full bg-rose-50 text-rose-700 font-bold text-xs uppercase tracking-wider">
                  {featuredArticle.category || 'BERITA'}
                </span>
                <span class="text-xs font-host-grotesk text-black/50 font-semibold">{featuredArticle.publishedAt || 'Terbaru'}</span>
              </div>
              <h2 class="font-tilt-warp text-2xl sm:text-3xl lg:text-4xl uppercase tracking-tight text-black group-hover:text-rose-600 transition-colors">
                {featuredArticle.title}
              </h2>
              <p class="font-host-grotesk text-black/70 text-sm sm:text-base leading-relaxed line-clamp-3">
                {featuredArticle.summary || featuredArticle.content}
              </p>
            </div>
            <div class="pt-4 border-t border-black/10 flex items-center justify-between text-xs font-host-grotesk">
              <span class="font-bold text-black">Oleh: {featuredArticle.authorName || 'Redaksi Paser Futsal'}</span>
              <span class="text-rose-600 font-bold group-hover:translate-x-1 transition flex items-center space-x-1">
                <span>Baca Selengkapnya</span>
                <span>→</span>
              </span>
            </div>
          </div>
        </div>
      {/if}

      <!-- Other Articles Grid -->
      {#if otherArticles.length > 0}
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {#each otherArticles as art}
            <div 
              on:click={() => openArticle(art)}
              on:keydown={(e) => e.key === 'Enter' && openArticle(art)}
              tabindex="0"
              role="button"
              class="bg-white rounded-3xl border border-black/10 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between cursor-pointer group text-left focus:outline-none"
            >
              <div>
                <div class="relative w-full pt-[60%] overflow-hidden bg-neutral-900">
                  <img 
                    src={art.coverImageUrl || "https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=800&auto=format&fit=crop&q=80"} 
                    alt={art.title} 
                    class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                    on:error={(e) => { const img = e.currentTarget; if (img instanceof HTMLImageElement) img.src = '/pfd.jpeg'; }}
                  />
                  <div class="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/80 backdrop-blur-md text-white text-[10px] font-bold font-host-grotesk uppercase">
                    {art.category || 'BERITA'}
                  </div>
                </div>
                <div class="p-6 space-y-3">
                  <div class="flex items-center space-x-2 text-[11px] font-host-grotesk text-black/50">
                    <span>📅 {art.publishedAt || 'Terbaru'}</span>
                  </div>
                  <h3 class="font-tilt-warp text-xl uppercase tracking-tight text-black group-hover:text-rose-600 transition-colors line-clamp-2">
                    {art.title}
                  </h3>
                  <p class="font-host-grotesk text-black/60 text-xs line-clamp-2 leading-relaxed">
                    {art.summary || art.content}
                  </p>
                </div>
              </div>
              <div class="p-6 pt-0 border-t border-black/5 mt-4 flex items-center justify-between text-xs font-host-grotesk text-black/50">
                <span class="truncate max-w-[150px]">{art.authorName || 'Panpel Paser'}</span>
                <span class="font-bold text-black group-hover:text-rose-600 transition">Baca &rarr;</span>
              </div>
            </div>
          {/each}
        </div>

        <!-- Load More Button for Articles -->
        {#if visibleArticlesCount < (filteredArticles.length - 1)}
          <div class="flex justify-center pt-6">
            <button 
              type="button"
              on:click={loadMoreArticles}
              class="px-8 py-3.5 rounded-2xl bg-black text-white hover:bg-neutral-800 font-host-grotesk text-xs font-bold uppercase tracking-wider transition shadow-lg flex items-center space-x-2"
            >
              <span>Muat Lebih Banyak Berita ({filteredArticles.length - 1 - visibleArticlesCount} Berita Tersisa)</span>
              <span>↓</span>
            </button>
          </div>
        {/if}
      {/if}

    {/if}

  </div>
</div>

<!-- Article Reader Modal -->
{#if selectedArticle}
  <div class="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
    <div class="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-10 shadow-2xl space-y-6 border border-black/10">
      
      <div class="flex items-start justify-between pb-4 border-b border-black/10">
        <div class="space-y-2">
          <span class="px-3 py-1 rounded-full bg-rose-50 text-rose-700 font-bold text-xs uppercase tracking-wider">
            {selectedArticle.category || 'BERITA LIGA'}
          </span>
          <h2 class="font-tilt-warp text-2xl sm:text-4xl text-black leading-tight">{selectedArticle.title}</h2>
          <div class="text-xs text-black/50 font-host-grotesk">
            Dipublikasikan pada {selectedArticle.publishedAt || 'September 2026'} • Oleh {selectedArticle.authorName || 'Redaksi Paser Futsal'}
          </div>
        </div>
        <button 
          type="button" 
          on:click={closeArticle}
          class="w-8 h-8 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center text-black font-bold flex-shrink-0 ml-4"
        >
          ✕
        </button>
      </div>

      {#if selectedArticle.coverImageUrl}
        <div class="rounded-2xl overflow-hidden max-h-80 w-full bg-neutral-900">
          <img src={selectedArticle.coverImageUrl} alt="" class="w-full h-full object-cover" />
        </div>
      {/if}

      <div class="font-host-grotesk text-black/80 text-sm sm:text-base leading-relaxed whitespace-pre-line space-y-4">
        {selectedArticle.content || selectedArticle.summary}
      </div>

      <div class="pt-4 border-t border-black/10 flex justify-end">
        <button 
          type="button" 
          on:click={closeArticle}
          class="px-6 py-2.5 rounded-full bg-black text-white font-host-grotesk text-xs font-bold uppercase hover:bg-neutral-800 transition"
        >
          Tutup Berita
        </button>
      </div>

    </div>
  </div>
{/if}

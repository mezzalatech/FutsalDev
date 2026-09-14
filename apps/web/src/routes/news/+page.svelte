<script lang="ts">
  import { articlesStore } from "$lib/stores/futsal";
  import type { Article } from "$lib/types";

  let selectedArticle: Article | null = null;

  $: featuredArticle = $articlesStore[0];
  $: otherArticles = $articlesStore.slice(1);

  function openArticle(art: Article) {
    selectedArticle = art;
  }

  function closeArticle() {
    selectedArticle = null;
  }
</script>

<svelte:head>
  <title>Berita & Artikel Resmi | Paser Futsal Development</title>
  <meta name="description" content="Kumpulan berita resmi, siaran pers, regulasi kompetisi, dan edukasi taktik pembinaan futsal Paser Futsal Dev." />
</svelte:head>

<div class="relative w-full overflow-hidden bg-[#fafafa] min-h-screen pt-24 pb-20 px-6">
  <div class="max-w-[1440px] mx-auto space-y-12">
    
    <!-- Hero Header -->
    <div class="bg-[#0d0d0d] text-[#fafafa] rounded-3xl p-8 sm:p-12 shadow-2xl space-y-4">
      <div class="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-semibold uppercase tracking-wider font-host-grotesk border border-white/15">
        <span>📰 Media Center & Publikasi</span>
      </div>
      <h1 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-white">
        Berita & Pengumuman Liga
      </h1>
      <p class="font-host-grotesk text-white/70 text-base max-w-2xl">
        Informasi terkini seputar pelaksanaan liga futsal, ulasan pertandingan, hasil sidang komisi disiplin, dan panduan taktik kepelatihan.
      </p>
    </div>

    <!-- Featured Top Article -->
    {#if featuredArticle}
      <div 
        on:click={() => openArticle(featuredArticle)}
        on:keydown={(e) => e.key === 'Enter' && openArticle(featuredArticle)}
        tabindex="0"
        role="button"
        class="bg-white rounded-3xl border border-black/10 overflow-hidden shadow-lg hover:shadow-2xl transition duration-300 grid grid-cols-1 lg:grid-cols-2 cursor-pointer group text-left focus:outline-none"
      >
        <div class="relative min-h-[320px] lg:min-h-full overflow-hidden bg-black/5">
          <img 
            src={featuredArticle.thumbnailUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1200&auto=format&fit=crop&q=80"} 
            alt={featuredArticle.title} 
            class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500"
          />
        </div>
        <div class="p-8 sm:p-12 flex flex-col justify-between space-y-6">
          <div class="space-y-4">
            <div class="flex items-center space-x-3">
              <span class="athletix-pill">{featuredArticle.category || 'LIGA UTAMA'}</span>
              <span class="text-xs font-host-grotesk text-black/50 font-semibold">{featuredArticle.date}</span>
            </div>
            <h2 class="font-tilt-warp text-2xl sm:text-4xl uppercase tracking-tight text-black group-hover:text-rose-600 transition">
              {featuredArticle.title}
            </h2>
            <p class="font-host-grotesk text-black/70 text-sm sm:text-base leading-relaxed line-clamp-3">
              {featuredArticle.excerpt || featuredArticle.content}
            </p>
          </div>
          <div class="pt-4 border-t border-black/10 flex items-center justify-between text-xs font-host-grotesk">
            <span class="font-bold text-black">Oleh: {featuredArticle.author || 'Redaksi AFI'}</span>
            <span class="text-rose-600 font-bold group-hover:translate-x-1 transition flex items-center space-x-1">
              <span>Baca Selengkapnya</span>
              <span>→</span>
            </span>
          </div>
        </div>
      </div>
    {/if}

    <!-- Other Articles Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {#each otherArticles as art}
        <div 
          on:click={() => openArticle(art)}
          on:keydown={(e) => e.key === 'Enter' && openArticle(art)}
          tabindex="0"
          role="button"
          class="bg-white rounded-3xl border border-black/10 overflow-hidden shadow-sm hover:shadow-xl transition duration-300 flex flex-col justify-between cursor-pointer group text-left focus:outline-none"
        >
          <div>
            <div class="relative w-full pt-[60%] overflow-hidden bg-black/5">
              <img 
                src={art.thumbnailUrl || "https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=800&auto=format&fit=crop&q=80"} 
                alt={art.title} 
                class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
            </div>
            <div class="p-6 space-y-3">
              <div class="flex items-center space-x-2">
                <span class="athletix-pill">{art.category || 'BERITA'}</span>
                <span class="text-[11px] font-host-grotesk text-black/50">{art.date}</span>
              </div>
              <h3 class="font-tilt-warp text-xl uppercase tracking-tight text-black group-hover:text-rose-600 transition">
                {art.title}
              </h3>
              <p class="font-host-grotesk text-black/60 text-xs line-clamp-2">
                {art.excerpt || art.content}
              </p>
            </div>
          </div>
          <div class="p-6 pt-0 border-t border-black/5 mt-4 flex items-center justify-between text-xs font-host-grotesk text-black/50">
            <span>{art.author || 'Sekretariat AFI'}</span>
            <span class="font-bold text-black group-hover:text-rose-600 transition">Baca →</span>
          </div>
        </div>
      {/each}
    </div>

  </div>

  <!-- Article Detail Modal -->
  {#if selectedArticle}
    <div class="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div class="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-10 shadow-2xl space-y-6 border border-black/10">
        
        <div class="flex items-start justify-between pb-4 border-b border-black/10">
          <div class="space-y-2">
            <span class="athletix-pill">{selectedArticle.category || 'LIGA AAFI'}</span>
            <h2 class="font-tilt-warp text-2xl sm:text-4xl text-black leading-tight">{selectedArticle.title}</h2>
            <div class="text-xs text-black/50 font-host-grotesk">
              Dipublikasikan pada {selectedArticle.date} • Oleh {selectedArticle.author || 'Redaksi Asosiasi'}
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

        {#if selectedArticle.thumbnailUrl}
          <div class="rounded-2xl overflow-hidden max-h-72 w-full">
            <img src={selectedArticle.thumbnailUrl} alt="" class="w-full h-full object-cover" />
          </div>
        {/if}

        <div class="font-host-grotesk text-black/80 text-sm sm:text-base leading-relaxed whitespace-pre-line">
          {selectedArticle.content || selectedArticle.excerpt}
        </div>

        <div class="pt-4 border-t border-black/10 flex justify-end">
          <button 
            type="button" 
            on:click={closeArticle}
            class="px-6 py-2.5 rounded-full bg-black text-white font-host-grotesk text-xs font-bold uppercase hover:bg-black/80 transition"
          >
            Tutup Berita
          </button>
        </div>

      </div>
    </div>
  {/if}

</div>

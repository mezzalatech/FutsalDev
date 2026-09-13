<script lang="ts">
  import VideoPlayerModal from "$lib/components/VideoPlayerModal.svelte";

  export let data: any = undefined;
  export let params: any = undefined;

  const videoList = [
    {
      id: "vid-1",
      title: "HIGHLIGHTS: Vamos Academy vs Black Steel FC (Final U-16)",
      category: "U-16 Nasional",
      duration: "08:45",
      views: "14.2k",
      youtubeId: "dQw4w9WgXcQ",
      thumbnail: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&auto=format&fit=crop&q=80",
      match: "Vamos 4 - 3 Black Steel",
      description: "Pertandingan dramatis laga final AAFI U-16 yang diwarnai jual beli serangan cepat dan aksi gol salto di menit akhir.",
      moments: [
        { time: "01:20", label: "Gol Cepat Aryanto (Vamos)", type: "goal" as const },
        { time: "03:45", label: "Penyelamatan Krusial Kiper", type: "save" as const },
        { time: "05:10", label: "Counter Attack Kilat Black Steel", type: "goal" as const },
        { time: "07:30", label: "Tendangan Bebas Spektakuler", type: "goal" as const },
      ],
    },
    {
      id: "vid-2",
      title: "TOP 10 GOL TERBAIK Pekan 5 AAFI League 2026",
      category: "Kompilasi Gol",
      duration: "05:20",
      views: "8.9k",
      youtubeId: "dQw4w9WgXcQ",
      thumbnail: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=600&auto=format&fit=crop&q=80",
      match: "Pekan 5",
      description: "Kumpulan sepakan roket dan skill individu terbaik dari talenta muda futsal nusantara.",
      moments: [
        { time: "00:30", label: "Gol Jarak Jauh Cosmo JNE", type: "goal" as const },
        { time: "01:45", label: "Volley Cantik Bintang Timur", type: "goal" as const },
        { time: "03:12", label: "Solo Run Kancil WHW", type: "goal" as const },
      ],
    },
    {
      id: "vid-3",
      title: "FULL MATCH: Bintang Timur Surabaya vs Cosmo JNE Jakarta",
      category: "Full Match",
      duration: "42:15",
      views: "22.5k",
      youtubeId: "dQw4w9WgXcQ",
      thumbnail: "https://images.unsplash.com/photo-1543326727-cf6c39e8f84c?w=600&auto=format&fit=crop&q=80",
      match: "BTS 5 - 2 Cosmo",
      description: "Siaran tunda lengkap partai sengit big match derby papan atas klasemen AAFI Nasional.",
      moments: [
        { time: "10:15", label: "Babak Pertama Dimulai", type: "highlight" as const },
        { time: "18:40", label: "Gol Pembuka Singgih", type: "goal" as const },
        { time: "34:20", label: "Powerplay Cosmo JNE", type: "highlight" as const },
      ],
    },
  ];

  let activeFilter = "ALL";
  let selectedVideo: typeof videoList[0] | null = null;

  $: filteredVideos = activeFilter === "ALL" 
    ? videoList 
    : videoList.filter(v => v.category.toUpperCase().includes(activeFilter));
</script>

<svelte:head>
  <title>Galeri Video & Highlights | AAFI Superadmin</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header Bar -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <h2 class="text-xl font-bold text-white font-heading">Galeri Video & Highlights Pertandingan</h2>
      <p class="text-xs text-teal-200/60">Rekaman pertandingan, cuplikan gol terbaik, dan materi video edukasi taktik</p>
    </div>

    <!-- Filter Tabs -->
    <div class="flex flex-wrap gap-2">
      {#each ["ALL", "U-16", "GOL", "FULL MATCH"] as cat}
        <button
          on:click={() => activeFilter = cat}
          class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition {activeFilter === cat ? 'bg-brand-500 text-navy-950 font-black shadow-md' : 'bg-navy-900 text-teal-200/70 hover:text-white border border-brand-500/20'}"
        >
          {cat === 'ALL' ? 'Semua Video' : cat}
        </button>
      {/each}
    </div>
  </div>

  <!-- Video Grid -->
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {#each filteredVideos as vid}
      <div 
        on:click={() => selectedVideo = vid}
        class="glass-panel rounded-3xl overflow-hidden border border-brand-500/20 hover:border-brand-400/50 transition duration-300 group cursor-pointer flex flex-col justify-between shadow-xl"
      >
        <!-- Thumbnail -->
        <div class="relative aspect-video bg-navy-900 overflow-hidden">
          <img 
            src={vid.thumbnail} 
            alt={vid.title} 
            class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-transparent"></div>
          
          <div class="absolute inset-0 flex items-center justify-center opacity-80 group-hover:opacity-100 group-hover:scale-110 transition">
            <div class="w-12 h-12 rounded-full bg-brand-400 text-navy-950 flex items-center justify-center shadow-lg shadow-brand-500/50 pl-0.5">
              ▶
            </div>
          </div>

          <span class="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-navy-950/80 text-teal-200 text-[10px] font-mono font-bold border border-brand-500/30">
            {vid.duration}
          </span>
        </div>

        <!-- Video Info -->
        <div class="p-5 flex-1 flex flex-col justify-between space-y-3">
          <div>
            <div class="flex items-center justify-between text-[11px] text-brand-300 font-semibold mb-1">
              <span>{vid.category}</span>
              <span class="text-teal-200/50">👁️ {vid.views}</span>
            </div>
            <h3 class="text-sm font-bold text-white font-heading group-hover:text-brand-300 transition line-clamp-2">
              {vid.title}
            </h3>
          </div>

          <div class="pt-3 border-t border-brand-500/10 flex items-center justify-between text-xs text-teal-200/60">
            <span class="font-medium truncate max-w-[180px]">{vid.match}</span>
            <span class="text-brand-400 font-bold group-hover:underline">Putar &rarr;</span>
          </div>
        </div>
      </div>
    {/each}
  </div>

  {#if selectedVideo}
    <VideoPlayerModal video={selectedVideo} onClose={() => selectedVideo = null} />
  {/if}
</div>

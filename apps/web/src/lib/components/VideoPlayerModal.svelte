<script lang="ts">
  export let video: {
    id: string;
    title: string;
    category: string;
    duration: string;
    views: string;
    youtubeId: string;
    match: string;
    description: string;
    moments: Array<{ time: string; label: string; type: "goal" | "save" | "card" | "highlight" }>;
  };
  export let onClose: () => void;

  let activeMoment = "";

  function seekTo(time: string) {
    activeMoment = time;
    // In actual embed, can seek iframe player
  }
</script>

<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-md overflow-y-auto">
  <div class="relative w-full max-w-4xl bg-navy-900 border border-brand-500/30 rounded-3xl shadow-2xl overflow-hidden my-8">
    
    <!-- Header -->
    <div class="flex items-center justify-between px-6 py-4 border-b border-brand-500/20 bg-navy-950/80">
      <div class="flex items-center space-x-3">
        <span class="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold text-[10px] border border-rose-500/30 flex items-center space-x-1">
          <span class="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
          <span>HIGHLIGHTS</span>
        </span>
        <h3 class="text-sm sm:text-base font-bold text-white font-heading truncate max-w-lg">
          {video.title}
        </h3>
      </div>
      <button 
        on:click={onClose}
        class="w-8 h-8 rounded-full bg-navy-800 text-teal-200 hover:text-white hover:bg-rose-500/20 border border-transparent transition flex items-center justify-center text-sm font-bold"
      >
        ✕
      </button>
    </div>

    <!-- Video Embed Area -->
    <div class="relative w-full bg-black aspect-video border-b border-brand-500/20">
      <iframe
        class="w-full h-full"
        src="https://www.youtube-nocookie.com/embed/{video.youtubeId}?autoplay=1&rel=0&modestbranding=1"
        title={video.title}
        frameborder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen
      ></iframe>
    </div>

    <!-- Details & Timestamp Key Moments -->
    <div class="p-6 space-y-5 bg-navy-950/70">
      <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <span class="text-xs font-bold text-brand-300">{video.category} • {video.match}</span>
          <h2 class="text-lg font-bold text-white mt-0.5">{video.title}</h2>
        </div>
        <div class="flex items-center space-x-3 text-xs text-teal-200/60 font-mono">
          <span>👁️ {video.views} tayangan</span>
          <span>⏱️ {video.duration}</span>
        </div>
      </div>

      <p class="text-xs text-teal-100/70 leading-relaxed">
        {video.description}
      </p>

      <!-- Key Moments / Goal Timestamps -->
      <div class="bg-navy-900/80 p-4 rounded-2xl border border-brand-500/20 space-y-3">
        <h4 class="text-xs font-bold text-brand-300 uppercase tracking-wider flex items-center space-x-1.5">
          <span>⚡ Momen Kunci & Gol Pertandingan</span>
        </h4>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {#each video.moments as moment}
            <button
              on:click={() => seekTo(moment.time)}
              class="flex items-center justify-between p-2.5 rounded-xl bg-navy-950/80 hover:bg-brand-500/15 border border-brand-500/15 text-left transition group"
            >
              <div class="flex items-center space-x-2">
                <span class="px-2 py-0.5 rounded bg-brand-500/20 text-brand-300 font-mono font-black text-[10px] group-hover:bg-brand-400 group-hover:text-navy-950 transition">
                  {moment.time}
                </span>
                <span class="text-xs font-semibold text-white truncate max-w-[140px]">
                  {moment.label}
                </span>
              </div>
              <span class="text-[10px] text-teal-300">
                {#if moment.type === 'goal'}⚽{:else if moment.type === 'save'}🧤{:else}⚡{/if}
              </span>
            </button>
          {/each}
        </div>
      </div>
    </div>

    <!-- Modal Footer -->
    <div class="px-6 py-3.5 bg-navy-900 border-t border-brand-500/20 flex justify-between items-center">
      <span class="text-[11px] text-teal-200/50">AAFI Video Streaming Engine v2.0</span>
      <button 
        on:click={onClose}
        class="px-4 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 text-teal-200 font-bold text-xs transition"
      >
        Tutup Video
      </button>
    </div>

  </div>
</div>

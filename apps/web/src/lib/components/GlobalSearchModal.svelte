<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { playersStore, academiesStore, matchesStore } from "../stores/futsal";
  import { mockArticles } from "../mock-data";

  export let isOpen = false;
  export let onClose: () => void;

  let query = "";
  let searchInput: HTMLInputElement;

  $: playersResult = query.trim()
    ? $playersStore.filter(p => 
        p.fullName.toLowerCase().includes(query.toLowerCase()) ||
        (p.teamName || "").toLowerCase().includes(query.toLowerCase()) ||
        (p.position ? p.position.toLowerCase().includes(query.toLowerCase()) : false)
      )
    : [];

  $: academiesResult = query.trim()
    ? $academiesStore.filter(a =>
        a.name.toLowerCase().includes(query.toLowerCase()) ||
        a.city.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  $: matchesResult = query.trim()
    ? $matchesStore.filter(m =>
        m.homeTeam.name.toLowerCase().includes(query.toLowerCase()) ||
        m.awayTeam.name.toLowerCase().includes(query.toLowerCase()) ||
        m.venue.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  $: articlesResult = query.trim()
    ? mockArticles.filter(art =>
        art.title.toLowerCase().includes(query.toLowerCase()) ||
        art.category.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  $: totalResults = playersResult.length + academiesResult.length + matchesResult.length + articlesResult.length;

  function handleNavigate(url: string) {
    onClose();
    goto(url);
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      onClose();
    }
  }

  onMount(() => {
    if (searchInput) searchInput.focus();
  });
</script>

<svelte:window on:keydown={handleKeydown} />

{#if isOpen}
  <div class="fixed inset-0 z-[100] flex items-start justify-center pt-16 sm:pt-24 px-4 bg-navy-950/85 backdrop-blur-md">
    <div 
      class="glass-panel w-full max-w-2xl rounded-3xl border border-brand-500/30 shadow-2xl overflow-hidden flex flex-col max-h-[80vh] animate-in fade-in zoom-in-95 duration-150"
    >
      <!-- Search Input Bar -->
      <div class="p-4 border-b border-brand-500/20 flex items-center space-x-3 bg-navy-900/90">
        <span class="text-xl text-brand-400">🔍</span>
        <input 
          bind:this={searchInput}
          bind:value={query}
          type="text" 
          placeholder="Cari pemain (NISN/Nama), akademi, jadwal laga, atau berita..." 
          class="w-full bg-transparent text-white placeholder-teal-300/40 text-sm focus:outline-none"
        />
        {#if query}
          <button on:click={() => query = ""} class="text-xs text-teal-200/50 hover:text-white">Clear</button>
        {/if}
        <button on:click={onClose} class="px-2 py-1 bg-navy-800 rounded-lg text-xs font-mono text-teal-300/70 border border-brand-500/20">ESC</button>
      </div>

      <!-- Search Results Area -->
      <div class="p-4 overflow-y-auto space-y-4 text-xs divide-y divide-brand-500/10">
        {#if !query.trim()}
          <div class="py-8 text-center space-y-2">
            <span class="text-3xl">⚡</span>
            <div class="text-sm font-bold text-white">Pencarian Spotlight Terpadu</div>
            <p class="text-xs text-teal-200/60 max-w-sm mx-auto">
              Ketik nama pemain, nomor punggung, nama akademi futsal, kota, atau kata kunci turnamen.
            </p>
            <div class="flex justify-center gap-2 pt-2 text-[10px]">
              <span class="px-2.5 py-1 rounded-full bg-brand-500/15 text-brand-300 border border-brand-400/30">Contoh: "Vamos"</span>
              <span class="px-2.5 py-1 rounded-full bg-brand-500/15 text-brand-300 border border-brand-400/30">"Faris"</span>
              <span class="px-2.5 py-1 rounded-full bg-brand-500/15 text-brand-300 border border-brand-400/30">"U-16"</span>
            </div>
          </div>
        {:else if totalResults === 0}
          <div class="py-8 text-center text-teal-200/60">
            Tidak ditemukan hasil untuk "<span class="text-white font-bold">{query}</span>"
          </div>
        {:else}
          <!-- Players Match -->
          {#if playersResult.length > 0}
            <div class="space-y-2 pt-2">
              <span class="text-[10px] font-bold text-brand-300 uppercase tracking-wider block">🏃 Pemain ({playersResult.length})</span>
              <div class="space-y-1.5">
                {#each playersResult as player}
                  <button 
                    on:click={() => handleNavigate('/pemain')}
                    class="w-full p-2.5 rounded-xl bg-navy-900/60 hover:bg-brand-500/15 border border-brand-500/15 flex items-center justify-between text-left transition"
                  >
                    <div class="flex items-center space-x-2.5">
                      <img src={player.photoUrl} alt={player.fullName} class="w-8 h-8 rounded-full object-cover" />
                      <div>
                        <div class="font-bold text-white text-xs">{player.fullName}</div>
                        <div class="text-[10px] text-teal-300/60 font-mono">#{player.jerseyNumber} • {player.position} • {player.teamName}</div>
                      </div>
                    </div>
                    <span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">{player.verificationStatus}</span>
                  </button>
                {/each}
              </div>
            </div>
          {/if}

          <!-- Academies Match -->
          {#if academiesResult.length > 0}
            <div class="space-y-2 pt-3">
              <span class="text-[10px] font-bold text-teal-300 uppercase tracking-wider block">🏫 Akademi Futsal ({academiesResult.length})</span>
              <div class="space-y-1.5">
                {#each academiesResult as acad}
                  <button 
                    on:click={() => handleNavigate('/akademi')}
                    class="w-full p-2.5 rounded-xl bg-navy-900/60 hover:bg-brand-500/15 border border-brand-500/15 flex items-center justify-between text-left transition"
                  >
                    <div class="flex items-center space-x-2.5">
                      <img src={acad.logoUrl} alt={acad.name} class="w-8 h-8 rounded-xl object-cover" />
                      <div>
                        <div class="font-bold text-white text-xs">{acad.name}</div>
                        <div class="text-[10px] text-teal-300/60">{acad.city}, {acad.province}</div>
                      </div>
                    </div>
                    <span class="text-[10px] text-brand-300 font-bold">Lihat Klub &rarr;</span>
                  </button>
                {/each}
              </div>
            </div>
          {/if}

          <!-- Matches Match -->
          {#if matchesResult.length > 0}
            <div class="space-y-2 pt-3">
              <span class="text-[10px] font-bold text-amber-300 uppercase tracking-wider block">⚡ Pertandingan ({matchesResult.length})</span>
              <div class="space-y-1.5">
                {#each matchesResult as match}
                  <button 
                    on:click={() => handleNavigate('/jadwal')}
                    class="w-full p-2.5 rounded-xl bg-navy-900/60 hover:bg-brand-500/15 border border-brand-500/15 flex items-center justify-between text-left transition"
                  >
                    <div>
                      <div class="font-bold text-white text-xs">{match.homeTeam.name} vs {match.awayTeam.name}</div>
                      <div class="text-[10px] text-teal-300/60">{match.venue} • {match.competitionTitle}</div>
                    </div>
                    <span class="font-mono font-bold text-brand-300 text-xs">{match.homeScore} - {match.awayScore}</span>
                  </button>
                {/each}
              </div>
            </div>
          {/if}

          <!-- Articles Match -->
          {#if articlesResult.length > 0}
            <div class="space-y-2 pt-3">
              <span class="text-[10px] font-bold text-rose-300 uppercase tracking-wider block">📰 Berita & Regulasi ({articlesResult.length})</span>
              <div class="space-y-1.5">
                {#each articlesResult as art}
                  <button 
                    on:click={() => handleNavigate('/berita')}
                    class="w-full p-2.5 rounded-xl bg-navy-900/60 hover:bg-brand-500/15 border border-brand-500/15 flex items-center justify-between text-left transition"
                  >
                    <div>
                      <div class="font-bold text-white text-xs">{art.title}</div>
                      <div class="text-[10px] text-teal-300/60">{art.category} • {art.publishedAt || art.createdAt || 'Terkini'}</div>
                    </div>
                    <span class="text-[10px] text-teal-300 font-bold">Baca &rarr;</span>
                  </button>
                {/each}
              </div>
            </div>
          {/if}
        {/if}
      </div>

      <!-- Footer Info -->
      <div class="p-3 bg-navy-950/80 border-t border-brand-500/15 text-[10px] text-teal-300/50 flex justify-between items-center">
        <span>Tekan <kbd class="px-1 py-0.5 rounded bg-navy-900 border border-brand-500/20 text-brand-300">ESC</kbd> untuk menutup</span>
        <span>AAFI Global Search v1.0</span>
      </div>
    </div>
  </div>
{/if}

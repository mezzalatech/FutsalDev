<script lang="ts">
  import type { Match } from "../types";
  export let matches: Match[] = [];

  let reactionCounts: Record<string, { cheer: number; fire: number; clap: number }> = {
    "m-1": { cheer: 42, fire: 18, clap: 29 },
    "m-2": { cheer: 15, fire: 7, clap: 12 },
    "m-3": { cheer: 24, fire: 31, clap: 19 },
  };

  function addReaction(matchId: string, type: "cheer" | "fire" | "clap") {
    if (!reactionCounts[matchId]) {
      reactionCounts[matchId] = { cheer: 0, fire: 0, clap: 0 };
    }
    reactionCounts[matchId][type] += 1;
    reactionCounts = { ...reactionCounts };
  }
</script>

<div class="bg-navy-900/95 border-y border-brand-500/15 py-4 overflow-hidden">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="flex items-center justify-between mb-3">
      <div class="flex items-center space-x-2">
        <span class="w-2.5 h-2.5 rounded-full bg-brand-400 animate-ping"></span>
        <h3 class="text-xs font-bold uppercase tracking-wider text-brand-300 font-heading">
          Match Center & Skor Terkini
        </h3>
      </div>
      <a href="/jadwal" class="text-xs text-brand-400 hover:text-brand-300 font-semibold transition">Lihat Semua Jadwal &rarr;</a>
    </div>

    <!-- Match Ticker Cards -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      {#each matches as match}
        <div class="glass-panel p-4 rounded-2xl border border-brand-500/20 relative overflow-hidden flex flex-col justify-between hover:border-brand-400/40 transition shadow-lg shadow-navy-950/50 space-y-3">
          
          <!-- Match Header: Competition & Status Badge -->
          <div class="flex justify-between items-center text-[11px] text-teal-200/70">
            <span class="truncate max-w-[170px] font-medium">{match.competitionTitle} ({match.ageCategory})</span>
            {#if match.status === 'LIVE'}
              <span class="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 font-bold flex items-center space-x-1 animate-pulse border border-red-500/30">
                <span class="w-1.5 h-1.5 rounded-full bg-red-400"></span>
                <span>LIVE {match.currentMinute}'</span>
              </span>
            {:else if match.status === 'FT'}
              <span class="px-2 py-0.5 rounded-full bg-brand-900/50 text-brand-300 font-semibold border border-brand-500/20">FT</span>
            {:else}
              <span class="px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-300 font-semibold border border-brand-500/25">Besok</span>
            {/if}
          </div>

          <!-- Teams and Scores -->
          <div class="space-y-2">
            <!-- Home Team -->
            <div class="flex items-center justify-between">
              <div class="flex items-center space-x-2">
                <img src={match.homeTeam.logoUrl} alt={match.homeTeam.name} class="w-6 h-6 rounded-full object-cover border border-brand-500/30" />
                <span class="text-sm font-semibold text-white truncate max-w-[150px]">{match.homeTeam.name}</span>
              </div>
              <span class="text-base font-black text-brand-300 font-mono">{match.status === 'SCHEDULED' ? '-' : match.homeScore}</span>
            </div>

            <!-- Away Team -->
            <div class="flex items-center justify-between">
              <div class="flex items-center space-x-2">
                <img src={match.awayTeam.logoUrl} alt={match.awayTeam.name} class="w-6 h-6 rounded-full object-cover border border-brand-500/30" />
                <span class="text-sm font-semibold text-white truncate max-w-[150px]">{match.awayTeam.name}</span>
              </div>
              <span class="text-base font-black text-brand-300 font-mono">{match.status === 'SCHEDULED' ? '-' : match.awayScore}</span>
            </div>
          </div>

          <!-- Viewer Emoji Reaction Bar -->
          <div class="pt-2 border-t border-brand-500/10 flex items-center justify-between text-[11px]">
            <span class="text-teal-300/50 text-[10px] font-mono">{match.venue}</span>
            <div class="flex items-center space-x-1">
              <button 
                on:click={() => addReaction(match.id, 'fire')}
                class="px-2 py-0.5 rounded-full bg-navy-900 hover:bg-orange-500/20 border border-brand-500/15 text-xs text-orange-300 transition flex items-center space-x-1"
                title="Kirim Semangat Api"
              >
                <span>🔥</span>
                <span class="text-[10px] font-mono">{reactionCounts[match.id]?.fire || 12}</span>
              </button>

              <button 
                on:click={() => addReaction(match.id, 'clap')}
                class="px-2 py-0.5 rounded-full bg-navy-900 hover:bg-teal-500/20 border border-brand-500/15 text-xs text-teal-300 transition flex items-center space-x-1"
                title="Tepuk Tangan"
              >
                <span>👏</span>
                <span class="text-[10px] font-mono">{reactionCounts[match.id]?.clap || 8}</span>
              </button>

              <button 
                on:click={() => addReaction(match.id, 'cheer')}
                class="px-2 py-0.5 rounded-full bg-navy-900 hover:bg-brand-500/20 border border-brand-500/15 text-xs text-brand-300 transition flex items-center space-x-1"
                title="Dukung Tim"
              >
                <span>⚽</span>
                <span class="text-[10px] font-mono">{reactionCounts[match.id]?.cheer || 25}</span>
              </button>
            </div>
          </div>

        </div>
      {/each}
    </div>
  </div>
</div>

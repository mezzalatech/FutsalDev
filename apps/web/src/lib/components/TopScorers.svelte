<script lang="ts">
  import type { TopScorer } from "../types";
  import { dynamicTopScorersStore } from "../stores/futsal";
  export let scorers: TopScorer[] = [];

  $: activeScorers = scorers && scorers.length > 0 ? scorers : $dynamicTopScorersStore;
</script>

<div class="glass-panel rounded-3xl p-6 border border-brand-500/20 shadow-2xl">
  <div class="flex items-center justify-between mb-5 pb-3 border-b border-brand-500/15">
    <div class="flex items-center space-x-2">
      <span class="text-xl">⚽</span>
      <h3 class="text-base font-bold text-white font-heading">Top Scorer Liga</h3>
    </div>
    <span class="text-xs text-brand-300 font-bold uppercase tracking-wider bg-brand-500/15 px-2.5 py-1 rounded-lg border border-brand-500/30">U-16</span>
  </div>

  <div class="space-y-3.5">
    {#each activeScorers.slice(0, 8) as scorer}
      <div class="flex items-center justify-between p-3 rounded-2xl bg-navy-950/60 border border-brand-500/15 hover:border-brand-400/40 transition shadow-sm">
        <div class="flex items-center space-x-3">
          <span class="w-6 h-6 rounded-full {scorer.rank === 1 ? 'bg-gradient-to-tr from-brand-600 to-brand-300 text-navy-950 font-black shadow-md shadow-brand-500/30' : 'bg-navy-900 text-teal-200 font-bold border border-white/10'} text-xs flex items-center justify-center">
            {scorer.rank}
          </span>
          <img src={scorer.academyLogo} alt={scorer.teamName} class="w-8 h-8 rounded-full object-cover border border-brand-500/30" />
          <div>
            <div class="text-sm font-bold text-white leading-tight">{scorer.playerName}</div>
            <div class="text-[11px] text-teal-200/60">{scorer.teamName}</div>
          </div>
        </div>

        <div class="text-right">
          <span class="text-lg font-black text-brand-300 font-mono">{scorer.goals}</span>
          <span class="text-[10px] text-teal-300/50 block">Gol ({scorer.matches} Laga)</span>
        </div>
      </div>
    {/each}
  </div>

  <div class="mt-4 pt-3 border-t border-brand-500/15">
    <a 
      href="/admin/topskor" 
      class="w-full py-2 px-3 rounded-xl bg-brand-500/10 hover:bg-brand-500/20 text-brand-300 text-xs font-bold border border-brand-400/30 flex items-center justify-center space-x-1.5 transition"
    >
      <span>Lihat Klasemen Lengkap Top Skor</span>
      <span>&rarr;</span>
    </a>
  </div>
</div>

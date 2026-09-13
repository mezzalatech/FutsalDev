<script lang="ts">
  import { academiesStore } from "../stores/futsal";

  export let isOpen = false;
  export let onClose: () => void;

  let pots = [
    { pot: 1, name: "Pot 1 (Unggulan 1)", teams: ["Vamos Futsal Academy", "Black Steel FC", "Bintang Timur Sby", "Cosmo JNE Jakarta"] },
    { pot: 2, name: "Pot 2 (Regional)", teams: ["Fafage Banua Academy", "Kancil WHW Pontianak", "Halus FC Academy", "Pendekar United"] },
    { pot: 3, name: "Pot 3 (Challengers)", teams: ["Giga FC Kota Metro", "Sadakata United", "Radit FC Pontianak", "Unggul FC Malang"] },
  ];

  let groups: Record<string, string[]> = {
    "Grup A": [],
    "Grup B": [],
    "Grup C": [],
    "Grup D": [],
  };

  let drawingState: "IDLE" | "DRAWING" | "DONE" = "IDLE";
  let currentDrawnTeam = "";
  let currentGroupTarget = "";

  async function startAutomaticDraw() {
    drawingState = "DRAWING";
    groups = { "Grup A": [], "Grup B": [], "Grup C": [], "Grup D": [] };

    const groupKeys = ["Grup A", "Grup B", "Grup C", "Grup D"];

    for (const pot of pots) {
      const shuffled = [...pot.teams].sort(() => 0.5 - Math.random());
      for (let i = 0; i < shuffled.length; i++) {
        currentDrawnTeam = shuffled[i];
        currentGroupTarget = groupKeys[i];
        await new Promise(r => setTimeout(r, 600));
        groups[currentGroupTarget].push(currentDrawnTeam);
        groups = { ...groups };
      }
    }

    currentDrawnTeam = "";
    currentGroupTarget = "";
    drawingState = "DONE";
  }
</script>

{#if isOpen}
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-md">
    <div class="glass-panel p-6 sm:p-8 rounded-3xl border border-brand-500/30 max-w-4xl w-full space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
      <!-- Header -->
      <div class="flex justify-between items-center pb-4 border-b border-brand-500/15">
        <div class="flex items-center space-x-3">
          <span class="p-2.5 rounded-2xl bg-brand-500/20 text-brand-300 text-2xl animate-spin">🎲</span>
          <div>
            <h3 class="text-lg font-bold text-white font-heading">Simulasi Undian Grup Resmi (Official Group Draw)</h3>
            <p class="text-xs text-teal-200/60">Pembagian grup turnamen otomatis saat Technical Meeting (TM)</p>
          </div>
        </div>
        <button on:click={onClose} class="text-teal-200/60 hover:text-white">✕</button>
      </div>

      <!-- Pot Selection & Info -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        {#each pots as pot}
          <div class="p-3.5 rounded-2xl bg-navy-900/80 border border-brand-500/15 space-y-2">
            <span class="text-xs font-bold text-brand-300 block">{pot.name}</span>
            <ul class="text-[11px] text-teal-100/80 space-y-1">
              {#each pot.teams as team}
                <li class="flex items-center space-x-1.5 truncate">
                  <span class="w-1.5 h-1.5 rounded-full bg-brand-400"></span>
                  <span>{team}</span>
                </li>
              {/each}
            </ul>
          </div>
        {/each}
      </div>

      <!-- Live Drawing Status Banner -->
      {#if drawingState === 'DRAWING'}
        <div class="p-4 rounded-2xl bg-gradient-to-r from-brand-600/30 via-teal-500/20 to-brand-600/30 border border-brand-400/50 text-center space-y-2 animate-pulse shadow-lg">
          <div class="text-xs text-brand-300 font-bold uppercase tracking-wider">⚽ Mengundi Bola Acak...</div>
          <div class="text-xl font-black text-white font-heading">
            {currentDrawnTeam} ➔ <span class="text-brand-300">{currentGroupTarget}</span>
          </div>
        </div>
      {/if}

      <!-- Groups Grid -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {#each Object.entries(groups) as [groupName, teamList]}
          <div class="p-4 rounded-2xl bg-navy-950/80 border border-brand-500/20 space-y-2 min-h-[140px] flex flex-col justify-between">
            <div>
              <div class="flex justify-between items-center pb-2 border-b border-brand-500/15">
                <span class="font-bold text-white text-xs font-heading">{groupName}</span>
                <span class="text-[10px] text-brand-300 font-mono font-bold">{teamList.length}/3</span>
              </div>
              <ul class="pt-2 space-y-1.5 text-xs text-teal-200">
                {#each teamList as team, idx}
                  <li class="p-1.5 rounded-lg bg-navy-900/60 border border-white/5 font-semibold text-[11px] truncate flex items-center space-x-1.5">
                    <span class="text-brand-300 font-mono">{idx + 1}.</span>
                    <span>{team}</span>
                  </li>
                {/each}
              </ul>
            </div>
            {#if teamList.length === 0}
              <div class="text-[10px] text-teal-300/40 text-center italic py-4">Menunggu undian...</div>
            {/if}
          </div>
        {/each}
      </div>

      <!-- Controls -->
      <div class="flex justify-between items-center pt-2 border-t border-brand-500/15 text-xs">
        <button on:click={onClose} class="px-4 py-2 bg-navy-900 text-teal-300 rounded-xl font-bold border border-brand-500/20">
          Tutup
        </button>
        <button 
          on:click={startAutomaticDraw}
          disabled={drawingState === 'DRAWING'}
          class="px-6 py-2.5 bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 hover:from-brand-500 hover:to-brand-300 text-navy-950 font-black rounded-xl shadow-lg shadow-brand-500/25 transition"
        >
          {drawingState === 'DRAWING' ? '⏳ Sedang Mengundi...' : '🎲 Mulai Undian Acak (Roll Draw)'}
        </button>
      </div>
    </div>
  </div>
{/if}

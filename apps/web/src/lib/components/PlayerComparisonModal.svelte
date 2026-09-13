<script lang="ts">
  import type { Player } from "../types";
  import { playersStore } from "../stores/futsal";

  export let player1: Player;
  export let onClose: () => void;

  let player2Id = $playersStore.find(p => p.id !== player1.id)?.id || $playersStore[0]?.id;
  $: player2 = $playersStore.find(p => p.id === player2Id) || player1;

  // Mock Skill Attributes for Talent Scouting
  const statsP1 = {
    pace: 88,
    shooting: 85,
    passing: 82,
    defending: 70,
    physical: 78,
    agility: 90,
    goalsCount: 7,
    matchesPlayed: 5,
    shotAccuracy: "74%",
  };

  const statsP2 = {
    pace: 82,
    shooting: 91,
    passing: 79,
    defending: 64,
    physical: 84,
    agility: 85,
    goalsCount: 9,
    matchesPlayed: 5,
    shotAccuracy: "81%",
  };
</script>

<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-md">
  <div class="glass-panel p-6 sm:p-8 rounded-3xl border border-brand-500/30 max-w-3xl w-full space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
    <!-- Header -->
    <div class="flex justify-between items-center pb-4 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        <span class="p-2.5 rounded-2xl bg-brand-500/20 text-brand-300 text-xl">📊</span>
        <div>
          <h3 class="text-lg font-bold text-white font-heading">Head-to-Head Talent Scouting Comparison</h3>
          <p class="text-xs text-teal-200/60">Analisis komparatif statistik dan radar performa atlet muda AAFI</p>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-200/60 hover:text-white">✕</button>
    </div>

    <!-- Player Selector & Profiles -->
    <div class="grid grid-cols-2 gap-6 items-center">
      <!-- Player 1 Card -->
      <div class="p-4 rounded-2xl bg-navy-900/80 border border-brand-400/40 text-center space-y-3 shadow-lg">
        <img src={player1.photoUrl} alt={player1.fullName} class="w-16 h-16 rounded-full mx-auto object-cover border-2 border-brand-400 shadow" />
        <div>
          <h4 class="font-bold text-white text-sm">{player1.fullName}</h4>
          <span class="text-[11px] text-brand-300 font-mono">#{player1.jerseyNumber} • {player1.position}</span>
          <div class="text-[10px] text-teal-300/60 mt-0.5">{player1.teamName}</div>
        </div>
      </div>

      <!-- Player 2 Card (Selectable) -->
      <div class="p-4 rounded-2xl bg-navy-900/80 border border-teal-500/30 text-center space-y-3 shadow-lg">
        <img src={player2.photoUrl} alt={player2.fullName} class="w-16 h-16 rounded-full mx-auto object-cover border-2 border-teal-400 shadow" />
        <div>
          <select 
            bind:value={player2Id} 
            class="bg-navy-950 border border-brand-500/20 text-white text-xs rounded-xl px-2 py-1 font-bold focus:outline-none max-w-[180px] truncate"
          >
            {#each $playersStore as p}
              <option value={p.id}>{p.fullName} ({p.position})</option>
            {/each}
          </select>
          <div class="text-[11px] text-teal-300 font-mono mt-1">#{player2.jerseyNumber} • {player2.position}</div>
          <div class="text-[10px] text-teal-300/60 mt-0.5">{player2.teamName}</div>
        </div>
      </div>
    </div>

    <!-- Stats Comparison Bars -->
    <div class="space-y-3 bg-navy-950/70 p-5 rounded-2xl border border-brand-500/15 text-xs">
      <div class="text-center font-bold text-teal-200/80 uppercase tracking-widest text-[11px] mb-2">
        Perbandingan Atribut Keterampilan (Radar Data)
      </div>

      <!-- Pace -->
      <div class="space-y-1">
        <div class="flex justify-between font-mono text-[11px]">
          <span class="text-brand-300 font-bold">{statsP1.pace}</span>
          <span class="text-teal-200 uppercase font-sans font-semibold">Kecepatan (Pace)</span>
          <span class="text-teal-300 font-bold">{statsP2.pace}</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5 h-2 rounded-full overflow-hidden bg-navy-900">
          <div class="flex justify-end"><div style="width: {statsP1.pace}%" class="bg-brand-400 rounded-l-full"></div></div>
          <div class="flex justify-start"><div style="width: {statsP2.pace}%" class="bg-teal-400 rounded-r-full"></div></div>
        </div>
      </div>

      <!-- Shooting -->
      <div class="space-y-1">
        <div class="flex justify-between font-mono text-[11px]">
          <span class="text-brand-300 font-bold">{statsP1.shooting}</span>
          <span class="text-teal-200 uppercase font-sans font-semibold">Tembakan (Shooting)</span>
          <span class="text-teal-300 font-bold">{statsP2.shooting}</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5 h-2 rounded-full overflow-hidden bg-navy-900">
          <div class="flex justify-end"><div style="width: {statsP1.shooting}%" class="bg-brand-400 rounded-l-full"></div></div>
          <div class="flex justify-start"><div style="width: {statsP2.shooting}%" class="bg-teal-400 rounded-r-full"></div></div>
        </div>
      </div>

      <!-- Passing -->
      <div class="space-y-1">
        <div class="flex justify-between font-mono text-[11px]">
          <span class="text-brand-300 font-bold">{statsP1.passing}</span>
          <span class="text-teal-200 uppercase font-sans font-semibold">Umpan (Passing)</span>
          <span class="text-teal-300 font-bold">{statsP2.passing}</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5 h-2 rounded-full overflow-hidden bg-navy-900">
          <div class="flex justify-end"><div style="width: {statsP1.passing}%" class="bg-brand-400 rounded-l-full"></div></div>
          <div class="flex justify-start"><div style="width: {statsP2.passing}%" class="bg-teal-400 rounded-r-full"></div></div>
        </div>
      </div>

      <!-- Defending -->
      <div class="space-y-1">
        <div class="flex justify-between font-mono text-[11px]">
          <span class="text-brand-300 font-bold">{statsP1.defending}</span>
          <span class="text-teal-200 uppercase font-sans font-semibold">Bertahan (Defending)</span>
          <span class="text-teal-300 font-bold">{statsP2.defending}</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5 h-2 rounded-full overflow-hidden bg-navy-900">
          <div class="flex justify-end"><div style="width: {statsP1.defending}%" class="bg-brand-400 rounded-l-full"></div></div>
          <div class="flex justify-start"><div style="width: {statsP2.defending}%" class="bg-teal-400 rounded-r-full"></div></div>
        </div>
      </div>

      <!-- Agility -->
      <div class="space-y-1">
        <div class="flex justify-between font-mono text-[11px]">
          <span class="text-brand-300 font-bold">{statsP1.agility}</span>
          <span class="text-teal-200 uppercase font-sans font-semibold">Kelincahan (Agility)</span>
          <span class="text-teal-300 font-bold">{statsP2.agility}</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5 h-2 rounded-full overflow-hidden bg-navy-900">
          <div class="flex justify-end"><div style="width: {statsP1.agility}%" class="bg-brand-400 rounded-l-full"></div></div>
          <div class="flex justify-start"><div style="width: {statsP2.agility}%" class="bg-teal-400 rounded-r-full"></div></div>
        </div>
      </div>
    </div>

    <!-- Match Performance Summary -->
    <div class="grid grid-cols-3 gap-3 text-center text-xs">
      <div class="p-3 rounded-2xl bg-navy-900/60 border border-brand-500/15">
        <span class="text-[10px] text-teal-300/60 uppercase block">Gol Tercipta</span>
        <div class="font-mono font-bold text-white text-sm mt-1">
          <span class="text-brand-300">{statsP1.goalsCount}</span> vs <span class="text-teal-300">{statsP2.goalsCount}</span>
        </div>
      </div>

      <div class="p-3 rounded-2xl bg-navy-900/60 border border-brand-500/15">
        <span class="text-[10px] text-teal-300/60 uppercase block">Akurasi Tembakan</span>
        <div class="font-mono font-bold text-white text-sm mt-1">
          <span class="text-brand-300">{statsP1.shotAccuracy}</span> vs <span class="text-teal-300">{statsP2.shotAccuracy}</span>
        </div>
      </div>

      <div class="p-3 rounded-2xl bg-navy-900/60 border border-brand-500/15">
        <span class="text-[10px] text-teal-300/60 uppercase block">Menit Main</span>
        <div class="font-mono font-bold text-white text-sm mt-1">
          <span class="text-brand-300">180'</span> vs <span class="text-teal-300">165'</span>
        </div>
      </div>
    </div>

    <!-- Scout Recommendation Tag -->
    <div class="p-3 rounded-xl bg-brand-500/15 border border-brand-400/30 text-[11px] text-teal-100 flex items-center justify-between">
      <span>💡 Rekomendasi Scout: <strong>Kedua atlet siap dipanggil seleksi Timnas Futsal U-16</strong></span>
      <button on:click={onClose} class="px-3 py-1 bg-brand-500 text-navy-950 font-bold rounded-lg text-xs">Selesai</button>
    </div>
  </div>
</div>

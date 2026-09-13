<script lang="ts">
  import { matchesStore, standingsStore } from "$lib/stores/futsal";
  import { updateMatchScoreApi, fetchStandings } from "$lib/api";
  import type { Match } from "$lib/types";

  export let match: Match;
  export let onClose: () => void = () => {};

  let homeScore = match.homeScore || 0;
  let awayScore = match.awayScore || 0;
  let status: Match["status"] = (match.status === "SCHEDULED" ? "FT" : match.status) || "FT";

  let isSaving = false;
  let saveSuccess = false;

  function adjustHome(delta: number) {
    homeScore = Math.max(0, homeScore + delta);
  }

  function adjustAway(delta: number) {
    awayScore = Math.max(0, awayScore + delta);
  }

  async function handleSaveResult() {
    isSaving = true;

    // 1. Update Frontend Store
    matchesStore.update(list => list.map(m => {
      if (m.id === match.id) {
        return {
          ...m,
          homeScore: Number(homeScore),
          awayScore: Number(awayScore),
          status,
        };
      }
      return m;
    }));

    // 2. Persist to Backend API (triggers auto-recalculation of standings in SQLite)
    try {
      await updateMatchScoreApi(match.id, Number(homeScore), Number(awayScore), status, 40);
      
      // Refresh standings store
      const updatedStandings = await fetchStandings();
      if (updatedStandings && updatedStandings.length > 0) {
        standingsStore.set(updatedStandings);
      }
    } catch (err) {
      console.warn("Offline mode / updateMatchScoreApi:", err);
    }

    isSaving = false;
    saveSuccess = true;

    setTimeout(() => {
      onClose();
    }, 1200);
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4">
  <div class="glass-panel max-w-xl w-full rounded-3xl p-6 sm:p-7 border border-brand-500/30 shadow-2xl space-y-6 text-slate-100">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-start pb-3 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-500/20 to-teal-500/20 border border-brand-400/40 flex items-center justify-center text-xl shadow-md">
          🏆
        </div>
        <div>
          <div class="flex items-center space-x-2">
            <span class="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 font-mono text-[10px] font-bold border border-brand-400/30 uppercase">
              {match.competitionTitle}
            </span>
            {#if match.ageCategory}
              <span class="px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 font-mono text-[10px] font-bold">
                {match.ageCategory}
              </span>
            {/if}
          </div>
          <h3 class="text-lg font-bold text-white font-heading mt-0.5">Input & Perbarui Hasil Pertandingan</h3>
          <p class="text-xs text-teal-200/60">{match.venue} • {match.matchDate}</p>
        </div>
      </div>

      <button 
        on:click={onClose} 
        class="text-teal-300/60 hover:text-white font-bold text-base p-1.5 rounded-xl hover:bg-navy-900 transition"
      >
        ✕
      </button>
    </div>

    {#if saveSuccess}
      <div class="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-center space-y-1">
        <div class="text-2xl">✓</div>
        <div class="text-sm font-bold">Hasil Pertandingan Berhasil Disimpan!</div>
        <p class="text-xs text-emerald-200/70">Klasemen liga otomatis diperbarui secara real-time.</p>
      </div>
    {:else}

      <!-- SCOREBOARD CARD -->
      <div class="p-5 rounded-2xl bg-gradient-to-b from-navy-900/90 to-navy-950/90 border border-brand-500/25 space-y-4 shadow-inner">
        <div class="grid grid-cols-11 items-center gap-2">
          
          <!-- Home Team Column (Cols 5) -->
          <div class="col-span-5 flex flex-col items-center text-center space-y-2.5">
            <img 
              src={match.homeTeam.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=100&auto=format&fit=crop&q=80"} 
              alt={match.homeTeam.name}
              class="w-14 h-14 rounded-2xl object-cover border-2 border-brand-400 shadow-md bg-navy-900"
            />
            <div>
              <span class="text-[10px] font-mono text-teal-300/70 uppercase font-semibold">Tuan Rumah (Home)</span>
              <h4 class="text-sm font-bold text-white line-clamp-1">{match.homeTeam.name}</h4>
            </div>

            <!-- Score Adjuster Controls -->
            <div class="flex items-center space-x-2 pt-1">
              <button 
                type="button" 
                on:click={() => adjustHome(-1)}
                class="w-8 h-8 rounded-xl bg-navy-800 hover:bg-navy-700 text-teal-200 font-black text-sm border border-brand-500/20 transition flex items-center justify-center"
              >
                -
              </button>
              <input 
                type="number" 
                bind:value={homeScore} 
                min="0"
                class="w-16 h-12 bg-navy-950 border-2 border-brand-400 rounded-2xl text-center font-mono text-2xl font-black text-brand-300 focus:outline-none focus:border-brand-300 shadow-inner"
              />
              <button 
                type="button" 
                on:click={() => adjustHome(1)}
                class="w-8 h-8 rounded-xl bg-brand-500 hover:bg-brand-400 text-navy-950 font-black text-sm transition flex items-center justify-center shadow-md"
              >
                +
              </button>
            </div>
          </div>

          <!-- VS Divider (Col 1) -->
          <div class="col-span-1 flex flex-col items-center justify-center">
            <div class="w-8 h-8 rounded-full bg-navy-900 border border-brand-500/30 flex items-center justify-center text-[10px] font-mono font-black text-brand-300 shadow">
              VS
            </div>
          </div>

          <!-- Away Team Column (Cols 5) -->
          <div class="col-span-5 flex flex-col items-center text-center space-y-2.5">
            <img 
              src={match.awayTeam.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=100&auto=format&fit=crop&q=80"} 
              alt={match.awayTeam.name}
              class="w-14 h-14 rounded-2xl object-cover border-2 border-teal-400 shadow-md bg-navy-900"
            />
            <div>
              <span class="text-[10px] font-mono text-teal-300/70 uppercase font-semibold">Tim Tamu (Away)</span>
              <h4 class="text-sm font-bold text-white line-clamp-1">{match.awayTeam.name}</h4>
            </div>

            <!-- Score Adjuster Controls -->
            <div class="flex items-center space-x-2 pt-1">
              <button 
                type="button" 
                on:click={() => adjustAway(-1)}
                class="w-8 h-8 rounded-xl bg-navy-800 hover:bg-navy-700 text-teal-200 font-black text-sm border border-brand-500/20 transition flex items-center justify-center"
              >
                -
              </button>
              <input 
                type="number" 
                bind:value={awayScore} 
                min="0"
                class="w-16 h-12 bg-navy-950 border-2 border-teal-400 rounded-2xl text-center font-mono text-2xl font-black text-teal-300 focus:outline-none focus:border-teal-300 shadow-inner"
              />
              <button 
                type="button" 
                on:click={() => adjustAway(1)}
                class="w-8 h-8 rounded-xl bg-teal-400 hover:bg-teal-300 text-navy-950 font-black text-sm transition flex items-center justify-center shadow-md"
              >
                +
              </button>
            </div>
          </div>

        </div>
      </div>

      <!-- STATUS PERTANDINGAN SELECTOR -->
      <div class="space-y-2">
        <label class="text-xs font-bold text-teal-200 flex items-center space-x-1.5">
          <span>⏱️</span>
          <span>Status Akhir Pertandingan *</span>
        </label>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button 
            type="button"
            on:click={() => status = "FT"}
            class="p-2.5 rounded-xl text-xs font-bold transition flex flex-col items-center justify-center gap-1 {status === 'FT' ? 'bg-emerald-500 text-navy-950 shadow-lg shadow-emerald-500/25 border-2 border-emerald-400' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
          >
            <span class="text-sm">✓</span>
            <span>FT (Selesai Penuh)</span>
          </button>

          <button 
            type="button"
            on:click={() => status = "LIVE"}
            class="p-2.5 rounded-xl text-xs font-bold transition flex flex-col items-center justify-center gap-1 {status === 'LIVE' ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/25 border-2 border-rose-400' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
          >
            <span class="text-sm">🔴</span>
            <span>LIVE (Main)</span>
          </button>

          <button 
            type="button"
            on:click={() => status = "SCHEDULED"}
            class="p-2.5 rounded-xl text-xs font-bold transition flex flex-col items-center justify-center gap-1 {status === 'SCHEDULED' ? 'bg-brand-500 text-navy-950 shadow-lg shadow-brand-500/25 border-2 border-brand-400' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
          >
            <span class="text-sm">📅</span>
            <span>Terjadwal</span>
          </button>

          <button 
            type="button"
            on:click={() => status = "POSTPONED"}
            class="p-2.5 rounded-xl text-xs font-bold transition flex flex-col items-center justify-center gap-1 {status === 'POSTPONED' ? 'bg-amber-500 text-navy-950 shadow-lg shadow-amber-500/25 border-2 border-amber-400' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
          >
            <span class="text-sm">⚠️</span>
            <span>Ditunda</span>
          </button>
        </div>
      </div>

      <!-- Action Bottom Bar -->
      <div class="flex flex-col sm:flex-row justify-between items-center gap-3 pt-3 border-t border-brand-500/15">
        <div class="text-[11px] text-teal-300/60">
          💡 Skor akhir akan otomatis mengkalkulasi poin menang, seri, kalah, dan selisih gol di tabel klasemen.
        </div>

        <div class="flex items-center space-x-2 w-full sm:w-auto">
          <button 
            type="button"
            on:click={onClose}
            class="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 text-xs font-bold transition"
          >
            Batal
          </button>
          
          <button 
            type="button"
            on:click={handleSaveResult}
            disabled={isSaving}
            class="flex-1 sm:flex-none px-6 py-2 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/30 transition flex items-center justify-center space-x-1.5"
          >
            <span>{isSaving ? 'Menyimpan...' : '💾 Simpan Hasil Pertandingan'}</span>
          </button>
        </div>
      </div>

    {/if}

  </div>
</div>

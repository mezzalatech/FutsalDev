<script lang="ts">
  import { matchesStore } from "../../stores/futsal";
  import type { Match } from "../../types";
  import { deleteMatchApi } from "../../api";

  export let match: Match;
  export let onClose: () => void = () => {};

  async function handleDelete() {
    matchesStore.update(list => list.filter(m => m.id !== match.id));
    await deleteMatchApi(match.id);
    onClose();
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4">
  <div class="glass-panel max-w-md w-full rounded-3xl p-6 sm:p-8 border border-rose-500/30 shadow-2xl space-y-5 text-slate-100">
    <div class="flex items-center space-x-3 text-rose-400">
      <div class="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-xl shrink-0">
        🗑️
      </div>
      <div>
        <h3 class="text-base font-bold text-white font-heading">Hapus Jadwal Pertandingan</h3>
        <p class="text-xs text-rose-300/80">Batalkan atau hapus partai pertandingan ini</p>
      </div>
    </div>

    <div class="p-4 rounded-2xl bg-navy-950/80 border border-brand-500/15 space-y-2 text-xs">
      <div class="font-bold text-white text-sm flex items-center justify-between">
        <span>{match.homeTeam.name}</span>
        <span class="text-brand-300 font-mono">VS</span>
        <span>{match.awayTeam.name}</span>
      </div>
      <div class="text-teal-200/70 space-y-0.5 text-[11px]">
        <div>📅 {match.matchDate}</div>
        <div>🏟️ {match.venue}</div>
        <div>🏆 {match.competitionTitle} ({match.ageCategory || 'U16'})</div>
      </div>
    </div>

    <p class="text-xs text-slate-300">
      Apakah Anda yakin ingin membatalkan dan menghapus jadwal pertandingan ini? Data DSP dan statistik pertandingan ini akan dihapus.
    </p>

    <div class="flex justify-end space-x-2 pt-2 border-t border-brand-500/15">
      <button on:click={onClose} class="px-4 py-2 rounded-xl text-xs font-bold bg-navy-900 text-teal-200/70 border border-white/10 hover:bg-navy-800 transition">
        Batal
      </button>
      <button on:click={handleDelete} class="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 transition">
        Ya, Hapus Jadwal
      </button>
    </div>
  </div>
</div>

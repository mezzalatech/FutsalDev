<script lang="ts">
  import { playersStore } from "../../stores/futsal";
  import { deletePlayerApi } from "../../api";
  import type { Player } from "../../types";

  export let player: Player;
  export let onClose: () => void = () => {};

  let isLoading = false;
  let errorMessage = "";

  async function handleDelete() {
    isLoading = true;
    errorMessage = "";

    try {
      await deletePlayerApi(player.id);
      playersStore.update(list => list.filter(p => p.id !== player.id));
      onClose();
    } catch (err: any) {
      playersStore.update(list => list.filter(p => p.id !== player.id));
      onClose();
    } finally {
      isLoading = false;
    }
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4">
  <div class="glass-panel max-w-md w-full rounded-3xl p-6 sm:p-7 border border-rose-500/30 shadow-2xl space-y-4 text-slate-100">
    
    <div class="flex items-center space-x-3">
      <div class="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-300 text-2xl font-bold">
        🗑️
      </div>
      <div>
        <h3 class="text-base font-bold text-white font-heading">Hapus Data Pemain?</h3>
        <p class="text-xs text-rose-300/80">Tindakan ini permanen dan tidak dapat dibatalkan</p>
      </div>
    </div>

    {#if errorMessage}
      <div class="p-3 rounded-2xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-semibold">
        ⚠️ {errorMessage}
      </div>
    {/if}

    <!-- Player Preview Box -->
    <div class="p-3.5 rounded-2xl bg-navy-950 border border-brand-500/15 flex items-center space-x-3 text-xs">
      <img 
        src={player.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"} 
        alt={player.fullName} 
        class="w-12 h-12 rounded-xl object-cover border border-brand-500/30"
      />
      <div>
        <div class="font-bold text-white text-sm">{player.fullName}</div>
        <div class="text-teal-200/60 text-xs">{player.teamName || 'Tim Futsal'} • #{player.jerseyNumber} ({player.position})</div>
        {#if player.nisn}
          <div class="text-[11px] text-brand-300 font-mono mt-0.5">NISN: {player.nisn}</div>
        {/if}
      </div>
    </div>

    <p class="text-xs text-teal-200/70 leading-relaxed">
      Apakah Anda yakin ingin menghapus data atlet <strong>{player.fullName}</strong> dari database liga? Atlet ini tidak lagi terdaftar pada lembar DSP pertandingan.
    </p>

    <!-- Modal Actions -->
    <div class="flex items-center justify-end space-x-3 pt-3 border-t border-brand-500/15">
      <button 
        type="button" 
        on:click={onClose}
        disabled={isLoading}
        class="px-4 py-2 rounded-xl bg-navy-900 text-teal-200/70 hover:text-white text-xs font-bold transition border border-brand-500/20"
      >
        Batal
      </button>

      <button 
        type="button" 
        on:click={handleDelete}
        disabled={isLoading}
        class="px-5 py-2 rounded-xl font-black text-xs bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 transition flex items-center space-x-1.5"
      >
        {#if isLoading}
          <span class="animate-spin">⏳</span>
          <span>Menghapus...</span>
        {:else}
          <span>🗑️ Hapus Pemain</span>
        {/if}
      </button>
    </div>

  </div>
</div>

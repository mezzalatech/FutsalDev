<script lang="ts">
  import { updateCompetitionApi } from "$lib/api";
  import { competitionsStore } from "$lib/stores/futsal";
  import type { Competition } from "$lib/types";

  export let competition: Competition;
  export let onClose: () => void = () => {};

  let currentTieBreakerOrder: string[] = ["H2H", "GD", "GF", "FAIRPLAY"];

  if (competition.tieBreakerOrder && Array.isArray(competition.tieBreakerOrder)) {
    currentTieBreakerOrder = [...competition.tieBreakerOrder];
  } else if (typeof competition.tieBreakerOrder === "string") {
    try {
      currentTieBreakerOrder = JSON.parse(competition.tieBreakerOrder);
    } catch {
      currentTieBreakerOrder = ["H2H", "GD", "GF", "FAIRPLAY"];
    }
  }

  let isSaving = false;
  let saveSuccess = false;

  const tieBreakerMeta: Record<string, { label: string; short: string; desc: string; icon: string }> = {
    H2H: {
      label: "Head-to-Head (H2H)",
      short: "H2H",
      desc: "Hasil pertemuan langsung antar tim yang memiliki poin kembar",
      icon: "⚔️",
    },
    GD: {
      label: "Selisih Gol (SG)",
      short: "SG",
      desc: "Selisih total gol memasukkan dikurangi gol kemasukan (GM - GK)",
      icon: "⚽",
    },
    GF: {
      label: "Produktivitas Gol (GM)",
      short: "GM",
      desc: "Jumlah total seluruh gol yang berhasil dicetak oleh tim",
      icon: "🎯",
    },
    FAIRPLAY: {
      label: "Poin Fair Play (Disiplin)",
      short: "Fairplay",
      desc: "Rekor kartu disiplin: Kartu Kuning (-1 poin) & Kartu Merah (-3 poin)",
      icon: "⚖️",
    },
  };

  function moveUp(index: number) {
    if (index <= 0) return;
    const copy = [...currentTieBreakerOrder];
    const temp = copy[index - 1];
    copy[index - 1] = copy[index];
    copy[index] = temp;
    currentTieBreakerOrder = copy;
  }

  function moveDown(index: number) {
    if (index >= currentTieBreakerOrder.length - 1) return;
    const copy = [...currentTieBreakerOrder];
    const temp = copy[index + 1];
    copy[index + 1] = copy[index];
    copy[index] = temp;
    currentTieBreakerOrder = copy;
  }

  function applyPreset(preset: "FIFA" | "CLASSIC" | "FAIRPLAY") {
    if (preset === "FIFA") {
      currentTieBreakerOrder = ["H2H", "GD", "GF", "FAIRPLAY"];
    } else if (preset === "CLASSIC") {
      currentTieBreakerOrder = ["GD", "GF", "H2H", "FAIRPLAY"];
    } else if (preset === "FAIRPLAY") {
      currentTieBreakerOrder = ["H2H", "FAIRPLAY", "GD", "GF"];
    }
  }

  async function handleSave() {
    isSaving = true;
    try {
      const res = await updateCompetitionApi(competition.id, {
        tieBreakerOrder: currentTieBreakerOrder,
      });

      if (res) {
        // Update local store
        competitionsStore.update((list) =>
          list.map((c) => (c.id === competition.id ? { ...c, tieBreakerOrder: currentTieBreakerOrder } : c))
        );
      }

      saveSuccess = true;
      setTimeout(() => {
        saveSuccess = false;
        onClose();
      }, 1200);
    } catch (err) {
      console.error("Gagal menyimpan aturan tie-breaker:", err);
      alert("Terjadi kesalahan saat menyimpan aturan tie-breaker.");
    } finally {
      isSaving = false;
    }
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
  <div class="glass-panel max-w-xl w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar relative">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-start pb-4 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-2xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center text-xl shadow-inner">
          ⚙️
        </div>
        <div>
          <h2 class="text-base font-black text-white font-heading">Atur Penentuan Peringkat (Tie-Breaker)</h2>
          <p class="text-xs text-teal-200/60">
            Kompetisi: <strong class="text-brand-300">{competition.title}</strong> ({competition.ageCategory})
          </p>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold p-1 text-base">✕</button>
    </div>

    <!-- Subtext / Description -->
    <p class="text-xs text-teal-200/80 leading-relaxed bg-navy-900/80 p-3 rounded-2xl border border-brand-500/15">
      Tentukan urutan kriteria resmi jika ada dua atau lebih tim yang memiliki <strong>poin kembar (*tie-points*)</strong> pada tabel klasemen kompetisi ini.
    </p>

    <!-- Preset Selection -->
    <div class="space-y-1.5 text-xs">
      <label class="font-bold text-teal-300 block">Pilih Standar Regulasi:</label>
      <div class="grid grid-cols-3 gap-2">
        <button 
          type="button"
          on:click={() => applyPreset("FIFA")}
          class="p-2.5 rounded-xl border text-center transition font-bold text-[11px] {currentTieBreakerOrder[0] === 'H2H' && currentTieBreakerOrder[1] === 'GD' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 border-brand-400 shadow-sm font-black' : 'bg-navy-900 text-teal-200/80 border-brand-500/20 hover:text-white'}"
          title="Head-to-Head ➔ Selisih Gol ➔ Produktivitas Gol ➔ Fair Play"
        >
          🏆 FIFA / AFC
        </button>

        <button 
          type="button"
          on:click={() => applyPreset("CLASSIC")}
          class="p-2.5 rounded-xl border text-center transition font-bold text-[11px] {currentTieBreakerOrder[0] === 'GD' && currentTieBreakerOrder[1] === 'GF' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 border-brand-400 shadow-sm font-black' : 'bg-navy-900 text-teal-200/80 border-brand-500/20 hover:text-white'}"
          title="Selisih Gol ➔ Produktivitas Gol ➔ Head-to-Head ➔ Fair Play"
        >
          🌐 Standar Klasik
        </button>

        <button 
          type="button"
          on:click={() => applyPreset("FAIRPLAY")}
          class="p-2.5 rounded-xl border text-center transition font-bold text-[11px] {currentTieBreakerOrder[0] === 'H2H' && currentTieBreakerOrder[1] === 'FAIRPLAY' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 border-brand-400 shadow-sm font-black' : 'bg-navy-900 text-teal-200/80 border-brand-500/20 hover:text-white'}"
          title="Head-to-Head ➔ Fair Play ➔ Selisih Gol ➔ Produktivitas Gol"
        >
          🛡️ Fair Play
        </button>
      </div>
    </div>

    <!-- Interactive Priority Ordering List -->
    <div class="space-y-2 text-xs">
      <div class="flex justify-between items-center">
        <span class="font-bold text-teal-200">Urutan Prioritas Penentuan (1 &rarr; 4):</span>
        <span class="text-[10px] text-teal-300/60 italic">Gunakan ▲ ▼ untuk mengubah urutan</span>
      </div>

      <div class="space-y-2">
        {#each currentTieBreakerOrder as ruleKey, index}
          {@const item = tieBreakerMeta[ruleKey] || { label: ruleKey, short: ruleKey, desc: "", icon: "📌" }}
          <div class="p-3 rounded-2xl bg-navy-900 border border-brand-500/20 flex items-center justify-between hover:border-brand-400/40 transition group shadow-sm">
            
            <div class="flex items-center space-x-3">
              <span class="w-6 h-6 rounded-full bg-navy-950 border border-brand-400/40 text-brand-300 font-mono font-black text-xs flex items-center justify-center shadow-inner">
                {index + 1}
              </span>
              <div>
                <div class="font-bold text-white flex items-center gap-1.5">
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </div>
                <p class="text-[10px] text-teal-200/60 leading-tight mt-0.5">
                  {item.desc}
                </p>
              </div>
            </div>

            <div class="flex items-center space-x-1">
              <button 
                type="button"
                disabled={index === 0}
                on:click={() => moveUp(index)}
                class="w-7 h-7 rounded-lg bg-navy-950 hover:bg-navy-800 disabled:opacity-30 disabled:pointer-events-none text-teal-300 hover:text-white border border-brand-500/25 flex items-center justify-center transition font-black text-xs"
                title="Pindahkan prioritas ke atas"
              >
                ▲
              </button>
              <button 
                type="button"
                disabled={index === currentTieBreakerOrder.length - 1}
                on:click={() => moveDown(index)}
                class="w-7 h-7 rounded-lg bg-navy-950 hover:bg-navy-800 disabled:opacity-30 disabled:pointer-events-none text-teal-300 hover:text-white border border-brand-500/25 flex items-center justify-center transition font-black text-xs"
                title="Pindahkan prioritas ke bawah"
              >
                ▼
              </button>
            </div>

          </div>
        {/each}
      </div>
    </div>

    {#if saveSuccess}
      <div class="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold text-center flex items-center justify-center gap-2 animate-in fade-in">
        <span>✓</span>
        <span>Aturan penentuan tie-breaker berhasil disimpan ke kompetisi!</span>
      </div>
    {/if}

    <!-- Modal Footer Actions -->
    <div class="pt-3 border-t border-brand-500/15 flex items-center justify-end space-x-2 text-xs">
      <button 
        type="button"
        on:click={onClose}
        class="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 font-bold transition border border-brand-500/20"
      >
        Batal
      </button>

      <button 
        type="button"
        disabled={isSaving}
        on:click={handleSave}
        class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 hover:to-teal-400 text-navy-950 font-black transition shadow-lg shadow-brand-500/25 flex items-center space-x-1.5"
      >
        {#if isSaving}
          <div class="w-4 h-4 border-2 border-navy-950 border-t-transparent rounded-full animate-spin"></div>
          <span>Menyimpan...</span>
        {:else}
          <span>💾 Simpan Aturan Tie-Breaker</span>
        {/if}
      </button>
    </div>

  </div>
</div>

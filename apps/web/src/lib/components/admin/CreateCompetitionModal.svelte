<script lang="ts">
  import { createCompetition, ageCategoriesStore } from "$lib/stores/futsal";
  import type { Competition, CompetitionFormat, PointSystemRule, AgeCategory } from "$lib/types";

  export let onClose: () => void = () => {};

  let title = "Liga AAFI Paser 2026";
  let season = "2026";
  let ageCategory: AgeCategory = "U16";
  let format: CompetitionFormat = "LEAGUE_SINGLE_ROUND";
  let pointSystem: PointSystemRule = "AAFI_3_2_1_0";
  let maxTeams = 12;
  let venue = "GOR Sadurengas Paser";
  let startDate = "2026-08-01";
  let endDate = "2026-11-30";
  let description = "Kompetisi resmi liga pembinaan usia dini AAFI Paser Seri Terpusat Venue Netral.";
  let bannerUrl = "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80";

  let isSubmitting = false;

  async function handleCreate() {
    if (!title.trim() || isSubmitting) return;

    isSubmitting = true;

    const newComp: Competition = {
      id: "comp-" + Date.now(),
      title: title.trim(),
      season: season.trim(),
      ageCategory,
      format,
      pointSystem,
      maxTeams: Number(maxTeams) || 12,
      enrolledTeamIds: [],
      status: "REGISTRATION_OPEN",
      startDate: startDate || "2026-08-01",
      endDate: endDate || "2026-11-30",
      venue: venue.trim() || "GOR Futsal Nasional",
      description: description.trim(),
      bannerUrl: bannerUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80",
    };

    createCompetition(newComp);
    isSubmitting = false;
    onClose();
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
  <div class="glass-panel max-w-2xl w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
    
    <div class="flex justify-between items-center pb-4 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-2xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center text-xl">
          🏆
        </div>
        <div>
          <h2 class="text-base font-bold text-white font-heading">+ Buat Kompetisi / Liga Baru</h2>
          <p class="text-xs text-teal-200/60">Tentukan format pertandingan, aturan poin, dan kuota tim peserta</p>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold p-1">✕</button>
    </div>

    <form on:submit|preventDefault={handleCreate} class="space-y-4 text-xs">
      
      <div>
        <label class="font-bold text-teal-200 block mb-1">Nama Kompetisi / Turnamen *</label>
        <input 
          type="text" 
          bind:value={title} 
          required 
          placeholder="Contoh: Liga AAFI U-16 Regional Paser 2026"
          class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
        />
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label class="font-bold text-teal-200 block mb-1">Musim / Tahun *</label>
          <input 
            type="text" 
            bind:value={season} 
            required 
            placeholder="2026"
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
          />
        </div>

        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="font-bold text-teal-200 block">Kelompok Usia *</label>
            <a href="/admin/kategori-usia" class="text-[10px] text-brand-400 hover:text-teal-200 underline">⚙️ Kelola</a>
          </div>
          <select 
            bind:value={ageCategory}
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
          >
            {#each $ageCategoriesStore.filter(c => c.isActive !== false) as cat}
              <option value={cat.code}>
                {cat.name} {cat.birthYearMin ? `(${cat.birthYearMin})` : ''}
              </option>
            {/each}
          </select>
        </div>

        <div>
          <label class="font-bold text-teal-200 block mb-1">Kuota Maksimal Tim *</label>
          <input 
            type="number" 
            bind:value={maxTeams} 
            min="2" 
            max="64"
            required
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white font-mono font-bold focus:outline-none focus:border-brand-400"
          />
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <!-- Competition Format -->
        <div>
          <label class="font-bold text-teal-200 block mb-1">Format Kompetisi *</label>
          <select 
            bind:value={format}
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white font-bold focus:outline-none focus:border-brand-400"
          >
            <option value="LEAGUE_SINGLE_ROUND">🏆 Liga 1 Putaran (Seri Netral - Tanpa H/A)</option>
            <option value="LEAGUE_HOME_AWAY">🏟️ Liga 2 Putaran (Home & Away Penuh)</option>
            <option value="GROUP_KNOCKOUT">🛡️ Fase Grup (Setengah Komp) + Babak Gugur</option>
            <option value="KNOCKOUT">⚔️ Sistem Gugur Murni (Knockout Bracket)</option>
          </select>
        </div>

        <!-- Point System Rule -->
        <div>
          <label class="font-bold text-teal-200 block mb-1">Aturan Poin Klasemen *</label>
          <select 
            bind:value={pointSystem}
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
          >
            <option value="AAFI_3_2_1_0">⚡ Khusus AAFI: Menang (3), M.Penalti (2), K.Penalti (1), Kalah (0)</option>
            <option value="STANDARD_3_1_0">🌐 Standar FIFA: Menang (3), Seri (1), Kalah (0)</option>
          </select>
        </div>
      </div>

      <div>
        <label class="font-bold text-teal-200 block mb-1">Venue / GOR Utama *</label>
        <input 
          type="text" 
          bind:value={venue} 
          required 
          placeholder="GOR 17 Desember Mataram"
          class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
        />
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="font-bold text-teal-200 block mb-1">Tanggal Mulai</label>
          <input 
            type="date" 
            bind:value={startDate} 
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
          />
        </div>
        <div>
          <label class="font-bold text-teal-200 block mb-1">Tanggal Selesai</label>
          <input 
            type="date" 
            bind:value={endDate} 
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
          />
        </div>
      </div>

      <div>
        <label class="font-bold text-teal-200 block mb-1">Deskripsi Singkat Regulasi</label>
        <textarea 
          bind:value={description}
          rows="2"
          class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
        ></textarea>
      </div>

      <div class="flex justify-end space-x-2 pt-4 border-t border-brand-500/15">
        <button 
          type="button" 
          on:click={onClose}
          class="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 text-xs font-bold transition"
        >
          Batal
        </button>

        <button 
          type="submit" 
          disabled={isSubmitting}
          class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
        >
          <span>{isSubmitting ? 'Membuat...' : '✓ Simpan & Buat Kompetisi'}</span>
        </button>
      </div>

    </form>

  </div>
</div>

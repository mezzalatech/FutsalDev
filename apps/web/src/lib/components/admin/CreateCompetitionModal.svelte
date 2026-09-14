<script lang="ts">
  import { createCompetition, ageCategoriesStore } from "$lib/stores/futsal";
  import type { Competition, CompetitionFormat, PointSystemRule, AgeCategory, SponsorItem } from "$lib/types";
  import { defaultMockSponsors } from "$lib/mock-data";
  import { resolveDirectImageUrl, uploadLogoFile } from "$lib/image-utils";

  export let onClose: () => void = () => {};

  let title = "Liga AAFI Paser 2026";
  let season = "2026";
  let ageCategory: AgeCategory = "U16";
  let format: CompetitionFormat = "LEAGUE_SINGLE_ROUND";
  let pointSystem: PointSystemRule = "AAFI_3_2_1_0";
  let tieBreakerPreset: "H2H_FIRST" | "GD_FIRST" | "FAIRPLAY_FIRST" = "H2H_FIRST";
  let maxTeams = 12;
  let venue = "GOR Sadurengas Paser";
  let startDate = "2026-08-01";
  let endDate = "2026-11-30";
  let description = "Kompetisi resmi liga pembinaan usia dini AAFI Paser Seri Terpusat Venue Netral.";
  let bannerUrl = "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80";

  // Branding & Sponsorship state
  let competitionLogoUrl = "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Lambang_Kabupaten_Paser.png/240px-Lambang_Kabupaten_Paser.png";
  let organizerName = "Kreasi Event Paser";
  let organizerLogoUrl = "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=200&auto=format&fit=crop&q=80";
  let sponsorsList: SponsorItem[] = JSON.parse(JSON.stringify(defaultMockSponsors));

  let newSponsorName = "";
  let newSponsorCategory: SponsorItem["category"] = "MAIN";
  let newSponsorLogoUrl = "";
  let isUploading = false;

  async function handleFileUpload(e: Event, targetType: "COMP_LOGO" | "ORG_LOGO" | "NEW_SPONSOR") {
    const input = e.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];

    try {
      isUploading = true;
      const uploadedUrl = await uploadLogoFile(file);
      if (targetType === "COMP_LOGO") competitionLogoUrl = uploadedUrl;
      else if (targetType === "ORG_LOGO") organizerLogoUrl = uploadedUrl;
      else if (targetType === "NEW_SPONSOR") newSponsorLogoUrl = uploadedUrl;
    } catch (err: any) {
      alert("Gagal mengunggah file: " + (err?.message || "Kesalahan"));
    } finally {
      isUploading = false;
      input.value = "";
    }
  }

  function addSponsor() {
    if (!newSponsorName.trim() || !newSponsorLogoUrl.trim()) return;
    const catLabels: Record<string, string> = {
      MAIN: "Main Sponsor",
      CO_SPONSOR: "Co-Sponsor",
      OFFICIAL_BALL: "Official Ball",
      HYDRATION: "Hydration",
      VENUE_SUPPORT: "Venue Support",
      MEDIA_PARTNER: "Media Partner",
      ORGANIZER: "Promotor & EO",
    };
    sponsorsList = [
      ...sponsorsList,
      {
        id: "sp-" + Date.now(),
        name: newSponsorName.trim(),
        category: newSponsorCategory,
        categoryLabel: catLabels[newSponsorCategory] || "Sponsor",
        logoUrl: resolveDirectImageUrl(newSponsorLogoUrl.trim()),
      },
    ];
    newSponsorName = "";
    newSponsorLogoUrl = "";
  }

  function removeSponsor(id: string) {
    sponsorsList = sponsorsList.filter(s => s.id !== id);
  }

  let isSubmitting = false;

  async function handleCreate() {
    if (!title.trim() || isSubmitting) return;

    isSubmitting = true;

    const tieBreakerOrder =
      tieBreakerPreset === "H2H_FIRST"
        ? ["H2H", "GD", "GF", "FAIRPLAY"]
        : tieBreakerPreset === "GD_FIRST"
        ? ["GD", "GF", "H2H", "FAIRPLAY"]
        : ["H2H", "FAIRPLAY", "GD", "GF"];

    const newComp: Competition = {
      id: "comp-" + Date.now(),
      title: title.trim(),
      season: season.trim(),
      ageCategory,
      format,
      pointSystem,
      tieBreakerOrder,
      maxTeams: Number(maxTeams) || 12,
      enrolledTeamIds: [],
      status: "REGISTRATION_OPEN",
      startDate: startDate || "2026-08-01",
      endDate: endDate || "2026-11-30",
      venue: venue.trim() || "GOR Futsal Nasional",
      description: description.trim(),
      bannerUrl: resolveDirectImageUrl(bannerUrl) || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80",
      competitionLogoUrl: resolveDirectImageUrl(competitionLogoUrl.trim()),
      organizerName: organizerName.trim(),
      organizerLogoUrl: resolveDirectImageUrl(organizerLogoUrl.trim()),
      sponsors: sponsorsList.map(s => ({ ...s, logoUrl: resolveDirectImageUrl(s.logoUrl) })),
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

      <!-- Tie-breaker Rule Selector -->
      <div>
        <label class="font-bold text-teal-200 block mb-1">Prioritas Penentuan Jika Poin Sama (Tie-Breaker) *</label>
        <select 
          bind:value={tieBreakerPreset}
          class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
        >
          <option value="H2H_FIRST">1. Head-to-Head ➔ 2. Selisih Gol ➔ 3. Produktivitas Gol ➔ 4. Fair Play (Standar FIFA/AFC)</option>
          <option value="GD_FIRST">1. Selisih Gol ➔ 2. Produktivitas Gol ➔ 3. Head-to-Head ➔ 4. Fair Play (Standar Klasik)</option>
          <option value="FAIRPLAY_FIRST">1. Head-to-Head ➔ 2. Skor Fair Play ➔ 3. Selisih Gol ➔ 4. Produktivitas Gol</option>
        </select>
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

      <!-- Branding & Logo Kompetisi Section -->
      <div class="border-t border-brand-500/15 pt-3 space-y-3">
        <h3 class="text-xs font-black text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
          <span>🎨</span> Branding Logo, Promotor EO & Sponsor Resmi DSP
        </h3>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="font-bold text-teal-200 block text-xs">Logo Kompetisi (Kanan Atas DSP) *</label>
              <label class="text-[10px] text-amber-300 hover:text-white cursor-pointer underline font-bold">
                📁 Upload PC
                <input type="file" accept="image/*" class="hidden" on:change={(e) => handleFileUpload(e, 'COMP_LOGO')} />
              </label>
            </div>
            <div class="flex items-center space-x-2">
              <input 
                type="text" 
                bind:value={competitionLogoUrl}
                on:blur={() => competitionLogoUrl = resolveDirectImageUrl(competitionLogoUrl)}
                placeholder="https://.../logo.png atau link Google Drive"
                class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white text-[11px] focus:outline-none focus:border-brand-400"
              />
              {#if competitionLogoUrl}
                <img src={resolveDirectImageUrl(competitionLogoUrl)} referrerpolicy="no-referrer" alt="Logo" class="w-8 h-8 rounded-lg object-contain bg-white/10 p-0.5 border border-brand-500/30 shrink-0" />
              {/if}
            </div>
          </div>

          <div>
            <label class="font-bold text-teal-200 block mb-1">Nama Promotor / Event Organizer (EO) *</label>
            <input 
              type="text" 
              bind:value={organizerName}
              placeholder="Contoh: Kreasi Event Paser"
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white text-[11px] focus:outline-none focus:border-brand-400"
            />
          </div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="font-bold text-teal-200 block text-xs">Logo Promotor / EO (URL Gambar)</label>
            <label class="text-[10px] text-amber-300 hover:text-white cursor-pointer underline font-bold">
              📁 Upload PC
              <input type="file" accept="image/*" class="hidden" on:change={(e) => handleFileUpload(e, 'ORG_LOGO')} />
            </label>
          </div>
          <div class="flex items-center space-x-2">
            <input 
              type="text" 
              bind:value={organizerLogoUrl}
              on:blur={() => organizerLogoUrl = resolveDirectImageUrl(organizerLogoUrl)}
              placeholder="https://.../logo-eo.png atau link Google Drive"
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white text-[11px] focus:outline-none focus:border-brand-400"
            />
            {#if organizerLogoUrl}
              <img src={resolveDirectImageUrl(organizerLogoUrl)} referrerpolicy="no-referrer" alt="EO Logo" class="w-8 h-8 rounded-lg object-contain bg-white p-0.5 border border-brand-500/30 shrink-0" />
            {/if}
          </div>
        </div>

        <!-- Sponsor List Manager -->
        <div class="bg-navy-900/60 p-3 rounded-2xl border border-brand-500/20 space-y-2">
          <label class="font-bold text-teal-200 block text-[11px]">Daftar Sponsor Resmi di Footer DSP ({sponsorsList.length} Terdaftar):</label>
          
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {#each sponsorsList as sp}
              <div class="p-2 rounded-xl bg-navy-950/80 border border-brand-500/20 flex items-center justify-between gap-1 text-[10px]">
                <div class="flex items-center space-x-1.5 truncate">
                  <img src={sp.logoUrl} alt={sp.name} class="w-5 h-5 rounded object-contain bg-white p-0.5 shrink-0" />
                  <div class="truncate">
                    <div class="font-bold text-white truncate">{sp.name}</div>
                    <div class="text-[8px] text-teal-300/60">{sp.categoryLabel || sp.category}</div>
                  </div>
                </div>
                <button 
                  type="button" 
                  on:click={() => removeSponsor(sp.id)}
                  class="text-rose-400 hover:text-rose-300 font-bold px-1"
                >✕</button>
              </div>
            {/each}
          </div>

          <!-- Add Sponsor Form -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-brand-500/10">
            <input 
              type="text" 
              bind:value={newSponsorName}
              placeholder="Nama Sponsor (ex: Specs)" 
              class="bg-navy-950 border border-brand-500/20 rounded-lg px-2.5 py-1.5 text-white text-[10px]"
            />
            <input 
              type="url" 
              bind:value={newSponsorLogoUrl}
              placeholder="Logo URL Sponsor" 
              class="bg-navy-950 border border-brand-500/20 rounded-lg px-2.5 py-1.5 text-white text-[10px]"
            />
            <div class="flex space-x-1">
              <select 
                bind:value={newSponsorCategory}
                class="bg-navy-950 border border-brand-500/20 rounded-lg px-2 py-1.5 text-brand-300 font-bold text-[9.5px] flex-1"
              >
                <option value="MAIN">Main Sponsor</option>
                <option value="CO_SPONSOR">Co-Sponsor</option>
                <option value="OFFICIAL_BALL">Official Ball</option>
                <option value="HYDRATION">Hydration</option>
                <option value="VENUE_SUPPORT">Venue</option>
                <option value="MEDIA_PARTNER">Media Partner</option>
                <option value="ORGANIZER">Promotor/EO</option>
              </select>
              <button 
                type="button" 
                on:click={addSponsor}
                class="px-2.5 py-1.5 rounded-lg bg-teal-400 hover:bg-teal-300 text-navy-950 font-bold text-[10px] shrink-0"
              >
                + Tambah
              </button>
            </div>
          </div>
        </div>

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

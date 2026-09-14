<script lang="ts">
  import { updateCompetition, ageCategoriesStore } from "$lib/stores/futsal";
  import type { Competition, CompetitionFormat, PointSystemRule, AgeCategory, SponsorItem } from "$lib/types";
  import { defaultMockSponsors } from "$lib/mock-data";
  import { resolveDirectImageUrl, uploadLogoFile } from "$lib/image-utils";

  export let competition: Competition;
  export let onClose: () => void = () => {};

  let activeTab: "GENERAL" | "BRANDING" | "SPONSORS" = "SPONSORS";

  // General fields initialized from competition
  let title = competition.title || "";
  let season = competition.season || "2026";
  let ageCategory: AgeCategory = competition.ageCategory || "U16";
  let format: CompetitionFormat = competition.format || "LEAGUE_SINGLE_ROUND";
  let pointSystem: PointSystemRule = competition.pointSystem || "AAFI_3_2_1_0";
  let status = competition.status || "REGISTRATION_OPEN";
  let maxTeams = competition.maxTeams || 12;
  let venue = competition.venue || "GOR Sadurengas Paser";
  let startDate = competition.startDate || "2026-08-01";
  let endDate = competition.endDate || "2026-11-30";
  let description = competition.description || "";
  let bannerUrl = competition.bannerUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80";

  // Tie-breaker order preset
  let tieBreakerPreset: "H2H_FIRST" | "GD_FIRST" | "FAIRPLAY_FIRST" = "H2H_FIRST";
  if (competition.tieBreakerOrder) {
    if (competition.tieBreakerOrder[0] === "GD") tieBreakerPreset = "GD_FIRST";
    else if (competition.tieBreakerOrder[1] === "FAIRPLAY") tieBreakerPreset = "FAIRPLAY_FIRST";
    else tieBreakerPreset = "H2H_FIRST";
  }

  // Branding & EO
  const defaultPaserLogo = "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Lambang_Kabupaten_Paser.png/240px-Lambang_Kabupaten_Paser.png";
  const defaultEoLogo = "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=200&auto=format&fit=crop&q=80";

  let competitionLogoUrl = (competition.competitionLogoUrl && competition.competitionLogoUrl !== "competition_logo_url" && (competition.competitionLogoUrl.startsWith("http") || competition.competitionLogoUrl.startsWith("/")))
    ? resolveDirectImageUrl(competition.competitionLogoUrl)
    : defaultPaserLogo;

  let organizerName = (competition.organizerName && competition.organizerName !== "organizer_name")
    ? competition.organizerName
    : "Kreasi Event Paser";

  let organizerLogoUrl = (competition.organizerLogoUrl && competition.organizerLogoUrl !== "organizer_logo_url" && (competition.organizerLogoUrl.startsWith("http") || competition.organizerLogoUrl.startsWith("/")))
    ? resolveDirectImageUrl(competition.organizerLogoUrl)
    : defaultEoLogo;

  // Sponsors list (clone to avoid direct state mutation before save)
  let sponsorsList: SponsorItem[] = competition.sponsors && Array.isArray(competition.sponsors) && competition.sponsors.length > 0 
    ? JSON.parse(JSON.stringify(competition.sponsors))
    : JSON.parse(JSON.stringify(defaultMockSponsors));

  // New sponsor state
  let newSponsorName = "";
  let newSponsorCategory: SponsorItem["category"] = "MAIN";
  let newSponsorLogoUrl = "";

  const categoryLabels: Record<string, string> = {
    MAIN: "Main Sponsor",
    CO_SPONSOR: "Co-Sponsor",
    OFFICIAL_BALL: "Official Ball",
    HYDRATION: "Hydration Partner",
    VENUE_SUPPORT: "Venue Support",
    MEDIA_PARTNER: "Media Partner",
    ORGANIZER: "Promotor / EO",
  };

  const presetTemplates = [
    { name: "Bank Kaltimtara", category: "MAIN" as const, logoUrl: "https://upload.wikimedia.org/wikipedia/commons/4/44/Logo_Bank_Kaltimtara.png" },
    { name: "Specs Indonesia", category: "OFFICIAL_BALL" as const, logoUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Specs_logo.svg/320px-Specs_logo.svg.png" },
    { name: "Hydro Coco", category: "HYDRATION" as const, logoUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Pocari_Sweat_logo.svg/320px-Pocari_Sweat_logo.svg.png" },
    { name: "Disporapar Kab. Paser", category: "VENUE_SUPPORT" as const, logoUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Lambang_Kabupaten_Paser.png/240px-Lambang_Kabupaten_Paser.png" },
    { name: "Paser Media & TV", category: "MEDIA_PARTNER" as const, logoUrl: "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=120&auto=format&fit=crop&q=80" },
    { name: "RSUD Panglima Sebaya", category: "CO_SPONSOR" as const, logoUrl: "https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=120&auto=format&fit=crop&q=80" },
    { name: "Ortuseight", category: "CO_SPONSOR" as const, logoUrl: "https://seeklogo.com/images/O/ortuseight-logo-954316C40C-seeklogo.com.png" },
    { name: "Pocari Sweat", category: "HYDRATION" as const, logoUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Pocari_Sweat_logo.svg/320px-Pocari_Sweat_logo.svg.png" }
  ];

  function applyPreset(preset: typeof presetTemplates[0]) {
    newSponsorName = preset.name;
    newSponsorCategory = preset.category;
    newSponsorLogoUrl = preset.logoUrl;
  }

  function addSponsor() {
    if (!newSponsorName.trim() || !newSponsorLogoUrl.trim()) return;
    sponsorsList = [
      ...sponsorsList,
      {
        id: "sp-" + Date.now(),
        name: newSponsorName.trim(),
        category: newSponsorCategory,
        categoryLabel: categoryLabels[newSponsorCategory] || "Sponsor",
        logoUrl: resolveDirectImageUrl(newSponsorLogoUrl.trim()),
      },
    ];
    newSponsorName = "";
    newSponsorLogoUrl = "";
  }

  function removeSponsor(id: string) {
    sponsorsList = sponsorsList.filter(s => s.id !== id);
  }

  function updateSponsorField(id: string, field: keyof SponsorItem, value: string) {
    sponsorsList = sponsorsList.map(s => {
      if (s.id === id) {
        let finalVal = value;
        if (field === "logoUrl") {
          finalVal = resolveDirectImageUrl(value);
        }
        const updated = { ...s, [field]: finalVal };
        if (field === "category") {
          updated.categoryLabel = categoryLabels[value] || "Sponsor";
        }
        return updated;
      }
      return s;
    });
  }

  let isSubmitting = false;
  let isUploading = false;
  let saveSuccessMessage = "";

  function handleImgError(e: Event) {
    const el = e.currentTarget as HTMLImageElement;
    if (el) el.style.display = "none";
  }

  // Direct File Upload Handlers
  async function handleFileUpload(e: Event, targetType: "COMP_LOGO" | "ORG_LOGO" | "NEW_SPONSOR" | "BANNER" | string) {
    const input = e.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];

    try {
      isUploading = true;
      const uploadedUrl = await uploadLogoFile(file);
      if (targetType === "COMP_LOGO") {
        competitionLogoUrl = uploadedUrl;
      } else if (targetType === "ORG_LOGO") {
        organizerLogoUrl = uploadedUrl;
      } else if (targetType === "NEW_SPONSOR") {
        newSponsorLogoUrl = uploadedUrl;
      } else if (targetType === "BANNER") {
        bannerUrl = uploadedUrl;
      } else {
        // Target is existing sponsor ID
        updateSponsorField(targetType, "logoUrl", uploadedUrl);
      }
    } catch (err: any) {
      alert("Gagal mengunggah file: " + (err?.message || "Kesalahan server"));
    } finally {
      isUploading = false;
      input.value = "";
    }
  }

  async function handleUpdate() {
    if (!title.trim() || isSubmitting) return;

    isSubmitting = true;

    const tieBreakerOrder =
      tieBreakerPreset === "H2H_FIRST"
        ? ["H2H", "GD", "GF", "FAIRPLAY"]
        : tieBreakerPreset === "GD_FIRST"
        ? ["GD", "GF", "H2H", "FAIRPLAY"]
        : ["H2H", "FAIRPLAY", "GD", "GF"];

    const updates: Partial<Competition> = {
      title: title.trim(),
      season: season.trim(),
      ageCategory,
      format,
      pointSystem,
      status,
      tieBreakerOrder,
      maxTeams: Number(maxTeams) || 12,
      startDate: startDate || "2026-08-01",
      endDate: endDate || "2026-11-30",
      venue: venue.trim() || "GOR Futsal Nasional",
      description: description.trim(),
      bannerUrl: resolveDirectImageUrl(bannerUrl.trim()) || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80",
      competitionLogoUrl: resolveDirectImageUrl(competitionLogoUrl.trim()),
      organizerName: organizerName.trim(),
      organizerLogoUrl: resolveDirectImageUrl(organizerLogoUrl.trim()),
      sponsors: sponsorsList.map(s => ({ ...s, logoUrl: resolveDirectImageUrl(s.logoUrl) })),
    };

    updateCompetition(competition.id, updates);
    isSubmitting = false;
    saveSuccessMessage = "Data kompetisi & sponsor berhasil disimpan!";
    
    setTimeout(() => {
      onClose();
    }, 600);
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
  <div class="glass-panel max-w-3xl w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-center pb-4 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-xl text-amber-300">
          ✏️
        </div>
        <div>
          <h2 class="text-base font-bold text-white font-heading">Edit Kompetisi & Sponsor Resmi</h2>
          <p class="text-xs text-teal-200/60">Perbarui informasi turnamen, logo branding, EO pelaksana, dan sponsor di tengah jalan</p>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold p-1 text-lg">✕</button>
    </div>

    <!-- Navigation Tabs -->
    <div class="flex space-x-1 p-1 rounded-2xl bg-navy-900 border border-brand-500/20 text-xs font-bold">
      <button 
        type="button" 
        on:click={() => activeTab = 'SPONSORS'}
        class="flex-1 py-2 px-3 rounded-xl transition flex items-center justify-center space-x-2 {activeTab === 'SPONSORS' ? 'bg-brand-500 text-navy-950 shadow-md font-black' : 'text-teal-200/80 hover:text-white hover:bg-navy-800'}"
      >
        <span>🤝</span>
        <span>Sponsor & Media ({sponsorsList.length})</span>
      </button>

      <button 
        type="button" 
        on:click={() => activeTab = 'BRANDING'}
        class="flex-1 py-2 px-3 rounded-xl transition flex items-center justify-center space-x-2 {activeTab === 'BRANDING' ? 'bg-brand-500 text-navy-950 shadow-md font-black' : 'text-teal-200/80 hover:text-white hover:bg-navy-800'}"
      >
        <span>🎨</span>
        <span>Logo Turnamen & EO</span>
      </button>

      <button 
        type="button" 
        on:click={() => activeTab = 'GENERAL'}
        class="flex-1 py-2 px-3 rounded-xl transition flex items-center justify-center space-x-2 {activeTab === 'GENERAL' ? 'bg-brand-500 text-navy-950 shadow-md font-black' : 'text-teal-200/80 hover:text-white hover:bg-navy-800'}"
      >
        <span>⚙️</span>
        <span>Aturan & Info Dasar</span>
      </button>
    </div>

    {#if isUploading}
      <div class="p-2.5 rounded-xl bg-brand-500/20 border border-brand-400/40 text-brand-300 text-xs font-bold flex items-center justify-center space-x-2 animate-pulse">
        <span>⏳</span>
        <span>Sedang mengunggah berkas logo dari komputer...</span>
      </div>
    {/if}

    <form on:submit|preventDefault={handleUpdate} class="space-y-4 text-xs">
      
      <!-- TAB 1: SPONSORS MANAGEMENT -->
      {#if activeTab === 'SPONSORS'}
        <div class="space-y-4">
          <div class="p-3 rounded-2xl bg-brand-500/10 border border-brand-400/25 flex items-start gap-3">
            <span class="text-xl">💡</span>
            <div class="text-[11px] text-teal-100">
              <span class="font-bold text-white">Kelola Sponsor Masuk / Perubahan Sponsor:</span>
              <p class="text-teal-200/80 mt-0.5">Sponsor yang ditambahkan atau diubah di sini akan otomatis tampil di baris sponsor bagian bawah form cetak <strong>DSP (Daftar Susunan Pemain)</strong> dan <strong>Official Match Sheet</strong>.</p>
            </div>
          </div>

          <!-- Quick Sponsor Presets -->
          <div class="space-y-1.5">
            <div class="text-[10px] font-bold text-teal-300 uppercase tracking-wider">⚡ Template Cepat Sponsor:</div>
            <div class="flex flex-wrap gap-1.5">
              {#each presetTemplates as preset}
                <button
                  type="button"
                  on:click={() => applyPreset(preset)}
                  class="px-2.5 py-1 rounded-lg bg-navy-900 hover:bg-navy-800 border border-brand-500/20 text-teal-200 text-[10px] font-medium flex items-center space-x-1.5 transition"
                >
                  <span>+</span>
                  <span>{preset.name}</span>
                  <span class="text-[8px] text-brand-300/70 font-mono">({preset.category})</span>
                </button>
              {/each}
            </div>
          </div>

          <!-- Add Sponsor Form Card -->
          <div class="p-3.5 rounded-2xl bg-navy-900 border border-brand-500/30 space-y-3">
            <div class="font-bold text-teal-200 text-xs flex items-center justify-between">
              <span>➕ Tambah Sponsor Baru ke Turnamen:</span>
              {#if newSponsorLogoUrl}
                <img src={resolveDirectImageUrl(newSponsorLogoUrl)} referrerpolicy="no-referrer" alt="Preview" class="w-6 h-6 object-contain bg-white rounded p-0.5 border border-brand-400/40" />
              {/if}
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div class="sm:col-span-4">
                <label class="block text-[10px] text-teal-300/80 font-bold mb-1">Nama Sponsor / Brand</label>
                <input 
                  type="text" 
                  bind:value={newSponsorName}
                  placeholder="Contoh: Bank Kaltimtara" 
                  class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
                />
              </div>

              <div class="sm:col-span-3">
                <label class="block text-[10px] text-teal-300/80 font-bold mb-1">Kategori Sponsor</label>
                <select 
                  bind:value={newSponsorCategory}
                  class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-2.5 py-2 text-brand-300 font-bold text-xs focus:outline-none focus:border-brand-400"
                >
                  <option value="MAIN">Main Sponsor</option>
                  <option value="CO_SPONSOR">Co-Sponsor</option>
                  <option value="OFFICIAL_BALL">Official Ball</option>
                  <option value="HYDRATION">Hydration</option>
                  <option value="VENUE_SUPPORT">Venue Support</option>
                  <option value="MEDIA_PARTNER">Media Partner</option>
                  <option value="ORGANIZER">Promotor / EO</option>
                </select>
              </div>

              <div class="sm:col-span-3">
                <div class="flex items-center justify-between mb-1">
                  <label class="text-[10px] text-teal-300/80 font-bold">Logo URL / Unggah</label>
                  <label class="text-[9px] text-amber-300 hover:text-white cursor-pointer underline font-bold">
                    📁 Dari PC
                    <input type="file" accept="image/*" class="hidden" on:change={(e) => handleFileUpload(e, 'NEW_SPONSOR')} />
                  </label>
                </div>
                <input 
                  type="text" 
                  bind:value={newSponsorLogoUrl}
                  on:blur={() => newSponsorLogoUrl = resolveDirectImageUrl(newSponsorLogoUrl)}
                  placeholder="URL / Google Drive Link" 
                  class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
                />
              </div>

              <div class="sm:col-span-2 flex items-end">
                <button 
                  type="button" 
                  on:click={addSponsor}
                  class="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-teal-400 to-brand-400 hover:from-teal-300 hover:to-brand-300 text-navy-950 font-black text-xs transition shadow-md flex items-center justify-center space-x-1"
                >
                  <span>✓ Tambah</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Existing Sponsors List & Inline Editing -->
          <div class="space-y-2">
            <div class="flex items-center justify-between text-xs font-bold text-teal-200">
              <span>Daftar Sponsor Aktif ({sponsorsList.length} Sponsor):</span>
              <span class="text-[10px] text-teal-300/60">Tersusun otomatis di footer DSP</span>
            </div>

            {#if sponsorsList.length === 0}
              <div class="p-6 rounded-2xl bg-navy-900/60 border border-dashed border-brand-500/20 text-center text-teal-300/60">
                Belum ada sponsor resmi yang terpasang untuk turnamen ini. Tambahkan sponsor melalui form di atas.
              </div>
            {:else}
              <div class="space-y-2.5 max-h-[320px] overflow-y-auto custom-scrollbar pr-1">
                {#each sponsorsList as sp, idx (sp.id)}
                  <div class="p-3 rounded-2xl bg-navy-900/80 border border-brand-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:border-brand-400/40 transition">
                    
                    <div class="flex items-center space-x-3 w-full sm:w-auto">
                      <div class="w-7 h-7 rounded-xl bg-navy-950 border border-brand-500/30 flex items-center justify-center font-mono font-bold text-brand-300 text-xs shrink-0">
                        {idx + 1}
                      </div>

                      <div class="w-10 h-10 rounded-xl bg-white p-1 border border-slate-300 flex items-center justify-center shrink-0">
                        <img 
                          src={resolveDirectImageUrl(sp.logoUrl)} 
                          referrerpolicy="no-referrer"
                          alt={sp.name} 
                          class="w-full h-full object-contain" 
                        />
                      </div>

                      <div class="flex-1 sm:w-44">
                        <input 
                          type="text" 
                          value={sp.name} 
                          on:input={(e) => updateSponsorField(sp.id, 'name', e.currentTarget.value)}
                          class="w-full bg-navy-950/80 border border-brand-500/20 rounded-lg px-2.5 py-1 text-white font-bold text-xs focus:outline-none focus:border-brand-400"
                        />
                        <div class="text-[9px] text-teal-300/70 font-mono mt-0.5">ID: {sp.id}</div>
                      </div>
                    </div>

                    <div class="flex items-center space-x-2 w-full sm:w-auto flex-1">
                      <select 
                        value={sp.category}
                        on:change={(e) => updateSponsorField(sp.id, 'category', e.currentTarget.value)}
                        class="bg-navy-950 border border-brand-500/20 rounded-lg px-2 py-1 text-brand-300 font-bold text-[10px] focus:outline-none focus:border-brand-400"
                      >
                        <option value="MAIN">Main Sponsor</option>
                        <option value="CO_SPONSOR">Co-Sponsor</option>
                        <option value="OFFICIAL_BALL">Official Ball</option>
                        <option value="HYDRATION">Hydration</option>
                        <option value="VENUE_SUPPORT">Venue</option>
                        <option value="MEDIA_PARTNER">Media Partner</option>
                        <option value="ORGANIZER">Promotor/EO</option>
                      </select>

                      <div class="flex items-center space-x-1 flex-1">
                        <input 
                          type="text" 
                          value={sp.logoUrl} 
                          on:change={(e) => updateSponsorField(sp.id, 'logoUrl', e.currentTarget.value)}
                          placeholder="Logo URL / Google Drive" 
                          class="w-full bg-navy-950/80 border border-brand-500/20 rounded-lg px-2 py-1 text-teal-100 text-[10px] focus:outline-none focus:border-brand-400 truncate"
                        />
                        <label class="px-2 py-1 bg-navy-950 hover:bg-brand-500/20 border border-brand-500/30 text-amber-300 hover:text-white rounded-lg text-[10px] font-bold cursor-pointer shrink-0 transition" title="Upload Logo dari File Komputer">
                          📁
                          <input type="file" accept="image/*" class="hidden" on:change={(e) => handleFileUpload(e, sp.id)} />
                        </label>
                      </div>

                      <button 
                        type="button" 
                        on:click={() => removeSponsor(sp.id)}
                        class="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-400/30 font-bold text-xs shrink-0 transition"
                        title="Hapus Sponsor"
                      >
                        🗑️
                      </button>
                    </div>

                  </div>
                {/each}
              </div>
            {/if}
          </div>

        </div>
      {/if}

      <!-- TAB 2: BRANDING & ORGANIZER -->
      {#if activeTab === 'BRANDING'}
        <div class="space-y-4">
          
          <!-- Logo Turnamen -->
          <div class="p-4 rounded-2xl bg-navy-900 border border-brand-500/20 space-y-3">
            <h3 class="text-xs font-black text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
              <span>🏆</span> Logo Resmi Kompetisi (Kanan Atas DSP & Match Sheet)
            </h3>
            
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div class="sm:col-span-9 space-y-1.5">
                <div class="flex items-center justify-between">
                  <label class="text-[11px] text-teal-200 font-bold">Logo URL atau Link Google Drive / Cloud</label>
                  <label class="px-2.5 py-1 bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 hover:text-white border border-brand-400/40 rounded-xl text-[10px] font-bold cursor-pointer transition flex items-center space-x-1 shadow-xs">
                    <span>📁 Upload Gambar dari PC</span>
                    <input type="file" accept="image/*" class="hidden" on:change={(e) => handleFileUpload(e, 'COMP_LOGO')} />
                  </label>
                </div>

                <input 
                  type="text" 
                  bind:value={competitionLogoUrl}
                  on:blur={() => competitionLogoUrl = resolveDirectImageUrl(competitionLogoUrl)}
                  placeholder="https://.../logo.png atau link Google Drive"
                  class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
                />
                <p class="text-[10px] text-teal-300/60">💡 Mendukung upload file langsung dari PC, link Google Drive, Dropbox, atau URL gambar langsung (PNG/SVG/WebP).</p>
              </div>

              <div class="sm:col-span-3 flex flex-col items-center justify-center p-2 rounded-xl bg-navy-950 border border-brand-500/20 min-h-[90px]">
                <span class="text-[9px] text-teal-300/60 mb-1 font-bold">Preview Logo:</span>
                {#if competitionLogoUrl}
                  <img 
                    src={resolveDirectImageUrl(competitionLogoUrl)} 
                    referrerpolicy="no-referrer"
                    alt="Logo Kompetisi" 
                    class="w-16 h-16 object-contain bg-white/10 rounded-lg p-1 border border-brand-400/30" 
                    on:error={handleImgError}
                  />
                {:else}
                  <div class="w-16 h-16 rounded-lg bg-navy-900 border border-dashed border-teal-500/20 flex items-center justify-center text-xs text-teal-300/40">No Logo</div>
                {/if}
              </div>
            </div>
          </div>

          <!-- EO Pelaksana -->
          <div class="p-4 rounded-2xl bg-navy-900 border border-brand-500/20 space-y-3">
            <h3 class="text-xs font-black text-teal-300 uppercase tracking-wider flex items-center gap-1.5">
              <span>🎪</span> Promotor & Event Organizer (EO) Pelaksana
            </h3>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] text-teal-200 font-bold mb-1">Nama Promotor / EO *</label>
                <input 
                  type="text" 
                  bind:value={organizerName}
                  placeholder="Contoh: Kreasi Event Paser"
                  class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
                />
              </div>

              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="text-[11px] text-teal-200 font-bold">Logo URL Promotor / EO</label>
                  <label class="text-[9px] text-amber-300 hover:text-white cursor-pointer underline font-bold">
                    📁 Upload dari PC
                    <input type="file" accept="image/*" class="hidden" on:change={(e) => handleFileUpload(e, 'ORG_LOGO')} />
                  </label>
                </div>

                <div class="flex items-center space-x-2">
                  <input 
                    type="text" 
                    bind:value={organizerLogoUrl}
                    on:blur={() => organizerLogoUrl = resolveDirectImageUrl(organizerLogoUrl)}
                    placeholder="URL gambar / Link Google Drive"
                    class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
                  />
                  {#if organizerLogoUrl}
                    <img 
                      src={resolveDirectImageUrl(organizerLogoUrl)} 
                      referrerpolicy="no-referrer"
                      alt="EO Logo" 
                      class="w-9 h-9 rounded-lg object-contain bg-white p-0.5 border border-brand-500/30 shrink-0" 
                      on:error={handleImgError}
                    />
                  {/if}
                </div>
              </div>
            </div>
          </div>

          <!-- Banner Sampul -->
          <div class="p-4 rounded-2xl bg-navy-900 border border-brand-500/20 space-y-2">
            <div class="flex items-center justify-between">
              <label class="text-[11px] text-teal-200 font-bold">Banner Sampul Turnamen (URL Gambar)</label>
              <label class="text-[9px] text-amber-300 hover:text-white cursor-pointer underline font-bold">
                📁 Upload Banner
                <input type="file" accept="image/*" class="hidden" on:change={(e) => handleFileUpload(e, 'BANNER')} />
              </label>
            </div>

            <div class="flex items-center space-x-3">
              <input 
                type="text" 
                bind:value={bannerUrl}
                on:blur={() => bannerUrl = resolveDirectImageUrl(bannerUrl)}
                placeholder="https://images.unsplash.com/..."
                class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
              />
              {#if bannerUrl}
                <img 
                  src={resolveDirectImageUrl(bannerUrl)} 
                  referrerpolicy="no-referrer"
                  alt="Banner" 
                  class="w-16 h-10 rounded-lg object-cover border border-brand-500/30 shrink-0" 
                />
              {/if}
            </div>
          </div>

        </div>
      {/if}

      <!-- TAB 3: GENERAL & RULES -->
      {#if activeTab === 'GENERAL'}
        <div class="space-y-3">
          <div>
            <label class="font-bold text-teal-200 block mb-1">Nama Kompetisi / Turnamen *</label>
            <input 
              type="text" 
              bind:value={title} 
              required 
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
                class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
              />
            </div>

            <div>
              <label class="font-bold text-teal-200 block mb-1">Status Kompetisi *</label>
              <select 
                bind:value={status}
                class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
              >
                <option value="REGISTRATION_OPEN">Buka Pendaftaran</option>
                <option value="ONGOING">Sedang Berlangsung (Aktif)</option>
                <option value="DRAFT">Draft Panitia</option>
                <option value="COMPLETED">Selesai (Arsip)</option>
              </select>
            </div>

            <div>
              <label class="font-bold text-teal-200 block mb-1">Kelompok Usia *</label>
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
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="font-bold text-teal-200 block mb-1">Format Pertandingan *</label>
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

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="font-bold text-teal-200 block mb-1">Prioritas Tie-Breaker *</label>
              <select 
                bind:value={tieBreakerPreset}
                class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
              >
                <option value="H2H_FIRST">1. Head-to-Head ➔ 2. Selisih Gol ➔ 3. Produktivitas Gol ➔ 4. Fair Play</option>
                <option value="GD_FIRST">1. Selisih Gol ➔ 2. Produktivitas Gol ➔ 3. Head-to-Head ➔ 4. Fair Play</option>
                <option value="FAIRPLAY_FIRST">1. Head-to-Head ➔ 2. Fair Play ➔ 3. Selisih Gol ➔ 4. Produktivitas Gol</option>
              </select>
            </div>

            <div>
              <label class="font-bold text-teal-200 block mb-1">Kuota Maksimal Tim Peserta</label>
              <input 
                type="number" 
                bind:value={maxTeams} 
                min="2" 
                max="64"
                class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white font-mono font-bold focus:outline-none focus:border-brand-400"
              />
            </div>
          </div>

          <div>
            <label class="font-bold text-teal-200 block mb-1">Venue / Lokasi GOR Utama</label>
            <input 
              type="text" 
              bind:value={venue} 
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
            <label class="font-bold text-teal-200 block mb-1">Deskripsi & Catatan Tambahan</label>
            <textarea 
              bind:value={description}
              rows="2"
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
            ></textarea>
          </div>
        </div>
      {/if}

      <!-- Action Buttons & Feedback -->
      {#if saveSuccessMessage}
        <div class="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold text-center text-xs animate-bounce">
          ✓ {saveSuccessMessage}
        </div>
      {/if}

      <div class="flex items-center justify-between pt-4 border-t border-brand-500/15">
        <div class="text-[11px] text-teal-300/70">
          ID Kompetisi: <span class="font-mono text-white">{competition.id}</span>
        </div>

        <div class="flex space-x-2">
          <button 
            type="button" 
            on:click={onClose}
            class="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 text-xs font-bold transition"
          >
            Tutup
          </button>

          <button 
            type="submit" 
            disabled={isSubmitting || isUploading}
            class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-brand-400 to-teal-300 hover:from-amber-300 hover:to-teal-200 text-navy-950 font-black text-xs shadow-lg shadow-amber-400/25 transition flex items-center space-x-1.5"
          >
            <span>{isSubmitting ? 'Menyimpan...' : '💾 Simpan Perubahan & Sponsor'}</span>
          </button>
        </div>
      </div>

    </form>

  </div>
</div>

<script lang="ts">
  import { API_BASE, apiFetch } from "$lib/api";
  export let currentLogo = "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";
  export let title = "Ubah Logo Klub / Akademi";
  export let subtitle = "Upload file logo (PNG, JPG, SVG) atau pilih dari galeri preset lambang klub";
  export let onSave: (newLogoUrl: string) => void;
  export let onClose: () => void;

  let selectedUrl = currentLogo;
  let customUrlInput = "";
  let isUploading = false;
  let uploadError = "";
  let activeTab: "upload" | "url" | "presets" = "upload";

  const presetLogos = [
    { name: "Garuda Shield (Merah Emas)", url: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=200&auto=format&fit=crop&q=80" },
    { name: "Black Steel Panther", url: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=200&auto=format&fit=crop&q=80" },
    { name: "Bintang Timur Navy", url: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=200&auto=format&fit=crop&q=80" },
    { name: "Cosmo Junior Green", url: "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=200&auto=format&fit=crop&q=80" },
    { name: "Fafage Banua Yellow", url: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=200&auto=format&fit=crop&q=80" },
    { name: "Kancil WHW Orange", url: "https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=200&auto=format&fit=crop&q=80" },
    { name: "Pendekar United Crest", url: "https://images.unsplash.com/photo-1560272564-c83b66b1ad12?w=200&auto=format&fit=crop&q=80" },
    { name: "Halus FC Crimson", url: "https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?w=200&auto=format&fit=crop&q=80" },
  ];

  async function handleFileUpload(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    isUploading = true;
    uploadError = "";

    // Step 1: Instant local Base64 preview
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        selectedUrl = e.target.result as string;
      }
    };
    reader.readAsDataURL(file);

    // Step 2: Upload to backend API
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await apiFetch(`${API_BASE}/uploads/logo`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success && data.fileUrl) {
        selectedUrl = data.fileUrl;
      }
    } catch (err) {
      console.warn("Backend upload fallback to data URL", err);
    } finally {
      isUploading = false;
    }
  }

  function handleApplyUrl() {
    if (customUrlInput.trim()) {
      selectedUrl = customUrlInput.trim();
    }
  }

  function handleConfirm() {
    onSave(selectedUrl);
    onClose();
  }
</script>

<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-md">
  <div class="glass-panel p-6 sm:p-7 rounded-3xl border border-brand-500/30 max-w-lg w-full space-y-5 shadow-2xl relative text-left">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-start pb-3 border-b border-brand-500/15">
      <div>
        <h3 class="text-base sm:text-lg font-bold text-white font-heading">{title}</h3>
        <p class="text-xs text-teal-200/60 mt-0.5">{subtitle}</p>
      </div>
      <button 
        on:click={onClose} 
        class="w-7 h-7 rounded-lg bg-navy-900 border border-brand-500/20 text-teal-200/70 hover:text-white flex items-center justify-center transition"
      >
        ✕
      </button>
    </div>

    <!-- Preview & Current Logo Status -->
    <div class="flex items-center space-x-4 p-3.5 rounded-2xl bg-navy-900/90 border border-brand-500/20">
      <div class="relative group">
        <img 
          src={selectedUrl} 
          alt="Preview Logo" 
          class="w-16 h-16 rounded-2xl object-cover border-2 border-brand-400 shadow-md bg-navy-950" 
          on:error={(e) => {
            const target = e.currentTarget;
            if (target instanceof HTMLImageElement) {
              target.src = "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";
            }
          }}
        />
        {#if isUploading}
          <div class="absolute inset-0 bg-navy-950/70 rounded-2xl flex items-center justify-center">
            <div class="w-5 h-5 border-2 border-brand-400 border-t-transparent rounded-full animate-spin"></div>
          </div>
        {/if}
      </div>

      <div class="flex-1 min-w-0">
        <span class="text-[10px] font-bold uppercase tracking-wider text-brand-400 block">Preview Lambang Terpilih</span>
        <p class="text-xs text-white font-semibold truncate">{selectedUrl.startsWith("data:") ? "Berkas Gambar Lokal (Siap Disimpan)" : selectedUrl}</p>
        <p class="text-[11px] text-teal-200/50 mt-0.5">Format rekomendasi: PNG / SVG transparan, rasio 1:1</p>
      </div>
    </div>

    <!-- Navigation Tabs -->
    <div class="flex border-b border-brand-500/20 text-xs">
      <button 
        type="button"
        on:click={() => activeTab = "upload"}
        class="pb-2 px-3 font-bold transition border-b-2 {activeTab === 'upload' ? 'border-brand-400 text-brand-300' : 'border-transparent text-teal-200/60 hover:text-teal-200'}"
      >
        📁 Upload File
      </button>
      <button 
        type="button"
        on:click={() => activeTab = "presets"}
        class="pb-2 px-3 font-bold transition border-b-2 {activeTab === 'presets' ? 'border-brand-400 text-brand-300' : 'border-transparent text-teal-200/60 hover:text-teal-200'}"
      >
        🛡️ Pilihan Lambang Preset
      </button>
      <button 
        type="button"
        on:click={() => activeTab = "url"}
        class="pb-2 px-3 font-bold transition border-b-2 {activeTab === 'url' ? 'border-brand-400 text-brand-300' : 'border-transparent text-teal-200/60 hover:text-teal-200'}"
      >
        🔗 Masukkan URL
      </button>
    </div>

    <!-- Tab Content 1: Upload File -->
    {#if activeTab === "upload"}
      <div class="space-y-3">
        <label class="flex flex-col items-center justify-center p-6 border-2 border-dashed border-brand-500/30 hover:border-brand-400/60 rounded-2xl bg-navy-900/40 hover:bg-navy-900/70 transition cursor-pointer group">
          <div class="w-12 h-12 rounded-xl bg-brand-500/15 flex items-center justify-center text-brand-300 text-2xl group-hover:scale-110 transition">
            📤
          </div>
          <span class="mt-2 text-xs font-bold text-white">Klik untuk memilih file logo tim</span>
          <span class="text-[10px] text-teal-200/60">Mendukung file PNG, JPG, JPEG, SVG, WebP (Maks 5MB)</span>
          <input 
            type="file" 
            accept="image/png, image/jpeg, image/jpg, image/svg+xml, image/webp" 
            class="hidden" 
            on:change={handleFileUpload} 
          />
        </label>
        {#if uploadError}
          <p class="text-xs text-rose-400 font-semibold">{uploadError}</p>
        {/if}
      </div>
    {/if}

    <!-- Tab Content 2: Preset Badges -->
    {#if activeTab === "presets"}
      <div class="space-y-2">
        <p class="text-[11px] text-teal-200/70">Klik salah satu lambang preset di bawah untuk menerapkan logo:</p>
        <div class="grid grid-cols-4 gap-2.5 max-h-48 overflow-y-auto pr-1">
          {#each presetLogos as preset}
            <button 
              type="button"
              on:click={() => selectedUrl = preset.url}
              class="flex flex-col items-center p-2 rounded-xl border transition {selectedUrl === preset.url ? 'border-brand-400 bg-brand-500/20 ring-2 ring-brand-400/40' : 'border-brand-500/15 bg-navy-900 hover:border-brand-500/40'}"
            >
              <img src={preset.url} alt={preset.name} class="w-10 h-10 rounded-xl object-cover mb-1 border border-brand-500/20" />
              <span class="text-[9px] text-center font-bold text-teal-100 line-clamp-1">{preset.name}</span>
            </button>
          {/each}
        </div>
      </div>
    {/if}

    <!-- Tab Content 3: URL Direct Input -->
    {#if activeTab === "url"}
      <div class="space-y-2">
        <label class="block text-xs font-semibold text-teal-200">Tautan Gambar / Web URL:</label>
        <div class="flex space-x-2">
          <input 
            type="url" 
            bind:value={customUrlInput} 
            placeholder="https://contoh.com/logo-klub.png" 
            class="flex-1 bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-400"
          />
          <button 
            type="button" 
            on:click={handleApplyUrl} 
            class="px-3.5 py-2 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 font-bold text-xs border border-brand-500/30 transition"
          >
            Terapkan
          </button>
        </div>
        <p class="text-[10px] text-teal-200/50">Pastikan URL gambar dapat diakses secara publik (HTTPS).</p>
      </div>
    {/if}

    <!-- Action Buttons -->
    <div class="pt-3 border-t border-brand-500/15 flex space-x-3">
      <button 
        type="button" 
        on:click={onClose} 
        class="w-1/2 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 font-bold text-xs border border-brand-500/20 transition"
      >
        Batal
      </button>
      <button 
        type="button" 
        on:click={handleConfirm} 
        disabled={isUploading}
        class="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition disabled:opacity-50 flex items-center justify-center space-x-1"
      >
        <span>✓ Simpan Logo</span>
      </button>
    </div>

  </div>
</div>

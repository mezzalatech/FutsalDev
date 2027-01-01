<script lang="ts">
  import { API_BASE, apiFetch } from "$lib/api";
  import { articlesStore } from "$lib/stores/futsal";
  import type { Article } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  let showCreateModal = false;
  let previewArticle: Article | null = null;
  let activeCategoryFilter = "ALL";

  // Form Fields
  let title = "";
  let category: "BERITA" | "PENGUMUMAN" | "GALERI" | "EDUKASI" = "BERITA";
  let summary = "";
  let content = "";
  let authorName = "Sekretariat AAFI Nasional";
  let coverImageUrl = "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&auto=format&fit=crop&q=80";
  let isPublished = true;
  let errorMessage = "";

  const presetCovers = [
    { label: "Turnamen & Match", url: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&auto=format&fit=crop&q=80" },
    { label: "Trofi Juara", url: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=800&auto=format&fit=crop&q=80" },
    { label: "Latihan Akademi", url: "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=800&auto=format&fit=crop&q=80" },
    { label: "Arena GOR", url: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800&auto=format&fit=crop&q=80" },
  ];

  $: filteredArticles = activeCategoryFilter === "ALL"
    ? $articlesStore
    : $articlesStore.filter(a => a.category === activeCategoryFilter);

  async function handlePublishArticle() {
    if (!title.trim() || !summary.trim() || !content.trim()) {
      errorMessage = "Judul, ringkasan, dan isi berita wajib diisi!";
      return;
    }

    const newArticleObj: Article = {
      id: "art-" + Date.now(),
      title,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString().slice(-4),
      summary,
      content,
      coverImageUrl,
      category,
      authorName: authorName || "Sekretariat AAFI",
      publishedAt: new Date().toISOString(),
      isPublished,
      createdAt: new Date().toISOString(),
    };

    // 1. Update Frontend Store
    articlesStore.update(list => [newArticleObj, ...list]);

    // 2. Persist to Backend API
    try {
      await apiFetch(`${API_BASE}/articles`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          summary,
          content,
          coverImageUrl,
          category,
          authorName: newArticleObj.authorName,
          isPublished,
        }),
      });
    } catch (err) {
      console.warn("Offline fallback mode:", err);
    }

    // Reset Form
    showCreateModal = false;
    title = "";
    summary = "";
    content = "";
    errorMessage = "";
  }

  function togglePublish(id: string) {
    articlesStore.update(list => list.map(a => {
      if (a.id === id) {
        const nextState = !a.isPublished;
        apiFetch(`${API_BASE}/articles/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isPublished: nextState }),
        }).catch(() => {});
        return { ...a, isPublished: nextState };
      }
      return a;
    }));
  }

  function deleteArticle(id: string) {
    if (confirm("Apakah Anda yakin ingin menghapus artikel ini?")) {
      articlesStore.update(list => list.filter(a => a.id !== id));
      apiFetch(`${API_BASE}/articles/${id}`, { method: "DELETE" }).catch(() => {});
    }
  }
</script>

<svelte:head>
  <title>CMS Berita & Pengumuman | AAFI Superadmin</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header Bar -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <h2 class="text-xl font-bold text-white font-heading">CMS Berita, Regulasi & Pengumuman</h2>
      <p class="text-xs text-teal-200/60">Publikasikan rilis pers liga, artikel edukasi futsal, dan keputusan resmi asosiasi</p>
    </div>
    <button 
      on:click={() => showCreateModal = true}
      class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 hover:to-brand-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
    >
      <span>✍️ Tulis & Posting Berita Baru</span>
    </button>
  </div>

  <!-- Category Filter Tabs -->
  <div class="flex items-center space-x-2 overflow-x-auto pb-2">
    <button 
      on:click={() => activeCategoryFilter = "ALL"}
      class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition {activeCategoryFilter === 'ALL' ? 'bg-brand-500 text-navy-950 shadow-md shadow-brand-500/20' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
    >
      Semua ({$articlesStore.length})
    </button>
    <button 
      on:click={() => activeCategoryFilter = "BERITA"}
      class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition {activeCategoryFilter === 'BERITA' ? 'bg-brand-500 text-navy-950 shadow-md shadow-brand-500/20' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
    >
      📰 Berita Kompetisi
    </button>
    <button 
      on:click={() => activeCategoryFilter = "PENGUMUMAN"}
      class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition {activeCategoryFilter === 'PENGUMUMAN' ? 'bg-brand-500 text-navy-950 shadow-md shadow-brand-500/20' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
    >
      📢 Pengumuman Resmi
    </button>
    <button 
      on:click={() => activeCategoryFilter = "EDUKASI"}
      class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition {activeCategoryFilter === 'EDUKASI' ? 'bg-brand-500 text-navy-950 shadow-md shadow-brand-500/20' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
    >
      📚 Edukasi & Regulasi
    </button>
    <button 
      on:click={() => activeCategoryFilter = "GALERI"}
      class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition {activeCategoryFilter === 'GALERI' ? 'bg-brand-500 text-navy-950 shadow-md shadow-brand-500/20' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
    >
      📸 Galeri & Foto
    </button>
  </div>

  <!-- Articles Grid -->
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {#each filteredArticles as item}
      <div class="glass-panel rounded-3xl border border-brand-500/20 overflow-hidden flex flex-col justify-between shadow-xl hover:border-brand-400/40 transition">
        <div>
          <!-- Thumbnail -->
          <div class="relative h-44 bg-navy-900 overflow-hidden">
            <img 
              src={item.coverImageUrl || "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&auto=format&fit=crop&q=80"} 
              alt={item.title} 
              class="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-transparent"></div>
            
            <div class="absolute top-3 left-3">
              <span class="px-2.5 py-1 rounded-lg bg-navy-950/80 backdrop-blur-md border border-brand-500/30 text-[10px] font-black text-brand-300 uppercase">
                {item.category || "BERITA"}
              </span>
            </div>

            <div class="absolute top-3 right-3">
              <span class="px-2 py-0.5 rounded-md text-[10px] font-bold {item.isPublished !== false ? 'bg-emerald-500/90 text-navy-950 font-black' : 'bg-amber-500/90 text-navy-950 font-black'}">
                {item.isPublished !== false ? '✓ Terbit' : 'Draft'}
              </span>
            </div>
          </div>

          <!-- Content Info -->
          <div class="p-5 space-y-2.5">
            <div class="text-[11px] text-teal-300/60 flex items-center space-x-2">
              <span>✍️ {item.authorName || 'Redaksi AAFI'}</span>
              <span>•</span>
              <span>📅 {new Date(item.createdAt || Date.now()).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            </div>

            <h3 class="font-bold text-white text-base leading-snug line-clamp-2 font-heading">
              {item.title}
            </h3>

            <p class="text-xs text-teal-200/70 line-clamp-3 leading-relaxed">
              {item.summary}
            </p>
          </div>
        </div>

        <!-- Actions -->
        <div class="p-4 bg-navy-950/80 border-t border-brand-500/15 flex items-center justify-between">
          <button 
            on:click={() => previewArticle = item}
            class="text-xs text-brand-300 hover:text-brand-200 font-bold transition flex items-center space-x-1"
          >
            <span>👁️ Baca Detail</span>
          </button>

          <div class="flex items-center space-x-2">
            <button 
              on:click={() => togglePublish(item.id)}
              class="px-2.5 py-1 rounded-lg text-[10px] font-bold transition {item.isPublished !== false ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30' : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'}"
            >
              {item.isPublished !== false ? 'Tarik Draft' : 'Terbitkan'}
            </button>

            <button 
              on:click={() => deleteArticle(item.id)}
              title="Hapus Berita"
              class="p-1 rounded-lg text-rose-400/70 hover:text-rose-300 hover:bg-rose-500/10 transition text-xs"
            >
              🗑️
            </button>
          </div>
        </div>
      </div>
    {/each}
  </div>

  <!-- Create News Modal -->
  {#if showCreateModal}
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-md overflow-y-auto">
      <div class="glass-panel p-6 sm:p-8 rounded-3xl border border-brand-500/30 max-w-2xl w-full space-y-5 shadow-2xl relative max-h-[92vh] overflow-y-auto custom-scrollbar">
        
        <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
          <div class="flex items-center space-x-2.5">
            <div class="w-9 h-9 rounded-xl bg-brand-500/20 border border-brand-400/30 flex items-center justify-center text-brand-300 font-bold">
              ✍️
            </div>
            <div>
              <h3 class="text-base font-bold text-white font-heading">Tulis & Publikasikan Berita Baru</h3>
              <p class="text-xs text-teal-200/60">CMS Publikasi Portal Berita & Pengumuman AAFI</p>
            </div>
          </div>
          <button on:click={() => showCreateModal = false} class="text-teal-200/60 hover:text-white font-bold">✕</button>
        </div>

        {#if errorMessage}
          <div class="p-3 rounded-xl bg-rose-500/20 border border-rose-400 text-rose-200 text-xs font-semibold">
            {errorMessage}
          </div>
        {/if}

        <form on:submit|preventDefault={handlePublishArticle} class="space-y-4 text-xs">
          
          <div>
            <label class="font-semibold text-teal-200 block mb-1">Judul Berita / Rilis Pers *</label>
            <input 
              type="text" 
              bind:value={title} 
              required 
              placeholder="Contoh: AAFI Gelar Sosialisasi Regulasi Futsal Laws of the Game 2026" 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white font-medium focus:outline-none focus:border-brand-400 text-sm"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="font-semibold text-teal-200 block mb-1">Kategori Konten *</label>
              <select 
                bind:value={category}
                class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
              >
                <option value="BERITA">📰 Berita Kompetisi</option>
                <option value="PENGUMUMAN">📢 Pengumuman Resmi</option>
                <option value="EDUKASI">📚 Edukasi & Regulasi</option>
                <option value="GALERI">📸 Galeri Media</option>
              </select>
            </div>

            <div>
              <label class="font-semibold text-teal-200 block mb-1">Nama Penulis / Redaksi</label>
              <input 
                type="text" 
                bind:value={authorName} 
                placeholder="Sekretariat AAFI" 
                class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400"
              />
            </div>
          </div>

          <!-- Cover Image Presets -->
          <div class="space-y-1.5">
            <label class="font-semibold text-teal-200 block">Pilih Gambar Cover (Thumbnail)</label>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {#each presetCovers as preset}
                <button 
                  type="button" 
                  on:click={() => coverImageUrl = preset.url}
                  class="p-2 rounded-xl border text-left transition {coverImageUrl === preset.url ? 'bg-brand-500/20 border-brand-400 text-brand-300 shadow-md' : 'bg-navy-900/80 border-brand-500/15 text-teal-300/70 hover:border-brand-500/40'}"
                >
                  <img src={preset.url} alt={preset.label} class="w-full h-14 object-cover rounded-lg mb-1" />
                  <span class="text-[10px] font-bold block truncate">{preset.label}</span>
                </button>
              {/each}
            </div>
            <input 
              type="url" 
              bind:value={coverImageUrl} 
              placeholder="Atau masukkan URL gambar kustom https://..." 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1 text-[11px]"
            />
          </div>

          <div>
            <label class="font-semibold text-teal-200 block mb-1">Ringkasan Berita (Lead Summary) *</label>
            <textarea 
              bind:value={summary} 
              required 
              rows="2" 
              placeholder="Ringkasan 1-2 kalimat pengantar berita..." 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 resize-none"
            ></textarea>
          </div>

          <div>
            <label class="font-semibold text-teal-200 block mb-1">Isi Konten Berita Lengkap *</label>
            <textarea 
              bind:value={content} 
              required 
              rows="6" 
              placeholder="Tulis artikel lengkap di sini. Paragraf dapat dipisahkan dengan baris baru..." 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
            ></textarea>
          </div>

          <div class="flex items-center space-x-2 pt-1">
            <input type="checkbox" id="publishCheck" bind:checked={isPublished} class="rounded text-brand-500 bg-navy-900 border-brand-500/30" />
            <label for="publishCheck" class="font-bold text-teal-200 cursor-pointer">Langsung Terbitkan ke Publik (Status: Published)</label>
          </div>

          <div class="pt-3 flex space-x-3 border-t border-brand-500/15">
            <button 
              type="button" 
              on:click={() => showCreateModal = false}
              class="w-1/2 py-2.5 rounded-xl bg-navy-900 text-teal-200 font-bold border border-brand-500/20 hover:text-white"
            >
              Batal
            </button>
            <button 
              type="submit" 
              class="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 hover:to-brand-300 text-navy-950 font-black shadow-lg shadow-brand-500/25"
            >
              ✓ Terbitkan Berita
            </button>
          </div>
        </form>
      </div>
    </div>
  {/if}

  <!-- Preview Article Modal -->
  {#if previewArticle}
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-md overflow-y-auto">
      <div class="glass-panel p-6 sm:p-8 rounded-3xl border border-brand-500/30 max-w-2xl w-full space-y-5 shadow-2xl relative max-h-[92vh] overflow-y-auto custom-scrollbar">
        
        <div class="flex justify-between items-start pb-3 border-b border-brand-500/15">
          <div class="space-y-1">
            <span class="px-2.5 py-0.5 rounded-md bg-brand-500/20 text-brand-300 text-[10px] font-black uppercase">
              {previewArticle.category || "BERITA"}
            </span>
            <h3 class="text-xl font-bold text-white font-heading">{previewArticle.title}</h3>
            <p class="text-[11px] text-teal-300/60">
              Oleh {previewArticle.authorName || 'Redaksi'} • {new Date(previewArticle.createdAt || Date.now()).toLocaleDateString('id-ID', { dateStyle: 'full' })}
            </p>
          </div>
          <button on:click={() => previewArticle = null} class="text-teal-200/60 hover:text-white text-base font-bold">✕</button>
        </div>

        {#if previewArticle.coverImageUrl}
          <div class="rounded-2xl overflow-hidden max-h-72 border border-brand-500/20">
            <img src={previewArticle.coverImageUrl} alt={previewArticle.title} class="w-full h-full object-cover" />
          </div>
        {/if}

        <div class="p-4 rounded-2xl bg-navy-900/80 border border-brand-500/10 italic text-teal-200/90 text-sm leading-relaxed">
          "{previewArticle.summary}"
        </div>

        <div class="text-slate-100 text-sm leading-relaxed space-y-3 whitespace-pre-line">
          {previewArticle.content}
        </div>

        <div class="pt-4 border-t border-brand-500/15 flex justify-end">
          <button 
            on:click={() => previewArticle = null}
            class="px-5 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black text-xs shadow-md"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  {/if}
</div>

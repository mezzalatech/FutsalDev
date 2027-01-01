<script lang="ts">
  import { API_BASE, apiFetch } from "$lib/api";
  import LogoInput from "$lib/components/LogoInput.svelte";
  import { academiesStore, teamsStore } from "$lib/stores/futsal";
  import type { Team } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  let academyName = "";
  let entityType: "ACADEMY" | "SCHOOL" | "CLUB" = "ACADEMY";
  let ownerName = "";
  let phone = "";
  let email = "";
  let address = "";
  let city = "";
  let province = "DKI Jakarta";
  let logoUrl = "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";
  
  // Selected divisions
  let selectedCategories: Record<string, boolean> = {
    U10: false,
    U12: false,
    U14: true,
    U16: true,
    U18: false,
    SENIOR: false,
  };

  let headCoach = "";
  let coachLicense = "Lisensi Level 1 Nasional";
  let isSubmitting = false;
  let isSubmitted = false;

  async function handleSubmit() {
    if (!academyName.trim() || !ownerName.trim()) return;

    isSubmitting = true;

    const newAcad = {
      id: "acad-" + Date.now(),
      name: academyName,
      slug: academyName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      ownerName,
      phone,
      email,
      address,
      city,
      province,
      logoUrl,
      entityType,
      isVerified: false,
      totalTeams: Object.values(selectedCategories).filter(Boolean).length,
      totalPlayers: 0,
    };

    academiesStore.update(list => [newAcad, ...list]);

    // Create teams for selected categories
    const createdTeams: Team[] = [];
    for (const [cat, enabled] of Object.entries(selectedCategories)) {
      if (enabled) {
        const teamObj: Team = {
          id: "t-" + Date.now() + "-" + cat.toLowerCase(),
          academyId: newAcad.id,
          academyName: newAcad.name,
          name: `${newAcad.name} ${cat}`,
          ageCategory: cat as any,
          headCoach: headCoach || ownerName,
          coachLicense,
          logoUrl,
        };
        createdTeams.push(teamObj);
      }
    }

    teamsStore.update(list => [...list, ...createdTeams]);

    try {
      await apiFetch(`${API_BASE}/academies/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAcad),
      });
    } catch {
      // offline fallback
    }

    isSubmitting = false;
    isSubmitted = true;
  }
</script>

<svelte:head>
  <title>Pendaftaran Akademi & Tim Baru | AAFI 2026</title>
</svelte:head>

<div class="max-w-3xl mx-auto py-6 space-y-6">
  <!-- Banner Title -->
  <div class="glass-panel p-6 sm:p-8 rounded-3xl border border-brand-500/25 shadow-2xl relative overflow-hidden">
    <div class="relative z-10 space-y-2">
      <span class="px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider border border-brand-400/30">
        Pendaftaran Terbuka Musim 2026
      </span>
      <h1 class="text-2xl sm:text-3xl font-black text-white font-heading">
        Pendaftaran Klub / Akademi Futsal
      </h1>
      <p class="text-xs sm:text-sm text-teal-200/70 max-w-xl">
        Daftarkan akademi dan divisi kelompok usia tim Anda untuk diverifikasi oleh Pengurus Asosiasi Akademi Futsal Indonesia.
      </p>
    </div>
    
    <div class="absolute -right-10 -bottom-10 w-48 h-48 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>
  </div>

  {#if isSubmitted}
    <div class="glass-panel p-8 rounded-3xl border border-emerald-500/40 text-center space-y-4 shadow-2xl">
      <div class="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-300 text-3xl flex items-center justify-center mx-auto border border-emerald-400/40">
        ✓
      </div>
      <div class="space-y-1">
        <h2 class="text-xl font-bold text-white font-heading">Pendaftaran Berhasil Diajukan!</h2>
        <p class="text-xs text-teal-200/80 max-w-md mx-auto">
          Data akademi <strong>{academyName}</strong> beserta divisi tim dan logo resmi telah masuk ke antrean verifikasi pengurus asosiasi.
        </p>
      </div>

      <div class="flex items-center justify-center space-x-3 pt-4">
        <a 
          href="/admin/akademi" 
          class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 hover:from-brand-500 hover:to-brand-300 transition"
        >
          Lihat di Direktori Akademi &rarr;
        </a>
        <button 
          on:click={() => { isSubmitted = false; academyName = ""; }}
          class="px-4 py-2.5 rounded-xl bg-navy-900 border border-brand-500/20 text-teal-200 text-xs font-bold hover:bg-navy-800"
        >
          Daftar Akademi Lain
        </button>
      </div>
    </div>
  {:else}
    <form on:submit|preventDefault={handleSubmit} class="glass-panel p-6 sm:p-8 rounded-3xl border border-brand-500/20 space-y-6 shadow-2xl">
      
      <!-- Section 1: Profil Akademi & Lambang/Logo -->
      <div class="space-y-4">
        <div class="flex items-center space-x-2 pb-2 border-b border-brand-500/15">
          <span class="text-lg">🛡️</span>
          <h2 class="text-sm font-bold text-white uppercase tracking-wider">1. Profil Akademi & Lambang Resmi</h2>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div class="space-y-1">
            <label for="entityType" class="font-semibold text-teal-200">Jenis Peserta *</label>
            <select
              id="entityType"
              bind:value={entityType}
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
            >
              <option value="ACADEMY">Akademi Futsal</option>
              <option value="SCHOOL">Sekolah (SD/SMP/SMA)</option>
              <option value="CLUB">Klub Umum / Komunitas</option>
            </select>
          </div>
          <div class="space-y-1">
            <label class="font-semibold text-teal-200">{entityType === 'SCHOOL' ? 'Nama Sekolah *' : 'Nama Akademi / Klub *'}</label>
            <input 
              type="text" 
              bind:value={academyName} 
              required 
              placeholder={entityType === 'SCHOOL' ? 'Contoh: SMAN 1 Tanah Grogot' : 'Contoh: Radit FC Futsal Academy'} 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" 
            />
          </div>

          <div class="space-y-1">
            <label class="font-semibold text-teal-200">{entityType === 'SCHOOL' ? 'Guru / Pembina *' : 'Nama Penanggung Jawab / Owner *'}</label>
            <input 
              type="text" 
              bind:value={ownerName} 
              required 
              placeholder="Contoh: Coach Hendra" 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" 
            />
          </div>
        </div>

        <!-- Custom Logo Upload & Preset Component -->
        <LogoInput 
          bind:value={logoUrl} 
          label="Logo / Lambang Resmi Akademi *" 
          modalTitle="Upload / Pilih Logo Lambang Akademi" 
        />

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div class="space-y-1">
            <label class="font-semibold text-teal-200">No. WhatsApp Resmi *</label>
            <input 
              type="tel" 
              bind:value={phone} 
              required 
              placeholder="081234567890" 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" 
            />
          </div>
          <div class="space-y-1">
            <label class="font-semibold text-teal-200">Email Resmi *</label>
            <input 
              type="email" 
              bind:value={email} 
              required 
              placeholder="info@akademi.com" 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" 
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div class="space-y-1 sm:col-span-1">
            <label class="font-semibold text-teal-200">Kota / Kab. Homebase *</label>
            <input 
              type="text" 
              bind:value={city} 
              required 
              placeholder="Pontianak" 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" 
            />
          </div>
          <div class="space-y-1 sm:col-span-1">
            <label class="font-semibold text-teal-200">Provinsi *</label>
            <input 
              type="text" 
              bind:value={province} 
              required 
              placeholder="Kalimantan Barat" 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" 
            />
          </div>
          <div class="space-y-1 sm:col-span-1">
            <label class="font-semibold text-teal-200">Alamat Markas / Lapangan</label>
            <input 
              type="text" 
              bind:value={address} 
              placeholder="Jl. Olahraga No. 10" 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" 
            />
          </div>
        </div>
      </div>

      <!-- Section 2: Divisi Usia & Tim yang Didaftarkan -->
      <div class="space-y-4 pt-4 border-t border-brand-500/15">
        <div class="flex items-center space-x-2 pb-2 border-b border-brand-500/15">
          <span class="text-lg">⚽</span>
          <h2 class="text-sm font-bold text-white uppercase tracking-wider">2. Divisi Kelompok Usia Tim</h2>
        </div>

        <div class="text-xs text-teal-200/70">
          Pilih kelompok usia yang akan didaftarkan oleh akademi Anda:
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          {#each Object.keys(selectedCategories) as cat}
            <label class="flex items-center space-x-3 p-3 rounded-2xl border transition cursor-pointer {selectedCategories[cat] ? 'bg-brand-500/20 border-brand-400 text-white font-bold ring-1 ring-brand-400/50' : 'bg-navy-900/60 border-brand-500/15 text-teal-200/70 hover:border-brand-500/30'}">
              <input 
                type="checkbox" 
                bind:checked={selectedCategories[cat]} 
                class="w-4 h-4 rounded text-brand-500 focus:ring-brand-400 accent-brand-500" 
              />
              <div class="flex-1">
                <span class="font-mono text-sm font-bold text-brand-300">{cat}</span>
                <span class="block text-[10px] text-teal-200/60">
                  {cat === 'SENIOR' ? 'Kategori Bebas' : `Maksimal ${cat.replace('U', '')} Tahun`}
                </span>
              </div>
            </label>
          {/each}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
          <div class="space-y-1">
            <label class="font-semibold text-teal-200">Pelatih Kepala (Head Coach)</label>
            <input 
              type="text" 
              bind:value={headCoach} 
              placeholder="Nama Coach" 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" 
            />
          </div>
          <div class="space-y-1">
            <label class="font-semibold text-teal-200">Lisensi Kepelatihan</label>
            <select 
              bind:value={coachLicense} 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-brand-400"
            >
              <option value="Lisensi Level 1 Nasional">Lisensi Level 1 Nasional</option>
              <option value="Lisensi Level 2 AFC">Lisensi Level 2 AFC</option>
              <option value="Lisensi Level 3 AFC">Lisensi Level 3 AFC</option>
              <option value="Lisensi D PSSI">Lisensi D PSSI</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Submit Button -->
      <div class="pt-4 border-t border-brand-500/15">
        <button 
          type="submit" 
          disabled={isSubmitting}
          class="w-full py-4 rounded-2xl bg-gradient-to-r from-brand-600 via-brand-500 to-teal-400 text-navy-950 font-black text-sm shadow-xl shadow-brand-500/25 hover:from-brand-500 hover:to-teal-300 transition flex items-center justify-center space-x-2 disabled:opacity-50"
        >
          {#if isSubmitting}
            <div class="w-4 h-4 border-2 border-navy-950 border-t-transparent rounded-full animate-spin"></div>
            <span>Mengirim Berkas...</span>
          {:else}
            <span>🚀 Ajukan Pendaftaran Akademi & Tim</span>
          {/if}
        </button>
      </div>

    </form>
  {/if}
</div>

<script lang="ts">
  import { updateAcademyApi } from "$lib/api";
  import { academiesStore, teamsStore } from "$lib/stores/futsal";
  import type { Academy } from "$lib/types";

  export let academy: Academy;
  export let onClose: () => void = () => {};

  let name = academy.name || "";
  let ownerName = academy.ownerName || "";
  let phone = academy.phone || "";
  let email = academy.email || "";
  let address = academy.address || "";
  let city = academy.city || "";
  let province = academy.province || "DKI Jakarta";
  let logoUrl = academy.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";
  let isVerified = academy.isVerified ?? true;

  let isSubmitting = false;
  let successMsg = "";
  let errorMsg = "";

  const provinces = [
    "DKI Jakarta", "Jawa Barat", "Jawa Tengah", "DI Yogyakarta", "Jawa Timur", "Banten",
    "Bali", "Nusa Tenggara Barat", "Nusa Tenggara Timur", "Sumatera Utara", "Sumatera Barat",
    "Riau", "Sumatera Selatan", "Lampung", "Kalimantan Barat", "Kalimantan Selatan",
    "Kalimantan Timur", "Sulawesi Selatan", "Sulawesi Utara", "Papua", "Papua Barat"
  ];

  const presetLogos = [
    "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1560272564-c83b66b1ad12?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=150&auto=format&fit=crop&q=80",
  ];

  async function handleSave() {
    if (!name.trim() || !ownerName.trim()) {
      errorMsg = "Nama Akademi dan Nama Pengurus wajib diisi.";
      return;
    }

    isSubmitting = true;
    errorMsg = "";

    const updates: Partial<Academy> = {
      name: name.trim(),
      ownerName: ownerName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      city: city.trim(),
      province: province.trim(),
      logoUrl: logoUrl.trim(),
      isVerified,
    };

    try {
      const saved = await updateAcademyApi(academy.id, updates);

      // Optimistic update in stores
      const updatedAcad: Academy = saved || {
        ...academy,
        ...updates,
      };

      academiesStore.update(list => list.map(a => a.id === academy.id ? updatedAcad : a));
      
      // Also update academy info on related teams
      teamsStore.update(list => list.map(t => {
        if (t.academyId === academy.id) {
          return {
            ...t,
            academyName: updatedAcad.name,
            logoUrl: updatedAcad.logoUrl,
            city: updatedAcad.city,
            province: updatedAcad.province,
          };
        }
        return t;
      }));

      successMsg = "Data pengurus dan akademi berhasil diperbarui!";
      setTimeout(() => {
        isSubmitting = false;
        onClose();
      }, 700);
    } catch (err: any) {
      errorMsg = err.message || "Gagal memperbarui data akademi.";
      isSubmitting = false;
    }
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
  <div class="glass-panel max-w-2xl w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-center pb-4 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        <div class="w-11 h-11 rounded-2xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center text-2xl shadow-inner">
          ✏️
        </div>
        <div>
          <h2 class="text-base sm:text-lg font-bold text-white font-heading">Edit Pengurus & Data Akademi</h2>
          <p class="text-xs text-teal-200/60">Perbarui struktur pengurus tahunan, kontak resmi, legalitas, dan identitas klub</p>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold p-1 text-base">✕</button>
    </div>

    {#if successMsg}
      <div class="p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold text-center animate-fadeIn">
        ✓ {successMsg}
      </div>
    {/if}

    {#if errorMsg}
      <div class="p-3.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-bold text-center animate-fadeIn">
        ⚠️ {errorMsg}
      </div>
    {/if}

    <form on:submit|preventDefault={handleSave} class="space-y-4 text-xs">
      
      <!-- Logo Preview & Selection Section -->
      <div class="p-4 rounded-2xl bg-navy-950/80 border border-brand-500/20 flex flex-col sm:flex-row items-center gap-4">
        <img 
          src={logoUrl} 
          alt={name} 
          class="w-16 h-16 rounded-2xl object-cover border-2 border-brand-400/40 bg-navy-900 shadow-md shrink-0"
          on:error={(e) => {
            const target = e.currentTarget;
            if (target instanceof HTMLImageElement) {
              target.src = "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";
            }
          }}
        />
        <div class="flex-1 w-full space-y-2">
          <label class="font-bold text-teal-200 block">URL Logo Klub / Akademi</label>
          <input 
            type="url" 
            bind:value={logoUrl} 
            placeholder="https://..."
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400 text-xs"
          />
          <div class="flex flex-wrap items-center gap-1.5 pt-1">
            <span class="text-[10px] text-teal-200/50">Pilihan Cepat Logo:</span>
            {#each presetLogos as preset}
              <button 
                type="button" 
                on:click={() => logoUrl = preset}
                class="w-6 h-6 rounded-lg overflow-hidden border {logoUrl === preset ? 'border-brand-400 ring-2 ring-brand-400/50' : 'border-brand-500/20 opacity-70 hover:opacity-100'} transition"
              >
                <img src={preset} alt="preset" class="w-full h-full object-cover" />
              </button>
            {/each}
          </div>
        </div>
      </div>

      <!-- Nama Akademi -->
      <div>
        <label class="font-bold text-teal-200 block mb-1">Nama Resmi Akademi / Klub *</label>
        <input 
          type="text" 
          bind:value={name} 
          required 
          placeholder="Contoh: Vamos Futsal Academy"
          class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 font-semibold"
        />
      </div>

      <!-- Struktur Pengurus & Penanggung Jawab -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="font-bold text-teal-200 block mb-1">
            Penanggung Jawab / Ketua / Manajer *
            <span class="text-[10px] text-brand-300 font-normal ml-1">(Bisa diperbarui berkala)</span>
          </label>
          <input 
            type="text" 
            bind:value={ownerName} 
            required 
            placeholder="Contoh: Coach Aryanto / Manager Budi"
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 font-semibold"
          />
        </div>

        <div>
          <label class="font-bold text-teal-200 block mb-1">Kontak WhatsApp / Telepon *</label>
          <input 
            type="tel" 
            bind:value={phone} 
            required 
            placeholder="0812-3456-7890"
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 font-mono"
          />
        </div>
      </div>

      <!-- Email & Status Asosiasi -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="font-bold text-teal-200 block mb-1">Email Resmi Akademi *</label>
          <input 
            type="email" 
            bind:value={email} 
            required 
            placeholder="info@vamosfutsal.id"
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
          />
        </div>

        <div>
          <label class="font-bold text-teal-200 block mb-1">Status Keanggotaan AAFI</label>
          <select 
            bind:value={isVerified}
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
          >
            <option value={true}>✓ Sah / Terverifikasi Resmi AAFI</option>
            <option value={false}>⏳ Menunggu Verifikasi (Pending)</option>
          </select>
        </div>
      </div>

      <!-- Kota & Provinsi -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="font-bold text-teal-200 block mb-1">Kota / Kabupaten *</label>
          <input 
            type="text" 
            bind:value={city} 
            required 
            placeholder="Contoh: Mataram / Jakarta Selatan"
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
          />
        </div>

        <div>
          <label class="font-bold text-teal-200 block mb-1">Provinsi *</label>
          <select 
            bind:value={province}
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white font-semibold focus:outline-none focus:border-brand-400"
          >
            {#each provinces as prov}
              <option value={prov}>{prov}</option>
            {/each}
          </select>
        </div>
      </div>

      <!-- Alamat Sekretariat -->
      <div>
        <label class="font-bold text-teal-200 block mb-1">Alamat Sekretariat / Basecamp Klub</label>
        <textarea 
          bind:value={address}
          rows="2"
          placeholder="Jl. Pemuda No. 45, Kompleks Olahraga Futsal..."
          class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
        ></textarea>
      </div>

      <!-- Action Buttons -->
      <div class="flex justify-end space-x-2.5 pt-4 border-t border-brand-500/15">
        <button 
          type="button" 
          on:click={onClose}
          class="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 text-xs font-bold transition border border-brand-500/20"
        >
          Batal
        </button>

        <button 
          type="submit" 
          disabled={isSubmitting}
          class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
        >
          <span>{isSubmitting ? 'Menyimpan Perubahan...' : '💾 Simpan Perubahan Akademi'}</span>
        </button>
      </div>

    </form>

  </div>
</div>

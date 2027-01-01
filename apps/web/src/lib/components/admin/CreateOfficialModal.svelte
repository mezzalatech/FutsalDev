<script lang="ts">
  import { API_BASE, apiFetch } from "$lib/api";
  import { officialsStore, academiesStore, teamsStore, coachLicensesStore } from "../../stores/futsal";
  import type { TeamOfficial, OfficialRole } from "../../types";

  export let onClose: () => void = () => {};

  let selectedAcademyId = $academiesStore[0]?.id || "";
  let selectedTeamId = "";
  let fullName = "";
  let role: OfficialRole = "HEAD_COACH";
  let identityNumber = "";
  let phone = "";
  let license = "Lisensi Level 1 AFC / Nasional";
  let photoUrl = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400";
  let documentDriveUrl = "";
  let verificationStatus: "PENDING" | "VERIFIED" | "REJECTED" = "VERIFIED";
  let notes = "";
  let isSubmitting = false;
  let errorMessage = "";

  const roleOptions: { value: OfficialRole; label: string; icon: string }[] = [
    { value: "HEAD_COACH", label: "Pelatih Kepala (Head Coach)", icon: "📋" },
    { value: "MANAJER", label: "Manajer Tim", icon: "👔" },
    { value: "ASISTEN_PELATIH", label: "Asisten Pelatih", icon: "⏱️" },
    { value: "PELATIH_KIPER", label: "Pelatih Kiper (GK Coach)", icon: "🧤" },
    { value: "PELATIH_FISIK", label: "Pelatih Fisik (Physical Coach)", icon: "💪" },
    { value: "MEDIS_FISIO", label: "Medis / Fisioterapis", icon: "🩺" },
    { value: "KITMAN", label: "Kitman / Perlengkapan", icon: "👕" },
    { value: "MEDIA_OFFICER", label: "Media Officer / Dokumentasi", icon: "📷" },
  ];

  // Available teams for selected academy
  $: availableTeams = $teamsStore.filter(t => t.academyId === selectedAcademyId);

  // Auto-select first team when academy changes
  $: if (availableTeams.length > 0 && (!selectedTeamId || !availableTeams.some(t => t.id === selectedTeamId))) {
    selectedTeamId = availableTeams[0].id;
  }

  $: selectedTeam = $teamsStore.find(t => t.id === selectedTeamId);
  $: selectedAcademy = $academiesStore.find(a => a.id === selectedAcademyId);

  async function handleRegisterOfficial() {
    if (!fullName.trim()) {
      errorMessage = "Nama lengkap official wajib diisi!";
      return;
    }

    if (!selectedTeamId && availableTeams.length > 0) {
      selectedTeamId = availableTeams[0].id;
    }

    if (!selectedTeamId) {
      errorMessage = "Pilih tim untuk official ini!";
      return;
    }

    isSubmitting = true;
    errorMessage = "";

    try {
      const payload = {
        teamId: selectedTeamId,
        fullName: fullName.trim(),
        role,
        identityNumber: identityNumber.trim(),
        phone: phone.trim(),
        license: license.trim(),
        photoUrl: photoUrl.trim() || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400",
        documentDriveUrl: documentDriveUrl.trim(),
        verificationStatus,
        notes: notes.trim() || (verificationStatus === "VERIFIED" ? "Disahkan oleh Superadmin." : "Menunggu verifikasi berkas SK & lisensi.")
      };

      const res = await apiFetch(`${API_BASE}/officials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        throw new Error("Gagal mendaftarkan official ke server.");
      }

      const json = await res.json();
      const savedOfficial: TeamOfficial = json.data || {
        ...payload,
        id: "off-" + Date.now(),
        teamName: selectedTeam?.name || "Tim Peserta",
        academyId: selectedAcademyId,
        academyName: selectedAcademy?.name || "Akademi",
        teamLogo: selectedAcademy?.logoUrl,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Update store
      officialsStore.update(list => [savedOfficial, ...list]);
      onClose();
    } catch (err: any) {
      errorMessage = err?.message || "Terjadi kesalahan saat menyimpan data official.";
    } finally {
      isSubmitting = false;
    }
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
  <div class="glass-panel max-w-2xl w-full rounded-3xl p-6 sm:p-8 border border-brand-500/30 shadow-2xl space-y-6 text-slate-100 max-h-[90vh] overflow-y-auto custom-scrollbar">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-center pb-4 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-600 via-amber-500 to-amber-300 flex items-center justify-center font-black text-navy-950 text-xl shadow-lg shadow-amber-500/20">
          👔
        </div>
        <div>
          <h3 class="text-lg font-black text-white font-heading">Tambah Official & Staf Tim</h3>
          <p class="text-xs text-teal-200/60">Registrasi Manajer, Pelatih, Fisioterapis, dan Staf Bench Resmi AAFI</p>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold text-base p-1.5 rounded-lg bg-navy-900 border border-brand-500/20">✕</button>
    </div>

    {#if errorMessage}
      <div class="p-3.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-semibold flex items-center space-x-2">
        <span>⚠️</span>
        <span>{errorMessage}</span>
      </div>
    {/if}

    <!-- Form Body -->
    <div class="space-y-4 text-xs">
      
      <!-- Team Selection -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block font-bold text-teal-300/80 mb-1.5 uppercase text-[10px] tracking-wider">Klub / Akademi Asal *</label>
          <select 
            bind:value={selectedAcademyId} 
            class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-semibold focus:outline-none focus:border-brand-400"
          >
            {#each $academiesStore as academy}
              <option value={academy.id}>{academy.name} ({academy.city})</option>
            {/each}
          </select>
        </div>

        <div>
          <label class="block font-bold text-teal-300/80 mb-1.5 uppercase text-[10px] tracking-wider">Tim Kategori *</label>
          <select 
            bind:value={selectedTeamId} 
            class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-semibold focus:outline-none focus:border-brand-400"
          >
            {#if availableTeams.length === 0}
              <option value="">(Belum ada tim terdaftar)</option>
            {:else}
              {#each availableTeams as team}
                <option value={team.id}>{team.name} ({team.ageCategory})</option>
              {/each}
            {/if}
          </select>
        </div>
      </div>

      <!-- Full Name & Role -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block font-bold text-teal-300/80 mb-1.5 uppercase text-[10px] tracking-wider">Nama Lengkap & Gelar *</label>
          <input 
            type="text" 
            bind:value={fullName} 
            placeholder="Contoh: Coach Hendra Susanto, S.Pd" 
            class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-brand-400 font-semibold"
          />
        </div>

        <div>
          <label class="block font-bold text-teal-300/80 mb-1.5 uppercase text-[10px] tracking-wider">Jabatan / Role Tim *</label>
          <select 
            bind:value={role} 
            class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-semibold focus:outline-none focus:border-brand-400"
          >
            {#each roleOptions as opt}
              <option value={opt.value}>{opt.icon} {opt.label}</option>
            {/each}
          </select>
        </div>
      </div>

      <!-- Identity NIK & Phone -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block font-bold text-teal-300/80 mb-1.5 uppercase text-[10px] tracking-wider">NIK / No. Identitas KTP</label>
          <input 
            type="text" 
            bind:value={identityNumber} 
            placeholder="3174092801850001" 
            class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-mono placeholder-slate-500 focus:outline-none focus:border-brand-400"
          />
        </div>

        <div>
          <label class="block font-bold text-teal-300/80 mb-1.5 uppercase text-[10px] tracking-wider">No. WhatsApp / HP</label>
          <input 
            type="text" 
            bind:value={phone} 
            placeholder="081234567890" 
            class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-mono placeholder-slate-500 focus:outline-none focus:border-brand-400"
          />
        </div>
      </div>

      <!-- License Selection -->
      <div>
        <label class="block font-bold text-teal-300/80 mb-1.5 uppercase text-[10px] tracking-wider">Lisensi Kepelatihan / Sertifikasi Medis</label>
        <div class="flex space-x-2">
          <select 
            bind:value={license} 
            class="flex-1 bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-semibold focus:outline-none focus:border-brand-400"
          >
            {#each $coachLicensesStore as lic}
              <option value={lic.name}>{lic.name} ({lic.organization})</option>
            {/each}
            <option value="Non-Lisensi">Non-Lisensi / Official Manajemen</option>
          </select>
        </div>
      </div>

      <!-- Photo URL -->
      <div>
        <label class="block font-bold text-teal-300/80 mb-1.5 uppercase text-[10px] tracking-wider">Link Foto Resmi (URL)</label>
        <div class="flex items-center space-x-3">
          <input 
            type="text" 
            bind:value={photoUrl} 
            placeholder="https://drive.google.com/..." 
            class="flex-1 bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-mono placeholder-slate-500 focus:outline-none focus:border-brand-400 text-xs"
          />
          {#if photoUrl}
            <img src={photoUrl} alt="Preview" class="w-10 h-10 rounded-xl object-cover border border-brand-400/40 bg-navy-950 shrink-0" />
          {/if}
        </div>
      </div>

      <!-- Google Drive Link for Official SK / Screening -->
      <div>
        <label class="block font-bold text-teal-300/80 mb-1.5 uppercase text-[10px] tracking-wider flex items-center justify-between">
          <span>📁 Link Google Drive (SK & Berkas Resmi Official)</span>
          <span class="text-[9px] text-teal-400/70 font-normal">KTP, SK Klub, Sertifikat Lisensi</span>
        </label>
        <div class="relative">
          <input 
            type="text" 
            bind:value={documentDriveUrl} 
            placeholder="https://drive.google.com/drive/folders/..." 
            class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-mono placeholder-slate-500 focus:outline-none focus:border-brand-400 text-xs"
          />
          {#if documentDriveUrl}
            <a 
              href={documentDriveUrl} 
              target="_blank" 
              rel="noopener noreferrer" 
              class="absolute right-2.5 top-2 px-2 py-1 rounded bg-brand-500/20 text-brand-300 text-[10px] font-bold hover:bg-brand-500/40 transition"
            >
              Buka ↗
            </a>
          {/if}
        </div>
      </div>

      <!-- Status Verifikasi -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        <div>
          <label class="block font-bold text-teal-300/80 mb-1.5 uppercase text-[10px] tracking-wider">Status Verifikasi Panitia</label>
          <select 
            bind:value={verificationStatus} 
            class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-semibold focus:outline-none focus:border-brand-400"
          >
            <option value="VERIFIED">✅ Disahkan / Verified</option>
            <option value="PENDING">⏳ Menunggu Verifikasi</option>
            <option value="REJECTED">❌ Ditolak / Tidak Lengkap</option>
          </select>
        </div>

        <div>
          <label class="block font-bold text-teal-300/80 mb-1.5 uppercase text-[10px] tracking-wider">Catatan Verifikasi</label>
          <input 
            type="text" 
            bind:value={notes} 
            placeholder="Catatan dari panitia screening..." 
            class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-brand-400"
          />
        </div>
      </div>

    </div>

    <!-- Actions -->
    <div class="flex justify-end space-x-3 pt-4 border-t border-brand-500/15">
      <button 
        on:click={onClose} 
        class="px-5 py-2.5 rounded-xl font-bold bg-navy-900 text-teal-200/70 border border-brand-500/20 hover:text-white transition"
      >
        Batal
      </button>
      <button 
        on:click={handleRegisterOfficial} 
        disabled={isSubmitting}
        class="px-6 py-2.5 rounded-xl font-black bg-gradient-to-r from-amber-600 via-amber-500 to-amber-400 text-navy-950 shadow-xl shadow-amber-500/30 hover:from-amber-500 hover:to-amber-300 transition flex items-center space-x-2 disabled:opacity-50"
      >
        {#if isSubmitting}
          <span class="animate-spin">🌀</span>
          <span>Menyimpan...</span>
        {:else}
          <span>💾 Daftarkan Official</span>
        {/if}
      </button>
    </div>

  </div>
</div>

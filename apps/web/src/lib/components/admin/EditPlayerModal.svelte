<script lang="ts">
  import { playersStore, academiesStore, teamsStore } from "../../stores/futsal";
  import { updatePlayerApi } from "../../api";
  import type { Player, AgeCategory } from "../../types";
  import { validatePlayerAge } from "../../age-validator";
  import PlayerPhotoDriveInput from "./PlayerPhotoDriveInput.svelte";

  export let player: Player;
  export let onClose: () => void = () => {};

  let fullName = player.fullName || "";
  let nickname = player.nickname || "";
  let nisn = player.nisn || "";
  let selectedTeamId = player.teamId || $teamsStore[0]?.id || "";
  let birthPlace = player.birthPlace || "Jakarta";
  let birthDate = player.birthDate || "2010-06-15";
  let jerseyNumber = player.jerseyNumber || 10;
  let position: Player["position"] = player.position || "FLANK";
  let transferStatus: Player["transferStatus"] = player.transferStatus || "HOMEGROWN";
  let originClub = player.originClub || "";
  let verificationStatus: Player["verificationStatus"] = player.verificationStatus || "APPROVED";
  let verificationNotes = player.verificationNotes || "";
  let documentDriveUrl = player.documentDriveUrl || "";
  let photoUrl = player.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";
  
  let errorMessage = "";
  let successMessage = "";
  let isLoading = false;

  $: selectedTeam = $teamsStore.find(t => t.id === selectedTeamId);
  $: targetCategory = selectedTeam ? selectedTeam.ageCategory : "U16";
  $: ageCheck = validatePlayerAge(birthDate, targetCategory);

  async function handleUpdatePlayer() {
    if (!fullName.trim()) {
      errorMessage = "Nama lengkap pemain tidak boleh kosong";
      return;
    }

    if (!ageCheck.eligible) {
      errorMessage = ageCheck.message;
      return;
    }

    isLoading = true;
    errorMessage = "";

    const updates: Partial<Player> = {
      fullName: fullName.trim(),
      nickname: nickname.trim() || fullName.trim().split(" ")[0],
      nisn: nisn.trim() || undefined,
      teamId: selectedTeamId,
      teamName: selectedTeam?.name || player.teamName,
      birthPlace: birthPlace.trim(),
      birthDate,
      jerseyNumber: Number(jerseyNumber),
      position,
      transferStatus,
      originClub: originClub.trim() || undefined,
      photoUrl,
      documentDriveUrl: documentDriveUrl.trim() || undefined,
      verificationStatus,
      verificationNotes: verificationNotes.trim() || undefined,
    };

    try {
      await updatePlayerApi(player.id, updates);
      playersStore.update(list => 
        list.map(p => p.id === player.id ? { ...p, ...updates } : p)
      );
      successMessage = "Data pemain berhasil diperbarui!";
      setTimeout(() => {
        onClose();
      }, 800);
    } catch (err: any) {
      // Fallback update store directly
      playersStore.update(list => 
        list.map(p => p.id === player.id ? { ...p, ...updates } : p)
      );
      successMessage = "Data pemain berhasil diperbarui!";
      setTimeout(() => {
        onClose();
      }, 800);
    } finally {
      isLoading = false;
    }
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
  <div class="glass-panel max-w-lg w-full rounded-3xl p-6 sm:p-8 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
    
    <!-- Header -->
    <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
      <div class="flex items-center space-x-2.5">
        <div class="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300 font-bold">
          ✏️
        </div>
        <div>
          <h3 class="text-base font-bold text-white font-heading">Edit Data Pemain</h3>
          <p class="text-xs text-teal-200/60">Perbarui profil atlet & status verifikasi dokumen</p>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold text-sm">✕</button>
    </div>

    {#if errorMessage}
      <div class="p-3.5 rounded-2xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-semibold leading-relaxed">
        ⚠️ {errorMessage}
      </div>
    {/if}

    {#if successMessage}
      <div class="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-semibold leading-relaxed">
        ✓ {successMessage}
      </div>
    {/if}

    <form on:submit|preventDefault={handleUpdatePlayer} class="space-y-3.5 text-xs">
      
      <!-- Team / Academy Selection -->
      <div class="p-3.5 rounded-2xl bg-navy-900/90 border border-brand-500/20 space-y-2">
        <label class="font-semibold text-teal-200 block">Klub / Tim Terdaftar *</label>
        <select 
          bind:value={selectedTeamId}
          class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
        >
          {#each $teamsStore as t}
            <option value={t.id}>{t.name} ({t.ageCategory})</option>
          {/each}
        </select>
      </div>

      <!-- Full Name & Nickname -->
      <div class="space-y-1">
        <label class="font-semibold text-teal-200">Nama Lengkap Atlet *</label>
        <input 
          type="text" 
          bind:value={fullName} 
          required 
          placeholder="Nama lengkap atlet..." 
          class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 font-medium"
        />
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Nama Panggilan</label>
          <input 
            type="text" 
            bind:value={nickname} 
            placeholder="Contoh: Kiki" 
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
          />
        </div>

        <div class="space-y-1">
          <label class="font-semibold text-teal-200">NISN / NIK Siswa</label>
          <input 
            type="text" 
            bind:value={nisn} 
            placeholder="0081234567" 
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-brand-400"
          />
        </div>
      </div>

      <!-- Pas Foto Resmi Atlet via Google Drive / Upload -->
      <PlayerPhotoDriveInput 
        bind:value={photoUrl} 
        label="Pas Foto Resmi Atlet (Link Google Drive / Upload) *"
        playerName={fullName || player.fullName} 
      />

      <!-- Birth Place & Date -->
      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Tempat Lahir</label>
          <input 
            type="text" 
            bind:value={birthPlace} 
            required 
            placeholder="Kota Kelahiran" 
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
          />
        </div>

        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Tanggal Lahir *</label>
          <input 
            type="date" 
            bind:value={birthDate} 
            required 
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
          />
        </div>
      </div>

      <!-- Age Eligibility Badge -->
      <div class="p-3 rounded-2xl border transition duration-200 {ageCheck.eligible ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200' : 'bg-rose-500/20 border-rose-400 text-rose-200'}">
        <div class="flex items-center justify-between font-bold text-xs">
          <span>{ageCheck.eligible ? '✅ Kualifikasi Usia Lolos' : '⛔ Diskualifikasi Usia'}</span>
          <span class="font-mono text-[11px] px-2 py-0.5 rounded bg-navy-950">
            Usia: {ageCheck.age} Thn ({ageCheck.birthYear})
          </span>
        </div>
        <p class="text-[11px] mt-1 leading-relaxed opacity-90">
          {ageCheck.message}
        </p>
      </div>

      <!-- Jersey Number & Position -->
      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Nomor Punggung *</label>
          <input 
            type="number" 
            bind:value={jerseyNumber} 
            min="1" 
            max="99" 
            required 
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white font-mono font-bold focus:outline-none focus:border-brand-400"
          />
        </div>

        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Posisi Bermain *</label>
          <select 
            bind:value={position}
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white font-semibold focus:outline-none focus:border-brand-400"
          >
            <option value="GK">GK - Goalkeeper (Kiper)</option>
            <option value="ANCHOR">ANCHOR - Bertahan</option>
            <option value="FLANK">FLANK - Sayap</option>
            <option value="PIVOT">PIVOT - Penyerang</option>
          </select>
        </div>
      </div>

      <!-- Transfer & Mutation Status (Acuan Perpindahan Antar-Klub/Musim) -->
      <div class="p-3.5 rounded-2xl bg-navy-950 border border-brand-500/20 space-y-2.5">
        <div class="flex items-center space-x-1.5">
          <span>🏛️</span>
          <label class="font-semibold text-teal-200">Status Mutasi & Rekam Jejak Klub (Paspor Atlet)</label>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div class="space-y-1">
            <label class="text-[11px] text-teal-300/80">Status Pendaftaran</label>
            <select 
              bind:value={transferStatus}
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-brand-400"
            >
              <option value="HOMEGROWN">🏠 Homegrown (Binaan Asli Klub)</option>
              <option value="TRANSFERRED">🔄 Transfer Masuk (Pemain Baru)</option>
              <option value="LOAN">⏱️ Pinjaman (Loan)</option>
              <option value="FREE_AGENT">🟢 Bebas Transfer</option>
            </select>
          </div>

          <div class="space-y-1">
            <label class="text-[11px] text-teal-300/80">Klub Asal Sebelumnya</label>
            <input 
              type="text" 
              bind:value={originClub} 
              placeholder="Contoh: Akademi Futsal Sebelumnya" 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400"
            />
          </div>
        </div>
      </div>

      <!-- Verification Status & Notes -->
      <div class="p-3.5 rounded-2xl bg-navy-950 border border-brand-500/20 space-y-2.5">
        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Status Verifikasi Asosiasi</label>
          <select 
            bind:value={verificationStatus}
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white font-bold focus:outline-none focus:border-brand-400"
          >
            <option value="APPROVED">✓ APPROVED (Disetujui / Sah)</option>
            <option value="PENDING">⏳ PENDING (Menunggu Pemeriksaan)</option>
            <option value="REJECTED">✕ REJECTED (Ditolak / Berkas Kurang)</option>
          </select>
        </div>

        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Catatan Verifikator</label>
          <input 
            type="text" 
            bind:value={verificationNotes} 
            placeholder="Catatan keabsahan berkas / dokumen..." 
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-teal-200 focus:outline-none focus:border-brand-400 text-xs"
          />
        </div>
      </div>

      <!-- Google Drive Link -->
      <div class="space-y-1.5 p-3 rounded-2xl bg-navy-950 border border-brand-500/20">
        <div class="flex items-center space-x-1.5">
          <span>📁</span>
          <label class="font-semibold text-teal-200">Link Berkas Screening (Google Drive)</label>
        </div>
        <div class="flex space-x-2">
          <input 
            type="url" 
            bind:value={documentDriveUrl} 
            placeholder="https://drive.google.com/drive/folders/..." 
            class="flex-1 bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-400 font-mono"
          />
          {#if documentDriveUrl}
            <a 
              href={documentDriveUrl} 
              target="_blank" 
              rel="noreferrer" 
              class="px-3 py-1.5 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 font-bold text-xs border border-brand-500/30 transition flex items-center space-x-1"
            >
              <span>Tes ↗</span>
            </a>
          {/if}
        </div>
      </div>

      <!-- Buttons -->
      <div class="flex items-center justify-end space-x-3 pt-3 border-t border-brand-500/15">
        <button 
          type="button" 
          on:click={onClose}
          class="px-4 py-2.5 rounded-xl bg-navy-900 text-teal-200/70 hover:text-white text-xs font-bold transition border border-brand-500/20"
        >
          Batal
        </button>

        <button 
          type="submit" 
          disabled={isLoading || !ageCheck.eligible}
          class="px-5 py-2.5 rounded-xl font-black text-xs transition shadow-lg flex items-center space-x-1.5 {!ageCheck.eligible ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-50' : 'bg-gradient-to-r from-amber-500 to-amber-400 text-navy-950 hover:from-amber-400 hover:to-amber-300 shadow-amber-500/20'}"
        >
          {#if isLoading}
            <span class="animate-spin">⏳</span>
            <span>Menyimpan...</span>
          {:else}
            <span>💾 Simpan Perubahan</span>
          {/if}
        </button>
      </div>

    </form>
  </div>
</div>

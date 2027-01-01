<script lang="ts">
  import { API_BASE, apiFetch } from "$lib/api";
  import { playersStore, academiesStore, teamsStore } from "../../stores/futsal";
  import type { Player, AgeCategory, Team } from "../../types";
  import { validatePlayerAge } from "../../age-validator";
  import PlayerPhotoDriveInput from "./PlayerPhotoDriveInput.svelte";

  export let onClose: () => void = () => {};

  let selectedAcademyId = $academiesStore[0]?.id || "";
  let selectedTeamId = "";
  let fullName = "";
  let nickname = "";
  let birthPlace = "Jakarta";
  let birthDate = "2010-06-15";
  let jerseyNumber = 10;
  let position: Player["position"] = "FLANK";
  let transferStatus: Player["transferStatus"] = "HOMEGROWN";
  let originClub = "";
  let ageCategory: AgeCategory = "U16";
  let verificationStatus: Player["verificationStatus"] = "PENDING";
  let documentDriveUrl = "";
  let photoUrl = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";
  let errorMessage = "";

  // Available teams for selected academy
  $: availableTeams = $teamsStore.filter(t => t.academyId === selectedAcademyId);

  // Auto-select first team when academy changes
  $: if (availableTeams.length > 0 && (!selectedTeamId || !availableTeams.some(t => t.id === selectedTeamId))) {
    selectedTeamId = availableTeams[0].id;
  }

  // Sync age category with selected team if available
  $: selectedTeam = $teamsStore.find(t => t.id === selectedTeamId);
  $: selectedAcademy = $academiesStore.find(a => a.id === selectedAcademyId);

  $: targetCategory = selectedTeam ? selectedTeam.ageCategory : ageCategory;
  $: ageCheck = validatePlayerAge(birthDate, targetCategory);

  async function handleRegisterPlayer() {
    if (!fullName.trim()) {
      errorMessage = "Nama lengkap atlet wajib diisi";
      return;
    }

    if (!selectedAcademyId) {
      errorMessage = "Pilih akademi terlebih dahulu";
      return;
    }

    // Strict Enforcement
    if (!ageCheck.eligible) {
      errorMessage = ageCheck.message;
      return;
    }

    let teamIdToUse = selectedTeamId;
    let teamNameToUse = selectedTeam?.name;

    // If no team exists under academy, create one in backend first
    if (!teamIdToUse) {
      try {
        const newTeamPayload = {
          name: `${selectedAcademy?.name || 'Akademi'} ${ageCategory}`,
          ageCategory,
          headCoach: selectedAcademy?.ownerName || "Head Coach",
          coachLicense: "Lisensi Level 1 Nasional",
        };
        const teamRes = await apiFetch(`${API_BASE}/academies/${selectedAcademyId}/teams`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newTeamPayload),
        });
        const teamJson = await teamRes.json();
        const savedTeam: Team = teamJson.data || {
          ...newTeamPayload,
          id: "t-" + Date.now(),
          academyId: selectedAcademyId,
          academyName: selectedAcademy?.name,
          logoUrl: selectedAcademy?.logoUrl,
        };
        teamsStore.update(list => [...list, savedTeam]);
        teamIdToUse = savedTeam.id;
        teamNameToUse = savedTeam.name;
      } catch (teamErr) {
        teamIdToUse = $teamsStore[0]?.id || "team-1";
      }
    }

    const verificationNotes = verificationStatus === "APPROVED" 
      ? `Disahkan oleh Superadmin. Lolos verifikasi usia ${targetCategory} (${ageCheck.age} tahun).`
      : (documentDriveUrl.trim() ? "Menunggu verifikasi link Google Drive berkas oleh tim screening." : "Belum melampirkan berkas Google Drive.");

    // Persist to Backend API
    try {
      const res = await apiFetch(`${API_BASE}/players`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamId: teamIdToUse,
          fullName,
          nickname: nickname || fullName.split(" ")[0],
          birthPlace,
          birthDate,
          jerseyNumber: Number(jerseyNumber),
          position,
          transferStatus,
          originClub: originClub.trim() || undefined,
          photoUrl,
          documentDriveUrl: documentDriveUrl.trim() || undefined,
          verificationStatus,
          verificationNotes,
        }),
      });

      const json = await res.json();
      const savedPlayer: Player = json.data ? {
        ...json.data,
        teamName: teamNameToUse,
        academyName: selectedAcademy?.name,
        transferStatus,
        originClub: originClub.trim() || undefined,
      } : {
        id: "ply-" + Date.now(),
        teamId: teamIdToUse,
        teamName: teamNameToUse,
        academyName: selectedAcademy?.name,
        fullName,
        nickname: nickname || fullName.split(" ")[0],
        birthPlace,
        birthDate,
        jerseyNumber: Number(jerseyNumber),
        position,
        transferStatus,
        originClub: originClub.trim() || undefined,
        photoUrl,
        documentDriveUrl: documentDriveUrl.trim() || undefined,
        verificationStatus,
        verificationNotes,
      };

      playersStore.update(list => [savedPlayer, ...list]);
    } catch (err) {
      console.warn("Offline API mode fallback:", err);
    }

    onClose();
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
  <div class="glass-panel max-w-lg w-full rounded-3xl p-6 sm:p-8 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
      <div class="flex items-center space-x-2.5">
        <div class="w-9 h-9 rounded-xl bg-brand-500/20 border border-brand-400/30 flex items-center justify-center text-brand-300 font-bold">
          🏃
        </div>
        <div>
          <h3 class="text-base font-bold text-white font-heading">Tambah Pemain Baru (Superadmin)</h3>
          <p class="text-xs text-teal-200/60">Registrasi atlet langsung ke Akademi & Tim resmi</p>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold text-sm">✕</button>
    </div>

    {#if errorMessage}
      <div class="p-3.5 rounded-2xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-semibold leading-relaxed">
        {errorMessage}
      </div>
    {/if}

    <!-- Form -->
    <form on:submit|preventDefault={handleRegisterPlayer} class="space-y-3.5 text-xs">
      
      <!-- Akademi & Tim Selection -->
      <div class="p-3.5 rounded-2xl bg-navy-900/90 border border-brand-500/20 space-y-3">
        <div>
          <label class="font-semibold text-teal-200 block mb-1">Pilih Akademi / Klub Induk *</label>
          <select 
            bind:value={selectedAcademyId}
            class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-semibold focus:outline-none focus:border-brand-400"
          >
            {#each $academiesStore as acad}
              <option value={acad.id}>{acad.name} ({acad.city})</option>
            {/each}
          </select>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="font-semibold text-teal-200 block mb-1">Pilih Tim Kategori *</label>
            {#if availableTeams.length > 0}
              <select 
                bind:value={selectedTeamId}
                class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
              >
                {#each availableTeams as t}
                  <option value={t.id}>{t.name}</option>
                {/each}
              </select>
            {:else}
              <div class="text-[11px] text-amber-300/90 py-1.5 font-medium">
                Belum ada tim khusus, akan dibuat otomatis:
              </div>
            {/if}
          </div>

          <div>
            <label class="font-semibold text-teal-200 block mb-1">Kategori Usia</label>
            <select 
              bind:value={ageCategory}
              disabled={availableTeams.length > 0}
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-brand-400 disabled:opacity-60"
            >
              <option value="U10">U-10 (Maks 10 Thn)</option>
              <option value="U12">U-12 (Maks 12 Thn)</option>
              <option value="U14">U-14 (Maks 14 Thn)</option>
              <option value="U16">U-16 (Maks 16 Thn)</option>
              <option value="U18">U-18 (Maks 18 Thn)</option>
              <option value="SENIOR">Senior / Bebas</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Player Identity -->
      <div class="space-y-1">
        <label class="font-semibold text-teal-200">Nama Lengkap Atlet *</label>
        <input 
          type="text" 
          bind:value={fullName} 
          required 
          placeholder="Contoh: Muhammad Rizky Pratama" 
          class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
        />
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Nama Panggilan</label>
          <input 
            type="text" 
            bind:value={nickname} 
            placeholder="Rizky" 
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
          />
        </div>
        
        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Status Verifikasi *</label>
          <select 
            bind:value={verificationStatus}
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-emerald-300 font-bold focus:outline-none focus:border-brand-400"
          >
            <option value="APPROVED">✓ Langsung Disahkan (APPROVED)</option>
            <option value="PENDING">⏳ Menunggu Verifikasi (PENDING)</option>
          </select>
        </div>
      </div>

      <!-- Pas Foto Resmi Atlet via Google Drive / Upload -->
      <PlayerPhotoDriveInput 
        bind:value={photoUrl} 
        label="Pas Foto Resmi Atlet (Link Google Drive / Upload) *"
        playerName={fullName || "Atlet Baru"} 
      />

      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Tempat Lahir</label>
          <input 
            type="text" 
            bind:value={birthPlace} 
            required 
            placeholder="Jakarta / Mataram" 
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

      <!-- Real-Time Live Age Eligibility Checker Badge -->
      <div class="p-3.5 rounded-2xl border transition duration-200 {ageCheck.eligible ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200' : 'bg-rose-500/20 border-rose-400 text-rose-200'}">
        <div class="flex items-center justify-between font-bold text-xs">
          <span>{ageCheck.eligible ? '✅ Kualifikasi Usia Lolos' : '⛔ Diskualifikasi Usia'}</span>
          <span class="font-mono text-[11px] px-2 py-0.5 rounded bg-navy-950">
            Usia: {ageCheck.age} Tahun ({ageCheck.birthYear})
          </span>
        </div>
        <p class="text-[11px] mt-1 leading-relaxed opacity-90">
          {ageCheck.message}
        </p>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Nomor Punggung *</label>
          <input 
            type="number" 
            bind:value={jerseyNumber} 
            min="1" 
            max="99" 
            required 
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
          />
        </div>

        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Posisi Bermain *</label>
          <select 
            bind:value={position}
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
          >
            <option value="GK">GK - Goalkeeper (Kiper)</option>
            <option value="ANCHOR">ANCHOR - Pemain Bertahan</option>
            <option value="FLANK">FLANK - Pemain Sayap</option>
            <option value="PIVOT">PIVOT - Penyerang Depan</option>
          </select>
        </div>
      </div>

      <!-- Transfer & Mutation Status (Acuan Perpindahan Antar-Klub/Musim) -->
      <div class="p-3.5 rounded-2xl bg-navy-950/80 border border-brand-500/20 space-y-2.5">
        <div class="flex items-center space-x-1.5">
          <span>🏛️</span>
          <label class="font-semibold text-teal-200 text-xs">Status Mutasi & Rekam Jejak Klub (Paspor Atlet)</label>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div class="space-y-1">
            <label class="text-[11px] text-teal-300/80">Status Pendaftaran</label>
            <select 
              bind:value={transferStatus}
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-xs text-white font-bold focus:outline-none focus:border-brand-400"
            >
              <option value="HOMEGROWN">🏠 Homegrown (Binaan Asli Klub)</option>
              <option value="TRANSFERRED">🔄 Transfer Masuk (Pemain Baru)</option>
              <option value="LOAN">⏱️ Pinjaman (Loan)</option>
              <option value="FREE_AGENT">🟢 Bebas Transfer</option>
            </select>
          </div>

          <div class="space-y-1">
            <label class="text-[11px] text-teal-300/80">Klub Asal Sebelumnya (Jika Ada)</label>
            <input 
              type="text" 
              bind:value={originClub} 
              placeholder="Contoh: Akademi Futsal Sebelumnya" 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-400"
            />
          </div>
        </div>
      </div>

      <!-- Google Drive Document Link Section -->
      <div class="space-y-2 p-4 rounded-2xl bg-navy-950/80 border border-brand-500/20">
        <div class="flex items-center space-x-2">
          <span class="text-base">📁</span>
          <label class="font-bold text-teal-200 text-xs">Link Google Drive Berkas Atlet (Akta / KK / NISN)</label>
        </div>
        <p class="text-[11px] text-teal-300/60 leading-relaxed">
          Tempelkan link folder Google Drive (pastikan izin akses diatur ke <em>"Siapa saja yang memiliki link dapat melihat"</em>). Berkas ini akan dibuka oleh tim verifikator screening asosiasi.
        </p>
        <div class="flex space-x-2">
          <input 
            type="url" 
            bind:value={documentDriveUrl} 
            placeholder="Contoh: https://drive.google.com/drive/folders/1aBc..." 
            class="flex-1 bg-navy-900 border border-brand-500/25 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-400"
          />
          {#if documentDriveUrl}
            <a 
              href={documentDriveUrl} 
              target="_blank" 
              rel="noreferrer" 
              class="px-3.5 py-2 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 font-bold text-xs border border-brand-500/30 transition flex items-center space-x-1"
            >
              <span>Tes Link ↗</span>
            </a>
          {/if}
        </div>
      </div>

      <!-- Status Screening Awal -->
      <div class="space-y-1">
        <label class="font-semibold text-teal-200">Status Verifikasi Dokumen</label>
        <select 
          bind:value={verificationStatus}
          class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-xs text-white font-bold focus:outline-none focus:border-brand-400"
        >
          <option value="PENDING">⏳ PENDING (Perlu Pemeriksaan Dokumen Screening)</option>
          <option value="APPROVED">✓ APPROVED (Disetujui / Terverifikasi Langsung)</option>
        </select>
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
          disabled={!ageCheck.eligible}
          class="px-5 py-2.5 rounded-xl font-black text-xs transition shadow-lg flex items-center space-x-1.5 {!ageCheck.eligible ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-50' : 'bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 text-navy-950 hover:from-brand-500 hover:to-brand-300 shadow-brand-500/25'}"
        >
          <span>{!ageCheck.eligible ? '⛔ Usia Melebihi Batas' : '✓ Simpan & Daftarkan Atlet'}</span>
        </button>
      </div>

    </form>
  </div>
</div>

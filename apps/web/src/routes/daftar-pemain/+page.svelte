<script lang="ts">
  import { goto } from "$app/navigation";
  import { registerPlayerAccountApi } from "$lib/api";
  import { setSession } from "$lib/stores/auth";
  import { academiesStore, teamsStore } from "$lib/stores/futsal";
  import { validatePlayerAge } from "$lib/age-validator";
  import { compressImageToWebp } from "$lib/image-utils";

  export let data: any = undefined;
  export let params: any = undefined;

  let email = "";
  let password = "";
  let phone = "";

  let selectedEntityType: "ALL" | "ACADEMY" | "SCHOOL" | "CLUB" = "ALL";
  let selectedAcademyId = "";
  let teamId = "";
  let schoolLevel: "" | "SD" | "SMP" | "SMA" | "KULIAH" | "UMUM" = "";
  let currentSchoolId = "";
  let fullName = "";
  let nickname = "";
  let nisn = "";
  let birthPlace = "";
  let birthDate = "2010-05-12";
  let jerseyNumber = 10;
  let position: "GK" | "ANCHOR" | "FLANK" | "PIVOT" = "FLANK";

  let photoUrl = "";
  let photoMeta = "";
  let photoMode: "webp" | "url" = "webp";
  let documentDriveUrl = "";
  let documentAkteUrl = "";
  let documentKkUrl = "";
  let documentNisnUrl = "";

  let isCompressing = false;
  let isSubmitting = false;
  let errorMessage = "";
  let successMessage = "";

  $: filteredAcademies = selectedEntityType === "ALL"
    ? $academiesStore
    : $academiesStore.filter((a) => (a.entityType || "ACADEMY") === selectedEntityType);

  $: schoolList = $academiesStore.filter((a) => a.entityType === "SCHOOL");

  $: filteredTeams = selectedAcademyId
    ? $teamsStore.filter((t) => t.academyId === selectedAcademyId)
    : $teamsStore.filter((t) => filteredAcademies.some((a) => a.id === t.academyId));

  $: if (filteredTeams.length > 0 && !filteredTeams.some((t) => t.id === teamId)) {
    teamId = filteredTeams[0].id;
  }

  $: selectedTeam = $teamsStore.find((t) => t.id === teamId);
  $: ageCheck = validatePlayerAge(birthDate, selectedTeam?.ageCategory || "U16");

  async function handlePhotoUpload(event: Event) {
    errorMessage = "";
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    isCompressing = true;
    try {
      const compressed = await compressImageToWebp(file, 400, 0.72, 90_000);
      photoUrl = compressed.dataUrl;
      photoMeta = `WebP ${compressed.width}×${compressed.height}px (${compressed.sizeKB} KB)`;
    } catch (err: any) {
      errorMessage = err?.message || "Gagal mengompres foto ke WebP.";
    } finally {
      isCompressing = false;
    }
  }

  async function handleSubmit() {
    errorMessage = "";
    if (!teamId) {
      errorMessage = "Silakan pilih tim / kategori usia terlebih dahulu.";
      return;
    }
    if (!ageCheck.eligible) {
      errorMessage = ageCheck.message;
      return;
    }

    isSubmitting = true;
    const res = await registerPlayerAccountApi({
      email: email.trim().toLowerCase(),
      password: password.trim(),
      phone: phone.trim() || undefined,
      teamId,
      fullName: fullName.trim(),
      nickname: nickname.trim() || undefined,
      nisn: nisn.trim() || undefined,
      birthPlace: birthPlace.trim(),
      birthDate,
      jerseyNumber: Number(jerseyNumber),
      position,
      schoolLevel: schoolLevel || undefined,
      currentSchoolId: currentSchoolId || undefined,
      photoUrl: photoUrl.trim() || undefined,
      documentDriveUrl: documentDriveUrl.trim() || undefined,
      documentAkteUrl: documentAkteUrl.trim() || undefined,
      documentKkUrl: documentKkUrl.trim() || undefined,
      documentNisnUrl: documentNisnUrl.trim() || undefined,
    });
    isSubmitting = false;

    if (!res.success || !res.data) {
      errorMessage = res.message || "Pendaftaran gagal. Periksa kembali data Anda.";
      return;
    }

    setSession({
      id: res.data.user.id,
      name: res.data.user.name,
      email: res.data.user.email,
      role: "PLAYER",
      academyId: res.data.user.academyId,
      academyName: res.data.user.academyName,
      playerId: res.data.user.playerId,
      token: res.data.token,
    });

    successMessage = "Akun & profil pemain berhasil dibuat! Mengarahkan ke Portal Pemain...";
    setTimeout(() => goto("/player"), 900);
  }
</script>

<svelte:head>
  <title>Daftar Akun Pemain | Paser Futsal Dev</title>
</svelte:head>

<div class="max-w-2xl mx-auto px-4 pt-28 pb-16">
  <div class="bg-navy-950/95 border border-brand-500/25 rounded-3xl p-6 sm:p-8 shadow-2xl text-slate-100 space-y-6">
    <div class="text-center space-y-2">
      <span class="px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 text-[11px] font-bold uppercase tracking-wider border border-cyan-400/30">
        Registrasi Mandiri Atlet
      </span>
      <h1 class="text-2xl sm:text-3xl font-black text-white font-heading">Buat Akun Pemain</h1>
      <p class="text-xs text-teal-200/70 max-w-md mx-auto">
        Isi data diri Anda sekali, foto otomatis dikompres ke WebP hemat storage (≤ 400×400 px), dan dokumen identitas disimpan lewat tautan Google Drive.
      </p>
    </div>

    {#if successMessage}
      <div class="p-6 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-center space-y-2">
        <div class="text-3xl text-emerald-300">✓</div>
        <p class="text-sm font-bold text-white">{successMessage}</p>
      </div>
    {:else}
      <form on:submit|preventDefault={handleSubmit} class="space-y-5 text-xs">
        {#if errorMessage}
          <div class="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 font-semibold">
            {errorMessage}
          </div>
        {/if}

        <!-- 1. Akun Login -->
        <div class="space-y-3 pb-4 border-b border-brand-500/15">
          <h2 class="text-xs font-black uppercase tracking-wider text-brand-300">1. Akun Login Pemain</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="email" class="block font-semibold text-teal-200 mb-1">Email *</label>
              <input id="email" type="email" bind:value={email} required placeholder="pemain@email.com" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
            </div>
            <div>
              <label for="phone" class="block font-semibold text-teal-200 mb-1">No. WhatsApp / Wali</label>
              <input id="phone" type="tel" bind:value={phone} placeholder="081234567890" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
            </div>
          </div>
          <div>
            <label for="password" class="block font-semibold text-teal-200 mb-1">Kata Sandi (minimal 6 karakter) *</label>
            <input id="password" type="password" bind:value={password} minlength="6" required placeholder="••••••••" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
          </div>
        </div>

        <!-- 2. Akademi / Sekolah & Tim -->
        <div class="space-y-3 pb-4 border-b border-brand-500/15">
          <h2 class="text-xs font-black uppercase tracking-wider text-brand-300">2. Akademi / Sekolah & Kategori Usia</h2>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label for="entityFilter" class="block font-semibold text-teal-200 mb-1">Tipe Tim Utama</label>
              <select id="entityFilter" bind:value={selectedEntityType} class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400">
                <option value="ALL">Semua</option>
                <option value="ACADEMY">Akademi</option>
                <option value="SCHOOL">Sekolah</option>
                <option value="CLUB">Klub Umum</option>
              </select>
            </div>
            <div>
              <label for="academy" class="block font-semibold text-teal-200 mb-1">Akademi / Sekolah</label>
              <select id="academy" bind:value={selectedAcademyId} class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400">
                <option value="">-- Semua --</option>
                {#each filteredAcademies as acad}
                  <option value={acad.id}>{acad.name}</option>
                {/each}
              </select>
            </div>
            <div>
              <label for="team" class="block font-semibold text-teal-200 mb-1">Tim / Kelompok Usia *</label>
              <select id="team" bind:value={teamId} required class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400">
                {#each filteredTeams as t}
                  <option value={t.id}>{t.name} ({t.ageCategory})</option>
                {/each}
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label for="schoolLevel" class="block font-semibold text-teal-200 mb-1">Jenjang Pendidikan Saat Ini (opsional)</label>
              <select id="schoolLevel" bind:value={schoolLevel} class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400">
                <option value="">-- Belum diisi --</option>
                <option value="SD">SD / Sederajat</option>
                <option value="SMP">SMP / Sederajat</option>
                <option value="SMA">SMA / SMK / Sederajat</option>
                <option value="KULIAH">Perguruan Tinggi</option>
                <option value="UMUM">Umum / Non-Pelajar</option>
              </select>
            </div>
            <div>
              <label for="currentSchool" class="block font-semibold text-teal-200 mb-1">Sekolah Saat Ini (jika ikut turnamen sekolah)</label>
              <select id="currentSchool" bind:value={currentSchoolId} class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400">
                <option value="">-- Tidak dipilih --</option>
                {#each schoolList as sch}
                  <option value={sch.id}>{sch.name}</option>
                {/each}
              </select>
            </div>
          </div>
        </div>

        <!-- 3. Biodata Pemain -->
        <div class="space-y-3 pb-4 border-b border-brand-500/15">
          <h2 class="text-xs font-black uppercase tracking-wider text-brand-300">3. Biodata Pemain</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="fullName" class="block font-semibold text-teal-200 mb-1">Nama Lengkap (sesuai Akte/KK) *</label>
              <input id="fullName" type="text" bind:value={fullName} required placeholder="Contoh: Muhammad Rizky" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
            </div>
            <div>
              <label for="nickname" class="block font-semibold text-teal-200 mb-1">Nama Panggilan</label>
              <input id="nickname" type="text" bind:value={nickname} placeholder="Rizky" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label for="birthPlace" class="block font-semibold text-teal-200 mb-1">Tempat Lahir *</label>
              <input id="birthPlace" type="text" bind:value={birthPlace} required placeholder="Tanah Grogot" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
            </div>
            <div>
              <label for="birthDate" class="block font-semibold text-teal-200 mb-1">Tanggal Lahir *</label>
              <input id="birthDate" type="date" bind:value={birthDate} required class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
            </div>
            <div>
              <label for="nisn" class="block font-semibold text-teal-200 mb-1">NISN (opsional)</label>
              <input id="nisn" type="text" bind:value={nisn} placeholder="0101234567" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
            </div>
          </div>

          <div class="p-3 rounded-xl border text-[11px] font-semibold {ageCheck.eligible ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300' : 'bg-rose-500/10 border-rose-400/30 text-rose-300'}">
            {ageCheck.eligible ? `✓ Memenuhi syarat usia ${selectedTeam?.ageCategory || 'U16'} (${ageCheck.age} thn)` : `⚠ ${ageCheck.message}`}
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label for="position" class="block font-semibold text-teal-200 mb-1">Posisi Bermain *</label>
              <select id="position" bind:value={position} class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400">
                <option value="GK">GK (Penjaga Gawang)</option>
                <option value="ANCHOR">ANCHOR (Pivot Bertahan)</option>
                <option value="FLANK">FLANK (Sayap)</option>
                <option value="PIVOT">PIVOT (Penyerang)</option>
              </select>
            </div>
            <div>
              <label for="jersey" class="block font-semibold text-teal-200 mb-1">Nomor Punggung *</label>
              <input id="jersey" type="number" min="1" max="99" bind:value={jerseyNumber} required class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
            </div>
          </div>
        </div>

        <!-- 4. Foto (WebP Compressor) & Berkas Drive -->
        <div class="space-y-3">
          <h2 class="text-xs font-black uppercase tracking-wider text-brand-300">4. Foto Profil (WebP) & Berkas Identitas</h2>

          <div class="flex items-center space-x-2">
            <button type="button" on:click={() => (photoMode = "webp")} class="px-3 py-1.5 rounded-lg font-bold border {photoMode === 'webp' ? 'bg-brand-500/20 border-brand-400 text-brand-300' : 'bg-navy-900 border-brand-500/20 text-teal-200/70'}">
              Kompres ke WebP
            </button>
            <button type="button" on:click={() => (photoMode = "url")} class="px-3 py-1.5 rounded-lg font-bold border {photoMode === 'url' ? 'bg-brand-500/20 border-brand-400 text-brand-300' : 'bg-navy-900 border-brand-500/20 text-teal-200/70'}">
              Tautan URL / Drive
            </button>
          </div>

          {#if photoMode === "webp"}
            <div class="flex items-center space-x-4 p-3 rounded-2xl bg-navy-900 border border-brand-500/20">
              {#if photoUrl}
                <img src={photoUrl} alt="Preview foto pemain" class="w-16 h-16 rounded-xl object-cover border border-brand-400" />
              {:else}
                <div class="w-16 h-16 rounded-xl bg-navy-950 border border-dashed border-brand-500/30 flex items-center justify-center text-teal-300/50 text-lg">
                  📷
                </div>
              {/if}
              <div class="flex-1 space-y-1">
                <input type="file" accept="image/*" on:change={handlePhotoUpload} class="text-[11px] text-teal-100 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-brand-500/20 file:text-brand-300 file:font-bold" />
                <p class="text-[10px] text-teal-200/60">
                  {#if isCompressing}
                    Mengompres ke WebP...
                  {:else if photoMeta}
                    ✓ Tersimpan sebagai {photoMeta}
                  {:else}
                    Otomatis dikompres ke WebP ≤ 400×400 px (±20–40 KB).
                  {/if}
                </p>
              </div>
            </div>
          {:else}
            <input type="url" bind:value={photoUrl} placeholder="https://drive.google.com/..." class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
          {/if}

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label for="driveAll" class="block font-semibold text-teal-200 mb-1">Link Folder Google Drive Berkas</label>
              <input id="driveAll" type="url" bind:value={documentDriveUrl} placeholder="https://drive.google.com/..." class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400" />
            </div>
            <div>
              <label for="akte" class="block font-semibold text-teal-200 mb-1">Link Akte Kelahiran (opsional)</label>
              <input id="akte" type="url" bind:value={documentAkteUrl} placeholder="https://drive.google.com/..." class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400" />
            </div>
            <div>
              <label for="kk" class="block font-semibold text-teal-200 mb-1">Link Kartu Keluarga (opsional)</label>
              <input id="kk" type="url" bind:value={documentKkUrl} placeholder="https://drive.google.com/..." class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400" />
            </div>
            <div>
              <label for="nisnDoc" class="block font-semibold text-teal-200 mb-1">Link Bukti NISN (opsional)</label>
              <input id="nisnDoc" type="url" bind:value={documentNisnUrl} placeholder="https://drive.google.com/..." class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400" />
            </div>
          </div>
          <p class="text-[10px] text-teal-300/60">
            Dokumen identitas tidak disimpan sebagai file di server agar storage tetap hemat. Pastikan akses link Google Drive disetel ke "Siapa saja yang memiliki link".
          </p>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || isCompressing || !ageCheck.eligible}
          class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-600 via-brand-500 to-teal-400 text-navy-950 font-black text-xs shadow-xl shadow-brand-500/25 hover:opacity-95 transition disabled:opacity-50"
        >
          {isSubmitting ? "Mendaftarkan Akun..." : "Daftar & Ajukan Verifikasi"}
        </button>

        <p class="text-center text-[11px] text-teal-300/70">
          Sudah punya akun pemain?
          <a href="/login" class="text-brand-300 font-bold hover:underline">Masuk di sini</a>
        </p>
      </form>
    {/if}
  </div>
</div>

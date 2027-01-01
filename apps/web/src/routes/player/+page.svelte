<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { authStore, logoutUser } from "$lib/stores/auth";
  import { teamsStore } from "$lib/stores/futsal";
  import { fetchMyPlayerProfileApi, updateMyPlayerProfileApi } from "$lib/api";
  import { compressImageToWebp } from "$lib/image-utils";
  import { validatePlayerAge } from "$lib/age-validator";
  import PlayerIdCardModal from "$lib/components/admin/PlayerIdCardModal.svelte";
  import type { Player } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  let player: (Player & { ageCategory?: string }) | null = null;
  let isLoading = true;
  let isSaving = false;
  let isCompressing = false;
  let showKtaModal = false;
  let message = "";
  let errorMessage = "";
  let photoMeta = "";

  // Editable form state
  let fullName = "";
  let nickname = "";
  let nisn = "";
  let birthPlace = "";
  let birthDate = "";
  let jerseyNumber = 10;
  let position: "GK" | "ANCHOR" | "FLANK" | "PIVOT" = "FLANK";
  let teamId = "";
  let photoUrl = "";
  let documentDriveUrl = "";
  let documentAkteUrl = "";
  let documentKkUrl = "";
  let documentNisnUrl = "";

  function hydrateForm(p: Player & { ageCategory?: string }) {
    player = p;
    fullName = p.fullName || "";
    nickname = p.nickname || "";
    nisn = p.nisn || "";
    birthPlace = p.birthPlace || "";
    birthDate = p.birthDate || "";
    jerseyNumber = Number(p.jerseyNumber || 10);
    position = (p.position || "FLANK") as any;
    teamId = p.teamId || "";
    photoUrl = p.photoUrl || "";
    documentDriveUrl = p.documentDriveUrl || "";
    documentAkteUrl = p.documentAkteUrl || "";
    documentKkUrl = p.documentKkUrl || "";
    documentNisnUrl = p.documentNisnUrl || "";
  }

  onMount(async () => {
    if (!$authStore) {
      goto("/login");
      return;
    }
    if ($authStore.role !== "PLAYER") {
      goto($authStore.role === "ACADEMY_ADMIN" ? "/manager" : "/admin");
      return;
    }
    const res = await fetchMyPlayerProfileApi();
    if (res.success && res.data) {
      hydrateForm(res.data);
    } else {
      errorMessage = res.message || "Gagal memuat profil pemain.";
    }
    isLoading = false;
  });

  $: selectedTeam = $teamsStore.find((t) => t.id === teamId);
  $: ageCheck = validatePlayerAge(birthDate, selectedTeam?.ageCategory || player?.ageCategory || "U16");

  async function handlePhotoUpload(event: Event) {
    errorMessage = "";
    const file = (event.target as HTMLInputElement).files?.[0];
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

  async function handleSave() {
    message = "";
    errorMessage = "";
    if (!ageCheck.eligible) {
      errorMessage = ageCheck.message;
      return;
    }
    isSaving = true;
    const res = await updateMyPlayerProfileApi({
      teamId,
      fullName: fullName.trim(),
      nickname: nickname.trim(),
      nisn: nisn.trim(),
      birthPlace: birthPlace.trim(),
      birthDate,
      jerseyNumber: Number(jerseyNumber),
      position,
      photoUrl: photoUrl.trim(),
      documentDriveUrl: documentDriveUrl.trim(),
      documentAkteUrl: documentAkteUrl.trim(),
      documentKkUrl: documentKkUrl.trim(),
      documentNisnUrl: documentNisnUrl.trim(),
    });
    isSaving = false;

    if (!res.success || !res.data) {
      errorMessage = res.message || "Gagal menyimpan perubahan profil.";
      return;
    }
    hydrateForm(res.data);
    message = res.message || "Profil berhasil diperbarui.";
  }

  function handleLogout() {
    logoutUser();
    goto("/login");
  }
</script>

<svelte:head>
  <title>Portal Pemain | Paser Futsal Dev</title>
</svelte:head>

<div class="max-w-3xl mx-auto px-4 pt-28 pb-16 space-y-6">
  <div class="bg-navy-950/95 border border-brand-500/25 rounded-3xl p-6 sm:p-8 shadow-2xl text-slate-100 space-y-6">
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        {#if photoUrl}
          <img src={photoUrl} alt={fullName} class="w-14 h-14 rounded-2xl object-cover border-2 border-brand-400" />
        {:else}
          <div class="w-14 h-14 rounded-2xl bg-navy-900 border border-brand-500/30 flex items-center justify-center text-xl">⚽</div>
        {/if}
        <div>
          <h1 class="text-xl font-black text-white font-heading">{player?.fullName || $authStore?.name || "Portal Pemain"}</h1>
          <p class="text-xs text-teal-200/70">{player?.teamName || "Memuat tim..."} • {$authStore?.email}</p>
        </div>
      </div>

      <div class="flex items-center space-x-2">
        {#if player?.verificationStatus === "APPROVED"}
          <button
            type="button"
            on:click={() => (showKtaModal = true)}
            class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 font-black text-xs"
          >
            🪪 KTA Digital QR
          </button>
        {/if}
        <button
          type="button"
          on:click={handleLogout}
          class="px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-bold text-xs hover:bg-rose-500/25"
        >
          Keluar
        </button>
      </div>
    </div>

    {#if isLoading}
      <p class="text-xs text-teal-200/70 text-center py-8">Memuat profil pemain...</p>
    {:else if player}
      <!-- Verification Status Card -->
      <div
        class="p-4 rounded-2xl border space-y-1 {player.verificationStatus === 'APPROVED'
          ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-200'
          : player.verificationStatus === 'REJECTED'
            ? 'bg-rose-500/10 border-rose-400/40 text-rose-200'
            : 'bg-amber-500/10 border-amber-400/40 text-amber-200'}"
      >
        <div class="flex items-center justify-between">
          <span class="text-xs font-black uppercase tracking-wider">
            Status Verifikasi: {player.verificationStatus}
          </span>
          <span class="text-[10px] font-mono opacity-80">ID: {player.id.slice(0, 8)}</span>
        </div>
        <p class="text-xs opacity-90">{player.verificationNotes || "Menunggu pemeriksaan dokumen oleh Superadmin / Panpel."}</p>
      </div>

      {#if message}
        <div class="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-semibold">
          {message}
        </div>
      {/if}
      {#if errorMessage}
        <div class="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-semibold">
          {errorMessage}
        </div>
      {/if}

      <form on:submit|preventDefault={handleSave} class="space-y-4 text-xs">
        <div class="flex items-center space-x-3 p-3 rounded-2xl bg-navy-900 border border-brand-500/20">
          <div class="flex-1 space-y-1">
            <label for="playerPhoto" class="block font-bold text-teal-200">Ganti Foto (Otomatis WebP ≤ 400×400 px)</label>
            <input id="playerPhoto" type="file" accept="image/*" on:change={handlePhotoUpload} class="text-[11px] text-teal-100 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-brand-500/20 file:text-brand-300 file:font-bold" />
            {#if isCompressing}
              <p class="text-[10px] text-amber-300">Mengompres ke WebP...</p>
            {:else if photoMeta}
              <p class="text-[10px] text-emerald-300">✓ {photoMeta}</p>
            {/if}
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="editFullName" class="block font-semibold text-teal-200 mb-1">Nama Lengkap *</label>
            <input id="editFullName" type="text" bind:value={fullName} required class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white" />
          </div>
          <div>
            <label for="editNick" class="block font-semibold text-teal-200 mb-1">Nama Panggilan</label>
            <input id="editNick" type="text" bind:value={nickname} class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white" />
          </div>
          <div>
            <label for="editBirthPlace" class="block font-semibold text-teal-200 mb-1">Tempat Lahir *</label>
            <input id="editBirthPlace" type="text" bind:value={birthPlace} required class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white" />
          </div>
          <div>
            <label for="editBirthDate" class="block font-semibold text-teal-200 mb-1">Tanggal Lahir *</label>
            <input id="editBirthDate" type="date" bind:value={birthDate} required class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white" />
          </div>
          <div>
            <label for="editNisn" class="block font-semibold text-teal-200 mb-1">NISN</label>
            <input id="editNisn" type="text" bind:value={nisn} class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white" />
          </div>
          <div>
            <label for="editTeam" class="block font-semibold text-teal-200 mb-1">Tim / Kategori Usia *</label>
            <select id="editTeam" bind:value={teamId} class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white">
              {#each $teamsStore as t}
                <option value={t.id}>{t.name} ({t.ageCategory})</option>
              {/each}
            </select>
          </div>
          <div>
            <label for="editPos" class="block font-semibold text-teal-200 mb-1">Posisi</label>
            <select id="editPos" bind:value={position} class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white">
              <option value="GK">GK</option>
              <option value="ANCHOR">ANCHOR</option>
              <option value="FLANK">FLANK</option>
              <option value="PIVOT">PIVOT</option>
            </select>
          </div>
          <div>
            <label for="editJersey" class="block font-semibold text-teal-200 mb-1">No. Punggung</label>
            <input id="editJersey" type="number" min="1" max="99" bind:value={jerseyNumber} class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-brand-500/15">
          <div>
            <label for="editDrive" class="block font-semibold text-teal-200 mb-1">Link Folder Google Drive</label>
            <input id="editDrive" type="url" bind:value={documentDriveUrl} placeholder="https://drive.google.com/..." class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white" />
          </div>
          <div>
            <label for="editAkte" class="block font-semibold text-teal-200 mb-1">Link Akte Kelahiran</label>
            <input id="editAkte" type="url" bind:value={documentAkteUrl} placeholder="https://drive.google.com/..." class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white" />
          </div>
          <div>
            <label for="editKk" class="block font-semibold text-teal-200 mb-1">Link Kartu Keluarga</label>
            <input id="editKk" type="url" bind:value={documentKkUrl} placeholder="https://drive.google.com/..." class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white" />
          </div>
          <div>
            <label for="editNisnDoc" class="block font-semibold text-teal-200 mb-1">Link Bukti NISN</label>
            <input id="editNisnDoc" type="url" bind:value={documentNisnUrl} placeholder="https://drive.google.com/..." class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white" />
          </div>
        </div>

        <p class="text-[10px] text-amber-300/80">
          Catatan: mengubah nama, TTL, NISN, tim, atau link dokumen setelah status <strong>APPROVED</strong> akan mengembalikan status ke <strong>PENDING</strong> untuk verifikasi ulang oleh admin.
        </p>

        <button
          type="submit"
          disabled={isSaving || isCompressing || !ageCheck.eligible}
          class="w-full py-3 rounded-2xl bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 font-black text-xs shadow-lg transition disabled:opacity-50"
        >
          {isSaving ? "Menyimpan..." : "Simpan Perubahan Profil"}
        </button>
      </form>
    {/if}
  </div>
</div>

{#if showKtaModal && player}
  <PlayerIdCardModal {player} onClose={() => (showKtaModal = false)} />
{/if}

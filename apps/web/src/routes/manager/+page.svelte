<script lang="ts">
  import PlayerIdCardModal from "$lib/components/admin/PlayerIdCardModal.svelte";
  import MatchDspSubmissionModal from "$lib/components/manager/MatchDspSubmissionModal.svelte";
  import LogoSelectorModal from "$lib/components/LogoSelectorModal.svelte";
  import { authStore } from "$lib/stores/auth";
  import { playersStore, academiesStore, teamsStore, matchesStore, matchReportsStore, ageCategoriesStore } from "$lib/stores/futsal";
  import type { Player, Match } from "$lib/types";
  import { validatePlayerAge } from "$lib/age-validator";

  export let data: any = undefined;
  export let params: any = undefined;

  let selectedKtaPlayer: Player | null = null;
  let selectedDspMatch: Match | null = null;
  let selectedDspSide: "teamA" | "teamB" = "teamA";
  let showLogoModal = false;
  let selectedAcademyId = "";

  $: isSuperAdmin = $authStore?.role === "SUPERADMIN" || $authStore?.role === "OPERATOR";

  $: currentAcademy = (selectedAcademyId ? $academiesStore.find(a => a.id === selectedAcademyId) : null)
    || ($authStore?.academyId ? $academiesStore.find(a => a.id === $authStore.academyId) : null)
    || ($authStore?.academyName ? $academiesStore.find(a => a.name.toLowerCase().includes($authStore.academyName!.toLowerCase())) : null)
    || $academiesStore.find(a => a.name.includes("TPFA"))
    || $academiesStore[0];
  $: academyLogo = currentAcademy?.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";

  $: myTeams = $teamsStore.filter(t => t.academyId === currentAcademy?.id || (currentAcademy && t.name.toLowerCase().includes(currentAcademy.name.toLowerCase())));
  $: myTeamIds = new Set(myTeams.map(t => t.id));

  let showAllLeagueMatches = false;

  function getMatchTeamSide(match: Match): { teamSide: "teamA" | "teamB", teamName: string, teamId: string, isParticipant: boolean } {
    if (!currentAcademy) return { teamSide: "teamA", teamName: match.homeTeam.name, teamId: match.homeTeam.id, isParticipant: true };
    const acadName = currentAcademy.name.toLowerCase();
    const isHome = myTeamIds.has(match.homeTeam.id) || (match.homeTeam.name && match.homeTeam.name.toLowerCase().includes(acadName));
    const isAway = myTeamIds.has(match.awayTeam.id) || (match.awayTeam.name && match.awayTeam.name.toLowerCase().includes(acadName));
    
    if (isHome) {
      return { teamSide: "teamA", teamName: match.homeTeam.name, teamId: match.homeTeam.id, isParticipant: true };
    }
    if (isAway) {
      return { teamSide: "teamB", teamName: match.awayTeam.name, teamId: match.awayTeam.id, isParticipant: true };
    }
    return { teamSide: "teamA", teamName: match.homeTeam.name, teamId: match.homeTeam.id, isParticipant: false };
  }

  // Filter matches for current academy
  $: myMatches = $matchesStore.filter(m => {
    if (showAllLeagueMatches) return true;
    const side = getMatchTeamSide(m);
    return side.isParticipant;
  });

  function handleSaveAcademyLogo(newUrl: string) {
    if (currentAcademy) {
      academiesStore.update(list => list.map(a => a.id === currentAcademy.id ? { ...a, logoUrl: newUrl } : a));
      teamsStore.update(list => list.map(t => t.academyId === currentAcademy.id ? { ...t, logoUrl: newUrl } : t));
      fetch(`http://localhost:3001/api/academies/${currentAcademy.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logoUrl: newUrl }),
      }).catch(() => {});
    }
    showLogoModal = false;
  }

  let newPlayerName = "";
  let newPlayerDob = "2010-05-12";
  let newJersey = 14;
  let newPosition: Player["position"] = "FLANK";
  let newCategory = "U-16";
  let newDriveUrl = "";
  let uploadSuccess = false;
  let validationError = "";

  $: ageCheck = validatePlayerAge(newPlayerDob, newCategory);

  // Transfer / Mutasi State
  let showTransferModal = false;
  let transferPlayerName = "";
  let transferOriginClub = "Black Steel FC";
  let transferDocAttached = false;
  let transferSuccess = false;

  async function handleRegisterPlayer() {
    if (!ageCheck.eligible) {
      validationError = ageCheck.message;
      return;
    }

    if (!newPlayerName.trim()) return;

    const newPlayer: Player = {
      id: "ply-" + Date.now(),
      teamId: "team-1",
      teamName: `Vamos Academy ${newCategory}`,
      fullName: newPlayerName,
      nickname: newPlayerName.split(" ")[0],
      birthPlace: "Mataram",
      birthDate: newPlayerDob,
      jerseyNumber: Number(newJersey),
      position: newPosition,
      photoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      documentDriveUrl: newDriveUrl.trim() || undefined,
      verificationStatus: "PENDING",
      verificationNotes: newDriveUrl.trim() 
        ? `Pengajuan manajer dengan berkas Google Drive (Usia: ${ageCheck.age} thn). Menunggu screening asosiasi.`
        : `Pengajuan manajer (Belum lampirkan Google Drive). Menunggu screening asosiasi.`,
    };

    playersStore.update(list => [newPlayer, ...list]);
    uploadSuccess = true;
    validationError = "";
    newPlayerName = "";
    newDriveUrl = "";

    try {
      await fetch("http://localhost:3001/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamId: "team-1",
          fullName: newPlayer.fullName,
          nickname: newPlayer.nickname,
          birthPlace: newPlayer.birthPlace,
          birthDate: newPlayer.birthDate,
          jerseyNumber: newPlayer.jerseyNumber,
          position: newPlayer.position,
          photoUrl: newPlayer.photoUrl,
          documentDriveUrl: newPlayer.documentDriveUrl,
          verificationStatus: "PENDING",
          verificationNotes: newPlayer.verificationNotes,
        }),
      });
    } catch {
      // offline
    }
  }

  function handleRequestTransfer() {
    if (!transferPlayerName.trim()) return;
    transferSuccess = true;
    setTimeout(() => {
      transferSuccess = false;
      showTransferModal = false;
      transferPlayerName = "";
    }, 2000);
  }
</script>

<svelte:head>
  <title>Portal Manajer Tim | AAFI Superadmin</title>
</svelte:head>

<div class="space-y-8">
  <!-- Superadmin Switcher Banner -->
  {#if isSuperAdmin}
    <div class="p-4 rounded-2xl bg-brand-500/10 border border-brand-400/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-lg">
      <div class="flex items-center space-x-2.5">
        <span class="w-8 h-8 rounded-xl bg-brand-500/20 text-brand-300 font-bold flex items-center justify-center text-sm border border-brand-400/30">
          🛡️
        </span>
        <div>
          <div class="text-xs font-bold text-white flex items-center space-x-2">
            <span>Akses Penuh Super Admin & Panitia</span>
            <span class="px-2 py-0.2 bg-brand-500/20 text-brand-300 text-[10px] rounded border border-brand-400/30 font-mono">ALL ACCESS</span>
          </div>
          <p class="text-[11px] text-teal-200/60">Anda dapat beralih ke klub manapun untuk memverifikasi dan menginputkan DSP resmi liga</p>
        </div>
      </div>

      <div class="flex items-center space-x-2 w-full sm:w-auto">
        <span class="text-xs text-teal-300/80 font-semibold whitespace-nowrap">Pilih Klub:</span>
        <select 
          bind:value={selectedAcademyId}
          class="bg-navy-900 border border-brand-500/40 rounded-xl px-3 py-1.5 text-xs text-brand-300 font-bold focus:outline-none focus:border-brand-400 w-full sm:w-64"
        >
          {#each $academiesStore as acad}
            <option value={acad.id}>{acad.name} ({acad.city})</option>
          {/each}
        </select>
      </div>
    </div>
  {/if}

  <!-- Manager Banner -->
  <div class="glass-panel p-6 sm:p-8 rounded-3xl border border-brand-500/25 shadow-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
    <div class="flex items-center space-x-4">
      <div class="relative group">
        <img 
          src={academyLogo} 
          alt={currentAcademy?.name || "Logo Klub"} 
          class="w-16 h-16 rounded-2xl object-cover border-2 border-brand-400 shadow-lg shadow-brand-500/20 bg-navy-900 group-hover:brightness-75 transition" 
          on:error={(e) => {
            const target = e.currentTarget;
            if (target instanceof HTMLImageElement) {
              target.src = "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";
            }
          }}
        />
        <button 
          on:click={() => showLogoModal = true}
          class="absolute inset-0 bg-navy-950/70 rounded-2xl opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-brand-300 font-bold text-[10px] transition border border-brand-400/60"
          title="Klik untuk ubah logo tim"
        >
          <span>📷</span>
          <span>Ubah</span>
        </button>
      </div>

      <div>
        <div class="flex items-center space-x-2">
          <span class="px-2.5 py-0.5 rounded-full bg-brand-500/15 text-brand-300 text-[10px] font-bold uppercase tracking-wider border border-brand-400/30">Akademi Terverifikasi</span>
          <button 
            on:click={() => showLogoModal = true}
            class="text-[10px] text-brand-300 hover:text-brand-200 bg-brand-500/15 hover:bg-brand-500/25 px-2 py-0.5 rounded-full border border-brand-400/30 transition font-semibold"
          >
            ✏️ Ganti Logo Klub
          </button>
        </div>
        <h1 class="text-2xl font-bold text-white font-heading mt-1">Portal Manajer: {currentAcademy?.name || 'TPFA'}</h1>
        <p class="text-xs text-teal-200/60">Penanggung Jawab: {$authStore?.name || currentAcademy?.ownerName || 'Official Tim'} • Wilayah {currentAcademy?.city || 'Kabupaten Paser'}, {currentAcademy?.province || 'Kalimantan Timur'}</p>
      </div>
    </div>

    <div class="flex flex-wrap gap-2">
      <button 
        on:click={() => showTransferModal = true}
        class="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-brand-400 text-navy-950 text-xs font-black shadow-md hover:from-teal-400 hover:to-brand-300 transition"
      >
        🔄 Ajukan Mutasi Atlet
      </button>
      <a href="/admin" class="px-4 py-2 rounded-xl bg-navy-900 border border-brand-500/30 text-brand-300 text-xs font-bold hover:bg-brand-500/20">
        Panel Pengurus &rarr;
      </a>
    </div>
  </div>

  {#if showLogoModal}
    <LogoSelectorModal 
      currentLogo={academyLogo}
      title={`Ubah Lambang / Logo: ${currentAcademy?.name || 'Klub'}`}
      subtitle="Upload berkas gambar baru dari perangkat atau pilih lambang preset"
      onSave={handleSaveAcademyLogo}
      onClose={() => showLogoModal = false}
    />
  {/if}

  <!-- UPCOMING MATCHES & DSP SUBMISSION CARD -->
  <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 shadow-xl space-y-4">
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-brand-500/15">
      <div>
        <div class="flex items-center space-x-2">
          <span class="text-xl">📋</span>
          <h2 class="text-base font-bold text-white font-heading">Jadwal Pertandingan & Input DSP Resmi Liga</h2>
        </div>
        <p class="text-xs text-teal-200/60">Wajib diisi & dikunci manajer tim paling lambat 60 menit sebelum kick-off untuk pengawas pertandingan</p>
      </div>
      {#if myMatches.length === 0}
        <button 
          on:click={() => showAllLeagueMatches = !showAllLeagueMatches}
          class="px-3 py-1.5 rounded-xl bg-navy-900 border border-brand-500/30 text-teal-300 text-xs font-bold hover:bg-brand-500/20"
        >
          {showAllLeagueMatches ? 'Tampilkan Jadwal Klub Saja' : 'Lihat Semua Jadwal Liga (Simulasi DSP)'}
        </button>
      {/if}
    </div>

    {#if myMatches.length === 0}
      <div class="p-6 rounded-2xl bg-navy-950/60 border border-brand-500/20 text-center space-y-3">
        <span class="text-3xl">🗓️</span>
        <h3 class="text-sm font-bold text-white">Belum Ada Jadwal Laga Aktif untuk {currentAcademy?.name}</h3>
        <p class="text-xs text-teal-200/60 max-w-md mx-auto">Jadwal pertandingan resmi akan muncul di sini setelah Panpel menetapkan jadwal pekan liga.</p>
        <button 
          on:click={() => showAllLeagueMatches = true}
          class="px-4 py-2 rounded-xl bg-brand-500 text-navy-950 text-xs font-black shadow-md hover:bg-brand-400 transition"
        >
          Buka Jadwal Liga untuk Tes Input DSP
        </button>
      </div>
    {:else}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        {#each myMatches as match}
          {@const existingReport = $matchReportsStore[match.id]}
          {@const sideInfo = getMatchTeamSide(match)}
          {@const teamDSP = existingReport ? (sideInfo.teamSide === "teamA" ? existingReport.teamA : existingReport.teamB) : null}
          {@const hasDSP = !!teamDSP?.isLocked}
          <div class="p-4 rounded-2xl bg-navy-950/70 border border-brand-500/20 space-y-3 flex flex-col justify-between">
            <div class="flex justify-between items-start text-xs">
              <span class="px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 text-[10px] font-bold border border-brand-400/30">
                {match.competitionTitle}
              </span>
              <span class="font-mono text-teal-300/60 text-[11px]">{match.matchDate}</span>
            </div>

            <div class="flex items-center justify-between py-1">
              <div class="font-bold text-white text-sm {sideInfo.teamSide === 'teamA' && sideInfo.isParticipant ? 'text-brand-300 underline decoration-brand-400 decoration-2 underline-offset-4' : ''}">
                {match.homeTeam.name}
                {#if sideInfo.teamSide === 'teamA' && sideInfo.isParticipant}
                  <span class="text-[9px] bg-brand-500/20 text-brand-300 px-1 rounded ml-1 font-normal">Klub Anda</span>
                {/if}
              </div>
              <div class="text-xs font-mono font-black text-brand-300 px-2 py-0.5 rounded bg-navy-900 border border-brand-500/20">VS</div>
              <div class="font-bold text-white text-sm text-right {sideInfo.teamSide === 'teamB' && sideInfo.isParticipant ? 'text-brand-300 underline decoration-brand-400 decoration-2 underline-offset-4' : ''}">
                {#if sideInfo.teamSide === 'teamB' && sideInfo.isParticipant}
                  <span class="text-[9px] bg-brand-500/20 text-brand-300 px-1 rounded mr-1 font-normal">Klub Anda</span>
                {/if}
                {match.awayTeam.name}
              </div>
            </div>

            <div class="text-[11px] text-teal-200/60 flex justify-between items-center pt-2 border-t border-brand-500/10">
              <span>📍 {match.venue}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold {hasDSP ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'}">
                {hasDSP ? '✓ DSP Terkunci' : '⏳ Siap Diisi'} ({sideInfo.teamSide === 'teamA' ? 'Home' : 'Away'})
              </span>
            </div>

            {#if isSuperAdmin}
              <div class="grid grid-cols-2 gap-2 pt-1">
                <button 
                  on:click={() => { selectedDspMatch = match; selectedDspSide = 'teamA'; }}
                  class="py-2 px-1 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 text-navy-950 font-black text-xs transition shadow-md truncate text-center"
                  title="Input DSP untuk {match.homeTeam.name}"
                >
                  📝 DSP Tuan Rumah
                </button>
                <button 
                  on:click={() => { selectedDspMatch = match; selectedDspSide = 'teamB'; }}
                  class="py-2 px-1 rounded-xl bg-gradient-to-r from-teal-500 to-teal-400 hover:from-teal-300 text-navy-950 font-black text-xs transition shadow-md truncate text-center"
                  title="Input DSP untuk {match.awayTeam.name}"
                >
                  📝 DSP Tim Tamu
                </button>
              </div>
            {:else}
              <button 
                on:click={() => { selectedDspMatch = match; selectedDspSide = sideInfo.teamSide; }}
                class="w-full py-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 hover:to-brand-300 text-navy-950 font-black text-xs transition shadow-md flex items-center justify-center space-x-1.5"
              >
                <span>📝 {hasDSP ? 'Lihat / Ubah DSP Tim' : 'Input DSP Pertandingan Ini'} ({sideInfo.teamSide === 'teamA' ? 'Tuan Rumah' : 'Tim Tamu'})</span>
              </button>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>


      <!-- Roster Management & Registration Form -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        <!-- Registration Form (Col 5) -->
        <div class="lg:col-span-5">
          <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 shadow-xl space-y-4">
            <div class="flex justify-between items-center">
              <h2 class="text-base font-bold text-white font-heading">+ Daftarkan Roster Atlet</h2>
              <span class="text-xs px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 font-bold border border-brand-400/30">Kategori {newCategory}</span>
            </div>
            <p class="text-xs text-teal-200/60">Lengkapi data dan lampirkan dokumen NISN/Akte untuk verifikasi pengurus.</p>

            {#if uploadSuccess}
              <div class="p-3 rounded-xl bg-brand-500/15 border border-brand-400/40 text-brand-300 text-xs font-bold text-center">
                ✓ Berkas atlet berhasil diajukan ke antrean verifikasi!
              </div>
            {/if}

            {#if validationError}
              <div class="p-3 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-semibold">
                {validationError}
              </div>
            {/if}

            <form on:submit|preventDefault={handleRegisterPlayer} class="space-y-3 text-xs">
              <div>
                <label class="font-semibold text-teal-200">Nama Lengkap Atlet *</label>
                <input type="text" bind:value={newPlayerName} required placeholder="Contoh: Muhammad Aditya" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1" />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="font-semibold text-teal-200">Kategori Usia Tim *</label>
                  <select bind:value={newCategory} class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-brand-300 font-bold focus:outline-none focus:border-brand-400 mt-1">
                    {#each $ageCategoriesStore.filter(c => c.isActive !== false) as cat}
                      <option value={cat.code}>{cat.name}</option>
                    {/each}
                  </select>
                </div>

                <div>
                  <label class="font-semibold text-teal-200">No. Punggung</label>
                  <input type="number" bind:value={newJersey} min="1" max="99" required class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1" />
                </div>
              </div>

              <div>
                <label class="font-semibold text-teal-200">Tanggal Lahir *</label>
                <input type="date" bind:value={newPlayerDob} required class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1" />
              </div>

              <!-- Real-Time Eligibility Indicator Card -->
              <div class="p-3 rounded-xl border transition {ageCheck.eligible ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200' : 'bg-rose-500/20 border-rose-400 text-rose-200'}">
                <div class="flex items-center justify-between font-bold text-xs">
                  <span>{ageCheck.eligible ? '✅ Kualifikasi Usia Lolos' : '⛔ Diskualifikasi Usia'}</span>
                  <span class="font-mono text-[10px] px-2 py-0.5 rounded bg-navy-950">
                    Usia: {ageCheck.age} Thn
                  </span>
                </div>
                <p class="text-[11px] mt-1 leading-relaxed opacity-90">
                  {ageCheck.message}
                </p>
              </div>

              <div>
                <label class="font-semibold text-teal-200">Posisi Bermain</label>
                <select bind:value={newPosition} class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1">
                  <option value="GK">Goalkeeper (Kiper)</option>
                  <option value="ANCHOR">Anchor (Bertahan)</option>
                  <option value="FLANK">Flank (Sayap)</option>
                  <option value="PIVOT">Pivot (Penyerang)</option>
                </select>
              </div>

              <div class="space-y-1.5 p-3.5 rounded-2xl bg-navy-950/80 border border-brand-500/20">
                <div class="flex items-center space-x-1.5">
                  <span class="text-sm">📁</span>
                  <label class="font-bold text-teal-200 text-xs">Link Google Drive Berkas Atlet (Akta / KK / NISN)</label>
                </div>
                <p class="text-[10px] text-teal-300/60 leading-relaxed">
                  Tempelkan tautan folder Google Drive berisi scan asli Akta, KK, dan surat NISN/KIA atlet. (Pastikan akses: <em>Siapa saja yang memiliki link</em>).
                </p>
                <div class="flex space-x-2">
                  <input 
                    type="url" 
                    bind:value={newDriveUrl} 
                    placeholder="https://drive.google.com/drive/folders/..." 
                    class="flex-1 bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-400" 
                  />
                  {#if newDriveUrl}
                    <a 
                      href={newDriveUrl} 
                      target="_blank" 
                      rel="noreferrer" 
                      class="px-3 py-2 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 font-bold text-xs border border-brand-500/30 transition flex items-center space-x-1"
                    >
                      <span>Cek ↗</span>
                    </a>
                  {/if}
                </div>
              </div>

              <button 
                type="submit" 
                disabled={!ageCheck.eligible}
                class="w-full py-2.5 rounded-xl font-black text-xs transition shadow-lg {!ageCheck.eligible ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-50' : 'bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 text-navy-950 hover:from-brand-500 hover:to-brand-300 shadow-brand-500/25'}"
              >
                {!ageCheck.eligible ? '⛔ Usia Melebihi Batas Kategori' : 'Kirim Pengajuan Atlet ke Screening'}
              </button>
            </form>
          </div>
        </div>

        <!-- Roster List of this Academy (Col 7) -->
        <div class="lg:col-span-7">
          <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 shadow-xl space-y-4">
            <div class="flex justify-between items-center pb-2 border-b border-brand-500/15">
              <h2 class="text-base font-bold text-white font-heading">Daftar Skuad Resmi</h2>
              <span class="text-xs text-brand-300 font-mono font-bold">{$playersStore.length} Atlet</span>
            </div>

            <div class="space-y-2.5">
              {#each $playersStore as player}
                <div class="p-3 rounded-2xl bg-navy-950/70 border border-brand-500/15 flex items-center justify-between hover:border-brand-400/40 transition">
                  <div class="flex items-center space-x-3">
                    <img src={player.photoUrl} alt={player.fullName} class="w-10 h-10 rounded-full object-cover border border-brand-500/30" />
                    <div>
                      <div class="text-sm font-bold text-white">{player.fullName}</div>
                      <div class="text-[11px] text-teal-300/60 font-mono">#{player.jerseyNumber} • {player.position} • {player.birthDate}</div>
                    </div>
                  </div>

                  <div class="flex items-center space-x-2">
                    {#if player.verificationStatus === 'APPROVED'}
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-500/20 text-brand-300 border border-brand-400/30">
                        ✓ Sah
                      </span>
                      <button 
                        on:click={() => selectedKtaPlayer = player}
                        class="px-2.5 py-1 rounded-lg bg-navy-900 border border-brand-500/30 text-brand-300 hover:bg-brand-500/20 text-[10px] font-bold"
                      >
                        Lihat KTA
                      </button>
                    {:else}
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        ⏳ Review
                      </span>
                    {/if}
                  </div>
                </div>
              {/each}
            </div>
          </div>
        </div>

      </div>

  <!-- Modal Mutasi Pemain -->
  {#if showTransferModal}
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-md">
      <div class="glass-panel p-6 rounded-3xl border border-brand-500/30 max-w-md w-full space-y-4 shadow-2xl relative">
        <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
          <div>
            <h3 class="text-base font-bold text-white font-heading">Pengajuan Mutasi / Transfer Atlet</h3>
            <p class="text-[11px] text-teal-200/60">Perpindahan resmi atlet antar akademi anggota AAFI</p>
          </div>
          <button on:click={() => showTransferModal = false} class="text-teal-200/60 hover:text-white">✕</button>
        </div>

        {#if transferSuccess}
          <div class="p-4 rounded-2xl bg-brand-500/20 border border-brand-400/40 text-center space-y-2">
            <div class="text-2xl text-brand-300">✓</div>
            <div class="text-xs font-bold text-white">Surat Mutasi Berhasil Diajukan!</div>
            <p class="text-[11px] text-teal-200/70">Sekretariat AAFI akan memverifikasi surat pelepasan dari klub asal.</p>
          </div>
        {:else}
          <form on:submit|preventDefault={handleRequestTransfer} class="space-y-3 text-xs">
            <div>
              <label class="font-semibold text-teal-200">Nama Lengkap Atlet *</label>
              <input type="text" bind:value={transferPlayerName} required placeholder="Nama pemain yang akan ditransfer..." class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1" />
            </div>

            <div>
              <label class="font-semibold text-teal-200">Klub Asal (Pelepas) *</label>
              <select bind:value={transferOriginClub} class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 mt-1">
                <option value="Black Steel FC">Black Steel FC (Manokwari)</option>
                <option value="Bintang Timur Sby">Bintang Timur Surabaya</option>
                <option value="Cosmo JNE Jakarta">Cosmo JNE Jakarta</option>
                <option value="Kancil WHW">Kancil WHW Pontianak</option>
              </select>
            </div>

            <div>
              <label class="font-semibold text-teal-200">Lampiran Surat Pelepasan / Mutasi (PDF/Scan)</label>
              <input type="file" required class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-1.5 text-[11px] text-teal-300 mt-1" />
            </div>

            <div class="pt-2 flex space-x-2">
              <button type="button" on:click={() => showTransferModal = false} class="w-1/2 py-2.5 rounded-xl bg-navy-900 text-teal-200/80 font-bold hover:bg-navy-800 transition">
                Batal
              </button>
              <button type="submit" class="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-md hover:from-brand-500 hover:to-brand-300 transition">
                Kirim Berkas
              </button>
            </div>
          </form>
        {/if}
      </div>
    </div>
  {/if}

  {#if selectedKtaPlayer}
    <PlayerIdCardModal player={selectedKtaPlayer} onClose={() => selectedKtaPlayer = null} />
  {/if}

  {#if selectedDspMatch}
    {@const sideInfo = getMatchTeamSide(selectedDspMatch)}
    {@const activeSide = isSuperAdmin ? selectedDspSide : sideInfo.teamSide}
    {@const activeTeamName = activeSide === "teamA" ? selectedDspMatch.homeTeam.name : selectedDspMatch.awayTeam.name}
    {@const activeTeamId = activeSide === "teamA" ? selectedDspMatch.homeTeam.id : selectedDspMatch.awayTeam.id}
    {@const activeAcademy = isSuperAdmin 
      ? ($academiesStore.find(a => activeTeamName.toLowerCase().includes(a.name.toLowerCase()) || a.id === activeTeamId) || currentAcademy)
      : currentAcademy}
    <MatchDspSubmissionModal 
      match={selectedDspMatch} 
      teamSide={activeSide} 
      currentTeamName={activeTeamName}
      currentTeamId={activeTeamId}
      academy={activeAcademy}
      onClose={() => selectedDspMatch = null} 
    />
  {/if}
</div>

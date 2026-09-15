<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import PlayerIdCardModal from "$lib/components/admin/PlayerIdCardModal.svelte";
  import MatchDspSubmissionModal from "$lib/components/manager/MatchDspSubmissionModal.svelte";
  import LogoSelectorModal from "$lib/components/LogoSelectorModal.svelte";
  import { authStore } from "$lib/stores/auth";
  import { currentUserStore } from "$lib/stores/rbac";
  import { 
    playersStore, 
    academiesStore, 
    teamsStore, 
    matchesStore, 
    matchReportsStore, 
    ageCategoriesStore,
    transfersStore,
    officialsStore 
  } from "$lib/stores/futsal";
  import type { Player, Match, PlayerTransfer } from "$lib/types";
  import { validatePlayerAge } from "$lib/age-validator";

  export let data: any = undefined;
  export let params: any = undefined;

  onMount(() => {
    if (!$authStore) {
      goto("/login");
    }
  });

  // Active Tab: 'DSP' | 'ROSTER' | 'REGISTER' | 'TRANSFER' | 'PROFILE'
  let activeTab: "DSP" | "ROSTER" | "REGISTER" | "TRANSFER" | "PROFILE" = "DSP";

  let selectedKtaPlayer: Player | null = null;
  let selectedDspMatch: Match | null = null;
  let selectedDspSide: "teamA" | "teamB" = "teamA";
  let showLogoModal = false;
  let selectedAcademyId = "";

  $: isSuperAdmin = $currentUserStore?.role === "superadmin" || $currentUserStore?.role === "eo" || $currentUserStore?.role === "match_comm" || $authStore?.role === "SUPERADMIN" || $authStore?.role === "OPERATOR";

  $: currentAcademy = (selectedAcademyId ? $academiesStore.find(a => a.id === selectedAcademyId) : null)
    || ($currentUserStore?.assignedAcademyId ? $academiesStore.find(a => a.id === $currentUserStore.assignedAcademyId) : null)
    || ($currentUserStore?.assignedTeamName ? $academiesStore.find(a => a.name.toLowerCase().includes($currentUserStore.assignedTeamName!.toLowerCase())) : null)
    || ($authStore?.academyId ? $academiesStore.find(a => a.id === $authStore.academyId) : null)
    || ($authStore?.academyName ? $academiesStore.find(a => a.name.toLowerCase().includes($authStore.academyName!.toLowerCase())) : null)
    || $academiesStore.find(a => a.name.includes("TPFA"))
    || $academiesStore[0];

  $: academyLogo = currentAcademy?.logoUrl || "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";

  $: myTeams = $teamsStore.filter(t => t.academyId === currentAcademy?.id || (currentAcademy && t.name.toLowerCase().includes(currentAcademy.name.toLowerCase())));
  $: myTeamIds = new Set(myTeams.map(t => t.id));

  // Roster Filter & Search
  let rosterSearch = "";
  let rosterPositionFilter = "ALL";
  let rosterStatusFilter = "ALL";
  let rosterSort = "JERSEY";

  // Filter players for this academy
  $: myAcademyPlayers = $playersStore.filter(p => {
    if (!currentAcademy) return true;
    const matchById = p.teamId === currentAcademy.id || (p.academyName && p.academyName.toLowerCase().includes(currentAcademy.name.toLowerCase()));
    const matchByName = p.teamName && currentAcademy.name && p.teamName.toLowerCase().includes(currentAcademy.name.toLowerCase());
    return matchById || matchByName || !p.teamId;
  });

  // Filtered Roster
  $: filteredRoster = myAcademyPlayers
    .filter(p => {
      const q = rosterSearch.toLowerCase().trim();
      const matchSearch = !q || 
        p.fullName.toLowerCase().includes(q) || 
        (p.nickname || "").toLowerCase().includes(q) || 
        String(p.jerseyNumber || "").includes(q) || 
        (p.nisn || "").toLowerCase().includes(q);

      const matchPos = rosterPositionFilter === "ALL" || p.position === rosterPositionFilter;
      const matchStatus = rosterStatusFilter === "ALL" || p.verificationStatus === rosterStatusFilter;

      return matchSearch && matchPos && matchStatus;
    })
    .sort((a, b) => {
      if (rosterSort === "JERSEY") return (a.jerseyNumber || 99) - (b.jerseyNumber || 99);
      if (rosterSort === "NAME") return a.fullName.localeCompare(b.fullName);
      if (rosterSort === "STATUS") return (b.verificationStatus === 'APPROVED' ? 1 : -1) - (a.verificationStatus === 'APPROVED' ? 1 : -1);
      return 0;
    });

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

  // Registration Form State
  let newPlayerName = "";
  let newPlayerDob = "2010-05-12";
  let newJersey = 14;
  let newPosition: Player["position"] = "FLANK";
  let newCategory = "U16";
  let newDriveUrl = "";
  let uploadSuccess = false;
  let validationError = "";

  $: ageCheck = validatePlayerAge(newPlayerDob, newCategory);

  // Transfer / Mutasi Integrated State
  let transferOriginAcademyId = "";
  let selectedTransferPlayerId = "";
  let transferDriveUrl = "";
  let transferNotes = "";
  let transferSuccess = false;
  let transferError = "";

  // Available origin academies (excluding current club)
  $: otherAcademies = $academiesStore.filter(a => a.id !== currentAcademy?.id);

  // Automatically select first other academy if empty
  $: if (!transferOriginAcademyId && otherAcademies.length > 0) {
    transferOriginAcademyId = otherAcademies[0].id;
  }

  // Selected Origin Academy Object
  $: originAcademy = $academiesStore.find(a => a.id === transferOriginAcademyId) || otherAcademies[0];

  // Real players from selected origin academy
  $: availableOriginPlayers = $playersStore.filter(p => {
    if (!originAcademy) return false;
    const matchById = p.teamId === originAcademy.id || (p.academyName && p.academyName.toLowerCase().includes(originAcademy.name.toLowerCase()));
    const matchByName = p.teamName && originAcademy.name && p.teamName.toLowerCase().includes(originAcademy.name.toLowerCase());
    return matchById || matchByName;
  });

  // When origin academy changes, pick the first available player
  $: if (availableOriginPlayers.length > 0 && !availableOriginPlayers.some(p => p.id === selectedTransferPlayerId)) {
    selectedTransferPlayerId = availableOriginPlayers[0].id;
  } else if (availableOriginPlayers.length === 0) {
    selectedTransferPlayerId = "";
  }

  // Selected Player Object for Transfer Preview
  $: selectedTransferPlayer = $playersStore.find(p => p.id === selectedTransferPlayerId) || null;

  // Club's active transfers list
  $: clubTransfers = $transfersStore.filter(t => 
    t.targetAcademyId === currentAcademy?.id || 
    t.originAcademyId === currentAcademy?.id ||
    (currentAcademy && t.targetAcademyName?.toLowerCase().includes(currentAcademy.name.toLowerCase()))
  );

  async function handleRegisterPlayer() {
    if (!ageCheck.eligible) {
      validationError = ageCheck.message;
      return;
    }

    if (!newPlayerName.trim()) return;

    const newPlayer: Player = {
      id: "ply-" + Date.now(),
      teamId: currentAcademy?.id || "team-1",
      teamName: `${currentAcademy?.name || 'Vamos Academy'} ${newCategory}`,
      academyName: currentAcademy?.name || "Akademi Futsal",
      fullName: newPlayerName,
      nickname: newPlayerName.split(" ")[0],
      birthPlace: "Paser",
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
        body: JSON.stringify(newPlayer),
      });
    } catch {
      // offline
    }
  }

  function handleRequestTransfer() {
    transferError = "";
    if (!selectedTransferPlayer) {
      transferError = "Silakan pilih atlet yang akan ditransfer.";
      return;
    }

    if (!transferDriveUrl.trim()) {
      transferError = "Harap masukkan tautan Google Drive dokumen surat pelepasan / mutasi.";
      return;
    }

    const newTransfer: PlayerTransfer = {
      id: "trf-" + Date.now(),
      playerId: selectedTransferPlayer.id,
      playerName: selectedTransferPlayer.fullName,
      playerPhoto: selectedTransferPlayer.photoUrl,
      jerseyNumber: selectedTransferPlayer.jerseyNumber,
      position: selectedTransferPlayer.position,
      birthDate: selectedTransferPlayer.birthDate,
      originAcademyId: originAcademy.id,
      originAcademyName: originAcademy.name,
      targetAcademyId: currentAcademy?.id || "acad-dest",
      targetAcademyName: currentAcademy?.name || "TPFA",
      documentDriveUrl: transferDriveUrl.trim(),
      transferDate: new Date().toISOString().split("T")[0],
      status: "PENDING",
      notes: transferNotes.trim() || "Pengajuan transfer atlet resmi via Portal Manajer."
    };

    transfersStore.update(list => [newTransfer, ...list]);
    transferSuccess = true;
    transferDriveUrl = "";
    transferNotes = "";

    setTimeout(() => {
      transferSuccess = false;
    }, 4000);
  }
</script>

<svelte:head>
  <title>Portal Manajer Tim & DSP | Paser Futsal Dev</title>
</svelte:head>

<div class="space-y-6">

  <!-- Superadmin Switcher Banner -->
  {#if isSuperAdmin}
    <div class="p-4 rounded-2xl bg-brand-500/10 border border-brand-400/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-lg">
      <div class="flex items-center space-x-2.5">
        <span class="w-8 h-8 rounded-xl bg-brand-500/20 text-brand-300 font-bold flex items-center justify-center text-sm border border-brand-400/30">
          🛡️
        </span>
        <div>
          <div class="text-xs font-bold text-white flex items-center space-x-2">
            <span>Akses Penuh Super Admin / Panpel</span>
            <span class="px-2 py-0.2 bg-brand-500/20 text-brand-300 text-[10px] rounded border border-brand-400/30 font-mono">ALL ACCESS</span>
          </div>
          <p class="text-[11px] text-teal-200/60">Pilih klub di bawah untuk bertindak sebagai Manajer Tim & mengisi DSP resmi:</p>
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

  <!-- Manager Profile Banner Card -->
  <div class="glass-panel p-6 rounded-3xl border border-brand-500/25 shadow-2xl relative overflow-hidden">
    <div class="absolute -right-12 -top-12 w-48 h-48 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>

    <div class="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
      <div class="flex items-center space-x-4">
        <div class="relative group shrink-0">
          <img 
            src={academyLogo} 
            alt={currentAcademy?.name || "Logo Klub"} 
            class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-brand-400 shadow-xl shadow-brand-500/20 bg-navy-900 group-hover:brightness-75 transition" 
            on:error={(e) => {
              const target = e.currentTarget;
              if (target instanceof HTMLImageElement) {
                target.src = "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";
              }
            }}
          />
          <button 
            on:click={() => showLogoModal = true}
            class="absolute inset-0 bg-navy-950/80 rounded-2xl opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-brand-300 font-bold text-[10px] transition border border-brand-400/60"
            title="Klik untuk ubah logo tim"
          >
            <span>📷</span>
            <span>Ubah</span>
          </button>
        </div>

        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 text-[10px] font-bold uppercase tracking-wider border border-brand-400/30">
              ✓ Akademi Terdaftar AAFI
            </span>
            <span class="px-2.5 py-0.5 rounded-full bg-navy-900 text-teal-300 text-[10px] font-mono border border-teal-500/20">
              ID: {currentAcademy?.id || 'AKAD-01'}
            </span>
          </div>

          <h1 class="text-xl sm:text-2xl font-black text-white font-heading">{currentAcademy?.name || 'TPFA Futsal Academy'}</h1>
          <p class="text-xs text-teal-200/70">
            Penanggung Jawab: <strong class="text-white">{$authStore?.name || currentAcademy?.ownerName || 'Manajer Klub'}</strong> • {currentAcademy?.city || 'Kabupaten Paser'}, {currentAcademy?.province || 'Kalimantan Timur'}
          </p>
        </div>
      </div>

      <!-- Quick Metrics Strip -->
      <div class="flex flex-wrap items-center gap-3 w-full md:w-auto">
        <div class="px-4 py-2 rounded-2xl bg-navy-950/80 border border-brand-500/20 text-center flex-1 sm:flex-initial">
          <div class="text-[10px] text-teal-300/70 font-semibold uppercase">Total Atlet</div>
          <div class="text-lg font-black text-white font-mono">{myAcademyPlayers.length}</div>
        </div>

        <div class="px-4 py-2 rounded-2xl bg-navy-950/80 border border-brand-500/20 text-center flex-1 sm:flex-initial">
          <div class="text-[10px] text-emerald-300/80 font-semibold uppercase">Pemain Sah</div>
          <div class="text-lg font-black text-emerald-300 font-mono">
            {myAcademyPlayers.filter(p => p.verificationStatus === 'APPROVED').length}
          </div>
        </div>

        <div class="px-4 py-2 rounded-2xl bg-navy-950/80 border border-brand-500/20 text-center flex-1 sm:flex-initial">
          <div class="text-[10px] text-amber-300/80 font-semibold uppercase">Jadwal Laga</div>
          <div class="text-lg font-black text-amber-300 font-mono">{myMatches.length}</div>
        </div>
      </div>
    </div>

    <!-- Manager Navigation Tab Pills (Title Updated to 'Transfer Pemain') -->
    <div class="mt-6 pt-4 border-t border-brand-500/15 flex items-center space-x-2 overflow-x-auto pb-1 custom-scrollbar">
      <button
        on:click={() => activeTab = "DSP"}
        class="px-4 py-2 rounded-xl text-xs font-black transition flex items-center space-x-2 shrink-0 {activeTab === 'DSP' ? 'bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 shadow-lg shadow-brand-500/25' : 'bg-navy-950/70 text-teal-200/70 hover:text-white hover:bg-navy-900'}"
      >
        <span>📋</span>
        <span>Jadwal & Input DSP ({myMatches.length})</span>
      </button>

      <button
        on:click={() => activeTab = "ROSTER"}
        class="px-4 py-2 rounded-xl text-xs font-black transition flex items-center space-x-2 shrink-0 {activeTab === 'ROSTER' ? 'bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 shadow-lg shadow-brand-500/25' : 'bg-navy-950/70 text-teal-200/70 hover:text-white hover:bg-navy-900'}"
      >
        <span>👥</span>
        <span>Skuad Atlet & Roster ({myAcademyPlayers.length})</span>
      </button>

      <button
        on:click={() => activeTab = "REGISTER"}
        class="px-4 py-2 rounded-xl text-xs font-black transition flex items-center space-x-2 shrink-0 {activeTab === 'REGISTER' ? 'bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 shadow-lg shadow-brand-500/25' : 'bg-navy-950/70 text-teal-200/70 hover:text-white hover:bg-navy-900'}"
      >
        <span>➕</span>
        <span>Daftarkan Atlet Baru</span>
      </button>

      <button
        on:click={() => activeTab = "TRANSFER"}
        class="px-4 py-2 rounded-xl text-xs font-black transition flex items-center space-x-2 shrink-0 {activeTab === 'TRANSFER' ? 'bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 shadow-lg shadow-brand-500/25' : 'bg-navy-950/70 text-teal-200/70 hover:text-white hover:bg-navy-900'}"
      >
        <span>🔄</span>
        <span>Transfer Pemain ({clubTransfers.length})</span>
      </button>

      <button
        on:click={() => activeTab = "PROFILE"}
        class="px-4 py-2 rounded-xl text-xs font-black transition flex items-center space-x-2 shrink-0 {activeTab === 'PROFILE' ? 'bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 shadow-lg shadow-brand-500/25' : 'bg-navy-950/70 text-teal-200/70 hover:text-white hover:bg-navy-900'}"
      >
        <span>🏢</span>
        <span>Profil Klub & Official</span>
      </button>
    </div>
  </div>

  <!-- TAB 1: JADWAL & INPUT DSP -->
  {#if activeTab === "DSP"}
    <div class="space-y-4 animate-in fade-in duration-150">
      <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 shadow-xl space-y-4">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-brand-500/15">
          <div>
            <div class="flex items-center space-x-2">
              <span class="text-xl">📋</span>
              <h2 class="text-base font-bold text-white font-heading">Jadwal Pertandingan & Input DSP Resmi Liga</h2>
            </div>
            <p class="text-xs text-teal-200/60">Wajib diisi & dikunci manajer tim paling lambat 60 menit sebelum kick-off untuk pengawas pertandingan</p>
          </div>
          
          <button 
            on:click={() => showAllLeagueMatches = !showAllLeagueMatches}
            class="px-3 py-1.5 rounded-xl bg-navy-900 border border-brand-500/30 text-teal-300 text-xs font-bold hover:bg-brand-500/20 transition"
          >
            {showAllLeagueMatches ? 'Tampilkan Jadwal Klub Saja' : 'Lihat Semua Jadwal Liga (Simulasi DSP)'}
          </button>
        </div>

        {#if myMatches.length === 0}
          <div class="p-8 rounded-2xl bg-navy-950/60 border border-brand-500/20 text-center space-y-3">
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
              <div class="p-5 rounded-2xl bg-navy-950/80 border border-brand-500/20 space-y-3.5 flex flex-col justify-between hover:border-brand-400/40 transition shadow-lg">
                <div class="flex justify-between items-start text-xs">
                  <span class="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 text-[10px] font-bold border border-brand-400/30">
                    {match.competitionTitle}
                  </span>
                  <span class="font-mono text-teal-300/70 text-[11px]">📅 {match.matchDate}</span>
                </div>

                <div class="flex items-center justify-between py-2 border-y border-brand-500/10">
                  <div class="flex-1">
                    <div class="font-bold text-white text-sm {sideInfo.teamSide === 'teamA' && sideInfo.isParticipant ? 'text-brand-300 font-black' : ''}">
                      {match.homeTeam.name}
                    </div>
                    {#if sideInfo.teamSide === 'teamA' && sideInfo.isParticipant}
                      <span class="text-[9px] bg-brand-500/20 text-brand-300 px-1.5 py-0.2 rounded border border-brand-400/30 font-bold">Klub Anda (Home)</span>
                    {/if}
                  </div>

                  <div class="text-xs font-mono font-black text-brand-300 px-2.5 py-1 rounded-xl bg-navy-900 border border-brand-500/20 shrink-0 mx-2">
                    VS
                  </div>

                  <div class="flex-1 text-right">
                    <div class="font-bold text-white text-sm {sideInfo.teamSide === 'teamB' && sideInfo.isParticipant ? 'text-brand-300 font-black' : ''}">
                      {match.awayTeam.name}
                    </div>
                    {#if sideInfo.teamSide === 'teamB' && sideInfo.isParticipant}
                      <span class="text-[9px] bg-brand-500/20 text-brand-300 px-1.5 py-0.2 rounded border border-brand-400/30 font-bold">Klub Anda (Away)</span>
                    {/if}
                  </div>
                </div>

                <div class="text-[11px] text-teal-200/70 flex justify-between items-center">
                  <span>📍 {match.venue}</span>
                  <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold {hasDSP ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'}">
                    {hasDSP ? '✓ DSP Terkunci' : '⏳ Siap Diisi'}
                  </span>
                </div>

                {#if isSuperAdmin}
                  <div class="grid grid-cols-2 gap-2 pt-1">
                    <button 
                      on:click={() => { selectedDspMatch = match; selectedDspSide = 'teamA'; }}
                      class="py-2.5 px-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 text-navy-950 font-black text-xs transition shadow-md truncate text-center"
                    >
                      📝 DSP Tuan Rumah
                    </button>
                    <button 
                      on:click={() => { selectedDspMatch = match; selectedDspSide = 'teamB'; }}
                      class="py-2.5 px-2 rounded-xl bg-gradient-to-r from-teal-500 to-teal-400 hover:from-teal-300 text-navy-950 font-black text-xs transition shadow-md truncate text-center"
                    >
                      📝 DSP Tim Tamu
                    </button>
                  </div>
                {:else}
                  <button 
                    on:click={() => { selectedDspMatch = match; selectedDspSide = sideInfo.teamSide; }}
                    class="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 hover:to-brand-300 text-navy-950 font-black text-xs transition shadow-lg shadow-brand-500/20 flex items-center justify-center space-x-1.5"
                  >
                    <span>📝 {hasDSP ? 'Lihat / Ubah DSP Tim' : 'Input DSP Pertandingan Ini'}</span>
                  </button>
                {/if}
              </div>
            {/each}
          </div>
        {/if}
      </div>
    </div>
  {/if}

  <!-- TAB 2: SKUAD ATLET & ROSTER -->
  {#if activeTab === "ROSTER"}
    <div class="space-y-4 animate-in fade-in duration-150">
      
      <!-- Filter & Search Controls -->
      <div class="glass-panel p-4 sm:p-5 rounded-3xl border border-brand-500/20 space-y-3 shadow-xl">
        <div class="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          
          <!-- Search Input -->
          <div class="relative flex-1">
            <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-teal-400/60 text-xs">🔍</span>
            <input 
              type="text" 
              bind:value={rosterSearch}
              placeholder="Cari nama pemain, no. punggung, atau NISN..."
              class="w-full bg-navy-950 border border-brand-500/25 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder-teal-300/40 focus:outline-none focus:border-brand-400 transition"
            />
          </div>

          <!-- Quick Filters -->
          <div class="flex flex-wrap items-center gap-2">
            <!-- Position Filter -->
            <div class="flex items-center space-x-1">
              <span class="text-teal-300/70 text-[11px] font-semibold">Posisi:</span>
              <select 
                bind:value={rosterPositionFilter}
                class="bg-navy-950 border border-brand-500/30 rounded-xl px-2.5 py-1.5 text-xs text-brand-300 font-bold focus:outline-none"
              >
                <option value="ALL">Semua Posisi</option>
                <option value="GK">🧤 Goalkeeper (GK)</option>
                <option value="ANCHOR">🛡️ Anchor (Bertahan)</option>
                <option value="FLANK">⚡ Flank (Sayap)</option>
                <option value="PIVOT">🎯 Pivot (Penyerang)</option>
              </select>
            </div>

            <!-- Verification Status Filter -->
            <div class="flex items-center space-x-1">
              <span class="text-teal-300/70 text-[11px] font-semibold">Status:</span>
              <select 
                bind:value={rosterStatusFilter}
                class="bg-navy-950 border border-brand-500/30 rounded-xl px-2.5 py-1.5 text-xs text-teal-200 font-bold focus:outline-none"
              >
                <option value="ALL">Semua Status</option>
                <option value="APPROVED">✓ Sah (Approved)</option>
                <option value="PENDING">⏳ Menunggu Screening</option>
                <option value="REJECTED">✕ Ditolak</option>
              </select>
            </div>

            <!-- Add Player Shortcut -->
            <button
              on:click={() => activeTab = "REGISTER"}
              class="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 text-navy-950 font-black text-xs shadow-md transition flex items-center space-x-1"
            >
              <span>➕ Tambah Atlet</span>
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between pt-2 border-t border-brand-500/10 text-xs text-teal-300/80">
          <div>
            Menampilkan <strong class="text-white font-bold">{filteredRoster.length}</strong> dari {myAcademyPlayers.length} atlet terdaftar
          </div>

          {#if rosterSearch || rosterPositionFilter !== 'ALL' || rosterStatusFilter !== 'ALL'}
            <button
              on:click={() => { rosterSearch = ""; rosterPositionFilter = "ALL"; rosterStatusFilter = "ALL"; }}
              class="text-rose-300 hover:underline text-[11px] font-semibold"
            >
              Reset Filter
            </button>
          {/if}
        </div>
      </div>

      <!-- Player Cards Grid (Enhanced UI/UX) -->
      {#if filteredRoster.length === 0}
        <div class="glass-panel p-12 rounded-3xl border border-brand-500/20 text-center space-y-3">
          <div class="text-3xl">🏃</div>
          <h3 class="text-sm font-bold text-white">Tidak ada atlet yang cocok dengan filter pencarian</h3>
          <p class="text-xs text-teal-200/60">Silakan ubah filter atau daftarkan atlet baru untuk klub Anda.</p>
        </div>
      {:else}
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {#each filteredRoster as player}
            {@const ageCheck = validatePlayerAge(player.birthDate, 'U16')}
            <div class="glass-panel p-4 rounded-2xl border border-brand-500/20 hover:border-brand-400/40 transition duration-200 flex flex-col justify-between space-y-3 group shadow-xl bg-navy-950/70">
              
              <!-- Card Top: Avatar, Jersey, Status -->
              <div class="flex items-start justify-between gap-2">
                <div class="relative">
                  <img 
                    src={player.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80"} 
                    alt={player.fullName} 
                    class="w-14 h-14 rounded-2xl object-cover border-2 border-brand-500/30 group-hover:border-brand-400 transition shadow-md"
                  />
                  {#if player.position === 'GK'}
                    <span class="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded bg-amber-400 text-navy-950 font-black text-[9px] shadow">
                      GK
                    </span>
                  {/if}
                </div>

                <div class="text-right space-y-1">
                  <span class="px-2.5 py-1 rounded-xl bg-navy-900 border border-brand-500/30 text-brand-300 font-mono font-black text-sm inline-block shadow-inner">
                    #{player.jerseyNumber || '-'}
                  </span>
                  <div>
                    {#if player.verificationStatus === 'APPROVED'}
                      <span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 block">
                        ✓ Sah
                      </span>
                    {:else if player.verificationStatus === 'REJECTED'}
                      <span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 block">
                        ✕ Ditolak
                      </span>
                    {:else}
                      <span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 block">
                        ⏳ Screening
                      </span>
                    {/if}
                  </div>
                </div>
              </div>

              <!-- Player Info -->
              <div class="space-y-1">
                <h4 class="font-bold text-white text-sm group-hover:text-brand-300 transition truncate" title={player.fullName}>
                  {player.fullName}
                </h4>
                
                <div class="flex items-center space-x-1.5 text-[11px] text-teal-300/80">
                  <span class="px-1.5 py-0.2 rounded bg-navy-900 border border-brand-500/20 font-mono font-bold text-[10px] text-teal-200">
                    {player.position || 'FLANK'}
                  </span>
                  <span>•</span>
                  <span>Usia: <strong>{ageCheck.age} thn</strong></span>
                </div>

                <div class="text-[10px] text-teal-200/60 font-mono truncate">
                  📅 {player.birthPlace || 'Paser'}, {player.birthDate || '-'}
                </div>

                {#if player.nisn}
                  <div class="text-[10px] text-teal-300/50 font-mono truncate">
                    NISN: {player.nisn}
                  </div>
                {/if}
              </div>

              <!-- Card Action Buttons -->
              <div class="pt-2.5 border-t border-brand-500/15 flex items-center space-x-1.5">
                <button 
                  on:click={() => selectedKtaPlayer = player}
                  class="flex-1 py-1.5 px-2 rounded-xl bg-navy-900 hover:bg-brand-500/20 text-brand-300 border border-brand-500/30 text-[11px] font-bold transition flex items-center justify-center space-x-1"
                  title="Lihat & Cetak Kartu Tanda Anggota (KTA)"
                >
                  <span>🆔</span>
                  <span>KTA</span>
                </button>

                {#if player.documentDriveUrl}
                  <a 
                    href={player.documentDriveUrl} 
                    target="_blank" 
                    rel="noreferrer" 
                    class="py-1.5 px-2.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 text-[11px] font-bold transition flex items-center space-x-1"
                    title="Buka Berkas Google Drive (Akta/KK)"
                  >
                    <span>📁</span>
                  </a>
                {/if}
              </div>

            </div>
          {/each}
        </div>
      {/if}

    </div>
  {/if}

  <!-- TAB 3: DAFTARKAN ATLET BARU -->
  {#if activeTab === "REGISTER"}
    <div class="space-y-4 animate-in fade-in duration-150">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        <!-- Registration Form (Col 7) -->
        <div class="lg:col-span-7">
          <div class="glass-panel p-6 sm:p-7 rounded-3xl border border-brand-500/20 shadow-xl space-y-4">
            <div class="flex justify-between items-center pb-2 border-b border-brand-500/15">
              <div>
                <h2 class="text-base font-bold text-white font-heading">+ Formulir Pendaftaran Atlet Baru</h2>
                <p class="text-xs text-teal-200/60">Daftarkan pemain baru untuk diverifikasi oleh Tim Screening AAFI Paser</p>
              </div>
              <span class="text-xs px-2.5 py-1 rounded-xl bg-brand-500/20 text-brand-300 font-bold border border-brand-400/30 font-mono">
                {newCategory}
              </span>
            </div>

            {#if uploadSuccess}
              <div class="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold text-center">
                ✓ Berkas atlet berhasil diajukan ke antrean verifikasi screening asosiasi!
              </div>
            {/if}

            {#if validationError}
              <div class="p-3.5 rounded-2xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-semibold">
                {validationError}
              </div>
            {/if}

            <form on:submit|preventDefault={handleRegisterPlayer} class="space-y-3.5 text-xs">
              <div>
                <label class="font-bold text-teal-200 block mb-1">Nama Lengkap Atlet *</label>
                <input 
                  type="text" 
                  bind:value={newPlayerName} 
                  required 
                  placeholder="Contoh: Muhammad Aditya Pratama" 
                  class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 text-xs" 
                />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="font-bold text-teal-200 block mb-1">Kategori Usia Tim *</label>
                  <select 
                    bind:value={newCategory} 
                    class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-brand-300 font-bold focus:outline-none focus:border-brand-400 text-xs"
                  >
                    {#each $ageCategoriesStore.filter(c => c.isActive !== false) as cat}
                      <option value={cat.code}>{cat.name} ({cat.code})</option>
                    {/each}
                  </select>
                </div>

                <div>
                  <label class="font-bold text-teal-200 block mb-1">Nomor Punggung Jersey *</label>
                  <input 
                    type="number" 
                    bind:value={newJersey} 
                    min="1" 
                    max="99" 
                    required 
                    class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white font-mono font-bold focus:outline-none focus:border-brand-400 text-xs" 
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="font-bold text-teal-200 block mb-1">Tanggal Lahir Atlet *</label>
                  <input 
                    type="date" 
                    bind:value={newPlayerDob} 
                    required 
                    class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 text-xs" 
                  />
                </div>

                <div>
                  <label class="font-bold text-teal-200 block mb-1">Posisi Bermain *</label>
                  <select 
                    bind:value={newPosition} 
                    class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 text-xs"
                  >
                    <option value="GK">🧤 Goalkeeper (Kiper)</option>
                    <option value="ANCHOR">🛡️ Anchor (Bertahan)</option>
                    <option value="FLANK">⚡ Flank (Sayap)</option>
                    <option value="PIVOT">🎯 Pivot (Penyerang)</option>
                  </select>
                </div>
              </div>

              <!-- Real-Time Eligibility Indicator Card -->
              <div class="p-3.5 rounded-2xl border transition {ageCheck.eligible ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200' : 'bg-rose-500/20 border-rose-400 text-rose-200'}">
                <div class="flex items-center justify-between font-bold text-xs">
                  <span>{ageCheck.eligible ? '✅ Kualifikasi Usia Lolos' : '⛔ Diskualifikasi Usia'}</span>
                  <span class="font-mono text-[10px] px-2 py-0.5 rounded bg-navy-950 font-bold">
                    Usia: {ageCheck.age} Thn
                  </span>
                </div>
                <p class="text-[11px] mt-1 leading-relaxed opacity-90">
                  {ageCheck.message}
                </p>
              </div>

              <div class="space-y-1.5 p-3.5 rounded-2xl bg-navy-950/80 border border-brand-500/20">
                <div class="flex items-center space-x-1.5">
                  <span class="text-sm">📁</span>
                  <label class="font-bold text-teal-200 text-xs">Link Google Drive Dokumen Asli (Akta / KK / NISN)</label>
                </div>
                <p class="text-[10px] text-teal-300/60 leading-relaxed">
                  Tempelkan tautan folder Google Drive berisi scan asli Akta, KK, dan NISN/KIA atlet untuk diverifikasi panitia screening (menghemat kapasitas database).
                </p>
                <input 
                  type="url" 
                  bind:value={newDriveUrl} 
                  placeholder="https://drive.google.com/drive/folders/..." 
                  class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-400" 
                />
              </div>

              <button 
                type="submit" 
                disabled={!ageCheck.eligible}
                class="w-full py-3 rounded-xl font-black text-xs transition shadow-lg {!ageCheck.eligible ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-50' : 'bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 text-navy-950 hover:from-brand-500 hover:to-brand-300 shadow-brand-500/25'}"
              >
                {!ageCheck.eligible ? '⛔ Usia Melebihi Batas Kategori' : 'Kirim Pengajuan Atlet ke Screening'}
              </button>
            </form>
          </div>
        </div>

        <!-- Info Screening Guide (Col 5) -->
        <div class="lg:col-span-5 space-y-4">
          <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 shadow-xl space-y-3 text-xs">
            <h3 class="font-bold text-white text-sm flex items-center space-x-2">
              <span>📋</span>
              <span>Syarat & Prosedur Screening Atlet</span>
            </h3>
            
            <div class="space-y-2 text-teal-200/80 leading-relaxed">
              <p>1. <strong>Akta Kelahiran</strong> asli / legalisir cap basah.</p>
              <p>2. <strong>Kartu Keluarga (KK)</strong> terbaru dengan NIK valid.</p>
              <p>3. <strong>Surat Keterangan Sekolah / NISN</strong> aktif.</p>
              <p>4. <strong>Pas Foto 3x4</strong> seragam tim latar belakang merah/biru.</p>
            </div>

            <div class="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px] leading-relaxed">
              ⚠️ Atlet yang belum berstatus <strong>APPROVED</strong> oleh Tim Screening Asosiasi tidak akan dapat dimasukkan ke dalam Formulir DSP Pertandingan.
            </div>
          </div>
        </div>

      </div>
    </div>
  {/if}

  <!-- TAB 4: TRANSFER PEMAIN (INTEGRATED FROM DATABASE & GOOGLE DRIVE DOCS) -->
  {#if activeTab === "TRANSFER"}
    <div class="space-y-6 animate-in fade-in duration-150">
      
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        <!-- Transfer Submission Form (Col 7) -->
        <div class="lg:col-span-7">
          <div class="glass-panel p-6 sm:p-7 rounded-3xl border border-brand-500/20 shadow-xl space-y-4">
            <div class="flex items-center space-x-3 pb-3 border-b border-brand-500/15">
              <div class="w-10 h-10 rounded-2xl bg-teal-500/20 text-teal-300 font-bold flex items-center justify-center text-lg border border-teal-500/30 shrink-0">
                🔄
              </div>
              <div>
                <h2 class="text-base font-bold text-white font-heading">Pengajuan Transfer & Mutasi Atlet Antar Klub</h2>
                <p class="text-xs text-teal-200/60">Terhubung langsung dengan bank data klub dan dokumen Google Drive</p>
              </div>
            </div>

            {#if transferSuccess}
              <div class="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-center space-y-1.5 animate-in zoom-in-95 duration-150">
                <div class="text-2xl text-emerald-300">✓</div>
                <div class="text-xs font-bold text-white">Surat Pengajuan Transfer Berhasil Diajukan!</div>
                <p class="text-[11px] text-emerald-200/80">Sekretariat AAFI akan memverifikasi berkas pelepasan dan mengesahkan mutasi atlet.</p>
              </div>
            {/if}

            {#if transferError}
              <div class="p-3 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-semibold">
                {transferError}
              </div>
            {/if}

            <form on:submit|preventDefault={handleRequestTransfer} class="space-y-3.5 text-xs">
              
              <!-- 1. Select Origin Club -->
              <div>
                <label class="font-bold text-teal-200 block mb-1">1. Pilih Klub Asal (Pelepas) *</label>
                <select 
                  bind:value={transferOriginAcademyId} 
                  class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-brand-300 font-bold focus:outline-none focus:border-brand-400 text-xs"
                >
                  {#each otherAcademies as acad}
                    <option value={acad.id}>{acad.name} ({acad.city})</option>
                  {/each}
                </select>
                <span class="text-[10px] text-teal-300/60 mt-0.5 block">
                  Ditemukan {availableOriginPlayers.length} atlet terdaftar pada klub ini
                </span>
              </div>

              <!-- 2. Integrated Player Selector (Connected to Origin Club's real roster) -->
              <div>
                <label class="font-bold text-teal-200 block mb-1">2. Pilih Atlet dari {originAcademy?.name || 'Klub Asal'} *</label>
                {#if availableOriginPlayers.length === 0}
                  <div class="p-3 rounded-xl bg-navy-950 border border-amber-500/30 text-amber-300 text-[11px]">
                    ⚠️ Belum ada data atlet terdaftar pada klub {originAcademy?.name}. Silakan pilih klub asal yang lain.
                  </div>
                {:else}
                  <select 
                    bind:value={selectedTransferPlayerId}
                    class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-brand-400 text-xs"
                  >
                    {#each availableOriginPlayers as p}
                      <option value={p.id}>
                        #{p.jerseyNumber || '-'} {p.fullName} ({p.position || 'FLANK'}) - Kelahiran {p.birthDate || '-'}
                      </option>
                    {/each}
                  </select>
                {/if}
              </div>

              <!-- Selected Athlete Live Detail Card -->
              {#if selectedTransferPlayer}
                {@const check = validatePlayerAge(selectedTransferPlayer.birthDate, 'U16')}
                <div class="p-3.5 rounded-2xl bg-navy-950/90 border border-brand-400/30 space-y-2.5 shadow-md">
                  <div class="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                    ℹ️ Rincian Data Atlet yang Dipilih:
                  </div>

                  <div class="flex items-center space-x-3">
                    <img 
                      src={selectedTransferPlayer.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"} 
                      alt={selectedTransferPlayer.fullName} 
                      class="w-12 h-12 rounded-xl object-cover border border-brand-500/30 shrink-0" 
                    />
                    <div class="min-w-0 flex-1">
                      <div class="font-bold text-white text-xs truncate">{selectedTransferPlayer.fullName}</div>
                      <div class="text-[10px] text-teal-300/80 font-mono mt-0.5">
                        No. #{selectedTransferPlayer.jerseyNumber || '-'} • Posisi: <strong class="text-white">{selectedTransferPlayer.position || 'FLANK'}</strong> • Usia: {check.age} Thn
                      </div>
                      <div class="text-[10px] text-teal-200/60 font-mono">
                        Lahir: {selectedTransferPlayer.birthPlace || 'Paser'}, {selectedTransferPlayer.birthDate}
                      </div>
                    </div>

                    <span class="px-2 py-1 rounded-lg text-[9px] font-bold uppercase {selectedTransferPlayer.verificationStatus === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'}">
                      {selectedTransferPlayer.verificationStatus === 'APPROVED' ? '✓ Sah' : 'Screening'}
                    </span>
                  </div>
                </div>
              {/if}

              <!-- 3. Destination Club (Auto-locked to Current Club) -->
              <div>
                <label class="font-bold text-teal-200 block mb-1">3. Klub Tujuan (Penerima) *</label>
                <div class="w-full bg-navy-950/80 border border-brand-500/25 rounded-xl px-3.5 py-2.5 text-brand-300 font-bold text-xs flex items-center justify-between">
                  <span>{currentAcademy?.name || 'TPFA Futsal Academy'}</span>
                  <span class="text-[10px] bg-brand-500/20 text-brand-300 px-2 py-0.5 rounded border border-brand-400/30">Klub Anda</span>
                </div>
              </div>

              <!-- 4. Google Drive Document Link (Saves DB storage) -->
              <div class="space-y-1.5 p-3.5 rounded-2xl bg-navy-950/80 border border-brand-500/20">
                <div class="flex items-center space-x-1.5">
                  <span class="text-sm">📁</span>
                  <label class="font-bold text-teal-200 text-xs">4. Link Google Drive Dokumen Surat Pelepasan & Rekomendasi *</label>
                </div>
                <p class="text-[10px] text-teal-300/60 leading-relaxed">
                  Tempelkan link folder Google Drive berisi scan Surat Pelepasan bermaterai dari klub asal dan surat persetujuan wali atlet. (Hemat kapasitas database server).
                </p>
                <div class="flex space-x-2">
                  <input 
                    type="url" 
                    bind:value={transferDriveUrl} 
                    required 
                    placeholder="https://drive.google.com/drive/folders/..." 
                    class="flex-1 bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-brand-400" 
                  />
                  {#if transferDriveUrl}
                    <a 
                      href={transferDriveUrl} 
                      target="_blank" 
                      rel="noreferrer" 
                      class="px-3 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 font-bold text-xs border border-teal-500/30 transition flex items-center space-x-1 shrink-0"
                    >
                      <span>Buka ↗</span>
                    </a>
                  {/if}
                </div>
              </div>

              <!-- 5. Optional Notes -->
              <div>
                <label class="font-bold text-teal-200 block mb-1">Catatan Tambahan (Opsional)</label>
                <input 
                  type="text" 
                  bind:value={transferNotes} 
                  placeholder="cth: Telah disepakati transfer pembinaan musim 2026..." 
                  class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400 text-xs" 
                />
              </div>

              <button 
                type="submit" 
                class="w-full py-3 rounded-xl bg-gradient-to-r from-teal-500 via-brand-500 to-brand-400 hover:from-teal-400 hover:to-brand-300 text-navy-950 font-black text-xs shadow-lg shadow-teal-500/25 transition flex items-center justify-center space-x-2"
              >
                <span>🔄</span>
                <span>Kirim Berkas Pengajuan Transfer Atlet</span>
              </button>
            </form>
          </div>
        </div>

        <!-- Transfer History & Guidelines (Col 5) -->
        <div class="lg:col-span-5 space-y-4">
          
          <!-- Transfer History Box -->
          <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 shadow-xl space-y-3.5 text-xs">
            <div class="flex items-center justify-between pb-2 border-b border-brand-500/15">
              <h3 class="font-bold text-white text-sm font-heading flex items-center space-x-2">
                <span>📜</span>
                <span>Riwayat & Antrean Mutasi</span>
              </h3>
              <span class="text-brand-300 font-mono font-bold text-xs">{clubTransfers.length} Pengajuan</span>
            </div>

            {#if clubTransfers.length === 0}
              <div class="py-6 text-center text-teal-300/50 text-xs">
                Belum ada permohonan transfer pemain untuk klub ini.
              </div>
            {:else}
              <div class="space-y-2.5 max-h-96 overflow-y-auto custom-scrollbar pr-1">
                {#each clubTransfers as trf}
                  <div class="p-3.5 rounded-2xl bg-navy-950/80 border border-brand-500/20 space-y-2 hover:border-brand-400/30 transition">
                    <div class="flex items-start justify-between gap-2">
                      <div class="flex items-center space-x-2.5">
                        <img 
                          src={trf.playerPhoto || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&auto=format&fit=crop&q=80"} 
                          alt={trf.playerName} 
                          class="w-9 h-9 rounded-xl object-cover border border-brand-500/30 shrink-0" 
                        />
                        <div>
                          <div class="font-bold text-white text-xs truncate">{trf.playerName}</div>
                          <div class="text-[10px] text-teal-300/70 font-mono">
                            #{trf.jerseyNumber || '-'} • {trf.position || 'FLANK'}
                          </div>
                        </div>
                      </div>

                      <span class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase {trf.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : trf.status === 'REJECTED' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'}">
                        {trf.status === 'APPROVED' ? '✓ Sah' : trf.status === 'REJECTED' ? '✕ Ditolak' : '⏳ Screening'}
                      </span>
                    </div>

                    <div class="text-[10px] text-teal-200/80 flex items-center justify-between pt-1 border-t border-brand-500/10 font-mono">
                      <span>{trf.originAcademyName} ➔ {trf.targetAcademyName}</span>
                      {#if trf.documentDriveUrl}
                        <a 
                          href={trf.documentDriveUrl} 
                          target="_blank" 
                          rel="noreferrer" 
                          class="text-brand-300 hover:underline font-bold"
                        >
                          Drive ↗
                        </a>
                      {/if}
                    </div>
                  </div>
                {/each}
              </div>
            {/if}
          </div>

          <!-- Regulation Tip -->
          <div class="p-4 rounded-2xl bg-teal-500/10 border border-teal-500/30 text-teal-200 text-xs space-y-1.5 leading-relaxed">
            <div class="font-bold text-teal-300 flex items-center space-x-1.5">
              <span>💡</span>
              <span>Regulasi Transfer Asosiasi AAFI Paser:</span>
            </div>
            <p>1. Masa transfer dibuka sebelum pendaftaran DSP laga pekan liga resmi dikunci.</p>
            <p>2. Setiap atlet wajib memiliki surat pelepasan resmi dari klub asal yang disahkan oleh pengurus.</p>
            <p>3. Atlet yang mutasi langsung otomatis pindah database klub dan berhak membela tim baru.</p>
          </div>

        </div>

      </div>

    </div>
  {/if}

  <!-- TAB 5: PROFIL AKADEMI & OFFICIAL -->
  {#if activeTab === "PROFILE"}
    <div class="space-y-4 animate-in fade-in duration-150">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        <!-- Academy Details -->
        <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 space-y-4 shadow-xl text-xs">
          <div class="flex items-center space-x-3 pb-2 border-b border-brand-500/15">
            <span class="text-xl">🏢</span>
            <h3 class="font-bold text-white text-sm font-heading">Informasi Legalitas Klub</h3>
          </div>

          <div class="space-y-2.5">
            <div class="flex justify-between py-1.5 border-b border-brand-500/10">
              <span class="text-teal-300/70">Nama Resmi:</span>
              <span class="font-bold text-white">{currentAcademy?.name || 'TPFA'}</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-brand-500/10">
              <span class="text-teal-300/70">Kota / Kabupaten:</span>
              <span class="font-bold text-white">{currentAcademy?.city || 'Kabupaten Paser'}</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-brand-500/10">
              <span class="text-teal-300/70">Provinsi:</span>
              <span class="font-bold text-white">{currentAcademy?.province || 'Kalimantan Timur'}</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-brand-500/10">
              <span class="text-teal-300/70">Pemilik / Penanggung Jawab:</span>
              <span class="font-bold text-brand-300">{currentAcademy?.ownerName || 'H. Rahmat Hidayat'}</span>
            </div>
          </div>
        </div>

        <!-- Official Team Info -->
        <div class="glass-panel p-6 rounded-3xl border border-brand-500/20 space-y-4 shadow-xl text-xs">
          <div class="flex items-center space-x-3 pb-2 border-b border-brand-500/15">
            <span class="text-xl">👔</span>
            <h3 class="font-bold text-white text-sm font-heading">Official & Pelatih Kepala</h3>
          </div>

          <div class="space-y-2.5">
            <div class="flex justify-between py-1.5 border-b border-brand-500/10">
              <span class="text-teal-300/70">Pelatih Kepala (Head Coach):</span>
              <span class="font-bold text-white">Coach Aryanto, S.Pd (Level 1 FFI)</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-brand-500/10">
              <span class="text-teal-300/70">Pelatih Kiper:</span>
              <span class="font-bold text-white">Coach Dimas (GK Level 1)</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-brand-500/10">
              <span class="text-teal-300/70">Tenaga Medis:</span>
              <span class="font-bold text-white">dr. Fajar Pratama</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  {/if}

  <!-- MODALS -->

  <!-- Logo Selector Modal -->
  {#if showLogoModal}
    <LogoSelectorModal 
      currentLogo={academyLogo}
      title={`Ubah Lambang / Logo: ${currentAcademy?.name || 'Klub'}`}
      subtitle="Upload berkas gambar baru dari perangkat atau pilih lambang preset"
      onSave={handleSaveAcademyLogo}
      onClose={() => showLogoModal = false}
    />
  {/if}

  <!-- Player KTA ID Card Modal -->
  {#if selectedKtaPlayer}
    <PlayerIdCardModal player={selectedKtaPlayer} onClose={() => selectedKtaPlayer = null} />
  {/if}

  <!-- Match DSP Submission Modal -->
  {#if selectedDspMatch}
    {@const sideInfo = getMatchTeamSide(selectedDspMatch)}
    {@const activeSide = isSuperAdmin ? selectedDspSide : sideInfo.teamSide}
    {@const activeTeamName = activeSide === "teamA" ? selectedDspMatch.homeTeam.name : selectedDspMatch.awayTeam.name}
    {@const activeTeamId = activeSide === "teamA" ? selectedDspMatch.homeTeam.id : selectedDspMatch.awayTeam.id}
    {@const activeAcademy = $academiesStore.find(a => 
      a.id === activeTeamId || 
      activeTeamName.toLowerCase().includes(a.name.toLowerCase()) || 
      a.name.toLowerCase().includes(activeTeamName.toLowerCase())
    ) || (currentAcademy && (currentAcademy.id === activeTeamId || activeTeamName.toLowerCase().includes(currentAcademy.name.toLowerCase())) ? currentAcademy : null)}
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

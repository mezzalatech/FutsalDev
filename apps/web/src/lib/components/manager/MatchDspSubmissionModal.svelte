<script lang="ts">
  import { playersStore, saveTeamDSP, matchReportsStore, officialsStore } from "$lib/stores/futsal";
  import { submitMatchDspApi } from "$lib/api";
  import { validatePlayerAge, getNaturalCategory } from "$lib/age-validator";
  import type { Match, Player, DSPPlayer, TeamDSP, Academy, TeamOfficial } from "$lib/types";

  export let match: Match;
  export let teamSide: "teamA" | "teamB" = "teamA";
  export let currentTeamName: string = match.homeTeam.name;
  export let currentTeamId: string = teamSide === "teamA" ? match.homeTeam.id : match.awayTeam.id;
  export let academy: Academy | null = null;
  export let onClose: () => void = () => {};

  $: matchCategory = match.ageCategory || (teamSide === "teamA" ? match.homeTeam?.ageCategory : match.awayTeam?.ageCategory) || "U16";

  function matchClubName(name1?: string, name2?: string): boolean {
    if (!name1 || !name2) return false;
    const n1 = name1.toLowerCase().trim();
    const n2 = name2.toLowerCase().trim();
    if (n1 === n2 || n1.includes(n2) || n2.includes(n1)) return true;

    const getCoreWords = (str: string) => 
      str.toLowerCase()
        .replace(/[()]/g, ' ')
        .replace(/u-?\d+/g, ' ')
        .replace(/\b(academy|futsal|fc|juniors|young|stars|group|official)\b/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(w => w.length >= 3);

    const words1 = getCoreWords(name1);
    const words2 = getCoreWords(name2);

    return words1.some(w1 => words2.some(w2 => w1.includes(w2) || w2.includes(w1)));
  }

  // 1. FILTER PLAYERS STRICTLY FOR THIS CLUB & VERIFICATION STATUS & AGE CATEGORY
  $: targetSideId = teamSide === "teamA" ? match.homeTeam.id : match.awayTeam.id;
  $: targetSideName = teamSide === "teamA" ? match.homeTeam.name : match.awayTeam.name;

  $: acadMatchesThisTeam = !!(academy && (
    academy.id === currentTeamId ||
    academy.id === targetSideId ||
    matchClubName(academy.name, currentTeamName) ||
    matchClubName(academy.name, targetSideName)
  ));

  $: clubPlayers = $playersStore.filter(p => {
    const matchById = p.teamId === currentTeamId || p.teamId === targetSideId;
    const matchByAcad = acadMatchesThisTeam && academy && (
      (p.academyName && matchClubName(p.academyName, academy.name)) ||
      (p.teamName && matchClubName(p.teamName, academy.name))
    );
    const matchByTeamName = (currentTeamName && p.teamName && matchClubName(p.teamName, currentTeamName)) ||
      (targetSideName && p.teamName && matchClubName(p.teamName, targetSideName));
    return matchById || matchByAcad || matchByTeamName;
  });

  // Strict: only use players belonging to this club
  $: activePlayerPool = clubPlayers;
  $: isUsingFallbackPool = false;

  // Validation map per player for the match's age category
  $: playerAgeValidationMap = new Map(
    activePlayerPool.map(p => [p.id, validatePlayerAge(p.birthDate, matchCategory)])
  );

  // Verified players (APPROVED) who strictly meet the age category requirement
  $: eligiblePlayers = activePlayerPool.filter(p => {
    if (p.verificationStatus !== "APPROVED") return false;
    const ageRes = playerAgeValidationMap.get(p.id);
    return ageRes?.eligible ?? false;
  });

  // Overaged / Ineligible age players from this club (cannot be inputted into DSP)
  $: ineligibleAgePlayers = activePlayerPool.filter(p => {
    const ageRes = playerAgeValidationMap.get(p.id);
    return ageRes && !ageRes.eligible;
  });

  // Unverified players (PENDING / REJECTED)
  $: unverifiedPlayers = activePlayerPool.filter(p => p.verificationStatus !== "APPROVED" && (playerAgeValidationMap.get(p.id)?.eligible ?? true));

  let showIneligibleAgeList = false;

  // 2. OFFICIALS FROM DATABASE
  $: availableCoaches = $officialsStore.filter((o: TeamOfficial) => 
    (o.role.includes("COACH") || o.role === "HEAD_COACH") &&
    (o.teamId === currentTeamId || o.teamId === targetSideId || (acadMatchesThisTeam && academy && (o.academyId === academy.id || matchClubName(o.academyName, academy.name))))
  );

  $: availableManagers = $officialsStore.filter((o: TeamOfficial) => 
    o.role === "MANAJER" &&
    (o.teamId === currentTeamId || o.teamId === targetSideId || (acadMatchesThisTeam && academy && (o.academyId === academy.id || matchClubName(o.academyName, academy.name))))
  );

  let jerseyColor = teamSide === "teamA" ? "Putih / Hijau" : "Hitam / Merah";
  let gkJerseyColor = teamSide === "teamA" ? "Kuning Stabilo" : "Biru Langit";
  let headCoach = (teamSide === "teamA" ? match.homeTeam.headCoach : match.awayTeam.headCoach) || "Coach Aryanto";
  let manager = (acadMatchesThisTeam ? academy?.ownerName : "") || "Manajer Tim";
  let timeOut1 = "";
  let timeOut2 = "";

  // Selected 14 players roster
  interface SelectablePlayer {
    player: Player;
    selected: boolean;
    status: "P" | "S" | "N" | "A";
    isCaptain: boolean;
    isGk: boolean;
  }

  let rosterState: SelectablePlayer[] = [];
  let isLockedState = false;
  let showUnverifiedList = false;

  // Initialize from existing report if available or default from eligible players
  $: {
    const existingReport = $matchReportsStore[match.id];
    const candidateDSP = existingReport ? (teamSide === "teamA" ? existingReport.teamA : existingReport.teamB) : null;
    const matchDSP = teamSide === "teamA" ? match.dspTeamA : match.dspTeamB;
    const dspToCheck = candidateDSP || matchDSP;
    const isDspMatchingTeam = dspToCheck && (
      (currentTeamId && dspToCheck.teamId === currentTeamId) ||
      (targetSideId && dspToCheck.teamId === targetSideId) ||
      (currentTeamName && dspToCheck.teamName && matchClubName(dspToCheck.teamName, currentTeamName)) ||
      (targetSideName && dspToCheck.teamName && matchClubName(dspToCheck.teamName, targetSideName))
    );
    const existingDSP = isDspMatchingTeam ? dspToCheck : null;

    if (existingDSP && existingDSP.players && existingDSP.players.length > 0) {
      jerseyColor = existingDSP.jerseyColor || jerseyColor;
      gkJerseyColor = existingDSP.gkJerseyColor || gkJerseyColor;
      headCoach = existingDSP.headCoach || headCoach;
      manager = existingDSP.manager || manager;
      isLockedState = !!existingDSP.isLocked;

      if (rosterState.length === 0) {
        const dspMap = new Map(existingDSP.players.map(p => [p.playerId, p]));
        rosterState = eligiblePlayers.map(p => {
          const matchInDsp = dspMap.get(p.id);
          if (matchInDsp) {
            return {
              player: p,
              selected: true,
              status: matchInDsp.status,
              isCaptain: !!matchInDsp.isCaptain,
              isGk: !!matchInDsp.isGk || p.position === "GK",
            };
          }
          return {
            player: p,
            selected: false,
            status: "N",
            isCaptain: false,
            isGk: p.position === "GK",
          };
        });
      }
    } else if (rosterState.length === 0 && eligiblePlayers.length > 0) {
      rosterState = eligiblePlayers.map((p, idx) => ({
        player: p,
        selected: idx < 14,
        status: idx < 5 ? "P" : (idx < 14 ? "S" : "N"),
        isCaptain: idx === 0,
        isGk: p.position === "GK",
      }));
    }
  }

  $: startingCount = rosterState.filter(r => r.selected && r.status === "P").length;
  $: subCount = rosterState.filter(r => r.selected && r.status === "S").length;
  $: gkCount = rosterState.filter(r => r.selected && (r.isGk || r.player.position === "GK")).length;
  $: captainCount = rosterState.filter(r => r.selected && r.isCaptain).length;
  $: totalSelected = rosterState.filter(r => r.selected).length;

  let validationMessage = "";
  let isSubmitting = false;
  let submitSuccess = false;

  // 3. SEARCH, FILTER & SORT STATE (Dirancang ramah pengguna awam)
  let searchQuery = "";
  let selectedPositionFilter: "ALL" | "GK" | "ANCHOR" | "FLANK" | "PIVOT" = "ALL";
  let selectedStatusFilter: "ALL" | "SELECTED" | "STARTING" | "SUB" | "UNSELECTED" = "ALL";
  let sortBy: "JERSEY_ASC" | "JERSEY_DESC" | "NAME_ASC" | "NAME_DESC" | "SELECTED_FIRST" | "POSITION" = "JERSEY_ASC";

  const positionOrder: Record<string, number> = {
    GK: 1,
    ANCHOR: 2,
    FLANK: 3,
    PIVOT: 4,
  };

  // Hitung jumlah atlet per posisi untuk badge filter
  $: countGk = rosterState.filter(r => r.isGk || r.player.position === "GK").length;
  $: countAnchor = rosterState.filter(r => r.player.position === "ANCHOR").length;
  $: countFlank = rosterState.filter(r => r.player.position === "FLANK").length;
  $: countPivot = rosterState.filter(r => r.player.position === "PIVOT").length;

  // Reactive filtered and sorted roster
  $: filteredRoster = rosterState
    .filter(item => {
      // 1. Search filter (nama, panggilan, nomor punggung)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = item.player.fullName.toLowerCase().includes(q);
        const matchNick = (item.player.nickname || "").toLowerCase().includes(q);
        const matchJersey = String(item.player.jerseyNumber ?? "").includes(q);
        const matchPos = (item.player.position || "").toLowerCase().includes(q);
        if (!matchName && !matchNick && !matchJersey && !matchPos) return false;
      }

      // 2. Position filter
      if (selectedPositionFilter !== "ALL") {
        if (selectedPositionFilter === "GK") {
          if (!item.isGk && item.player.position !== "GK") return false;
        } else if (item.player.position !== selectedPositionFilter) {
          return false;
        }
      }

      // 3. Selection status filter
      if (selectedStatusFilter === "SELECTED" && !item.selected) return false;
      if (selectedStatusFilter === "UNSELECTED" && item.selected) return false;
      if (selectedStatusFilter === "STARTING" && (!item.selected || item.status !== "P")) return false;
      if (selectedStatusFilter === "SUB" && (!item.selected || item.status !== "S")) return false;

      return true;
    })
    .sort((a, b) => {
      if (sortBy === "SELECTED_FIRST") {
        if (a.selected !== b.selected) return a.selected ? -1 : 1;
        if (a.status === "P" && b.status !== "P") return -1;
        if (b.status === "P" && a.status !== "P") return 1;
        return (a.player.jerseyNumber || 999) - (b.player.jerseyNumber || 999);
      }
      if (sortBy === "JERSEY_ASC") {
        return (a.player.jerseyNumber || 999) - (b.player.jerseyNumber || 999);
      }
      if (sortBy === "JERSEY_DESC") {
        return (b.player.jerseyNumber || 0) - (a.player.jerseyNumber || 0);
      }
      if (sortBy === "NAME_ASC") {
        return a.player.fullName.localeCompare(b.player.fullName);
      }
      if (sortBy === "NAME_DESC") {
        return b.player.fullName.localeCompare(a.player.fullName);
      }
      if (sortBy === "POSITION") {
        const posA = a.player.position || "";
        const posB = b.player.position || "";
        const orderA = positionOrder[posA] ?? 99;
        const orderB = positionOrder[posB] ?? 99;
        if (orderA !== orderB) return orderA - orderB;
        return (a.player.jerseyNumber || 999) - (b.player.jerseyNumber || 999);
      }
      return 0;
    });

  // Aksi Cepat: Pilih otomatis 14 pemain teratas (hanya yang lolos validasi kategori umur)
  function handleAutoSelectFirst14() {
    validationMessage = "";
    let pCount = 0;
    let sCount = 0;
    let hasGk = false;
    let hasCaptain = false;

    rosterState = rosterState.map((item, idx) => {
      const ageCheck = validatePlayerAge(item.player.birthDate, matchCategory);
      if (!ageCheck.eligible) {
        return {
          ...item,
          selected: false,
          status: "N",
          isCaptain: false,
        };
      }
      if (idx < 14) {
        const isInti = pCount < 5;
        if (isInti) pCount++;
        else sCount++;

        const isGk = item.player.position === "GK" || (!hasGk && idx === 0);
        if (isGk) hasGk = true;

        const isCap = !hasCaptain && idx === 0;
        if (isCap) hasCaptain = true;

        return {
          ...item,
          selected: true,
          status: isInti ? "P" : "S",
          isCaptain: isCap,
          isGk: isGk,
        };
      }
      return {
        ...item,
        selected: false,
        status: "N",
        isCaptain: false,
      };
    });
  }

  // Aksi Cepat: Kosongkan semua pilihan
  function handleResetSelection() {
    validationMessage = "";
    rosterState = rosterState.map(item => ({
      ...item,
      selected: false,
      status: "N",
      isCaptain: false,
    }));
  }

  // Aksi Cepat: Reset semua filter pencarian
  function handleResetFilters() {
    searchQuery = "";
    selectedPositionFilter = "ALL";
    selectedStatusFilter = "ALL";
    sortBy = "JERSEY_ASC";
  }

  function togglePlayerSelection(item: SelectablePlayer) {
    if (!item.selected) {
      const ageCheck = validatePlayerAge(item.player.birthDate, matchCategory);
      if (!ageCheck.eligible) {
        validationMessage = `⛔ Atlet ${item.player.fullName} (${item.player.birthDate}) tidak memenuhi syarat kategori ${matchCategory}: ${ageCheck.message}`;
        return;
      }
      if (totalSelected >= 14) {
        validationMessage = "⚠️ Kuota maksimal 14 pemain sudah penuh! Lepas salah satu pemain terlebih dahulu sebelum menambah pemain baru.";
        return;
      }
    }
    validationMessage = "";
    item.selected = !item.selected;
    if (item.selected) {
      if (startingCount < 5) item.status = "P";
      else item.status = "S";
    } else {
      item.status = "N";
      item.isCaptain = false;
    }
    rosterState = [...rosterState];
  }

  function handleSetStatus(item: SelectablePlayer, newStatus: "P" | "S" | "N" | "A") {
    validationMessage = "";
    if (newStatus === "P" || newStatus === "S") {
      const ageCheck = validatePlayerAge(item.player.birthDate, matchCategory);
      if (!ageCheck.eligible) {
        validationMessage = `⛔ Atlet ${item.player.fullName} (${item.player.birthDate}) tidak memenuhi syarat kategori ${matchCategory}: ${ageCheck.message}`;
        return;
      }
      if (!item.selected && totalSelected >= 14) {
        validationMessage = "⚠️ Kuota 14 pemain sudah penuh!";
        return;
      }
      if (newStatus === "P") {
        if (startingCount >= 5 && item.status !== "P") {
          validationMessage = "⚠️ Pemain Inti (P) maksimal 5 orang. Ubah pemain inti lainnya menjadi Cadangan (S) terlebih dahulu.";
          return;
        }
        item.selected = true;
        item.status = "P";
      } else {
        item.selected = true;
        item.status = "S";
      }
    } else {
      item.selected = false;
      item.status = "N";
      item.isCaptain = false;
    }
    rosterState = [...rosterState];
  }

  function handleSetCaptain(item: SelectablePlayer) {
    const ageCheck = validatePlayerAge(item.player.birthDate, matchCategory);
    if (!ageCheck.eligible) {
      validationMessage = `⛔ Atlet ${item.player.fullName} (${item.player.birthDate}) tidak memenuhi syarat kategori ${matchCategory}: ${ageCheck.message}`;
      return;
    }
    if (!item.selected) {
      if (totalSelected >= 14) {
        validationMessage = "⚠️ Kuota 14 pemain sudah penuh!";
        return;
      }
      item.selected = true;
      item.status = startingCount < 5 ? "P" : "S";
    }
    rosterState.forEach(r => r.isCaptain = false);
    item.isCaptain = true;
    rosterState = [...rosterState];
  }

  async function handleSaveOrLockDSP(lock: boolean) {
    if (lock) {
      if (startingCount !== 5) {
        validationMessage = `⚠️ Pemain Inti (P) harus tepat 5 orang. Saat ini dipilih: ${startingCount} orang.`;
        return;
      }

      if (gkCount < 1) {
        validationMessage = `⚠️ Wajib memilih minimal 1 orang Kiper (GK) dalam DSP.`;
        return;
      }

      if (captainCount < 1) {
        validationMessage = `⚠️ Wajib menentukan 1 orang Kapten Tim (©).`;
        return;
      }

      if (totalSelected > 14) {
        validationMessage = `⚠️ Maksimal kuota DSP adalah 14 pemain sesuai regulasi AAFI. Saat ini: ${totalSelected} pemain.`;
        return;
      }
    }

    // Strict age validation for all selected players
    for (const item of rosterState.filter(r => r.selected)) {
      const ageCheck = validatePlayerAge(item.player.birthDate, matchCategory);
      if (!ageCheck.eligible) {
        validationMessage = `⛔ Pelanggaran Regulasi Usia: Atlet ${item.player.fullName} (${item.player.birthDate}) tidak memenuhi syarat divisi ${matchCategory}! ${ageCheck.message}. Harap batalkan pilihan atlet ini.`;
        return;
      }
    }

    validationMessage = "";
    isSubmitting = true;

    const dspPlayers: DSPPlayer[] = rosterState
      .filter(r => r.selected)
      .map(r => ({
        playerId: r.player.id,
        jerseyNumber: r.player.jerseyNumber,
        fullName: r.player.fullName.toUpperCase(),
        position: r.player.position,
        status: r.status,
        isCaptain: r.isCaptain,
        isGk: r.isGk,
        yellowCard1Minute: "",
        yellowCard2Minute: "",
        redCardMinute: "",
        goals: ["", "", "", "", "", "", "", "", "", ""],
      }));

    const dspPayload: TeamDSP = {
      teamId: currentTeamId,
      teamName: currentTeamName,
      jerseyColor,
      gkJerseyColor,
      headCoach,
      manager,
      timeOut1stHalf: timeOut1,
      timeOut2ndHalf: timeOut2,
      players: dspPlayers,
      isLocked: lock,
      submittedAt: new Date().toISOString(),
    };

    // 1. Update Frontend Store
    saveTeamDSP(match.id, teamSide, dspPayload);

    // 2. Persist to Backend SQLite API
    await submitMatchDspApi(match.id, teamSide, dspPayload);

    isSubmitting = false;
    submitSuccess = true;
    isLockedState = lock;

    setTimeout(() => {
      onClose();
    }, 1200);
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
  <div class="glass-panel max-w-4xl w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-6 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-start pb-4 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        <div class="w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-600 to-teal-400 border border-brand-400/40 flex items-center justify-center text-xl shadow-md text-navy-950 font-black">
          📋
        </div>
        <div>
          <div class="flex items-center space-x-2">
            <span class="text-[10px] font-bold uppercase tracking-widest text-brand-300">Portal Manajer Tim • Formulir DSP Resmi</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-black {teamSide === 'teamA' ? 'bg-brand-500/20 text-brand-300 border border-brand-400/30' : 'bg-blue-500/20 text-blue-300 border border-blue-400/30'}">
              {teamSide === 'teamA' ? '🏠 Tim Tuan Rumah (Home)' : '✈️ Tim Tamu (Away)'}
            </span>
            {#if isLockedState}
              <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                🔒 DSP Terkunci
              </span>
            {/if}
          </div>
          <h2 class="text-lg font-bold text-white font-heading">{currentTeamName}</h2>
          <p class="text-xs text-teal-200/60">Laga: {match.homeTeam.name} vs {match.awayTeam.name} • {match.competitionTitle} ({match.venue})</p>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold p-1 text-lg">✕</button>
    </div>

    {#if submitSuccess}
      <div class="p-8 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-center space-y-2">
        <div class="text-4xl text-emerald-300">✓</div>
        <h3 class="text-base font-bold text-white">
          {isLockedState ? 'DSP Resmi Berhasil Disimpan & Dikunci!' : 'Draf DSP Berhasil Disimpan!'}
        </h3>
        <p class="text-xs text-emerald-200/80">
          Data tersimpan di server database dan langsung sinkron ke Meja Wasit & Lembar Berita Acara Pertandingan.
        </p>
      </div>
    {:else}

      <!-- Warning if Using Fallback Pool -->
      {#if isUsingFallbackPool}
        <div class="p-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs flex items-center justify-between">
          <span>ℹ️ Klub ini belum mendaftarkan roster pemain mandiri di database. Menampilkan bank pemain resmi yang telah berstatus <strong>APPROVED</strong> untuk simulasi DSP.</span>
        </div>
      {/if}

      <!-- Team Officials & Jersey Info Form -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 rounded-2xl bg-navy-950/70 border border-brand-500/20 text-xs">
        <div>
          <label class="font-bold text-teal-200 block mb-1">Warna Jersey Pemain *</label>
          <input 
            type="text" 
            bind:value={jerseyColor} 
            placeholder="cth: Putih / Hijau" 
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 text-xs" 
          />
        </div>
        <div>
          <label class="font-bold text-teal-200 block mb-1">Warna Jersey Kiper (GK) *</label>
          <input 
            type="text" 
            bind:value={gkJerseyColor} 
            placeholder="cth: Kuning Stabilo" 
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 text-xs" 
          />
        </div>
        <div>
          <label class="font-bold text-teal-200 block mb-1">Pelatih Kepala (Head Coach) *</label>
          {#if availableCoaches.length > 0}
            <select 
              bind:value={headCoach}
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 text-xs cursor-pointer"
            >
              {#each availableCoaches as c}
                <option value={c.fullName}>{c.fullName} ({c.license || 'Lisensi Level 1'})</option>
              {/each}
              <option value="Pelatih Lain">+ Ketik Manual</option>
            </select>
          {:else}
            <input 
              type="text" 
              bind:value={headCoach} 
              placeholder="Nama Pelatih Kepala..." 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 text-xs" 
            />
          {/if}
        </div>
        <div>
          <label class="font-bold text-teal-200 block mb-1">Manajer Tim *</label>
          {#if availableManagers.length > 0}
            <select 
              bind:value={manager}
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 text-xs cursor-pointer"
            >
              {#each availableManagers as m}
                <option value={m.fullName}>{m.fullName}</option>
              {/each}
              <option value={academy?.ownerName || 'Manajer Klub'}>{academy?.ownerName || 'Manajer Klub'}</option>
            </select>
          {:else}
            <input 
              type="text" 
              bind:value={manager} 
              placeholder="Nama Manajer Tim..." 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400 text-xs" 
            />
          {/if}
        </div>
      </div>

      <!-- DSP Quota & Status Summary Banner -->
      <div class="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 border border-brand-500/25 text-xs">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-2.5 py-1 rounded-xl bg-brand-500/20 text-brand-300 border border-brand-400/40 font-black font-mono text-[11px] flex items-center space-x-1">
            <span>Divisi Usia:</span>
            <span>{matchCategory}</span>
          </span>
          <span class="px-2.5 py-1 rounded-xl {startingCount === 5 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40' : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'} font-bold font-mono text-[11px]">
            Inti (P): {startingCount} / 5
          </span>
          <span class="px-2.5 py-1 rounded-xl {subCount <= 9 ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30' : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'} font-bold font-mono text-[11px]">
            Cadangan (S): {subCount} / 9
          </span>
          <span class="px-2.5 py-1 rounded-xl {gkCount >= 1 ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30' : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'} font-bold font-mono text-[11px]">
            Kiper: {gkCount} {gkCount < 1 ? '(Wajib Min 1)' : '✓'}
          </span>
          <span class="px-2.5 py-1 rounded-xl {captainCount === 1 ? 'bg-purple-500/20 text-purple-300 border border-purple-400/30' : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'} font-bold font-mono text-[11px]">
            Kapten: {captainCount === 1 ? '✓ Ditunjuk' : 'Wajib 1 (C)'}
          </span>
        </div>

        <div class="flex items-center space-x-2">
          <div class="text-xs font-mono font-bold {totalSelected === 14 ? 'text-emerald-300' : totalSelected > 14 ? 'text-rose-400' : 'text-teal-300/80'}">
            Total Kuota: <strong class="text-white text-sm">{totalSelected}</strong> / 14 Pemain
          </div>
          {#if totalSelected >= 14}
            <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
              Kuota Penuh
            </span>
          {/if}
        </div>
      </div>

      <!-- Ineligible Age Players Protection Alert -->
      {#if ineligibleAgePlayers.length > 0}
        <div class="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 shadow-sm">
          <div class="flex items-center space-x-2">
            <span class="text-base">⛔</span>
            <div>
              <span class="font-bold text-amber-300">Proteksi Batas Usia ({matchCategory}):</span>
              <span class="opacity-90"> Terdapat {ineligibleAgePlayers.length} atlet di klub Anda yang melebihi batas usia divisi {matchCategory} (Overaged) dan otomatis dinonaktifkan dari pemilihan DSP.</span>
            </div>
          </div>
          <button 
            type="button" 
            on:click={() => showIneligibleAgeList = !showIneligibleAgeList}
            class="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-[11px] whitespace-nowrap border border-amber-400/30 transition"
          >
            {showIneligibleAgeList ? 'Sembunyikan' : 'Lihat Atlet Overaged'} ({ineligibleAgePlayers.length})
          </button>
        </div>

        {#if showIneligibleAgeList}
          <div class="p-3 rounded-2xl bg-navy-950 border border-amber-500/25 space-y-2 text-xs">
            <div class="font-bold text-amber-300 text-[11px] uppercase tracking-wider">Daftar Atlet Melebihi Batas Usia Divisi {matchCategory}:</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {#each ineligibleAgePlayers as p}
                {@const check = playerAgeValidationMap.get(p.id)}
                <div class="p-2 rounded-xl bg-navy-900 border border-amber-500/15 flex items-center justify-between">
                  <div>
                    <div class="font-bold text-white text-xs">{p.fullName}</div>
                    <div class="text-[10px] text-teal-300/70 font-mono">Lahir: {p.birthDate || '-'} (Usia: {check?.age || '?'} thn)</div>
                  </div>
                  <span class="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[9px] font-bold">
                    Max {check?.maxAge} Thn
                  </span>
                </div>
              {/each}
            </div>
          </div>
        {/if}
      {/if}

      {#if validationMessage}
        <div class="p-3 rounded-xl bg-rose-500/20 border border-rose-400 text-rose-200 text-xs font-semibold flex items-center justify-between">
          <span>{validationMessage}</span>
          <button on:click={() => validationMessage = ''} class="text-rose-400 hover:text-white font-bold text-sm">✕</button>
        </div>
      {/if}

      <!-- TOOLBAR: PENCARIAN, FILTER POSISI, FILTER STATUS DSP & SORTIR -->
      <div class="p-4 rounded-2xl bg-navy-950/80 border border-brand-500/25 space-y-3.5 shadow-lg">
        
        <!-- Baris 1: Search Input & Dropdown Sortir & Quick Action Buttons -->
        <div class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          <!-- Search Input -->
          <div class="relative flex-1">
            <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-teal-400">🔍</span>
            <input 
              type="text" 
              bind:value={searchQuery}
              placeholder="Cari nama atlet, panggilan, atau nomor punggung (contoh: 10, Ilham, Fahri)..."
              class="w-full bg-navy-900/90 border border-brand-500/30 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-teal-200/40 focus:outline-none focus:border-brand-400 transition"
            />
            {#if searchQuery}
              <button 
                type="button"
                on:click={() => searchQuery = ''}
                class="absolute right-3 top-1/2 -translate-y-1/2 text-teal-300/50 hover:text-white font-bold text-xs"
                title="Hapus kata kunci pencarian"
              >
                ✕
              </button>
            {/if}
          </div>

          <!-- Sortir Selector & Quick Actions -->
          <div class="flex flex-wrap items-center gap-2">
            <div class="flex items-center space-x-1.5 bg-navy-900 border border-brand-500/30 rounded-xl px-2.5 py-1 text-xs">
              <span class="text-teal-300/70 font-semibold text-[11px] whitespace-nowrap">Urutkan:</span>
              <select 
                bind:value={sortBy}
                class="bg-transparent text-brand-300 font-bold text-xs focus:outline-none cursor-pointer"
              >
                <option value="JERSEY_ASC">🔢 No. Punggung (1 → 99)</option>
                <option value="JERSEY_DESC">🔢 No. Punggung (99 → 1)</option>
                <option value="SELECTED_FIRST">✅ Yang Masuk DSP di Atas</option>
                <option value="NAME_ASC">🔤 Nama Atlet (A → Z)</option>
                <option value="NAME_DESC">🔤 Nama Atlet (Z → A)</option>
                <option value="POSITION">⚽ Posisi (Kiper → Pivot)</option>
              </select>
            </div>

            <!-- Quick Auto-Select Button -->
            <button 
              type="button"
              on:click={handleAutoSelectFirst14}
              class="px-3 py-1.5 rounded-xl bg-gradient-to-r from-teal-500 to-brand-400 hover:from-teal-400 hover:to-brand-300 text-navy-950 font-black text-xs transition shadow flex items-center space-x-1"
              title="Otomatis pilih 14 atlet urutan teratas (5 Inti + 9 Cadangan)"
            >
              <span>⚡</span>
              <span>Pilih 14 Otomatis</span>
            </button>

            <!-- Reset Selection Button -->
            <button 
              type="button"
              on:click={handleResetSelection}
              class="px-2.5 py-1.5 rounded-xl bg-navy-900 hover:bg-rose-500/20 text-teal-300 hover:text-rose-300 border border-brand-500/20 text-xs font-semibold transition"
              title="Kosongkan seluruh centang pilihan DSP"
            >
              🔄 Reset Pilihan
            </button>
          </div>
        </div>

        <!-- Baris 2: Filter Posisi & Filter Status DSP -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-brand-500/15 text-xs">
          
          <!-- Filter Posisi Tabs -->
          <div class="flex items-center space-x-1.5 overflow-x-auto custom-scrollbar pb-1 sm:pb-0">
            <span class="text-teal-300/60 text-[11px] font-semibold whitespace-nowrap mr-1">Posisi:</span>
            
            <button 
              type="button"
              on:click={() => selectedPositionFilter = 'ALL'}
              class="px-2.5 py-1 rounded-lg font-bold text-[11px] transition whitespace-nowrap {selectedPositionFilter === 'ALL' ? 'bg-brand-500 text-navy-950 shadow' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
            >
              Semua ({rosterState.length})
            </button>

            <button 
              type="button"
              on:click={() => selectedPositionFilter = 'GK'}
              class="px-2.5 py-1 rounded-lg font-bold text-[11px] transition whitespace-nowrap flex items-center space-x-1 {selectedPositionFilter === 'GK' ? 'bg-teal-400 text-navy-950 shadow' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
            >
              <span>🧤 Kiper</span>
              <span class="font-mono text-[10px] px-1 rounded bg-navy-950/40">{countGk}</span>
            </button>

            <button 
              type="button"
              on:click={() => selectedPositionFilter = 'ANCHOR'}
              class="px-2.5 py-1 rounded-lg font-bold text-[11px] transition whitespace-nowrap flex items-center space-x-1 {selectedPositionFilter === 'ANCHOR' ? 'bg-indigo-400 text-navy-950 shadow' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
            >
              <span>🛡️ Anchor</span>
              <span class="font-mono text-[10px] px-1 rounded bg-navy-950/40">{countAnchor}</span>
            </button>

            <button 
              type="button"
              on:click={() => selectedPositionFilter = 'FLANK'}
              class="px-2.5 py-1 rounded-lg font-bold text-[11px] transition whitespace-nowrap flex items-center space-x-1 {selectedPositionFilter === 'FLANK' ? 'bg-amber-400 text-navy-950 shadow' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
            >
              <span>⚡ Flank</span>
              <span class="font-mono text-[10px] px-1 rounded bg-navy-950/40">{countFlank}</span>
            </button>

            <button 
              type="button"
              on:click={() => selectedPositionFilter = 'PIVOT'}
              class="px-2.5 py-1 rounded-lg font-bold text-[11px] transition whitespace-nowrap flex items-center space-x-1 {selectedPositionFilter === 'PIVOT' ? 'bg-rose-400 text-navy-950 shadow' : 'bg-navy-900/80 text-teal-200/70 hover:text-white border border-brand-500/20'}"
            >
              <span>🎯 Pivot</span>
              <span class="font-mono text-[10px] px-1 rounded bg-navy-950/40">{countPivot}</span>
            </button>
          </div>

          <!-- Filter Status DSP Tabs -->
          <div class="flex items-center space-x-1.5 overflow-x-auto custom-scrollbar pb-1 sm:pb-0">
            <span class="text-teal-300/60 text-[11px] font-semibold whitespace-nowrap mr-1">Status:</span>

            <button 
              type="button"
              on:click={() => selectedStatusFilter = 'ALL'}
              class="px-2 py-0.5 rounded-lg text-[10px] font-bold transition whitespace-nowrap {selectedStatusFilter === 'ALL' ? 'bg-brand-500/30 text-brand-300 border border-brand-400/50' : 'bg-navy-900 text-teal-300/50 hover:text-white'}"
            >
              Semua
            </button>

            <button 
              type="button"
              on:click={() => selectedStatusFilter = 'SELECTED'}
              class="px-2 py-0.5 rounded-lg text-[10px] font-bold transition whitespace-nowrap {selectedStatusFilter === 'SELECTED' ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-400/50' : 'bg-navy-900 text-teal-300/50 hover:text-white'}"
            >
              ✅ Terpilih ({totalSelected})
            </button>

            <button 
              type="button"
              on:click={() => selectedStatusFilter = 'STARTING'}
              class="px-2 py-0.5 rounded-lg text-[10px] font-bold transition whitespace-nowrap {selectedStatusFilter === 'STARTING' ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-400/50' : 'bg-navy-900 text-teal-300/50 hover:text-white'}"
            >
              ⭐ Inti ({startingCount})
            </button>

            <button 
              type="button"
              on:click={() => selectedStatusFilter = 'SUB'}
              class="px-2 py-0.5 rounded-lg text-[10px] font-bold transition whitespace-nowrap {selectedStatusFilter === 'SUB' ? 'bg-blue-500/30 text-blue-300 border border-blue-400/50' : 'bg-navy-900 text-teal-300/50 hover:text-white'}"
            >
              🔄 Cadangan ({subCount})
            </button>

            <button 
              type="button"
              on:click={() => selectedStatusFilter = 'UNSELECTED'}
              class="px-2 py-0.5 rounded-lg text-[10px] font-bold transition whitespace-nowrap {selectedStatusFilter === 'UNSELECTED' ? 'bg-slate-700 text-slate-200 border border-slate-500' : 'bg-navy-900 text-teal-300/50 hover:text-white'}"
            >
              Belum ({rosterState.length - totalSelected})
            </button>
          </div>
        </div>
      </div>

      <!-- Players Selection Matrix Table -->
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-teal-200 flex items-center space-x-1.5">
            <span>✅</span>
            <span>Daftar Pemain Terverifikasi (Hanya Atlet APPROVED yang dapat masuk DSP)</span>
          </span>
          <span class="text-[11px] text-teal-300/60 font-mono">
            Menampilkan: <strong class="text-brand-300 font-bold">{filteredRoster.length}</strong> dari {rosterState.length} atlet
          </span>
        </div>

        <!-- 1. MOBILE & TABLET TOUCH CARDS (Visible on Small / Mobile Screens) -->
        <div class="block md:hidden space-y-3">
          {#if rosterState.length === 0}
            <div class="py-8 text-center text-teal-200/50 text-xs">
              Tidak ada pemain terverifikasi (APPROVED) yang terdaftar pada klub ini.
            </div>
          {:else if filteredRoster.length === 0}
            <div class="py-8 text-center text-teal-200/70 space-y-2">
              <div class="text-2xl">🔍</div>
              <div class="text-sm font-bold text-white">Tidak ada pemain yang cocok dengan "{searchQuery}"</div>
              <button 
                type="button" 
                on:click={handleResetFilters}
                class="mt-2 px-3.5 py-1.5 rounded-xl bg-brand-500/20 text-brand-300 text-xs font-bold border border-brand-400/30"
              >
                🧹 Reset Pencarian
              </button>
            </div>
          {:else}
            {#each filteredRoster as item}
              {@const isMaxReached = totalSelected >= 14 && !item.selected}
              {@const ageCheck = playerAgeValidationMap.get(item.player.id)}
              <div class="p-3.5 rounded-2xl border transition space-y-3 {item.status === 'P' ? 'bg-brand-500/15 border-brand-400/40 shadow-md' : item.status === 'S' ? 'bg-blue-500/10 border-blue-400/30' : 'bg-navy-950/60 border-brand-500/15 opacity-70'}">
                
                <!-- Card Header: Checkbox + Avatar + Info + Jersey -->
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center space-x-2.5">
                    <input 
                      type="checkbox" 
                      checked={item.selected} 
                      disabled={isMaxReached}
                      on:change={() => togglePlayerSelection(item)}
                      class="rounded text-brand-500 focus:ring-0 w-5 h-5 cursor-pointer disabled:cursor-not-allowed disabled:opacity-30 shrink-0"
                    />
                    <img 
                      src={item.player.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&auto=format&fit=crop&q=80"} 
                      alt={item.player.fullName} 
                      class="w-10 h-10 rounded-xl object-cover border border-brand-500/30 shrink-0" 
                    />
                    <div>
                      <div class="font-bold text-white text-xs flex items-center space-x-1.5">
                        <span>{item.player.fullName}</span>
                        {#if item.isCaptain}
                          <span class="px-1.5 py-0.2 rounded bg-amber-400 text-navy-950 font-black text-[9px]">© C</span>
                        {/if}
                        {#if item.isGk || item.player.position === "GK"}
                          <span class="px-1.5 py-0.2 rounded bg-teal-400 text-navy-950 font-black text-[9px]">GK</span>
                        {/if}
                      </div>
                      <div class="text-[10px] text-teal-300/70 font-mono mt-0.5">
                        Posisi: <strong class="text-white">{item.player.position || 'FLANK'}</strong> • Usia {ageCheck?.age || '-'} thn
                      </div>
                    </div>
                  </div>

                  <div class="text-right shrink-0">
                    <span class="px-2.5 py-1 rounded-xl bg-navy-900 border border-brand-500/30 text-white font-mono font-black text-xs inline-block">
                      #{item.player.jerseyNumber || '-'}
                    </span>
                  </div>
                </div>

                <!-- Big Touch Status Segmented Pill: Inti (P) / Cadangan (S) / Non-play (N) -->
                <div class="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-navy-900 border border-brand-500/20 text-xs font-bold">
                  <button 
                    type="button"
                    on:click={() => handleSetStatus(item, 'P')}
                    class="py-2 rounded-lg transition flex items-center justify-center space-x-1 {item.status === 'P' ? 'bg-emerald-500 text-navy-950 font-black shadow-md' : 'text-teal-200/60 hover:text-white'}"
                  >
                    <span>⚡</span>
                    <span>Inti (P)</span>
                  </button>
                  <button 
                    type="button"
                    on:click={() => handleSetStatus(item, 'S')}
                    class="py-2 rounded-lg transition flex items-center justify-center space-x-1 {item.status === 'S' ? 'bg-blue-500 text-white font-black shadow-md' : 'text-teal-200/60 hover:text-white'}"
                  >
                    <span>🔄</span>
                    <span>Cadangan</span>
                  </button>
                  <button 
                    type="button"
                    on:click={() => handleSetStatus(item, 'N')}
                    class="py-2 rounded-lg transition flex items-center justify-center space-x-1 {item.status === 'N' ? 'bg-navy-800 text-teal-300 font-bold' : 'text-teal-200/40 hover:text-white'}"
                  >
                    <span>✕</span>
                    <span>Non-Play</span>
                  </button>
                </div>

                <!-- Quick Badges: Captain (C) & Kiper (GK) Toggles -->
                <div class="flex items-center justify-between gap-2 pt-1 border-t border-brand-500/10">
                  <button 
                    type="button"
                    on:click={() => handleSetCaptain(item)}
                    class="flex-1 py-1.5 px-2 rounded-xl text-[11px] font-bold transition flex items-center justify-center space-x-1.5 {item.isCaptain ? 'bg-amber-400 text-navy-950 font-black shadow-md' : 'bg-navy-900/80 text-teal-300/60 border border-brand-500/20'}"
                  >
                    <span>©</span>
                    <span>{item.isCaptain ? 'Kapten Ditunjuk (C)' : 'Pilih sbg Kapten'}</span>
                  </button>

                  <button 
                    type="button"
                    on:click={() => { item.isGk = !item.isGk; rosterState = [...rosterState]; }}
                    class="flex-1 py-1.5 px-2 rounded-xl text-[11px] font-bold transition flex items-center justify-center space-x-1.5 {item.isGk ? 'bg-teal-400 text-navy-950 font-black shadow-md' : 'bg-navy-900/80 text-teal-300/60 border border-brand-500/20'}"
                  >
                    <span>🧤</span>
                    <span>{item.isGk ? 'Kiper (GK)' : 'Tandai Kiper'}</span>
                  </button>
                </div>

              </div>
            {/each}
          {/if}
        </div>

        <!-- 2. DESKTOP & TABLET HIGH-DENSITY TABLE (Visible on Medium+ Screens) -->
        <div class="hidden md:block overflow-x-auto rounded-2xl border border-brand-500/20">
          <table class="w-full text-left text-xs">
            <thead class="bg-navy-950 text-brand-300 uppercase tracking-wider font-bold text-[11px] border-b border-brand-500/20">
              <tr>
                <th class="py-2.5 px-3 w-10 text-center">Pilih</th>
                <th class="py-2.5 px-3 w-12 text-center">No</th>
                <th class="py-2.5 px-3">Nama Atlet</th>
                <th class="py-2.5 px-3">Posisi</th>
                <th class="py-2.5 px-3 text-center w-36">Status Lapangan</th>
                <th class="py-2.5 px-3 text-center w-24">Kapten</th>
                <th class="py-2.5 px-3 text-center w-20">Kiper</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-brand-500/10">
              {#if rosterState.length === 0}
                <tr>
                  <td colspan="7" class="py-8 text-center text-teal-200/50">
                    Tidak ada pemain terverifikasi (APPROVED) yang terdaftar pada klub ini.
                  </td>
                </tr>
              {:else if filteredRoster.length === 0}
                <tr>
                  <td colspan="7" class="py-8 text-center text-teal-200/70 space-y-2">
                    <div class="text-2xl">🔍</div>
                    <div class="text-sm font-bold text-white">Tidak ada pemain yang sesuai dengan filter pencarian "{searchQuery}"</div>
                    <p class="text-xs text-teal-200/50">Silakan periksa ejaan atau reset filter untuk menampilkan semua pemain.</p>
                    <button 
                      type="button" 
                      on:click={handleResetFilters}
                      class="mt-2 px-3.5 py-1.5 rounded-xl bg-brand-500/20 text-brand-300 text-xs font-bold border border-brand-400/30 hover:bg-brand-500 hover:text-navy-950 transition"
                    >
                      🧹 Reset Pencarian & Filter
                    </button>
                  </td>
                </tr>
              {:else}
                {#each filteredRoster as item}
                  {@const isMaxReached = totalSelected >= 14 && !item.selected}
                  {@const ageCheck = playerAgeValidationMap.get(item.player.id)}
                  <tr class="hover:bg-brand-500/5 transition {item.status === 'P' ? 'bg-brand-500/10' : item.status === 'S' ? 'bg-navy-950/40' : 'opacity-60'}">
                    
                    <!-- Checkbox Included in 14 DSP with Auto-Disable Protection -->
                    <td class="py-2.5 px-3 text-center">
                      <input 
                        type="checkbox" 
                        checked={item.selected} 
                        disabled={isMaxReached}
                        on:change={() => togglePlayerSelection(item)}
                        title={isMaxReached ? 'Batas maksimal 14 pemain sudah tercapai!' : 'Pilih pemain untuk masuk DSP'}
                        class="rounded text-brand-500 focus:ring-0 w-4 h-4 cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
                      />
                    </td>

                    <!-- Jersey Number -->
                    <td class="py-2.5 px-3 text-center font-mono font-bold text-white">
                      #{item.player.jerseyNumber || '-'}
                    </td>

                    <!-- Player Name & Photo -->
                    <td class="py-2.5 px-3">
                      <div class="flex items-center space-x-2.5">
                        <img 
                          src={item.player.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&auto=format&fit=crop&q=80"} 
                          alt={item.player.fullName} 
                          class="w-7 h-7 rounded-full object-cover border border-brand-500/30" 
                        />
                        <div>
                          <div class="font-bold text-white flex items-center space-x-1.5">
                            <span>{item.player.fullName}</span>
                            {#if item.isCaptain}
                              <span class="px-1.5 py-0.2 rounded bg-amber-400 text-navy-950 font-black text-[9px]">© C</span>
                            {/if}
                            {#if item.isGk || item.player.position === "GK"}
                              <span class="px-1.5 py-0.2 rounded bg-teal-400 text-navy-950 font-black text-[9px]">GK</span>
                            {/if}
                          </div>
                          <div class="text-[10px] text-teal-300/60 font-mono flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span>{item.player.birthPlace}, {item.player.birthDate}</span>
                            {#if ageCheck}
                              <span class="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-bold">
                                Usia: {ageCheck.age} thn ({ageCheck.naturalCategory})
                              </span>
                              {#if ageCheck.isPlayingUp}
                                <span class="px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-300 border border-blue-400/30 text-[9px] font-bold" title="Atlet Naik Kategori (Playing Up)">
                                  🚀 Naik Kategori
                                </span>
                              {/if}
                            {/if}
                            <span>• NISN: {item.player.nisn || '-'}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <!-- Position -->
                    <td class="py-2.5 px-3 font-mono text-teal-200">
                      <span class="px-2 py-0.5 rounded bg-navy-900 border border-brand-500/20 font-bold text-[10px]">
                        {item.player.position || 'FLANK'}
                      </span>
                    </td>

                    <!-- Status Selector: P (Inti), S (Cadangan), N (Non-play) -->
                    <td class="py-2.5 px-3 text-center">
                      <div class="inline-flex rounded-xl bg-navy-900 p-0.5 border border-brand-500/20 text-[10px] font-bold">
                        <button 
                          type="button"
                          on:click={() => handleSetStatus(item, 'P')}
                          class="px-2 py-1 rounded-lg transition {item.status === 'P' ? 'bg-emerald-500 text-navy-950 font-black shadow' : 'text-teal-200/60 hover:text-white'}"
                          title="Starting 5 (Pemain Inti)"
                        >
                          P (Inti)
                        </button>
                        <button 
                          type="button"
                          on:click={() => handleSetStatus(item, 'S')}
                          class="px-2 py-1 rounded-lg transition {item.status === 'S' ? 'bg-blue-500 text-white font-bold shadow' : 'text-teal-200/60 hover:text-white'}"
                          title="Substitute (Cadangan)"
                        >
                          S (Cad)
                        </button>
                        <button 
                          type="button"
                          on:click={() => handleSetStatus(item, 'N')}
                          class="px-1.5 py-1 rounded-lg transition {item.status === 'N' ? 'bg-navy-800 text-teal-300' : 'text-teal-200/40 hover:text-white'}"
                          title="Non-Playing"
                        >
                          N
                        </button>
                      </div>
                    </td>

                    <!-- Captain Toggle -->
                    <td class="py-2.5 px-3 text-center">
                      <button 
                        type="button"
                        on:click={() => handleSetCaptain(item)}
                        class="px-2.5 py-1 rounded-lg text-[10px] font-bold transition {item.isCaptain ? 'bg-amber-400 text-navy-950 font-black shadow-md' : 'bg-navy-900 text-teal-300/50 hover:text-white'}"
                      >
                        {item.isCaptain ? '© Kapten' : 'Jadikan C'}
                      </button>
                    </td>

                    <!-- Goalkeeper Toggle -->
                    <td class="py-2.5 px-3 text-center">
                      <input 
                        type="checkbox" 
                        bind:checked={item.isGk} 
                        class="rounded text-amber-500 focus:ring-0 w-4 h-4 cursor-pointer"
                        title="Tandai sebagai Kiper (GK)"
                      />
                    </td>

                  </tr>
                {/each}
              {/if}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Unverified Players Accordion Notice -->
      {#if unverifiedPlayers.length > 0}
        <div class="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-3.5 space-y-2 text-xs">
          <div class="flex items-center justify-between">
            <span class="font-bold text-rose-300 flex items-center space-x-1.5">
              <span>⚠️</span>
              <span>{unverifiedPlayers.length} Atlet Klub Belum Lolos Verifikasi (Tidak Dapat Masuk DSP)</span>
            </span>
            <button 
              type="button" 
              on:click={() => showUnverifiedList = !showUnverifiedList}
              class="text-[11px] text-rose-300 hover:text-white font-bold underline"
            >
              {showUnverifiedList ? 'Sembunyikan Rincian ▴' : 'Lihat Atlet Terkendala ▾'}
            </button>
          </div>

          {#if showUnverifiedList}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-rose-500/20">
              {#each unverifiedPlayers as up}
                <div class="p-2.5 rounded-xl bg-navy-950/60 border border-rose-500/20 flex items-center justify-between">
                  <div>
                    <div class="font-bold text-white">{up.fullName}</div>
                    <div class="text-[10px] text-rose-200/70">{up.verificationNotes || 'Menunggu verifikasi dokumen oleh Superadmin'}</div>
                  </div>
                  <span class="px-2 py-0.5 rounded-md text-[9px] font-bold uppercase bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    {up.verificationStatus}
                  </span>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      {/if}

      <!-- Sticky Action Bottom Bar (Optimized for Mobile/Tablet One-Hand Tap) -->
      <div class="sticky bottom-0 bg-navy-950/95 backdrop-blur-md p-3.5 -mx-6 -mb-6 rounded-b-3xl border-t border-brand-500/25 z-20 flex flex-col sm:flex-row justify-between items-center gap-3 shadow-2xl">
        <div class="text-xs text-teal-200/70 hidden sm:block">
          💡 Regulasi: Tepat 5 inti (P), maks 9 cadangan (S), total 14 pemain, dan min 1 Kiper.
        </div>

        <div class="flex items-center justify-between w-full sm:w-auto gap-2">
          <button 
            type="button" 
            on:click={onClose}
            class="px-3.5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 text-xs font-bold transition"
          >
            Tutup
          </button>
          <button 
            type="button" 
            on:click={() => handleSaveOrLockDSP(false)}
            disabled={isSubmitting}
            class="px-3.5 py-2.5 rounded-xl bg-navy-900 border border-brand-500/40 hover:bg-brand-500/20 text-brand-300 text-xs font-bold transition"
          >
            💾 Draf
          </button>
          <button 
            type="button" 
            on:click={() => handleSaveOrLockDSP(true)}
            disabled={isSubmitting}
            class="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/30 transition flex items-center justify-center space-x-1.5"
          >
            <span>{isSubmitting ? 'Menyimpan...' : '🔒 Kunci & Kirim DSP'}</span>
          </button>
        </div>
      </div>
    {/if}

  </div>
</div>


<script lang="ts">
  import { playersStore, saveTeamDSP, matchReportsStore, officialsStore } from "$lib/stores/futsal";
  import { submitMatchDspApi } from "$lib/api";
  import type { Match, Player, DSPPlayer, TeamDSP, Academy, TeamOfficial } from "$lib/types";

  export let match: Match;
  export let teamSide: "teamA" | "teamB" = "teamA";
  export let currentTeamName: string = match.homeTeam.name;
  export let currentTeamId: string = teamSide === "teamA" ? match.homeTeam.id : match.awayTeam.id;
  export let academy: Academy | null = null;
  export let onClose: () => void = () => {};

  // 1. FILTER PLAYERS STRICTLY FOR THIS CLUB & VERIFICATION STATUS
  $: clubPlayers = $playersStore.filter(p => {
    const matchById = p.teamId === currentTeamId || p.teamId === (teamSide === "teamA" ? match.homeTeam.id : match.awayTeam.id);
    const matchByAcad = academy && (
      (p.academyName && p.academyName.toLowerCase().includes(academy.name.toLowerCase())) ||
      (p.teamName && p.teamName.toLowerCase().includes(academy.name.toLowerCase()))
    );
    const matchByTeamName = currentTeamName && p.teamName && (
      p.teamName.toLowerCase().includes(currentTeamName.toLowerCase()) ||
      currentTeamName.toLowerCase().includes(p.teamName.toLowerCase())
    );
    return matchById || matchByAcad || matchByTeamName;
  });

  // Fallback: If club is newly created or has no registered players, allow selecting approved players from general pool
  $: activePlayerPool = clubPlayers.length > 0 ? clubPlayers : $playersStore;
  $: isUsingFallbackPool = clubPlayers.length === 0;

  // Verified players (APPROVED) vs Unverified (PENDING / REJECTED)
  $: eligiblePlayers = activePlayerPool.filter(p => p.verificationStatus === "APPROVED");
  $: unverifiedPlayers = activePlayerPool.filter(p => p.verificationStatus !== "APPROVED");

  // 2. OFFICIALS FROM DATABASE
  $: availableCoaches = $officialsStore.filter((o: TeamOfficial) => 
    (o.role.includes("COACH") || o.role === "HEAD_COACH") &&
    (o.teamId === currentTeamId || (academy && o.academyId === academy.id) || (academy && o.academyName?.toLowerCase().includes(academy.name.toLowerCase())))
  );

  $: availableManagers = $officialsStore.filter((o: TeamOfficial) => 
    o.role === "MANAJER" &&
    (o.teamId === currentTeamId || (academy && o.academyId === academy.id) || (academy && o.academyName?.toLowerCase().includes(academy.name.toLowerCase())))
  );

  let jerseyColor = teamSide === "teamA" ? "Putih / Hijau" : "Hitam / Merah";
  let gkJerseyColor = teamSide === "teamA" ? "Kuning Stabilo" : "Biru Langit";
  let headCoach = (teamSide === "teamA" ? match.homeTeam.headCoach : match.awayTeam.headCoach) || "Coach Aryanto";
  let manager = academy?.ownerName || "Manajer Tim";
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
    const existingDSP = existingReport ? (teamSide === "teamA" ? existingReport.teamA : existingReport.teamB) : null;

    if (existingDSP && existingDSP.players && existingDSP.players.length > 0) {
      jerseyColor = existingDSP.jerseyColor;
      gkJerseyColor = existingDSP.gkJerseyColor;
      headCoach = existingDSP.headCoach;
      manager = existingDSP.manager;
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

  function togglePlayerSelection(item: SelectablePlayer) {
    if (!item.selected && totalSelected >= 14) {
      validationMessage = "⚠️ Kuota maksimal 14 pemain sudah penuh! Lepas salah satu pemain terlebih dahulu sebelum menambah pemain baru.";
      return;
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
    if (newStatus === "P") {
      if (!item.selected && totalSelected >= 14) {
        validationMessage = "⚠️ Kuota 14 pemain sudah penuh!";
        return;
      }
      if (startingCount >= 5 && item.status !== "P") {
        validationMessage = "⚠️ Pemain Inti (P) maksimal 5 orang. Ubah pemain inti lainnya menjadi Cadangan (S) terlebih dahulu.";
        return;
      }
      item.selected = true;
      item.status = "P";
    } else if (newStatus === "S") {
      if (!item.selected && totalSelected >= 14) {
        validationMessage = "⚠️ Kuota 14 pemain sudah penuh!";
        return;
      }
      item.selected = true;
      item.status = "S";
    } else {
      item.selected = false;
      item.status = "N";
      item.isCaptain = false;
    }
    rosterState = [...rosterState];
  }

  function handleSetCaptain(item: SelectablePlayer) {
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
          <span class="font-bold text-brand-300">Status DSP:</span>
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

      {#if validationMessage}
        <div class="p-3 rounded-xl bg-rose-500/20 border border-rose-400 text-rose-200 text-xs font-semibold flex items-center justify-between">
          <span>{validationMessage}</span>
          <button on:click={() => validationMessage = ''} class="text-rose-400 hover:text-white font-bold text-sm">✕</button>
        </div>
      {/if}

      <!-- Players Selection Matrix Table -->
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-teal-200 flex items-center space-x-1.5">
            <span>✅</span>
            <span>Daftar Pemain Terverifikasi (Hanya Atlet APPROVED yang dapat masuk DSP)</span>
          </span>
          <span class="text-[11px] text-teal-300/60 font-mono">Tersedia: {eligiblePlayers.length} atlet</span>
        </div>

        <div class="overflow-x-auto rounded-2xl border border-brand-500/20">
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
              {:else}
                {#each rosterState as item}
                  {@const isMaxReached = totalSelected >= 14 && !item.selected}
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
                          <div class="text-[10px] text-teal-300/60 font-mono">
                            {item.player.birthPlace}, {item.player.birthDate} • NISN: {item.player.nisn || '-'}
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

      <!-- Action Bottom Bar -->
      <div class="flex flex-col sm:flex-row justify-between items-center gap-3 pt-4 border-t border-brand-500/15">
        <div class="text-xs text-teal-200/60">
          💡 Regulasi: Tepat 5 pemain inti (P), maks 9 cadangan (S), total maks 14 pemain, dan min 1 Kiper.
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button 
            type="button" 
            on:click={onClose}
            class="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 text-xs font-bold transition"
          >
            Tutup
          </button>
          <button 
            type="button" 
            on:click={() => handleSaveOrLockDSP(false)}
            disabled={isSubmitting}
            class="px-4 py-2.5 rounded-xl bg-navy-900 border border-brand-500/40 hover:bg-brand-500/20 text-brand-300 text-xs font-bold transition"
          >
            💾 Simpan Draf
          </button>
          <button 
            type="button" 
            on:click={() => handleSaveOrLockDSP(true)}
            disabled={isSubmitting}
            class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/30 transition flex items-center space-x-1.5"
          >
            <span>{isSubmitting ? 'Menyimpan...' : '🔒 Kunci & Kirim DSP Resmi'}</span>
          </button>
        </div>
      </div>
    {/if}

  </div>
</div>


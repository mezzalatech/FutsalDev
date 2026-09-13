<script lang="ts">
  import { playersStore, saveTeamDSP, matchReportsStore } from "$lib/stores/futsal";
  import type { Match, Player, DSPPlayer, TeamDSP } from "$lib/types";

  export let match: Match;
  export let teamSide: "teamA" | "teamB" = "teamA";
  export let currentTeamName: string = match.homeTeam.name;
  export let onClose: () => void = () => {};

  const teamId = teamSide === "teamA" ? match.homeTeam.id : match.awayTeam.id;

  // Filter verified players belonging to this team or general pool
  $: eligiblePlayers = $playersStore.filter(p => p.verificationStatus === "APPROVED");

  let jerseyColor = teamSide === "teamA" ? "Putih / Hijau" : "Hitam / Merah";
  let gkJerseyColor = teamSide === "teamA" ? "Kuning" : "Biru";
  let headCoach = (teamSide === "teamA" ? match.homeTeam.headCoach : match.awayTeam.headCoach) || "Coach Aryanto";
  let manager = "SAUKANI";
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

  // Initialize from existing report if available or default from store
  $: {
    const existingReport = $matchReportsStore[match.id];
    const existingDSP = existingReport ? (teamSide === "teamA" ? existingReport.teamA : existingReport.teamB) : null;

    if (existingDSP && existingDSP.players && existingDSP.players.length > 0) {
      jerseyColor = existingDSP.jerseyColor;
      gkJerseyColor = existingDSP.gkJerseyColor;
      headCoach = existingDSP.headCoach;
      manager = existingDSP.manager;
    }

    if (rosterState.length === 0) {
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
  $: totalSelected = rosterState.filter(r => r.selected).length;

  let validationMessage = "";
  let isSubmitting = false;
  let submitSuccess = false;

  function handleSetStatus(item: SelectablePlayer, newStatus: "P" | "S" | "N" | "A") {
    item.status = newStatus;
    if (newStatus === "P" || newStatus === "S") {
      item.selected = true;
    }
    rosterState = [...rosterState];
  }

  function handleSetCaptain(item: SelectablePlayer) {
    rosterState.forEach(r => r.isCaptain = false);
    item.isCaptain = true;
    rosterState = [...rosterState];
  }

  function handleSubmitDSP() {
    if (startingCount !== 5) {
      validationMessage = `⚠️ Pemain Inti (P) harus tepat 5 orang. Saat ini dipilih: ${startingCount} orang.`;
      return;
    }

    if (gkCount < 1) {
      validationMessage = `⚠️ Wajib memilih minimal 1 orang Kiper (GK) dalam DSP.`;
      return;
    }

    if (totalSelected > 14) {
      validationMessage = `⚠️ Maksimal kuota DSP adalah 14 pemain sesuai regulasi AAFI. Saat ini: ${totalSelected} pemain.`;
      return;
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
      teamId,
      teamName: currentTeamName,
      jerseyColor,
      gkJerseyColor,
      headCoach,
      manager,
      timeOut1stHalf: timeOut1,
      timeOut2ndHalf: timeOut2,
      players: dspPlayers,
      isLocked: true,
      submittedAt: new Date().toISOString(),
    };

    saveTeamDSP(match.id, teamSide, dspPayload);

    setTimeout(() => {
      isSubmitting = false;
      submitSuccess = true;
      setTimeout(() => {
        onClose();
      }, 1500);
    }, 600);
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
  <div class="glass-panel max-w-4xl w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-6 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-start pb-4 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-2xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center text-xl">
          📋
        </div>
        <div>
          <span class="text-[10px] font-bold uppercase tracking-widest text-brand-300">Portal Manajer Tim • Formulir DSP Resmi</span>
          <h2 class="text-lg font-bold text-white font-heading">Input Daftar Susunan Pemain (DSP): {currentTeamName}</h2>
          <p class="text-xs text-teal-200/60">Pertandingan: {match.homeTeam.name} vs {match.awayTeam.name} ({match.competitionTitle})</p>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold p-1">✕</button>
    </div>

    {#if submitSuccess}
      <div class="p-6 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-center space-y-2">
        <div class="text-4xl text-emerald-300">✓</div>
        <h3 class="text-base font-bold text-white">DSP Resmi Berhasil Disubmit & Dikunci!</h3>
        <p class="text-xs text-emerald-200/80">Data telah dikirimkan ke Pengawas Pertandingan (Match Commissioner) & Meja Wasit.</p>
      </div>
    {:else}
      <!-- Team Officials & Jersey Info Form -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 rounded-2xl bg-navy-950/70 border border-brand-500/20 text-xs">
        <div>
          <label class="font-bold text-teal-200 block mb-1">Warna Jersey Pemain *</label>
          <input type="text" bind:value={jerseyColor} placeholder="cth: Putih / Hijau" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400" />
        </div>
        <div>
          <label class="font-bold text-teal-200 block mb-1">Warna Jersey Kiper (GK) *</label>
          <input type="text" bind:value={gkJerseyColor} placeholder="cth: Kuning Stabilo" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400" />
        </div>
        <div>
          <label class="font-bold text-teal-200 block mb-1">Head Coach (Pelatih) *</label>
          <input type="text" bind:value={headCoach} placeholder="Nama Pelatih..." class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400" />
        </div>
        <div>
          <label class="font-bold text-teal-200 block mb-1">Manajer Tim *</label>
          <input type="text" bind:value={manager} placeholder="Nama Manajer..." class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400" />
        </div>
      </div>

      <!-- DSP Quota & Status Summary Banner -->
      <div class="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-navy-950 to-navy-900 border border-brand-500/25 text-xs">
        <div class="flex items-center space-x-3">
          <span class="font-bold text-brand-300">Formasi Tim:</span>
          <span class="px-2.5 py-1 rounded-xl {startingCount === 5 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40' : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'} font-bold font-mono">
            Inti (P): {startingCount} / 5
          </span>
          <span class="px-2.5 py-1 rounded-xl bg-blue-500/20 text-blue-300 border border-blue-400/30 font-bold font-mono">
            Cadangan (S): {subCount}
          </span>
          <span class="px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/30 font-bold font-mono">
            Kiper (GK): {gkCount}
          </span>
        </div>

        <div class="text-teal-300/70 font-mono">
          Total DSP: <strong>{totalSelected}</strong> / 14 Pemain
        </div>
      </div>

      {#if validationMessage}
        <div class="p-3 rounded-xl bg-rose-500/20 border border-rose-400 text-rose-200 text-xs font-semibold">
          {validationMessage}
        </div>
      {/if}

      <!-- Players Selection Matrix Table -->
      <div class="overflow-x-auto rounded-2xl border border-brand-500/20">
        <table class="w-full text-left text-xs">
          <thead class="bg-navy-950 text-brand-300 uppercase tracking-wider font-bold text-[11px] border-b border-brand-500/20">
            <tr>
              <th class="py-2.5 px-3 w-10 text-center">Pilih</th>
              <th class="py-2.5 px-3 w-12 text-center">No</th>
              <th class="py-2.5 px-3">Nama Atlet</th>
              <th class="py-2.5 px-3">Posisi</th>
              <th class="py-2.5 px-3 text-center w-36">Status di Pertandingan</th>
              <th class="py-2.5 px-3 text-center w-24">Kapten</th>
              <th class="py-2.5 px-3 text-center w-24">Kiper</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-brand-500/10">
            {#each rosterState as item, idx}
              <tr class="hover:bg-brand-500/5 transition {item.status === 'P' ? 'bg-brand-500/10' : item.status === 'S' ? 'bg-navy-950/40' : 'opacity-60'}">
                
                <!-- Checkbox Included in 14 DSP -->
                <td class="py-2.5 px-3 text-center">
                  <input 
                    type="checkbox" 
                    bind:checked={item.selected} 
                    on:change={() => {
                      if (!item.selected) item.status = "N";
                      else if (item.status === "N") item.status = "S";
                    }}
                    class="rounded text-brand-500 focus:ring-0 w-4 h-4 cursor-pointer"
                  />
                </td>

                <!-- Jersey Number -->
                <td class="py-2.5 px-3 text-center font-mono font-bold text-white">
                  #{item.player.jerseyNumber}
                </td>

                <!-- Player Name & Photo -->
                <td class="py-2.5 px-3">
                  <div class="flex items-center space-x-2.5">
                    <img src={item.player.photoUrl} alt={item.player.fullName} class="w-7 h-7 rounded-full object-cover border border-brand-500/30" />
                    <div>
                      <div class="font-bold text-white">{item.player.fullName}</div>
                      <div class="text-[10px] text-teal-300/60 font-mono">{item.player.birthDate}</div>
                    </div>
                  </div>
                </td>

                <!-- Position -->
                <td class="py-2.5 px-3 font-mono text-teal-200">
                  {item.player.position}
                </td>

                <!-- Status Selector: P (Inti), S (Cadangan), N (Non-play), A (Absent) -->
                <td class="py-2.5 px-3 text-center">
                  <div class="inline-flex rounded-xl bg-navy-900 p-0.5 border border-brand-500/20 text-[10px] font-bold">
                    <button 
                      type="button"
                      on:click={() => handleSetStatus(item, 'P')}
                      class="px-2 py-1 rounded-lg transition {item.status === 'P' ? 'bg-emerald-500 text-navy-950 font-black shadow' : 'text-teal-200/60 hover:text-white'}"
                      title="Starting 5 (Inti)"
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
                    title="Centang jika pemain bertindak sebagai Kiper"
                  />
                </td>

              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <!-- Action Bottom Bar -->
      <div class="flex flex-col sm:flex-row justify-between items-center gap-3 pt-4 border-t border-brand-500/15">
        <div class="text-xs text-teal-200/60">
          💡 Pastikan susunan pemain telah divalidasi oleh pelatih kepala sebelum dikunci.
        </div>

        <div class="flex space-x-2">
          <button 
            type="button" 
            on:click={onClose}
            class="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 text-xs font-bold transition"
          >
            Batal
          </button>
          <button 
            type="button" 
            on:click={handleSubmitDSP}
            disabled={isSubmitting}
            class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/30 transition flex items-center space-x-1.5"
          >
            <span>{isSubmitting ? 'Mengirim DSP...' : '🔒 Simpan & Kunci DSP Resmi'}</span>
          </button>
        </div>
      </div>
    {/if}

  </div>
</div>

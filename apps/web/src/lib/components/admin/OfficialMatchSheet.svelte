<script lang="ts">
  import type { Match, OfficialMatchReport } from "../../types";
  import { matchReportsStore, saveOfficialMatchReport, initialMatchReport } from "../../stores/futsal";

  export let match: Match | null = null;
  export let editable = true;

  let isEditing = true;
  let saveNotification = false;

  const matchId = match?.id || "m-1";

  // Load from store or initialize
  let report: OfficialMatchReport = {
    ...initialMatchReport,
    matchId,
    competitionTitle: match?.competitionTitle || initialMatchReport.competitionTitle,
    teamA: {
      ...initialMatchReport.teamA,
      teamName: match?.homeTeam?.name || initialMatchReport.teamA.teamName,
      headCoach: match?.homeTeam?.headCoach || initialMatchReport.teamA.headCoach,
    },
    teamB: {
      ...initialMatchReport.teamB,
      teamName: match?.awayTeam?.name || initialMatchReport.teamB.teamName,
      headCoach: match?.awayTeam?.headCoach || initialMatchReport.teamB.headCoach,
    },
  };

  $: {
    if ($matchReportsStore[matchId]) {
      report = { ...$matchReportsStore[matchId] };
    }
  }

  // Reactive calculations
  $: fullTimeA = Number(report.score1stA || 0) + Number(report.score2ndA || 0);
  $: fullTimeB = Number(report.score1stB || 0) + Number(report.score2ndB || 0);

  $: totalFoulsA1 = (report.foulsA1 || []).filter(Boolean).length;
  $: totalFoulsA2 = (report.foulsA2 || []).filter(Boolean).length;
  $: totalFoulsB1 = (report.foulsB1 || []).filter(Boolean).length;
  $: totalFoulsB2 = (report.foulsB2 || []).filter(Boolean).length;

  function toggleFoul(half: "A1" | "A2" | "B1" | "B2", index: number) {
    if (!isEditing) return;
    if (half === "A1") {
      report.foulsA1[index] = !report.foulsA1[index];
    } else if (half === "A2") {
      report.foulsA2[index] = !report.foulsA2[index];
    } else if (half === "B1") {
      report.foulsB1[index] = !report.foulsB1[index];
    } else if (half === "B2") {
      report.foulsB2[index] = !report.foulsB2[index];
    }
    handleAutoSave();
  }

  function togglePlayerStatus(team: "teamA" | "teamB", playerIndex: number, status: "P" | "S" | "N" | "A") {
    if (!isEditing) return;
    report[team].players[playerIndex].status = status;
    handleAutoSave();
  }

  function handleAutoSave() {
    saveOfficialMatchReport(report);
  }

  function handleFinalizeReport() {
    report.status = "FINALIZED";
    saveOfficialMatchReport(report);
    saveNotification = true;
    setTimeout(() => {
      saveNotification = false;
    }, 2500);
  }
</script>

<!-- Official AAFI Excel-Themed Match Report Component -->
<div class="space-y-3">
  
  <!-- Editor Mode Switcher Bar (Hidden on print) -->
  <div class="print:hidden flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-navy-950/90 border border-brand-500/20 text-xs">
    <div class="flex items-center space-x-2">
      <span class="font-bold text-brand-300">Mode Operator Pengawas:</span>
      <button 
        type="button"
        on:click={() => isEditing = true}
        class="px-3 py-1.5 rounded-xl font-bold transition {isEditing ? 'bg-gradient-to-r from-brand-500 to-teal-400 text-navy-950 shadow-md' : 'bg-navy-900 text-teal-200/60 hover:text-white'}"
      >
        ✏️ Mode Input / Wasit Meja
      </button>
      <button 
        type="button"
        on:click={() => isEditing = false}
        class="px-3 py-1.5 rounded-xl font-bold transition {!isEditing ? 'bg-brand-500 text-navy-950 shadow-md' : 'bg-navy-900 text-teal-200/60 hover:text-white'}"
      >
        👁️ Mode Pratinjau Bersih
      </button>
    </div>

    <div class="flex items-center space-x-2">
      {#if saveNotification}
        <span class="text-emerald-400 font-bold animate-pulse">✓ Laporan Disahkan & Dikunci!</span>
      {/if}
      <button 
        type="button"
        on:click={handleFinalizeReport}
        class="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-sm flex items-center space-x-1"
      >
        <span>🔒 Sahkan & Kunci Berita Acara</span>
      </button>
    </div>
  </div>

  <!-- Excel Grid Container -->
  <div class="bg-white text-slate-900 font-sans p-4 sm:p-6 rounded-2xl shadow-2xl border border-slate-300 overflow-x-auto text-[11px] leading-tight select-none print:p-0 print:border-none print:shadow-none print:text-black">
    
    <div class="min-w-[1040px] mx-auto border-2 border-slate-800 bg-white">
      
      <!-- Top Referee Bar -->
      <div class="grid grid-cols-4 bg-[#e2efda] border-b-2 border-slate-800 font-bold text-center py-1.5 text-xs text-slate-800 items-center">
        <div class="border-r border-slate-400 px-2 flex items-center justify-center space-x-1">
          <span>Referee:</span>
          {#if isEditing}
            <input type="text" bind:value={report.referee1} on:input={handleAutoSave} class="bg-white border border-slate-400 rounded px-1.5 py-0.5 text-xs font-black text-black uppercase w-28 text-center" />
          {:else}
            <span class="font-extrabold text-black">{report.referee1}</span>
          {/if}
        </div>

        <div class="border-r border-slate-400 px-2 flex items-center justify-center space-x-1">
          <span>2nd Referee:</span>
          {#if isEditing}
            <input type="text" bind:value={report.referee2} on:input={handleAutoSave} class="bg-white border border-slate-400 rounded px-1.5 py-0.5 text-xs font-black text-black uppercase w-28 text-center" />
          {:else}
            <span class="font-extrabold text-black">{report.referee2}</span>
          {/if}
        </div>

        <div class="border-r border-slate-400 px-2 flex items-center justify-center space-x-1">
          <span>3rd Referee:</span>
          {#if isEditing}
            <input type="text" bind:value={report.referee3} on:input={handleAutoSave} class="bg-white border border-slate-400 rounded px-1.5 py-0.5 text-xs font-black text-black uppercase w-28 text-center" />
          {:else}
            <span class="font-extrabold text-black">{report.referee3}</span>
          {/if}
        </div>

        <div class="px-2 flex items-center justify-center space-x-1">
          <span>Time Keeper:</span>
          {#if isEditing}
            <input type="text" bind:value={report.timeKeeper} on:input={handleAutoSave} class="bg-white border border-slate-400 rounded px-1.5 py-0.5 text-xs font-black text-black uppercase w-28 text-center" />
          {:else}
            <span class="font-extrabold text-black">{report.timeKeeper}</span>
          {/if}
        </div>
      </div>

      <!-- Team Names Banner -->
      <div class="grid grid-cols-12 border-b-2 border-slate-800 bg-black text-white text-center font-black text-sm">
        <div class="col-span-5 py-1 bg-black text-white uppercase tracking-wider">
          Team A: {report.teamA.teamName}
        </div>
        <div class="col-span-2 py-1 bg-[#d9e1f2] text-slate-900 border-x-2 border-black font-extrabold text-xs flex items-center justify-center">
          MATCH SCORE
        </div>
        <div class="col-span-5 py-1 bg-black text-white uppercase tracking-wider">
          Team B: {report.teamB.teamName}
        </div>
      </div>

      <!-- Jersey & Score Details Row -->
      <div class="grid grid-cols-12 border-b-2 border-slate-800 bg-[#f2f2f2] text-xs">
        
        <!-- Team A Jersey Info -->
        <div class="col-span-5 p-2 border-r-2 border-slate-800 space-y-1 bg-[#e2efda]/40">
          <div class="flex justify-between items-center">
            <span class="text-slate-600 font-semibold">Jersey Colour:</span>
            {#if isEditing}
              <input type="text" bind:value={report.teamA.jerseyColor} on:input={handleAutoSave} class="bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-bold text-black" />
            {:else}
              <span class="font-bold text-black">{report.teamA.jerseyColor}</span>
            {/if}
          </div>
          <div class="flex justify-between items-center">
            <span class="text-slate-600 font-semibold">GK:</span>
            {#if isEditing}
              <input type="text" bind:value={report.teamA.gkJerseyColor} on:input={handleAutoSave} class="bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-bold text-black" />
            {:else}
              <span class="font-bold text-black">{report.teamA.gkJerseyColor}</span>
            {/if}
          </div>
        </div>

        <!-- Center Score Matrix Box (Like Excel layout) -->
        <div class="col-span-2 bg-[#d9e1f2] border-r-2 border-slate-800 grid grid-cols-3 text-center items-center">
          <div class="border-r border-slate-400 p-1 space-y-1">
            <div class="text-[9px] font-bold text-slate-600">1st Half</div>
            {#if isEditing}
              <input type="number" min="0" bind:value={report.score1stA} on:input={handleAutoSave} class="w-10 text-center font-black text-base bg-white border border-slate-300 rounded" />
            {:else}
              <div class="text-lg font-black text-black">{report.score1stA}</div>
            {/if}
            <div class="text-[9px] font-bold text-slate-600 pt-1 border-t border-slate-300">2nd Half</div>
            {#if isEditing}
              <input type="number" min="0" bind:value={report.score2ndA} on:input={handleAutoSave} class="w-10 text-center font-black text-base bg-white border border-slate-300 rounded" />
            {:else}
              <div class="text-lg font-black text-black">{report.score2ndA}</div>
            {/if}
          </div>

          <div class="p-1 bg-white border-x border-slate-400 flex flex-col justify-center items-center h-full">
            <div class="text-[8px] font-bold text-slate-500 uppercase">FULL TIME</div>
            <div class="text-2xl font-black text-black my-1 font-mono">{fullTimeA} - {fullTimeB}</div>
            <div class="text-[8px] font-black px-1.5 py-0.5 rounded bg-emerald-600 text-white">FT</div>
          </div>

          <div class="border-l border-slate-400 p-1 space-y-1">
            <div class="text-[9px] font-bold text-slate-600">1st Half</div>
            {#if isEditing}
              <input type="number" min="0" bind:value={report.score1stB} on:input={handleAutoSave} class="w-10 text-center font-black text-base bg-white border border-slate-300 rounded" />
            {:else}
              <div class="text-lg font-black text-black">{report.score1stB}</div>
            {/if}
            <div class="text-[9px] font-bold text-slate-600 pt-1 border-t border-slate-300">2nd Half</div>
            {#if isEditing}
              <input type="number" min="0" bind:value={report.score2ndB} on:input={handleAutoSave} class="w-10 text-center font-black text-base bg-white border border-slate-300 rounded" />
            {:else}
              <div class="text-lg font-black text-black">{report.score2ndB}</div>
            {/if}
          </div>
        </div>

        <!-- Team B Jersey Info -->
        <div class="col-span-5 p-2 space-y-1 bg-[#e2efda]/40">
          <div class="flex justify-between items-center">
            <span class="text-slate-600 font-semibold">Jersey Colour:</span>
            {#if isEditing}
              <input type="text" bind:value={report.teamB.jerseyColor} on:input={handleAutoSave} class="bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-bold text-black" />
            {:else}
              <span class="font-bold text-black">{report.teamB.jerseyColor}</span>
            {/if}
          </div>
          <div class="flex justify-between items-center">
            <span class="text-slate-600 font-semibold">GK:</span>
            {#if isEditing}
              <input type="text" bind:value={report.teamB.gkJerseyColor} on:input={handleAutoSave} class="bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-bold text-black" />
            {:else}
              <span class="font-bold text-black">{report.teamB.gkJerseyColor}</span>
            {/if}
          </div>
        </div>
      </div>

      <!-- Accumulated Fouls Matrix (Team A & Team B) -->
      <div class="grid grid-cols-2 border-b-2 border-slate-800 bg-white">
        
        <!-- Fouls Team A -->
        <div class="border-r-2 border-slate-800 p-1.5 bg-[#f9fbf7]">
          <div class="text-[9px] font-black text-slate-700 mb-1 uppercase tracking-wider flex justify-between">
            <span>Accumulated Fouls - {report.teamA.teamName}:</span>
            {#if isEditing}<span class="text-teal-700 font-normal italic">Klik nomor untuk catat pelanggaran</span>{/if}
          </div>
          <div class="space-y-1">
            <!-- 1st Half -->
            <div class="flex items-center text-[9px]">
              <span class="w-12 font-bold text-slate-600">1st Half:</span>
              <div class="flex flex-1 border border-slate-400 bg-white">
                {#each report.foulsA1 as checked, idx}
                  <button 
                    type="button"
                    on:click={() => toggleFoul("A1", idx)}
                    class="flex-1 text-center py-0.5 border-r border-slate-300 font-mono transition {checked ? 'bg-amber-300 font-black text-black shadow-inner' : 'text-slate-400 hover:bg-slate-100'}"
                  >
                    {idx + 1}
                  </button>
                {/each}
                <div class="w-12 bg-slate-200 text-center font-bold text-black py-0.5">{totalFoulsA1}</div>
              </div>
            </div>
            <!-- 2nd Half -->
            <div class="flex items-center text-[9px]">
              <span class="w-12 font-bold text-slate-600">2nd Half:</span>
              <div class="flex flex-1 border border-slate-400 bg-white">
                {#each report.foulsA2 as checked, idx}
                  <button 
                    type="button"
                    on:click={() => toggleFoul("A2", idx)}
                    class="flex-1 text-center py-0.5 border-r border-slate-300 font-mono transition {checked ? 'bg-amber-300 font-black text-black shadow-inner' : 'text-slate-400 hover:bg-slate-100'}"
                  >
                    {idx + 1}
                  </button>
                {/each}
                <div class="w-12 bg-slate-200 text-center font-bold text-black py-0.5">{totalFoulsA2}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Fouls Team B -->
        <div class="p-1.5 bg-[#f9fbf7]">
          <div class="text-[9px] font-black text-slate-700 mb-1 uppercase tracking-wider flex justify-between">
            <span>Accumulated Fouls - {report.teamB.teamName}:</span>
            {#if isEditing}<span class="text-teal-700 font-normal italic">Klik nomor untuk catat pelanggaran</span>{/if}
          </div>
          <div class="space-y-1">
            <!-- 1st Half -->
            <div class="flex items-center text-[9px]">
              <span class="w-12 font-bold text-slate-600">1st Half:</span>
              <div class="flex flex-1 border border-slate-400 bg-white">
                {#each report.foulsB1 as checked, idx}
                  <button 
                    type="button"
                    on:click={() => toggleFoul("B1", idx)}
                    class="flex-1 text-center py-0.5 border-r border-slate-300 font-mono transition {checked ? 'bg-amber-300 font-black text-black shadow-inner' : 'text-slate-400 hover:bg-slate-100'}"
                  >
                    {idx + 1}
                  </button>
                {/each}
                <div class="w-12 bg-slate-200 text-center font-bold text-black py-0.5">{totalFoulsB1}</div>
              </div>
            </div>
            <!-- 2nd Half -->
            <div class="flex items-center text-[9px]">
              <span class="w-12 font-bold text-slate-600">2nd Half:</span>
              <div class="flex flex-1 border border-slate-400 bg-white">
                {#each report.foulsB2 as checked, idx}
                  <button 
                    type="button"
                    on:click={() => toggleFoul("B2", idx)}
                    class="flex-1 text-center py-0.5 border-r border-slate-300 font-mono transition {checked ? 'bg-amber-300 font-black text-black shadow-inner' : 'text-slate-400 hover:bg-slate-100'}"
                  >
                    {idx + 1}
                  </button>
                {/each}
                <div class="w-12 bg-slate-200 text-center font-bold text-black py-0.5">{totalFoulsB2}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- MAIN TWO-COLUMN PLAYER TABLES (Team A on Left, Team B on Right) -->
      <div class="grid grid-cols-2 border-b-2 border-slate-800">
        
        <!-- ================= TEAM A TABLE ================= -->
        <div class="border-r-2 border-slate-800">
          <table class="w-full border-collapse text-[10px]">
            <thead>
              <tr class="bg-[#e2efda] border-b-2 border-slate-800 font-extrabold text-slate-900 text-center">
                <th class="border-r border-slate-400 p-1 w-7">Jsy No</th>
                <th class="border-r border-slate-400 p-1 text-left">Name</th>
                <th class="border-r border-slate-400 p-0.5 w-5 bg-[#c6e0b4]">P</th>
                <th class="border-r border-slate-400 p-0.5 w-5 bg-[#c6e0b4]">S</th>
                <th class="border-r border-slate-400 p-0.5 w-5 bg-[#c6e0b4]">N</th>
                <th class="border-r border-slate-400 p-0.5 w-5 bg-[#c6e0b4]">A</th>
                <th class="border-r border-slate-400 p-0.5 w-6 bg-[#fff2cc]">Y1</th>
                <th class="border-r border-slate-400 p-0.5 w-6 bg-[#fff2cc]">Y2</th>
                <th class="border-r border-slate-400 p-0.5 w-6 bg-[#fce4d6]">R</th>
                <th colspan="10" class="p-0.5 bg-[#d9e1f2] border-slate-400">Goals</th>
              </tr>
              <tr class="bg-[#d9e1f2] border-b border-slate-400 text-[8px] text-center font-bold">
                <td colspan="9" class="border-r border-slate-400"></td>
                <td class="border-r border-slate-300 w-4">1</td>
                <td class="border-r border-slate-300 w-4">2</td>
                <td class="border-r border-slate-300 w-4">3</td>
                <td class="border-r border-slate-300 w-4">4</td>
                <td class="border-r border-slate-300 w-4">5</td>
                <td class="border-r border-slate-300 w-4">6</td>
                <td class="border-r border-slate-300 w-4">7</td>
                <td class="border-r border-slate-300 w-4">8</td>
                <td class="border-r border-slate-300 w-4">9</td>
                <td class="w-4">10</td>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-300">
              {#each report.teamA.players as p, i}
                <tr class="hover:bg-slate-50 {i % 2 === 0 ? 'bg-white' : 'bg-[#fcfdfa]'}">
                  <td class="border-r border-slate-300 text-center font-bold p-1 bg-slate-100">{p.jerseyNumber}</td>
                  <td class="border-r border-slate-300 p-1 font-semibold uppercase truncate max-w-[110px]">
                    {#if isEditing}
                      <input type="text" bind:value={p.fullName} on:input={handleAutoSave} class="w-full bg-transparent font-semibold uppercase focus:bg-white text-[10px]" />
                    {:else}
                      {p.fullName}
                    {/if}
                  </td>
                  
                  <!-- Status P S N A with quick clickable toggles -->
                  <td on:click={() => togglePlayerStatus('teamA', i, 'P')} class="border-r border-slate-300 text-center font-black text-emerald-700 cursor-pointer hover:bg-emerald-100">{p.status === 'P' ? '✓' : ''}</td>
                  <td on:click={() => togglePlayerStatus('teamA', i, 'S')} class="border-r border-slate-300 text-center font-black text-blue-700 cursor-pointer hover:bg-blue-100">{p.status === 'S' ? '✓' : ''}</td>
                  <td on:click={() => togglePlayerStatus('teamA', i, 'N')} class="border-r border-slate-300 text-center text-slate-400 cursor-pointer hover:bg-slate-200">{p.status === 'N' ? '✓' : ''}</td>
                  <td on:click={() => togglePlayerStatus('teamA', i, 'A')} class="border-r border-slate-300 text-center text-slate-400 cursor-pointer hover:bg-slate-200">{p.status === 'A' ? '✓' : ''}</td>

                  <!-- Yellow & Red Inputs -->
                  <td class="border-r border-slate-300 text-center font-mono font-bold {p.yellowCard1Minute ? 'bg-amber-300 text-black' : ''}">
                    {#if isEditing}
                      <input type="text" bind:value={p.yellowCard1Minute} on:input={handleAutoSave} placeholder="-" class="w-full text-center bg-transparent font-mono text-[9px]" />
                    {:else}
                      {p.yellowCard1Minute || ''}
                    {/if}
                  </td>
                  <td class="border-r border-slate-300 text-center font-mono font-bold {p.yellowCard2Minute ? 'bg-amber-300 text-black' : ''}">
                    {#if isEditing}
                      <input type="text" bind:value={p.yellowCard2Minute} on:input={handleAutoSave} placeholder="-" class="w-full text-center bg-transparent font-mono text-[9px]" />
                    {:else}
                      {p.yellowCard2Minute || ''}
                    {/if}
                  </td>
                  <td class="border-r border-slate-300 text-center font-mono font-bold {p.redCardMinute ? 'bg-rose-500 text-white' : ''}">
                    {#if isEditing}
                      <input type="text" bind:value={p.redCardMinute} on:input={handleAutoSave} placeholder="-" class="w-full text-center bg-transparent font-mono text-[9px] text-white" />
                    {:else}
                      {p.redCardMinute || ''}
                    {/if}
                  </td>

                  <!-- Goals 1-10 -->
                  {#each p.goals as g, gi}
                    <td class="border-r border-slate-300 text-center font-mono font-bold {g ? 'bg-emerald-200 text-black' : ''}">
                      {#if isEditing}
                        <input type="text" bind:value={p.goals[gi]} on:input={handleAutoSave} class="w-full text-center bg-transparent font-mono text-[8px]" />
                      {:else}
                        {g || ''}
                      {/if}
                    </td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>

        <!-- ================= TEAM B TABLE ================= -->
        <div>
          <table class="w-full border-collapse text-[10px]">
            <thead>
              <tr class="bg-[#e2efda] border-b-2 border-slate-800 font-extrabold text-slate-900 text-center">
                <th class="border-r border-slate-400 p-1 w-7">Jsy No</th>
                <th class="border-r border-slate-400 p-1 text-left">Name</th>
                <th class="border-r border-slate-400 p-0.5 w-5 bg-[#c6e0b4]">P</th>
                <th class="border-r border-slate-400 p-0.5 w-5 bg-[#c6e0b4]">S</th>
                <th class="border-r border-slate-400 p-0.5 w-5 bg-[#c6e0b4]">N</th>
                <th class="border-r border-slate-400 p-0.5 w-5 bg-[#c6e0b4]">A</th>
                <th class="border-r border-slate-400 p-0.5 w-6 bg-[#fff2cc]">Y1</th>
                <th class="border-r border-slate-400 p-0.5 w-6 bg-[#fff2cc]">Y2</th>
                <th class="border-r border-slate-400 p-0.5 w-6 bg-[#fce4d6]">R</th>
                <th colspan="10" class="p-0.5 bg-[#d9e1f2] border-slate-400">Goals</th>
              </tr>
              <tr class="bg-[#d9e1f2] border-b border-slate-400 text-[8px] text-center font-bold">
                <td colspan="9" class="border-r border-slate-400"></td>
                <td class="border-r border-slate-300 w-4">1</td>
                <td class="border-r border-slate-300 w-4">2</td>
                <td class="border-r border-slate-300 w-4">3</td>
                <td class="border-r border-slate-300 w-4">4</td>
                <td class="border-r border-slate-300 w-4">5</td>
                <td class="border-r border-slate-300 w-4">6</td>
                <td class="border-r border-slate-300 w-4">7</td>
                <td class="border-r border-slate-300 w-4">8</td>
                <td class="border-r border-slate-300 w-4">9</td>
                <td class="w-4">10</td>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-300">
              {#each report.teamB.players as p, i}
                <tr class="hover:bg-slate-50 {i % 2 === 0 ? 'bg-white' : 'bg-[#fcfdfa]'}">
                  <td class="border-r border-slate-300 text-center font-bold p-1 bg-slate-100">{p.jerseyNumber}</td>
                  <td class="border-r border-slate-300 p-1 font-semibold uppercase truncate max-w-[110px]">
                    {#if isEditing}
                      <input type="text" bind:value={p.fullName} on:input={handleAutoSave} class="w-full bg-transparent font-semibold uppercase focus:bg-white text-[10px]" />
                    {:else}
                      {p.fullName}
                    {/if}
                  </td>
                  
                  <!-- Status P S N A with quick clickable toggles -->
                  <td on:click={() => togglePlayerStatus('teamB', i, 'P')} class="border-r border-slate-300 text-center font-black text-emerald-700 cursor-pointer hover:bg-emerald-100">{p.status === 'P' ? '✓' : ''}</td>
                  <td on:click={() => togglePlayerStatus('teamB', i, 'S')} class="border-r border-slate-300 text-center font-black text-blue-700 cursor-pointer hover:bg-blue-100">{p.status === 'S' ? '✓' : ''}</td>
                  <td on:click={() => togglePlayerStatus('teamB', i, 'N')} class="border-r border-slate-300 text-center text-slate-400 cursor-pointer hover:bg-slate-200">{p.status === 'N' ? '✓' : ''}</td>
                  <td on:click={() => togglePlayerStatus('teamB', i, 'A')} class="border-r border-slate-300 text-center text-slate-400 cursor-pointer hover:bg-slate-200">{p.status === 'A' ? '✓' : ''}</td>

                  <!-- Yellow & Red Inputs -->
                  <td class="border-r border-slate-300 text-center font-mono font-bold {p.yellowCard1Minute ? 'bg-amber-300 text-black' : ''}">
                    {#if isEditing}
                      <input type="text" bind:value={p.yellowCard1Minute} on:input={handleAutoSave} placeholder="-" class="w-full text-center bg-transparent font-mono text-[9px]" />
                    {:else}
                      {p.yellowCard1Minute || ''}
                    {/if}
                  </td>
                  <td class="border-r border-slate-300 text-center font-mono font-bold {p.yellowCard2Minute ? 'bg-amber-300 text-black' : ''}">
                    {#if isEditing}
                      <input type="text" bind:value={p.yellowCard2Minute} on:input={handleAutoSave} placeholder="-" class="w-full text-center bg-transparent font-mono text-[9px]" />
                    {:else}
                      {p.yellowCard2Minute || ''}
                    {/if}
                  </td>
                  <td class="border-r border-slate-300 text-center font-mono font-bold {p.redCardMinute ? 'bg-rose-500 text-white' : ''}">
                    {#if isEditing}
                      <input type="text" bind:value={p.redCardMinute} on:input={handleAutoSave} placeholder="-" class="w-full text-center bg-transparent font-mono text-[9px] text-white" />
                    {:else}
                      {p.redCardMinute || ''}
                    {/if}
                  </td>

                  <!-- Goals 1-10 -->
                  {#each p.goals as g, gi}
                    <td class="border-r border-slate-300 text-center font-mono font-bold {g ? 'bg-emerald-200 text-black' : ''}">
                      {#if isEditing}
                        <input type="text" bind:value={p.goals[gi]} on:input={handleAutoSave} class="w-full text-center bg-transparent font-mono text-[8px]" />
                      {:else}
                        {g || ''}
                      {/if}
                    </td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Team Officials & Time Out Row -->
      <div class="grid grid-cols-2 border-b-2 border-slate-800 bg-[#e2efda]/40 text-xs font-semibold">
        <!-- Team A Officials -->
        <div class="border-r-2 border-slate-800 p-2.5 space-y-1">
          <div class="flex justify-between items-center">
            <span>Head Coach: 
              {#if isEditing}
                <input type="text" bind:value={report.teamA.headCoach} on:input={handleAutoSave} class="bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[10px] uppercase font-bold" />
              {:else}
                <strong class="text-black uppercase">{report.teamA.headCoach}</strong>
              {/if}
            </span>
            <span>Manager: 
              {#if isEditing}
                <input type="text" bind:value={report.teamA.manager} on:input={handleAutoSave} class="bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[10px] uppercase font-bold" />
              {:else}
                <strong class="text-black uppercase">{report.teamA.manager}</strong>
              {/if}
            </span>
          </div>
          <div class="flex justify-between items-center text-[10px] text-slate-600 pt-1 border-t border-slate-300">
            <span>Time Out 1st: 
              {#if isEditing}
                <input type="text" bind:value={report.teamA.timeOut1stHalf} on:input={handleAutoSave} placeholder="11'" class="w-12 text-center bg-white border border-slate-300 rounded px-1 font-mono text-[10px]" />
              {:else}
                <strong class="text-black font-mono">{report.teamA.timeOut1stHalf || '-'}</strong>
              {/if}
            </span>
            <span>Time Out 2nd: 
              {#if isEditing}
                <input type="text" bind:value={report.teamA.timeOut2ndHalf} on:input={handleAutoSave} placeholder="32'" class="w-12 text-center bg-white border border-slate-300 rounded px-1 font-mono text-[10px]" />
              {:else}
                <strong class="text-black font-mono">{report.teamA.timeOut2ndHalf || '-'}</strong>
              {/if}
            </span>
          </div>
        </div>

        <!-- Team B Officials -->
        <div class="p-2.5 space-y-1">
          <div class="flex justify-between items-center">
            <span>Head Coach: 
              {#if isEditing}
                <input type="text" bind:value={report.teamB.headCoach} on:input={handleAutoSave} class="bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[10px] uppercase font-bold" />
              {:else}
                <strong class="text-black uppercase">{report.teamB.headCoach}</strong>
              {/if}
            </span>
            <span>Manager: 
              {#if isEditing}
                <input type="text" bind:value={report.teamB.manager} on:input={handleAutoSave} class="bg-white border border-slate-300 rounded px-1.5 py-0.5 text-[10px] uppercase font-bold" />
              {:else}
                <strong class="text-black uppercase">{report.teamB.manager}</strong>
              {/if}
            </span>
          </div>
          <div class="flex justify-between items-center text-[10px] text-slate-600 pt-1 border-t border-slate-300">
            <span>Time Out 1st: 
              {#if isEditing}
                <input type="text" bind:value={report.teamB.timeOut1stHalf} on:input={handleAutoSave} placeholder="18'" class="w-12 text-center bg-white border border-slate-300 rounded px-1 font-mono text-[10px]" />
              {:else}
                <strong class="text-black font-mono">{report.teamB.timeOut1stHalf || '-'}</strong>
              {/if}
            </span>
            <span>Time Out 2nd: 
              {#if isEditing}
                <input type="text" bind:value={report.teamB.timeOut2ndHalf} on:input={handleAutoSave} placeholder="36'" class="w-12 text-center bg-white border border-slate-300 rounded px-1 font-mono text-[10px]" />
              {:else}
                <strong class="text-black font-mono">{report.teamB.timeOut2ndHalf || '-'}</strong>
              {/if}
            </span>
          </div>
        </div>
      </div>

      <!-- Signatures & Verification Row (Wasit 1, Wasit 2, Wasit 3, Pengawas) -->
      <div class="grid grid-cols-4 bg-white p-3 text-center text-[10px] font-bold text-slate-700">
        <div class="space-y-6">
          <div>Wasit 1 (Referee)</div>
          <div class="border-b border-slate-400 mx-4"></div>
          <div class="font-extrabold text-black uppercase">({report.referee1})</div>
        </div>
        <div class="space-y-6">
          <div>Wasit 2 (2nd Referee)</div>
          <div class="border-b border-slate-400 mx-4"></div>
          <div class="font-extrabold text-black uppercase">({report.referee2})</div>
        </div>
        <div class="space-y-6">
          <div>Wasit 3 / Timekeeper</div>
          <div class="border-b border-slate-400 mx-4"></div>
          <div class="font-extrabold text-black uppercase">({report.referee3})</div>
        </div>
        <div class="space-y-6">
          <div>Pengawas Pertandingan (Match Comm)</div>
          <div class="border-b border-slate-400 mx-4"></div>
          <div class="font-extrabold text-black uppercase">({report.matchCommissioner || 'ASOSIASI AAFI'})</div>
        </div>
      </div>

    </div>

  </div>
</div>

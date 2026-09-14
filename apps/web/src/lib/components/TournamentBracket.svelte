<script lang="ts">
  import type { Match } from "../types";

  export let matches: Match[] = [];
  export let title: string = "";
  export let competitionName: string = "Semua Kompetisi";
  export let category: string = "ALL";

  $: displayTitle = title || `Bagan Turnamen Sistem Gugur: ${competitionName}`;

  // Helper to identify and normalize round type for any match
  function getMatchStageType(m: Match): "R32" | "R16" | "QF" | "SF" | "3RD" | "FINAL" | "OTHER" {
    const raw = `${m.stage || ''} ${m.groupName || ''}`.toUpperCase();
    if (raw.includes("32")) return "R32";
    if (raw.includes("16")) return "R16";
    if (raw.includes("PEREMPAT") || raw.includes("QUARTER") || raw.includes("8 BESAR") || raw.includes("QF")) return "QF";
    if (raw.includes("SEMI") || raw.includes("SF") || raw.includes("4 BESAR")) return "SF";
    if (raw.includes("JUARA 3") || raw.includes("KETIGA") || raw.includes("3RD") || raw.includes("BRONZE")) return "3RD";
    if (raw.includes("FINAL") || raw.includes("PUNCAK")) return "FINAL";
    return "OTHER";
  }

  // All matches that are part of knockout tournament
  $: knockoutMatches = matches.filter(m => {
    const raw = `${m.stage || ''} ${m.groupName || ''}`.toUpperCase();
    const isKnockout = 
      raw.includes("32") ||
      raw.includes("16") ||
      raw.includes("8") ||
      raw.includes("PEREMPAT") ||
      raw.includes("QUARTER") ||
      raw.includes("SEMI") ||
      raw.includes("FINAL") ||
      raw.includes("GUGUR") ||
      raw.includes("KNOCKOUT") ||
      raw.includes("PARTAI") ||
      raw.includes("ROUND") ||
      raw.includes("BABAK");
    
    return isKnockout || matches.length > 0;
  });

  // Segregate matches into rounds
  $: r32Matches = knockoutMatches.filter(m => getMatchStageType(m) === "R32");
  $: r16Matches = knockoutMatches.filter(m => getMatchStageType(m) === "R16");
  $: qfMatches = knockoutMatches.filter(m => getMatchStageType(m) === "QF");
  $: sfMatches = knockoutMatches.filter(m => getMatchStageType(m) === "SF");
  $: thirdPlaceMatches = knockoutMatches.filter(m => getMatchStageType(m) === "3RD");
  $: finalMatches = knockoutMatches.filter(m => getMatchStageType(m) === "FINAL");
  $: otherMatches = knockoutMatches.filter(m => getMatchStageType(m) === "OTHER");

  // Determine active stages
  $: stageTabs = [
    { id: "ALL", label: "🗺️ Seluruh Bagan", count: knockoutMatches.length },
    ...(r32Matches.length > 0 ? [{ id: "R32", label: "⚔️ 32 Besar", count: r32Matches.length }] : []),
    ...(r16Matches.length > 0 ? [{ id: "R16", label: "🔥 16 Besar", count: r16Matches.length }] : []),
    ...(qfMatches.length > 0 ? [{ id: "QF", label: "⚡ 8 Besar (QF)", count: qfMatches.length }] : []),
    ...(sfMatches.length > 0 ? [{ id: "SF", label: "🌟 Semifinal", count: sfMatches.length }] : []),
    ...(thirdPlaceMatches.length > 0 ? [{ id: "3RD", label: "🥉 Juara 3", count: thirdPlaceMatches.length }] : []),
    ...(finalMatches.length > 0 ? [{ id: "FINAL", label: "👑 Grand Final", count: finalMatches.length }] : []),
    ...(otherMatches.length > 0 && r32Matches.length === 0 && r16Matches.length === 0 && qfMatches.length === 0 && sfMatches.length === 0 && finalMatches.length === 0 ? [{ id: "OTHER", label: "⚔️ Partai Gugur", count: otherMatches.length }] : []),
  ];

  let selectedStageTab = "ALL";

  // Helper to determine winner
  function getWinnerId(m: Match): string | null {
    if (m.status !== 'FT' && m.status !== 'FINISHED') return null;
    if (m.homeScore > m.awayScore) return m.homeTeam?.id || "home";
    if (m.awayScore > m.homeScore) return m.awayTeam?.id || "away";
    return null;
  }

  // Helper to detect if a team is a BYE slot (e.g. 5-team or odd-team format)
  function isByeTeam(teamName?: string): boolean {
    if (!teamName) return false;
    const raw = teamName.toUpperCase();
    return raw.includes("BYE") || raw.includes("LOLOS OTOMATIS");
  }

  // Detect if tournament has BYE format (e.g. 5 teams: 2 qualification matches + 1 BYE to semifinal)
  $: hasByeFormat = knockoutMatches.some(m => 
    isByeTeam(m.homeTeam?.name) || 
    isByeTeam(m.awayTeam?.name) || 
    (m.groupName && m.groupName.toUpperCase().includes("BYE"))
  ) || (qfMatches.length === 2 && sfMatches.length > 0);
</script>

<div class="glass-panel rounded-3xl p-6 sm:p-8 border border-brand-500/20 shadow-2xl space-y-6 select-none">
  <!-- Header Info -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 border-b border-brand-500/15 gap-3">
    <div>
      <div class="flex items-center space-x-2">
        <span class="text-xs font-bold uppercase tracking-widest text-brand-300">Knockout Stage System</span>
        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-500/10 text-brand-300 border border-brand-400/20">
          Terkoneksi Realtime Database
        </span>
        {#if hasByeFormat}
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-500/20 text-brand-300 border border-brand-400/30 flex items-center space-x-1">
            <span>✨</span>
            <span>Sistem BYE Aktif (5+ Tim)</span>
          </span>
        {/if}
      </div>
      <h3 class="text-lg sm:text-xl font-bold text-white font-heading mt-0.5">
        {displayTitle}
      </h3>
    </div>
    <div class="flex items-center space-x-2">
      <span class="px-3 py-1 rounded-full bg-brand-500/15 text-brand-300 text-xs font-bold border border-brand-400/30">
        Kategori: {category === 'ALL' ? 'Semua KU' : category}
      </span>
      <span class="px-3 py-1 rounded-full bg-navy-900 text-teal-300 text-xs font-mono font-bold border border-teal-500/20">
        Total {knockoutMatches.length} Partai
      </span>
    </div>
  </div>

  {#if hasByeFormat && knockoutMatches.length > 0}
    <!-- Informational Banner for 5-Team / Odd-Team BYE Bracket -->
    <div class="p-3.5 rounded-2xl bg-brand-950/40 border border-brand-400/30 flex items-center space-x-3 text-xs shadow-inner">
      <div class="w-8 h-8 rounded-xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center text-base text-brand-300 shrink-0">
        ℹ️
      </div>
      <div class="text-teal-200/80 leading-relaxed">
        <span class="text-brand-300 font-bold">Struktur Bagan Turnamen Sistem Gugur dengan BYE:</span>
        Dalam format tim ganjil (misal 5 tim), 4 tim bertanding di 2 partai babak kualifikasi, dan 1 tim (BYE) langsung lolos otomatis ke babak Semifinal menunggu pemenang partai babak kualifikasi.
      </div>
    </div>
  {/if}

  {#if knockoutMatches.length === 0}
    <!-- Empty state when no knockout matches are in database -->
    <div class="p-10 sm:p-14 text-center rounded-3xl bg-navy-950/70 border border-brand-500/15 space-y-4">
      <div class="w-16 h-16 rounded-3xl bg-brand-500/10 border border-brand-500/30 flex items-center justify-center text-3xl mx-auto shadow-inner text-brand-300">
        ⚔️
      </div>
      <div class="space-y-1.5 max-w-md mx-auto">
        <h4 class="text-base font-bold text-white font-heading">
          Belum Ada Pertandingan Babak Gugur
        </h4>
        <p class="text-xs text-teal-200/60 leading-relaxed">
          Bagan turnamen sistem gugur akan otomatis muncul dan terhubung secara realtime saat panitia menjadwalkan pertandingan di menu Jadwal & Pertandingan.
        </p>
      </div>
      
      <div class="pt-2 flex flex-wrap items-center justify-center gap-3">
        <a 
          href="/admin/pertandingan" 
          class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-navy-950 font-black text-xs transition shadow-lg shadow-brand-500/20 flex items-center space-x-1.5"
        >
          <span>➕</span>
          <span>Buat Jadwal Laga di Menu Pertandingan</span>
        </a>
      </div>
    </div>
  {:else}
    
    <!-- Stage Selector Tabs -->
    {#if stageTabs.length > 2}
      <div class="flex items-center space-x-2 overflow-x-auto pb-1 custom-scrollbar">
        {#each stageTabs as tab}
          <button
            type="button"
            on:click={() => selectedStageTab = tab.id}
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shrink-0 border {selectedStageTab === tab.id ? 'bg-gradient-to-r from-brand-500 to-amber-400 text-navy-950 border-brand-400 font-black shadow-md' : 'bg-navy-900/70 text-teal-200/70 hover:text-white border-brand-500/20 hover:bg-navy-800'}"
          >
            <span>{tab.label}</span>
            <span class="px-1.5 py-0.2 rounded-full text-[10px] font-mono {selectedStageTab === tab.id ? 'bg-navy-950/20 text-navy-950' : 'bg-navy-950 text-teal-300'}">
              {tab.count}
            </span>
          </button>
        {/each}
      </div>
    {/if}

    <!-- BRACKET STAGES CONTAINER -->
    <div class="space-y-8">
      
      <!-- 1. BABAK 32 BESAR -->
      {#if (selectedStageTab === "ALL" || selectedStageTab === "R32") && r32Matches.length > 0}
        <div class="space-y-3">
          <div class="flex items-center justify-between border-b border-brand-500/20 pb-2">
            <h4 class="text-sm font-black text-brand-300 uppercase tracking-wider flex items-center gap-2">
              <span>⚔️</span>
              <span>Babak 32 Besar ({r32Matches.length} Partai Laga)</span>
            </h4>
            <span class="text-[11px] text-teal-300/60 font-mono">Babak Penyisihan Awal</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {#each r32Matches as m, idx}
              {@const winner = getWinnerId(m)}
              <div class="p-3.5 rounded-2xl bg-navy-950/85 border border-brand-500/25 space-y-2 relative shadow-lg hover:border-brand-400/50 transition">
                <div class="flex justify-between items-center text-[10px] text-teal-300/70 border-b border-brand-500/10 pb-1">
                  <span class="font-bold font-mono text-brand-300">{m.groupName || `Partai #${idx + 1}`}</span>
                  <span class="truncate max-w-[110px]">{m.matchDate.split(' ')[0]}</span>
                </div>

                <!-- Team Home -->
                <div class="flex justify-between items-center text-xs p-1.5 rounded-lg {winner === m.homeTeam?.id ? 'bg-emerald-500/15 border border-emerald-500/30' : ''}">
                  <div class="flex items-center space-x-2 truncate">
                    {#if m.homeTeam?.logoUrl}
                      <img src={m.homeTeam.logoUrl} alt={m.homeTeam.name} class="w-5 h-5 rounded-full object-cover shrink-0" />
                    {/if}
                    <span class="font-bold text-white truncate {winner === m.homeTeam?.id ? 'text-emerald-300 font-black' : ''}">{m.homeTeam?.name || 'TBD'}</span>
                  </div>
                  <span class="font-mono font-black text-sm {winner === m.homeTeam?.id ? 'text-emerald-300' : 'text-slate-300'}">{m.homeScore ?? '-'}</span>
                </div>

                <!-- Team Away -->
                <div class="flex justify-between items-center text-xs p-1.5 rounded-lg {winner === m.awayTeam?.id ? 'bg-emerald-500/15 border border-emerald-500/30' : ''}">
                  <div class="flex items-center space-x-2 truncate">
                    {#if m.awayTeam?.logoUrl}
                      <img src={m.awayTeam.logoUrl} alt={m.awayTeam.name} class="w-5 h-5 rounded-full object-cover shrink-0" />
                    {/if}
                    <span class="font-bold text-white truncate {winner === m.awayTeam?.id ? 'text-emerald-300 font-black' : ''}">{m.awayTeam?.name || 'TBD'}</span>
                  </div>
                  <span class="font-mono font-black text-sm {winner === m.awayTeam?.id ? 'text-emerald-300' : 'text-slate-300'}">{m.awayScore ?? '-'}</span>
                </div>

                <div class="pt-1 text-[10px] flex justify-between items-center text-teal-200/60 font-mono">
                  <span>📍 {m.venue || 'Lapangan'}</span>
                  <span class="font-bold {m.status === 'FT' || m.status === 'FINISHED' ? 'text-emerald-400' : m.status === 'LIVE' ? 'text-rose-400 animate-pulse' : 'text-amber-300'}">
                    {m.status === 'FT' || m.status === 'FINISHED' ? '✓ FT' : m.status === 'LIVE' ? `🔴 LIVE ${m.currentMinute || 0}'` : 'Terjadwal'}
                  </span>
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/if}

      <!-- 2. BABAK 16 BESAR -->
      {#if (selectedStageTab === "ALL" || selectedStageTab === "R16") && r16Matches.length > 0}
        <div class="space-y-3">
          <div class="flex items-center justify-between border-b border-brand-500/20 pb-2">
            <h4 class="text-sm font-black text-brand-300 uppercase tracking-wider flex items-center gap-2">
              <span>🔥</span>
              <span>Babak 16 Besar ({r16Matches.length} Partai Laga)</span>
            </h4>
            <span class="text-[11px] text-teal-300/60 font-mono">Babak Perdelapan Final</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {#each r16Matches as m, idx}
              {@const winner = getWinnerId(m)}
              <div class="p-3.5 rounded-2xl bg-navy-950/85 border border-brand-500/25 space-y-2 relative shadow-lg hover:border-brand-400/50 transition">
                <div class="flex justify-between items-center text-[10px] text-teal-300/70 border-b border-brand-500/10 pb-1">
                  <span class="font-bold font-mono text-brand-300">{m.groupName || `Partai #${idx + 1}`}</span>
                  <span class="truncate max-w-[110px]">{m.matchDate.split(' ')[0]}</span>
                </div>

                <!-- Team Home -->
                <div class="flex justify-between items-center text-xs p-1.5 rounded-lg {winner === m.homeTeam?.id ? 'bg-emerald-500/15 border border-emerald-500/30' : ''}">
                  <div class="flex items-center space-x-2 truncate">
                    {#if m.homeTeam?.logoUrl}
                      <img src={m.homeTeam.logoUrl} alt={m.homeTeam.name} class="w-5 h-5 rounded-full object-cover shrink-0" />
                    {/if}
                    <span class="font-bold text-white truncate {winner === m.homeTeam?.id ? 'text-emerald-300 font-black' : ''}">{m.homeTeam?.name || 'TBD'}</span>
                  </div>
                  <span class="font-mono font-black text-sm {winner === m.homeTeam?.id ? 'text-emerald-300' : 'text-slate-300'}">{m.homeScore ?? '-'}</span>
                </div>

                <!-- Team Away -->
                <div class="flex justify-between items-center text-xs p-1.5 rounded-lg {winner === m.awayTeam?.id ? 'bg-emerald-500/15 border border-emerald-500/30' : ''}">
                  <div class="flex items-center space-x-2 truncate">
                    {#if m.awayTeam?.logoUrl}
                      <img src={m.awayTeam.logoUrl} alt={m.awayTeam.name} class="w-5 h-5 rounded-full object-cover shrink-0" />
                    {/if}
                    <span class="font-bold text-white truncate {winner === m.awayTeam?.id ? 'text-emerald-300 font-black' : ''}">{m.awayTeam?.name || 'TBD'}</span>
                  </div>
                  <span class="font-mono font-black text-sm {winner === m.awayTeam?.id ? 'text-emerald-300' : 'text-slate-300'}">{m.awayScore ?? '-'}</span>
                </div>

                <div class="pt-1 text-[10px] flex justify-between items-center text-teal-200/60 font-mono">
                  <span>📍 {m.venue || 'Lapangan'}</span>
                  <span class="font-bold {m.status === 'FT' || m.status === 'FINISHED' ? 'text-emerald-400' : m.status === 'LIVE' ? 'text-rose-400 animate-pulse' : 'text-amber-300'}">
                    {m.status === 'FT' || m.status === 'FINISHED' ? '✓ FT' : m.status === 'LIVE' ? `🔴 LIVE ${m.currentMinute || 0}'` : 'Terjadwal'}
                  </span>
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/if}

      <!-- 3. BAGAN UTAMA: PEREMPAT FINAL -> SEMIFINAL -> GRAND FINAL -->
      {#if (selectedStageTab === "ALL" || selectedStageTab === "QF" || selectedStageTab === "SF" || selectedStageTab === "FINAL") && (qfMatches.length > 0 || sfMatches.length > 0 || finalMatches.length > 0 || (r32Matches.length === 0 && r16Matches.length === 0))}
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-brand-500/20 pb-2">
            <h4 class="text-sm font-black text-brand-300 uppercase tracking-wider flex items-center gap-2">
              <span>🏆</span>
              <span>Bagan Babak Utama (Perempat Final ➔ Semifinal ➔ Grand Final)</span>
            </h4>
            <span class="text-[11px] text-amber-300 font-bold font-mono">Partai Penentuan Juara</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            
            <!-- Kolom 1: Perempat Final (8 Besar) / Semifinal -->
            <div class="space-y-4">
              <div class="text-center text-xs font-bold text-teal-300 uppercase tracking-wider pb-1 flex items-center justify-center space-x-1.5">
                <span>⚡</span>
                <span>{qfMatches.length > 0 ? `Perempat Final (${qfMatches.length} Laga)` : `Semifinal (${sfMatches.length} Laga)`}</span>
              </div>

              {#if qfMatches.length > 0}
                {#each qfMatches as m, idx}
                  {@const winner = getWinnerId(m)}
                  <div class="glass-panel p-3.5 rounded-2xl border border-brand-500/30 space-y-2 relative shadow-lg bg-navy-950/80">
                    <div class="flex justify-between items-center text-[10px] text-teal-300/70 border-b border-brand-500/10 pb-1">
                      <span class="font-bold text-brand-300">QF #{idx + 1}</span>
                      <span>{m.matchDate.split(' ')[0]}</span>
                    </div>

                    <div class="flex justify-between items-center text-xs p-1 rounded {winner === m.homeTeam?.id ? 'bg-emerald-500/15' : ''}">
                      <span class="font-bold text-white truncate max-w-[120px]">{m.homeTeam?.name || 'TBD'}</span>
                      <span class="font-mono font-black text-brand-300">{m.homeScore ?? '-'}</span>
                    </div>
                    <div class="flex justify-between items-center text-xs p-1 rounded {winner === m.awayTeam?.id ? 'bg-emerald-500/15' : ''}">
                      <span class="font-bold text-white truncate max-w-[120px]">{m.awayTeam?.name || 'TBD'}</span>
                      <span class="font-mono font-black text-brand-300">{m.awayScore ?? '-'}</span>
                    </div>
                  </div>
                {/each}
              {:else if sfMatches.length > 0}
                {#each sfMatches as m, idx}
                  {@const winner = getWinnerId(m)}
                  <div class="glass-panel p-3.5 rounded-2xl border border-brand-500/30 space-y-2 relative shadow-lg bg-navy-950/80">
                    <div class="flex justify-between items-center text-[10px] text-teal-300/70 border-b border-brand-500/10 pb-1">
                      <span class="font-bold text-brand-300">SF #{idx + 1}</span>
                      <span>{m.matchDate.split(' ')[0]}</span>
                    </div>

                    <div class="flex justify-between items-center text-xs p-1 rounded {winner === m.homeTeam?.id ? 'bg-emerald-500/15' : ''}">
                      <span class="font-bold text-white truncate max-w-[120px]">{m.homeTeam?.name || 'TBD'}</span>
                      <span class="font-mono font-black text-brand-300">{m.homeScore ?? '-'}</span>
                    </div>
                    <div class="flex justify-between items-center text-xs p-1 rounded {winner === m.awayTeam?.id ? 'bg-emerald-500/15' : ''}">
                      <span class="font-bold text-white truncate max-w-[120px]">{m.awayTeam?.name || 'TBD'}</span>
                      <span class="font-mono font-black text-brand-300">{m.awayScore ?? '-'}</span>
                    </div>
                  </div>
                {/each}
              {:else}
                <div class="p-6 rounded-2xl bg-navy-950/50 border border-brand-500/10 text-center text-xs text-teal-200/50">
                  Menunggu penetapan tim babak kualifikasi
                </div>
              {/if}
            </div>

            <!-- Kolom 2: Semifinal (Jika QF ada) atau Connector Flow -->
            <div class="space-y-4">
              {#if qfMatches.length > 0}
                <div class="text-center text-xs font-bold text-amber-300 uppercase tracking-wider pb-1 flex items-center justify-center space-x-1.5">
                  <span>🌟</span>
                  <span>Semifinal ({sfMatches.length} Laga)</span>
                </div>

                {#if sfMatches.length > 0}
                  {#each sfMatches as m, idx}
                    {@const winner = getWinnerId(m)}
                    <div class="glass-panel p-3.5 rounded-2xl border border-brand-500/30 space-y-2 relative shadow-lg bg-navy-950/80">
                      <div class="flex justify-between items-center text-[10px] text-teal-300/70 border-b border-brand-500/10 pb-1">
                        <span class="font-bold text-brand-300">SF #{idx + 1}</span>
                        <span>{m.matchDate.split(' ')[0]}</span>
                      </div>

                      <div class="flex justify-between items-center text-xs p-1 rounded {winner === m.homeTeam?.id ? 'bg-emerald-500/15' : ''}">
                        <div class="flex items-center space-x-1.5 truncate max-w-[130px]">
                          <span class="font-bold text-white truncate">{m.homeTeam?.name || 'Pemenang QF'}</span>
                          {#if isByeTeam(m.homeTeam?.name)}
                            <span class="px-1.5 py-0.2 rounded bg-brand-500 text-navy-950 font-black text-[9px] shrink-0">BYE</span>
                          {/if}
                        </div>
                        <span class="font-mono font-black text-brand-300">{m.homeScore ?? '-'}</span>
                      </div>
                      <div class="flex justify-between items-center text-xs p-1 rounded {winner === m.awayTeam?.id ? 'bg-emerald-500/15' : ''}">
                        <div class="flex items-center space-x-1.5 truncate max-w-[130px]">
                          <span class="font-bold text-white truncate">{m.awayTeam?.name || 'Pemenang QF'}</span>
                          {#if isByeTeam(m.awayTeam?.name)}
                            <span class="px-1.5 py-0.2 rounded bg-brand-500 text-navy-950 font-black text-[9px] shrink-0">BYE</span>
                          {/if}
                        </div>
                        <span class="font-mono font-black text-brand-300">{m.awayScore ?? '-'}</span>
                      </div>
                    </div>
                  {/each}
                {:else}
                  <div class="p-6 rounded-2xl bg-navy-950/50 border border-brand-500/10 text-center text-xs text-teal-200/50">
                    Pemenang QF otomatis melaju ke Semifinal
                  </div>
                {/if}
              {:else}
                <div class="hidden md:flex flex-col items-center justify-center h-full min-h-[200px] space-y-4">
                  <div class="text-2xl text-brand-400 font-black animate-pulse">➔</div>
                  <div class="w-16 h-0.5 bg-gradient-to-r from-brand-600 to-amber-300"></div>
                  <div class="text-[10px] font-bold text-teal-300/70 text-center uppercase tracking-widest">
                    Pemenang Melaju ke Final
                  </div>
                  <div class="w-16 h-0.5 bg-gradient-to-r from-brand-600 to-amber-300"></div>
                  <div class="text-2xl text-brand-400 font-black animate-pulse">➔</div>
                </div>
              {/if}
            </div>

            <!-- Kolom 3: Grand Final & Juara 3 -->
            <div class="space-y-4">
              <div class="text-center text-xs font-black text-amber-300 uppercase tracking-widest flex items-center justify-center space-x-1">
                <span>👑 GRAND FINAL</span>
              </div>

              {#if finalMatches.length === 0}
                <div class="glass-panel p-6 rounded-3xl border-2 border-brand-500/30 space-y-3 relative shadow-2xl bg-gradient-to-b from-navy-900 to-navy-950 text-center">
                  <div class="text-2xl mb-1">👑</div>
                  <div class="text-sm font-black text-white font-heading">PARTAI PUNCAK FINAL</div>
                  <div class="text-xs text-teal-200/60">Menunggu pemenang babak semifinal</div>
                  <div class="space-y-2 py-2">
                    <div class="p-2.5 rounded-xl bg-navy-950 border border-brand-500/20 text-xs text-brand-300 font-bold">
                      Pemenang Semifinal 1 (TBD)
                    </div>
                    <div class="p-2.5 rounded-xl bg-navy-950 border border-brand-500/20 text-xs text-teal-200 font-bold">
                      Pemenang Semifinal 2 (TBD)
                    </div>
                  </div>
                </div>
              {:else}
                {#each finalMatches as m}
                  {@const winner = getWinnerId(m)}
                  <div class="glass-panel p-5 rounded-3xl border-2 border-amber-400 space-y-3 relative shadow-2xl bg-gradient-to-b from-navy-900 via-navy-900 to-navy-950">
                    <div class="text-center pb-2 border-b border-brand-500/20">
                      <div class="text-xl mb-0.5">👑</div>
                      <div class="text-xs font-black text-white font-heading">PEREBUTAN GELAR JUARA</div>
                      <div class="text-[10px] text-teal-300/60">{m.matchDate.split(' ')[0]} • {m.venue || 'GOR Utama'}</div>
                    </div>

                    <div class="space-y-2">
                      <div class="p-2.5 rounded-xl bg-navy-950/80 border {winner === m.homeTeam?.id ? 'border-amber-400 bg-amber-500/10' : 'border-brand-400/30'} flex justify-between items-center">
                        <span class="font-black {winner === m.homeTeam?.id ? 'text-amber-300' : 'text-white'} text-xs">{m.homeTeam?.name || 'Finalist A'}</span>
                        <span class="text-sm font-mono font-black text-amber-300">{m.homeScore ?? '-'}</span>
                      </div>
                      <div class="p-2.5 rounded-xl bg-navy-950/80 border {winner === m.awayTeam?.id ? 'border-amber-400 bg-amber-500/10' : 'border-brand-400/30'} flex justify-between items-center">
                        <span class="font-black {winner === m.awayTeam?.id ? 'text-amber-300' : 'text-white'} text-xs">{m.awayTeam?.name || 'Finalist B'}</span>
                        <span class="text-sm font-mono font-black text-amber-300">{m.awayScore ?? '-'}</span>
                      </div>
                    </div>

                    {#if m.status === 'FT' || m.status === 'FINISHED'}
                      <div class="pt-1 text-center">
                        <span class="text-amber-300 bg-amber-400/15 px-3 py-1 rounded-full text-xs font-black border border-amber-400/40 inline-block">
                          🏆 JUARA: {m.homeScore > m.awayScore ? m.homeTeam.name : m.awayTeam.name}
                        </span>
                      </div>
                    {/if}
                  </div>
                {/each}
              {/if}

              <!-- Perebutan Juara 3 jika ada -->
              {#if thirdPlaceMatches.length > 0}
                {#each thirdPlaceMatches as m}
                  <div class="p-3.5 rounded-2xl bg-navy-950/70 border border-amber-600/30 space-y-2 text-center text-xs">
                    <div class="text-[10px] font-bold text-amber-500 uppercase tracking-wider">🥉 Perebutan Tempat Ketiga</div>
                    <div class="flex justify-between items-center px-2">
                      <span class="font-bold text-slate-200">{m.homeTeam?.name}</span>
                      <span class="font-mono font-black text-amber-300">{m.homeScore ?? '-'} - {m.awayScore ?? '-'}</span>
                      <span class="font-bold text-slate-200">{m.awayTeam?.name}</span>
                    </div>
                  </div>
                {/each}
              {/if}

            </div>

          </div>
        </div>
      {/if}

      <!-- 4. OTHER KNOCKOUT MATCHES (Fallback if any) -->
      {#if otherMatches.length > 0 && r32Matches.length === 0 && r16Matches.length === 0 && qfMatches.length === 0 && sfMatches.length === 0 && finalMatches.length === 0}
        <div class="space-y-3">
          <div class="flex items-center justify-between border-b border-brand-500/20 pb-2">
            <h4 class="text-sm font-black text-brand-300 uppercase tracking-wider flex items-center gap-2">
              <span>⚔️</span>
              <span>Daftar Partai Pertandingan Sistem Gugur ({otherMatches.length} Laga)</span>
            </h4>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {#each otherMatches as m, idx}
              {@const winner = getWinnerId(m)}
              <div class="p-3.5 rounded-2xl bg-navy-950/85 border border-brand-500/25 space-y-2 relative shadow-lg">
                <div class="flex justify-between items-center text-[10px] text-teal-300/70 border-b border-brand-500/10 pb-1">
                  <span class="font-bold text-brand-300">{m.groupName || `Partai #${idx + 1}`}</span>
                  <span>{m.matchDate.split(' ')[0]}</span>
                </div>

                <div class="flex justify-between items-center text-xs p-1 rounded {winner === m.homeTeam?.id ? 'bg-emerald-500/15' : ''}">
                  <span class="font-bold text-white truncate max-w-[120px]">{m.homeTeam?.name || 'TBD'}</span>
                  <span class="font-mono font-black text-brand-300">{m.homeScore ?? '-'}</span>
                </div>
                <div class="flex justify-between items-center text-xs p-1 rounded {winner === m.awayTeam?.id ? 'bg-emerald-500/15' : ''}">
                  <span class="font-bold text-white truncate max-w-[120px]">{m.awayTeam?.name || 'TBD'}</span>
                  <span class="font-mono font-black text-brand-300">{m.awayScore ?? '-'}</span>
                </div>

                <div class="pt-1 text-[10px] flex justify-between items-center text-teal-200/60 font-mono">
                  <span>📍 {m.venue || 'Lapangan'}</span>
                  <span class="font-bold {m.status === 'FT' || m.status === 'FINISHED' ? 'text-emerald-400' : 'text-amber-300'}">
                    {m.status === 'FT' || m.status === 'FINISHED' ? '✓ FT' : 'Terjadwal'}
                  </span>
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/if}

    </div>

  {/if}
</div>

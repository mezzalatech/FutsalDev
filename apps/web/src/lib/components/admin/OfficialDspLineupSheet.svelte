<script lang="ts">
  import type { Match, OfficialMatchReport, DSPPlayer, TeamDSP } from "../../types";
  import { matchReportsStore, playersStore, academiesStore, competitionsStore } from "../../stores/futsal";
  import { defaultMockSponsors } from "../../mock-data";
  import { resolveDirectImageUrl } from "../../image-utils";

  export let match: Match | null = null;

  // Selected Team Toggle (Home vs Away or Selected Team)
  let activeTeamSide: "HOME" | "AWAY" = "HOME";

  $: matchId = match?.id || "m-1";
  $: homeTeamName = match?.homeTeam?.name || "Gajah Mada Academy U-13";
  $: awayTeamName = match?.awayTeam?.name || "TPFA U-13";

  $: currentTeamName = activeTeamSide === "HOME" ? homeTeamName : awayTeamName;
  $: currentTeamLogo = activeTeamSide === "HOME" ? match?.homeTeam?.logoUrl : match?.awayTeam?.logoUrl;

  // Match and Report Data
  $: existingReport = $matchReportsStore[matchId];
  $: competitionTitle = match?.competitionTitle || "LIGA FUTSAL AFI KABUPATEN PASER 2026";
  $: ageCategory = match?.ageCategory || "U-13";
  $: matchDate = match?.matchDate || "2026-09-14 14:00 WITA";
  $: venueName = match?.venue || "GOR Sadurengas, Tana Paser - Lapangan 1";

  // Jersey Information
  $: jerseyColor = activeTeamSide === "HOME" 
      ? (existingReport?.teamA?.jerseyColor || "Putih - Hijau") 
      : (existingReport?.teamB?.jerseyColor || "Biru Langit");
  $: shortsColor = activeTeamSide === "HOME" 
      ? "Hitam" 
      : "Biru";
  $: socksColor = activeTeamSide === "HOME" 
      ? "Putih" 
      : "Biru";

  // Officials Information
  $: managerName = activeTeamSide === "HOME" 
      ? (existingReport?.teamA?.manager || "Budi Santoso") 
      : (existingReport?.teamB?.manager || "Rian Pratama");
  $: coachName = activeTeamSide === "HOME" 
      ? (existingReport?.teamA?.headCoach || "Wahyu, S.Pd") 
      : (existingReport?.teamB?.headCoach || "Hendra Wijaya");
  $: assistantCoach = activeTeamSide === "HOME" ? "Ahmad Maulana" : "Doni Setiawan";
  $: official1 = activeTeamSide === "HOME" ? "dr. Faisal (Medis)" : "dr. Rizal (Medis)";
  $: official2 = activeTeamSide === "HOME" ? "Fajar (Kitman)" : "Bagas (Kitman)";

  // Core Club Matching Helper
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

  function isMatchingClub(dspTeam: TeamDSP | undefined | null, targetTeam: { id?: string, name?: string } | undefined | null): boolean {
    if (!dspTeam || !targetTeam) return false;
    if (dspTeam.teamId && targetTeam.id && dspTeam.teamId === targetTeam.id) return true;
    if (dspTeam.teamName && targetTeam.name && matchClubName(dspTeam.teamName, targetTeam.name)) return true;
    return false;
  }

  function normalizePlayer(p: any): DSPPlayer {
    return {
      playerId: p?.playerId || p?.id || `p-${Math.random().toString(36).substring(2, 7)}`,
      jerseyNumber: Number(p?.jerseyNumber) || 1,
      fullName: p?.fullName ? String(p?.fullName).toUpperCase() : "",
      position: p?.position || "FLANK",
      status: p?.status || "P",
      isCaptain: !!p?.isCaptain,
      isGk: !!p?.isGk || p?.position === "GK",
      yellowCard1Minute: p?.yellowCard1Minute || "",
      yellowCard2Minute: p?.yellowCard2Minute || "",
      redCardMinute: p?.redCardMinute || "",
      goals: Array.isArray(p?.goals) ? [...p.goals] : ["", "", "", "", "", "", "", "", "", ""],
    };
  }

  function getPlayersForTeam(side: "HOME" | "AWAY"): DSPPlayer[] {
    const targetTeam = side === "HOME" ? match?.homeTeam : match?.awayTeam;
    const storedDsp = side === "HOME" ? existingReport?.teamA : existingReport?.teamB;
    const matchDsp = side === "HOME" ? match?.dspTeamA : match?.dspTeamB;
    const validDsp = isMatchingClub(storedDsp, targetTeam) ? storedDsp : (isMatchingClub(matchDsp, targetTeam) ? matchDsp : null);

    let resultList: DSPPlayer[] = [];

    if (validDsp && validDsp.players && validDsp.players.length > 0) {
      resultList = validDsp.players.map(normalizePlayer);
    }

    const clubPlayers = $playersStore.filter(p => matchClubName(p.teamName, targetTeam?.name) || (targetTeam?.id && p.teamId === targetTeam.id));

    if (resultList.length === 0 && clubPlayers.length > 0) {
      resultList = clubPlayers.map((p, idx) => ({
        playerId: p.id,
        jerseyNumber: p.jerseyNumber || (idx + 1),
        fullName: p.fullName.toUpperCase(),
        position: p.position as any,
        status: idx < 5 ? ("P" as const) : idx < 14 ? ("S" as const) : ("TM" as const),
        isCaptain: idx === 0,
        isGk: p.position === "GK" || idx === 0,
        yellowCard1Minute: "",
        yellowCard2Minute: "",
        redCardMinute: "",
        goals: ["", "", "", "", "", "", "", "", "", ""],
      }));
    } else if (resultList.length > 0 && clubPlayers.length > 0) {
      for (const cp of clubPlayers) {
        const alreadyInList = resultList.some(rp => 
          (rp.playerId && rp.playerId === cp.id) || 
          (rp.fullName && cp.fullName && rp.fullName.trim().toUpperCase() === cp.fullName.trim().toUpperCase())
        );
        if (!alreadyInList) {
          resultList.push({
            playerId: cp.id,
            jerseyNumber: cp.jerseyNumber || (resultList.length + 1),
            fullName: cp.fullName.toUpperCase(),
            position: (cp.position || "FLANK") as any,
            status: "TM" as any,
            isCaptain: false,
            isGk: cp.position === "GK",
            yellowCard1Minute: "",
            yellowCard2Minute: "",
            redCardMinute: "",
            goals: ["", "", "", "", "", "", "", "", "", ""],
          });
        }
      }
    }

    // Ensure squad has up to 18-20 registered players with non-match squad listed as TM
    if (resultList.length > 0 && resultList.length < 20) {
      const tmReserveNames = [
        "M. RIZKI AL-FARISI",
        "DIMAS ADITYA PRATAMA",
        "FAJAR RAMADHAN",
        "ALDI KURNIAWAN",
        "FERRY IRAWAN",
        "WAHYU SAPUTRA"
      ];
      
      const neededTM = Math.min(tmReserveNames.length, 20 - resultList.length);
      for (let i = 0; i < neededTM; i++) {
        const numCandidate = 15 + i;
        const usedNumbers = resultList.map(p => Number(p.jerseyNumber)).filter(Boolean);
        let finalNum = numCandidate;
        while (usedNumbers.includes(finalNum)) {
          finalNum++;
        }
        resultList.push({
          playerId: `tm-${targetTeam?.name || 'tm'}-${i + 1}`,
          jerseyNumber: finalNum,
          fullName: tmReserveNames[i],
          position: (i === 0 ? "GK" : i % 2 === 0 ? "FLANK" : "PIVOT") as any,
          status: "TM" as any,
          isCaptain: false,
          isGk: i === 0,
          yellowCard1Minute: "",
          yellowCard2Minute: "",
          redCardMinute: "",
          goals: ["", "", "", "", "", "", "", "", "", ""],
        });
      }
    }

    return resultList;
  }

  // Active competition branding & sponsors
  $: currentCompetition = $competitionsStore.find(c => c.id === match?.competitionId || c.title === match?.competitionTitle) || $competitionsStore[0];
  $: rawCompLogo = currentCompetition?.competitionLogoUrl;
  $: competitionLogoUrl = (rawCompLogo && rawCompLogo !== "competition_logo_url" && (rawCompLogo.startsWith("http") || rawCompLogo.startsWith("/")))
    ? resolveDirectImageUrl(rawCompLogo) 
    : "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Lambang_Kabupaten_Paser.png/240px-Lambang_Kabupaten_Paser.png";
  $: organizerName = (currentCompetition?.organizerName && currentCompetition.organizerName !== "organizer_name") ? currentCompetition.organizerName : "Kreasi Event Paser";
  $: rawOrgLogo = currentCompetition?.organizerLogoUrl;
  $: organizerLogoUrl = (rawOrgLogo && rawOrgLogo !== "organizer_logo_url" && (rawOrgLogo.startsWith("http") || rawOrgLogo.startsWith("/")))
    ? resolveDirectImageUrl(rawOrgLogo)
    : "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=200&auto=format&fit=crop&q=80";
  $: sponsorsList = (currentCompetition?.sponsors && Array.isArray(currentCompetition.sponsors) && currentCompetition.sponsors.length > 0) ? currentCompetition.sponsors : defaultMockSponsors;

  // Generate 20 Rows exactly for the DSP Table
  function padRosterTo20(players: DSPPlayer[] | undefined): DSPPlayer[] {
    const list = players ? players.map(normalizePlayer) : [];
    const needed = Math.max(0, 20 - list.length);
    for (let i = 0; i < needed; i++) {
      list.push({
        playerId: `blank-${list.length + 1}`,
        jerseyNumber: "" as any,
        fullName: "",
        position: "" as any,
        status: "" as any,
        isCaptain: false,
        isGk: false,
        yellowCard1Minute: "",
        yellowCard2Minute: "",
        redCardMinute: "",
        goals: ["", "", "", "", "", "", "", "", "", ""],
      });
    }
    return list.slice(0, 20);
  }

  $: roster20 = padRosterTo20(getPlayersForTeam(activeTeamSide));

  // Date formatting for signature
  function formatIndoDate(dateStr: string): string {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
      return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    } catch {
      return dateStr;
    }
  }

  function getDayName(dateStr: string): string {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return "Minggu";
      const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
      return days[d.getDay()];
    } catch {
      return "Minggu";
    }
  }
  $: totalPartnersCount = (organizerName ? 1 : 0) + (sponsorsList?.length || 0);
</script>

<!-- TEAM SELECTOR TABS (Hidden on Print) -->
<div class="print:hidden mb-4 bg-navy-900/80 border border-brand-500/20 p-2.5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
  <div class="flex items-center space-x-2">
    <span class="text-xs font-bold text-teal-300">Pilih Tim / Klub DSP yang Dicetak:</span>
  </div>
  
  <div class="flex items-center space-x-2 w-full sm:w-auto">
    <button
      type="button"
      on:click={() => activeTeamSide = "HOME"}
      class="flex-1 sm:flex-initial px-4 py-2 rounded-xl font-black text-xs transition flex items-center justify-center space-x-2 {activeTeamSide === 'HOME' ? 'bg-[#002d80] text-white shadow-lg ring-2 ring-brand-400' : 'bg-navy-950 text-teal-200/60 hover:text-white'}"
    >
      <span>🏠 Tim Home:</span>
      <span class="text-amber-300 truncate max-w-[150px]">{homeTeamName}</span>
    </button>

    <button
      type="button"
      on:click={() => activeTeamSide = "AWAY"}
      class="flex-1 sm:flex-initial px-4 py-2 rounded-xl font-black text-xs transition flex items-center justify-center space-x-2 {activeTeamSide === 'AWAY' ? 'bg-[#002d80] text-white shadow-lg ring-2 ring-brand-400' : 'bg-navy-950 text-teal-200/60 hover:text-white'}"
    >
      <span>✈️ Tim Away:</span>
      <span class="text-amber-300 truncate max-w-[150px]">{awayTeamName}</span>
    </button>
  </div>
</div>

<!-- PRINTABLE OFFICIAL DSP SHEET (A4 PORTRAIT EXACT 1-PAGE SPECIFICATION) -->
<div class="dsp-sheet-container max-w-[820px] mx-auto bg-white text-slate-900 p-4 sm:p-5 rounded-2xl shadow-2xl border border-slate-300 font-sans leading-tight print:p-0 print:border-none print:shadow-none print:m-0 print:w-full print:max-w-full relative flex flex-col justify-between">
  
  <!-- 1. KOP SURAT RESMI: LOGO FFI (KIRI), KOP RESMI (TENGAH), LOGO KOMPETISI & KATEGORI (KANAN) -->
  <div class="pb-1.5 mb-1.5 border-b-2 border-slate-950 relative shrink-0">
    <div class="flex items-center justify-between gap-3">
      <!-- Logo FFI Kiri -->
      <div class="flex items-center justify-center shrink-0">
        <img src="/ffilogo.png" alt="FFI Logo" class="h-11 sm:h-13 w-auto max-w-[110px] object-contain" />
      </div>

      <!-- Teks Kop Tengah Resmi Paser & Nama Kompetisi -->
      <div class="text-center flex-1 space-y-0.5 px-2">
        <h1 class="text-xs sm:text-[14px] font-black tracking-tight uppercase font-heading text-slate-950 leading-tight">
          ASOSIASI FUTSAL INDONESIA (AFI) KABUPATEN PASER
        </h1>
        <div class="text-[9.5px] sm:text-[10.5px] font-black text-[#002d80] uppercase tracking-wider">
          🏆 {competitionTitle}
        </div>
        <p class="text-[7.5px] sm:text-[8px] text-slate-700 leading-tight">
          Jln. D.I. Panjaitan (Kompleks GOR Sadurengas), Kel. Tanah Grogot, Kec. Tanah Grogot • Telp. 0853-5055-4113 • Tana Paser
        </p>
      </div>

      <!-- Logo Resmi Kompetisi & Box Kategori Usia Kanan Atas -->
      <div class="flex items-center space-x-2 shrink-0">
        {#if competitionLogoUrl}
          <div class="flex flex-col items-center justify-center">
            <img src={competitionLogoUrl} referrerpolicy="no-referrer" alt="Logo Kompetisi" class="h-10 sm:h-11 w-auto max-w-[50px] object-contain shadow-2xs" />
            <span class="text-[6px] font-black text-slate-500 uppercase tracking-tighter mt-0.5">LOGO EVENT</span>
          </div>
        {/if}

        <!-- Kotak Identitas Kategori Usia -->
        <div class="w-20 sm:w-22 py-1 rounded-lg bg-blue-50 border-2 border-blue-600 text-blue-950 flex flex-col items-center justify-center font-mono shadow-xs text-center">
          <span class="text-[6px] font-extrabold uppercase text-blue-800 tracking-wider">KATEGORI</span>
          <span class="text-xs sm:text-sm font-black text-[#002d80] leading-none my-0.5">{ageCategory}</span>
          <span class="text-[6px] text-slate-600 font-bold border-t border-blue-200 w-full pt-0.5">LIGA 2026</span>
        </div>
      </div>
    </div>

    <!-- Garis Ganda Kop Surat -->
    <div class="mt-1 border-b border-slate-900"></div>
  </div>

  <!-- 2. JUDUL DOKUMEN: DAFTAR SUSUNAN PEMAIN & NAMA KOMPETISI -->
  <div class="text-center my-1 shrink-0">
    <h2 class="text-xs sm:text-sm font-black tracking-wider uppercase font-heading text-slate-950 underline decoration-2 underline-offset-2 leading-tight">
      DAFTAR SUSUNAN PEMAIN (DSP)
    </h2>
    <p class="text-[8px] sm:text-[8.5px] font-bold text-slate-800 uppercase tracking-widest mt-0.5">
      {competitionTitle} • BABAK / MATCHDAY RESMI
    </p>
  </div>

  <!-- 3. INFORMASI PERTANDINGAN & TIM -->
  <div class="border-2 border-blue-950/40 rounded-xl p-2 bg-blue-50/25 mb-1.5 shrink-0 shadow-2xs">
    <div class="grid grid-cols-12 gap-x-3 gap-y-1 text-[8.5px] sm:text-[9px]">
      
      <!-- Kolom Kiri -->
      <div class="col-span-6 space-y-0.5">
        <div class="flex items-center">
          <span class="w-24 font-bold text-slate-800">Nama Akademi / Tim</span>
          <span class="w-2 text-center font-bold">:</span>
          <span class="font-black text-[#002d80] uppercase truncate flex-1 text-[9.5px] sm:text-[10px]">{currentTeamName}</span>
        </div>
        <div class="flex items-center">
          <span class="w-24 font-bold text-slate-800">Kategori Usia</span>
          <span class="w-2 text-center font-bold">:</span>
          <span class="font-bold text-slate-950">{ageCategory}</span>
        </div>
        <div class="flex items-center">
          <span class="w-24 font-bold text-slate-800">Hari / Tanggal</span>
          <span class="w-2 text-center font-bold">:</span>
          <span class="font-bold text-slate-950">{getDayName(matchDate)}, {formatIndoDate(matchDate)}</span>
        </div>
        <div class="flex items-center">
          <span class="w-24 font-bold text-slate-800">Venue Lapangan</span>
          <span class="w-2 text-center font-bold">:</span>
          <span class="font-bold text-slate-950 truncate flex-1">{venueName}</span>
        </div>
      </div>

      <!-- Kolom Kanan -->
      <div class="col-span-6 space-y-0.5">
        <div class="flex items-center">
          <span class="w-24 font-bold text-slate-800">Jersey Pemain</span>
          <span class="w-2 text-center font-bold">:</span>
          <span class="font-bold text-slate-900 flex-1">{jerseyColor}</span>
        </div>
        <div class="flex items-center">
          <span class="w-24 font-bold text-slate-800">Celana / Kaos Kaki</span>
          <span class="w-2 text-center font-bold">:</span>
          <span class="font-bold text-slate-900 flex-1">{shortsColor} / {socksColor}</span>
        </div>
        <div class="flex items-center">
          <span class="w-24 font-bold text-slate-800">Jersey Kiper (GK)</span>
          <span class="w-2 text-center font-bold">:</span>
          <span class="font-bold text-slate-900 flex-1">Kuning Stabilo / Hitam</span>
        </div>
        <div class="flex items-center">
          <span class="w-24 font-bold text-slate-800">Status Tim</span>
          <span class="w-2 text-center font-bold">:</span>
          <span class="font-black text-[#002d80] flex-1">{activeTeamSide === 'HOME' ? 'TUAN RUMAH (HOME)' : 'TIM TAMU (AWAY)'}</span>
        </div>
      </div>
    </div>
  </div>

  <!-- 4. TABEL RESMI 20 DAFTAR PEMAIN -->
  <div class="border-2 border-slate-950 rounded-lg mb-1 overflow-hidden shadow-xs">
    <table class="w-full text-left text-[8.5px] sm:text-[9px] border-collapse">
      <thead>
        <tr class="bg-[#002d80] text-white font-bold text-center border-b border-blue-900">
          <th class="py-1 px-1 w-8 border-r border-blue-800">No.</th>
          <th class="py-1 px-2.5 text-left border-r border-blue-800">Nama Lengkap Atlet / Pemain</th>
          <th class="py-1 px-1.5 w-20 text-center border-r border-blue-800">No. Punggung</th>
          <th class="py-1 px-1 w-10 text-center border-r border-blue-800">M</th>
          <th class="py-1 px-1 w-10 text-center border-r border-blue-800">C</th>
          <th class="py-1 px-1.5 w-12 text-center border-r border-blue-800">TM</th>
          <th class="py-1 px-2 w-28 text-center">Posisi / Ket</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-200">
        {#each roster20 as p, idx}
          {@const isBlank = !p.name && !p.fullName}
          {@const pName = (p.name || p.fullName || "").toUpperCase()}
          {@const pNum = p.jerseyNumber !== undefined && p.jerseyNumber !== null && p.jerseyNumber !== "" ? p.jerseyNumber : ""}
          {@const s = String(p.status || '').toUpperCase().trim()}
          {@const isTM = !isBlank && (s === 'TM' || s === 'TIDAK MAIN' || s === 'NOT_PLAYING' || s === 'OFF')}
          {@const isStarter = !isBlank && !isTM && (s === 'P' || (!s && idx < 5))}
          {@const isSub = !isBlank && !isTM && (s === 'S' || (!s && idx >= 5 && idx < 14))}
          <tr class="h-[14px] sm:h-[15px] {idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'} text-slate-950">
            <td class="text-center font-black border-r border-slate-300 px-1 py-0 font-mono text-[8px] text-slate-600">{idx + 1}</td>
            <td class="font-bold px-2.5 py-0 border-r border-slate-300 truncate max-w-[260px]">
              {#if !isBlank}
                <span class="text-slate-950 font-bold">{pName}</span>
                {#if p.isCaptain}
                  <span class="inline-block px-1 py-0.2 ml-1 text-[7px] bg-amber-400 text-slate-950 font-black rounded-xs">©C</span>
                {/if}
                {#if p.isGk || p.position === "GK"}
                  <span class="inline-block px-1 py-0.2 ml-1 text-[7px] bg-[#002d80] text-white font-black rounded-xs">GK</span>
                {/if}
              {:else}
                <span class="text-slate-300 font-mono">-</span>
              {/if}
            </td>
            <td class="text-center font-black font-mono border-r border-slate-300 px-1.5 py-0 text-[9px] text-[#002d80]">{pNum}</td>
            <td class="text-center font-black border-r border-slate-300 px-1 py-0 text-[9px] text-emerald-700">{isStarter ? '✔' : ''}</td>
            <td class="text-center font-black border-r border-slate-300 px-1 py-0 text-[9px] text-blue-700">{isSub ? '✔' : ''}</td>
            <td class="text-center font-black border-r border-slate-300 px-1.5 py-0 text-[9px] text-rose-700">{isTM ? '✔' : ''}</td>
            <td class="text-center font-bold px-2 py-0 text-[7.5px] uppercase truncate text-slate-700">
              {#if !isBlank}
                {isTM ? 'TM (TIDAK MAIN)' : (p.position === 'GK' || p.isGk ? 'GK (KIPER)' : p.position || 'PEMAIN')}
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <!-- 5. KETERANGAN SINGKAT DI BAWAH TABEL -->
  <div class="flex justify-between items-center text-[7.5px] sm:text-[8px] font-bold text-slate-800 px-1 mb-1 shrink-0">
    <span><strong>Catatan:</strong> <strong>M</strong> : Main (Starter), <strong>C</strong> : Cadangan (Sub), <strong>TM</strong> : Tidak Main</span>
    <span class="italic text-slate-600">*Maksimal 20 pemain terdaftar resmi per tim</span>
  </div>

  <!-- 6. AREA OFISIAL TIM & PENGESAHAN TANDA TANGAN (DUA KOLOM BERSIH & LEGA) -->
  <div class="grid grid-cols-12 gap-3 mb-1 shrink-0">
    
    <!-- DAFTAR OFISIAL RESMI TIM (KIRI) -->
    <div class="col-span-6 border-2 border-slate-300 rounded-xl p-2 bg-slate-50/50 flex flex-col justify-between shadow-2xs">
      <div class="font-black text-[#002d80] uppercase tracking-tight text-[8px] sm:text-[8.5px] border-b border-slate-200 pb-1 mb-1">
        👔 Ofisial & Pelatih Tim
      </div>
      <div class="space-y-1 text-[8px] sm:text-[8.5px]">
        <div class="flex items-center">
          <span class="w-22 font-bold text-slate-700">Manager</span>
          <span class="w-2 text-center font-bold">:</span>
          <span class="font-bold uppercase text-slate-950 flex-1 border-b border-dotted border-slate-400 pb-0.5 truncate">{managerName || 'RIAN PRATAMA'}</span>
        </div>
        <div class="flex items-center">
          <span class="w-22 font-bold text-slate-700">Pelatih Kepala</span>
          <span class="w-2 text-center font-bold">:</span>
          <span class="font-bold uppercase text-slate-950 flex-1 border-b border-dotted border-slate-400 pb-0.5 truncate">{coachName || 'HENDRA WIJAYA'}</span>
        </div>
        <div class="flex items-center">
          <span class="w-22 font-bold text-slate-700">Asisten Pelatih</span>
          <span class="w-2 text-center font-bold">:</span>
          <span class="font-bold uppercase text-slate-950 flex-1 border-b border-dotted border-slate-400 pb-0.5 truncate">{official1 || 'DONI SETIAWAN'}</span>
        </div>
        <div class="flex items-center">
          <span class="w-22 font-bold text-slate-700">Official Medis</span>
          <span class="w-2 text-center font-bold">:</span>
          <span class="font-bold uppercase text-slate-950 flex-1 border-b border-dotted border-slate-400 pb-0.5 truncate">{official2 || 'DR. RIZAL (MEDIS)'}</span>
        </div>
        <div class="flex items-center">
          <span class="w-22 font-bold text-slate-700">Official Kitman</span>
          <span class="w-2 text-center font-bold">:</span>
          <span class="font-bold uppercase text-slate-950 flex-1 border-b border-dotted border-slate-400 pb-0.5 truncate">BAGAS (KITMAN)</span>
        </div>
      </div>
    </div>

    <!-- AREA TANDA TANGAN RESMI (KANAN) -->
    <div class="col-span-6 border-2 border-blue-400 rounded-xl p-2 bg-blue-50/40 flex flex-col justify-between shadow-2xs">
      <div class="flex justify-between items-center border-b border-blue-200 pb-1 mb-1">
        <span class="font-black text-[#002d80] uppercase tracking-tight text-[8px] sm:text-[8.5px]">✍️ Pengesahan Tim</span>
        <span class="text-right font-bold text-[8px] text-slate-700">Tana Paser, {formatIndoDate(matchDate)}</span>
      </div>

      <!-- Ruang Tanda Tangan Sangat Lega & Resmi -->
      <div class="h-16 sm:h-20 flex flex-col justify-end items-center my-1">
        <span class="text-[7px] text-slate-400 italic mb-1.5">(Tanda Tangan Asli & Cap Stempel Klub)</span>
        <div class="border-b-2 border-dotted border-slate-700 w-11/12 mx-auto"></div>
      </div>

      <div class="text-center font-bold uppercase text-slate-950 text-[8.5px] sm:text-[9px] truncate pt-0.5 border-t border-blue-200">
        ( {managerName || coachName || 'RIAN PRATAMA'} )
      </div>
    </div>

  </div>

  <!-- 7. SPONSORSHIP & PROMOTOR FOOTER STRIP -->
  <div class="border-t-2 border-[#002d80] pt-1 shrink-0">
    <div class="flex items-center justify-between text-[6.5px] font-black text-slate-600 uppercase tracking-widest mb-1">
      <span>🤝 PROMOTOR TURNAMEN & OFFICIAL SPONSORS ({totalPartnersCount})</span>
      <span class="text-slate-400 font-mono text-[6px]">AFI PASER OFFICIAL DOCUMENT</span>
    </div>
    
    <!-- Dynamic Adaptive Grid for Sponsors -->
    <div class="grid {totalPartnersCount <= 4 ? 'grid-cols-4' : totalPartnersCount === 5 ? 'grid-cols-5' : totalPartnersCount <= 7 ? 'grid-cols-6 sm:grid-cols-7' : 'grid-cols-6 sm:grid-cols-8'} gap-1.5 items-stretch justify-center text-center">
      
      <!-- 1. KOTAK PROMOTOR / EO -->
      {#if organizerName || organizerLogoUrl}
        <div class="border-2 border-blue-600 rounded-md py-1 px-1 bg-blue-50/80 flex flex-col items-center justify-center shadow-2xs">
          {#if organizerLogoUrl}
            <img src={organizerLogoUrl} referrerpolicy="no-referrer" alt="EO Logo" class="h-4.5 sm:h-5 w-auto max-w-[70px] object-contain mb-0.5" />
          {/if}
          <span class="text-[5px] text-blue-900 font-extrabold uppercase leading-none">PROMOTOR / EO</span>
          <span class="text-[6.5px] font-black text-slate-950 tracking-tight truncate max-w-[80px] mt-0.5">{organizerName || 'Together Organizer'}</span>
        </div>
      {/if}

      <!-- 2. DAFTAR SPONSOR RESMI LAINNYA -->
      {#each sponsorsList as sp}
        <div class="border border-slate-300 rounded-md py-1 px-1 bg-slate-50/90 flex flex-col items-center justify-center shadow-2xs">
          {#if sp.logoUrl}
            <img src={resolveDirectImageUrl(sp.logoUrl)} referrerpolicy="no-referrer" alt={sp.name} class="h-4.5 sm:h-5 w-auto max-w-[70px] object-contain mb-0.5" />
          {/if}
          <span class="text-[5px] text-slate-500 font-bold uppercase leading-none">{sp.categoryLabel || sp.category}</span>
          <span class="text-[6.5px] font-black text-slate-900 tracking-tight truncate max-w-[80px] mt-0.5">{sp.name}</span>
        </div>
      {/each}
    </div>
  </div>

</div>

<style>
  @media print {
    .dsp-sheet-container {
      width: 100% !important;
      max-width: 100% !important;
      height: auto !important;
      max-height: 282mm !important;
      min-height: 0 !important;
      padding: 0 !important;
      margin: 0 auto !important;
      border: none !important;
      box-shadow: none !important;
      page-break-inside: avoid !important;
      page-break-before: avoid !important;
      page-break-after: avoid !important;
      break-inside: avoid !important;
      break-after: avoid !important;
      overflow: hidden !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
    }
  }
</style>

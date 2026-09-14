<script lang="ts">
  import { onMount } from "svelte";
  import { 
    playersStore, 
    teamsStore, 
    matchesStore, 
    matchReportsStore,
    competitionsStore,
    addMatchCardEvent 
  } from "$lib/stores/futsal";
  import { fetchDisciplinary, createDisciplinaryApi, deleteDisciplinaryApi } from "$lib/api";
  import type { AgeCategory } from "$lib/types";

  export let data: any = undefined;
  export let params: any = undefined;

  let activeTab: "KARTU" | "BANS" | "INPUT" = "KARTU";
  let searchQuery = "";
  let selectedCompetitionFilter: string = "ALL";
  let statusFilter: "ALL" | "SUSPENDED" | "ACTIVE" = "ALL";

  interface FoulEvent {
    matchId?: string;
    matchTitle: string;
    matchDate?: string;
    competitionTitle?: string;
    minute: number | string;
    cardType: "YELLOW" | "RED";
    reason?: string;
    source: "REPORT" | "EVENT" | "MANUAL";
  }

  interface AggregatedDisciplinaryRecord {
    id: string;
    playerId: string;
    playerName: string;
    teamName: string;
    teamId?: string;
    jerseyNumber: number;
    ageCategory?: string;
    primaryCompetition?: string;
    competitionTitles: string[];
    yellowCards: number;
    redCards: number;
    status: "SUSPENDED" | "ACTIVE";
    banReason: string;
    banMatch: string;
    lastFoulMatch: string;
    foulEvents: FoulEvent[];
    isManual?: boolean;
  }

  let apiRecords: any[] = [];
  let revokedKeys = new Set<string>();
  let successNotice = false;
  let successMessage = "";

  // Available competitions compiled dynamically from competitionsStore, matchesStore, and matchReportsStore
  $: competitionOptions = (() => {
    const compMap = new Map<string, { id: string; title: string; ageCategory?: string; season?: string }>();

    // 1. From competitionsStore
    ($competitionsStore || []).forEach(c => {
      if (c && c.title) {
        compMap.set(c.title.toLowerCase().trim(), {
          id: c.id,
          title: c.title,
          ageCategory: c.ageCategory,
          season: c.season
        });
      }
    });

    // 2. From matchesStore
    ($matchesStore || []).forEach(m => {
      if (m && m.competitionTitle) {
        const key = m.competitionTitle.toLowerCase().trim();
        if (!compMap.has(key)) {
          compMap.set(key, {
            id: `comp-match-${key}`,
            title: m.competitionTitle,
            ageCategory: m.ageCategory,
          });
        }
      }
    });

    // 3. From matchReportsStore
    Object.values($matchReportsStore || {}).forEach(rep => {
      if (rep && rep.competitionTitle) {
        const key = rep.competitionTitle.toLowerCase().trim();
        if (!compMap.has(key)) {
          compMap.set(key, {
            id: `comp-rep-${key}`,
            title: rep.competitionTitle,
            ageCategory: rep.ageCategory,
          });
        }
      }
    });

    return Array.from(compMap.values());
  })();

  onMount(async () => {
    try {
      const records = await fetchDisciplinary();
      if (records && records.length > 0) {
        apiRecords = records;
      }
    } catch (err) {
      console.warn("fetchDisciplinary fallback:", err);
    }
  });

  // REACTIVE AGGREGATION: Collect all card events from Match Reports + Match Events + Manual/API
  $: aggregatedRecords = (() => {
    const playerMap = new Map<string, AggregatedDisciplinaryRecord>();

    // Helper to get or create player entry linking directly with actual players and teams
    function getOrCreatePlayer(
      rawPlayerId: string, 
      playerName: string, 
      teamId: string, 
      teamName: string, 
      jerseyNumber: number,
      ageCategory: string = "U16",
      competitionTitle?: string
    ): AggregatedDisciplinaryRecord {
      const cleanName = playerName.replace(/^#\d+\s*/, "").trim();

      // 1. Link with actual player in playersStore
      const foundPlayer = $playersStore.find(p => 
        (rawPlayerId && p.id === rawPlayerId) || 
        p.fullName.toLowerCase() === cleanName.toLowerCase() ||
        (p.nickname && p.nickname.toLowerCase() === cleanName.toLowerCase()) ||
        p.fullName.toLowerCase().includes(cleanName.toLowerCase())
      );

      // 2. Link with actual team in teamsStore
      const foundTeam = foundPlayer?.teamId 
        ? $teamsStore.find(t => t.id === foundPlayer.teamId)
        : ($teamsStore.find(t => t.id === teamId) ||
           $teamsStore.find(t => 
             teamName.toLowerCase().includes(t.name.toLowerCase()) || 
             t.name.toLowerCase().includes(teamName.toLowerCase().replace(/\s*\([^)]*\)/g, "").trim())
           ));

      const resolvedPlayerName = foundPlayer ? foundPlayer.fullName : cleanName;
      const resolvedJerseyNumber = foundPlayer?.jerseyNumber ?? jerseyNumber ?? 10;
      
      // Clean any residual "(Vamos Academy)" or "(Black Steel)"
      let resolvedTeamName = foundTeam 
        ? foundTeam.name 
        : teamName.replace(/\s*\([^)]*vamos[^)]*\)/gi, "").replace(/\s*\([^)]*black\s*steel[^)]*\)/gi, "").trim();
      if (!resolvedTeamName) resolvedTeamName = teamName;

      const key = foundPlayer?.id || (rawPlayerId && rawPlayerId !== "ply-1" 
        ? rawPlayerId 
        : `${resolvedPlayerName.toLowerCase()}_${resolvedTeamName.toLowerCase()}`);

      if (!playerMap.has(key)) {
        playerMap.set(key, {
          id: `disc-${key}`,
          playerId: foundPlayer?.id || rawPlayerId || key,
          playerName: resolvedPlayerName,
          teamName: resolvedTeamName,
          teamId: foundTeam?.id || teamId,
          jerseyNumber: resolvedJerseyNumber,
          ageCategory: foundTeam?.ageCategory || ageCategory,
          primaryCompetition: competitionTitle || "",
          competitionTitles: competitionTitle ? [competitionTitle] : [],
          yellowCards: 0,
          redCards: 0,
          status: "ACTIVE",
          banReason: "-",
          banMatch: "-",
          lastFoulMatch: "-",
          foulEvents: [],
        });
      }
      const entry = playerMap.get(key)!;
      if (competitionTitle && !entry.competitionTitles.some(c => c.toLowerCase() === competitionTitle.toLowerCase())) {
        entry.competitionTitles.push(competitionTitle);
        if (!entry.primaryCompetition) entry.primaryCompetition = competitionTitle;
      }
      return entry;
    }

    // 1. Process Official Match Reports ($matchReportsStore)
    Object.values($matchReportsStore).forEach(rep => {
      const teamAName = $teamsStore.find(t => t.id === rep.teamA?.teamId)?.name || 
        rep.teamA?.teamName.replace(/\s*\([^)]*vamos[^)]*\)/gi, "").replace(/\s*\([^)]*black\s*steel[^)]*\)/gi, "").trim() || "Tim A";
      const teamBName = $teamsStore.find(t => t.id === rep.teamB?.teamId)?.name || 
        rep.teamB?.teamName.replace(/\s*\([^)]*vamos[^)]*\)/gi, "").replace(/\s*\([^)]*black\s*steel[^)]*\)/gi, "").trim() || "Tim B";
      const matchTitle = `${teamAName} vs ${teamBName}`;
      const matchCat = rep.ageCategory || "U16";
      const matchComp = rep.competitionTitle || "Liga AAFI U-16 Regional Paser";

      // Team A Players
      (rep.teamA?.players || []).forEach(p => {
        if (!p.fullName) return;
        const hasCard = Boolean(p.yellowCard1Minute || p.yellowCard2Minute || p.redCardMinute);
        if (!hasCard) return; // Only process players who received cards!

        const entry = getOrCreatePlayer(p.playerId, p.fullName, rep.teamA.teamId, rep.teamA.teamName, p.jerseyNumber || 10, matchCat, matchComp);

        if (p.yellowCard1Minute) {
          entry.yellowCards += 1;
          entry.foulEvents.push({
            matchId: rep.matchId,
            matchTitle,
            matchDate: rep.matchDate,
            competitionTitle: matchComp,
            minute: p.yellowCard1Minute,
            cardType: "YELLOW",
            reason: "Kartu Kuning (Laporan Pertandingan Meja)",
            source: "REPORT",
          });
        }
        if (p.yellowCard2Minute) {
          entry.yellowCards += 1;
          entry.redCards += 1; // 2nd yellow in same match is indirect red
          entry.foulEvents.push({
            matchId: rep.matchId,
            matchTitle,
            matchDate: rep.matchDate,
            competitionTitle: matchComp,
            minute: p.yellowCard2Minute,
            cardType: "RED",
            reason: "Kartu Kuning Kedua & Merah (Akumulasi Laga)",
            source: "REPORT",
          });
        }
        if (p.redCardMinute) {
          entry.redCards += 1;
          entry.foulEvents.push({
            matchId: rep.matchId,
            matchTitle,
            matchDate: rep.matchDate,
            competitionTitle: matchComp,
            minute: p.redCardMinute,
            cardType: "RED",
            reason: "Kartu Merah Langsung (Laporan Pertandingan)",
            source: "REPORT",
          });
        }
      });

      // Team B Players
      (rep.teamB?.players || []).forEach(p => {
        if (!p.fullName) return;
        const hasCard = Boolean(p.yellowCard1Minute || p.yellowCard2Minute || p.redCardMinute);
        if (!hasCard) return; // Only process players who received cards!

        const entry = getOrCreatePlayer(p.playerId, p.fullName, rep.teamB.teamId, rep.teamB.teamName, p.jerseyNumber || 10, matchCat, matchComp);

        if (p.yellowCard1Minute) {
          entry.yellowCards += 1;
          entry.foulEvents.push({
            matchId: rep.matchId,
            matchTitle,
            matchDate: rep.matchDate,
            competitionTitle: matchComp,
            minute: p.yellowCard1Minute,
            cardType: "YELLOW",
            reason: "Kartu Kuning (Laporan Pertandingan Meja)",
            source: "REPORT",
          });
        }
        if (p.yellowCard2Minute) {
          entry.yellowCards += 1;
          entry.redCards += 1;
          entry.foulEvents.push({
            matchId: rep.matchId,
            matchTitle,
            matchDate: rep.matchDate,
            competitionTitle: matchComp,
            minute: p.yellowCard2Minute,
            cardType: "RED",
            reason: "Kartu Kuning Kedua & Merah (Akumulasi Laga)",
            source: "REPORT",
          });
        }
        if (p.redCardMinute) {
          entry.redCards += 1;
          entry.foulEvents.push({
            matchId: rep.matchId,
            matchTitle,
            matchDate: rep.matchDate,
            competitionTitle: matchComp,
            minute: p.redCardMinute,
            cardType: "RED",
            reason: "Kartu Merah Langsung (Laporan Pertandingan)",
            source: "REPORT",
          });
        }
      });
    });

    // 2. Process Live Events ($matchesStore) for cards logged in Match Operator
    $matchesStore.forEach(m => {
      const matchTitle = `${m.homeTeam?.name || 'Home'} vs ${m.awayTeam?.name || 'Away'}`;
      const matchCat = m.ageCategory || "U16";
      const matchComp = m.competitionTitle || "Liga AAFI U-16 Regional Paser";

      (m.events || []).forEach(ev => {
        if (ev.eventType === "YELLOW_CARD" || ev.eventType === "RED_CARD") {
          const isHome = ev.teamId === m.homeTeam?.id;
          const teamName = isHome ? m.homeTeam?.name : m.awayTeam?.name;
          const matchNumberMatch = ev.playerName.match(/^#(\d+)\s*(.*)$/);
          const jNo = matchNumberMatch ? parseInt(matchNumberMatch[1]) : 10;
          const cleanName = matchNumberMatch ? matchNumberMatch[2] : ev.playerName;

          const entry = getOrCreatePlayer(ev.playerId || "", cleanName, ev.teamId, teamName || "Tim AAFI", jNo, matchCat, matchComp);

          // Check if this event was already added from match report to prevent duplication
          const alreadyTracked = entry.foulEvents.some(fe => 
            fe.matchId === m.id && 
            fe.minute == ev.minute && 
            fe.cardType === (ev.eventType === "YELLOW_CARD" ? "YELLOW" : "RED")
          );

          if (!alreadyTracked) {
            if (ev.eventType === "YELLOW_CARD") {
              entry.yellowCards += 1;
              entry.foulEvents.push({
                matchId: m.id,
                matchTitle,
                matchDate: m.matchDate,
                competitionTitle: matchComp,
                minute: ev.minute,
                cardType: "YELLOW",
                reason: "Kartu Kuning (Operator Meja / Live Timer)",
                source: "EVENT",
              });
            } else if (ev.eventType === "RED_CARD") {
              entry.redCards += 1;
              entry.foulEvents.push({
                matchId: m.id,
                matchTitle,
                matchDate: m.matchDate,
                competitionTitle: matchComp,
                minute: ev.minute,
                cardType: "RED",
                reason: "Kartu Merah (Operator Meja / Live Timer)",
                source: "EVENT",
              });
            }
          }
        }
      });
    });

    // 3. Process API / Manual records
    apiRecords.forEach(r => {
      const p = $playersStore.find(x => x.id === r.playerId);
      const t = p ? $teamsStore.find(x => x.id === p.teamId) : undefined;
      const cleanName = r.playerName || p?.fullName || "Pemain Futsal";
      const matchComp = r.competitionTitle || "Liga AAFI U-16 Regional Paser";
      const entry = getOrCreatePlayer(
        r.playerId, 
        cleanName, 
        p?.teamId || "", 
        t?.name || "Tim AAFI", 
        r.jerseyNumber ?? p?.jerseyNumber ?? 10,
        t?.ageCategory || "U16",
        matchComp
      );

      const isDup = entry.foulEvents.some(fe => fe.minute == r.minute && fe.cardType === r.cardType);
      if (!isDup) {
        if (r.cardType === "YELLOW") {
          entry.yellowCards += 1;
        } else if (r.cardType === "RED") {
          entry.redCards += 1;
        }
        entry.foulEvents.push({
          matchId: r.matchId,
          matchTitle: r.matchId ? `Match ${r.matchId}` : "Sanksi Resmi Komdis",
          matchDate: r.createdAt ? r.createdAt.split("T")[0] : undefined,
          competitionTitle: matchComp,
          minute: r.minute || 0,
          cardType: r.cardType === "YELLOW" ? "YELLOW" : "RED",
          reason: r.reason || "Pelanggaran Disiplin",
          source: "MANUAL",
        });
      }
    });

    // 4. Calculate Status, Ban Reasons, and Affected Next Matches
    const result: AggregatedDisciplinaryRecord[] = Array.from(playerMap.values())
      .filter(record => !revokedKeys.has(record.id) && !revokedKeys.has(record.playerId) && !revokedKeys.has(record.playerName.toLowerCase()))
      .filter(record => record.yellowCards > 0 || record.redCards > 0)
      .map(record => {
      // Find latest foul info
      const latest = record.foulEvents[record.foulEvents.length - 1];
      if (latest) {
        record.lastFoulMatch = `${latest.matchTitle} (Menit ${latest.minute}')`;
      }

      // Suspension logic according to AAFI / Futsal rules:
      // - 1 Red card -> Suspended 1-2 matches
      // - >= 2 Yellow cards -> Suspended 1 match (Akumulasi)
      if (record.redCards >= 1) {
        record.status = "SUSPENDED";
        record.banReason = "Kartu Merah Langsung / 2 Kartu Kuning 1 Pertandingan";
      } else if (record.yellowCards >= 2) {
        record.status = "SUSPENDED";
        record.banReason = `Akumulasi ${record.yellowCards} Kartu Kuning (Sanksi 1 Laga Resmi)`;
      } else {
        record.status = "ACTIVE";
        record.banReason = "-";
      }

      // Look up next scheduled match for player's team
      if (record.status === "SUSPENDED") {
        const nextMatch = $matchesStore.find(m => 
          (m.status === "SCHEDULED" || m.status === "LIVE") &&
          (m.homeTeam?.id === record.teamId || m.awayTeam?.id === record.teamId ||
           m.homeTeam?.name.toLowerCase() === record.teamName.toLowerCase() ||
           m.awayTeam?.name.toLowerCase() === record.teamName.toLowerCase())
        );
        if (nextMatch) {
          const vsOpponent = nextMatch.homeTeam?.name.toLowerCase().includes(record.teamName.toLowerCase())
            ? nextMatch.awayTeam?.name
            : nextMatch.homeTeam?.name;
          record.banMatch = `vs ${vsOpponent} (${nextMatch.matchDate.split(" ")[0]})`;
        } else {
          record.banMatch = "Pekan Pertandingan Berikutnya";
        }
      } else {
        record.banMatch = "-";
      }

      return record;
    });

    // Sort: Suspended first, then by total cards descending
    return result.sort((a, b) => {
      if (a.status === "SUSPENDED" && b.status !== "SUSPENDED") return -1;
      if (a.status !== "SUSPENDED" && b.status === "SUSPENDED") return 1;
      const totalA = a.yellowCards + a.redCards * 2;
      const totalB = b.yellowCards + b.redCards * 2;
      return totalB - totalA;
    });
  })();

  // Filtered list based on search, competition, and status
  $: filteredRecords = aggregatedRecords.filter(r => {
    const matchesSearch = 
      r.playerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.teamName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.lastFoulMatch.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.primaryCompetition && r.primaryCompetition.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const selectedCompObj = competitionOptions.find(c => c.title.toLowerCase() === selectedCompetitionFilter.toLowerCase());

    const matchesCompetition = 
      selectedCompetitionFilter === "ALL" ||
      r.competitionTitles.some(c => 
        c.toLowerCase() === selectedCompetitionFilter.toLowerCase() ||
        c.toLowerCase().includes(selectedCompetitionFilter.toLowerCase()) ||
        selectedCompetitionFilter.toLowerCase().includes(c.toLowerCase())
      ) ||
      (r.primaryCompetition && (
        r.primaryCompetition.toLowerCase() === selectedCompetitionFilter.toLowerCase() ||
        r.primaryCompetition.toLowerCase().includes(selectedCompetitionFilter.toLowerCase()) ||
        selectedCompetitionFilter.toLowerCase().includes(r.primaryCompetition.toLowerCase())
      )) ||
      (selectedCompObj && selectedCompObj.ageCategory && r.ageCategory && (
        selectedCompObj.ageCategory.toUpperCase() === r.ageCategory.toUpperCase()
      ));

    const matchesStatus = 
      statusFilter === "ALL" || 
      r.status === statusFilter;

    return matchesSearch && matchesCompetition && matchesStatus;
  });

  // ================= CONNECTED INPUT FORM STATE =================
  let selectedMatchId: string = $matchesStore[0]?.id || "";
  $: currentSelectedMatch = $matchesStore.find(m => m.id === selectedMatchId) || $matchesStore[0];

  let selectedTeamSide: "home" | "away" = "home";
  $: currentSelectedTeam = currentSelectedMatch ? (selectedTeamSide === "home" ? currentSelectedMatch.homeTeam : currentSelectedMatch.awayTeam) : null;

  // Available players for the selected match & team
  $: availablePlayersForInput = (() => {
    if (!currentSelectedMatch || !currentSelectedTeam) return [];
    
    // First try DSP in the match
    const dsp = selectedTeamSide === "home" ? currentSelectedMatch.dspTeamA : currentSelectedMatch.dspTeamB;
    if (dsp && dsp.players && dsp.players.length > 0) {
      return dsp.players.map(p => ({
        id: p.playerId,
        fullName: p.fullName,
        jerseyNumber: p.jerseyNumber,
        position: p.position,
      }));
    }

    // Fallback to club players in playersStore
    const clubPlayers = $playersStore.filter(p => p.teamId === currentSelectedTeam?.id);
    if (clubPlayers.length > 0) {
      return clubPlayers.map(p => ({
        id: p.id,
        fullName: p.fullName,
        jerseyNumber: p.jerseyNumber || 10,
        position: p.position || "FLANK",
      }));
    }

    return [
      { id: "custom-1", fullName: "Pemain " + currentSelectedTeam.name, jerseyNumber: 10, position: "FLANK" }
    ];
  })();

  let selectedPlayerIdInput: string = "";
  $: if (availablePlayersForInput.length > 0 && (!selectedPlayerIdInput || !availablePlayersForInput.some(p => p.id === selectedPlayerIdInput))) {
    selectedPlayerIdInput = availablePlayersForInput[0]?.id || "";
  }

  let selectedCardType: "YELLOW" | "RED" = "YELLOW";
  let minuteFoul = "24";
  let presetFoulReason = "Tackle terlambat dari belakang (Reckless)";
  let customFoulReason = "";
  $: finalFoulReason = customFoulReason.trim() ? customFoulReason.trim() : presetFoulReason;
  let banMatchCount = 1;

  async function handleAddCard() {
    if (!currentSelectedMatch || !currentSelectedTeam) {
      alert("Silakan pilih pertandingan terlebih dahulu.");
      return;
    }

    const selectedPlayerObj = availablePlayersForInput.find(p => p.id === selectedPlayerIdInput);
    const playerName = selectedPlayerObj ? selectedPlayerObj.fullName : "Pemain Tim";
    const jNo = selectedPlayerObj ? selectedPlayerObj.jerseyNumber : 10;
    const min = parseInt(minuteFoul) || 1;

    // 1. Log card to match events in matchesStore
    const eventType = selectedCardType === "YELLOW" ? "YELLOW_CARD" : "RED_CARD";
    addMatchCardEvent(
      currentSelectedMatch.id,
      currentSelectedTeam.id,
      `#${jNo} ${playerName}`,
      eventType,
      min
    );

    // 2. Also update Official Match Report in matchReportsStore if present
    matchReportsStore.update(store => {
      const rep = store[currentSelectedMatch.id];
      if (rep) {
        const teamObj = selectedTeamSide === "home" ? rep.teamA : rep.teamB;
        if (teamObj && teamObj.players) {
          const matchP = teamObj.players.find(p => p.playerId === selectedPlayerIdInput || p.fullName.toLowerCase() === playerName.toLowerCase());
          if (matchP) {
            if (selectedCardType === "YELLOW") {
              if (!matchP.yellowCard1Minute) matchP.yellowCard1Minute = String(min);
              else matchP.yellowCard2Minute = String(min);
            } else {
              matchP.redCardMinute = String(min);
            }
          }
        }
      }
      return store;
    });

    // 3. Persist to API backend
    try {
      await createDisciplinaryApi({
        playerId: selectedPlayerIdInput || "ply-1",
        matchId: currentSelectedMatch.id,
        cardType: selectedCardType,
        minute: min,
        reason: finalFoulReason,
        banMatchesCount: selectedCardType === "RED" ? 2 : banMatchCount,
        banStatus: selectedCardType === "RED" ? "ACTIVE" : "ACTIVE",
      });
    } catch (err) {
      console.warn("createDisciplinaryApi failed:", err);
    }

    successMessage = `Kartu ${selectedCardType === 'YELLOW' ? 'Kuning' : 'Merah'} untuk #${jNo} ${playerName} berhasil dicatat & disinkronkan dengan laporan pertandingan!`;
    successNotice = true;
    setTimeout(() => successNotice = false, 4500);

    // Switch to Rekap Kartu tab to show updated data
    activeTab = "KARTU";
  }

  async function handleDeleteCard(record: AggregatedDisciplinaryRecord) {
    if (confirm(`Apakah Anda yakin ingin membatalkan/mencabut sanksi kartu untuk ${record.playerName}?`)) {
      revokedKeys.add(record.id);
      revokedKeys.add(record.playerId);
      revokedKeys.add(record.playerName.toLowerCase());
      revokedKeys = new Set(revokedKeys);

      // Also clear from match reports if stored there
      matchReportsStore.update(store => {
        Object.values(store).forEach(rep => {
          [...(rep.teamA?.players || []), ...(rep.teamB?.players || [])].forEach(p => {
            if (p.playerId === record.playerId || p.fullName.toLowerCase() === record.playerName.toLowerCase()) {
              p.yellowCard1Minute = "";
              p.yellowCard2Minute = "";
              p.redCardMinute = "";
            }
          });
        });
        return store;
      });

      // Also clear from matchesStore events
      matchesStore.update(list => {
        return list.map(m => ({
          ...m,
          events: (m.events || []).filter(e => {
            const isCard = e.eventType === "YELLOW_CARD" || e.eventType === "RED_CARD";
            const matchPlayer = e.playerId === record.playerId || e.playerName.toLowerCase().includes(record.playerName.toLowerCase());
            return !(isCard && matchPlayer);
          })
        }));
      });

      apiRecords = apiRecords.filter(r => r.id !== record.id && r.playerId !== record.playerId);
      await deleteDisciplinaryApi(record.id);
    }
  }
</script>

<svelte:head>
  <title>Rekap Kartu & Suspensi Pemain | AAFI Admin</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header & Live Connection Badge -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <div class="flex items-center space-x-2">
        <span class="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 text-[10px] font-black uppercase tracking-wider border border-brand-400/30 flex items-center space-x-1.5">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>Terhubung Otomatis Laporan Resmi</span>
        </span>
        <span class="text-xs text-teal-300/60 font-mono">Regulasi AAFI 2026</span>
      </div>
      <h2 class="text-xl font-bold text-white font-heading mt-1">Disiplin, Rekap Kartu & Larangan Bertanding (Bans)</h2>
      <p class="text-xs text-teal-200/60">Data terakumulasi langsung dari lembar laporan pertandingan resmi (DSP), wasit meja, dan operator live timer</p>
    </div>
    
    <!-- Tab Controls -->
    <div class="flex space-x-1 bg-navy-900 p-1 rounded-xl border border-brand-500/20 shadow-lg">
      <button 
        on:click={() => activeTab = "KARTU"}
        class="px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 {activeTab === 'KARTU' ? 'bg-brand-500 text-navy-950 font-black shadow-md' : 'text-teal-200 hover:text-white'}"
      >
        <span>🟨 Rekap Kartu</span>
        <span class="px-1.5 py-0.2 rounded-md bg-navy-950/40 text-[10px]">{aggregatedRecords.length}</span>
      </button>
      <button 
        on:click={() => activeTab = "BANS"}
        class="px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 {activeTab === 'BANS' ? 'bg-rose-500 text-white font-black shadow-md' : 'text-teal-200 hover:text-white'}"
      >
        <span>🚫 Sanksi Larangan (Bans)</span>
        <span class="px-1.5 py-0.2 rounded-md bg-white/20 text-[10px] font-black">
          {aggregatedRecords.filter(r => r.status === 'SUSPENDED').length}
        </span>
      </button>
      <button 
        on:click={() => activeTab = "INPUT"}
        class="px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 {activeTab === 'INPUT' ? 'bg-teal-400 text-navy-950 font-black shadow-md' : 'text-teal-200 hover:text-white'}"
      >
        <span>➕ Input Kartu Wasit</span>
      </button>
    </div>
  </div>

  <!-- Success Notification -->
  {#if successNotice}
    <div class="p-4 bg-emerald-500/20 border border-emerald-500/40 rounded-2xl text-emerald-300 text-xs font-bold flex items-center justify-between shadow-lg shadow-emerald-950/50">
      <div class="flex items-center space-x-2">
        <span class="text-base">✓</span>
        <span>{successMessage}</span>
      </div>
      <span class="text-[10px] text-emerald-300/70 font-mono">Tersinkronisasi Realtime</span>
    </div>
  {/if}

  <!-- TAB 1: REKAP KARTU & AKUMULASI -->
  {#if activeTab === "KARTU"}
    <!-- Filter & Search Toolbar -->
    <div class="p-4 rounded-2xl bg-navy-950/80 border border-brand-500/20 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 text-xs">
      <div class="flex flex-1 items-center space-x-3">
        <!-- Search Input -->
        <div class="relative flex-1 max-w-sm">
          <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-teal-400/50">
            🔍
          </span>
          <input 
            type="text" 
            bind:value={searchQuery}
            placeholder="Cari atlet, klub, atau laga..."
            class="w-full bg-navy-900 border border-brand-500/25 rounded-xl pl-9 pr-3 py-2 text-white placeholder-teal-300/40 text-xs focus:outline-none focus:border-brand-400"
          />
        </div>

        <!-- Status Filter -->
        <div class="flex items-center space-x-1 bg-navy-900 p-1 rounded-xl border border-brand-500/20 shrink-0">
          <button 
            type="button" 
            on:click={() => statusFilter = "ALL"}
            class="px-2.5 py-1 rounded-lg font-bold transition {statusFilter === 'ALL' ? 'bg-brand-500 text-navy-950 font-black' : 'text-teal-200/70'}"
          >
            Semua
          </button>
          <button 
            type="button" 
            on:click={() => statusFilter = "SUSPENDED"}
            class="px-2.5 py-1 rounded-lg font-bold transition {statusFilter === 'SUSPENDED' ? 'bg-rose-500 text-white font-black' : 'text-teal-200/70'}"
          >
            🚫 Terkena Sanksi
          </button>
          <button 
            type="button" 
            on:click={() => statusFilter = "ACTIVE"}
            class="px-2.5 py-1 rounded-lg font-bold transition {statusFilter === 'ACTIVE' ? 'bg-emerald-500 text-navy-950 font-black' : 'text-teal-200/70'}"
          >
            ✓ Siap Tanding
          </button>
        </div>
      </div>

      <!-- Competition Filter -->
      <div class="flex items-center space-x-2 shrink-0">
        <span class="text-teal-300/80 font-bold flex items-center space-x-1.5">
          <span>🏆</span>
          <span>Kompetisi:</span>
        </span>
        <select 
          bind:value={selectedCompetitionFilter}
          class="bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-1.5 text-brand-300 font-bold focus:outline-none focus:border-brand-400 max-w-[260px] truncate"
        >
          <option value="ALL">🏆 Semua Kompetisi / Liga</option>
          {#each competitionOptions as comp}
            <option value={comp.title}>
              {comp.title} {comp.ageCategory ? `(${comp.ageCategory})` : ''}
            </option>
          {/each}
        </select>
      </div>
    </div>

    <!-- Main Table -->
    <div class="glass-panel rounded-2xl border border-brand-500/20 overflow-hidden shadow-xl">
      <div class="px-6 py-4 bg-navy-900/80 border-b border-brand-500/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <h3 class="text-sm font-bold text-white font-heading flex items-center space-x-2">
            <span>Daftar Akumulasi Kartu & Disiplin Pemain</span>
            <span class="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 text-[10px] font-bold border border-emerald-500/20">
              Live Data Terpadu
            </span>
          </h3>
          <p class="text-[11px] text-teal-200/60 mt-0.5">
            Sistem otomatis memberlakukan sanksi jika akumulasi mencapai 2 kartu kuning atau 1 kartu merah
          </p>
        </div>
        <span class="text-xs text-teal-200/70 font-mono">Menampilkan: {filteredRecords.length} Pemain</span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-teal-100">
          <thead class="bg-navy-950/80 text-[11px] uppercase tracking-wider text-brand-300 font-bold border-b border-brand-500/15">
            <tr>
              <th class="py-3.5 px-4">Pemain</th>
              <th class="py-3.5 px-4">Klub / Tim</th>
              <th class="py-3.5 px-4 text-center">Kompetisi & KU</th>
              <th class="py-3.5 px-4 text-center">Kartu Kuning</th>
              <th class="py-3.5 px-4 text-center">Kartu Merah</th>
              <th class="py-3.5 px-4">Pelanggaran Terakhir / Riwayat</th>
              <th class="py-3.5 px-4 text-center">Status Laga</th>
              <th class="py-3.5 px-4 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-brand-500/10 font-medium">
            {#each filteredRecords as r}
              <tr class="hover:bg-brand-500/5 transition {r.status === 'SUSPENDED' ? 'bg-rose-950/15' : ''}">
                <td class="py-3 px-4 font-bold text-white flex items-center space-x-2.5">
                  <span class="w-6 h-6 rounded-md bg-navy-800 text-brand-300 font-mono font-black flex items-center justify-center text-[10px] border border-brand-500/20">
                    #{r.jerseyNumber}
                  </span>
                  <div>
                    <div class="font-bold">{r.playerName}</div>
                    {#if r.status === 'SUSPENDED'}
                      <div class="text-[10px] text-rose-300 font-normal">{r.banReason}</div>
                    {/if}
                  </div>
                </td>
                <td class="py-3 px-4 text-teal-200">{r.teamName}</td>
                <td class="py-3 px-4 text-center">
                  <div class="flex flex-col items-center gap-1">
                    <span class="px-2 py-0.5 rounded-md bg-navy-900 text-brand-300 text-[10px] font-bold border border-brand-500/20 max-w-[140px] truncate" title={r.primaryCompetition || r.competitionTitles[0] || 'Liga AAFI 2026'}>
                      {r.primaryCompetition || r.competitionTitles[0] || 'Liga AAFI 2026'}
                    </span>
                    {#if r.ageCategory}
                      <span class="px-1.5 py-0.2 rounded text-[9px] font-bold bg-teal-500/10 text-teal-300 border border-teal-500/20">
                        {r.ageCategory}
                      </span>
                    {/if}
                  </div>
                </td>
                <td class="py-3 px-4 text-center">
                  <span class="inline-flex items-center space-x-1.5 font-bold text-amber-300 bg-amber-400/10 px-2.5 py-0.5 rounded-full border border-amber-400/20">
                    <span class="w-2.5 h-3.5 bg-amber-400 rounded-sm"></span>
                    <span>{r.yellowCards}</span>
                  </span>
                </td>
                <td class="py-3 px-4 text-center">
                  <span class="inline-flex items-center space-x-1.5 font-bold text-rose-300 bg-rose-500/10 px-2.5 py-0.5 rounded-full border border-rose-500/20">
                    <span class="w-2.5 h-3.5 bg-rose-500 rounded-sm"></span>
                    <span>{r.redCards}</span>
                  </span>
                </td>
                <td class="py-3 px-4 text-xs text-teal-200/80">
                  <div class="font-medium text-white">{r.lastFoulMatch}</div>
                  {#if r.foulEvents.length > 1}
                    <div class="text-[10px] text-teal-300/50 mt-0.5">
                      Total {r.foulEvents.length} kali terdata di laporan pertandingan
                    </div>
                  {/if}
                </td>
                <td class="py-3 px-4 text-center">
                  {#if r.status === 'SUSPENDED'}
                    <div class="flex flex-col items-center">
                      <span class="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-black border border-rose-500/40 animate-pulse">
                        🚫 Sanksi Larangan
                      </span>
                      <span class="text-[9px] text-rose-300/70 font-mono mt-0.5">
                        {r.banMatch}
                      </span>
                    </div>
                  {:else}
                    <span class="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                      ✓ Siap Tanding
                    </span>
                  {/if}
                </td>
                <td class="py-3 px-4 text-center">
                  <button 
                    on:click={() => handleDeleteCard(r)}
                    title="Cabut / Reset Catatan Kartu"
                    class="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition text-xs"
                  >
                    🗑️
                  </button>
                </td>
              </tr>
            {/each}
            {#if filteredRecords.length === 0}
              <tr>
                <td colspan="8" class="py-8 text-center text-teal-200/50 italic">
                  Tidak ada catatan pelanggaran disiplin yang cocok dengan filter pencarian.
                </td>
              </tr>
            {/if}
          </tbody>
        </table>
      </div>
    </div>
  {/if}

  <!-- TAB 2: SANKSI LARANGAN BERTANDING (BANS) -->
  {#if activeTab === "BANS"}
    <div class="space-y-4">
      <div class="p-4 rounded-2xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-200 flex items-start space-x-3">
        <span class="text-xl">⚖️</span>
        <div>
          <strong class="text-white block">Regulasi Sanksi Disiplin AAFI (Daftar Suspensi Resmi)</strong>
          <p class="text-rose-200/80 mt-0.5 leading-relaxed">
            Pemain pada daftar di bawah ini <strong>wajib diblokir (ineligible)</strong> dari pengisian DSP (Daftar Susunan Pemain) pada laga yang tertera. Manajer tim tidak dapat mendaftarkan atlet berstatus sanksi aktif.
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        {#each aggregatedRecords.filter(r => r.status === 'SUSPENDED') as ban}
          <div class="glass-panel p-6 rounded-2xl border border-rose-500/30 bg-rose-950/20 space-y-4 shadow-xl relative overflow-hidden">
            <div class="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-2xl pointer-events-none"></div>

            <div class="flex items-center justify-between">
              <span class="px-3 py-1 rounded-full bg-rose-500/25 text-rose-300 text-xs font-black border border-rose-500/40 flex items-center space-x-1.5">
                <span>🚫 SK DISIPLIN RESMI</span>
              </span>
              <span class="text-[11px] font-mono text-rose-300/70">REF: SK-DIS/2026/AAFI</span>
            </div>

            <div class="space-y-1">
              <div class="flex items-center space-x-2">
                <span class="w-7 h-7 rounded-lg bg-navy-950 border border-rose-500/40 text-rose-300 font-mono font-black flex items-center justify-center text-xs">
                  #{ban.jerseyNumber}
                </span>
                <h3 class="text-lg font-black text-white font-heading">{ban.playerName}</h3>
              </div>
              <p class="text-xs text-teal-200/80 pl-9">{ban.teamName} • Divisi Usia: {ban.ageCategory || 'U16'}</p>
            </div>

            <div class="bg-navy-950/80 p-3.5 rounded-xl border border-rose-500/25 space-y-2 text-xs">
              <div class="flex justify-between">
                <span class="text-teal-200/60">Alasan Hukuman:</span>
                <span class="font-bold text-rose-300 text-right">{ban.banReason}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-teal-200/60">Laga Pelanggaran:</span>
                <span class="font-medium text-white text-right">{ban.lastFoulMatch}</span>
              </div>
              <div class="flex justify-between pt-1 border-t border-rose-500/20">
                <span class="text-teal-200/60 font-bold">Dilarang Bermain Pada:</span>
                <span class="font-black text-amber-300 font-mono text-right">{ban.banMatch}</span>
              </div>
            </div>

            <!-- Detailed foul history list -->
            {#if ban.foulEvents.length > 0}
              <div class="space-y-1 text-[11px]">
                <span class="text-teal-300/60 font-bold uppercase tracking-wider text-[10px]">Rincian Kartu:</span>
                <div class="space-y-1 max-h-24 overflow-y-auto custom-scrollbar">
                  {#each ban.foulEvents as fe}
                    <div class="flex items-center justify-between p-1.5 rounded-lg bg-navy-900/60 text-teal-200/80 text-[10px]">
                      <span class="flex items-center space-x-1">
                        <span>{fe.cardType === 'YELLOW' ? '🟨' : '🟥'}</span>
                        <span>{fe.matchTitle}</span>
                      </span>
                      <span class="font-mono text-teal-300">Menit {fe.minute}'</span>
                    </div>
                  {/each}
                </div>
              </div>
            {/if}

            <div class="flex items-center justify-between pt-2 border-t border-brand-500/15">
              <p class="text-[11px] text-teal-200/50 leading-relaxed italic">
                *Sistem otomatis mengunci pemain dari DSP.
              </p>
              <button 
                on:click={() => handleDeleteCard(ban)}
                class="px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 text-xs font-bold transition flex items-center space-x-1"
              >
                <span>Cabut Sanksi</span>
              </button>
            </div>
          </div>
        {/each}

        {#if aggregatedRecords.filter(r => r.status === 'SUSPENDED').length === 0}
          <div class="col-span-2 p-12 text-center glass-panel rounded-2xl border border-brand-500/20 text-teal-200/60">
            <span class="text-3xl block mb-2">🎉</span>
            <strong class="text-white block text-sm">Tidak Ada Pemain Terkena Sanksi Larangan</strong>
            <p class="text-xs mt-1">Seluruh pemain saat ini dalam status aktif dan berhak diturunkan dalam pertandingan resmi.</p>
          </div>
        {/if}
      </div>
    </div>
  {/if}

  <!-- TAB 3: CONNECTED FORM INPUT KARTU WASIT -->
  {#if activeTab === "INPUT"}
    <div class="glass-panel p-6 sm:p-8 rounded-2xl border border-brand-500/25 max-w-2xl mx-auto space-y-6 shadow-2xl relative">
      <div class="border-b border-brand-500/15 pb-4">
        <span class="px-2.5 py-0.5 rounded-full bg-teal-400/15 text-teal-300 text-[10px] font-bold border border-teal-400/30 uppercase tracking-wider">
          Form Terintegrasi Laga & DSP
        </span>
        <h3 class="text-lg font-bold text-white font-heading mt-1">Input Pencatatan Kartu Wasit Resmi</h3>
        <p class="text-xs text-teal-200/60">Kartu yang dicatat akan langsung terhubung ke match report, operator live timer, dan kalkulasi akumulasi turnamen</p>
      </div>

      <div class="space-y-4 text-xs">
        <!-- 1. Pilih Pertandingan -->
        <div>
          <label class="block text-teal-200/90 mb-1.5 font-bold">1. Pilih Pertandingan Resmi</label>
          <select 
            bind:value={selectedMatchId}
            class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white font-medium focus:outline-none focus:border-brand-400"
          >
            {#each $matchesStore as match}
              <option value={match.id}>
                [{match.ageCategory}] {match.homeTeam.name} vs {match.awayTeam.name} — {match.matchDate.split(' ')[0]} ({match.competitionTitle || 'Liga AAFI'})
              </option>
            {/each}
          </select>
        </div>

        {#if currentSelectedMatch}
          <!-- 2. Pilih Tim -->
          <div>
            <label class="block text-teal-200/90 mb-1.5 font-bold">2. Pilih Tim Pelanggar</label>
            <div class="grid grid-cols-2 gap-3">
              <button 
                type="button"
                on:click={() => selectedTeamSide = "home"}
                class="p-3 rounded-xl border text-left transition flex items-center justify-between {selectedTeamSide === 'home' ? 'bg-brand-500/20 border-brand-400 text-white font-bold' : 'bg-navy-950 border-brand-500/20 text-teal-200/70 hover:border-brand-500/40'}"
              >
                <div>
                  <span class="text-[10px] text-teal-300/60 block uppercase">Tim Tuan Rumah</span>
                  <span>{currentSelectedMatch.homeTeam.name}</span>
                </div>
                {#if selectedTeamSide === 'home'}<span>✓</span>{/if}
              </button>
              
              <button 
                type="button"
                on:click={() => selectedTeamSide = "away"}
                class="p-3 rounded-xl border text-left transition flex items-center justify-between {selectedTeamSide === 'away' ? 'bg-brand-500/20 border-brand-400 text-white font-bold' : 'bg-navy-950 border-brand-500/20 text-teal-200/70 hover:border-brand-500/40'}"
              >
                <div>
                  <span class="text-[10px] text-teal-300/60 block uppercase">Tim Tamu</span>
                  <span>{currentSelectedMatch.awayTeam.name}</span>
                </div>
                {#if selectedTeamSide === 'away'}<span>✓</span>{/if}
              </button>
            </div>
          </div>

          <!-- 3. Pilih Pemain dari Roster / DSP -->
          <div>
            <label class="block text-teal-200/90 mb-1.5 font-bold">3. Pilih Pemain Penerima Kartu</label>
            <select 
              bind:value={selectedPlayerIdInput}
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white font-medium focus:outline-none focus:border-brand-400"
            >
              {#each availablePlayersForInput as ply}
                <option value={ply.id}>
                  #{ply.jerseyNumber} {ply.fullName} ({ply.position || 'Pemain'})
                </option>
              {/each}
            </select>
          </div>
        {/if}

        <!-- 4. Jenis Kartu & Menit -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-teal-200/90 mb-1.5 font-bold">4. Jenis Kartu</label>
            <select 
              bind:value={selectedCardType}
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white font-bold focus:outline-none focus:border-brand-400"
            >
              <option value="YELLOW">🟨 Kartu Kuning (Peringatan)</option>
              <option value="RED">🟥 Kartu Merah Langsung (Pengusiran)</option>
            </select>
          </div>

          <div>
            <label class="block text-teal-200/90 mb-1.5 font-bold">5. Menit Pelanggaran</label>
            <input 
              type="number" 
              min="1" 
              max="50"
              bind:value={minuteFoul}
              placeholder="Contoh: 24"
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-400 font-mono"
            />
          </div>
        </div>

        <!-- 6. Keterangan / Deskripsi Pelanggaran -->
        <div>
          <label class="block text-teal-200/90 mb-1.5 font-bold">6. Alasan Pelanggaran Wasit</label>
          <select 
            bind:value={presetFoulReason}
            class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-400 mb-2"
          >
            <option value="Tackle terlambat dari belakang (Reckless)">Tackle terlambat dari belakang (Reckless)</option>
            <option value="Menarik kaos lawan saat serangan balik (Tactical Foul)">Menarik kaos lawan saat serangan balik (Tactical Foul)</option>
            <option value="Menghalangi peluang gol bersih lawan (DOGSO)">Menghalangi peluang gol bersih lawan (DOGSO)</option>
            <option value="Protes keras / bahasa kasar terhadap wasit">Protes keras / bahasa kasar terhadap wasit</option>
            <option value="Perilaku tidak sportif / membuang bola">Perilaku tidak sportif / membuang bola</option>
            <option value="Handball disengaja">Handball disengaja</option>
          </select>

          <input 
            type="text" 
            bind:value={customFoulReason}
            placeholder="Atau tulis catatan pelanggaran spesifik tambahan..."
            class="w-full bg-navy-950/60 border border-brand-500/20 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-brand-400 text-xs placeholder-teal-300/30"
          />
        </div>

        <!-- Submit Button -->
        <button 
          on:click={handleAddCard}
          class="w-full py-3.5 bg-gradient-to-r from-brand-500 via-teal-400 to-emerald-400 hover:from-brand-400 hover:to-emerald-300 text-navy-950 font-black rounded-xl text-xs shadow-lg shadow-brand-500/30 transition transform hover:-translate-y-0.5 flex items-center justify-center space-x-2"
        >
          <span>⚡</span>
          <span>Simpan Laporan Kartu & Sinkronkan ke Turnamen</span>
        </button>
      </div>
    </div>
  {/if}
</div>

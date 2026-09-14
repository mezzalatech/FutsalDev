<script lang="ts">
  import { competitionsStore, teamsStore, matchesStore } from "$lib/stores/futsal";
  import type { Competition, Match, Team } from "$lib/types";

  export let onClose: () => void = () => {};
  export let onGenerated: () => void = () => {};

  let selectedCompId = ($competitionsStore && $competitionsStore[0]?.id) || "";
  $: selectedComp = $competitionsStore.find(c => c.id === selectedCompId) || $competitionsStore[0] || null;

  // Registered teams for selected competition
  $: allTeams = $teamsStore || [];
  $: compCategory = selectedComp?.ageCategory || "U16";
  
  // Available teams filtered by category or registered in competition
  $: availableTeams = allTeams.filter(t => {
    if (!compCategory || compCategory === "ALL") return true;
    return !t.ageCategory || t.ageCategory === compCategory || t.ageCategory === "ALL";
  });

  // Selected teams for the bracket
  let selectedTeamIds: string[] = [];

  // Initialize selected teams when competition changes
  $: if (selectedComp) {
    const teamsInComp = selectedComp.registeredTeams || [];
    if (teamsInComp.length > 0) {
      selectedTeamIds = [...teamsInComp];
    } else {
      selectedTeamIds = availableTeams.slice(0, 5).map(t => t.id);
    }
  }

  function toggleTeam(teamId: string) {
    if (selectedTeamIds.includes(teamId)) {
      selectedTeamIds = selectedTeamIds.filter(id => id !== teamId);
    } else {
      selectedTeamIds = [...selectedTeamIds, teamId];
    }
  }

  function selectAllTeams() {
    selectedTeamIds = availableTeams.map(t => t.id);
  }

  function clearAllTeams() {
    selectedTeamIds = [];
  }

  // Bracket structure computation
  $: teamCount = selectedTeamIds.length;
  $: selectedTeamsList = selectedTeamIds.map(id => allTeams.find(t => t.id === id)).filter(Boolean) as Team[];

  // Calculation for BYE system
  // 5 Teams: 2 Qualification matches (4 teams) + 1 BYE team directly to Semifinal
  // 6 Teams: 2 Qualification matches (4 teams) + 2 BYE teams directly to Semifinal
  // 7 Teams: 3 Qualification matches (6 teams) + 1 BYE team directly to Semifinal
  // 8 Teams: 4 Quarterfinals (8 teams) -> 2 Semifinals -> Final
  $: bracketPlan = computeBracketPlan(selectedTeamsList);

  interface BracketMatchPreview {
    stage: string;
    label: string;
    homeTeamName: string;
    homeLogo?: string;
    awayTeamName: string;
    awayLogo?: string;
    isBye?: boolean;
    note: string;
  }

  function computeBracketPlan(teams: Team[]) {
    const count = teams.length;
    const previews: { qualification: BracketMatchPreview[]; semifinals: BracketMatchPreview[]; final: BracketMatchPreview } = {
      qualification: [],
      semifinals: [],
      final: { stage: "Grand Final", label: "Partai Final", homeTeamName: "Pemenang SF #1", awayTeamName: "Pemenang SF #2", note: "Perebutan Juara 1 & 2" }
    };

    if (count < 3) {
      return { count, valid: false, message: "Minimal 3 tim untuk membuat bagan sistem gugur.", previews };
    }

    if (count === 5) {
      // 5 Teams Format:
      // Match 1: Team 1 vs Team 2
      // Match 2: Team 3 vs Team 4
      // Team 5: BYE (Lolos Otomatis ke Semifinal)
      // SF 1: Pemenang Match 1 vs Team 5 (BYE)
      // SF 2: Pemenang Match 2 vs Slot Lanjutan
      previews.qualification = [
        {
          stage: "Babak Kualifikasi / 8 Besar",
          label: "Partai #1 (Kualifikasi)",
          homeTeamName: teams[0]?.name || "Tim 1",
          homeLogo: teams[0]?.logoUrl,
          awayTeamName: teams[1]?.name || "Tim 2",
          awayLogo: teams[1]?.logoUrl,
          note: "Pemenang melaju ke Semifinal 1 menghadapi Tim BYE"
        },
        {
          stage: "Babak Kualifikasi / 8 Besar",
          label: "Partai #2 (Kualifikasi)",
          homeTeamName: teams[2]?.name || "Tim 3",
          homeLogo: teams[2]?.logoUrl,
          awayTeamName: teams[3]?.name || "Tim 4",
          awayLogo: teams[3]?.logoUrl,
          note: "Pemenang melaju ke Babak Semifinal / Final"
        }
      ];

      previews.semifinals = [
        {
          stage: "Semifinal",
          label: "Semifinal #1",
          homeTeamName: "Pemenang Partai #1",
          awayTeamName: teams[4]?.name ? `${teams[4].name} (BYE)` : "Tim 5 (BYE)",
          awayLogo: teams[4]?.logoUrl,
          isBye: true,
          note: `Tim ${teams[4]?.name || '5'} lolos otomatis (BYE) langsung ke Semifinal`
        },
        {
          stage: "Semifinal",
          label: "Semifinal #2",
          homeTeamName: "Pemenang Partai #2",
          awayTeamName: "Pemenang Playoff / Bagan B",
          note: "Pemenang melaju ke Grand Final"
        }
      ];

      return { count, valid: true, message: "Format 5 Tim terdeteksi: 2 Pertandingan Babak Kualifikasi + 1 Tim BYE (Lolos Otomatis ke Semifinal).", previews };
    }

    if (count === 6) {
      previews.qualification = [
        {
          stage: "Babak Kualifikasi / 8 Besar",
          label: "Partai #1 (Kualifikasi)",
          homeTeamName: teams[0]?.name || "Tim 1",
          homeLogo: teams[0]?.logoUrl,
          awayTeamName: teams[1]?.name || "Tim 2",
          awayLogo: teams[1]?.logoUrl,
          note: "Pemenang melaju ke Semifinal 1"
        },
        {
          stage: "Babak Kualifikasi / 8 Besar",
          label: "Partai #2 (Kualifikasi)",
          homeTeamName: teams[2]?.name || "Tim 3",
          homeLogo: teams[2]?.logoUrl,
          awayTeamName: teams[3]?.name || "Tim 4",
          awayLogo: teams[3]?.logoUrl,
          note: "Pemenang melaju ke Semifinal 2"
        }
      ];

      previews.semifinals = [
        {
          stage: "Semifinal",
          label: "Semifinal #1",
          homeTeamName: "Pemenang Partai #1",
          awayTeamName: `${teams[4]?.name || 'Tim 5'} (BYE)`,
          awayLogo: teams[4]?.logoUrl,
          isBye: true,
          note: `${teams[4]?.name || 'Tim 5'} Lolos Otomatis (BYE)`
        },
        {
          stage: "Semifinal",
          label: "Semifinal #2",
          homeTeamName: "Pemenang Partai #2",
          awayTeamName: `${teams[5]?.name || 'Tim 6'} (BYE)`,
          awayLogo: teams[5]?.logoUrl,
          isBye: true,
          note: `${teams[5]?.name || 'Tim 6'} Lolos Otomatis (BYE)`
        }
      ];

      return { count, valid: true, message: "Format 6 Tim: 2 Laga Kualifikasi + 2 Tim Unggulan BYE di Semifinal.", previews };
    }

    if (count === 4) {
      previews.semifinals = [
        {
          stage: "Semifinal",
          label: "Semifinal #1",
          homeTeamName: teams[0]?.name || "Tim 1",
          homeLogo: teams[0]?.logoUrl,
          awayTeamName: teams[1]?.name || "Tim 2",
          awayLogo: teams[1]?.logoUrl,
          note: "Pemenang melaju ke Grand Final"
        },
        {
          stage: "Semifinal",
          label: "Semifinal #2",
          homeTeamName: teams[2]?.name || "Tim 3",
          homeLogo: teams[2]?.logoUrl,
          awayTeamName: teams[3]?.name || "Tim 4",
          awayLogo: teams[3]?.logoUrl,
          note: "Pemenang melaju ke Grand Final"
        }
      ];
      return { count, valid: true, message: "Format 4 Tim: Langsung babak Semifinal (2 Laga) dilanjutkan Grand Final.", previews };
    }

    // Default arbitrary N teams
    const qualMatchesCount = Math.floor(count / 2);
    for (let i = 0; i < qualMatchesCount; i++) {
      previews.qualification.push({
        stage: "Perempat Final (8 Besar)",
        label: `Partai #${i + 1}`,
        homeTeamName: teams[i * 2]?.name || `Tim ${i * 2 + 1}`,
        homeLogo: teams[i * 2]?.logoUrl,
        awayTeamName: teams[i * 2 + 1]?.name || `Tim ${i * 2 + 2}`,
        awayLogo: teams[i * 2 + 1]?.logoUrl,
        note: `Pemenang melaju ke babak berikutnya`
      });
    }

    previews.semifinals = [
      {
        stage: "Semifinal",
        label: "Semifinal #1",
        homeTeamName: "Pemenang Partai #1",
        awayTeamName: "Pemenang Partai #2",
        note: "Pemenang ke Grand Final"
      },
      {
        stage: "Semifinal",
        label: "Semifinal #2",
        homeTeamName: "Pemenang Partai #3",
        awayTeamName: count % 2 !== 0 && teams[count - 1] ? `${teams[count - 1].name} (BYE)` : "Pemenang Partai #4",
        isBye: count % 2 !== 0,
        note: count % 2 !== 0 ? `Tim ${teams[count - 1]?.name} Lolos Otomatis (BYE)` : "Pemenang ke Grand Final"
      }
    ];

    return { count, valid: true, message: `Bagan sistem gugur untuk ${count} tim dengan alur otomatis.`, previews };
  }

  // Generation state
  let isGenerating = false;
  let startDate = new Date().toISOString().split("T")[0];
  let defaultVenue = selectedComp?.venue || "GOR Sadurengas - Lapangan 1";

  async function handleGenerate() {
    if (!selectedComp || selectedTeamIds.length < 3) return;
    isGenerating = true;

    try {
      const teams = selectedTeamsList;
      const count = teams.length;
      const newMatches: Match[] = [];
      const compTitle = selectedComp.title;
      const compId = selectedComp.id;
      const ageCat = (selectedComp.ageCategory as Match["ageCategory"]) || "U16";

      // 1. If 5 teams
      if (count === 5) {
        // Partai 1
        newMatches.push({
          id: `match-gen-${Date.now()}-1`,
          competitionId: compId,
          competitionTitle: compTitle,
          ageCategory: ageCat,
          homeTeam: teams[0],
          awayTeam: teams[1],
          homeScore: 0,
          awayScore: 0,
          matchDate: `${startDate} 08:30`,
          venue: defaultVenue,
          status: "SCHEDULED",
          stage: "Perempat Final (8 Besar)",
          groupName: "Babak Kualifikasi (Partai #1)",
          currentMinute: 0,
          events: []
        });

        // Partai 2
        newMatches.push({
          id: `match-gen-${Date.now()}-2`,
          competitionId: compId,
          competitionTitle: compTitle,
          ageCategory: ageCat,
          homeTeam: teams[2],
          awayTeam: teams[3],
          homeScore: 0,
          awayScore: 0,
          matchDate: `${startDate} 09:30`,
          venue: defaultVenue,
          status: "SCHEDULED",
          stage: "Perempat Final (8 Besar)",
          groupName: "Babak Kualifikasi (Partai #2)",
          currentMinute: 0,
          events: []
        });

        // Semifinal 1 (Winner Match 1 vs Team 5 who has BYE)
        newMatches.push({
          id: `match-gen-${Date.now()}-sf1`,
          competitionId: compId,
          competitionTitle: compTitle,
          ageCategory: ageCat,
          homeTeam: { id: "tbd-w1", name: "Pemenang Partai #1", logoUrl: "" } as Team,
          awayTeam: teams[4], // The BYE Team
          homeScore: 0,
          awayScore: 0,
          matchDate: `${startDate} 13:30`,
          venue: defaultVenue,
          status: "SCHEDULED",
          stage: "Semifinal",
          groupName: "Semifinal #1 (vs BYE)",
          currentMinute: 0,
          events: []
        });

        // Semifinal 2 / Final Qualifier
        newMatches.push({
          id: `match-gen-${Date.now()}-sf2`,
          competitionId: compId,
          competitionTitle: compTitle,
          ageCategory: ageCat,
          homeTeam: { id: "tbd-w2", name: "Pemenang Partai #2", logoUrl: "" } as Team,
          awayTeam: { id: "tbd-runnerup", name: "Pemenang Playoff / Lolos Otomatis", logoUrl: "" } as Team,
          homeScore: 0,
          awayScore: 0,
          matchDate: `${startDate} 14:30`,
          venue: defaultVenue,
          status: "SCHEDULED",
          stage: "Semifinal",
          groupName: "Semifinal #2",
          currentMinute: 0,
          events: []
        });

        // Grand Final
        newMatches.push({
          id: `match-gen-${Date.now()}-final`,
          competitionId: compId,
          competitionTitle: compTitle,
          ageCategory: ageCat,
          homeTeam: { id: "tbd-f1", name: "Pemenang Semifinal #1", logoUrl: "" } as Team,
          awayTeam: { id: "tbd-f2", name: "Pemenang Semifinal #2", logoUrl: "" } as Team,
          homeScore: 0,
          awayScore: 0,
          matchDate: `${startDate} 16:30`,
          venue: defaultVenue,
          status: "SCHEDULED",
          stage: "Grand Final",
          groupName: "Grand Final",
          currentMinute: 0,
          events: []
        });
      } else if (count === 4) {
        // 4 Teams Format
        newMatches.push({
          id: `match-gen-${Date.now()}-sf1`,
          competitionId: compId,
          competitionTitle: compTitle,
          ageCategory: ageCat,
          homeTeam: teams[0],
          awayTeam: teams[1],
          homeScore: 0,
          awayScore: 0,
          matchDate: `${startDate} 09:00`,
          venue: defaultVenue,
          status: "SCHEDULED",
          stage: "Semifinal",
          groupName: "Semifinal #1",
          currentMinute: 0,
          events: []
        });

        newMatches.push({
          id: `match-gen-${Date.now()}-sf2`,
          competitionId: compId,
          competitionTitle: compTitle,
          ageCategory: ageCat,
          homeTeam: teams[2],
          awayTeam: teams[3],
          homeScore: 0,
          awayScore: 0,
          matchDate: `${startDate} 10:30`,
          venue: defaultVenue,
          status: "SCHEDULED",
          stage: "Semifinal",
          groupName: "Semifinal #2",
          currentMinute: 0,
          events: []
        });

        newMatches.push({
          id: `match-gen-${Date.now()}-final`,
          competitionId: compId,
          competitionTitle: compTitle,
          ageCategory: ageCat,
          homeTeam: { id: "tbd-f1", name: "Pemenang Semifinal #1", logoUrl: "" } as Team,
          awayTeam: { id: "tbd-f2", name: "Pemenang Semifinal #2", logoUrl: "" } as Team,
          homeScore: 0,
          awayScore: 0,
          matchDate: `${startDate} 15:30`,
          venue: defaultVenue,
          status: "SCHEDULED",
          stage: "Grand Final",
          groupName: "Grand Final",
          currentMinute: 0,
          events: []
        });
      } else {
        // Generic N teams
        const qualMatches = Math.floor(count / 2);
        for (let i = 0; i < qualMatches; i++) {
          newMatches.push({
            id: `match-gen-${Date.now()}-${i + 1}`,
            competitionId: compId,
            competitionTitle: compTitle,
            ageCategory: ageCat,
            homeTeam: teams[i * 2],
            awayTeam: teams[i * 2 + 1],
            homeScore: 0,
            awayScore: 0,
            matchDate: `${startDate} ${String(8 + i).padStart(2, "0")}:30`,
            venue: defaultVenue,
            status: "SCHEDULED",
            stage: "Perempat Final (8 Besar)",
            groupName: `Partai #${i + 1}`,
            currentMinute: 0,
            events: []
          });
        }

        // Semifinals
        newMatches.push({
          id: `match-gen-${Date.now()}-sf1`,
          competitionId: compId,
          competitionTitle: compTitle,
          ageCategory: ageCat,
          homeTeam: { id: "tbd-w1", name: "Pemenang Partai #1", logoUrl: "" } as Team,
          awayTeam: { id: "tbd-w2", name: "Pemenang Partai #2", logoUrl: "" } as Team,
          homeScore: 0,
          awayScore: 0,
          matchDate: `${startDate} 14:00`,
          venue: defaultVenue,
          status: "SCHEDULED",
          stage: "Semifinal",
          groupName: "Semifinal #1",
          currentMinute: 0,
          events: []
        });

        newMatches.push({
          id: `match-gen-${Date.now()}-sf2`,
          competitionId: compId,
          competitionTitle: compTitle,
          ageCategory: ageCat,
          homeTeam: { id: "tbd-w3", name: "Pemenang Partai #3", logoUrl: "" } as Team,
          awayTeam: count % 2 !== 0 && teams[count - 1] ? teams[count - 1] : ({ id: "tbd-w4", name: "Pemenang Partai #4", logoUrl: "" } as Team),
          homeScore: 0,
          awayScore: 0,
          matchDate: `${startDate} 15:00`,
          venue: defaultVenue,
          status: "SCHEDULED",
          stage: "Semifinal",
          groupName: count % 2 !== 0 ? "Semifinal #2 (vs BYE)" : "Semifinal #2",
          currentMinute: 0,
          events: []
        });

        // Final
        newMatches.push({
          id: `match-gen-${Date.now()}-final`,
          competitionId: compId,
          competitionTitle: compTitle,
          ageCategory: ageCat,
          homeTeam: { id: "tbd-f1", name: "Pemenang Semifinal #1", logoUrl: "" } as Team,
          awayTeam: { id: "tbd-f2", name: "Pemenang Semifinal #2", logoUrl: "" } as Team,
          homeScore: 0,
          awayScore: 0,
          matchDate: `${startDate} 17:00`,
          venue: defaultVenue,
          status: "SCHEDULED",
          stage: "Grand Final",
          groupName: "Grand Final",
          currentMinute: 0,
          events: []
        });
      }

      // Save each match to store
      for (const m of newMatches) {
        await matchesStore.addMatch(m);
      }

      // Update competition registeredTeams
      if (selectedComp) {
        await competitionsStore.updateCompetition(selectedComp.id, {
          ...selectedComp,
          registeredTeams: selectedTeamIds,
          format: "KNOCKOUT"
        });
      }

      onGenerated();
      onClose();
    } catch (err) {
      console.error("Gagal generate bagan:", err);
      alert("Terjadi kesalahan saat membuat bagan.");
    } finally {
      isGenerating = false;
    }
  }
</script>

<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-md overflow-y-auto">
  <div class="glass-panel p-6 sm:p-8 rounded-3xl border border-brand-500/30 w-full max-w-4xl shadow-2xl space-y-6 max-h-[92vh] flex flex-col my-auto">
    
    <!-- Modal Header -->
    <div class="flex items-center justify-between pb-4 border-b border-brand-500/20">
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-frost-400 flex items-center justify-center text-xl shadow-lg shadow-brand-500/25 text-white">
          🎯
        </div>
        <div>
          <h3 class="text-lg font-bold text-white font-heading">
            Generator Bagan Turnamen & Sistem BYE
          </h3>
          <p class="text-xs text-brand-300/80">
            Pembuat bagan otomatis untuk tim ganjil (5, 6, 7 tim) atau genap (4, 8, 16 tim)
          </p>
        </div>
      </div>
      <button 
        on:click={onClose}
        class="w-8 h-8 rounded-xl bg-navy-900 border border-brand-500/20 text-brand-300 hover:text-white flex items-center justify-center text-sm"
      >
        ✕
      </button>
    </div>

    <!-- Modal Body -->
    <div class="space-y-6 overflow-y-auto custom-scrollbar flex-1 pr-1">
      
      <!-- Step 1: Select Competition & Config -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        <div>
          <label class="block text-xs font-bold text-brand-300 mb-1.5 uppercase tracking-wider">
            Kompetisi Target
          </label>
          <select 
            bind:value={selectedCompId}
            class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-400 cursor-pointer"
          >
            {#each $competitionsStore as comp}
              <option value={comp.id}>{comp.title} ({comp.ageCategory})</option>
            {/each}
          </select>
        </div>

        <div>
          <label class="block text-xs font-bold text-brand-300 mb-1.5 uppercase tracking-wider">
            Tanggal Pertandingan
          </label>
          <input 
            type="date" 
            bind:value={startDate}
            class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-400"
          />
        </div>

        <div>
          <label class="block text-xs font-bold text-brand-300 mb-1.5 uppercase tracking-wider">
            Venue / Lapangan
          </label>
          <input 
            type="text" 
            bind:value={defaultVenue}
            placeholder="e.g. GOR Sadurengas - Lapangan 1"
            class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-400"
          />
        </div>

      </div>

      <!-- Step 2: Select Participating Teams -->
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <div>
            <span class="text-xs font-bold text-brand-300 uppercase tracking-wider block">
              Pilih Tim Peserta ({selectedTeamIds.length} Tim Terpilih)
            </span>
            <span class="text-[11px] text-teal-200/60">
              Urutan tim akan menentukan bagan awal dan slot BYE (Tim ke-5 otomatis mendapat BYE ke Semifinal)
            </span>
          </div>
          <div class="flex space-x-2">
            <button 
              type="button" 
              on:click={selectAllTeams}
              class="px-2.5 py-1 rounded-lg bg-navy-900 border border-brand-500/30 text-[11px] text-brand-300 hover:text-white"
            >
              Pilih Semua
            </button>
            <button 
              type="button" 
              on:click={clearAllTeams}
              class="px-2.5 py-1 rounded-lg bg-navy-900 border border-brand-500/30 text-[11px] text-teal-200/60 hover:text-white"
            >
              Reset
            </button>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {#each availableTeams as t, idx}
            {@const isSelected = selectedTeamIds.includes(t.id)}
            {@const orderIndex = selectedTeamIds.indexOf(t.id)}
            <button
              type="button"
              on:click={() => toggleTeam(t.id)}
              class="p-2.5 rounded-2xl border text-left flex items-center space-x-2.5 transition {isSelected ? 'bg-brand-500/20 border-brand-400 text-white shadow-md ring-1 ring-brand-400/40' : 'bg-navy-950/60 border-brand-500/15 text-teal-200/70 hover:border-brand-500/30'}"
            >
              <div class="w-6 h-6 rounded-full bg-navy-900 border border-brand-500/30 flex items-center justify-center shrink-0 font-mono text-[10px] font-black {isSelected ? 'bg-brand-500 text-navy-950' : 'text-teal-300'}">
                {isSelected ? (orderIndex === 4 && selectedTeamIds.length === 5 ? 'BYE' : orderIndex + 1) : idx + 1}
              </div>
              <div class="truncate flex-1">
                <div class="font-bold text-xs truncate {isSelected ? 'text-white' : 'text-slate-300'}">{t.name}</div>
                <div class="text-[10px] text-teal-300/50 font-mono">{t.ageCategory || 'Umum'}</div>
              </div>
            </button>
          {/each}
        </div>
      </div>

      <!-- Step 3: Bracket System Preview & Explanation -->
      <div class="p-4 rounded-2xl bg-navy-950/80 border border-brand-500/25 space-y-4">
        
        <div class="flex items-start space-x-2.5">
          <span class="text-base mt-0.5">ℹ️</span>
          <div>
            <div class="text-xs font-bold text-brand-300 uppercase tracking-wide">
              {bracketPlan.message}
            </div>
            {#if teamCount === 5}
              <p class="text-[11px] text-teal-200/70 mt-1 leading-relaxed">
                👉 <strong>Alur Bagan 5 Tim</strong>: Partai #1 ({selectedTeamsList[0]?.name || 'Tim 1'} vs {selectedTeamsList[1]?.name || 'Tim 2'}) & Partai #2 ({selectedTeamsList[2]?.name || 'Tim 3'} vs {selectedTeamsList[3]?.name || 'Tim 4'}). Tim ke-5 (<strong class="text-brand-300">{selectedTeamsList[4]?.name || 'Tim 5'}</strong>) berstatus <strong>BYE</strong> dan langsung menunggu di Semifinal #1 untuk melawan pemenang Partai #1!
              </p>
            {/if}
          </div>
        </div>

        <!-- Preview Grid -->
        {#if bracketPlan.valid}
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-brand-500/15">
            
            <!-- Qualification / QF Preview -->
            <div class="space-y-2">
              <span class="text-[10px] font-black uppercase tracking-wider text-brand-300 block">
                Babak Kualifikasi / QF ({bracketPlan.previews.qualification.length} Laga)
              </span>
              {#each bracketPlan.previews.qualification as m}
                <div class="p-2.5 rounded-xl bg-navy-900/90 border border-brand-500/20 text-xs space-y-1">
                  <div class="text-[10px] font-bold text-brand-300 font-mono">{m.label}</div>
                  <div class="flex justify-between text-white font-bold">
                    <span class="truncate">{m.homeTeamName}</span>
                    <span class="text-teal-300/50">vs</span>
                    <span class="truncate">{m.awayTeamName}</span>
                  </div>
                  <div class="text-[9px] text-teal-300/50 italic">{m.note}</div>
                </div>
              {/each}
            </div>

            <!-- Semifinals Preview -->
            <div class="space-y-2">
              <span class="text-[10px] font-black uppercase tracking-wider text-amber-300 block">
                Babak Semifinal ({bracketPlan.previews.semifinals.length} Laga)
              </span>
              {#each bracketPlan.previews.semifinals as m}
                <div class="p-2.5 rounded-xl bg-navy-900/90 border {m.isBye ? 'border-brand-400 bg-brand-500/10' : 'border-brand-500/20'} text-xs space-y-1">
                  <div class="flex justify-between items-center text-[10px] font-bold text-amber-300 font-mono">
                    <span>{m.label}</span>
                    {#if m.isBye}
                      <span class="px-1.5 py-0.2 rounded bg-brand-500 text-navy-950 font-black text-[9px]">✨ BYE</span>
                    {/if}
                  </div>
                  <div class="flex justify-between text-white font-bold">
                    <span class="truncate">{m.homeTeamName}</span>
                    <span class="text-teal-300/50">vs</span>
                    <span class="truncate text-brand-300">{m.awayTeamName}</span>
                  </div>
                  <div class="text-[9px] text-teal-300/50 italic">{m.note}</div>
                </div>
              {/each}
            </div>

            <!-- Final Preview -->
            <div class="space-y-2">
              <span class="text-[10px] font-black uppercase tracking-wider text-amber-400 block">
                👑 Grand Final
              </span>
              <div class="p-2.5 rounded-xl bg-navy-900/90 border-2 border-amber-400/60 text-xs space-y-1">
                <div class="text-[10px] font-bold text-amber-300 font-mono">Partai Puncak</div>
                <div class="flex justify-between text-white font-bold">
                  <span class="truncate">{bracketPlan.previews.final.homeTeamName}</span>
                  <span class="text-teal-300/50">vs</span>
                  <span class="truncate">{bracketPlan.previews.final.awayTeamName}</span>
                </div>
                <div class="text-[9px] text-amber-300/60 italic">{bracketPlan.previews.final.note}</div>
              </div>
            </div>

          </div>
        {/if}

      </div>

    </div>

    <!-- Modal Footer Actions -->
    <div class="flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-brand-500/20 gap-3">
      <div class="text-xs text-teal-200/60">
        Total {bracketPlan.previews.qualification.length + bracketPlan.previews.semifinals.length + 1} Pertandingan siap digenerate ke database
      </div>
      <div class="flex items-center space-x-2 w-full sm:w-auto">
        <button
          type="button"
          on:click={onClose}
          class="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 font-bold text-xs border border-brand-500/20"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={!bracketPlan.valid || isGenerating}
          on:click={handleGenerate}
          class="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 hover:from-brand-500 hover:to-brand-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition disabled:opacity-50 flex items-center justify-center space-x-2 cursor-pointer"
        >
          {#if isGenerating}
            <div class="w-4 h-4 border-2 border-navy-950 border-t-transparent rounded-full animate-spin"></div>
            <span>Membuat Bagan...</span>
          {:else}
            <span>🚀 Generate & Pasang Bagan Turnamen</span>
          {/if}
        </button>
      </div>
    </div>

  </div>
</div>

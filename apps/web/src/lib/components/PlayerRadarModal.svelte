<script lang="ts">
  import type { Player } from "$lib/types";

  export let player: Player;
  export let onClose: () => void;

  // Mock attributes or player specific calculated attributes
  const stats = {
    pace: 88,
    shooting: 82,
    passing: 85,
    dribbling: 90,
    defending: 74,
    physical: 80,
    matchesPlayed: 8,
    goals: 6,
    assists: 4,
    shotsOnTarget: 19,
    passAccuracy: "87%",
    tacklesWon: 14,
    yellowCards: 1,
    redCards: 0,
    minutesPlayed: 280,
  };

  // Adjust stats dynamically based on position
  if (player.position === "ANCHOR") {
    stats.defending = 91;
    stats.physical = 88;
    stats.shooting = 72;
    stats.tacklesWon = 26;
  } else if (player.position === "PIVOT") {
    stats.shooting = 92;
    stats.physical = 86;
    stats.defending = 65;
    stats.goals = 9;
  } else if (player.position === "GK") {
    stats.defending = 94;
    stats.pace = 70;
    stats.shooting = 55;
    stats.passing = 80;
  }

  // Calculate radar polygon points (Center at 150, 150; Max Radius = 110)
  const cx = 150;
  const cy = 150;
  const maxR = 110;

  // 6 axes angles (in radians): Top (Pace), Top-Right (Shooting), Bottom-Right (Passing), Bottom (Dribbling), Bottom-Left (Defending), Top-Left (Physical)
  const angles = [-Math.PI / 2, -Math.PI / 6, Math.PI / 6, Math.PI / 2, (5 * Math.PI) / 6, (-5 * Math.PI) / 6];
  const attributes = [
    { label: "Pace (Kecepatan)", val: stats.pace },
    { label: "Shooting (Tembakan)", val: stats.shooting },
    { label: "Passing (Operan)", val: stats.passing },
    { label: "Dribbling (Kelincahan)", val: stats.dribbling },
    { label: "Defending (Bertahan)", val: stats.defending },
    { label: "Physical (Fisik)", val: stats.physical },
  ];

  function getPoint(index: number, val: number) {
    const r = (val / 100) * maxR;
    const x = cx + r * Math.cos(angles[index]);
    const y = cy + r * Math.sin(angles[index]);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }

  const polygonPoints = attributes.map((attr, idx) => getPoint(idx, attr.val)).join(" ");

  // Grid levels (20%, 40%, 60%, 80%, 100%)
  const gridLevels = [0.2, 0.4, 0.6, 0.8, 1.0];
</script>

<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-md overflow-y-auto">
  <div class="relative w-full max-w-4xl bg-navy-900 border border-brand-500/30 rounded-3xl shadow-2xl overflow-hidden my-8">
    
    <!-- Modal Header -->
    <div class="flex items-center justify-between px-6 py-4 border-b border-brand-500/20 bg-navy-950/70">
      <div class="flex items-center space-x-3">
        <span class="w-3 h-3 rounded-full bg-brand-400 animate-pulse"></span>
        <h3 class="text-base font-bold text-white font-heading tracking-wide">
          Player Performance Analytics & Skill Radar
        </h3>
      </div>
      <button 
        on:click={onClose}
        class="w-8 h-8 rounded-full bg-navy-800 text-teal-200 hover:text-white hover:bg-rose-500/20 hover:border-rose-500/40 border border-transparent transition flex items-center justify-center text-sm font-bold"
      >
        ✕
      </button>
    </div>

    <!-- Modal Body -->
    <div class="p-6 sm:p-8 space-y-6 max-h-[80vh] overflow-y-auto">
      
      <!-- Athlete Profile Header -->
      <div class="flex flex-col sm:flex-row items-center sm:items-start gap-6 bg-navy-950/60 p-6 rounded-2xl border border-brand-500/20">
        <div class="relative">
          <img 
            src={player.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"} 
            alt={player.fullName}
            class="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-2 border-brand-400 shadow-xl shadow-brand-500/20"
          />
          <span class="absolute -bottom-2 -right-2 px-2.5 py-1 bg-brand-400 text-navy-950 font-black text-xs rounded-lg shadow-md font-mono">
            #{player.jerseyNumber}
          </span>
        </div>

        <div class="flex-1 text-center sm:text-left space-y-1">
          <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span class="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 font-bold text-[10px] border border-brand-400/30">
              {player.position}
            </span>
            <span class="px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-200 text-[10px] font-bold">
              {player.teamName}
            </span>
            <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
              ✓ Terverifikasi Liga
            </span>
          </div>
          <h2 class="text-2xl font-black text-white font-heading">{player.fullName}</h2>
          <p class="text-xs text-teal-200/70">
            Lahir: {player.birthPlace}, {player.birthDate} • NISN Kemdikbud: 0098412831
          </p>

          <!-- Overall Rating Badge -->
          <div class="pt-2 flex items-center justify-center sm:justify-start space-x-3">
            <div class="px-3 py-1 bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black rounded-xl text-xs flex items-center space-x-1.5 shadow-md shadow-brand-500/25">
              <span>OVR RATING:</span>
              <span class="text-sm font-mono font-black">
                {Math.round((stats.pace + stats.shooting + stats.passing + stats.dribbling + stats.defending + stats.physical) / 6)}
              </span>
            </div>
            <span class="text-xs text-brand-300 font-medium">Potensi: <strong class="text-white">A+ Elite Regional</strong></span>
          </div>
        </div>
      </div>

      <!-- Radar & Stat Breakdown Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        
        <!-- Radar Polygon SVG (Col 6) -->
        <div class="lg:col-span-6 flex flex-col items-center justify-center bg-navy-950/40 p-4 rounded-2xl border border-brand-500/15">
          <h4 class="text-xs font-bold text-teal-300 uppercase tracking-wider mb-2 font-heading">
            Radar Poligon Kemampuan Atlet
          </h4>
          
          <div class="relative w-[280px] h-[280px] sm:w-[300px] sm:h-[300px]">
            <svg viewBox="0 0 300 300" class="w-full h-full">
              <!-- Background grid webs -->
              {#each gridLevels as lvl}
                <polygon 
                  points={angles.map(a => `${(cx + maxR * lvl * Math.cos(a)).toFixed(1)},${(cy + maxR * lvl * Math.sin(a)).toFixed(1)}`).join(" ")}
                  fill="none"
                  stroke="rgba(0, 197, 205, 0.15)"
                  stroke-width="1"
                />
              {/each}

              <!-- Axis lines -->
              {#each angles as a}
                <line 
                  x1={cx} 
                  y1={cy} 
                  x2={cx + maxR * Math.cos(a)} 
                  y2={cy + maxR * Math.sin(a)} 
                  stroke="rgba(0, 197, 205, 0.25)" 
                  stroke-width="1" 
                  stroke-dasharray="2 2"
                />
              {/each}

              <!-- Player Skill Shape -->
              <polygon 
                points={polygonPoints} 
                fill="rgba(0, 197, 205, 0.35)" 
                stroke="#00C5CD" 
                stroke-width="2.5"
                class="transition-all duration-700 ease-out"
              />

              <!-- Vertex nodes -->
              {#each attributes as attr, idx}
                {@const pt = getPoint(idx, attr.val).split(",")}
                <circle cx={pt[0]} cy={pt[1]} r="4" fill="#40E0D0" stroke="#031114" stroke-width="1.5" />
              {/each}

              <!-- Axis Labels -->
              <text x={cx} y={cy - maxR - 10} text-anchor="middle" fill="#00CED1" font-size="10" font-weight="bold">PAC ({stats.pace})</text>
              <text x={cx + maxR + 15} y={cy - (maxR * 0.5) + 5} text-anchor="start" fill="#00CED1" font-size="10" font-weight="bold">SHO ({stats.shooting})</text>
              <text x={cx + maxR + 15} y={cy + (maxR * 0.5) + 5} text-anchor="start" fill="#00CED1" font-size="10" font-weight="bold">PAS ({stats.passing})</text>
              <text x={cx} y={cy + maxR + 18} text-anchor="middle" fill="#00CED1" font-size="10" font-weight="bold">DRI ({stats.dribbling})</text>
              <text x={cx - maxR - 15} y={cy + (maxR * 0.5) + 5} text-anchor="end" fill="#00CED1" font-size="10" font-weight="bold">DEF ({stats.defending})</text>
              <text x={cx - maxR - 15} y={cy - (maxR * 0.5) + 5} text-anchor="end" fill="#00CED1" font-size="10" font-weight="bold">PHY ({stats.physical})</text>
            </svg>
          </div>
        </div>

        <!-- Metric Details & Stats Table (Col 6) -->
        <div class="lg:col-span-6 space-y-4">
          
          <!-- Key Metrics Badges -->
          <div class="grid grid-cols-3 gap-3">
            <div class="p-3 rounded-xl bg-navy-950/60 border border-brand-500/20 text-center">
              <span class="text-[10px] text-teal-200/70 block uppercase font-bold">Gol</span>
              <span class="text-xl font-black text-brand-300 font-mono">{stats.goals}</span>
            </div>
            <div class="p-3 rounded-xl bg-navy-950/60 border border-brand-500/20 text-center">
              <span class="text-[10px] text-teal-200/70 block uppercase font-bold">Assist</span>
              <span class="text-xl font-black text-teal-300 font-mono">{stats.assists}</span>
            </div>
            <div class="p-3 rounded-xl bg-navy-950/60 border border-brand-500/20 text-center">
              <span class="text-[10px] text-teal-200/70 block uppercase font-bold">Menit Main</span>
              <span class="text-xl font-black text-white font-mono">{stats.minutesPlayed}'</span>
            </div>
          </div>

          <!-- Progress Bars for Attributes -->
          <div class="space-y-2.5 bg-navy-950/40 p-4 rounded-2xl border border-brand-500/15">
            {#each attributes as attr}
              <div class="space-y-1">
                <div class="flex justify-between text-xs">
                  <span class="text-teal-100 font-medium">{attr.label}</span>
                  <span class="text-brand-300 font-bold font-mono">{attr.val}/100</span>
                </div>
                <div class="w-full h-2 bg-navy-900 rounded-full overflow-hidden border border-brand-500/10">
                  <div 
                    class="h-full bg-gradient-to-r from-brand-600 via-brand-400 to-teal-300 rounded-full"
                    style="width: {attr.val}%"
                  ></div>
                </div>
              </div>
            {/each}
          </div>

          <!-- Disciplinary & Match Details -->
          <div class="flex items-center justify-between text-xs px-4 py-2.5 rounded-xl bg-navy-950/60 border border-brand-500/20">
            <span class="text-teal-200/70">Akurasi Operan: <strong class="text-white font-mono">{stats.passAccuracy}</strong></span>
            <div class="flex items-center space-x-2">
              <span class="inline-flex items-center space-x-1">
                <span class="w-3 h-4 bg-amber-400 rounded-sm"></span>
                <span class="font-bold text-white">{stats.yellowCards}</span>
              </span>
              <span class="inline-flex items-center space-x-1">
                <span class="w-3 h-4 bg-rose-500 rounded-sm"></span>
                <span class="font-bold text-white">{stats.redCards}</span>
              </span>
            </div>
          </div>

        </div>

      </div>

    </div>

    <!-- Modal Footer -->
    <div class="px-6 py-4 bg-navy-950/80 border-t border-brand-500/20 flex justify-end space-x-3">
      <button 
        on:click={onClose}
        class="px-5 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-teal-200 font-bold text-xs transition"
      >
        Tutup
      </button>
      <button 
        on:click={() => alert(`Laporan Scouting & Analitik Atlet ${player.fullName} berhasil diexport ke format PDF!`)}
        class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/30 transition flex items-center space-x-1.5"
      >
        <span>📊 Export Scouting Report (PDF)</span>
      </button>
    </div>

  </div>
</div>

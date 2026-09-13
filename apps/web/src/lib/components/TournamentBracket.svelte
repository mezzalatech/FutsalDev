<script lang="ts">
  export let title = "Bagan Babak Gugur (Grand Champions AAFI 2026)";
</script>

<div class="glass-panel rounded-3xl p-6 sm:p-8 border border-brand-500/20 shadow-2xl space-y-8">
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 border-b border-brand-500/15 gap-2">
    <div>
      <span class="text-xs font-bold uppercase tracking-widest text-brand-300">Knockout Stage</span>
      <h3 class="text-xl font-bold text-white font-heading mt-0.5">{title}</h3>
    </div>
    <span class="px-3 py-1 rounded-full bg-brand-500/15 text-brand-300 text-xs font-bold border border-brand-400/30">
      Kategori Usia U-16
    </span>
  </div>

  <!-- Bracket Tree Visualization -->
  <div class="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
    
    <!-- Semifinal 1 (Left) -->
    <div class="space-y-4">
      <div class="text-center text-xs font-bold text-brand-300 uppercase tracking-wider pb-1">
        Semifinal 1 (GOR Cibubur)
      </div>

      <div class="glass-panel p-4 rounded-2xl border border-brand-500/30 space-y-2 relative shadow-lg">
        <div class="flex justify-between items-center text-xs">
          <div class="flex items-center space-x-2">
            <img src="https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80" alt="Vamos" class="w-6 h-6 rounded-full object-cover" />
            <span class="font-bold text-white">Vamos Academy</span>
          </div>
          <span class="font-black text-brand-300 font-mono text-sm">3</span>
        </div>
        <div class="flex justify-between items-center text-xs pt-1 border-t border-brand-500/10">
          <div class="flex items-center space-x-2">
            <img src="https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80" alt="Black Steel" class="w-6 h-6 rounded-full object-cover" />
            <span class="font-bold text-white">Black Steel Young</span>
          </div>
          <span class="font-black text-teal-200/60 font-mono text-sm">2</span>
        </div>
        <div class="pt-2 text-[10px] text-center text-rose-400 font-bold">
          🔴 LIVE (Menit 34')
        </div>
      </div>

      <div class="text-center text-xs font-bold text-brand-300 uppercase tracking-wider pt-4 pb-1">
        Semifinal 2 (GOR Cibubur)
      </div>

      <div class="glass-panel p-4 rounded-2xl border border-brand-500/20 space-y-2 relative shadow-lg">
        <div class="flex justify-between items-center text-xs">
          <div class="flex items-center space-x-2">
            <img src="https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150&auto=format&fit=crop&q=80" alt="Bintang Timur" class="w-6 h-6 rounded-full object-cover" />
            <span class="font-bold text-white">Bintang Timur</span>
          </div>
          <span class="font-black text-teal-300 font-mono text-sm">-</span>
        </div>
        <div class="flex justify-between items-center text-xs pt-1 border-t border-brand-500/10">
          <div class="flex items-center space-x-2">
            <img src="https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=150&auto=format&fit=crop&q=80" alt="Cosmo JNE" class="w-6 h-6 rounded-full object-cover" />
            <span class="font-bold text-white">Cosmo Junior</span>
          </div>
          <span class="font-black text-teal-300 font-mono text-sm">-</span>
        </div>
        <div class="pt-2 text-[10px] text-center text-teal-300/60">
          📅 Besok, 14:00 WIB
        </div>
      </div>
    </div>

    <!-- Connector lines (Middle column) -->
    <div class="hidden md:flex flex-col items-center justify-center space-y-8">
      <div class="text-3xl text-brand-400 font-black animate-pulse">➔</div>
      <div class="w-16 h-0.5 bg-gradient-to-r from-brand-600 to-brand-300"></div>
      <div class="text-xs font-bold text-teal-300/70 text-center uppercase tracking-widest">
        Menuju Grand Final
      </div>
      <div class="w-16 h-0.5 bg-gradient-to-r from-brand-600 to-brand-300"></div>
      <div class="text-3xl text-brand-400 font-black animate-pulse">➔</div>
    </div>

    <!-- Grand Final Champion (Right) -->
    <div class="space-y-3">
      <div class="text-center text-xs font-black text-brand-300 uppercase tracking-widest flex items-center justify-center space-x-1">
        <span>🏆 GRAND FINAL AAFI 2026</span>
      </div>

      <div class="glass-panel p-6 rounded-3xl border-2 border-brand-400 space-y-4 relative shadow-2xl bg-gradient-to-b from-navy-900 to-navy-950">
        <div class="text-center pb-2 border-b border-brand-500/20">
          <div class="text-2xl mb-1">👑</div>
          <div class="text-sm font-black text-white font-heading">PEREBUTAN GELAR JUARA NASIONAL</div>
          <div class="text-[10px] text-teal-300/60">Minggu, 13 September 2026 • 19:30 WIB</div>
        </div>

        <div class="space-y-3 py-1">
          <div class="p-3 rounded-2xl bg-navy-950/80 border border-brand-400/40 flex justify-between items-center">
            <div class="flex items-center space-x-2">
              <span class="w-2 h-2 rounded-full bg-brand-400"></span>
              <span class="font-black text-brand-300 text-xs">Pemenang Semifinal 1</span>
            </div>
            <span class="text-xs font-mono text-white font-bold">TBD</span>
          </div>

          <div class="p-3 rounded-2xl bg-navy-950/80 border border-brand-500/20 flex justify-between items-center">
            <div class="flex items-center space-x-2">
              <span class="w-2 h-2 rounded-full bg-teal-400"></span>
              <span class="font-bold text-teal-200 text-xs">Pemenang Semifinal 2</span>
            </div>
            <span class="text-xs font-mono text-white font-bold">TBD</span>
          </div>
        </div>

        <div class="pt-2 text-center text-[10px] text-brand-300 font-bold bg-brand-500/10 p-2 rounded-xl">
          Live Streaming di YouTube Official AAFI
        </div>
      </div>
    </div>

  </div>
</div>

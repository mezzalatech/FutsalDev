<script lang="ts">
  export let title = "Dashboard";
  export let subtitle = "Ringkasan data liga dan aktivitas terbaru";
</script>

<header class="h-20 bg-navy-900/60 backdrop-blur-md border-b border-white/10 px-6 sm:px-8 flex items-center justify-between sticky top-0 z-40">
  <div>
    <h1 class="text-xl font-bold text-white font-heading">{title}</h1>
    <p class="text-xs text-slate-400">{subtitle}</p>
  </div>

  <div class="flex items-center space-x-4">
    <!-- Season Badge -->
    <div class="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs">
      <span class="text-slate-400">Musim Aktif:</span>
      <span class="font-bold text-brand-400">2026 / Grand Champions</span>
    </div>

    <!-- Quick Action / Status indicator -->
    <div class="flex items-center space-x-2">
      <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
      <span class="text-xs text-slate-300 font-medium">Server Sinkron</span>
    </div>
  </div>
</header>

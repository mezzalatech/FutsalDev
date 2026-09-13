<script lang="ts">
  import { page } from "$app/stores";
  import { academiesStore, playersStore, matchesStore, officialsStore, venuesStore } from "$lib/stores/futsal";

  $: currentPath = $page.url.pathname;
</script>


<aside class="w-64 bg-navy-950/95 border-r border-brand-500/15 flex flex-col justify-between min-h-screen shrink-0 sticky top-0 h-screen z-30">
  <div class="flex flex-col h-full overflow-hidden">
    <!-- Brand / Header -->
    <div class="p-5 border-b border-brand-500/15 flex items-center space-x-3 shrink-0 bg-navy-900/60">
      <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 via-teal-400 to-amber-300 flex items-center justify-center font-black text-navy-950 shadow-lg shadow-brand-500/25">
        ⚡
      </div>
      <div>
        <h2 class="font-black text-sm text-white font-heading tracking-wide">AAFI NASIONAL</h2>
        <div class="flex items-center space-x-1.5 mt-0.5">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span class="text-[10px] text-teal-300/80 font-mono font-bold uppercase tracking-wider">Superadmin Panel</span>
        </div>
      </div>
    </div>

    <!-- Navigation Menu (Scrollable) -->
    <nav class="p-3 space-y-1 text-xs font-medium overflow-y-auto custom-scrollbar flex-1">
      <div class="px-3 pt-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-teal-400/50">
        Menu Utama
      </div>

      <!-- Dashboard -->
      <a 
        href="/admin" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath === '/admin' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">📊</span>
          <span>Dashboard Ringkasan</span>
        </div>
      </a>

      <!-- Live Match & Operator -->
      <a 
        href="/admin/pertandingan" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/pertandingan') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">⏱️</span>
          <span>Match Operator & Timer</span>
        </div>
        <span class="px-1.5 py-0.5 rounded-md bg-rose-500 text-[9px] font-black text-white animate-pulse">LIVE</span>
      </a>

      <!-- Akademi & Manajemen Tim -->
      <a 
        href="/admin/akademi" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/akademi') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">🏢</span>
          <span>Akademi & Tim</span>
        </div>
        <span class="px-2 py-0.5 rounded-md bg-brand-500/20 text-brand-300 text-[10px] font-bold">{$academiesStore.length}</span>
      </a>

      <!-- Pemain & Dokumen -->
      <a 
        href="/admin/pemain" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/pemain') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">🏃</span>
          <span>Pemain & Dokumen</span>
        </div>
        <span class="px-2 py-0.5 rounded-md bg-teal-500/20 text-teal-300 text-[10px] font-bold">{$playersStore.length}</span>
      </a>

      <!-- Official & Staf Tim -->
      <a 
        href="/admin/official" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/official') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">👔</span>
          <span>Official & Staf Tim</span>
        </div>
        <span class="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-bold">{$officialsStore.length}</span>
      </a>

      <div class="px-3 pt-4 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-teal-400/50">
        Kompetisi & Turnamen
      </div>

      <!-- Manajemen Kompetisi & Tim Peserta -->
      <a 
        href="/admin/kompetisi" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/kompetisi') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">🏆</span>
          <span>Manajemen Kompetisi</span>
        </div>
        <span class="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-bold">Liga</span>
      </a>

      <!-- Jadwal Pertandingan (CRUD) -->
      <a 
        href="/admin/jadwal" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/jadwal') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">📅</span>
          <span>Jadwal & Agenda Match</span>
        </div>
        <span class="px-2 py-0.5 rounded-md bg-brand-500/20 text-brand-300 text-[10px] font-bold">{$matchesStore.length}</span>
      </a>

      <!-- Portal Manajer Tim (Input DSP) -->
      <a 
        href="/manager" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/manager') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">📝</span>
          <span>Portal Manajer (Input DSP)</span>
        </div>
        <span class="px-2 py-0.5 rounded-md bg-brand-500/20 text-brand-300 text-[10px] font-bold">Klub</span>
      </a>

      <!-- Database Venue & Lapangan (CRUD) -->
      <a 
        href="/admin/venue" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/venue') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">🏟️</span>
          <span>Venue & Lapangan</span>
        </div>
        <span class="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">{$venuesStore.length}</span>
      </a>


      <!-- Master Kategori Usia -->
      <a 
        href="/admin/kategori-usia" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/kategori-usia') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">⚙️</span>
          <span>Master Kategori Usia</span>
        </div>
        <span class="px-2 py-0.5 rounded-md bg-brand-500/20 text-brand-300 text-[10px] font-bold">15 KU</span>
      </a>

      <!-- Master Lisensi Pelatih -->
      <a 
        href="/admin/lisensi-pelatih" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/lisensi-pelatih') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">🎓</span>
          <span>Master Lisensi Pelatih</span>
        </div>
        <span class="px-2 py-0.5 rounded-md bg-brand-500/20 text-brand-300 text-[10px] font-bold">Baru</span>
      </a>

      <!-- Turnamen & Bagan -->
      <a 
        href="/turnamen" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/turnamen') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">⚔️</span>
          <span>Bagan & Undian TM</span>
        </div>
      </a>

      <!-- Klasemen & Fairplay -->
      <a 
        href="/klasemen" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/klasemen') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">📈</span>
          <span>Klasemen & Fairplay</span>
        </div>
      </a>

      <!-- Jadwal Pertandingan -->
      <a 
        href="/jadwal" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/jadwal') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">📅</span>
          <span>Jadwal & E-Ticket</span>
        </div>
      </a>

      <div class="px-3 pt-4 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-teal-400/50">
        Disiplin & Dokumen Resmi
      </div>

      <!-- Disiplin -->
      <a 
        href="/admin/disiplin" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/disiplin') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">⚠️</span>
          <span>Disiplin & Sanksi</span>
        </div>
      </a>

      <!-- Perangkat Pertandingan -->
      <a 
        href="/admin/officers" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/officers') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">🛡️</span>
          <span>Perangkat Wasit</span>
        </div>
      </a>

      <!-- Pusat Laporan & DSP -->
      <a 
        href="/admin/reports" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/reports') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">📄</span>
          <span>Cetak DSP & Laporan</span>
        </div>
      </a>

      <!-- Database & Backup -->
      <a 
        href="/admin/database" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/database') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">💾</span>
          <span>Database & Backup</span>
        </div>
      </a>

      <!-- CMS Berita -->
      <a 
        href="/admin/berita" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/berita') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">📰</span>
          <span>CMS Berita</span>
        </div>
      </a>
    </nav>

    <!-- User Profile Footer -->
    <div class="p-3.5 border-t border-brand-500/15 bg-navy-900/60 shrink-0">
      <div class="flex items-center space-x-3">
        <div class="w-8 h-8 rounded-xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center text-brand-300 font-bold text-xs">
          SA
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-xs font-bold text-white truncate">Super Administrator</div>
          <div class="text-[10px] text-teal-300/60 truncate">admin@aafi.or.id</div>
        </div>
      </div>
    </div>
  </div>
</aside>

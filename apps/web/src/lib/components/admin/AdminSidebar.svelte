<script lang="ts">
  import { page } from "$app/stores";
  import { academiesStore, playersStore, matchesStore, officialsStore, venuesStore, competitionsStore } from "$lib/stores/futsal";
  import { authStore, loginAsRole, roleDescriptions, type UserRole } from "$lib/stores/auth";

  $: currentPath = $page.url.pathname;
  $: currentUser = $authStore;
  $: activeRole = (currentUser?.role || "SUPERADMIN") as UserRole;
  $: roleConfig = roleDescriptions[activeRole] || roleDescriptions.SUPERADMIN;

  let showRoleDropdown = false;

  function handleSwitchRole(r: UserRole) {
    loginAsRole(r);
    showRoleDropdown = false;
  }
</script>

<aside class="w-64 bg-navy-950/95 border-r border-brand-500/15 flex flex-col justify-between min-h-screen shrink-0 sticky top-0 h-screen z-30 select-none">
  <div class="flex flex-col h-full overflow-hidden">
    <!-- Brand / Header with Role Badge -->
    <div class="p-4 border-b border-brand-500/15 flex items-center space-x-3 shrink-0 bg-navy-900/60">
      <img 
        src="/pfd.jpeg" 
        alt="Paser Futsal Dev" 
        class="w-10 h-10 rounded-2xl object-cover shadow-lg border border-brand-400/40 shrink-0 bg-navy-900"
      />
      <div class="min-w-0 flex-1">
        <h2 class="font-black text-sm text-white font-heading tracking-wide truncate">PASER FUTSAL DEV</h2>
        <div class="flex items-center space-x-1.5 mt-0.5">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span class="text-[10px] text-teal-300 font-mono font-bold uppercase tracking-wider truncate">
            {roleConfig.label}
          </span>
        </div>
      </div>
    </div>

    <!-- Navigation Menu (Scrollable) -->
    <nav class="p-3 space-y-1 text-xs font-medium overflow-y-auto custom-scrollbar flex-1">
      
      <!-- MENU UTAMA -->
      <div class="px-3 pt-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-teal-400/50">
        Menu Utama
      </div>

      <!-- 1. Dashboard (Superadmin & EO) -->
      {#if activeRole === 'SUPERADMIN' || activeRole === 'EO'}
        <a 
          href="/admin" 
          class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath === '/admin' ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
        >
          <div class="flex items-center space-x-3">
            <span class="text-sm">📊</span>
            <span>Dashboard Ringkasan</span>
          </div>
        </a>
      {/if}

      <!-- 2. Jadwal & Pertandingan (Unified Menu) -->
      <a 
        href="/admin/pertandingan" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/pertandingan') || currentPath.includes('/admin/jadwal') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">⏱️</span>
          <span class="font-bold">Jadwal & Pertandingan</span>
        </div>
        <span class="px-2 py-0.5 rounded-md bg-brand-500/20 text-brand-300 text-[10px] font-bold">{$matchesStore.length}</span>
      </a>

      <!-- 3. Portal Manajer Tim (Input DSP Mobile/Tablet) -->
      {#if activeRole === 'SUPERADMIN' || activeRole === 'TEAM_MANAGER' || activeRole === 'ACADEMY_ADMIN'}
        <a 
          href="/manager" 
          class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/manager') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
        >
          <div class="flex items-center space-x-3">
            <span class="text-sm">📱</span>
            <span class="font-bold text-amber-300">Portal Manajer (DSP)</span>
          </div>
          <span class="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[9px] font-bold">Touch</span>
        </a>
      {/if}

      <!-- 4. Data Master Klub & Atlet (Superadmin) -->
      {#if activeRole === 'SUPERADMIN'}
        <div class="px-3 pt-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-teal-400/50">
          Master Data
        </div>

        <a 
          href="/admin/akademi" 
          class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/akademi') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
        >
          <div class="flex items-center space-x-3">
            <span class="text-sm">🏢</span>
            <span>Akademi & Klub</span>
          </div>
          <span class="px-2 py-0.5 rounded-md bg-brand-500/20 text-brand-300 text-[10px] font-bold">{$academiesStore.length}</span>
        </a>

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

        <a 
          href="/admin/official" 
          class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/official') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
        >
          <div class="flex items-center space-x-3">
            <span class="text-sm">👔</span>
            <span>Official & Lisensi</span>
          </div>
          <span class="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-bold">{$officialsStore.length}</span>
        </a>
      {/if}

      <!-- KOMPETISI & EVENT -->
      {#if activeRole === 'SUPERADMIN' || activeRole === 'EO'}
        <div class="px-3 pt-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-teal-400/50">
          Turnamen & Event
        </div>

        <a 
          href="/admin/kompetisi" 
          class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/kompetisi') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
        >
          <div class="flex items-center space-x-3">
            <span class="text-sm">🏆</span>
            <span>Kompetisi & Sponsor</span>
          </div>
          <span class="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-bold">{$competitionsStore.length}</span>
        </a>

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
      {/if}

      <!-- STATISTIK & REKAP (UNIFIED TABBED MENU) -->
      <div class="px-3 pt-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-teal-400/50">
        Statistik & Dokumen
      </div>

      <!-- Unified Klasemen & Statistik -->
      <a 
        href="/admin/statistik" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/statistik') || currentPath.includes('/klasemen') || currentPath.includes('/admin/topskor') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">📈</span>
          <span class="font-bold">Klasemen & Statistik</span>
        </div>
        <span class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-black">Top Skor</span>
      </a>

      <!-- Cetak DSP & Laporan Resmi -->
      <a 
        href="/admin/reports" 
        class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/reports') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
      >
        <div class="flex items-center space-x-3">
          <span class="text-sm">📄</span>
          <span>Cetak DSP & Laporan</span>
        </div>
        <span class="px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 text-[9px] font-mono">A4</span>
      </a>

      <!-- SISTEM & HAK AKSES (SUPERADMIN ONLY) -->
      {#if activeRole === 'SUPERADMIN'}
        <div class="px-3 pt-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-teal-400/50">
          Sistem & Otorisasi
        </div>

        <a 
          href="/admin/users" 
          class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/users') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
        >
          <div class="flex items-center space-x-3">
            <span class="text-sm">👥</span>
            <span class="font-bold">Manajemen User (RBAC)</span>
          </div>
          <span class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-bold">4 Role</span>
        </a>

        <a 
          href="/admin/database" 
          class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/database') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
        >
          <div class="flex items-center space-x-3">
            <span class="text-sm">💾</span>
            <span>Database & Backup</span>
          </div>
        </a>

        <a 
          href="/admin/berita" 
          class="flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 {currentPath.includes('/admin/berita') ? 'bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black shadow-lg shadow-brand-500/25' : 'text-teal-200/70 hover:text-white hover:bg-brand-500/10'}"
        >
          <div class="flex items-center space-x-3">
            <span class="text-sm">📰</span>
            <span>CMS Berita</span>
          </div>
        </a>
      {/if}

    </nav>

    <!-- User Profile Footer with Quick Role Switcher -->
    <div class="p-3 border-t border-brand-500/15 bg-navy-900/80 shrink-0 relative">
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-2.5 min-w-0">
          <div class="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 to-teal-400 text-navy-950 font-black text-xs flex items-center justify-center shadow-md shrink-0">
            {activeRole.substring(0, 2).toUpperCase()}
          </div>
          <div class="min-w-0 flex-1">
            <div class="text-xs font-bold text-white truncate">{currentUser?.name || 'Super Admin'}</div>
            <div class="text-[10px] text-teal-300/60 truncate">{roleConfig.label}</div>
          </div>
        </div>

        <!-- Role Switcher Trigger Button -->
        <button 
          type="button"
          on:click={() => showRoleDropdown = !showRoleDropdown}
          class="p-1.5 rounded-lg bg-navy-950 hover:bg-brand-500/20 text-teal-300 border border-brand-500/20 text-[11px] font-bold transition"
          title="Ganti Peran Pengguna (Simulasi)"
        >
          🔄
        </button>
      </div>

      <!-- Quick Role Dropdown Popover -->
      {#if showRoleDropdown}
        <div class="absolute bottom-full left-2 right-2 mb-2 p-2 bg-navy-950 border border-brand-500/30 rounded-2xl shadow-2xl space-y-1 z-50 animate-in fade-in zoom-in-95 duration-100">
          <div class="px-2 py-1 text-[9px] font-bold text-teal-400/60 uppercase tracking-wider border-b border-brand-500/15">
            Ganti Peran Pengguna
          </div>

          <button 
            type="button"
            on:click={() => handleSwitchRole('SUPERADMIN')}
            class="w-full px-2.5 py-1.5 rounded-xl text-left text-xs font-bold flex items-center justify-between transition {activeRole === 'SUPERADMIN' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-300 hover:bg-navy-900'}"
          >
            <span>👑 Superadmin AFI</span>
            {#if activeRole === 'SUPERADMIN'}<span class="text-xs">✓</span>{/if}
          </button>

          <button 
            type="button"
            on:click={() => handleSwitchRole('EO')}
            class="w-full px-2.5 py-1.5 rounded-xl text-left text-xs font-bold flex items-center justify-between transition {activeRole === 'EO' ? 'bg-purple-500/20 text-purple-300' : 'text-slate-300 hover:bg-navy-900'}"
          >
            <span>🎪 Event Organizer (EO)</span>
            {#if activeRole === 'EO'}<span class="text-xs">✓</span>{/if}
          </button>

          <button 
            type="button"
            on:click={() => handleSwitchRole('MATCH_COMM')}
            class="w-full px-2.5 py-1.5 rounded-xl text-left text-xs font-bold flex items-center justify-between transition {activeRole === 'MATCH_COMM' ? 'bg-blue-500/20 text-blue-300' : 'text-slate-300 hover:bg-navy-900'}"
          >
            <span>⚖️ Match Comm & Wasit</span>
            {#if activeRole === 'MATCH_COMM'}<span class="text-xs">✓</span>{/if}
          </button>

          <button 
            type="button"
            on:click={() => handleSwitchRole('TEAM_MANAGER')}
            class="w-full px-2.5 py-1.5 rounded-xl text-left text-xs font-bold flex items-center justify-between transition {activeRole === 'TEAM_MANAGER' ? 'bg-amber-500/20 text-amber-300' : 'text-slate-300 hover:bg-navy-900'}"
          >
            <span>🛡️ Manajer Tim / Klub</span>
            {#if activeRole === 'TEAM_MANAGER'}<span class="text-xs">✓</span>{/if}
          </button>
        </div>
      {/if}
    </div>
  </div>
</aside>

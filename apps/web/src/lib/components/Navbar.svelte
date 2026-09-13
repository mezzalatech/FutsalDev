<script lang="ts">
  import { authStore, logoutUser, demoAccounts } from "../stores/auth";
  import GlobalSearchModal from "./GlobalSearchModal.svelte";
  export let currentPath = "/";
  let mobileMenuOpen = false;
  let userDropdownOpen = false;
  let searchModalOpen = false;

  function handleWindowKeydown(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      searchModalOpen = true;
    }
  }
</script>

<svelte:window on:keydown={handleWindowKeydown} />

<nav class="sticky top-0 z-50 bg-navy-900/95 backdrop-blur-md border-b border-brand-500/15 shadow-lg shadow-navy-950/40">
  <!-- Top Bar for Social & Contact -->
  <div class="bg-navy-950 border-b border-brand-500/10 py-1.5 px-4 text-xs text-teal-200/70">
    <div class="max-w-7xl mx-auto flex justify-between items-center">
      <div class="flex items-center space-x-4">
        <span>🏆 Asosiasi Akademi Futsal Indonesia (AAFI Nasional)</span>
        <span class="hidden sm:inline text-brand-400 font-medium">Musim 2026/2027</span>
      </div>
      <div class="flex items-center space-x-3">
        <a href="mailto:info@aafinasional.org" class="hover:text-brand-300 transition">info@aafinasional.org</a>
        <span>•</span>
        <a href="/pendaftaran" class="text-brand-400 hover:text-brand-300 font-semibold">Registrasi Akademi Baru</a>
      </div>
    </div>
  </div>

  <!-- Main Navigation -->
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="flex items-center justify-between h-20">
      
      <!-- Logo with Ocean Breeze gradient -->
      <a href="/" class="flex items-center space-x-3 group">
        <div class="w-12 h-12 rounded-xl bg-gradient-to-tr from-brand-700 via-brand-500 to-brand-300 flex items-center justify-center shadow-lg shadow-brand-500/25 group-hover:scale-105 transition">
          <span class="text-2xl font-black text-navy-950 tracking-tighter">AAFI</span>
        </div>
        <div>
          <div class="text-xl font-bold text-white tracking-wide font-heading group-hover:text-brand-400 transition">
            AAFI <span class="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-brand-300">NASIONAL</span>
          </div>
          <div class="text-[10px] uppercase tracking-widest text-teal-300/60 font-medium">Official League Portal</div>
        </div>
      </a>

      <!-- Desktop Nav Links -->
      <div class="hidden md:flex items-center space-x-1">
        <a href="/" class="px-3 py-2 rounded-lg text-sm font-medium transition {currentPath === '/' ? 'text-brand-300 bg-brand-500/15 border border-brand-500/30' : 'text-slate-300 hover:text-brand-300 hover:bg-white/5'}">
          Beranda
        </a>
        <a href="/jadwal" class="px-3 py-2 rounded-lg text-sm font-medium transition {currentPath.startsWith('/jadwal') ? 'text-brand-300 bg-brand-500/15 border border-brand-500/30' : 'text-slate-300 hover:text-brand-300 hover:bg-white/5'}">
          Jadwal & Skor
        </a>
        <a href="/klasemen" class="px-3 py-2 rounded-lg text-sm font-medium transition {currentPath.startsWith('/klasemen') ? 'text-brand-300 bg-brand-500/15 border border-brand-500/30' : 'text-slate-300 hover:text-brand-300 hover:bg-white/5'}">
          Klasemen
        </a>
        <a href="/turnamen" class="px-3 py-2 rounded-lg text-sm font-medium transition {currentPath.startsWith('/turnamen') ? 'text-brand-300 bg-brand-500/15 border border-brand-500/30' : 'text-slate-300 hover:text-brand-300 hover:bg-white/5'}">
          🏆 Bagan Turnamen
        </a>
        <a href="/pemain" class="px-3 py-2 rounded-lg text-sm font-medium transition {currentPath.startsWith('/pemain') ? 'text-brand-300 bg-brand-500/15 border border-brand-500/30' : 'text-slate-300 hover:text-brand-300 hover:bg-white/5'}">
          Database Pemain
        </a>
        <a href="/video" class="px-3 py-2 rounded-lg text-sm font-medium transition {currentPath.startsWith('/video') ? 'text-brand-300 bg-brand-500/15 border border-brand-500/30' : 'text-slate-300 hover:text-brand-300 hover:bg-white/5'}">
          Video & Live
        </a>
        <a href="/akademi" class="px-3 py-2 rounded-lg text-sm font-medium transition {currentPath.startsWith('/akademi') ? 'text-brand-300 bg-brand-500/15 border border-brand-500/30' : 'text-slate-300 hover:text-brand-300 hover:bg-white/5'}">
          Direktori Akademi
        </a>
        <a href="/berita" class="px-3 py-2 rounded-lg text-sm font-medium transition {currentPath.startsWith('/berita') ? 'text-brand-300 bg-brand-500/15 border border-brand-500/30' : 'text-slate-300 hover:text-brand-300 hover:bg-white/5'}">
          Berita
        </a>
      </div>

      <!-- Action Button / Search & User Profile with Role Badges -->
      <div class="hidden md:flex items-center space-x-3">
        <!-- Spotlight Search Button -->
        <button 
          on:click={() => searchModalOpen = true}
          class="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-navy-950/80 border border-brand-500/25 hover:border-brand-400 text-teal-200/70 hover:text-white transition text-xs shadow-inner"
          title="Cari pemain, klub, atau laga (Ctrl+K)"
        >
          <span>🔍</span>
          <span class="text-[11px]">Cari...</span>
          <kbd class="px-1 py-0.5 rounded bg-navy-900 border border-brand-500/20 text-[9px] font-mono text-brand-300">⌘K</kbd>
        </button>

        {#if $authStore}
          <!-- User Profile Dropdown Button -->
          <div class="relative">
            <button 
              on:click={() => userDropdownOpen = !userDropdownOpen}
              class="flex items-center space-x-2.5 p-1.5 pr-3 rounded-2xl glass-panel border border-brand-500/30 hover:border-brand-400/50 transition text-left"
            >
              <div class="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 to-brand-400 flex items-center justify-center font-bold text-navy-950 text-xs">
                {$authStore.name.charAt(0)}
              </div>
              <div>
                <div class="text-xs font-bold text-white leading-tight truncate max-w-[120px]">{$authStore.name}</div>
                <div class="text-[9px] text-brand-300 font-semibold uppercase">
                  {$authStore.role === 'SUPERADMIN' ? '👑 Super Admin' : $authStore.role === 'OPERATOR' ? '⚡ Operator Wasit' : '🏫 Manajer Tim'}
                </div>
              </div>
              <svg class="w-3.5 h-3.5 text-teal-300/60" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
            </button>

            <!-- Dropdown Menu -->
            {#if userDropdownOpen}
              <div class="absolute right-0 mt-2 w-56 rounded-2xl bg-navy-900 border border-brand-500/25 p-2 shadow-2xl space-y-1 z-50 text-xs">
                {#if $authStore.role === 'ACADEMY_ADMIN'}
                  <a href="/manager" class="block px-3 py-2 rounded-xl text-brand-300 hover:bg-brand-500/15 font-bold">
                    🏫 Portal Manajer Tim
                  </a>
                {:else}
                  <a href="/admin" class="block px-3 py-2 rounded-xl text-brand-300 hover:bg-brand-500/15 font-bold">
                    🛠️ Panel Admin & Operator
                  </a>
                  <a href="/manager" class="block px-3 py-2 rounded-xl text-brand-300 hover:bg-brand-500/15 font-bold">
                    📝 Portal Manajer (Input DSP)
                  </a>
                  <a href="/admin/pertandingan" class="block px-3 py-2 rounded-xl text-teal-100 hover:bg-white/5">
                    ⚽ Live Score Sheet & DSP
                  </a>
                  <a href="/admin/pemain" class="block px-3 py-2 rounded-xl text-teal-100 hover:bg-white/5">
                    🪪 Verifikasi & KTA Digital
                  </a>
                {/if}
                <div class="pt-1 border-t border-brand-500/10">
                  <button 
                    on:click={() => { logoutUser(); userDropdownOpen = false; }}
                    class="w-full text-left px-3 py-2 rounded-xl text-rose-300 hover:bg-rose-500/15 font-semibold"
                  >
                    🚪 Keluar Akun (Logout)
                  </button>
                </div>
              </div>
            {/if}
          </div>
        {:else}
          <a href="/login" class="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-bold text-xs shadow-md shadow-brand-500/25 hover:from-brand-500 hover:to-brand-300 transition">
            Masuk / Login
          </a>
        {/if}
      </div>

      <!-- Mobile hamburger button -->
      <div class="md:hidden flex items-center">
        <button on:click={() => mobileMenuOpen = !mobileMenuOpen} class="p-2 rounded-lg text-teal-300 hover:text-white hover:bg-white/5">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {#if mobileMenuOpen}
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            {:else}
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
            {/if}
          </svg>
        </button>
      </div>

    </div>
  </div>

  <!-- Mobile Menu Dropdown -->
  {#if mobileMenuOpen}
    <div class="md:hidden border-t border-brand-500/15 bg-navy-900 px-4 pt-2 pb-6 space-y-2">
      <a href="/" class="block px-3 py-2 rounded-md text-base font-medium text-white hover:bg-white/5">Beranda</a>
      <a href="/jadwal" class="block px-3 py-2 rounded-md text-base font-medium text-white hover:bg-white/5">Jadwal & Skor</a>
      <a href="/klasemen" class="block px-3 py-2 rounded-md text-base font-medium text-white hover:bg-white/5">Klasemen & Bagan</a>
      <a href="/akademi" class="block px-3 py-2 rounded-md text-base font-medium text-white hover:bg-white/5">Direktori Akademi</a>
      <a href="/berita" class="block px-3 py-2 rounded-md text-base font-medium text-white hover:bg-white/5">Berita & Edukasi</a>
      <div class="pt-2">
        {#if $authStore}
          <a href={$authStore.role === 'ACADEMY_ADMIN' ? '/manager' : '/admin'} class="block w-full text-center px-4 py-2.5 rounded-lg bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-bold">
            {$authStore.role === 'ACADEMY_ADMIN' ? 'Masuk Portal Manajer' : 'Masuk Panel Admin'}
          </a>
        {:else}
          <a href="/login" class="block w-full text-center px-4 py-2.5 rounded-lg bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-bold">
            Masuk Akun (Login)
          </a>
        {/if}
      </div>
    </div>
  {/if}
</nav>

{#if searchModalOpen}
  <GlobalSearchModal isOpen={searchModalOpen} onClose={() => searchModalOpen = false} />
{/if}


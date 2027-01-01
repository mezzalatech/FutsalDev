<script lang="ts">
  import { page } from "$app/stores";
  import { authStore, getDefaultRouteForRole } from "$lib/stores/auth";

  let mobileMenuOpen = false;

  $: currentPath = $page.url.pathname;
</script>

<nav class="fixed top-0 left-0 right-0 z-50 bg-[#fafafa]/95 backdrop-blur-md border-b border-[#0d0d0d]/10 px-6 py-3 transition-all">
  <div class="max-w-[1440px] mx-auto flex items-center justify-between relative">
    
    <!-- Left Navigation Links (Desktop) -->
    <div class="hidden lg:flex items-center space-x-6 text-[13px] font-medium font-host-grotesk tracking-wide uppercase">
      <a 
        href="/" 
        class="transition hover:text-black/60 {currentPath === '/' ? 'text-black font-bold' : 'text-black/80'}"
      >
        Home
      </a>
      <a 
        href="/about" 
        class="transition hover:text-black/60 {currentPath === '/about' ? 'text-black font-bold' : 'text-black/80'}"
      >
        About
      </a>
      <a 
        href="/sports" 
        class="transition hover:text-black/60 {currentPath === '/sports' ? 'text-black font-bold' : 'text-black/80'}"
      >
        Sports
      </a>
      <a 
        href="/members" 
        class="transition hover:text-black/60 {currentPath === '/members' ? 'text-black font-bold' : 'text-black/80'}"
      >
        Members
      </a>
      <a 
        href="/klasemen" 
        class="transition hover:text-black/60 {currentPath === '/klasemen' ? 'text-black font-bold border-b-2 border-black pb-0.5' : 'text-black/80'}"
      >
        Klasemen
      </a>
    </div>

    <!-- Center Logo (Paser Futsal Dev Tilt Warp & Crest) -->
    <div class="lg:absolute lg:left-1/2 lg:-translate-x-1/2 flex items-center">
      <a href="/" class="flex items-center space-x-2.5 text-black hover:opacity-90 transition group">
        <img 
          src="/pfd.jpeg" 
          alt="Paser Futsal Development" 
          class="w-8 h-8 rounded-full object-cover border-2 border-brand-500 shadow-md group-hover:scale-105 transition"
        />
        <div class="flex flex-col">
          <span class="font-tilt-warp text-xl sm:text-2xl uppercase tracking-tight text-navy-950 font-black flex items-center space-x-1">
            <span>PASER</span>
            <span class="text-brand-600">FUTSAL</span>
          </span>
          <span class="text-[9px] font-host-grotesk font-extrabold uppercase tracking-widest text-teal-600 -mt-1 hidden sm:block">
            DEVELOPMENT • PASER
          </span>
        </div>
      </a>
    </div>

    <!-- Right Navigation Links + CTA Button (Desktop) -->
    <div class="hidden lg:flex items-center space-x-6">
      <div class="flex items-center space-x-5 text-[13px] font-medium font-host-grotesk tracking-wide uppercase">
        <a 
          href="/events" 
          class="transition hover:text-black/60 {currentPath === '/events' ? 'text-black font-bold' : 'text-black/80'}"
        >
          Events
        </a>
        <a 
          href="/news" 
          class="transition hover:text-black/60 {currentPath === '/news' ? 'text-black font-bold' : 'text-black/80'}"
        >
          News
        </a>
        <a 
          href="/resources" 
          class="transition hover:text-black/60 {currentPath === '/resources' ? 'text-black font-bold' : 'text-black/80'}"
        >
          Resources
        </a>
        <a 
          href="/contact" 
          class="transition hover:text-black/60 {currentPath === '/contact' ? 'text-black font-bold' : 'text-black/80'}"
        >
          Contact
        </a>
      </div>

      <!-- CTA Button: Become a Member / Portal -->
      <a 
        href="/daftar-pemain" 
        class="text-[12px] font-bold font-host-grotesk uppercase tracking-wide text-brand-600 hover:text-brand-700 transition"
      >
        Daftar Pemain
      </a>
      <a 
        href={$authStore ? getDefaultRouteForRole($authStore.role) : '/login'} 
        class="athletix-btn athletix-btn-primary group"
      >
        <span>{$authStore ? ($authStore.role === 'PLAYER' ? 'Portal Pemain' : 'Portal Admin') : 'Login'}</span>
        <div class="athletix-arrow-circle">
          <!-- Arrow First -->
          <svg class="w-4 h-4 athletix-arrow-icon first" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="7" y1="17" x2="17" y2="7"></line>
            <polyline points="7 7 17 7 17 17"></polyline>
          </svg>
          <!-- Arrow Second -->
          <svg class="w-4 h-4 athletix-arrow-icon second" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="7" y1="17" x2="17" y2="7"></line>
            <polyline points="7 7 17 7 17 17"></polyline>
          </svg>
        </div>
      </a>
    </div>

    <!-- Mobile Hamburger Button -->
    <div class="lg:hidden flex items-center space-x-3">
      <a 
        href="/login"
        class="px-3 py-1.5 rounded-full bg-black text-white text-xs font-bold font-host-grotesk uppercase"
      >
        Login
      </a>
      <button 
        type="button"
        on:click={() => mobileMenuOpen = !mobileMenuOpen}
        class="w-10 h-10 rounded-full bg-black/5 flex flex-col items-center justify-center space-y-1 text-black focus:outline-none"
        aria-label="Toggle Menu"
      >
        <span class="w-5 h-0.5 bg-black transition-transform {mobileMenuOpen ? 'rotate-45 translate-y-1.5' : ''}"></span>
        <span class="w-5 h-0.5 bg-black transition-opacity {mobileMenuOpen ? 'opacity-0' : ''}"></span>
        <span class="w-5 h-0.5 bg-black transition-transform {mobileMenuOpen ? '-rotate-45 -translate-y-1.5' : ''}"></span>
      </button>
    </div>

  </div>

  <!-- Mobile Drawer Menu -->
  {#if mobileMenuOpen}
    <div class="lg:hidden mt-3 pt-3 border-t border-black/10 flex flex-col space-y-3 font-host-grotesk text-sm font-medium uppercase tracking-wide">
      <a href="/" on:click={() => mobileMenuOpen = false} class="py-1 text-black hover:text-black/60">Home</a>
      <a href="/about" on:click={() => mobileMenuOpen = false} class="py-1 text-black hover:text-black/60">About</a>
      <a href="/sports" on:click={() => mobileMenuOpen = false} class="py-1 text-black hover:text-black/60">Sports</a>
      <a href="/members" on:click={() => mobileMenuOpen = false} class="py-1 text-black hover:text-black/60">Members</a>
      <a href="/klasemen" on:click={() => mobileMenuOpen = false} class="py-1 text-black font-bold">Klasemen & Top Skor</a>
      <a href="/events" on:click={() => mobileMenuOpen = false} class="py-1 text-black hover:text-black/60">Events</a>
      <a href="/news" on:click={() => mobileMenuOpen = false} class="py-1 text-black hover:text-black/60">News</a>
      <a href="/resources" on:click={() => mobileMenuOpen = false} class="py-1 text-black hover:text-black/60">Resources</a>
      <a href="/contact" on:click={() => mobileMenuOpen = false} class="py-1 text-black hover:text-black/60">Contact</a>
      <a href="/daftar-pemain" on:click={() => mobileMenuOpen = false} class="py-1 text-brand-600 font-bold">Daftar Akun Pemain</a>
      <a href={$authStore ? getDefaultRouteForRole($authStore.role) : '/login'} on:click={() => mobileMenuOpen = false} class="py-1 text-navy-900 font-bold">{$authStore ? ($authStore.role === 'PLAYER' ? 'Portal Pemain' : 'Dashboard Admin') : 'Login'}</a>
    </div>
  {/if}
</nav>

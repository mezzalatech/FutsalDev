<script lang="ts">
  import { authStore } from "$lib/stores/auth";
</script>

<footer class="bg-[#0d0d0d] text-[#fafafa] pt-16 pb-12 px-6 border-t border-black/10">
  <div class="max-w-[1440px] mx-auto space-y-16">
    
    <!-- 4 Menu Columns -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12">
      
      <!-- 1. Organization -->
      <div class="space-y-4">
        <span class="text-xs font-semibold text-white/50 uppercase tracking-widest font-host-grotesk block">
          Organization
        </span>
        <ul class="space-y-2.5 font-host-grotesk text-sm">
          <li><a href="/" class="text-white hover:text-white/70 transition">Home</a></li>
          <li><a href="/about" class="text-white hover:text-white/70 transition">About</a></li>
          <li><a href="/sports" class="text-white hover:text-white/70 transition">Sports</a></li>
          <li><a href="/members" class="text-white hover:text-white/70 transition">Members</a></li>
        </ul>
      </div>

      <!-- 2. Information -->
      <div class="space-y-4">
        <span class="text-xs font-semibold text-white/50 uppercase tracking-widest font-host-grotesk block">
          Information
        </span>
        <ul class="space-y-2.5 font-host-grotesk text-sm">
          <li><a href="/events" class="text-white hover:text-white/70 transition font-bold">Events</a></li>
          <li><a href="/news" class="text-white hover:text-white/70 transition">News</a></li>
          <li><a href="/resources" class="text-white hover:text-white/70 transition">Resources</a></li>
          <li><a href="/contact" class="text-white hover:text-white/70 transition">Contact</a></li>
        </ul>
      </div>

      <!-- 3. Follow -->
      <div class="space-y-4">
        <span class="text-xs font-semibold text-white/50 uppercase tracking-widest font-host-grotesk block">
          Follow
        </span>
        <ul class="space-y-2.5 font-host-grotesk text-sm">
          <li><a href="https://facebook.com" target="_blank" rel="noopener noreferrer" class="text-white hover:text-white/70 transition">Facebook</a></li>
          <li><a href="https://instagram.com" target="_blank" rel="noopener noreferrer" class="text-white hover:text-white/70 transition">Instagram</a></li>
          <li><a href="https://x.com" target="_blank" rel="noopener noreferrer" class="text-white hover:text-white/70 transition">X (Twitter)</a></li>
          <li><a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" class="text-white hover:text-white/70 transition">LinkedIn</a></li>
        </ul>
      </div>

      <!-- 4. Explore & Portals -->
      <div class="space-y-4">
        <span class="text-xs font-semibold text-white/50 uppercase tracking-widest font-host-grotesk block">
          Portals & Explore
        </span>
        <ul class="space-y-2.5 font-host-grotesk text-sm">
          <li><a href="/admin" class="text-white hover:text-white/70 transition">Admin AFI Dashboard</a></li>
          <li><a href="/manager" class="text-white hover:text-white/70 transition">Portal Manajer Tim</a></li>
          <li><a href="/klasemen" class="text-white hover:text-white/70 transition">Klasemen & Jadwal</a></li>
          <li><a href="/login" class="text-white hover:text-white/70 transition">Login Pengurus</a></li>
        </ul>
      </div>

    </div>

    <!-- Bottom Legal Bar -->
    <div class="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6">
      <div class="flex items-center space-x-6 text-xs text-white/70 font-host-grotesk">
        <span>© 2026 Athletix. All rights reserved.</span>
        <a href="/privacy-policy" class="hover:text-white transition">Privacy Policy</a>
      </div>

      <!-- Bottom Button -->
      <a 
        href="/login" 
        class="athletix-btn athletix-btn-light group"
      >
        <span>Become a Member</span>
        <div class="athletix-arrow-circle">
          <svg class="w-4 h-4 athletix-arrow-icon first" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="7" y1="17" x2="17" y2="7"></line>
            <polyline points="7 7 17 7 17 17"></polyline>
          </svg>
          <svg class="w-4 h-4 athletix-arrow-icon second" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="7" y1="17" x2="17" y2="7"></line>
            <polyline points="7 7 17 7 17 17"></polyline>
          </svg>
        </div>
      </a>
    </div>

  </div>
</footer>

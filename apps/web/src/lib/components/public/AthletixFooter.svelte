<script lang="ts">
  import { authStore } from "$lib/stores/auth";
</script>

<footer class="bg-gradient-to-b from-[#06142e] to-[#020712] text-[#fafafa] pt-16 pb-12 px-6 border-t border-brand-500/20">
  <div class="max-w-[1440px] mx-auto space-y-16">
    
    <!-- Top Branding Row -->
    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-8 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        <img src="/pfd.jpeg" alt="PFD Logo" class="w-10 h-10 rounded-full object-cover border-2 border-brand-400 shadow-lg shadow-brand-500/30" />
        <div>
          <span class="font-tilt-warp text-2xl uppercase tracking-tight text-white flex items-center space-x-1.5">
            <span>PASER</span>
            <span class="text-brand-400">FUTSAL</span>
            <span class="text-teal-400">DEV</span>
          </span>
          <p class="text-[11px] font-host-grotesk text-teal-200/60 font-semibold">
            Pusat Kompetisi Resmi Pembinaan Futsal Usia Dini & Remaja Kabupaten Paser
          </p>
        </div>
      </div>

      <div class="flex items-center space-x-2">
        <span class="px-3 py-1 rounded-full bg-brand-500/15 text-brand-300 text-xs font-bold font-host-grotesk border border-brand-400/30">
          🏆 LIGA PASER 2026
        </span>
        <span class="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-bold font-host-grotesk border border-emerald-400/30">
          ✓ 10 KLUB RESMI
        </span>
      </div>
    </div>

    <!-- 4 Menu Columns -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12">
      
      <!-- 1. Menu Kompetisi -->
      <div class="space-y-4">
        <span class="text-xs font-bold text-brand-300 uppercase tracking-widest font-host-grotesk block">
          Kompetisi & Jadwal
        </span>
        <ul class="space-y-2.5 font-host-grotesk text-sm">
          <li><a href="/sports" class="text-white/80 hover:text-brand-300 transition font-bold">⚽ Match Center & Live Score</a></li>
          <li><a href="/klasemen" class="text-white/80 hover:text-brand-300 transition font-bold">📊 Klasemen Liga 10 Tim</a></li>
          <li><a href="/events" class="text-white/80 hover:text-brand-300 transition">📅 Kalender Turnamen</a></li>
          <li><a href="/members" class="text-white/80 hover:text-brand-300 transition">🛡️ 10 Akademi Peserta</a></li>
        </ul>
      </div>

      <!-- 2. Informasi & Dokumen -->
      <div class="space-y-4">
        <span class="text-xs font-bold text-brand-300 uppercase tracking-widest font-host-grotesk block">
          Media & Dokumen
        </span>
        <ul class="space-y-2.5 font-host-grotesk text-sm">
          <li><a href="/news" class="text-white/80 hover:text-brand-300 transition">📰 Berita & Siaran Pers</a></li>
          <li><a href="/resources" class="text-white/80 hover:text-brand-300 transition">📁 Unduh Regulasi & Formulir DSP</a></li>
          <li><a href="/about" class="text-white/80 hover:text-brand-300 transition">ℹ️ Profil Asosiasi & Visi</a></li>
          <li><a href="/contact" class="text-white/80 hover:text-brand-300 transition">📬 Hubungi Sekretariat</a></li>
        </ul>
      </div>

      <!-- 3. Media Sosial & Komunitas -->
      <div class="space-y-4">
        <span class="text-xs font-bold text-brand-300 uppercase tracking-widest font-host-grotesk block">
          Ikuti Kami
        </span>
        <ul class="space-y-2.5 font-host-grotesk text-sm">
          <li><a href="https://instagram.com" target="_blank" rel="noopener noreferrer" class="text-white/80 hover:text-brand-300 transition">📸 Instagram (@futsalpaser)</a></li>
          <li><a href="https://facebook.com" target="_blank" rel="noopener noreferrer" class="text-white/80 hover:text-brand-300 transition">👥 Facebook Fanspage</a></li>
          <li><a href="https://youtube.com" target="_blank" rel="noopener noreferrer" class="text-white/80 hover:text-brand-300 transition">▶️ YouTube Streaming</a></li>
          <li><a href="https://x.com" target="_blank" rel="noopener noreferrer" class="text-white/80 hover:text-brand-300 transition">🐦 X (Twitter) AFI Paser</a></li>
        </ul>
      </div>

      <!-- 4. Akses Portal & Sistem -->
      <div class="space-y-4">
        <span class="text-xs font-bold text-brand-300 uppercase tracking-widest font-host-grotesk block">
          Portal & Operator
        </span>
        <ul class="space-y-2.5 font-host-grotesk text-sm">
          <li><a href="/admin" class="text-brand-300 hover:text-brand-200 transition font-bold">👑 Admin AFI Panel</a></li>
          <li><a href="/manager" class="text-amber-300 hover:text-amber-200 transition font-bold">🛡️ Portal Manajer Tim (DSP)</a></li>
          <li><a href="/admin/pertandingan" class="text-teal-300 hover:text-teal-200 transition">⚖️ Wasit & Live Match Logger</a></li>
          <li><a href="/login" class="text-white/80 hover:text-brand-300 transition">🔑 Masuk Akun Pengurus</a></li>
        </ul>
      </div>

    </div>

    <!-- Bottom Legal Bar -->
    <div class="pt-8 border-t border-brand-500/15 flex flex-col sm:flex-row items-center justify-between gap-6">
      <div class="flex items-center space-x-6 text-xs text-teal-200/70 font-host-grotesk">
        <span>© 2026 Paser Futsal Development. Seluruh Hak Cipta Dilindungi.</span>
        <a href="/about" class="hover:text-white transition">Regulasi & Lisensi</a>
      </div>

      <!-- Bottom Button in Sapphire Pride -->
      <a 
        href="/login" 
        class="athletix-btn athletix-btn-primary group"
      >
        <span>Masuk Portal Pengurus</span>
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

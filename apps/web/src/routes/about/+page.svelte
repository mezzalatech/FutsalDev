<script lang="ts">
  import { academiesStore, playersStore, venuesStore } from "$lib/stores/futsal";
</script>

<svelte:head>
  <title>Tentang Kami | Paser Futsal Development</title>
  <meta name="description" content="Profil resmi Paser Futsal Development, visi pembinaan usia dini, dan struktur kepengurusan kompetisi futsal Kabupaten Paser." />
</svelte:head>

<div class="relative w-full overflow-hidden bg-[#fafafa] min-h-screen pt-24 pb-20 px-6">
  <div class="max-w-[1440px] mx-auto space-y-16">
    
    <!-- Hero Header -->
    <div class="bg-[#0d0d0d] text-[#fafafa] rounded-3xl p-8 sm:p-16 shadow-2xl space-y-6 max-w-5xl">
      <div class="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-semibold uppercase tracking-wider font-host-grotesk border border-white/15">
        <span>⚽ Profil Asosiasi & Visi Pembinaan</span>
      </div>
      <h1 class="font-tilt-warp text-3xl sm:text-6xl uppercase tracking-tight text-white leading-tight">
        Membangun Generasi Emas Futsal Paser
      </h1>
      <p class="font-host-grotesk text-white/70 text-base sm:text-lg max-w-3xl leading-relaxed">
        Paser Futsal Development adalah wadah resmi pengembangan talenta futsal usia dini dan remaja di Kabupaten Paser, Kalimantan Timur. Kami menerapkan standar kompetisi berlisensi AFC, digitalisasi berita acara pertandingan, dan screening dokumen atlet yang transparan.
      </p>
    </div>

    <!-- Core Pillars Grid -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
      
      <div class="bg-white p-8 rounded-3xl border border-black/10 shadow-sm space-y-4">
        <div class="w-12 h-12 rounded-2xl bg-[#c6a6ff] text-black font-tilt-warp text-2xl flex items-center justify-center">
          🏆
        </div>
        <h3 class="font-tilt-warp text-2xl uppercase tracking-tight text-black">Kompetisi Berjenjang</h3>
        <p class="font-host-grotesk text-black/70 text-sm leading-relaxed">
          Menggelar liga 10 tim berformat Home & Away (Pekan 1 s/d 18) untuk memberikan menit bermain optimal kepada atlet muda U-14 dan U-16.
        </p>
      </div>

      <div class="bg-white p-8 rounded-3xl border border-black/10 shadow-sm space-y-4">
        <div class="w-12 h-12 rounded-2xl bg-black text-white font-tilt-warp text-2xl flex items-center justify-center">
          🎓
        </div>
        <h3 class="font-tilt-warp text-2xl uppercase tracking-tight text-black">Standardisasi Pelatih</h3>
        <p class="font-host-grotesk text-black/70 text-sm leading-relaxed">
          Mewajibkan seluruh pelatih kepala akademi memiliki lisensi resmi AFC Level 1/2 atau Level 1 Nasional FFI guna menjamin kurikulum taktik modern.
        </p>
      </div>

      <div class="bg-white p-8 rounded-3xl border border-black/10 shadow-sm space-y-4">
        <div class="w-12 h-12 rounded-2xl bg-[#cc1c4b] text-white font-tilt-warp text-2xl flex items-center justify-center">
          🛡️
        </div>
        <h3 class="font-tilt-warp text-2xl uppercase tracking-tight text-black">Integritas & Fairplay</h3>
        <p class="font-host-grotesk text-black/70 text-sm leading-relaxed">
          Screening keaslian NISN, Akte Kelahiran, dan Kartu Keluarga berbasis sistem cloud untuk memberantas manipulasi usia (pencurian umur).
        </p>
      </div>

    </div>

    <!-- Stats & Infrastructure Row -->
    <div class="bg-white rounded-3xl p-8 sm:p-12 border border-black/10 shadow-lg grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
      <div class="space-y-1">
        <div class="font-tilt-warp text-4xl sm:text-5xl text-black">{$academiesStore.length}</div>
        <div class="text-xs font-bold text-black/50 font-host-grotesk uppercase">Akademi Anggota</div>
      </div>
      <div class="space-y-1">
        <div class="font-tilt-warp text-4xl sm:text-5xl text-black">{$playersStore.length}+</div>
        <div class="text-xs font-bold text-black/50 font-host-grotesk uppercase">Pemain Terverifikasi</div>
      </div>
      <div class="space-y-1">
        <div class="font-tilt-warp text-4xl sm:text-5xl text-black">18</div>
        <div class="text-xs font-bold text-black/50 font-host-grotesk uppercase">Pekan Pertandingan</div>
      </div>
      <div class="space-y-1">
        <div class="font-tilt-warp text-4xl sm:text-5xl text-black">{$venuesStore.length}</div>
        <div class="text-xs font-bold text-black/50 font-host-grotesk uppercase">GOR & Arena Standar</div>
      </div>
    </div>

    <!-- Committee & Secretariat -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div class="bg-white p-8 rounded-3xl border border-black/10 space-y-4">
        <h3 class="font-tilt-warp text-2xl text-black">Sekretariat Asosiasi</h3>
        <p class="font-host-grotesk text-black/70 text-sm leading-relaxed">
          📍 GOR Sadurengas, Jl. Kesuma Bangsa Km. 5, Tanah Grogot, Kabupaten Paser, Kalimantan Timur 76251.
        </p>
        <div class="text-xs font-host-grotesk space-y-1 text-black/60 pt-2 border-t border-black/10">
          <div>📧 Email: <strong class="text-black">sekretariat@futsalpaser.id</strong></div>
          <div>📱 Telepon / WA: <strong class="text-black">0853-5055-4113</strong></div>
        </div>
      </div>

      <div class="bg-white p-8 rounded-3xl border border-black/10 space-y-4">
        <h3 class="font-tilt-warp text-2xl text-black">Komisi Pertandingan & Disiplin</h3>
        <p class="font-host-grotesk text-black/70 text-sm leading-relaxed">
          Mengawasi jalannya regulasi pertandingan, penugasan wasit bersertifikasi FFI, validasi DSP digital sebelum kick-off, serta sidang komisi disiplin.
        </p>
        <div class="pt-2">
          <a href="/login" class="text-xs font-bold text-rose-600 uppercase font-host-grotesk hover:underline">
            Login Portal Pengurus & Wasit →
          </a>
        </div>
      </div>
    </div>

  </div>
</div>

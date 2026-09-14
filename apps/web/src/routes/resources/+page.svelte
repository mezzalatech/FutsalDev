<script lang="ts">
  const resourcesList = [
    {
      title: "Regulasi Resmi Liga Paser Futsal U-16 2026",
      desc: "Buku peraturan resmi kompetisi sistem 10 tim Home-Away, format poin, sanksi kartu, dan aturan pergantian pemain.",
      category: "REGULASI",
      fileType: "PDF • 2.4 MB",
      icon: "📘"
    },
    {
      title: "Format Formulir DSP (Daftar Susunan Pemain)",
      desc: "Lembar susunan 20 pemain dan 5 official resmi pertandingan untuk dicetak atau diisi manual.",
      category: "FORMULIR",
      fileType: "PDF / DOCX • 850 KB",
      icon: "📋"
    },
    {
      title: "Petunjuk Teknis Screening Dokumen Atlet & NISN",
      desc: "Pedoman verifikasi keaslian akte kelahiran, kartu keluarga, dan NISN Kementerian Pendidikan untuk manajer tim.",
      category: "PANDUAN",
      fileType: "PDF • 1.1 MB",
      icon: "🔍"
    },
    {
      title: "FIFA Futsal Laws of the Game 2025/2026 (Bahasa Indonesia)",
      desc: "Buku pedoman peraturan pertandingan futsal resmi FIFA & FFI (5-foul accumulator, akumulasi kartu kuning/merah, timeout).",
      category: "WASIT & LAW",
      fileType: "PDF • 5.6 MB",
      icon: "⚖️"
    },
  ];
</script>

<svelte:head>
  <title>Pusat Unduhan & Dokumen Regulasi | Paser Futsal Dev</title>
</svelte:head>

<div class="relative w-full overflow-hidden bg-[#fafafa] min-h-screen pt-24 pb-20 px-6">
  <div class="max-w-[1440px] mx-auto space-y-12">
    
    <!-- Hero Header -->
    <div class="bg-[#0d0d0d] text-[#fafafa] rounded-3xl p-8 sm:p-12 shadow-2xl space-y-4">
      <div class="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-semibold uppercase tracking-wider font-host-grotesk border border-white/15">
        <span>📁 Pusat Regulasi & Formulir</span>
      </div>
      <h1 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-white">
        Dokumen & Regulasi Resmi
      </h1>
      <p class="font-host-grotesk text-white/70 text-base max-w-2xl">
        Unduh dokumen resmi peraturan kompetisi, formulir pendaftaran, pedoman screening atlet, serta buku panduan futsal.
      </p>
    </div>

    <!-- Resources Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      {#each resourcesList as res}
        <div class="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 shadow-sm hover:shadow-xl transition space-y-6 flex flex-col justify-between">
          <div class="space-y-4 font-host-grotesk">
            <div class="flex items-center justify-between">
              <span class="text-3xl">{res.icon}</span>
              <span class="athletix-pill">{res.category}</span>
            </div>
            <div>
              <h3 class="font-tilt-warp text-2xl uppercase tracking-tight text-black">{res.title}</h3>
              <p class="text-xs text-black/70 mt-2 leading-relaxed">{res.desc}</p>
            </div>
          </div>

          <div class="pt-4 border-t border-black/10 flex items-center justify-between text-xs font-host-grotesk">
            <span class="text-black/50 font-mono font-bold">{res.fileType}</span>
            <button 
              type="button" 
              on:click={() => alert(`Mengunduh berkas: ${res.title}`)}
              class="px-4 py-2 rounded-xl bg-black text-white font-bold uppercase hover:bg-black/80 transition"
            >
              Unduh Berkas ⬇
            </button>
          </div>
        </div>
      {/each}
    </div>

  </div>
</div>

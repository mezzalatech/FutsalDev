<script lang="ts">
  let name = "";
  let email = "";
  let phone = "";
  let subject = "PENDAFTARAN_KLUB";
  let message = "";
  let isSubmitted = false;

  function handleSubmit() {
    if (!name || !email || !message) {
      alert("Mohon lengkapi formulir.");
      return;
    }
    isSubmitted = true;
  }
</script>

<svelte:head>
  <title>Hubungi Kami | Paser Futsal Development</title>
  <meta name="description" content="Hubungi sekretariat Paser Futsal Development untuk informasi pendaftaran klub, rekomendasi turnamen, dan sponsorship." />
</svelte:head>

<div class="relative w-full overflow-hidden bg-[#fafafa] min-h-screen pt-24 pb-20 px-6">
  <div class="max-w-[1440px] mx-auto space-y-12">
    
    <!-- Hero Header -->
    <div class="bg-[#0d0d0d] text-[#fafafa] rounded-3xl p-8 sm:p-12 shadow-2xl space-y-4">
      <div class="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-semibold uppercase tracking-wider font-host-grotesk border border-white/15">
        <span>📬 Layanan Sekretariat & Bantuan</span>
      </div>
      <h1 class="font-tilt-warp text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight text-white">
        Hubungi Tim Panitia
      </h1>
      <p class="font-host-grotesk text-white/70 text-base max-w-2xl">
        Kirimkan pertanyaan terkait keanggotaan akademi baru, jadwal kompetisi, izin rekomendasi turnamen, atau kemitraan media dan sponsor.
      </p>
    </div>

    <!-- Contact Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      
      <!-- Contact Info Card (1 Column) -->
      <div class="bg-white p-8 rounded-3xl border border-black/10 shadow-sm space-y-8 flex flex-col justify-between">
        <div class="space-y-6 font-host-grotesk">
          <h3 class="font-tilt-warp text-2xl uppercase tracking-tight text-black">Informasi Kontak</h3>
          
          <div class="space-y-4 text-sm text-black/70">
            <div class="space-y-1">
              <span class="text-xs font-bold text-black/40 uppercase block">Alamat Sekretariat:</span>
              <p class="font-medium text-black">GOR Sadurengas, Jl. Kesuma Bangsa Km. 5, Tanah Grogot, Kabupaten Paser, Kalimantan Timur 76251</p>
            </div>

            <div class="space-y-1">
              <span class="text-xs font-bold text-black/40 uppercase block">WhatsApp / Hotline:</span>
              <p class="font-bold text-black text-base font-mono">0853-5055-4113</p>
            </div>

            <div class="space-y-1">
              <span class="text-xs font-bold text-black/40 uppercase block">Email Resmi:</span>
              <p class="font-bold text-black font-mono">sekretariat@futsalpaser.id</p>
            </div>

            <div class="space-y-1">
              <span class="text-xs font-bold text-black/40 uppercase block">Jam Operasional Sekretariat:</span>
              <p class="font-medium text-black">Senin – Sabtu: 08.00 – 17.00 WITA<br/>(Pertandingan Liga: Sabtu & Minggu)</p>
            </div>
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-[#fafafa] border border-black/5 text-xs font-host-grotesk space-y-2">
          <span class="font-bold text-black block">Akun Pengurus & Manajer:</span>
          <p class="text-black/60">Untuk login DSP match sheet, gunakan tombol masuk portal di bawah.</p>
          <a href="/login" class="inline-block font-bold text-rose-600 hover:underline">
            Masuk ke Portal Login →
          </a>
        </div>
      </div>

      <!-- Contact Form (2 Columns) -->
      <div class="lg:col-span-2 bg-white p-8 sm:p-12 rounded-3xl border border-black/10 shadow-sm space-y-6">
        <div>
          <h3 class="font-tilt-warp text-2xl sm:text-3xl text-black">Kirim Pesan / Permohonan</h3>
          <p class="text-xs text-black/60 font-host-grotesk mt-1">Panitia akan merespons pesan Anda dalam 1x24 jam kerja.</p>
        </div>

        {#if isSubmitted}
          <div class="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
            <span class="text-3xl">✅</span>
            <h4 class="font-tilt-warp text-xl text-emerald-900">Pesan Berhasil Terkirim!</h4>
            <p class="text-xs text-emerald-800 font-host-grotesk">
              Terima kasih, <strong>{name}</strong>. Tim panitia sekretariat Paser Futsal Dev akan segera menghubungi Anda melalui WhatsApp atau email yang dicantumkan.
            </p>
            <button 
              type="button" 
              on:click={() => isSubmitted = false}
              class="mt-4 px-5 py-2 rounded-full bg-black text-white font-host-grotesk text-xs font-bold uppercase"
            >
              Kirim Pesan Lain
            </button>
          </div>
        {:else}
          <form on:submit|preventDefault={handleSubmit} class="space-y-4 font-host-grotesk text-xs">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <label class="font-bold text-black block">Nama Lengkap / Penanggung Jawab: *</label>
                <input 
                  type="text" 
                  bind:value={name} 
                  required
                  placeholder="Contoh: Hendra Wijaya"
                  class="w-full bg-[#fafafa] border border-black/15 rounded-xl px-3.5 py-2.5 text-black text-xs focus:outline-none focus:border-black"
                />
              </div>

              <div class="space-y-1.5">
                <label class="font-bold text-black block">Nomor WhatsApp / HP: *</label>
                <input 
                  type="text" 
                  bind:value={phone} 
                  required
                  placeholder="Contoh: 0812-3456-7890"
                  class="w-full bg-[#fafafa] border border-black/15 rounded-xl px-3.5 py-2.5 text-black text-xs focus:outline-none focus:border-black"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <label class="font-bold text-black block">Email: *</label>
                <input 
                  type="email" 
                  bind:value={email} 
                  required
                  placeholder="Contoh: manager@tpfa.id"
                  class="w-full bg-[#fafafa] border border-black/15 rounded-xl px-3.5 py-2.5 text-black text-xs focus:outline-none focus:border-black"
                />
              </div>

              <div class="space-y-1.5">
                <label class="font-bold text-black block">Kategori Keperluan: *</label>
                <select 
                  bind:value={subject}
                  class="w-full bg-[#fafafa] border border-black/15 rounded-xl px-3.5 py-2.5 text-black text-xs font-bold focus:outline-none focus:border-black"
                >
                  <option value="PENDAFTARAN_KLUB">Pendaftaran Klub / Akademi Baru</option>
                  <option value="REKOMENDASI_TURNAMEN">Permohonan Izin / Rekomendasi Turnamen</option>
                  <option value="WASIT_PERANGKAT">Permintaan Perangkat Pertandingan & Wasit</option>
                  <option value="SPONSORSHIP">Kerjasama Sponsor & Media Partner</option>
                  <option value="LAINNYA">Pertanyaan Umum Lainnya</option>
                </select>
              </div>
            </div>

            <div class="space-y-1.5">
              <label class="font-bold text-black block">Pesan / Rincian Pengajuan: *</label>
              <textarea 
                rows="4" 
                bind:value={message} 
                required
                placeholder="Tuliskan rincian pertanyaan atau data pengajuan klub Anda di sini..."
                class="w-full bg-[#fafafa] border border-black/15 rounded-xl p-3.5 text-black text-xs focus:outline-none focus:border-black"
              ></textarea>
            </div>

            <button 
              type="submit"
              class="w-full sm:w-auto px-8 py-3 rounded-full bg-black text-white font-host-grotesk text-xs font-bold uppercase tracking-wider hover:bg-black/80 transition"
            >
              Kirim Pesan ke Panitia →
            </button>
          </form>
        {/if}
      </div>

    </div>

  </div>
</div>

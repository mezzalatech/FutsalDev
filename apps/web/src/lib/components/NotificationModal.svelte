<script lang="ts">
  export let isOpen = false;
  export let onClose: () => void;
  export let targetRecipient = "Coach Aryanto (0812-3456-7890)";
  export let recipientClub = "Vamos Futsal Academy";
  export let messageType: "VERIFICATION" | "SCHEDULE" | "CARD_BAN" | "CUSTOM" = "VERIFICATION";

  let templateTitle = "Verifikasi Berkas Pemain";
  let targetPhone = "081234567890";
  let messageBody = `Halo Coach Aryanto (Vamos Futsal Academy),\n\nBerkas pendaftaran atlet Anda a.n. *Faris Alfaridzi* telah berhasil *DISETUJUI & DIVERIFIKASI* oleh Sekretariat AAFI Nasional.\n\nKTA Digital dan ID Card atlet telah aktif dan dapat dicetak melalui portal manajer.\n\nSalam,\nSekretariat AAFI Nasional 🏆`;
  let sending = false;
  let sentSuccess = false;

  function applyTemplate(type: typeof messageType) {
    messageType = type;
    if (type === "VERIFICATION") {
      templateTitle = "Verifikasi Berkas Pemain";
      messageBody = `Halo ${targetRecipient},\n\nBerkas pendaftaran atlet Anda a.n. *Faris Alfaridzi* telah berhasil *DISETUJUI & DIVERIFIKASI* oleh Sekretariat AAFI Nasional.\n\nKTA Digital dan ID Card atlet telah aktif dan dapat dicetak melalui portal manajer.\n\nSalam,\nSekretariat AAFI Nasional 🏆`;
    } else if (type === "SCHEDULE") {
      templateTitle = "Pemberitahuan Perubahan Jadwal Match";
      messageBody = `PEMBERITAHUAN JADWAL MATCH AAFI 2026\n\nYth. Manajer ${recipientClub},\n\nJadwal laga Pekan 6 antara:\n*${recipientClub} vs Black Steel FC*\nTelah dijadwalkan pada:\n📅 Sabtu, 19 September 2026\n⏰ 15:30 WIB\n📍 GOR Futsal Simprug\n\nHarap hadir di venue 45 menit sebelum kick-off untuk screening DSP.\n\nPanpel AAFI`;
    } else if (type === "CARD_BAN") {
      templateTitle = "Pemberitahuan Sanksi & Suspensi Kartu";
      messageBody = `PERINGATAN SANKSI DISIPLIN AAFI\n\nYth. Manajer ${recipientClub},\n\nBerdasarkan rekapitulasi Match Commissioner, atlet Anda:\nNama: *Rizky Ramadhan (#7)*\nSanksi: *Larangan Bermain 1 Pertandingan (Pekan 6)*\nAlasan: Akumulasi 2 Kartu Kuning\n\nHarap dipatuhi demi ketertiban fairplay liga.`;
    }
  }

  function handleSend() {
    sending = true;
    setTimeout(() => {
      sending = false;
      sentSuccess = true;
      setTimeout(() => {
        sentSuccess = false;
        onClose();
      }, 1500);
    }, 1000);
  }
</script>

{#if isOpen}
  <div class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-md">
    <div class="glass-panel max-w-lg w-full rounded-3xl border border-brand-500/30 shadow-2xl p-6 space-y-4 relative">
      <!-- Header -->
      <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
        <div class="flex items-center space-x-2.5">
          <span class="text-2xl text-emerald-400">📲</span>
          <div>
            <h3 class="text-base font-bold text-white font-heading">WhatsApp Gateway & Notification Simulator</h3>
            <p class="text-[11px] text-teal-200/60">Kirim notifikasi otomatis ke nomor WhatsApp pengurus tim</p>
          </div>
        </div>
        <button on:click={onClose} class="text-teal-200/60 hover:text-white">✕</button>
      </div>

      <!-- Quick Template Selector -->
      <div class="space-y-1.5 text-xs">
        <span class="text-teal-300/70 font-semibold block">Pilih Template Pesan:</span>
        <div class="grid grid-cols-3 gap-2">
          <button 
            on:click={() => applyTemplate("VERIFICATION")}
            class="p-2 rounded-xl border text-left transition text-[11px] font-bold {messageType === 'VERIFICATION' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'bg-navy-900 border-brand-500/20 text-teal-200/70'}"
          >
            ✅ Berkas ACC
          </button>
          <button 
            on:click={() => applyTemplate("SCHEDULE")}
            class="p-2 rounded-xl border text-left transition text-[11px] font-bold {messageType === 'SCHEDULE' ? 'bg-brand-500/20 border-brand-400 text-brand-300' : 'bg-navy-900 border-brand-500/20 text-teal-200/70'}"
          >
            📅 Jadwal Laga
          </button>
          <button 
            on:click={() => applyTemplate("CARD_BAN")}
            class="p-2 rounded-xl border text-left transition text-[11px] font-bold {messageType === 'CARD_BAN' ? 'bg-rose-500/20 border-rose-400 text-rose-300' : 'bg-navy-900 border-brand-500/20 text-teal-200/70'}"
          >
            🚫 Sanksi Kartu
          </button>
        </div>
      </div>

      <!-- WhatsApp Chat Preview Mockup -->
      <div class="p-4 rounded-2xl bg-[#0b141a] border border-emerald-500/30 space-y-3 shadow-inner">
        <div class="flex items-center justify-between pb-2 border-b border-emerald-500/10 text-[11px]">
          <div class="flex items-center space-x-2 text-emerald-300 font-bold">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>AAFI Official Gateway (WA Verified API)</span>
          </div>
          <span class="text-teal-300/50 font-mono">Simulasi API</span>
        </div>

        <div class="bg-[#202c33] p-3 rounded-2xl text-xs text-[#e9edef] whitespace-pre-line shadow border border-white/5 font-sans leading-relaxed">
          {messageBody}
        </div>

        <div class="text-[10px] text-teal-300/40 text-right">
          Penerima: <strong>{targetRecipient}</strong>
        </div>
      </div>

      {#if sentSuccess}
        <div class="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold text-center">
          ✓ Pesan WhatsApp Resmi Berhasil Terkirim!
        </div>
      {/if}

      <!-- Actions -->
      <div class="flex space-x-2 pt-1 text-xs">
        <button 
          on:click={onClose}
          class="w-1/3 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 font-bold transition border border-brand-500/20"
        >
          Tutup
        </button>
        <button 
          on:click={handleSend}
          disabled={sending}
          class="w-2/3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-navy-950 font-black shadow-lg shadow-emerald-500/25 transition flex items-center justify-center space-x-1.5"
        >
          <span>{sending ? 'Mengirim...' : '🚀 Kirim WhatsApp Sekarang'}</span>
        </button>
      </div>

    </div>
  </div>
{/if}

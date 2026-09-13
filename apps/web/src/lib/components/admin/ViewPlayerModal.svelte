<script lang="ts">
  import type { Player } from "../../types";
  import { validatePlayerAge } from "../../age-validator";
  import { teamsStore, playersStore } from "../../stores/futsal";
  import { updatePlayerApi } from "../../api";
  import DrivePhotoModal from "./DrivePhotoModal.svelte";

  export let player: Player;
  export let onClose: () => void = () => {};
  export let onEdit: (player: Player) => void = () => {};
  export let onDelete: (player: Player) => void = () => {};
  export let onOpenKta: (player: Player) => void = () => {};
  export let onOpenRadar: (player: Player) => void = () => {};

  let showPhotoModal = false;

  async function handlePhotoUpdated(newUrl: string) {
    player = { ...player, photoUrl: newUrl };
    playersStore.update(list => list.map(p => p.id === player.id ? { ...p, photoUrl: newUrl } : p));
    try {
      await updatePlayerApi(player.id, { photoUrl: newUrl });
    } catch {
      // offline fallback
    }
  }

  $: team = $teamsStore.find(t => t.id === player.teamId);
  $: targetCategory = team?.ageCategory || "U16";
  $: ageValidation = validatePlayerAge(player.birthDate, targetCategory);

  // Multi-team presence
  $: otherEnrollments = $playersStore.filter(p => {
    const matchNisn = player.nisn && p.nisn && p.nisn.trim() === player.nisn.trim() && player.nisn.trim().length > 3;
    const matchName = p.fullName.trim().toLowerCase() === player.fullName.trim().toLowerCase();
    return (matchNisn || matchName) && p.id !== player.id;
  });
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
  <div class="glass-panel max-w-xl w-full rounded-3xl p-6 sm:p-8 border border-brand-500/30 shadow-2xl space-y-6 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-start pb-4 border-b border-brand-500/15">
      <div class="flex items-center space-x-4">
        <div class="relative cursor-pointer group" on:click={() => showPhotoModal = true} title="Klik untuk ubah foto via Google Drive">
          <img 
            src={player.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"} 
            alt={player.fullName} 
            class="w-16 h-16 rounded-2xl object-cover border-2 border-brand-400/80 shadow-md bg-navy-950 group-hover:border-teal-300 transition"
          />
          <span class="absolute inset-0 rounded-2xl bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-xs text-white font-bold transition">
            📷 Ubah
          </span>
          <span class="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-md bg-navy-950 text-brand-300 font-mono font-black text-[10px] border border-brand-400">
            #{player.jerseyNumber || '-'}
          </span>
        </div>
        <div>
          <div class="flex items-center space-x-2">
            <h3 class="text-lg font-bold text-white font-heading">{player.fullName}</h3>
            {#if player.nickname}
              <span class="text-xs text-teal-300 font-semibold">({player.nickname})</span>
            {/if}
          </div>
          <p class="text-xs text-teal-200/70 font-medium">{player.teamName || player.academyName || "Tim Futsal"}</p>
          <div class="flex flex-wrap items-center gap-1.5 mt-2">
            <span class="px-2.5 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-navy-900 text-brand-300 border border-brand-500/30">
              Posisi: {player.position}
            </span>
            {#if player.verificationStatus === 'APPROVED'}
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                ✓ Terverifikasi Resmi
              </span>
            {:else if player.verificationStatus === 'PENDING'}
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                ⏳ Menunggu Screening
              </span>
            {:else}
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                ✕ Ditolak
              </span>
            {/if}
          </div>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold text-sm">✕</button>
    </div>

    <!-- Category & Playing Up Status Alert -->
    {#if ageValidation.isPlayingUp}
      <div class="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-start space-x-3 text-xs">
        <span class="text-xl">🚀</span>
        <div>
          <div class="font-bold text-emerald-300">Pemain Naik Kategori (Playing Up)</div>
          <p class="text-[11px] text-emerald-200/80 mt-0.5">
            Atlet berusia <strong>{ageValidation.age} tahun</strong> (KU Asli <strong>{ageValidation.naturalCategory}</strong>) sah bermain untuk divisi <strong>{targetCategory}</strong> ({ageValidation.playingUpDiff} tahun lebih muda dari batas regulasi).
          </p>
        </div>
      </div>
    {/if}

    <!-- Other Registered Teams / Multi-Category -->
    {#if otherEnrollments.length > 0}
      <div class="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-start space-x-3 text-xs">
        <span class="text-xl">⚡</span>
        <div>
          <div class="font-bold text-amber-300">Terdaftar di Multi-Kelompok Usia ({otherEnrollments.length + 1} Tim)</div>
          <div class="flex flex-wrap gap-1.5 mt-1">
            <span class="px-2 py-0.5 rounded-lg bg-navy-950 text-white font-bold text-[10px] border border-amber-400/40">
              Tim Saat Ini: {player.teamName} ({targetCategory})
            </span>
            {#each otherEnrollments as other}
              <span class="px-2 py-0.5 rounded-lg bg-navy-900 text-teal-300 text-[10px] font-medium border border-teal-400/30">
                {other.teamName}
              </span>
            {/each}
          </div>
        </div>
      </div>
    {/if}

    <!-- Details Grid: Master Athlete Passport -->
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
      <div class="p-3 rounded-2xl bg-navy-950 border border-brand-500/15">
        <div class="text-[10px] uppercase font-bold text-teal-300/60">NISN / NIK (Kunci Master):</div>
        <div class="text-white font-mono font-bold text-xs mt-1">{player.nisn || player.documentNisnUrl || "Belum Terdaftar"}</div>
      </div>

      <div class="p-3 rounded-2xl bg-navy-950 border border-brand-500/15">
        <div class="text-[10px] uppercase font-bold text-teal-300/60">Tempat Lahir:</div>
        <div class="text-white font-bold text-xs mt-1">{player.birthPlace}</div>
      </div>

      <div class="p-3 rounded-2xl bg-navy-950 border border-brand-500/15">
        <div class="text-[10px] uppercase font-bold text-teal-300/60">Tanggal Lahir:</div>
        <div class="text-white font-bold text-xs mt-1">{player.birthDate}</div>
      </div>

      <div class="p-3 rounded-2xl bg-navy-950 border border-brand-500/15">
        <div class="text-[10px] uppercase font-bold text-teal-300/60">Usia & KU Asli:</div>
        <div class="text-brand-300 font-bold text-xs mt-1">{ageValidation.age} Tahun ({ageValidation.naturalCategory})</div>
      </div>

      <div class="p-3 rounded-2xl bg-navy-950 border border-brand-500/15">
        <div class="text-[10px] uppercase font-bold text-teal-300/60">Akademi / Klub Terdaftar:</div>
        <div class="text-teal-200 font-bold text-xs mt-1 truncate">{player.academyName || player.teamName || "Akademi Futsal"}</div>
      </div>

      <div class="p-3 rounded-2xl bg-navy-950 border border-brand-500/15">
        <div class="text-[10px] uppercase font-bold text-teal-300/60">Status Mutasi Atlet:</div>
        <div class="mt-1">
          {#if player.transferStatus === 'TRANSFERRED'}
            <span class="text-purple-300 font-bold text-xs">🔄 Transfer Masuk</span>
          {:else if player.transferStatus === 'LOAN'}
            <span class="text-sky-300 font-bold text-xs">⏱️ Pinjaman (Loan)</span>
          {:else if player.transferStatus === 'FREE_AGENT'}
            <span class="text-slate-300 font-bold text-xs">🟢 Bebas Transfer</span>
          {:else}
            <span class="text-teal-300 font-bold text-xs">🏠 Homegrown (Asli)</span>
          {/if}
        </div>
      </div>
    </div>

    <!-- Transfer & Club History Tracking (Acuan Mutasi Musim Depan) -->
    <div class="p-4 rounded-2xl bg-navy-950 border border-brand-500/20 space-y-2.5">
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-2">
          <span>🏛️</span>
          <span class="font-bold text-teal-200 text-xs">Riwayat Klub & Mutasi Pemain (Paspor Liga)</span>
        </div>
        <span class="px-2 py-0.5 rounded-full bg-navy-900 text-brand-300 text-[10px] font-mono border border-brand-500/30">
          Musim Acuan: 2026
        </span>
      </div>

      <div class="space-y-2 text-xs">
        <!-- Timeline Step 1: Current Season -->
        <div class="flex items-center justify-between p-2.5 rounded-xl bg-navy-900 border border-brand-500/20">
          <div class="flex items-center space-x-2.5">
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            <div>
              <div class="font-bold text-white text-xs">{player.academyName || player.teamName || "Akademi Futsal"}</div>
              <div class="text-[10px] text-teal-300/70">Klub Aktif • Divisi {targetCategory}</div>
            </div>
          </div>
          <span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
            Musim 2026 (Aktif)
          </span>
        </div>

        {#if player.originClub}
          <!-- Timeline Step 2: Previous Club -->
          <div class="flex items-center justify-between p-2.5 rounded-xl bg-navy-900/60 border border-brand-500/10">
            <div class="flex items-center space-x-2.5">
              <span class="w-2 h-2 rounded-full bg-slate-500"></span>
              <div>
                <div class="font-medium text-slate-300 text-xs">{player.originClub}</div>
                <div class="text-[10px] text-slate-400">Klub Asal / Sebelum Mutasi</div>
              </div>
            </div>
            <span class="px-2 py-0.5 rounded bg-navy-950 text-slate-400 font-mono text-[10px]">
              Musim Lalu
            </span>
          </div>
        {/if}
      </div>

      <p class="text-[10px] text-teal-300/60 italic">
        💡 Data ini menjadi acuan verifikasi liga untuk memastikan keabsahan surat keluar jika atlet berpindah klub di musim depan.
      </p>
    </div>

    <!-- Matchday & Squad Allocation (No Punggung & Posisi) -->
    <div class="p-3.5 rounded-2xl bg-brand-500/[0.06] border border-brand-500/20 flex items-center justify-between text-xs">
      <div class="space-y-0.5">
        <div class="font-bold text-white flex items-center space-x-1.5">
          <span>⚽ Alokasi Skuad Tim Saat Ini</span>
        </div>
        <div class="text-[11px] text-teal-200/70">
          No. Punggung: <strong class="text-brand-300 font-mono">#{player.jerseyNumber || '-'}</strong> • Posisi: <strong class="text-brand-300">{player.position || '-'}</strong>
        </div>
      </div>
      <span class="px-2 py-1 rounded-lg bg-navy-950 text-[10px] font-mono text-teal-300 border border-brand-500/30">
        DSP Terhubung
      </span>
    </div>

    <!-- Google Drive & Berkas Screening Section -->
    <div class="p-4 rounded-2xl bg-navy-950 border border-brand-500/20 space-y-2.5">
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-2">
          <span>📁</span>
          <span class="font-bold text-teal-200 text-xs">Berkas Identitas Screening Atlet</span>
        </div>
        {#if player.documentDriveUrl}
          <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-400/30">
            ✓ Link Tersedia
          </span>
        {:else}
          <span class="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold border border-amber-400/30">
            ⏳ Belum Terlampir
          </span>
        {/if}
      </div>

      {#if player.documentDriveUrl}
        <div class="p-2.5 rounded-xl bg-navy-900 border border-brand-500/20 text-[11px] font-mono text-teal-200 truncate">
          {player.documentDriveUrl}
        </div>
        <a 
          href={player.documentDriveUrl} 
          target="_blank" 
          rel="noreferrer" 
          class="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 font-bold text-xs transition border border-brand-400/30"
        >
          <span>📁 Buka Dokumen Asli Google Drive</span>
          <span>↗</span>
        </a>
      {:else}
        <p class="text-xs text-teal-300/50 italic">
          Klub belum melampirkan tautan Google Drive berisi Akte Lahir, Kartu Keluarga, dan NISN untuk atlet ini.
        </p>
      {/if}
    </div>

    <!-- Modal Actions Footer -->
    <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-brand-500/15">
      <div class="flex items-center space-x-2">
        <button 
          on:click={() => { onClose(); onOpenKta(player); }}
          class="px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-brand-500/20 text-brand-300 border border-brand-500/30 font-bold text-xs transition flex items-center space-x-1.5"
        >
          <span>🪪 Cetak KTA</span>
        </button>

        <button 
          on:click={() => { onClose(); onOpenRadar(player); }}
          class="px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 font-bold text-xs transition flex items-center space-x-1.5"
        >
          <span>📊 Statistik</span>
        </button>
      </div>

      <div class="flex items-center space-x-2">
        <button 
          on:click={() => { onClose(); onEdit(player); }}
          class="px-4 py-2 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 font-bold text-xs transition border border-brand-400/40 flex items-center space-x-1.5"
        >
          <span>✏️ Edit</span>
        </button>
        <button 
          on:click={() => { onClose(); onDelete(player); }}
          class="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 font-bold text-xs transition border border-rose-500/30"
        >
          <span>🗑️ Hapus</span>
        </button>
      </div>
    </div>

  </div>

  {#if showPhotoModal}
    <DrivePhotoModal 
      currentPhoto={player.photoUrl} 
      playerName={player.fullName}
      onSave={handlePhotoUpdated} 
      onClose={() => showPhotoModal = false} 
    />
  {/if}
</div>

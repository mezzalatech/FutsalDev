<script lang="ts">
  import { parseGoogleDriveDirectUrl } from "../../utils/drive";

  export let currentPhoto = "";
  export let playerName = "Atlet Futsal";
  export let onSave: (newUrl: string) => void = () => {};
  export let onClose: () => void = () => {};

  let driveLinkInput = currentPhoto || "";
  let previewUrl = currentPhoto || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80";
  let isGoogleDrive = false;
  let fileIdDetected = "";
  let errorMessage = "";
  let successNotice = "";

  function handleDriveInputChange() {
    errorMessage = "";
    if (!driveLinkInput.trim()) {
      previewUrl = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80";
      isGoogleDrive = false;
      fileIdDetected = "";
      return;
    }

    const parsed = parseGoogleDriveDirectUrl(driveLinkInput);
    previewUrl = parsed.directUrl;
    isGoogleDrive = parsed.isDrive;
    fileIdDetected = parsed.fileId;
  }

  function handleApply() {
    if (!driveLinkInput.trim()) {
      errorMessage = "Silakan tempelkan link foto Google Drive atau URL foto terlebih dahulu.";
      return;
    }

    const parsed = parseGoogleDriveDirectUrl(driveLinkInput);
    onSave(parsed.directUrl || driveLinkInput.trim());
    successNotice = "Foto berhasil diperbarui!";
    setTimeout(() => {
      onClose();
    }, 600);
  }

  // Handle direct file upload from local device as fallback/convenience
  function handleLocalFileUpload(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      errorMessage = "Ukuran file terlalu besar (maksimal 5MB).";
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const base64 = evt.target?.result as string;
      previewUrl = base64;
      driveLinkInput = base64;
      isGoogleDrive = false;
      fileIdDetected = "";
    };
    reader.readAsDataURL(file);
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
  <div class="glass-panel max-w-md w-full rounded-3xl p-6 sm:p-7 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
      <div class="flex items-center space-x-2.5">
        <div class="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300 font-bold text-lg">
          📷
        </div>
        <div>
          <h3 class="text-base font-bold text-white font-heading">Upload Foto Paspor Atlet</h3>
          <p class="text-xs text-teal-200/60 truncate max-w-[240px]">Untuk atlet: <strong>{playerName}</strong></p>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold text-sm">✕</button>
    </div>

    {#if errorMessage}
      <div class="p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-semibold">
        ⚠️ {errorMessage}
      </div>
    {/if}

    {#if successNotice}
      <div class="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold">
        ✓ {successNotice}
      </div>
    {/if}

    <!-- Live Photo Preview -->
    <div class="flex flex-col items-center justify-center p-4 rounded-2xl bg-navy-950 border border-brand-500/20 space-y-3">
      <div class="relative">
        <img 
          src={previewUrl} 
          alt="Preview Foto Atlet" 
          class="w-28 h-36 rounded-2xl object-cover border-2 border-brand-400 shadow-xl bg-navy-900"
          on:error={(e) => {
            const target = e.currentTarget;
            if (target instanceof HTMLImageElement) {
              target.src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80";
            }
          }}
        />
        {#if isGoogleDrive}
          <span class="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-md bg-navy-950 text-teal-300 font-bold text-[10px] border border-brand-400 shadow-md flex items-center space-x-1">
            <span>📁 Drive</span>
          </span>
        {/if}
      </div>

      <div class="text-center space-y-0.5">
        <div class="text-xs font-bold text-white">Pratinjau Foto Paspor Resmi</div>
        <p class="text-[11px] text-teal-300/60">Foto ini akan dicetak pada KTA Digital dan Dokumen Screening</p>
      </div>
    </div>

    <!-- Google Drive Link Input Section -->
    <div class="space-y-2">
      <div class="flex items-center justify-between">
        <label class="font-bold text-teal-200 text-xs flex items-center space-x-1.5">
          <span>📁</span>
          <span>Link Foto dari Google Drive *</span>
        </label>
        {#if fileIdDetected}
          <span class="text-[10px] text-emerald-300 font-mono font-bold">
            ✓ File ID Terdeteksi
          </span>
        {/if}
      </div>

      <div class="space-y-1.5">
        <input 
          type="url"
          bind:value={driveLinkInput}
          on:input={handleDriveInputChange}
          placeholder="https://drive.google.com/file/d/1aBcDeFgHiJkLmNoP/view?usp=sharing"
          class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-teal-300/40 focus:outline-none focus:border-brand-400 font-mono"
        />

        <div class="flex items-center justify-between text-[10px] text-teal-300/70 pt-0.5">
          <span>Otomatis dikonversi ke resolusi tinggi (HD).</span>
          {#if driveLinkInput && driveLinkInput.includes('drive.google')}
            <a href={driveLinkInput} target="_blank" rel="noreferrer" class="text-brand-300 font-bold hover:underline">
              Tes Buka di Drive ↗
            </a>
          {/if}
        </div>
      </div>
    </div>

    <!-- Google Drive Step-by-Step Instructions Accordion/Guide -->
    <div class="p-3 rounded-2xl bg-navy-900/90 border border-brand-500/15 space-y-1 text-xs">
      <div class="font-bold text-teal-300 flex items-center space-x-1 text-[11px]">
        <span>💡</span>
        <span>Cara Ambil Link Foto dari Google Drive:</span>
      </div>
      <ol class="list-decimal list-inside text-[11px] text-teal-200/80 space-y-0.5 pl-1">
        <li>Buka file foto atlet di <strong>Google Drive</strong> Anda.</li>
        <li>Klik menu <strong>Bagikan (Share)</strong>.</li>
        <li>Ubah akses ke <strong>"Siapa saja yang memiliki link (Anyone with link)"</strong>.</li>
        <li>Klik <strong>Salin Link (Copy Link)</strong> lalu tempelkan di kotak atas.</li>
      </ol>
    </div>

    <!-- Or Upload from Computer -->
    <div class="pt-2 border-t border-brand-500/15 flex items-center justify-between">
      <label class="text-xs text-teal-300/80 hover:text-white cursor-pointer font-semibold flex items-center space-x-1.5">
        <span>💻</span>
        <span>Atau pilih file dari laptop/HP</span>
        <input type="file" accept="image/*" on:change={handleLocalFileUpload} class="hidden" />
      </label>
    </div>

    <!-- Action Buttons -->
    <div class="flex items-center justify-end space-x-2.5 pt-2 border-t border-brand-500/15">
      <button 
        type="button" 
        on:click={onClose}
        class="px-4 py-2 rounded-xl bg-navy-900 text-teal-200/70 hover:text-white text-xs font-bold transition border border-brand-500/20"
      >
        Batal
      </button>

      <button 
        type="button" 
        on:click={handleApply}
        class="px-5 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-teal-400 hover:from-brand-500 hover:to-teal-300 text-navy-950 font-black text-xs shadow-md transition flex items-center space-x-1.5"
      >
        <span>✓ Terapkan Foto</span>
      </button>
    </div>

  </div>
</div>

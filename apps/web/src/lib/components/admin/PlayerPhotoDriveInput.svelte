<script lang="ts">
  import DrivePhotoModal from "./DrivePhotoModal.svelte";
  import { parseGoogleDriveDirectUrl } from "../../utils/drive";

  export let value = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";
  export let label = "Pas Foto Resmi Atlet (Google Drive)";
  export let playerName = "Atlet Futsal";

  let showModal = false;

  function handleSavePhoto(newUrl: string) {
    value = newUrl;
  }

  $: isDrive = value && (value.includes("lh3.googleusercontent.com") || value.includes("drive.google.com"));
</script>

<div class="space-y-1.5">
  <div class="flex items-center justify-between">
    <label class="font-semibold text-teal-200 block text-xs">{label}</label>
    {#if isDrive}
      <span class="text-[10px] text-emerald-300 font-mono font-bold bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-400/30">
        ✓ Google Drive Terhubung
      </span>
    {/if}
  </div>
  
  <div class="flex items-center space-x-3 p-3 rounded-2xl bg-navy-950 border border-brand-500/25">
    <div class="relative shrink-0">
      <img 
        src={value || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"} 
        alt="Foto Atlet" 
        class="w-14 h-16 rounded-2xl object-cover border-2 border-brand-400 bg-navy-900 shadow-md"
        on:error={(e) => {
          const target = e.currentTarget;
          if (target instanceof HTMLImageElement) {
            target.src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";
          }
        }}
      />
      {#if isDrive}
        <span class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-navy-950 text-emerald-300 flex items-center justify-center text-[10px] border border-emerald-400 shadow">
          📁
        </span>
      {/if}
    </div>

    <div class="flex-1 min-w-0 space-y-0.5">
      <div class="text-xs font-bold text-white truncate">
        {value.startsWith("data:") ? "Berkas Foto Kustom (Lokal)" : value}
      </div>
      <p class="text-[11px] text-teal-300/70">
        Klik tombol di samping untuk upload atau ganti link Google Drive
      </p>
    </div>

    <button 
      type="button"
      on:click={() => showModal = true}
      class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-brand-400 hover:from-teal-400 hover:to-brand-300 text-navy-950 font-black text-xs shadow-md transition flex items-center space-x-1.5 shrink-0"
      title="Upload foto atlet dari Google Drive"
    >
      <span>📷 Upload Foto</span>
    </button>
  </div>

  {#if showModal}
    <DrivePhotoModal 
      currentPhoto={value} 
      playerName={playerName}
      onSave={handleSavePhoto} 
      onClose={() => showModal = false} 
    />
  {/if}
</div>

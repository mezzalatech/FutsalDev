<script lang="ts">
  import { API_ORIGIN } from "$lib/api";
  import LogoSelectorModal from "./LogoSelectorModal.svelte";

  export let value = "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";
  export let label = "Logo Tim / Lambang Akademi";
  export let modalTitle = "Pilih / Upload Logo Tim";

  let showModal = false;

  function handleSave(newUrl: string) {
    value = newUrl;
  }
</script>

<div class="space-y-1.5">
  <label class="font-semibold text-teal-200 block text-xs">{label}</label>
  
  <div class="flex items-center space-x-3 p-2.5 rounded-2xl bg-navy-900 border border-brand-500/20">
    <img 
      src={value} 
      alt="Logo Preview" 
      class="w-12 h-12 rounded-xl object-cover border border-brand-400 bg-navy-950 shadow-sm"
      on:error={(e) => {
        const target = e.currentTarget;
        if (target instanceof HTMLImageElement) {
          target.src = "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";
        }
      }}
    />

    <div class="flex-1 min-w-0">
      <div class="text-xs font-bold text-white truncate">
        {value.startsWith("data:") ? "Berkas Logo Kustom (Lokal)" : value.replace(`${API_ORIGIN}/uploads/`, "")}
      </div>
      <div class="text-[10px] text-teal-300/60">Klik tombol di samping untuk upload file baru</div>
    </div>

    <button 
      type="button"
      on:click={() => showModal = true}
      class="px-3 py-1.5 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 font-bold text-xs border border-brand-500/30 transition flex items-center space-x-1"
    >
      <span>📷 Ganti</span>
    </button>
  </div>

  {#if showModal}
    <LogoSelectorModal 
      currentLogo={value} 
      title={modalTitle}
      onSave={handleSave} 
      onClose={() => showModal = false} 
    />
  {/if}
</div>

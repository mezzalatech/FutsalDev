<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";

  export let data: any = undefined;
  export let params: any = undefined;

  onMount(() => {
    goto("/admin/pertandingan", { replaceState: true });
  });
</script>

<div class="p-8 text-center space-y-4">
  <div class="text-3xl animate-bounce">⏱️</div>
  <h2 class="text-lg font-bold text-white">Mengalihkan ke Pusat Pertandingan & Jadwal...</h2>
  <p class="text-xs text-teal-300/60">Menu jadwal telah disatukan dengan live match operator dan berita acara.</p>
  <a 
    href="/admin/pertandingan" 
    class="inline-block px-4 py-2 rounded-xl bg-brand-500 text-navy-950 font-bold text-xs shadow-lg"
  >
    Buka Jadwal & Pertandingan &rarr;
  </a>
</div>

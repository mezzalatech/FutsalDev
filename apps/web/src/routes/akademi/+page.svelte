<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";

  export let data: any = undefined;
  export let params: any = undefined;

  onMount(() => {
    goto("/admin/akademi");
  });
</script>

<svelte:head>
  <title>Mengarahkan ke Manajemen Akademi...</title>
</svelte:head>

<div class="flex items-center justify-center p-12 text-teal-300 text-sm font-semibold">
  <div class="flex items-center space-x-3">
    <div class="w-5 h-5 border-2 border-brand-400 border-t-transparent rounded-full animate-spin"></div>
    <span>Membuka Manajemen Akademi & Tim...</span>
  </div>
</div>

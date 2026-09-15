<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { authStore } from "$lib/stores/auth";

  export let data: any = undefined;
  export let params: any = undefined;

  onMount(() => {
    if (!$authStore) {
      goto("/login");
    }
  });
</script>

{#if $authStore}
  <slot />
{:else}
  <div class="flex items-center justify-center min-h-[60vh]">
    <div class="text-center space-y-3">
      <div class="w-8 h-8 border-2 border-brand-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
      <p class="text-xs text-teal-200/70 font-medium">Memeriksa otorisasi sesi...</p>
    </div>
  </div>
{/if}

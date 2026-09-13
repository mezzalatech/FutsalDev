<script lang="ts">
  import { authStore, loginAsRole } from "$lib/stores/auth";
  import { goto } from "$app/navigation";

  export let data: any = undefined;
  export let params: any = undefined;

  let email = "admin@aafinasional.org";
  let password = "••••••••";
  let errorMessage = "";

  function handleLogin(role: "SUPERADMIN" | "OPERATOR" | "ACADEMY_ADMIN") {
    loginAsRole(role);
    if (role === "ACADEMY_ADMIN") {
      goto("/manager");
    } else {
      goto("/admin");
    }
  }
</script>

<svelte:head>
  <title>Masuk Akun Pengurus / Manajer | AAFI Superadmin</title>
</svelte:head>

<div class="max-w-md mx-auto py-12">
      <div class="glass-panel p-8 rounded-3xl border border-brand-500/25 shadow-2xl space-y-6">
        
        <div class="text-center space-y-2">
          <div class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-700 via-brand-500 to-brand-300 flex items-center justify-center font-black text-navy-950 mx-auto text-xl shadow-lg shadow-brand-500/30">
            AAFI
          </div>
          <h1 class="text-2xl font-bold text-white font-heading">Masuk Portal AAFI</h1>
          <p class="text-xs text-teal-200/60">Akses khusus Pengurus Pusat, Operator Meja, dan Manajer Akademi</p>
        </div>

        <!-- Role Quick Switcher Demo -->
        <div class="p-3.5 rounded-2xl bg-navy-950/80 border border-brand-500/20 space-y-2 text-xs">
          <span class="text-[10px] uppercase tracking-wider text-brand-300 font-bold block">Pilih Akun Role Demo:</span>
          <div class="grid grid-cols-3 gap-1.5">
            <button 
              on:click={() => handleLogin('SUPERADMIN')}
              class="px-2 py-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black text-[10px] shadow-sm hover:from-brand-500 hover:to-brand-300"
            >
              Super Admin
            </button>
            <button 
              on:click={() => handleLogin('OPERATOR')}
              class="px-2 py-1.5 rounded-xl bg-navy-900 border border-brand-500/30 text-brand-300 font-bold text-[10px] hover:bg-brand-500/20"
            >
              Operator Wasit
            </button>
            <button 
              on:click={() => handleLogin('ACADEMY_ADMIN')}
              class="px-2 py-1.5 rounded-xl bg-navy-900 border border-brand-500/30 text-teal-200 font-bold text-[10px] hover:bg-brand-500/20"
            >
              Manager Tim
            </button>
          </div>
        </div>

        <form on:submit|preventDefault={() => handleLogin('SUPERADMIN')} class="space-y-4 text-xs">
          <div class="space-y-1">
            <label class="font-semibold text-teal-200">Email Resmi</label>
            <input 
              type="email" 
              bind:value={email} 
              required 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
            />
          </div>

          <div class="space-y-1">
            <label class="font-semibold text-teal-200">Kata Sandi</label>
            <input 
              type="password" 
              bind:value={password} 
              required 
              class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
            />
          </div>

          <button 
            type="submit" 
            class="w-full py-3 rounded-2xl bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 text-navy-950 font-black text-xs shadow-xl shadow-brand-500/30 hover:from-brand-500 hover:to-brand-300 transition"
          >
            Masuk ke Sistem
          </button>
        </form>

      </div>
</div>

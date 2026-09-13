<script lang="ts">
  import { authStore, loginAsRole, loginAsClub, clubAccounts } from "$lib/stores/auth";
  import { goto } from "$app/navigation";

  export let data: any = undefined;
  export let params: any = undefined;

  let email = "admin@aafinasional.org";
  let password = "••••••••";
  let errorMessage = "";
  let selectedClubEmail = clubAccounts[0].email;
  let activeTab: "ROLE" | "CLUB" = "CLUB";
  $: currentSelectedClub = clubAccounts.find(c => c.email === selectedClubEmail) || clubAccounts[0];

  function handleLogin(role: "SUPERADMIN" | "OPERATOR" | "ACADEMY_ADMIN") {
    loginAsRole(role);
    if (role === "ACADEMY_ADMIN") {
      goto("/manager");
    } else {
      goto("/admin");
    }
  }

  function handleClubLogin(clubEmail: string) {
    loginAsClub(clubEmail);
    goto("/manager");
  }

  function handleFormSubmit() {
    errorMessage = "";
    // Check if club email
    const foundClub = clubAccounts.find(c => c.email.toLowerCase() === email.trim().toLowerCase());
    if (foundClub) {
      loginAsClub(foundClub.email);
      goto("/manager");
      return;
    }

    if (email.includes("operator")) {
      handleLogin("OPERATOR");
      return;
    }

    handleLogin("SUPERADMIN");
  }
</script>

<svelte:head>
  <title>Masuk Akun Pengurus / Manajer Klub | AAFI</title>
</svelte:head>

<div class="max-w-lg mx-auto py-8 px-4">
  <div class="glass-panel p-6 sm:p-8 rounded-3xl border border-brand-500/25 shadow-2xl space-y-6">
    
    <div class="text-center space-y-2">
      <div class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-700 via-brand-500 to-brand-300 flex items-center justify-center font-black text-navy-950 mx-auto text-xl shadow-lg shadow-brand-500/30">
        AAFI
      </div>
      <h1 class="text-2xl font-bold text-white font-heading">Portal Masuk AAFI 2026</h1>
      <p class="text-xs text-teal-200/60">Akses khusus Pengurus Liga & Akun Resmi Official/Manajer Klub</p>
    </div>

    <!-- Mode Selector Tab -->
    <div class="flex rounded-2xl bg-navy-950 p-1 border border-brand-500/20 text-xs">
      <button 
        type="button"
        on:click={() => activeTab = 'CLUB'}
        class="flex-1 py-2 rounded-xl font-bold transition flex items-center justify-center space-x-1.5 {activeTab === 'CLUB' ? 'bg-brand-500 text-navy-950 shadow-md' : 'text-teal-200/70 hover:text-white'}"
      >
        <span>⚽</span>
        <span>Akun Manajer Klub ({clubAccounts.length})</span>
      </button>
      <button 
        type="button"
        on:click={() => activeTab = 'ROLE'}
        class="flex-1 py-2 rounded-xl font-bold transition flex items-center justify-center space-x-1.5 {activeTab === 'ROLE' ? 'bg-brand-500 text-navy-950 shadow-md' : 'text-teal-200/70 hover:text-white'}"
      >
        <span>🛡️</span>
        <span>Pengurus Pusat / Wasit</span>
      </button>
    </div>

    {#if activeTab === 'CLUB'}
      <!-- Club Accounts Selector -->
      <div class="p-4 rounded-2xl bg-navy-950/90 border border-brand-500/30 space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold text-brand-300 uppercase tracking-wider flex items-center space-x-1.5">
            <span>📋</span>
            <span>Pilih Akun Resmi Klub Anda:</span>
          </span>
          <span class="text-[10px] text-teal-300/60">Password default: <code class="text-brand-300">klub123</code></span>
        </div>

        <select 
          bind:value={selectedClubEmail}
          class="w-full bg-navy-900 border border-brand-500/40 rounded-xl px-3.5 py-2.5 text-white font-bold text-xs focus:outline-none focus:border-brand-400 cursor-pointer"
        >
          {#each clubAccounts as club}
            <option value={club.email}>{club.academyName} ({club.city}) - {club.email}</option>
          {/each}
        </select>

        <div class="p-3 rounded-xl bg-navy-900/60 border border-brand-500/15 flex items-center justify-between text-xs">
          <div>
            <div class="font-bold text-white">{currentSelectedClub.name}</div>
            <div class="text-[11px] text-teal-200/60">{currentSelectedClub.desc}</div>
          </div>
          <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
            Terdaftar
          </span>
        </div>

        <button 
          type="button"
          on:click={() => handleClubLogin(selectedClubEmail)}
          class="w-full py-3 rounded-xl bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 hover:from-brand-500 hover:to-brand-300 transition flex items-center justify-center space-x-2"
        >
          <span>🚀 Masuk Sebagai {currentSelectedClub.academyName}</span>
        </button>
      </div>

    {:else}
      <!-- Admin & Operator Quick Switcher -->
      <div class="p-3.5 rounded-2xl bg-navy-950/80 border border-brand-500/20 space-y-2 text-xs">
        <span class="text-[10px] uppercase tracking-wider text-brand-300 font-bold block">Pilih Akun Role Panpel:</span>
        <div class="grid grid-cols-2 gap-2">
          <button 
            type="button"
            on:click={() => handleLogin('SUPERADMIN')}
            class="px-3 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 text-navy-950 font-black text-xs shadow-sm hover:from-brand-500 hover:to-brand-300 flex items-center justify-center space-x-1.5"
          >
            <span>👑</span>
            <span>Super Admin Liga</span>
          </button>
          <button 
            type="button"
            on:click={() => handleLogin('OPERATOR')}
            class="px-3 py-2 rounded-xl bg-navy-900 border border-brand-500/30 text-brand-300 font-bold text-xs hover:bg-brand-500/20 flex items-center justify-center space-x-1.5"
          >
            <span>⏱️</span>
            <span>Operator Wasit Meja</span>
          </button>
        </div>
      </div>
    {/if}

    <!-- Standard Login Form -->
    <div class="pt-2 border-t border-brand-500/15">
      <form on:submit|preventDefault={handleFormSubmit} class="space-y-4 text-xs">
        <div class="flex items-center justify-between">
          <span class="text-[10px] uppercase tracking-wider text-teal-300/60 font-bold">Atau Masuk dengan Email Manual:</span>
        </div>

        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Email Akun</label>
          <input 
            type="email" 
            bind:value={email} 
            placeholder="contoh: vamos@futsal.id"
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

        {#if errorMessage}
          <div class="text-rose-400 text-xs font-bold">{errorMessage}</div>
        {/if}

        <button 
          type="submit" 
          class="w-full py-2.5 rounded-2xl bg-navy-900 hover:bg-navy-800 text-teal-200 font-bold text-xs border border-brand-500/30 hover:border-brand-400 transition"
        >
          Masuk dengan Kredensial
        </button>
      </form>
    </div>

  </div>
</div>


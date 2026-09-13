<script lang="ts">
  import { authStore } from "$lib/stores/auth";
  import { goto } from "$app/navigation";
  import LogoInput from "$lib/components/LogoInput.svelte";

  export let data: any = undefined;
  export let params: any = undefined;

  let name = "";
  let email = "";
  let password = "";
  let academyName = "";
  let phone = "";
  let city = "";
  let province = "";
  let logoUrl = "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=150&auto=format&fit=crop&q=80";
  let success = false;

  async function handleRegister() {
    try {
      const res = await fetch("http://localhost:3001/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, academyName, phone, city, province, logoUrl }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        authStore.set(data.data.user);
        success = true;
        setTimeout(() => {
          goto("/manager");
        }, 1200);
      }
    } catch {
      // Offline fallback
      authStore.set({
        id: "usr-" + Date.now(),
        name,
        email,
        role: "ACADEMY_ADMIN",
        academyName,
      });
      success = true;
      setTimeout(() => {
        goto("/manager");
      }, 1000);
    }
  }
</script>

<svelte:head>
  <title>Registrasi Akun Manajer Akademi | AAFI Superadmin</title>
</svelte:head>

<div class="max-w-lg mx-auto py-8">
  <div class="glass-panel p-8 rounded-3xl border border-brand-500/25 shadow-2xl space-y-6">
    
    <div class="text-center space-y-2">
      <span class="px-3 py-1 rounded-full bg-brand-500/15 text-brand-300 text-xs font-bold uppercase tracking-wider border border-brand-400/30">
        Pendaftaran Pengurus Akademi
      </span>
      <h1 class="text-2xl font-bold text-white font-heading">Buat Akun Manajer Akademi</h1>
      <p class="text-xs text-teal-200/60">Kelola pendaftaran tim, pelatih berlisensi, dan berkas atlet resmi</p>
    </div>

    {#if success}
      <div class="p-6 rounded-2xl bg-brand-500/15 border border-brand-400/40 text-center space-y-2">
        <div class="text-3xl text-brand-300">✓</div>
        <h3 class="text-base font-bold text-white">Akun Berhasil Dibuat!</h3>
        <p class="text-xs text-teal-200/70">Mengarahkan Anda ke Portal Manajer Tim...</p>
      </div>
    {:else}
      <form on:submit|preventDefault={handleRegister} class="space-y-3.5 text-xs">
        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Nama Lengkap Penanggung Jawab *</label>
          <input type="text" bind:value={name} required placeholder="Contoh: Coach Hendra" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
        </div>

        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Nama Akademi Futsal *</label>
          <input type="text" bind:value={academyName} required placeholder="Contoh: Fafage Banua Futsal Academy" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
        </div>

        <!-- Logo Input Component -->
        <LogoInput bind:value={logoUrl} label="Logo Tim / Lambang Klub *" modalTitle="Pilih atau Upload Logo Akademi" />

        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1">
            <label class="font-semibold text-teal-200">Email Resmi *</label>
            <input type="email" bind:value={email} required placeholder="manager@akademi.com" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
          </div>
          <div class="space-y-1">
            <label class="font-semibold text-teal-200">No. WhatsApp *</label>
            <input type="tel" bind:value={phone} required placeholder="081234567890" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1">
            <label class="font-semibold text-teal-200">Kota / Wilayah *</label>
            <input type="text" bind:value={city} required placeholder="Banjarmasin" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
          </div>
          <div class="space-y-1">
            <label class="font-semibold text-teal-200">Provinsi *</label>
            <input type="text" bind:value={province} required placeholder="Kalimantan Selatan" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
          </div>
        </div>

        <div class="space-y-1">
          <label class="font-semibold text-teal-200">Kata Sandi Akun *</label>
          <input type="password" bind:value={password} required placeholder="Minimal 6 karakter" class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400" />
        </div>

        <button type="submit" class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 text-navy-950 font-black text-xs shadow-xl shadow-brand-500/30 hover:from-brand-500 hover:to-brand-300 transition">
          Daftar & Buat Portal Akademi
        </button>

        <div class="text-center pt-2 text-[11px] text-teal-300/60">
          Sudah punya akun? <a href="/login" class="text-brand-300 font-bold hover:underline">Masuk di sini</a>
        </div>
      </form>
    {/if}

  </div>
</div>

<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { createUserApi } from '$lib/api';
  import type { UserRole } from '$lib/stores/auth';
  import { academiesStore } from '$lib/stores/futsal';

  export let isOpen = false;

  const dispatch = createEventDispatcher();

  let name = '';
  let email = '';
  let password = '';
  let phone = '';
  let role: UserRole = 'ACADEMY_ADMIN';
  let assignedAcademyId = '';
  let status: 'ACTIVE' | 'INACTIVE' = 'ACTIVE';
  let errorMessage = '';
  let isSubmitting = false;

  async function handleSubmit() {
    errorMessage = '';
    if (!name.trim() || !email.trim()) {
      errorMessage = 'Nama dan Email wajib diisi!';
      return;
    }

    isSubmitting = true;
    const res = await createUserApi({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: password.trim() || undefined,
      phone: phone.trim() || undefined,
      role,
      academyId: role === 'ACADEMY_ADMIN' ? (assignedAcademyId || null) : null,
      status
    });
    isSubmitting = false;

    if (!res.success) {
      errorMessage = res.message || 'Gagal menambahkan pengguna';
      return;
    }

    dispatch('created', res.data);
    close();
  }

  function close() {
    name = '';
    email = '';
    password = '';
    phone = '';
    role = 'ACADEMY_ADMIN';
    assignedAcademyId = '';
    status = 'ACTIVE';
    errorMessage = '';
    dispatch('close');
  }
</script>

{#if isOpen}
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-in fade-in duration-200">
    <div class="relative w-full max-w-lg bg-navy-900 border border-brand-500/20 rounded-2xl shadow-2xl p-6 overflow-hidden">
      <div class="absolute -right-20 -top-20 w-48 h-48 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div class="flex items-center justify-between pb-4 mb-5 border-b border-brand-500/10">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center text-brand-300 text-lg">
            👤
          </div>
          <div>
            <h3 class="text-lg font-black text-white font-heading">Tambah Pengguna Baru</h3>
            <p class="text-xs text-teal-300/70">Daftarkan akun admin, EO, operator, atau manajer akademi</p>
          </div>
        </div>
        <button
          on:click={close}
          class="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-teal-300 hover:text-white flex items-center justify-center transition"
        >
          ✕
        </button>
      </div>

      <form on:submit|preventDefault={handleSubmit} class="space-y-4 text-xs">
        {#if errorMessage}
          <div class="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 font-semibold">
            {errorMessage}
          </div>
        {/if}

        <div>
          <label class="block font-bold text-teal-200 mb-1.5" for="fullname">Nama Lengkap *</label>
          <input
            id="fullname"
            type="text"
            bind:value={name}
            placeholder="Contoh: Hendro Siswanto, S.Pd"
            required
            class="w-full px-3.5 py-2.5 bg-navy-950/80 border border-brand-500/20 rounded-xl text-white placeholder-teal-300/30 focus:outline-none focus:border-brand-400"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-teal-200 mb-1.5" for="email">Alamat Email *</label>
            <input
              id="email"
              type="email"
              bind:value={email}
              placeholder="nama@paserfutsal.dev"
              required
              class="w-full px-3.5 py-2.5 bg-navy-950/80 border border-brand-500/20 rounded-xl text-white placeholder-teal-300/30 focus:outline-none focus:border-brand-400"
            />
          </div>
          <div>
            <label class="block font-bold text-teal-200 mb-1.5" for="phone">No. WhatsApp / Telepon</label>
            <input
              id="phone"
              type="tel"
              bind:value={phone}
              placeholder="08123456789"
              class="w-full px-3.5 py-2.5 bg-navy-950/80 border border-brand-500/20 rounded-xl text-white placeholder-teal-300/30 focus:outline-none focus:border-brand-400"
            />
          </div>
        </div>

        <div>
          <label class="block font-bold text-teal-200 mb-1.5" for="password">Kata Sandi Awal</label>
          <input
            id="password"
            type="password"
            bind:value={password}
            placeholder="Kosongkan untuk sandi standar server"
            class="w-full px-3.5 py-2.5 bg-navy-950/80 border border-brand-500/20 rounded-xl text-white placeholder-teal-300/30 focus:outline-none focus:border-brand-400"
          />
        </div>

        <div>
          <label class="block font-bold text-teal-200 mb-1.5" for="role">Hak Akses / Peran (Role) *</label>
          <select
            id="role"
            bind:value={role}
            class="w-full px-3.5 py-2.5 bg-navy-950/80 border border-brand-500/20 rounded-xl text-white focus:outline-none focus:border-brand-400"
          >
            <option value="SUPERADMIN">Super Administrator (Akses Seluruh Sistem)</option>
            <option value="ORGANIZER_ADMIN">Event Organizer (Kelola Turnamen & Jadwal)</option>
            <option value="OPERATOR">Operator / Wasit (Live Score & Berita Acara)</option>
            <option value="ACADEMY_ADMIN">Manajer Akademi / Tim (Input DSP Skuad)</option>
          </select>
        </div>

        {#if role === 'ACADEMY_ADMIN'}
          <div class="p-3 bg-brand-500/5 border border-brand-500/20 rounded-xl space-y-2">
            <label class="block font-bold text-brand-300" for="club">Pilih Klub / Akademi Futsal</label>
            <select
              id="club"
              bind:value={assignedAcademyId}
              class="w-full px-3.5 py-2 bg-navy-950/90 border border-brand-500/30 rounded-lg text-white focus:outline-none focus:border-brand-400"
            >
              <option value="">-- Pilih Klub / Akademi --</option>
              {#each $academiesStore as academy}
                <option value={academy.id}>{academy.name} ({academy.city})</option>
              {/each}
            </select>
          </div>
        {/if}

        <div>
          <label class="block font-bold text-teal-200 mb-1.5">Status Akun</label>
          <div class="flex items-center space-x-4">
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="radio" bind:group={status} value="ACTIVE" class="text-brand-500 focus:ring-0" />
              <span class="text-emerald-400 font-bold">Aktif</span>
            </label>
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="radio" bind:group={status} value="INACTIVE" class="text-rose-500 focus:ring-0" />
              <span class="text-rose-400 font-bold">Nonaktif</span>
            </label>
          </div>
        </div>

        <div class="flex items-center justify-end space-x-3 pt-4 border-t border-brand-500/10">
          <button
            type="button"
            on:click={close}
            class="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-teal-200 font-bold transition"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-amber-400 text-navy-950 font-black hover:opacity-90 shadow-lg shadow-brand-500/25 transition disabled:opacity-50"
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan Akun'}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<script lang="ts">
  import { updateTeamApi } from "$lib/api";
  import { teamsStore, ageCategoriesStore, coachLicensesStore, officialsStore } from "$lib/stores/futsal";
  import type { Team, AgeCategory, TeamOfficial } from "$lib/types";

  export let team: Team;
  export let onClose: () => void = () => {};

  let name = team.name || "";
  let ageCategory: AgeCategory = team.ageCategory || "U16";
  let headCoach = team.headCoach || "";
  let coachLicense = team.coachLicense || "Lisensi Level 1 Nasional";
  let selectedOfficialId = "";

  let isSubmitting = false;
  let successMsg = "";
  let errorMsg = "";

  // Available officials registered for this team or academy
  $: teamOfficialsList = $officialsStore.filter(o => o.teamId === team.id);
  $: allCoaches = $officialsStore.filter(o => o.role === "HEAD_COACH" || o.role.includes("PELATIH"));

  // Check if current coach matches an existing official
  $: {
    const matched = $officialsStore.find(
      o => o.teamId === team.id && o.role === "HEAD_COACH"
    ) || $officialsStore.find(o => o.fullName.toLowerCase() === headCoach.toLowerCase());
    
    if (matched && !selectedOfficialId) {
      selectedOfficialId = matched.id;
    }
  }

  function handleSelectOfficial(e: Event) {
    const select = e.target as HTMLSelectElement;
    const offId = select.value;
    selectedOfficialId = offId;

    if (offId && offId !== "custom") {
      const off = $officialsStore.find(o => o.id === offId);
      if (off) {
        headCoach = off.fullName;
        if (off.license && off.license !== "Non-Lisensi") {
          coachLicense = off.license;
        }
      }
    }
  }

  async function handleSave() {
    if (!name.trim() || !headCoach.trim()) {
      errorMsg = "Nama Tim dan Pelatih Kepala wajib diisi.";
      return;
    }

    isSubmitting = true;
    errorMsg = "";

    const updates: Partial<Team> = {
      name: name.trim(),
      ageCategory,
      headCoach: headCoach.trim(),
      coachLicense: coachLicense.trim(),
    };

    try {
      const saved = await updateTeamApi(team.id, updates);

      const updatedTeam: Team = saved || {
        ...team,
        ...updates,
      };

      teamsStore.update(list => list.map(t => t.id === team.id ? updatedTeam : t));

      // Also sync officialsStore in real-time
      if (headCoach.trim() !== "-" && headCoach.trim() !== "") {
        officialsStore.update(list => {
          const existingIndex = list.findIndex(o => o.teamId === team.id && o.role === "HEAD_COACH");
          if (existingIndex >= 0) {
            const updated = [...list];
            updated[existingIndex] = {
              ...updated[existingIndex],
              fullName: headCoach.trim(),
              license: coachLicense.trim(),
              teamName: name.trim()
            };
            return updated;
          } else {
            const newOff: TeamOfficial = {
              id: "off-" + Date.now(),
              teamId: team.id,
              teamName: name.trim(),
              academyId: team.academyId,
              academyName: team.academyName,
              fullName: headCoach.trim(),
              role: "HEAD_COACH",
              license: coachLicense.trim(),
              photoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
              verificationStatus: "APPROVED",
              notes: "Disinkronkan otomatis dari Kelola Tim",
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            return [newOff, ...list];
          }
        });
      }

      successMsg = "Data divisi tim & official pelatih berhasil disinkronkan!";
      setTimeout(() => {
        isSubmitting = false;
        onClose();
      }, 700);
    } catch (err: any) {
      errorMsg = err.message || "Gagal memperbarui data tim.";
      isSubmitting = false;
    }
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
  <div class="glass-panel max-w-lg w-full rounded-3xl p-6 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
    
    <!-- Modal Header -->
    <div class="flex justify-between items-center pb-4 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-2xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center text-xl shadow-inner">
          ⚽
        </div>
        <div>
          <h2 class="text-base font-bold text-white font-heading">Edit Divisi Tim & Pelatih</h2>
          <p class="text-xs text-teal-200/60">{team.academyName || 'Akademi'} • ID: {team.id}</p>
        </div>
      </div>
      <button on:click={onClose} class="text-teal-300/60 hover:text-white font-bold p-1">✕</button>
    </div>

    {#if successMsg}
      <div class="p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold text-center animate-fadeIn">
        ✓ {successMsg}
      </div>
    {/if}

    {#if errorMsg}
      <div class="p-3.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-bold text-center animate-fadeIn">
        ⚠️ {errorMsg}
      </div>
    {/if}

    <form on:submit|preventDefault={handleSave} class="space-y-4 text-xs">
      
      <div>
        <label class="font-bold text-teal-200 block mb-1">Nama Tim *</label>
        <input 
          type="text" 
          bind:value={name} 
          required 
          placeholder="Contoh: Vamos Academy U-14"
          class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 font-semibold"
        />
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="font-bold text-teal-200 block">Kategori Usia *</label>
            <a href="/admin/kategori-usia" class="text-[10px] text-brand-400 hover:text-teal-200 underline">⚙️ Kelola</a>
          </div>
          <select 
            bind:value={ageCategory}
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-brand-300 font-bold focus:outline-none focus:border-brand-400"
          >
            {#each $ageCategoriesStore.filter(c => c.isActive !== false) as cat}
              <option value={cat.code}>
                {cat.name} {cat.birthYearMin ? `(${cat.birthYearMin})` : ''}
              </option>
            {/each}
          </select>
        </div>

        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="font-bold text-teal-200 block">Lisensi Pelatih</label>
            <a href="/admin/lisensi-pelatih" class="text-[10px] text-brand-400 hover:text-teal-200 underline">⚙️ Kelola</a>
          </div>
          <select 
            bind:value={coachLicense}
            class="w-full bg-navy-900 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400"
          >
            {#each $coachLicensesStore.filter(l => l.isActive !== false) as lic}
              <option value={lic.name}>{lic.name}</option>
            {/each}
          </select>
        </div>
      </div>

      <!-- Linked Head Coach Selector from Officials Store -->
      <div class="p-3.5 rounded-2xl bg-navy-900/80 border border-amber-500/25 space-y-2.5">
        <div class="flex items-center justify-between">
          <label class="font-bold text-amber-300 flex items-center space-x-1.5">
            <span>👔</span>
            <span>Pilih Pelatih dari Database Official Tim</span>
          </label>
          <a href="/admin/official" class="text-[10px] text-amber-400 hover:text-amber-200 underline font-semibold">
            Kelola Official ↗
          </a>
        </div>

        <select 
          on:change={handleSelectOfficial}
          class="w-full bg-navy-950 border border-amber-500/30 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-amber-400"
        >
          <option value="custom">✍️ Input Bebas / Custom Pelatih Baru</option>
          {#if teamOfficialsList.length > 0}
            <optgroup label="Official Terdaftar Pada Tim Ini:">
              {#each teamOfficialsList as off}
                <option value={off.id} selected={off.fullName.toLowerCase() === headCoach.toLowerCase()}>
                  {off.role === 'HEAD_COACH' ? '⭐ Head Coach' : off.role}: {off.fullName} ({off.license || 'Non-Lisensi'})
                </option>
              {/each}
            </optgroup>
          {/if}
          <optgroup label="Semua Pelatih Terdaftar di AAFI:">
            {#each allCoaches as coach}
              <option value={coach.id} selected={coach.fullName.toLowerCase() === headCoach.toLowerCase()}>
                {coach.fullName} ({coach.license || 'Lisensi'} - {coach.teamName || 'Tim'})
              </option>
            {/each}
          </optgroup>
        </select>

        <div>
          <label class="font-bold text-teal-200 block mb-1">Nama Pelatih Kepala (Head Coach) *</label>
          <input 
            type="text" 
            bind:value={headCoach} 
            required 
            placeholder="Contoh: Coach Hendra, S.Pd"
            class="w-full bg-navy-950 border border-brand-500/20 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-400 font-semibold"
          />
        </div>

        <div class="flex items-center space-x-1.5 text-[10px] text-teal-300/70 pt-0.5">
          <span class="text-amber-400">⚡</span>
          <span>Perubahan pelatih akan otomatis tersinkronisasi ke <strong>Menu Official & Staf Tim</strong> tanpa perlu input ulang.</span>
        </div>
      </div>

      <div class="flex justify-end space-x-2.5 pt-4 border-t border-brand-500/15">
        <button 
          type="button" 
          on:click={onClose}
          class="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 text-xs font-bold transition border border-brand-500/20"
        >
          Batal
        </button>

        <button 
          type="submit" 
          disabled={isSubmitting}
          class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
        >
          <span>{isSubmitting ? 'Menyimpan...' : '💾 Simpan Perubahan Tim'}</span>
        </button>
      </div>

    </form>

  </div>
</div>

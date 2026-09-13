<script lang="ts">
  import { onMount } from "svelte";
  import { playersStore, teamsStore } from "$lib/stores/futsal";
  import { fetchDisciplinary, createDisciplinaryApi, deleteDisciplinaryApi } from "$lib/api";

  export let data: any = undefined;
  export let params: any = undefined;

  let activeTab: "KARTU" | "BANS" | "INPUT" = "KARTU";

  // Default disciplinary records
  let defaultCardRecords = [
    {
      id: "card-1",
      playerName: "Faris Alfaridzi",
      teamName: "Vamos Academy U-16",
      jerseyNumber: 10,
      yellowCards: 2,
      redCards: 0,
      status: "SUSPENDED",
      banReason: "Akumulasi 2 Kartu Kuning (Pekan 3 & Pekan 5)",
      banMatch: "Pekan 6 vs Cosmo JNE",
      lastFoulMatch: "Vamos vs Black Steel (Menit 34')",
    },
    {
      id: "card-2",
      playerName: "Rizky Ramadhan",
      teamName: "Black Steel FC U-16",
      jerseyNumber: 7,
      yellowCards: 1,
      redCards: 1,
      status: "SUSPENDED",
      banReason: "Kartu Merah Langsung (Pelanggaran Keras Terakhir)",
      banMatch: "Pekan 6 & Pekan 7",
      lastFoulMatch: "Black Steel vs Bintang Timur (Menit 38')",
    },
    {
      id: "card-3",
      playerName: "Bintang Pratama",
      teamName: "Bintang Timur Sby",
      jerseyNumber: 4,
      yellowCards: 1,
      redCards: 0,
      status: "ACTIVE",
      banReason: "-",
      banMatch: "-",
      lastFoulMatch: "BTS vs Fafage (Menit 12')",
    },
    {
      id: "card-4",
      playerName: "Muhammad Iqbal",
      teamName: "Cosmo JNE Jakarta",
      jerseyNumber: 9,
      yellowCards: 1,
      redCards: 0,
      status: "ACTIVE",
      banReason: "-",
      banMatch: "-",
      lastFoulMatch: "Cosmo vs Kancil WHW (Menit 27')",
    },
  ];

  let cardRecords = [...defaultCardRecords];

  onMount(async () => {
    try {
      const records = await fetchDisciplinary();
      if (records && records.length > 0) {
        cardRecords = records.map(r => {
          const p = $playersStore.find(x => x.id === r.playerId);
          const t = p ? $teamsStore.find(x => x.id === p.teamId) : undefined;
          return {
            id: r.id,
            playerName: r.playerName || p?.fullName || "Pemain Futsal",
            teamName: t?.name || "Tim AAFI",
            jerseyNumber: r.jerseyNumber ?? p?.jerseyNumber ?? 10,
            yellowCards: r.cardType === "YELLOW" ? 1 : 0,
            redCards: r.cardType === "RED" ? 1 : 0,
            status: r.banStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
            banReason: r.reason || "Pelanggaran disiplin pertandingan",
            banMatch: `Larangan ${r.banMatchesCount || 1} Pertandingan`,
            lastFoulMatch: `Menit ${r.minute || 0}'`,
          };
        });
      }
    } catch (err) {
      console.warn("fetchDisciplinary fallback:", err);
    }
  });

  // New card input form state
  let selectedPlayerName = "Faris Alfaridzi";
  let selectedCardType: "YELLOW" | "RED" = "YELLOW";
  let matchName = "Pekan 5: Vamos vs Black Steel";
  let minuteFoul = "24";
  let foulReason = "Tackle terlambat dari belakang";
  let successNotice = false;

  async function handleAddCard() {
    const matchedPlayer = $playersStore.find(p => 
      p.fullName.toLowerCase().includes(selectedPlayerName.toLowerCase()) || 
      (p.nickname && p.nickname.toLowerCase().includes(selectedPlayerName.toLowerCase()))
    );

    const playerId = matchedPlayer?.id || $playersStore[0]?.id || "ply-1";
    const team = matchedPlayer ? $teamsStore.find(t => t.id === matchedPlayer.teamId) : undefined;

    const newRecord = {
      id: "card-" + Date.now(),
      playerName: matchedPlayer?.fullName || selectedPlayerName,
      teamName: team?.name || "Tim AAFI",
      jerseyNumber: matchedPlayer?.jerseyNumber || 10,
      yellowCards: selectedCardType === "YELLOW" ? 1 : 0,
      redCards: selectedCardType === "RED" ? 1 : 0,
      status: selectedCardType === "RED" ? "SUSPENDED" : "ACTIVE",
      banReason: foulReason,
      banMatch: selectedCardType === "RED" ? "Pekan Berikutnya" : "-",
      lastFoulMatch: `${matchName} (Menit ${minuteFoul}')`,
    };

    cardRecords = [newRecord, ...cardRecords];
    successNotice = true;
    setTimeout(() => successNotice = false, 3000);

    try {
      await createDisciplinaryApi({
        id: newRecord.id,
        playerId,
        cardType: selectedCardType,
        minute: parseInt(minuteFoul) || 0,
        reason: foulReason,
        banMatchesCount: selectedCardType === "RED" ? 2 : 0,
        banStatus: selectedCardType === "RED" ? "ACTIVE" : "SERVED",
      });
    } catch (err) {
      console.warn("createDisciplinaryApi failed:", err);
    }
  }

  async function handleDeleteCard(id: string) {
    if (confirm("Apakah Anda yakin ingin membatalkan/menghapus catatan sanksi ini?")) {
      cardRecords = cardRecords.filter(c => c.id !== id);
      await deleteDisciplinaryApi(id);
    }
  }
</script>

<svelte:head>
  <title>Rekap Kartu & Suspensi Pemain | AAFI Admin</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-brand-500/15">
    <div>
      <h2 class="text-xl font-bold text-white font-heading">Disiplin, Rekap Kartu & Larangan Bertanding (Bans)</h2>
      <p class="text-xs text-teal-200/60">Pemantauan akumulasi kartu kuning/merah otomatis dan status sanksi larangan bertanding resmi</p>
    </div>
    
    <!-- Tab Controls -->
    <div class="flex space-x-1 bg-navy-900 p-1 rounded-xl border border-brand-500/20">
      <button 
        on:click={() => activeTab = "KARTU"}
        class="px-3 py-1.5 rounded-lg text-xs font-bold transition {activeTab === 'KARTU' ? 'bg-brand-500 text-navy-950 font-black' : 'text-teal-200 hover:text-white'}"
      >
        🟨 Rekap Kartu
      </button>
      <button 
        on:click={() => activeTab = "BANS"}
        class="px-3 py-1.5 rounded-lg text-xs font-bold transition {activeTab === 'BANS' ? 'bg-rose-500 text-white font-black' : 'text-teal-200 hover:text-white'}"
      >
        🚫 Sanksi Larangan (Bans)
      </button>
      <button 
        on:click={() => activeTab = "INPUT"}
        class="px-3 py-1.5 rounded-lg text-xs font-bold transition {activeTab === 'INPUT' ? 'bg-teal-400 text-navy-950 font-black' : 'text-teal-200 hover:text-white'}"
      >
        ➕ Input Kartu
      </button>
    </div>
  </div>

  <!-- Tab 1: Rekap Kartu -->
  {#if activeTab === "KARTU"}
    <div class="glass-panel rounded-2xl border border-brand-500/20 overflow-hidden shadow-xl">
      <div class="px-6 py-4 bg-navy-900/80 border-b border-brand-500/20 flex justify-between items-center">
        <h3 class="text-sm font-bold text-white font-heading">Daftar Akumulasi Kartu Pemain</h3>
        <span class="text-xs text-teal-200/60">Total Pelanggaran Tercatat: {cardRecords.length} Atlet</span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-teal-100">
          <thead class="bg-navy-950/80 text-[11px] uppercase tracking-wider text-brand-300 font-bold border-b border-brand-500/15">
            <tr>
              <th class="py-3.5 px-4">Pemain</th>
              <th class="py-3.5 px-4">Klub / Tim</th>
              <th class="py-3.5 px-4 text-center">Kartu Kuning</th>
              <th class="py-3.5 px-4 text-center">Kartu Merah</th>
              <th class="py-3.5 px-4">Pelanggaran Terakhir</th>
              <th class="py-3.5 px-4 text-center">Status Laga</th>
              <th class="py-3.5 px-4 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-brand-500/10 font-medium">
            {#each cardRecords as r}
              <tr class="hover:bg-brand-500/5 transition">
                <td class="py-3 px-4 font-bold text-white flex items-center space-x-2">
                  <span class="w-6 h-6 rounded-md bg-navy-800 text-brand-300 font-mono font-black flex items-center justify-center text-[10px]">
                    #{r.jerseyNumber}
                  </span>
                  <span>{r.playerName}</span>
                </td>
                <td class="py-3 px-4 text-teal-200">{r.teamName}</td>
                <td class="py-3 px-4 text-center">
                  <span class="inline-flex items-center space-x-1 font-bold text-amber-300 bg-amber-400/10 px-2.5 py-0.5 rounded-full border border-amber-400/20">
                    <span class="w-2.5 h-3.5 bg-amber-400 rounded-sm"></span>
                    <span>{r.yellowCards}</span>
                  </span>
                </td>
                <td class="py-3 px-4 text-center">
                  <span class="inline-flex items-center space-x-1 font-bold text-rose-300 bg-rose-500/10 px-2.5 py-0.5 rounded-full border border-rose-500/20">
                    <span class="w-2.5 h-3.5 bg-rose-500 rounded-sm"></span>
                    <span>{r.redCards}</span>
                  </span>
                </td>
                <td class="py-3 px-4 text-xs text-teal-200/70">{r.lastFoulMatch}</td>
                <td class="py-3 px-4 text-center">
                  {#if r.status === 'SUSPENDED'}
                    <span class="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-bold border border-rose-500/30">
                      🚫 Sanksi Larangan
                    </span>
                  {:else}
                    <span class="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                      ✓ Siap Tanding
                    </span>
                  {/if}
                </td>
                <td class="py-3 px-4 text-center">
                  <button 
                    on:click={() => handleDeleteCard(r.id)}
                    title="Hapus Catatan Kartu"
                    class="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition text-xs"
                  >
                    🗑️
                  </button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  {/if}

  <!-- Tab 2: Sanksi Larangan Bertanding (Bans) -->
  {#if activeTab === "BANS"}
    <div class="space-y-4">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        {#each cardRecords.filter(r => r.status === 'SUSPENDED') as ban}
          <div class="glass-panel p-6 rounded-2xl border border-rose-500/30 bg-rose-950/10 space-y-4 shadow-xl">
            <div class="flex items-center justify-between">
              <span class="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-xs font-black border border-rose-500/40 flex items-center space-x-1">
                <span>🚫 SK DISIPLIN RESMI</span>
              </span>
              <span class="text-xs font-mono text-rose-200/70">Ref: SK-DIS/2026/08</span>
            </div>

            <div class="space-y-1">
              <h3 class="text-lg font-black text-white font-heading">{ban.playerName}</h3>
              <p class="text-xs text-teal-200/80">{ban.teamName} • Jersey #{ban.jerseyNumber}</p>
            </div>

            <div class="bg-navy-950/80 p-3.5 rounded-xl border border-rose-500/20 space-y-2 text-xs">
              <div class="flex justify-between">
                <span class="text-teal-200/60">Alasan Hukuman:</span>
                <span class="font-bold text-rose-300">{ban.banReason}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-teal-200/60">Dilarang Bermain Pada:</span>
                <span class="font-bold text-white font-mono">{ban.banMatch}</span>
              </div>
            </div>

            <div class="flex items-center justify-between pt-1">
              <p class="text-[11px] text-teal-200/50 leading-relaxed italic">
                *Pemain dilarang masuk DSP.
              </p>
              <button 
                on:click={() => handleDeleteCard(ban.id)}
                class="px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-xs font-bold transition flex items-center space-x-1"
              >
                <span>Cabut Sanksi</span>
              </button>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <!-- Tab 3: Form Input Kartu -->
  {#if activeTab === "INPUT"}
    <div class="glass-panel p-6 sm:p-8 rounded-2xl border border-brand-500/25 max-w-2xl mx-auto space-y-6 shadow-2xl">
      <div>
        <h3 class="text-base font-bold text-white font-heading">Input Pencatatan Kartu Wasit</h3>
        <p class="text-xs text-teal-200/60">Catat kartu kuning / merah yang dikeluarkan wasit pada pertandingan</p>
      </div>

      {#if successNotice}
        <div class="p-3 bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs font-bold">
          ✓ Kartu pelanggaran berhasil dicatat ke dalam database disiplin turnamen!
        </div>
      {/if}

      <div class="space-y-4 text-xs">
        <div>
          <label class="block text-teal-200/80 mb-1 font-semibold">Nama Pemain Terkena Kartu</label>
          <input 
            type="text" 
            bind:value={selectedPlayerName}
            class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-400"
          />
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-teal-200/80 mb-1 font-semibold">Jenis Kartu</label>
            <select 
              bind:value={selectedCardType}
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-400"
            >
              <option value="YELLOW">🟨 Kartu Kuning</option>
              <option value="RED">🟥 Kartu Merah Langsung</option>
            </select>
          </div>

          <div>
            <label class="block text-teal-200/80 mb-1 font-semibold">Menit Pelanggaran</label>
            <input 
              type="text" 
              bind:value={minuteFoul}
              placeholder="Contoh: 32'"
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-400 font-mono"
            />
          </div>
        </div>

        <div>
          <label class="block text-teal-200/80 mb-1 font-semibold">Pertandingan</label>
          <input 
            type="text" 
            bind:value={matchName}
            class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-400"
          />
        </div>

        <div>
          <label class="block text-teal-200/80 mb-1 font-semibold">Keterangan / Deskripsi Pelanggaran</label>
          <textarea 
            rows="2"
            bind:value={foulReason}
            class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-400"
          ></textarea>
        </div>

        <button 
          on:click={handleAddCard}
          class="w-full py-3 bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black rounded-xl text-xs shadow-lg shadow-brand-500/30 transition"
        >
          Simpan Laporan Kartu & Perbarui Status Akumulasi
        </button>
      </div>
    </div>
  {/if}
</div>

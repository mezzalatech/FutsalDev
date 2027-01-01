<script lang="ts">
  import "../app.css";
  import { onMount, onDestroy } from "svelte";
  import { page } from "$app/stores";
  import AdminSidebar from "$lib/components/admin/AdminSidebar.svelte";
  import AdminHeader from "$lib/components/admin/AdminHeader.svelte";
  import AthletixNav from "$lib/components/public/AthletixNav.svelte";
  import AthletixFooter from "$lib/components/public/AthletixFooter.svelte";
  import { 
    API_BASE,
    apiOfflineStore,
    fetchAcademies, 
    fetchTeams, 
    fetchPlayers, 
    fetchMatches, 
    fetchStandings, 
    fetchArticles, 
    fetchCompetitions,
    fetchAgeCategories,
    fetchCoachLicenses,
    fetchOfficials,
    fetchVenues,
    fetchTransfers
  } from "$lib/api";
  import { 
    academiesStore, 
    teamsStore, 
    playersStore, 
    matchesStore, 
    standingsStore, 
    articlesStore, 
    competitionsStore,
    ageCategoriesStore,
    coachLicensesStore,
    officialsStore,
    venuesStore,
    transfersStore
  } from "$lib/stores/futsal";

  export let data: any = undefined;
  export let params: any = undefined;

  let liveAlert: {
    show: boolean;
    title: string;
    message: string;
    type: "GOAL" | "CARD" | "INFO";
  } = {
    show: false,
    title: "",
    message: "",
    type: "INFO",
  };
  let alertTimeout: any = null;
  let eventSource: EventSource | null = null;

  function showAlert(title: string, message: string, type: "GOAL" | "CARD" | "INFO" = "INFO") {
    if (alertTimeout) clearTimeout(alertTimeout);
    liveAlert = { show: true, title, message, type };
    alertTimeout = setTimeout(() => {
      liveAlert.show = false;
    }, 6000);
  }

  onMount(async () => {
    // 1. Initial Data Fetch & Hydration
    try {
      const [academies, teams, players, matches, standings, articles, competitions, ageCats, coachLics, officials, venues, transfers] = await Promise.all([
        fetchAcademies(),
        fetchTeams(),
        fetchPlayers(),
        fetchMatches(),
        fetchStandings(),
        fetchArticles(),
        fetchCompetitions(),
        fetchAgeCategories(),
        fetchCoachLicenses(),
        fetchOfficials(),
        fetchVenues(),
        fetchTransfers(),
      ]);
      if (academies) academiesStore.set(academies);
      if (teams) teamsStore.set(teams);
      if (players) playersStore.set(players);
      if (matches) matchesStore.set(matches);
      if (standings) standingsStore.set(standings);
      if (articles) articlesStore.set(articles);
      if (competitions) competitionsStore.set(competitions);
      if (ageCats) ageCategoriesStore.set(ageCats);
      if (coachLics) coachLicensesStore.set(coachLics);
      if (officials) officialsStore.set(officials);
      if (venues) venuesStore.set(venues);
      if (transfers) transfersStore.set(transfers);
    } catch (err) {
      console.warn("Hydration fallback:", err);
    }

    // 2. Real-time Live SSE Stream
    try {
      eventSource = new EventSource(`${API_BASE}/matches/live-stream`);
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "MATCH_EVENT") {
            const ev = data.event;
            if (ev.eventType === "GOAL") {
              showAlert("⚽ GOOOLL!", `Gol tercipta pada menit ${ev.minute}' oleh ${ev.playerName || 'Pemain'}!`, "GOAL");
            } else if (ev.eventType === "RED_CARD") {
              showAlert("🟥 KARTU MERAH!", `Wasit memberikan kartu merah pada menit ${ev.minute}'!`, "CARD");
            } else if (ev.eventType === "YELLOW_CARD") {
              showAlert("🟨 KARTU KUNING", `Peringatan kartu kuning pada menit ${ev.minute}'`, "CARD");
            }
          }
        } catch {
          // ignore parse errors
        }
      };
      eventSource.onerror = () => {
        // Silent reconnect / fallback
      };
    } catch {
      // SSE not available
    }
  });

  onDestroy(() => {
    if (eventSource) eventSource.close();
    if (alertTimeout) clearTimeout(alertTimeout);
  });

  $: path = $page.url.pathname;
  $: isAdminRoute = (path.startsWith("/admin") || path.startsWith("/manager")) && !path.startsWith("/login") && !path.startsWith("/register");

  $: headerTitle = path.includes("pertandingan") 
    ? "Manajemen Pertandingan & Live Score"
    : path.includes("pemain") 
    ? "Database Atlet & Verifikasi Dokumen"
    : path.includes("official") 
    ? "Database Official & Staf Tim"
    : path.includes("kategori-usia")
    ? "Master Data Kategori Usia (KU)"
    : path.includes("lisensi-pelatih")
    ? "Master Data Lisensi Kepelatihan"
    : path.includes("akademi") 
    ? "Akademi & Manajemen Tim Kelompok Usia"
    : path.includes("turnamen")
    ? "Bagan Sistem Gugur & Undian TM"
    : path.includes("klasemen")
    ? "Klasemen & Poin Fairplay"
    : path.includes("jadwal")
    ? "Jadwal Pertandingan & E-Ticket"
    : path.includes("disiplin")
    ? "Rekapitulasi Disiplin & Larangan Bertanding"
    : path.includes("officers")
    ? "Perangkat Pertandingan & Lisensi Wasit"
    : path.includes("reports")
    ? "Pusat Laporan & Cetak Lembar DSP A4"
    : path.includes("database")
    ? "Database Snapshot & Backup Recovery"
    : path.includes("berita") 
    ? "CMS Berita & Pengumuman Liga"
    : "Dashboard Ringkasan AAFI Nasional";

  $: headerSubtitle = path.includes("pertandingan")
    ? "Timer 2x20 menit, 5-foul rule, dan kontrol skor langsung"
    : path.includes("pemain")
    ? "Screening keaslian NISN/Akte/KK dan pencetakan KTA QR"
    : path.includes("official")
    ? "Registrasi Manajer, Pelatih Kepala, Asisten, Medis/Fisio, dan Kitman Tim"
    : path.includes("kategori-usia")
    ? "Regulasi batas umur, tahun kelahiran atlet, dan sinkronisasi pendaftaran"
    : path.includes("lisensi-pelatih")
    ? "Standarisasi sertifikasi kepelatihan FFI (Nasional) & AFC Level 1/2/3"
    : path.includes("akademi")
    ? "Kelola klub resmi, divisi kelompok usia, dan lisensi pelatih"
    : path.includes("turnamen")
    ? "Bagan babak eliminasi nasional dan simulator undian grup"
    : path.includes("klasemen")
    ? "Perhitungan otomatis poin klasemen dan tie-breaker fairplay"
    : path.includes("jadwal")
    ? "Jadwal pertandingan mendatang dan generator pass QR"
    : path.includes("berita")
    ? "Publikasi berita pers, materi edukasi taktik, dan regulasi"
    : "Panel Kontrol Operasional Asosiasi Akademi Futsal Indonesia";
</script>

<svelte:head>
  <title>Athletix – Events & Competitions</title>
</svelte:head>

{#if $apiOfflineStore}
  <div class="print:hidden bg-amber-500 text-navy-950 text-xs font-bold text-center px-4 py-2 sticky top-0 z-[10000]">
    Backend API tidak dapat dihubungi — menampilkan mode pratinjau lokal. Perubahan tidak tersimpan ke server sampai koneksi pulih.
  </div>
{/if}

{#if !isAdminRoute}
  <!-- Public Athletix Modern Webflow Shell -->
  <div class="min-h-screen flex flex-col bg-[#fafafa] text-[#0d0d0d] font-host-grotesk antialiased selection:bg-[#cc1c4b] selection:text-white">
    <AthletixNav />
    <main class="flex-1">
      <slot />
    </main>
    <AthletixFooter />
  </div>
{:else}
  <!-- Admin & Management Panel Shell (Sapphire Frost Theme) -->
  <div class="min-h-screen bg-navy-950 flex text-slate-100 antialiased font-sans selection:bg-brand-500/30 selection:text-brand-300 print:bg-white print:text-black print:min-h-0 print:block">
    <!-- Modern Left Sidebar Navigation -->
    <div class="print:hidden">
      <AdminSidebar />
    </div>

    <!-- Main View Area -->
    <div class="flex-1 flex flex-col min-w-0 print:block">
      <div class="print:hidden">
        <AdminHeader 
          title={headerTitle}
          subtitle={headerSubtitle}
        />
      </div>
      
      <main class="flex-1 p-6 sm:p-8 overflow-y-auto print:p-0 print:overflow-visible print:bg-white print:text-black">
        <slot />
      </main>
    </div>
  </div>
{/if}

<!-- Live Real-Time Toast Notification -->
{#if liveAlert.show}
  <div class="print:hidden fixed top-5 right-5 z-[9999] max-w-sm w-full animate-bounce">
    <div class="p-4 rounded-2xl bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 border-2 {liveAlert.type === 'GOAL' ? 'border-brand-400 shadow-brand-500/40' : 'border-rose-400 shadow-rose-500/40'} shadow-2xl flex items-start space-x-3 backdrop-blur-xl">
      <div class="p-2.5 rounded-xl {liveAlert.type === 'GOAL' ? 'bg-brand-500/20 text-brand-300' : 'bg-rose-500/20 text-rose-300'} text-xl font-black">
        {liveAlert.type === 'GOAL' ? '⚽' : '⚠️'}
      </div>
      <div class="flex-1">
        <h4 class="text-sm font-black text-white font-heading">{liveAlert.title}</h4>
        <p class="text-xs text-teal-200/80 mt-0.5">{liveAlert.message}</p>
        <span class="text-[9px] text-brand-300 font-bold uppercase tracking-wider mt-1 block">🔴 Live Feed AAFI Real-Time</span>
      </div>
      <button on:click={() => liveAlert.show = false} class="text-teal-200/60 hover:text-white text-xs">✕</button>
    </div>
  </div>
{/if}

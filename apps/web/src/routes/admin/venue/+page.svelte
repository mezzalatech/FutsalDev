<script lang="ts">
  import { venuesStore, matchesStore, competitionsStore, createVenue, updateVenue, deleteVenue } from "$lib/stores/futsal";
  import type { Venue } from "$lib/types";

  // Search & Filter State
  let searchQuery = "";
  let selectedCityFilter = "ALL";
  let selectedSurfaceFilter = "ALL";
  let selectedStatusFilter = "ALL";
  let viewMode: "GRID" | "TABLE" = "GRID";

  // Modal States
  let isCreateModalOpen = false;
  let isEditModalOpen = false;
  let isDetailModalOpen = false;
  let isDeleteModalOpen = false;
  let selectedVenue: Venue | null = null;
  let venueToDelete: Venue | null = null;

  // Form State for Add / Edit
  let formId = "";
  let formName = "";
  let formCity = "Kabupaten Paser";
  let formProvince = "Kalimantan Timur";
  let formAddress = "";
  let formLatitude = -1.828514;
  let formLongitude = 116.143821;
  let formLength = 40;
  let formWidth = 20;
  let formSurfaceType = "Interlocking Polypropylene";
  let formNumberOfCourts = 2;
  let formPitchNames = ["Lapangan 1", "Lapangan 2"];
  let formNewPitchName = "";
  let formFacilities: string[] = [
    "Tribun Penonton",
    "Papan Skor Digital",
    "Ruang Ganti & Shower",
    "Musholla",
    "Area Parkir Luas"
  ];
  let formPhotoUrl = "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80";
  let formContactPerson = "";
  let formPhone = "";
  let formStatus: "AKTIF" | "MAINTENANCE" | "TIDAK_AKTIF" = "AKTIF";

  const availableFacilitiesList = [
    "Tribun Penonton",
    "Papan Skor Digital",
    "Papan Skor LED",
    "Ruang Ganti & Shower",
    "Ruang Medis & Doping",
    "Ruang Wasit AC",
    "Musholla",
    "Kantin & Pro Shop",
    "Area Parkir Luas",
    "Lampu Standar FIFA (1200 Lux)",
    "Wi-Fi High Speed",
    "CCTV & Keamanan 24 Jam"
  ];

  const surfaceOptions = [
    "Interlocking Polypropylene",
    "Vinyl Taraflex",
    "Parquet Kayu",
    "Rumput Sintetis",
    "Semen Halus"
  ];

  // Unique Cities for Filter
  $: uniqueCities = Array.from(new Set($venuesStore.map(v => v.city))).filter(Boolean).sort();

  // Filtered Venues
  $: filteredVenues = $venuesStore.filter(v => {
    // Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = v.name.toLowerCase().includes(q);
      const matchCity = v.city.toLowerCase().includes(q);
      const matchAddr = v.address.toLowerCase().includes(q);
      const matchPic = (v.contactPerson && v.contactPerson.toLowerCase().includes(q)) || false;
      const matchSurface = v.surfaceType.toLowerCase().includes(q);
      if (!matchName && !matchCity && !matchAddr && !matchPic && !matchSurface) return false;
    }

    // City Filter
    if (selectedCityFilter !== "ALL" && v.city !== selectedCityFilter) return false;

    // Surface Filter
    if (selectedSurfaceFilter !== "ALL" && v.surfaceType !== selectedSurfaceFilter) return false;

    // Status Filter
    if (selectedStatusFilter !== "ALL" && v.status !== selectedStatusFilter) return false;

    return true;
  });

  // KPI Metrics
  $: totalVenues = $venuesStore.length;
  $: totalPitches = $venuesStore.reduce((acc, v) => acc + (Number(v.numberOfCourts) || 1), 0);
  $: fifaStandardVenues = $venuesStore.filter(v => v.length >= 38 && v.width >= 18).length;
  $: activeVenuesCount = $venuesStore.filter(v => v.status === "AKTIF").length;

  function openCreateModal() {
    formId = "ven-" + Date.now();
    formName = "";
    formCity = "Kabupaten Paser";
    formProvince = "Kalimantan Timur";
    formAddress = "";
    formLatitude = -1.8285;
    formLongitude = 116.1438;
    formLength = 40;
    formWidth = 20;
    formSurfaceType = "Interlocking Polypropylene";
    formNumberOfCourts = 2;
    formPitchNames = ["Lapangan 1", "Lapangan 2"];
    formNewPitchName = "";
    formFacilities = [
      "Tribun Penonton",
      "Papan Skor Digital",
      "Ruang Ganti & Shower",
      "Musholla",
      "Area Parkir Luas"
    ];
    formPhotoUrl = "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80";
    formContactPerson = "";
    formPhone = "";
    formStatus = "AKTIF";
    isCreateModalOpen = true;
  }

  function openEditModal(v: Venue) {
    selectedVenue = v;
    formId = v.id;
    formName = v.name;
    formCity = v.city;
    formProvince = v.province;
    formAddress = v.address;
    formLatitude = v.latitude;
    formLongitude = v.longitude;
    formLength = v.length;
    formWidth = v.width;
    formSurfaceType = v.surfaceType;
    formNumberOfCourts = v.numberOfCourts;
    formPitchNames = v.pitchNames && v.pitchNames.length > 0 ? [...v.pitchNames] : [`Lapangan 1`];
    formNewPitchName = "";
    formFacilities = v.facilities ? [...v.facilities] : [];
    formPhotoUrl = v.photoUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80";
    formContactPerson = v.contactPerson || "";
    formPhone = v.phone || "";
    formStatus = v.status || "AKTIF";
    isEditModalOpen = true;
  }

  function openDetailModal(v: Venue) {
    selectedVenue = v;
    isDetailModalOpen = true;
  }

  function openDeleteModal(v: Venue) {
    venueToDelete = v;
    isDeleteModalOpen = true;
  }

  function handleAddPitchName() {
    if (formNewPitchName.trim() && !formPitchNames.includes(formNewPitchName.trim())) {
      formPitchNames = [...formPitchNames, formNewPitchName.trim()];
      formNumberOfCourts = formPitchNames.length;
      formNewPitchName = "";
    }
  }

  function handleRemovePitchName(pitch: string) {
    formPitchNames = formPitchNames.filter(p => p !== pitch);
    formNumberOfCourts = Math.max(1, formPitchNames.length);
  }

  function toggleFacility(fac: string) {
    if (formFacilities.includes(fac)) {
      formFacilities = formFacilities.filter(f => f !== fac);
    } else {
      formFacilities = [...formFacilities, fac];
    }
  }

  function saveCreateVenue() {
    if (!formName.trim() || !formCity.trim() || !formAddress.trim()) {
      alert("Nama venue, kota, dan alamat lengkap wajib diisi!");
      return;
    }

    const newVenue: Venue = {
      id: formId || "ven-" + Date.now(),
      name: formName.trim(),
      city: formCity.trim(),
      province: formProvince.trim(),
      address: formAddress.trim(),
      latitude: Number(formLatitude) || 0,
      longitude: Number(formLongitude) || 0,
      length: Number(formLength) || 40,
      width: Number(formWidth) || 20,
      surfaceType: formSurfaceType,
      numberOfCourts: Number(formNumberOfCourts) || 1,
      pitchNames: formPitchNames.length > 0 ? formPitchNames : ["Lap. Utama"],
      facilities: formFacilities,
      photoUrl: formPhotoUrl.trim() || undefined,
      contactPerson: formContactPerson.trim() || undefined,
      phone: formPhone.trim() || undefined,
      googleMapsUrl: `https://maps.google.com/?q=${formLatitude},${formLongitude}`,
      status: formStatus,
      createdAt: new Date().toISOString().split("T")[0],
    };

    createVenue(newVenue);
    isCreateModalOpen = false;
  }

  function saveEditVenue() {
    if (!selectedVenue) return;
    if (!formName.trim() || !formCity.trim() || !formAddress.trim()) {
      alert("Nama venue, kota, dan alamat lengkap wajib diisi!");
      return;
    }

    const updatedVenue: Venue = {
      ...selectedVenue,
      name: formName.trim(),
      city: formCity.trim(),
      province: formProvince.trim(),
      address: formAddress.trim(),
      latitude: Number(formLatitude) || 0,
      longitude: Number(formLongitude) || 0,
      length: Number(formLength) || 40,
      width: Number(formWidth) || 20,
      surfaceType: formSurfaceType,
      numberOfCourts: Number(formNumberOfCourts) || 1,
      pitchNames: formPitchNames.length > 0 ? formPitchNames : ["Lap. Utama"],
      facilities: formFacilities,
      photoUrl: formPhotoUrl.trim() || undefined,
      contactPerson: formContactPerson.trim() || undefined,
      phone: formPhone.trim() || undefined,
      googleMapsUrl: `https://maps.google.com/?q=${formLatitude},${formLongitude}`,
      status: formStatus,
    };

    updateVenue(updatedVenue);
    isEditModalOpen = false;
  }

  function confirmDeleteVenue() {
    if (venueToDelete) {
      deleteVenue(venueToDelete.id);
      isDeleteModalOpen = false;
      venueToDelete = null;
    }
  }

  // Dimension Category Evaluation
  function getDimensionBadge(length: number, width: number): { label: string; color: string; desc: string } {
    if (length >= 38 && length <= 42 && width >= 20 && width <= 25) {
      return { label: "FIFA International Match", color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40", desc: "Sesuai regulasi resmi FIFA Futsal World Cup" };
    }
    if (length >= 38 && width >= 18) {
      return { label: "Standar Nasional (FFI / AAFI)", color: "bg-brand-500/20 text-brand-300 border-brand-500/40", desc: "Standar Liga & Kejurnas Futsal Indonesia" };
    }
    return { label: "Standar Lapangan Grassroots", color: "bg-amber-500/20 text-amber-300 border-amber-500/40", desc: "Cocok untuk pembinaan usia dini & festival" };
  }

  $: formDimensionEval = getDimensionBadge(formLength, formWidth);
</script>


<div class="space-y-6">
  
  <!-- Page Header -->
  <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-navy-900/60 p-6 rounded-3xl border border-brand-500/15 backdrop-blur-xl shadow-xl">
    <div>
      <div class="flex items-center space-x-2 text-brand-300 text-xs font-mono font-bold uppercase tracking-wider mb-1">
        <span>🏟️ Master Database & Fasilitas</span>
        <span>•</span>
        <span>Asosiasi Akademi Futsal Indonesia</span>
      </div>
      <h1 class="text-2xl sm:text-3xl font-black text-white font-heading tracking-wide">
        Database Venue & Lapangan Futsal
      </h1>
      <p class="text-xs sm:text-sm text-teal-200/70 mt-1 max-w-2xl">
        Manajemen lengkap data arena, koordinat GPS (Latitude / Longitude), dimensi ukuran standar nasional/FIFA, spesifikasi lantai, serta fasilitas lapangan untuk penjadwalan kompetisi.
      </p>
    </div>

    <div class="flex items-center space-x-3 shrink-0">
      <button 
        on:click={openCreateModal}
        class="px-5 py-3 rounded-2xl bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 text-navy-950 font-black text-xs sm:text-sm shadow-xl shadow-brand-500/25 hover:from-brand-500 hover:to-brand-300 transition flex items-center space-x-2 active:scale-95"
      >
        <span>➕</span>
        <span>Tambah Venue Baru</span>
      </button>
    </div>
  </div>

  <!-- KPI Metric Cards -->
  <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
    <div class="glass-panel p-5 rounded-3xl border border-brand-500/20 relative overflow-hidden group hover:border-brand-400/50 transition">
      <div class="flex justify-between items-start">
        <div>
          <span class="text-[11px] font-bold text-teal-200/60 uppercase tracking-wider">Total GOR & Arena</span>
          <div class="text-2xl sm:text-3xl font-black text-white font-heading mt-1">{totalVenues}</div>
        </div>
        <span class="p-3 rounded-2xl bg-brand-500/15 text-brand-300 text-xl border border-brand-500/30">🏟️</span>
      </div>
      <div class="text-[11px] text-teal-300/60 mt-3 flex items-center space-x-1">
        <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
        <span>{activeVenuesCount} Venue Status Aktif</span>
      </div>
    </div>

    <div class="glass-panel p-5 rounded-3xl border border-brand-500/20 relative overflow-hidden group hover:border-brand-400/50 transition">
      <div class="flex justify-between items-start">
        <div>
          <span class="text-[11px] font-bold text-teal-200/60 uppercase tracking-wider">Total Lapangan (Pitches)</span>
          <div class="text-2xl sm:text-3xl font-black text-emerald-400 font-heading mt-1">{totalPitches}</div>
        </div>
        <span class="p-3 rounded-2xl bg-emerald-500/15 text-emerald-300 text-xl border border-emerald-500/30">⚽</span>
      </div>
      <div class="text-[11px] text-emerald-300/70 mt-3">
        Kapasitas Pertandingan Serentak
      </div>
    </div>

    <div class="glass-panel p-5 rounded-3xl border border-brand-500/20 relative overflow-hidden group hover:border-brand-400/50 transition">
      <div class="flex justify-between items-start">
        <div>
          <span class="text-[11px] font-bold text-teal-200/60 uppercase tracking-wider">Standar Nasional / FIFA</span>
          <div class="text-2xl sm:text-3xl font-black text-brand-300 font-heading mt-1">{fifaStandardVenues}</div>
        </div>
        <span class="p-3 rounded-2xl bg-amber-500/15 text-amber-300 text-xl border border-amber-500/30">📐</span>
      </div>
      <div class="text-[11px] text-teal-300/60 mt-3">
        Minimal 38m × 18m Terverifikasi
      </div>
    </div>

    <div class="glass-panel p-5 rounded-3xl border border-brand-500/20 relative overflow-hidden group hover:border-brand-400/50 transition">
      <div class="flex justify-between items-start">
        <div>
          <span class="text-[11px] font-bold text-teal-200/60 uppercase tracking-wider">Sebaran Kota & Daerah</span>
          <div class="text-2xl sm:text-3xl font-black text-purple-300 font-heading mt-1">{uniqueCities.length}</div>
        </div>
        <span class="p-3 rounded-2xl bg-purple-500/15 text-purple-300 text-xl border border-purple-500/30">📍</span>
      </div>
      <div class="text-[11px] text-purple-300/70 mt-3 truncate">
        {uniqueCities.slice(0, 2).join(", ")}...
      </div>
    </div>
  </div>

  <!-- Filter & Search Toolbar -->
  <div class="glass-panel p-4 rounded-2xl border border-brand-500/20 flex flex-col md:flex-row items-center justify-between gap-3">
    
    <!-- Search Box -->
    <div class="relative w-full md:w-80">
      <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-teal-400/60 text-xs">🔍</span>
      <input 
        type="text" 
        bind:value={searchQuery}
        placeholder="Cari nama venue, kota, alamat, atau PIC..."
        class="w-full bg-navy-950 border border-brand-500/30 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-teal-300/40 focus:outline-none focus:border-brand-400"
      />
      {#if searchQuery}
        <button 
          on:click={() => searchQuery = ""}
          class="absolute inset-y-0 right-0 pr-2.5 flex items-center text-teal-300/60 hover:text-white text-xs"
        >
          ✕
        </button>
      {/if}
    </div>

    <!-- Dropdown Filters -->
    <div class="flex flex-wrap items-center gap-2 w-full md:w-auto">
      
      <!-- City Filter -->
      <select 
        bind:value={selectedCityFilter}
        class="bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-brand-400 cursor-pointer"
      >
        <option value="ALL">Semua Kota / Wilayah</option>
        {#each uniqueCities as c}
          <option value={c}>{c}</option>
        {/each}
      </select>

      <!-- Surface Filter -->
      <select 
        bind:value={selectedSurfaceFilter}
        class="bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-brand-400 cursor-pointer"
      >
        <option value="ALL">Semua Tipe Lantai</option>
        {#each surfaceOptions as s}
          <option value={s}>{s}</option>
        {/each}
      </select>

      <!-- Status Filter -->
      <select 
        bind:value={selectedStatusFilter}
        class="bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-brand-400 cursor-pointer"
      >
        <option value="ALL">Semua Status</option>
        <option value="AKTIF">🟢 Aktif</option>
        <option value="MAINTENANCE">🟡 Maintenance</option>
        <option value="TIDAK_AKTIF">🔴 Tidak Aktif</option>
      </select>

      <!-- View Toggle -->
      <div class="flex items-center bg-navy-950 border border-brand-500/30 rounded-xl p-0.5">
        <button 
          on:click={() => viewMode = "GRID"}
          class="px-2.5 py-1.5 rounded-lg text-xs font-bold transition {viewMode === 'GRID' ? 'bg-brand-500 text-navy-950 shadow' : 'text-teal-300/60 hover:text-white'}"
          title="Tampilan Grid Kartu"
        >
          🎴 Grid
        </button>
        <button 
          on:click={() => viewMode = "TABLE"}
          class="px-2.5 py-1.5 rounded-lg text-xs font-bold transition {viewMode === 'TABLE' ? 'bg-brand-500 text-navy-950 shadow' : 'text-teal-300/60 hover:text-white'}"
          title="Tampilan Tabel Database"
        >
          📋 Tabel
        </button>
      </div>

    </div>
  </div>

  <!-- Venue Cards Grid Mode -->
  {#if viewMode === "GRID"}
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {#if filteredVenues.length === 0}
        <div class="col-span-full text-center py-16 glass-panel rounded-3xl border border-brand-500/20 text-teal-300/60">
          <div class="text-4xl mb-2">🏟️</div>
          <p class="font-bold text-sm text-white">Tidak ada data venue yang sesuai filter pencarian.</p>
          <p class="text-xs text-teal-300/60 mt-1">Coba sesuaikan kata kunci atau reset filter kota/lantai.</p>
        </div>
      {/if}

      {#each filteredVenues as venue}
        {@const dimBadge = getDimensionBadge(venue.length, venue.width)}
        <div class="glass-panel rounded-3xl border border-brand-500/20 hover:border-brand-400/50 transition-all duration-300 flex flex-col justify-between overflow-hidden group shadow-xl">
          
          <!-- Venue Photo & Top Badges -->
          <div class="relative h-44 w-full overflow-hidden bg-navy-950">
            <img 
              src={venue.photoUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80"} 
              alt={venue.name} 
              class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/40 to-transparent"></div>

            <!-- Status Badge -->
            <div class="absolute top-3 left-3 flex items-center space-x-1.5">
              <span class="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider backdrop-blur-md border {venue.status === 'AKTIF' ? 'bg-emerald-500/80 text-white border-emerald-400/50' : venue.status === 'MAINTENANCE' ? 'bg-amber-500/80 text-white border-amber-400/50' : 'bg-rose-500/80 text-white border-rose-400/50'}">
                {venue.status}
              </span>
              <span class="px-2.5 py-1 rounded-xl text-[10px] font-bold bg-navy-950/80 text-brand-300 border border-brand-400/30 backdrop-blur-md">
                {venue.numberOfCourts} Lapangan
              </span>
            </div>

            <!-- Dimension Badge Top Right -->
            <div class="absolute top-3 right-3">
              <span class="px-2.5 py-1 rounded-xl text-[10px] font-black bg-navy-950/90 text-white border border-brand-500/40 font-mono shadow-lg">
                📐 {venue.length}m × {venue.width}m
              </span>
            </div>

            <!-- Venue Title & Location Over Image Bottom -->
            <div class="absolute bottom-3 left-3 right-3">
              <h3 class="text-base font-black text-white font-heading truncate drop-shadow-md">
                {venue.name}
              </h3>
              <p class="text-xs text-teal-200/90 flex items-center space-x-1 mt-0.5 truncate">
                <span>📍 {venue.city}, {venue.province}</span>
              </p>
            </div>
          </div>

          <!-- Body Details -->
          <div class="p-5 space-y-4 flex-1 flex flex-col justify-between">
            
            <div class="space-y-3">
              <!-- Address -->
              <p class="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                {venue.address}
              </p>

              <!-- Dimension & Surface Specs -->
              <div class="p-3 rounded-2xl bg-navy-950/80 border border-brand-500/20 space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="text-teal-300/70 font-semibold">Tipe Lantai:</span>
                  <span class="font-bold text-white font-mono">{venue.surfaceType}</span>
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="text-teal-300/70 font-semibold">Luas Lapangan:</span>
                  <span class="font-bold text-brand-300 font-mono">{venue.length * venue.width} m²</span>
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="text-teal-300/70 font-semibold">Regulasi:</span>
                  <span class="text-[10px] px-2 py-0.5 rounded-lg border font-bold {dimBadge.color}">
                    {dimBadge.label}
                  </span>
                </div>
              </div>

              <!-- GPS Coordinates & Google Maps Link -->
              <div class="flex items-center justify-between text-xs bg-brand-500/10 p-2.5 rounded-xl border border-brand-500/20">
                <div class="font-mono text-[11px] text-teal-200">
                  <span class="text-teal-400/60">Lat:</span> {venue.latitude.toFixed(4)}, <span class="text-teal-400/60">Lng:</span> {venue.longitude.toFixed(4)}
                </div>
                <a 
                  href={venue.googleMapsUrl || `https://maps.google.com/?q=${venue.latitude},${venue.longitude}`}
                  target="_blank" 
                  rel="noreferrer"
                  class="text-[11px] font-bold text-brand-300 hover:text-white flex items-center space-x-1 underline"
                >
                  <span>Buka Maps</span>
                  <span>↗</span>
                </a>
              </div>

              <!-- Pitches Available -->
              {#if venue.pitchNames && venue.pitchNames.length > 0}
                <div class="space-y-1">
                  <span class="text-[10px] font-bold text-teal-300/60 uppercase tracking-wider">Daftar Lapangan / Pitch:</span>
                  <div class="flex flex-wrap gap-1">
                    {#each venue.pitchNames as pitch}
                      <span class="px-2 py-0.5 rounded-md bg-navy-950 text-[10px] text-teal-200 border border-brand-500/20">
                        {pitch}
                      </span>
                    {/each}
                  </div>
                </div>
              {/if}

              <!-- Facilities Badges -->
              {#if venue.facilities && venue.facilities.length > 0}
                <div class="space-y-1">
                  <span class="text-[10px] font-bold text-teal-300/60 uppercase tracking-wider">Fasilitas Arena:</span>
                  <div class="flex flex-wrap gap-1">
                    {#each venue.facilities.slice(0, 3) as fac}
                      <span class="px-2 py-0.5 rounded-md bg-emerald-500/10 text-[10px] text-emerald-300 border border-emerald-500/20">
                        ✓ {fac}
                      </span>
                    {/each}
                    {#if venue.facilities.length > 3}
                      <span class="px-1.5 py-0.5 rounded-md bg-navy-950 text-[10px] text-teal-300/60 border border-brand-500/20">
                        +{venue.facilities.length - 3} lainnya
                      </span>
                    {/if}
                  </div>
                </div>
              {/if}
            </div>

            <!-- Footer Toolbar -->
            <div class="pt-3 border-t border-brand-500/15 flex items-center justify-between">
              <button 
                on:click={() => openDetailModal(venue)}
                class="text-xs font-bold text-teal-300 hover:text-white flex items-center space-x-1"
              >
                <span>🔍 Detail Arena</span>
              </button>

              <div class="flex items-center space-x-1.5">
                <button 
                  on:click={() => openEditModal(venue)}
                  class="p-2 rounded-xl bg-navy-900 border border-brand-500/30 text-teal-200 hover:text-brand-300 hover:bg-brand-500/15 transition text-xs font-bold"
                  title="Edit Data Venue"
                >
                  ✏️ Edit
                </button>
                <button 
                  on:click={() => openDeleteModal(venue)}
                  class="p-2 rounded-xl bg-navy-900 border border-rose-500/30 text-rose-300 hover:text-white hover:bg-rose-500/20 transition text-xs font-bold"
                  title="Hapus Venue"
                >
                  🗑️
                </button>
              </div>
            </div>

          </div>

        </div>
      {/each}
    </div>

  <!-- Venue Table Mode -->
  {:else}
    <div class="glass-panel rounded-3xl border border-brand-500/20 overflow-hidden shadow-2xl">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-slate-200">
          <thead class="bg-navy-900/90 text-[10px] font-black uppercase tracking-wider text-teal-300 border-b border-brand-500/20 font-heading">
            <tr>
              <th class="p-4">Nama Venue & Lokasi</th>
              <th class="p-4">Dimensi & Lantai</th>
              <th class="p-4">Koordinat GPS</th>
              <th class="p-4">Jumlah Lapangan</th>
              <th class="p-4">Penanggung Jawab (PIC)</th>
              <th class="p-4 text-center">Status</th>
              <th class="p-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-brand-500/10">
            {#if filteredVenues.length === 0}
              <tr>
                <td colspan="7" class="p-8 text-center text-teal-300/60">
                  Tidak ada data venue yang cocok.
                </td>
              </tr>
            {/if}

            {#each filteredVenues as v}
              {@const dimBadge = getDimensionBadge(v.length, v.width)}
              <tr class="hover:bg-brand-500/5 transition">
                <td class="p-4">
                  <div class="flex items-center space-x-3">
                    <img src={v.photoUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80"} alt={v.name} class="w-10 h-10 rounded-xl object-cover border border-brand-500/30 shrink-0" />
                    <div>
                      <div class="font-bold text-white text-xs">{v.name}</div>
                      <div class="text-[10px] text-teal-300/70">{v.city}, {v.province}</div>
                      <div class="text-[10px] text-teal-300/40 line-clamp-1 max-w-xs">{v.address}</div>
                    </div>
                  </div>
                </td>

                <td class="p-4">
                  <div class="space-y-0.5">
                    <div class="font-mono font-bold text-brand-300">{v.length}m × {v.width}m ({v.length * v.width} m²)</div>
                    <div class="text-[10px] text-teal-200">{v.surfaceType}</div>
                    <span class="inline-block text-[9px] px-1.5 py-0.5 rounded border font-bold {dimBadge.color}">
                      {dimBadge.label}
                    </span>
                  </div>
                </td>

                <td class="p-4 font-mono text-[11px]">
                  <div class="text-teal-200">{v.latitude.toFixed(4)}, {v.longitude.toFixed(4)}</div>
                  <a 
                    href={v.googleMapsUrl || `https://maps.google.com/?q=${v.latitude},${v.longitude}`} 
                    target="_blank" 
                    rel="noreferrer"
                    class="text-[10px] text-brand-300 underline hover:text-white"
                  >
                    Buka Google Maps ↗
                  </a>
                </td>

                <td class="p-4">
                  <div class="font-bold text-white">{v.numberOfCourts} Lapangan</div>
                  <div class="text-[10px] text-teal-300/60 line-clamp-1">
                    {v.pitchNames?.join(", ") || "-"}
                  </div>
                </td>

                <td class="p-4">
                  <div class="font-bold text-white">{v.contactPerson || "-"}</div>
                  <div class="text-[10px] text-teal-300/70 font-mono">{v.phone || "-"}</div>
                </td>

                <td class="p-4 text-center">
                  <span class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border {v.status === 'AKTIF' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : v.status === 'MAINTENANCE' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-rose-500/20 text-rose-300 border-rose-500/40'}">
                    {v.status}
                  </span>
                </td>

                <td class="p-4 text-right space-x-1">
                  <button 
                    on:click={() => openDetailModal(v)}
                    class="px-2.5 py-1.5 rounded-lg bg-navy-900 hover:bg-brand-500/20 text-teal-200 border border-brand-500/30 text-[11px] font-bold"
                  >
                    Detail
                  </button>
                  <button 
                    on:click={() => openEditModal(v)}
                    class="px-2.5 py-1.5 rounded-lg bg-navy-900 hover:bg-brand-500/20 text-brand-300 border border-brand-500/30 text-[11px] font-bold"
                  >
                    Edit
                  </button>
                  <button 
                    on:click={() => openDeleteModal(v)}
                    class="px-2.5 py-1.5 rounded-lg bg-navy-900 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[11px] font-bold"
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  {/if}

  <!-- Modal: Tambah Venue Baru -->
  {#if isCreateModalOpen}
    <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div class="glass-panel max-w-3xl w-full rounded-3xl p-6 sm:p-8 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
        
        <!-- Header -->
        <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
          <div class="flex items-center space-x-2.5">
            <span class="p-2.5 rounded-2xl bg-brand-500/15 text-brand-300 text-lg border border-brand-500/30">🏟️</span>
            <div>
              <h3 class="text-base font-bold text-white font-heading">Tambah Database Venue / Lapangan Baru</h3>
              <p class="text-xs text-teal-200/60">Input koordinat GPS, ukuran lapangan, tipe permukaan, dan fasilitas</p>
            </div>
          </div>
          <button on:click={() => isCreateModalOpen = false} class="w-8 h-8 rounded-full bg-navy-900 border border-brand-500/20 text-teal-300/80 hover:text-white font-bold flex items-center justify-center text-sm">
            ✕
          </button>
        </div>

        <!-- Form -->
        <form on:submit|preventDefault={saveCreateVenue} class="space-y-4 text-xs">
          
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2 space-y-1">
              <label class="font-bold text-teal-200">Nama GOR / Arena / Venue *</label>
              <input 
                type="text" 
                bind:value={formName} 
                required 
                placeholder="Contoh: GOR Sadurengas Tana Paser"
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-teal-200">Kabupaten / Kota *</label>
              <input 
                type="text" 
                bind:value={formCity} 
                required 
                placeholder="Contoh: Kabupaten Paser"
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-teal-200">Provinsi *</label>
              <input 
                type="text" 
                bind:value={formProvince} 
                required 
                placeholder="Contoh: Kalimantan Timur"
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="sm:col-span-2 space-y-1">
              <label class="font-semibold text-teal-200">Alamat Lengkap *</label>
              <textarea 
                bind:value={formAddress} 
                required 
                rows="2"
                placeholder="Jl. Kesuma Bangsa Km. 5, Tanah Grogot, Paser..."
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
              ></textarea>
            </div>
          </div>

          <!-- GPS Coordinates -->
          <div class="bg-navy-950/80 p-4 rounded-2xl border border-brand-500/20 space-y-3">
            <div class="flex items-center justify-between">
              <span class="font-bold text-brand-300 text-xs flex items-center space-x-1.5">
                <span>📍 Titik Koordinat GPS (Latitude & Longitude)</span>
              </span>
              <a 
                href="https://www.google.com/maps" 
                target="_blank" 
                rel="noreferrer" 
                class="text-[10px] text-brand-300 underline hover:text-white"
              >
                Cari di Google Maps ↗
              </a>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="space-y-1">
                <label class="font-mono text-teal-300/80 text-[11px]">Latitude (Lintang)</label>
                <input 
                  type="number" 
                  step="0.000001" 
                  bind:value={formLatitude} 
                  required 
                  class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-400"
                />
              </div>

              <div class="space-y-1">
                <label class="font-mono text-teal-300/80 text-[11px]">Longitude (Bujur)</label>
                <input 
                  type="number" 
                  step="0.000001" 
                  bind:value={formLongitude} 
                  required 
                  class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-400"
                />
              </div>
            </div>
          </div>

          <!-- Dimensions & Surface Type -->
          <div class="bg-navy-950/80 p-4 rounded-2xl border border-brand-500/20 space-y-3">
            <div class="flex items-center justify-between">
              <span class="font-bold text-teal-200 text-xs">📐 Spesifikasi Dimensi & Tipe Permukaan Lapangan</span>
              <span class="text-[10px] px-2 py-0.5 rounded-lg border font-bold {formDimensionEval.color}">
                {formDimensionEval.label}
              </span>
            </div>


            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div class="space-y-1">
                <label class="font-semibold text-teal-200">Panjang Lapangan (m) *</label>
                <input 
                  type="number" 
                  min="25" 
                  max="50" 
                  bind:value={formLength} 
                  required 
                  class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-brand-300 font-bold font-mono focus:outline-none focus:border-brand-400"
                />
                <span class="text-[9px] text-teal-300/50">Standar: 38 - 42 m</span>
              </div>

              <div class="space-y-1">
                <label class="font-semibold text-teal-200">Lebar Lapangan (m) *</label>
                <input 
                  type="number" 
                  min="15" 
                  max="30" 
                  bind:value={formWidth} 
                  required 
                  class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-brand-300 font-bold font-mono focus:outline-none focus:border-brand-400"
                />
                <span class="text-[9px] text-teal-300/50">Standar: 18 - 25 m</span>
              </div>

              <div class="space-y-1">
                <label class="font-semibold text-teal-200">Jenis Lantai / Surface *</label>
                <select 
                  bind:value={formSurfaceType} 
                  class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-brand-400"
                >
                  {#each surfaceOptions as surf}
                    <option value={surf}>{surf}</option>
                  {/each}
                </select>
              </div>
            </div>

            <!-- Pitch Names tags -->
            <div class="space-y-1.5 pt-1">
              <label class="font-semibold text-teal-200">Daftar Lapangan / Pitch di Venue Ini ({formPitchNames.length})</label>
              <div class="flex flex-wrap gap-1.5">
                {#each formPitchNames as pitch}
                  <span class="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-navy-900 border border-brand-500/30 text-white text-xs">
                    <span>{pitch}</span>
                    <button type="button" on:click={() => handleRemovePitchName(pitch)} class="text-rose-400 hover:text-rose-200 text-xs">✕</button>
                  </span>
                {/each}
              </div>
              <div class="flex items-center space-x-2 pt-1">
                <input 
                  type="text" 
                  bind:value={formNewPitchName} 
                  placeholder="Tambah nama lapangan (misal: Lapangan 3)..."
                  class="flex-1 bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-1.5 text-xs text-white"
                />
                <button 
                  type="button" 
                  on:click={handleAddPitchName}
                  class="px-3 py-1.5 rounded-xl bg-brand-500/20 text-brand-300 hover:bg-brand-500/30 border border-brand-400/40 font-bold text-xs"
                >
                  + Tambah Pitch
                </button>
              </div>
            </div>
          </div>

          <!-- Facilities Checkbox Checklist -->
          <div class="space-y-1.5">
            <label class="font-semibold text-teal-200">Fasilitas Arena & Pendukung</label>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-navy-950/80 p-3 rounded-2xl border border-brand-500/20">
              {#each availableFacilitiesList as fac}
                <button 
                  type="button" 
                  on:click={() => toggleFacility(fac)}
                  class="text-left px-2.5 py-2 rounded-xl border text-[11px] transition flex items-center space-x-2 {formFacilities.includes(fac) ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-bold' : 'bg-navy-900 border-white/5 text-slate-400 hover:bg-navy-800'}"
                >
                  <span>{formFacilities.includes(fac) ? '✓' : '+'}</span>
                  <span class="truncate">{fac}</span>
                </button>
              {/each}
            </div>
          </div>

          <!-- Contact Person, Photo URL & Status -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="space-y-1">
              <label class="font-semibold text-teal-200">Nama PIC / Pengelola</label>
              <input 
                type="text" 
                bind:value={formContactPerson} 
                placeholder="Nama penanggung jawab"
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-teal-200">No. WhatsApp / Telepon</label>
              <input 
                type="text" 
                bind:value={formPhone} 
                placeholder="0812-xxxx-xxxx"
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-teal-200">Status Operasional</label>
              <select 
                bind:value={formStatus} 
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-brand-400"
              >
                <option value="AKTIF">🟢 Aktif</option>
                <option value="MAINTENANCE">🟡 Maintenance</option>
                <option value="TIDAK_AKTIF">🔴 Tidak Aktif</option>
              </select>
            </div>
          </div>

          <div class="space-y-1">
            <label class="font-semibold text-teal-200">Foto Venue / URL Gambar</label>
            <input 
              type="url" 
              bind:value={formPhotoUrl} 
              placeholder="https://..."
              class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-brand-400 font-mono"
            />
          </div>

          <!-- Action Buttons -->
          <div class="flex justify-end space-x-2 pt-3 border-t border-brand-500/15">
            <button 
              type="button" 
              on:click={() => isCreateModalOpen = false} 
              class="px-4 py-2.5 rounded-xl text-xs font-bold bg-navy-900 text-teal-200/70 border border-white/10 hover:bg-navy-800 transition"
            >
              Batal
            </button>
            <button 
              type="submit" 
              class="px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 text-navy-950 shadow-xl shadow-brand-500/30 hover:from-brand-500 hover:to-brand-300 transition"
            >
              💾 Simpan Venue ke Database
            </button>
          </div>

        </form>

      </div>
    </div>
  {/if}

  <!-- Modal: Edit Venue -->
  {#if isEditModalOpen && selectedVenue}
    <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div class="glass-panel max-w-3xl w-full rounded-3xl p-6 sm:p-8 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
        
        <!-- Header -->
        <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
          <div class="flex items-center space-x-2.5">
            <span class="p-2.5 rounded-2xl bg-brand-500/15 text-brand-300 text-lg border border-brand-500/30">✏️</span>
            <div>
              <h3 class="text-base font-bold text-white font-heading">Edit Data Venue: {selectedVenue.name}</h3>
              <p class="text-xs text-teal-200/60">Perbarui informasi koordinat, dimensi, permukaan, dan fasilitas</p>
            </div>
          </div>
          <button on:click={() => isEditModalOpen = false} class="w-8 h-8 rounded-full bg-navy-900 border border-brand-500/20 text-teal-300/80 hover:text-white font-bold flex items-center justify-center text-sm">
            ✕
          </button>
        </div>

        <!-- Form -->
        <form on:submit|preventDefault={saveEditVenue} class="space-y-4 text-xs">
          
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2 space-y-1">
              <label class="font-bold text-teal-200">Nama GOR / Arena / Venue *</label>
              <input 
                type="text" 
                bind:value={formName} 
                required 
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-teal-200">Kabupaten / Kota *</label>
              <input 
                type="text" 
                bind:value={formCity} 
                required 
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-teal-200">Provinsi *</label>
              <input 
                type="text" 
                bind:value={formProvince} 
                required 
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="sm:col-span-2 space-y-1">
              <label class="font-semibold text-teal-200">Alamat Lengkap *</label>
              <textarea 
                bind:value={formAddress} 
                required 
                rows="2"
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-brand-400"
              ></textarea>
            </div>
          </div>

          <!-- GPS Coordinates -->
          <div class="bg-navy-950/80 p-4 rounded-2xl border border-brand-500/20 space-y-3">
            <div class="flex items-center justify-between">
              <span class="font-bold text-brand-300 text-xs flex items-center space-x-1.5">
                <span>📍 Titik Koordinat GPS (Latitude & Longitude)</span>
              </span>
              <a 
                href={`https://maps.google.com/?q=${formLatitude},${formLongitude}`} 
                target="_blank" 
                rel="noreferrer" 
                class="text-[10px] text-brand-300 underline hover:text-white"
              >
                Cek Titik di Google Maps ↗
              </a>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="space-y-1">
                <label class="font-mono text-teal-300/80 text-[11px]">Latitude (Lintang)</label>
                <input 
                  type="number" 
                  step="0.000001" 
                  bind:value={formLatitude} 
                  required 
                  class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-400"
                />
              </div>

              <div class="space-y-1">
                <label class="font-mono text-teal-300/80 text-[11px]">Longitude (Bujur)</label>
                <input 
                  type="number" 
                  step="0.000001" 
                  bind:value={formLongitude} 
                  required 
                  class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-400"
                />
              </div>
            </div>
          </div>

          <!-- Dimensions & Surface Type -->
          <div class="bg-navy-950/80 p-4 rounded-2xl border border-brand-500/20 space-y-3">
            <div class="flex items-center justify-between">
              <span class="font-bold text-teal-200 text-xs">📐 Spesifikasi Dimensi & Tipe Permukaan Lapangan</span>
              <span class="text-[10px] px-2 py-0.5 rounded-lg border font-bold {formDimensionEval.color}">
                {formDimensionEval.label}
              </span>
            </div>


            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div class="space-y-1">
                <label class="font-semibold text-teal-200">Panjang Lapangan (m) *</label>
                <input 
                  type="number" 
                  min="25" 
                  max="50" 
                  bind:value={formLength} 
                  required 
                  class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-brand-300 font-bold font-mono focus:outline-none focus:border-brand-400"
                />
                <span class="text-[9px] text-teal-300/50">Standar: 38 - 42 m</span>
              </div>

              <div class="space-y-1">
                <label class="font-semibold text-teal-200">Lebar Lapangan (m) *</label>
                <input 
                  type="number" 
                  min="15" 
                  max="30" 
                  bind:value={formWidth} 
                  required 
                  class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-brand-300 font-bold font-mono focus:outline-none focus:border-brand-400"
                />
                <span class="text-[9px] text-teal-300/50">Standar: 18 - 25 m</span>
              </div>

              <div class="space-y-1">
                <label class="font-semibold text-teal-200">Jenis Lantai / Surface *</label>
                <select 
                  bind:value={formSurfaceType} 
                  class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-brand-400"
                >
                  {#each surfaceOptions as surf}
                    <option value={surf}>{surf}</option>
                  {/each}
                </select>
              </div>
            </div>

            <!-- Pitch Names tags -->
            <div class="space-y-1.5 pt-1">
              <label class="font-semibold text-teal-200">Daftar Lapangan / Pitch di Venue Ini ({formPitchNames.length})</label>
              <div class="flex flex-wrap gap-1.5">
                {#each formPitchNames as pitch}
                  <span class="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-navy-900 border border-brand-500/30 text-white text-xs">
                    <span>{pitch}</span>
                    <button type="button" on:click={() => handleRemovePitchName(pitch)} class="text-rose-400 hover:text-rose-200 text-xs">✕</button>
                  </span>
                {/each}
              </div>
              <div class="flex items-center space-x-2 pt-1">
                <input 
                  type="text" 
                  bind:value={formNewPitchName} 
                  placeholder="Tambah nama lapangan baru..."
                  class="flex-1 bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-1.5 text-xs text-white"
                />
                <button 
                  type="button" 
                  on:click={handleAddPitchName}
                  class="px-3 py-1.5 rounded-xl bg-brand-500/20 text-brand-300 hover:bg-brand-500/30 border border-brand-400/40 font-bold text-xs"
                >
                  + Tambah Pitch
                </button>
              </div>
            </div>
          </div>

          <!-- Facilities Checkbox Checklist -->
          <div class="space-y-1.5">
            <label class="font-semibold text-teal-200">Fasilitas Arena & Pendukung</label>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-navy-950/80 p-3 rounded-2xl border border-brand-500/20">
              {#each availableFacilitiesList as fac}
                <button 
                  type="button" 
                  on:click={() => toggleFacility(fac)}
                  class="text-left px-2.5 py-2 rounded-xl border text-[11px] transition flex items-center space-x-2 {formFacilities.includes(fac) ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-bold' : 'bg-navy-900 border-white/5 text-slate-400 hover:bg-navy-800'}"
                >
                  <span>{formFacilities.includes(fac) ? '✓' : '+'}</span>
                  <span class="truncate">{fac}</span>
                </button>
              {/each}
            </div>
          </div>

          <!-- Contact Person, Photo URL & Status -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="space-y-1">
              <label class="font-semibold text-teal-200">Nama PIC / Pengelola</label>
              <input 
                type="text" 
                bind:value={formContactPerson} 
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-teal-200">No. WhatsApp / Telepon</label>
              <input 
                type="text" 
                bind:value={formPhone} 
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-teal-200">Status Operasional</label>
              <select 
                bind:value={formStatus} 
                class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-brand-400"
              >
                <option value="AKTIF">🟢 Aktif</option>
                <option value="MAINTENANCE">🟡 Maintenance</option>
                <option value="TIDAK_AKTIF">🔴 Tidak Aktif</option>
              </select>
            </div>
          </div>

          <div class="space-y-1">
            <label class="font-semibold text-teal-200">Foto Venue / URL Gambar</label>
            <input 
              type="url" 
              bind:value={formPhotoUrl} 
              class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-brand-400 font-mono"
            />
          </div>

          <!-- Action Buttons -->
          <div class="flex justify-end space-x-2 pt-3 border-t border-brand-500/15">
            <button 
              type="button" 
              on:click={() => isEditModalOpen = false} 
              class="px-4 py-2.5 rounded-xl text-xs font-bold bg-navy-900 text-teal-200/70 border border-white/10 hover:bg-navy-800 transition"
            >
              Batal
            </button>
            <button 
              type="submit" 
              class="px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 text-navy-950 shadow-xl shadow-brand-500/30 hover:from-brand-500 hover:to-brand-300 transition"
            >
              💾 Simpan Perubahan Venue
            </button>
          </div>

        </form>

      </div>
    </div>
  {/if}

  <!-- Modal: Detail Venue & Blueprint Preview -->
  {#if isDetailModalOpen && selectedVenue}
    {@const dimBadge = getDimensionBadge(selectedVenue.length, selectedVenue.width)}
    <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div class="glass-panel max-w-2xl w-full rounded-3xl p-6 sm:p-8 border border-brand-500/30 shadow-2xl space-y-5 text-slate-100 max-h-[92vh] overflow-y-auto custom-scrollbar">
        
        <!-- Header -->
        <div class="flex justify-between items-center pb-3 border-b border-brand-500/15">
          <div class="flex items-center space-x-2.5">
            <span class="p-2.5 rounded-2xl bg-brand-500/15 text-brand-300 text-lg border border-brand-500/30">🏟️</span>
            <div>
              <h3 class="text-base font-bold text-white font-heading">{selectedVenue.name}</h3>
              <p class="text-xs text-teal-200/60">📍 {selectedVenue.city}, {selectedVenue.province}</p>
            </div>
          </div>
          <button on:click={() => isDetailModalOpen = false} class="w-8 h-8 rounded-full bg-navy-900 border border-brand-500/20 text-teal-300/80 hover:text-white font-bold flex items-center justify-center text-sm">
            ✕
          </button>
        </div>

        <!-- Venue Photo Banner -->
        <div class="relative h-48 w-full rounded-2xl overflow-hidden bg-navy-950 border border-brand-500/20">
          <img src={selectedVenue.photoUrl} alt={selectedVenue.name} class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-transparent"></div>
          <div class="absolute bottom-3 left-3 right-3 flex items-center justify-between">
            <span class="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider bg-navy-950/90 text-brand-300 border border-brand-400/40 backdrop-blur-md">
              {selectedVenue.surfaceType}
            </span>
            <span class="px-2.5 py-1 rounded-xl text-[10px] font-mono font-bold bg-navy-950/90 text-white border border-white/20">
              {selectedVenue.numberOfCourts} Lapangan
            </span>
          </div>
        </div>

        <!-- Blueprint / Dimensions Visualizer -->
        <div class="p-4 rounded-2xl bg-navy-950 border border-brand-500/20 space-y-3">
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-brand-300">⚽ Visual Ukuran Lapangan (Blueprint)</span>
            <span class="text-[10px] px-2 py-0.5 rounded-lg border font-bold {dimBadge.color}">
              {dimBadge.label}
            </span>
          </div>

          <!-- CSS Pitch Blueprint Diagram -->
          <div class="w-full h-32 rounded-xl bg-gradient-to-r from-emerald-950 to-teal-950 border-2 border-emerald-400/60 relative flex items-center justify-center overflow-hidden">
            <!-- Center Line -->
            <div class="absolute inset-y-0 left-1/2 w-0.5 bg-emerald-400/60 -translate-x-1/2"></div>
            <!-- Center Circle -->
            <div class="w-14 h-14 rounded-full border-2 border-emerald-400/60 flex items-center justify-center text-[9px] font-mono text-emerald-300 font-bold bg-navy-950/40">
              {selectedVenue.length * selectedVenue.width} m²
            </div>
            <!-- Penalty Areas -->
            <div class="absolute inset-y-4 left-0 w-8 border-r-2 border-y-2 border-emerald-400/60 rounded-r-2xl"></div>
            <div class="absolute inset-y-4 right-0 w-8 border-l-2 border-y-2 border-emerald-400/60 rounded-l-2xl"></div>

            <!-- Dimension Overlays -->
            <div class="absolute top-1 left-3 text-[10px] font-mono font-bold text-emerald-300">
              Panjang: {selectedVenue.length} Meter
            </div>
            <div class="absolute bottom-1 right-3 text-[10px] font-mono font-bold text-emerald-300">
              Lebar: {selectedVenue.width} Meter
            </div>
          </div>

          <p class="text-[11px] text-teal-300/70 italic">
            ℹ️ {dimBadge.desc}
          </p>
        </div>

        <!-- Coordinates & Contact Info -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div class="p-3.5 rounded-2xl bg-navy-950 border border-brand-500/20 space-y-1">
            <span class="text-[10px] text-teal-300/60 font-bold uppercase tracking-wider">Lokasi & GPS</span>
            <div class="text-white font-mono font-bold">
              Lat: {selectedVenue.latitude.toFixed(6)}<br/>
              Lng: {selectedVenue.longitude.toFixed(6)}
            </div>
            <a 
              href={selectedVenue.googleMapsUrl || `https://maps.google.com/?q=${selectedVenue.latitude},${selectedVenue.longitude}`}
              target="_blank" 
              rel="noreferrer" 
              class="inline-block pt-1 text-brand-300 font-bold underline text-[11px]"
            >
              Navigasi Google Maps ↗
            </a>
          </div>

          <div class="p-3.5 rounded-2xl bg-navy-950 border border-brand-500/20 space-y-1">
            <span class="text-[10px] text-teal-300/60 font-bold uppercase tracking-wider">Kontak Pengelola</span>
            <div class="text-white font-bold">{selectedVenue.contactPerson || "Belum dicatat"}</div>
            <div class="text-teal-300 font-mono">{selectedVenue.phone || "-"}</div>
            <div class="text-[10px] text-teal-300/50 pt-1">{selectedVenue.address}</div>
          </div>
        </div>

        <!-- Facilities List -->
        {#if selectedVenue.facilities && selectedVenue.facilities.length > 0}
          <div class="space-y-1.5 text-xs">
            <span class="font-bold text-teal-200">Fasilitas Lengkap:</span>
            <div class="grid grid-cols-2 gap-1.5">
              {#each selectedVenue.facilities as fac}
                <div class="p-2 rounded-xl bg-navy-950 border border-emerald-500/20 text-emerald-300 text-[11px] flex items-center space-x-2">
                  <span>✓</span>
                  <span>{fac}</span>
                </div>
              {/each}
            </div>
          </div>
        {/if}

        <!-- Actions -->
        <div class="flex justify-end space-x-2 pt-3 border-t border-brand-500/15">
          <button 
            type="button" 
            on:click={() => isDetailModalOpen = false} 
            class="px-5 py-2.5 rounded-xl text-xs font-bold bg-navy-900 text-white border border-white/10 hover:bg-navy-800 transition"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  {/if}

  <!-- Modal: Konfirmasi Hapus Venue -->
  {#if isDeleteModalOpen && venueToDelete}
    <div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div class="glass-panel max-w-md w-full rounded-3xl p-6 border border-rose-500/40 shadow-2xl space-y-4 text-slate-100">
        <div class="flex items-center space-x-3 text-rose-400">
          <span class="text-2xl">⚠️</span>
          <h3 class="text-base font-bold text-white font-heading">Hapus Venue dari Database?</h3>
        </div>

        <p class="text-xs text-slate-300 leading-relaxed">
          Anda akan menghapus data venue <strong class="text-white font-bold">"{venueToDelete.name}"</strong> ({venueToDelete.city}). Data yang sudah dihapus tidak dapat dipulihkan kembali.
        </p>

        <div class="flex justify-end space-x-2 pt-3 border-t border-rose-500/20">
          <button 
            type="button" 
            on:click={() => { isDeleteModalOpen = false; venueToDelete = null; }}
            class="px-4 py-2 rounded-xl text-xs font-bold bg-navy-900 text-teal-200/70 border border-white/10 hover:bg-navy-800 transition"
          >
            Batal
          </button>
          <button 
            type="button" 
            on:click={confirmDeleteVenue}
            class="px-5 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-rose-600 to-rose-500 text-white shadow-lg shadow-rose-500/30 hover:from-rose-500 hover:to-rose-400 transition"
          >
            🗑️ Ya, Hapus Venue
          </button>
        </div>
      </div>
    </div>
  {/if}

</div>

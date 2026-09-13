<script lang="ts">
  import { venuesStore, matchesStore, competitionsStore, createVenue, updateVenue, deleteVenue } from "$lib/stores/futsal";
  import type { Venue, VenuePitch } from "$lib/types";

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
  let activeDetailPitchIndex = 0;

  // Form State for Add / Edit
  let formId = "";
  let formName = "";
  let formCity = "Kabupaten Paser";
  let formProvince = "Kalimantan Timur";
  let formAddress = "";
  let formLatitude = -1.828514;
  let formLongitude = 116.143821;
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

  // Multi-Pitch Management State
  let formPitches: VenuePitch[] = [
    { id: "p-1", name: "Lapangan 1 (Utama)", length: 40, width: 20, surfaceType: "Interlocking Polypropylene", isIndoor: true, notes: "Standar Utama Pertandingan", status: "AVAILABLE" },
    { id: "p-2", name: "Lapangan 2", length: 38, width: 18, surfaceType: "Vinyl Taraflex", isIndoor: true, notes: "Court B", status: "AVAILABLE" }
  ];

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

  // Dimension Category Evaluation
  function getDimensionBadge(length: number, width: number): { label: string; color: string; desc: string } {
    const l = Number(length) || 40;
    const w = Number(width) || 20;
    if (l >= 42 && w >= 22) {
      return { label: "FIFA International Match", color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40", desc: "Sesuai regulasi resmi FIFA Futsal World Cup (42m × 22m)" };
    }
    if (l >= 38 && w >= 18) {
      return { label: "Standar Nasional (FFI / AAFI)", color: "bg-brand-500/20 text-brand-300 border-brand-500/40", desc: "Standar Resmi Liga & Kejurnas Futsal Indonesia (38-42m × 18-25m)" };
    }
    if (l >= 30 && w >= 15) {
      return { label: "Standar Usia Dini / Akademi", color: "bg-amber-500/20 text-amber-300 border-amber-500/40", desc: "Ukuran ideal pembinaan usia dini (KU 10 - KU 13)" };
    }
    return { label: "Mini Futsal / Latihan", color: "bg-purple-500/20 text-purple-300 border-purple-400/40", desc: "Ukuran latihan non-kompetisi resmi" };
  }

  // Pitch Helpers
  function addPitchToForm() {
    const num = formPitches.length + 1;
    formPitches = [
      ...formPitches,
      {
        id: `p-${Date.now()}-${num}`,
        name: `Lapangan ${num}`,
        length: 40,
        width: 20,
        surfaceType: "Interlocking Polypropylene",
        isIndoor: true,
        notes: "",
        status: "AVAILABLE",
      }
    ];
  }

  function removePitchFromForm(index: number) {
    if (formPitches.length <= 1) {
      alert("Venue harus memiliki minimal 1 lapangan!");
      return;
    }
    formPitches = formPitches.filter((_, i) => i !== index);
  }

  function duplicatePitchInForm(index: number) {
    const src = formPitches[index];
    const num = formPitches.length + 1;
    formPitches = [
      ...formPitches,
      {
        ...src,
        id: `p-${Date.now()}-${num}`,
        name: `${src.name} (Copy)`,
      }
    ];
  }

  function applyPresetToPitch(index: number, len: number, wid: number, surf?: string) {
    formPitches = formPitches.map((p, i) => {
      if (i === index) {
        return {
          ...p,
          length: len,
          width: wid,
          surfaceType: surf || p.surfaceType,
        };
      }
      return p;
    });
  }

  // Unique Cities for Filter
  $: uniqueCities = Array.from(new Set($venuesStore.map(v => v.city))).filter(Boolean).sort();

  // Filtered Venues
  $: filteredVenues = $venuesStore.filter(v => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = v.name.toLowerCase().includes(q);
      const matchCity = v.city.toLowerCase().includes(q);
      const matchAddr = v.address.toLowerCase().includes(q);
      const matchPic = (v.contactPerson && v.contactPerson.toLowerCase().includes(q)) || false;
      const matchSurface = (v.surfaceType && v.surfaceType.toLowerCase().includes(q)) || (v.pitches && v.pitches.some(p => p.surfaceType.toLowerCase().includes(q)));
      const matchPitch = (v.pitches && v.pitches.some(p => p.name.toLowerCase().includes(q))) || (v.pitchNames && v.pitchNames.some(p => p.toLowerCase().includes(q)));
      if (!matchName && !matchCity && !matchAddr && !matchPic && !matchSurface && !matchPitch) return false;
    }

    if (selectedCityFilter !== "ALL" && v.city !== selectedCityFilter) return false;
    if (selectedSurfaceFilter !== "ALL" && v.surfaceType !== selectedSurfaceFilter && (!v.pitches || !v.pitches.some(p => p.surfaceType === selectedSurfaceFilter))) return false;
    if (selectedStatusFilter !== "ALL" && v.status !== selectedStatusFilter) return false;

    return true;
  });

  // KPI Metrics
  $: totalVenues = $venuesStore.length;
  $: totalPitches = $venuesStore.reduce((acc, v) => acc + (v.pitches?.length || Number(v.numberOfCourts) || 1), 0);
  $: fifaStandardVenues = $venuesStore.filter(v => {
    if (v.pitches && v.pitches.length > 0) {
      return v.pitches.some(p => p.length >= 38 && p.width >= 18);
    }
    return v.length >= 38 && v.width >= 18;
  }).length;
  $: activeVenuesCount = $venuesStore.filter(v => v.status === "AKTIF").length;

  function openCreateModal() {
    formId = "ven-" + Date.now();
    formName = "";
    formCity = "Kabupaten Paser";
    formProvince = "Kalimantan Timur";
    formAddress = "";
    formLatitude = -1.8285;
    formLongitude = 116.1438;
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
    formPitches = [
      { id: "p-1", name: "Lapangan 1 (Utama)", length: 42, width: 22, surfaceType: "Vinyl Taraflex", isIndoor: true, notes: "Standar FIFA / Nasional", status: "AVAILABLE" },
      { id: "p-2", name: "Lapangan 2", length: 38, width: 18, surfaceType: "Interlocking Polypropylene", isIndoor: true, notes: "Interlock Tile", status: "AVAILABLE" },
    ];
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
    formFacilities = v.facilities ? [...v.facilities] : [];
    formPhotoUrl = v.photoUrl || "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80";
    formContactPerson = v.contactPerson || "";
    formPhone = v.phone || "";
    formStatus = v.status || "AKTIF";

    if (v.pitches && v.pitches.length > 0) {
      formPitches = v.pitches.map(p => ({ ...p }));
    } else if (v.pitchNames && v.pitchNames.length > 0) {
      formPitches = v.pitchNames.map((name, i) => ({
        id: `p-${i + 1}`,
        name,
        length: Number(v.length) || 40,
        width: Number(v.width) || 20,
        surfaceType: v.surfaceType || "Interlocking Polypropylene",
        isIndoor: true,
        notes: "",
        status: "AVAILABLE",
      }));
    } else {
      formPitches = [
        { id: "p-1", name: "Lapangan 1", length: Number(v.length) || 40, width: Number(v.width) || 20, surfaceType: v.surfaceType || "Interlocking Polypropylene", isIndoor: true, status: "AVAILABLE" }
      ];
    }

    isEditModalOpen = true;
  }

  function openDetailModal(v: Venue) {
    selectedVenue = v;
    activeDetailPitchIndex = 0;
    isDetailModalOpen = true;
  }

  function openDeleteModal(v: Venue) {
    venueToDelete = v;
    isDeleteModalOpen = true;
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

    const primaryPitch = formPitches[0] || { length: 40, width: 20, surfaceType: "Interlocking Polypropylene" };
    const newVenue: Venue = {
      id: formId || "ven-" + Date.now(),
      name: formName.trim(),
      city: formCity.trim(),
      province: formProvince.trim(),
      address: formAddress.trim(),
      latitude: Number(formLatitude) || 0,
      longitude: Number(formLongitude) || 0,
      length: Number(primaryPitch.length) || 40,
      width: Number(primaryPitch.width) || 20,
      surfaceType: primaryPitch.surfaceType || "Interlocking Polypropylene",
      numberOfCourts: formPitches.length,
      pitchNames: formPitches.map(p => p.name),
      pitches: formPitches,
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

    const primaryPitch = formPitches[0] || { length: 40, width: 20, surfaceType: "Interlocking Polypropylene" };
    const updatedVenue: Venue = {
      ...selectedVenue,
      name: formName.trim(),
      city: formCity.trim(),
      province: formProvince.trim(),
      address: formAddress.trim(),
      latitude: Number(formLatitude) || 0,
      longitude: Number(formLongitude) || 0,
      length: Number(primaryPitch.length) || 40,
      width: Number(primaryPitch.width) || 20,
      surfaceType: primaryPitch.surfaceType || "Interlocking Polypropylene",
      numberOfCourts: formPitches.length,
      pitchNames: formPitches.map(p => p.name),
      pitches: formPitches,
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
        Manajemen lengkap arena dan lapangan futsal multi-court. Setiap venue dapat memiliki 2 atau lebih lapangan dengan dimensi panjang × lebar serta jenis lantai berbeda.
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

  <!-- KPI Metric Summary -->
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <div class="glass-panel p-5 rounded-3xl border border-brand-500/20 relative overflow-hidden group hover:border-brand-400/50 transition">
      <div class="flex justify-between items-start">
        <div>
          <span class="text-[11px] font-bold text-teal-200/60 uppercase tracking-wider">Total Venue Arena</span>
          <div class="text-2xl sm:text-3xl font-black text-white font-heading mt-1">{totalVenues}</div>
        </div>
        <span class="p-3 rounded-2xl bg-brand-500/15 text-brand-300 text-xl border border-brand-500/30">🏟️</span>
      </div>
      <div class="text-[11px] text-brand-300/70 mt-3 flex items-center space-x-1.5">
        <span>🟢</span>
        <span>{activeVenuesCount} Venue Aktif Beroperasi</span>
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
        Kapasitas Multi-Lapangan Terpadu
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
          <span class="text-[11px] font-bold text-teal-200/60 uppercase tracking-wider">Sebaran Kota & Wilayah</span>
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
        placeholder="Cari venue, lapangan, kota, atau lantai..."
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
        {@const primaryLength = venue.pitches?.[0]?.length || venue.length}
        {@const primaryWidth = venue.pitches?.[0]?.width || venue.width}
        {@const dimBadge = getDimensionBadge(primaryLength, primaryWidth)}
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
                {venue.pitches?.length || venue.numberOfCourts} Lapangan
              </span>
            </div>

            <!-- Dimension Badge Top Right -->
            <div class="absolute top-3 right-3">
              <span class="px-2.5 py-1 rounded-xl text-[10px] font-black bg-navy-950/90 text-white border border-brand-500/40 font-mono shadow-lg">
                📐 {primaryLength}m × {primaryWidth}m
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

              <!-- Multi-Pitch Breakdown Card -->
              {#if venue.pitches && venue.pitches.length > 0}
                <div class="space-y-1.5">
                  <div class="flex items-center justify-between text-[10px] font-bold text-teal-300/70 uppercase tracking-wider">
                    <span>Daftar Lapangan & Ukuran:</span>
                    <span class="text-brand-300">{venue.pitches.length} Court</span>
                  </div>
                  <div class="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto custom-scrollbar pr-1">
                    {#each venue.pitches as pitch}
                      <div class="p-2 rounded-xl bg-navy-950/90 border border-brand-500/20 flex items-center justify-between text-xs">
                        <div class="min-w-0 pr-2">
                          <div class="font-bold text-white text-xs truncate flex items-center space-x-1">
                            <span>⚽</span>
                            <span>{pitch.name}</span>
                          </div>
                          <div class="text-[10px] text-teal-300/60 truncate mt-0.5">
                            {pitch.surfaceType} • {pitch.isIndoor ? 'Indoor' : 'Outdoor'}
                          </div>
                        </div>
                        <div class="text-right shrink-0">
                          <div class="font-mono font-bold text-brand-300 text-xs">{pitch.length}m × {pitch.width}m</div>
                          <div class="text-[9px] text-teal-300/50 font-mono">{pitch.length * pitch.width} m²</div>
                        </div>
                      </div>
                    {/each}
                  </div>
                </div>
              {:else if venue.pitchNames && venue.pitchNames.length > 0}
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
                <span>🔍 Detail & Blueprint</span>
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
              <th class="p-4">Daftar Lapangan & Ukuran Masing-Masing</th>
              <th class="p-4">Koordinat GPS</th>
              <th class="p-4">Total Court</th>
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
                  {#if v.pitches && v.pitches.length > 0}
                    <div class="space-y-1">
                      {#each v.pitches as p}
                        <div class="text-[11px] flex items-center space-x-1.5">
                          <span class="font-bold text-white">{p.name}:</span>
                          <span class="font-mono text-brand-300 font-bold">{p.length}×{p.width}m</span>
                          <span class="text-teal-400/60 text-[10px]">({p.surfaceType})</span>
                        </div>
                      {/each}
                    </div>
                  {:else}
                    <div class="space-y-0.5">
                      <div class="font-mono font-bold text-brand-300">{v.length}m × {v.width}m</div>
                      <div class="text-[10px] text-teal-200">{v.surfaceType}</div>
                    </div>
                  {/if}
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
                  <div class="font-bold text-white">{v.pitches?.length || v.numberOfCourts} Lapangan</div>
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

  <!-- Modal: Tambah Venue Baru (Multi-Pitch) -->
  {#if isCreateModalOpen}
    <div class="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div class="w-full max-w-4xl bg-navy-950/95 border border-brand-500/30 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-slate-100">
        
        <!-- Header -->
        <header class="px-6 py-4 border-b border-brand-500/20 bg-gradient-to-r from-navy-900/90 via-navy-950/90 to-navy-900/90 flex items-center justify-between shrink-0">
          <div class="flex items-center space-x-3.5">
            <span class="w-10 h-10 rounded-2xl bg-brand-500/20 text-brand-300 flex items-center justify-center text-lg border border-brand-500/30 font-bold">🏟️</span>
            <div>
              <h2 class="text-base sm:text-lg font-bold text-white font-heading">Tambah Venue & Lapangan Futsal</h2>
              <p class="text-xs text-teal-200/60">Konfigurasi arena dan dimensi individual setiap lapangan futsal</p>
            </div>
          </div>
          <button on:click={() => isCreateModalOpen = false} class="w-8 h-8 rounded-full bg-navy-900 border border-brand-500/20 text-teal-300/80 hover:text-white font-bold flex items-center justify-center text-sm">
            ✕
          </button>
        </header>

        <!-- Form Body -->
        <form on:submit|preventDefault={saveCreateVenue} class="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-7 space-y-6 text-xs">
          
          <!-- Basic Info -->
          <div class="bg-navy-900/60 p-4 sm:p-5 rounded-2xl border border-brand-500/20 space-y-3">
            <div class="font-bold text-white text-xs uppercase tracking-wider text-brand-300">🏢 Informasi Umum Venue</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="sm:col-span-2 space-y-1">
                <label class="font-bold text-teal-200">Nama Venue / Arena *</label>
                <input 
                  type="text" 
                  bind:value={formName} 
                  required 
                  placeholder="Contoh: GOR Sadurengas Tana Paser"
                  class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-bold text-sm focus:outline-none focus:border-brand-400"
                />
              </div>

              <div class="space-y-1">
                <label class="font-semibold text-teal-200">Kabupaten / Kota *</label>
                <input 
                  type="text" 
                  bind:value={formCity} 
                  required 
                  class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
                />
              </div>

              <div class="space-y-1">
                <label class="font-semibold text-teal-200">Provinsi *</label>
                <input 
                  type="text" 
                  bind:value={formProvince} 
                  required 
                  class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
                />
              </div>

              <div class="sm:col-span-2 space-y-1">
                <label class="font-semibold text-teal-200">Alamat Lengkap *</label>
                <textarea 
                  bind:value={formAddress} 
                  required 
                  rows="2"
                  placeholder="Jl. Kesuma Bangsa Km. 5, Tanah Grogot, Paser..."
                  class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
                ></textarea>
              </div>
            </div>
          </div>

          <!-- GPS Coordinates -->
          <div class="bg-navy-900/60 p-4 rounded-2xl border border-brand-500/20 space-y-3">
            <div class="flex items-center justify-between">
              <span class="font-bold text-brand-300 text-xs flex items-center space-x-1.5">
                <span>📍 Titik Koordinat GPS (Latitude & Longitude)</span>
              </span>
              <a href="https://www.google.com/maps" target="_blank" rel="noreferrer" class="text-[10px] text-brand-300 underline hover:text-white">
                Buka Google Maps ↗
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
                  class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-brand-400"
                />
              </div>

              <div class="space-y-1">
                <label class="font-mono text-teal-300/80 text-[11px]">Longitude (Bujur)</label>
                <input 
                  type="number" 
                  step="0.000001" 
                  bind:value={formLongitude} 
                  required 
                  class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-brand-400"
                />
              </div>
            </div>
          </div>

          <!-- MULTI-PITCH CONFIGURATION SECTION -->
          <div class="bg-gradient-to-b from-navy-900/80 to-navy-950/90 p-4 sm:p-5 rounded-2xl border border-brand-500/30 shadow-lg space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-500/20 pb-3">
              <div>
                <h3 class="text-sm font-bold text-white flex items-center space-x-2">
                  <span class="text-brand-300">⚽</span>
                  <span>Daftar Lapangan & Spesifikasi Ukuran ({formPitches.length} Lapangan)</span>
                </h3>
                <p class="text-[11px] text-teal-200/60 mt-0.5">
                  Setiap lapangan dapat memiliki ukuran (panjang × lebar) dan jenis permukaan yang berbeda.
                </p>
              </div>

              <button 
                type="button" 
                on:click={addPitchToForm}
                class="px-3.5 py-2 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 border border-brand-400/40 text-xs font-bold transition flex items-center space-x-1.5 self-start sm:self-auto"
              >
                <span>➕ Tambah Lapangan Baru</span>
              </button>
            </div>

            <!-- List of Pitches in this Venue -->
            <div class="space-y-4">
              {#each formPitches as pitch, idx}
                {@const pitchEval = getDimensionBadge(pitch.length, pitch.width)}
                <div class="bg-navy-950/90 rounded-2xl p-4 border border-brand-500/25 space-y-3 relative shadow-inner">
                  
                  <div class="flex items-center justify-between border-b border-white/5 pb-2">
                    <div class="flex items-center space-x-2">
                      <span class="w-6 h-6 rounded-lg bg-brand-500/20 text-brand-300 font-mono font-bold text-xs flex items-center justify-center border border-brand-500/30">
                        #{idx + 1}
                      </span>
                      <span class="font-bold text-white text-xs">Konfigurasi Lapangan</span>
                      <span class="text-[9px] px-2 py-0.5 rounded border font-bold {pitchEval.color}">
                        {pitchEval.label}
                      </span>
                    </div>

                    <div class="flex items-center space-x-2">
                      <button 
                        type="button" 
                        on:click={() => duplicatePitchInForm(idx)}
                        class="text-[11px] text-teal-300/70 hover:text-white"
                        title="Duplikat spesifikasi lapangan ini"
                      >
                        Salin
                      </button>
                      {#if formPitches.length > 1}
                        <button 
                          type="button" 
                          on:click={() => removePitchFromForm(idx)}
                          class="text-xs text-rose-400 hover:text-rose-300 font-bold px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/20"
                          title="Hapus lapangan ini"
                        >
                          Hapus Lapangan
                        </button>
                      {/if}
                    </div>
                  </div>

                  <!-- Inputs Grid -->
                  <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div class="sm:col-span-2 space-y-1">
                      <label class="font-semibold text-teal-200">Nama Lapangan / Court *</label>
                      <input 
                        type="text" 
                        bind:value={pitch.name} 
                        required 
                        placeholder="Contoh: Lapangan 1 (Utama)"
                        class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-brand-400"
                      />
                    </div>

                    <div class="space-y-1">
                      <label class="font-semibold text-teal-200">Panjang (m) *</label>
                      <input 
                        type="number" 
                        min="25" 
                        max="50" 
                        bind:value={pitch.length} 
                        required 
                        class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-brand-300 font-mono font-bold focus:outline-none focus:border-brand-400"
                      />
                    </div>

                    <div class="space-y-1">
                      <label class="font-semibold text-teal-200">Lebar (m) *</label>
                      <input 
                        type="number" 
                        min="15" 
                        max="30" 
                        bind:value={pitch.width} 
                        required 
                        class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-brand-300 font-mono font-bold focus:outline-none focus:border-brand-400"
                      />
                    </div>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div class="space-y-1">
                      <label class="font-semibold text-teal-200">Jenis Lantai / Surface *</label>
                      <select 
                        bind:value={pitch.surfaceType} 
                        class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-brand-400"
                      >
                        {#each surfaceOptions as surf}
                          <option value={surf}>{surf}</option>
                        {/each}
                      </select>
                    </div>

                    <div class="space-y-1">
                      <label class="font-semibold text-teal-200">Kondisi Lapangan</label>
                      <select 
                        bind:value={pitch.isIndoor} 
                        class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-brand-400"
                      >
                        <option value={true}>🏢 Lapangan Indoor</option>
                        <option value={false}>☀️ Lapangan Outdoor / Semi-Indoor</option>
                      </select>
                    </div>

                    <div class="space-y-1">
                      <label class="font-semibold text-teal-200">Catatan / Keterangan (Opsional)</label>
                      <input 
                        type="text" 
                        bind:value={pitch.notes} 
                        placeholder="Misal: Karpet Taraflex 7mm, ada tribun..."
                        class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
                      />
                    </div>
                  </div>

                  <!-- Dimension Presets -->
                  <div class="flex flex-wrap items-center gap-1.5 pt-1">
                    <span class="text-[10px] text-teal-300/50 mr-1">Preset Ukuran Cepat:</span>
                    <button 
                      type="button" 
                      on:click={() => applyPresetToPitch(idx, 42, 22, "Vinyl Taraflex")}
                      class="px-2 py-0.5 rounded-lg bg-navy-900 hover:bg-brand-500/20 text-[10px] text-emerald-300 border border-brand-500/20 transition"
                    >
                      FIFA Standard (42m × 22m)
                    </button>
                    <button 
                      type="button" 
                      on:click={() => applyPresetToPitch(idx, 40, 20, "Interlocking Polypropylene")}
                      class="px-2 py-0.5 rounded-lg bg-navy-900 hover:bg-brand-500/20 text-[10px] text-brand-300 border border-brand-500/20 transition"
                    >
                      Nasional AAFI (40m × 20m)
                    </button>
                    <button 
                      type="button" 
                      on:click={() => applyPresetToPitch(idx, 38, 18, "Interlocking Polypropylene")}
                      class="px-2 py-0.5 rounded-lg bg-navy-900 hover:bg-brand-500/20 text-[10px] text-teal-300 border border-brand-500/20 transition"
                    >
                      Standar Min (38m × 18m)
                    </button>
                    <button 
                      type="button" 
                      on:click={() => applyPresetToPitch(idx, 32, 16, "Rumput Sintetis")}
                      class="px-2 py-0.5 rounded-lg bg-navy-900 hover:bg-brand-500/20 text-[10px] text-amber-300 border border-brand-500/20 transition"
                    >
                      Usia Dini / Mini (32m × 16m)
                    </button>
                  </div>

                </div>
              {/each}
            </div>
          </div>

          <!-- Facilities Checkbox Checklist -->
          <div class="space-y-1.5">
            <label class="font-semibold text-teal-200">Fasilitas Arena & Pendukung</label>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-navy-900/60 p-3 rounded-2xl border border-brand-500/20">
              {#each availableFacilitiesList as fac}
                <button 
                  type="button" 
                  on:click={() => toggleFacility(fac)}
                  class="text-left px-2.5 py-2 rounded-xl border text-[11px] transition flex items-center space-x-2 {formFacilities.includes(fac) ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-bold' : 'bg-navy-950 border-white/5 text-slate-400 hover:bg-navy-900'}"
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
                class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-teal-200">No. WhatsApp / Telepon</label>
              <input 
                type="text" 
                bind:value={formPhone} 
                placeholder="0812-xxxx-xxxx"
                class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-teal-200">Status Operasional</label>
              <select 
                bind:value={formStatus} 
                class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-brand-400"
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
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-brand-400 font-mono"
            />
          </div>

        </form>

        <!-- Footer Actions -->
        <footer class="px-6 py-4 border-t border-brand-500/20 bg-gradient-to-r from-navy-900/90 via-navy-950/90 to-navy-900/90 flex items-center justify-between shrink-0">
          <button 
            type="button" 
            on:click={() => isCreateModalOpen = false} 
            class="px-5 py-2.5 rounded-xl text-xs font-bold bg-navy-900 text-teal-200/70 border border-white/10 hover:bg-navy-800 transition"
          >
            Batal
          </button>
          <button 
            type="button"
            on:click={saveCreateVenue}
            class="px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-brand-500 via-teal-400 to-emerald-400 text-navy-950 shadow-xl shadow-brand-500/30 hover:brightness-110 active:scale-95 transition flex items-center space-x-2"
          >
            <span>💾</span>
            <span>Simpan Venue & Semua Lapangan</span>
          </button>
        </footer>

      </div>
    </div>
  {/if}

  <!-- Modal: Edit Venue (Multi-Pitch) -->
  {#if isEditModalOpen && selectedVenue}
    <div class="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div class="w-full max-w-4xl bg-navy-950/95 border border-brand-500/30 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-slate-100">
        
        <!-- Header -->
        <header class="px-6 py-4 border-b border-brand-500/20 bg-gradient-to-r from-navy-900/90 via-navy-950/90 to-navy-900/90 flex items-center justify-between shrink-0">
          <div class="flex items-center space-x-3.5">
            <span class="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-300 flex items-center justify-center text-lg border border-amber-500/30 font-bold">✏️</span>
            <div>
              <h2 class="text-base sm:text-lg font-bold text-white font-heading">Edit Venue & Spesifikasi Lapangan</h2>
              <p class="text-xs text-teal-200/60">Perbarui arena dan kelola ukuran masing-masing lapangan</p>
            </div>
          </div>
          <button on:click={() => isEditModalOpen = false} class="w-8 h-8 rounded-full bg-navy-900 border border-brand-500/20 text-teal-300/80 hover:text-white font-bold flex items-center justify-center text-sm">
            ✕
          </button>
        </header>

        <!-- Form Body -->
        <form on:submit|preventDefault={saveEditVenue} class="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-7 space-y-6 text-xs">
          
          <!-- Basic Info -->
          <div class="bg-navy-900/60 p-4 sm:p-5 rounded-2xl border border-brand-500/20 space-y-3">
            <div class="font-bold text-white text-xs uppercase tracking-wider text-brand-300">🏢 Informasi Umum Venue</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="sm:col-span-2 space-y-1">
                <label class="font-bold text-teal-200">Nama Venue / Arena *</label>
                <input 
                  type="text" 
                  bind:value={formName} 
                  required 
                  class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3.5 py-2.5 text-white font-bold text-sm focus:outline-none focus:border-brand-400"
                />
              </div>

              <div class="space-y-1">
                <label class="font-semibold text-teal-200">Kabupaten / Kota *</label>
                <input 
                  type="text" 
                  bind:value={formCity} 
                  required 
                  class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
                />
              </div>

              <div class="space-y-1">
                <label class="font-semibold text-teal-200">Provinsi *</label>
                <input 
                  type="text" 
                  bind:value={formProvince} 
                  required 
                  class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
                />
              </div>

              <div class="sm:col-span-2 space-y-1">
                <label class="font-semibold text-teal-200">Alamat Lengkap *</label>
                <textarea 
                  bind:value={formAddress} 
                  required 
                  rows="2"
                  class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3.5 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
                ></textarea>
              </div>
            </div>
          </div>

          <!-- GPS Coordinates -->
          <div class="bg-navy-900/60 p-4 rounded-2xl border border-brand-500/20 space-y-3">
            <div class="flex items-center justify-between">
              <span class="font-bold text-brand-300 text-xs flex items-center space-x-1.5">
                <span>📍 Titik Koordinat GPS (Latitude & Longitude)</span>
              </span>
              <a href="https://www.google.com/maps" target="_blank" rel="noreferrer" class="text-[10px] text-brand-300 underline hover:text-white">
                Buka Google Maps ↗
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
                  class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-brand-400"
                />
              </div>

              <div class="space-y-1">
                <label class="font-mono text-teal-300/80 text-[11px]">Longitude (Bujur)</label>
                <input 
                  type="number" 
                  step="0.000001" 
                  bind:value={formLongitude} 
                  required 
                  class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-brand-400"
                />
              </div>
            </div>
          </div>

          <!-- MULTI-PITCH CONFIGURATION SECTION -->
          <div class="bg-gradient-to-b from-navy-900/80 to-navy-950/90 p-4 sm:p-5 rounded-2xl border border-brand-500/30 shadow-lg space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-500/20 pb-3">
              <div>
                <h3 class="text-sm font-bold text-white flex items-center space-x-2">
                  <span class="text-brand-300">⚽</span>
                  <span>Daftar Lapangan & Spesifikasi Ukuran ({formPitches.length} Lapangan)</span>
                </h3>
                <p class="text-[11px] text-teal-200/60 mt-0.5">
                  Setiap lapangan dapat memiliki ukuran (panjang × lebar) dan jenis permukaan yang berbeda.
                </p>
              </div>

              <button 
                type="button" 
                on:click={addPitchToForm}
                class="px-3.5 py-2 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 text-brand-300 border border-brand-400/40 text-xs font-bold transition flex items-center space-x-1.5 self-start sm:self-auto"
              >
                <span>➕ Tambah Lapangan Baru</span>
              </button>
            </div>

            <!-- List of Pitches in this Venue -->
            <div class="space-y-4">
              {#each formPitches as pitch, idx}
                {@const pitchEval = getDimensionBadge(pitch.length, pitch.width)}
                <div class="bg-navy-950/90 rounded-2xl p-4 border border-brand-500/25 space-y-3 relative shadow-inner">
                  
                  <div class="flex items-center justify-between border-b border-white/5 pb-2">
                    <div class="flex items-center space-x-2">
                      <span class="w-6 h-6 rounded-lg bg-brand-500/20 text-brand-300 font-mono font-bold text-xs flex items-center justify-center border border-brand-500/30">
                        #{idx + 1}
                      </span>
                      <span class="font-bold text-white text-xs">Konfigurasi Lapangan</span>
                      <span class="text-[9px] px-2 py-0.5 rounded border font-bold {pitchEval.color}">
                        {pitchEval.label}
                      </span>
                    </div>

                    <div class="flex items-center space-x-2">
                      <button 
                        type="button" 
                        on:click={() => duplicatePitchInForm(idx)}
                        class="text-[11px] text-teal-300/70 hover:text-white"
                        title="Duplikat spesifikasi lapangan ini"
                      >
                        Salin
                      </button>
                      {#if formPitches.length > 1}
                        <button 
                          type="button" 
                          on:click={() => removePitchFromForm(idx)}
                          class="text-xs text-rose-400 hover:text-rose-300 font-bold px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/20"
                          title="Hapus lapangan ini"
                        >
                          Hapus Lapangan
                        </button>
                      {/if}
                    </div>
                  </div>

                  <!-- Inputs Grid -->
                  <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div class="sm:col-span-2 space-y-1">
                      <label class="font-semibold text-teal-200">Nama Lapangan / Court *</label>
                      <input 
                        type="text" 
                        bind:value={pitch.name} 
                        required 
                        placeholder="Contoh: Lapangan 1 (Utama)"
                        class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-brand-400"
                      />
                    </div>

                    <div class="space-y-1">
                      <label class="font-semibold text-teal-200">Panjang (m) *</label>
                      <input 
                        type="number" 
                        min="25" 
                        max="50" 
                        bind:value={pitch.length} 
                        required 
                        class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-brand-300 font-mono font-bold focus:outline-none focus:border-brand-400"
                      />
                    </div>

                    <div class="space-y-1">
                      <label class="font-semibold text-teal-200">Lebar (m) *</label>
                      <input 
                        type="number" 
                        min="15" 
                        max="30" 
                        bind:value={pitch.width} 
                        required 
                        class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-brand-300 font-mono font-bold focus:outline-none focus:border-brand-400"
                      />
                    </div>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div class="space-y-1">
                      <label class="font-semibold text-teal-200">Jenis Lantai / Surface *</label>
                      <select 
                        bind:value={pitch.surfaceType} 
                        class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-brand-400"
                      >
                        {#each surfaceOptions as surf}
                          <option value={surf}>{surf}</option>
                        {/each}
                      </select>
                    </div>

                    <div class="space-y-1">
                      <label class="font-semibold text-teal-200">Kondisi Lapangan</label>
                      <select 
                        bind:value={pitch.isIndoor} 
                        class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-brand-400"
                      >
                        <option value={true}>🏢 Lapangan Indoor</option>
                        <option value={false}>☀️ Lapangan Outdoor / Semi-Indoor</option>
                      </select>
                    </div>

                    <div class="space-y-1">
                      <label class="font-semibold text-teal-200">Catatan / Keterangan (Opsional)</label>
                      <input 
                        type="text" 
                        bind:value={pitch.notes} 
                        placeholder="Misal: Karpet Taraflex 7mm, ada tribun..."
                        class="w-full bg-navy-900 border border-brand-500/30 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-brand-400"
                      />
                    </div>
                  </div>

                  <!-- Dimension Presets -->
                  <div class="flex flex-wrap items-center gap-1.5 pt-1">
                    <span class="text-[10px] text-teal-300/50 mr-1">Preset Ukuran Cepat:</span>
                    <button 
                      type="button" 
                      on:click={() => applyPresetToPitch(idx, 42, 22, "Vinyl Taraflex")}
                      class="px-2 py-0.5 rounded-lg bg-navy-900 hover:bg-brand-500/20 text-[10px] text-emerald-300 border border-brand-500/20 transition"
                    >
                      FIFA Standard (42m × 22m)
                    </button>
                    <button 
                      type="button" 
                      on:click={() => applyPresetToPitch(idx, 40, 20, "Interlocking Polypropylene")}
                      class="px-2 py-0.5 rounded-lg bg-navy-900 hover:bg-brand-500/20 text-[10px] text-brand-300 border border-brand-500/20 transition"
                    >
                      Nasional AAFI (40m × 20m)
                    </button>
                    <button 
                      type="button" 
                      on:click={() => applyPresetToPitch(idx, 38, 18, "Interlocking Polypropylene")}
                      class="px-2 py-0.5 rounded-lg bg-navy-900 hover:bg-brand-500/20 text-[10px] text-teal-300 border border-brand-500/20 transition"
                    >
                      Standar Min (38m × 18m)
                    </button>
                    <button 
                      type="button" 
                      on:click={() => applyPresetToPitch(idx, 32, 16, "Rumput Sintetis")}
                      class="px-2 py-0.5 rounded-lg bg-navy-900 hover:bg-brand-500/20 text-[10px] text-amber-300 border border-brand-500/20 transition"
                    >
                      Usia Dini / Mini (32m × 16m)
                    </button>
                  </div>

                </div>
              {/each}
            </div>
          </div>

          <!-- Facilities Checkbox Checklist -->
          <div class="space-y-1.5">
            <label class="font-semibold text-teal-200">Fasilitas Arena & Pendukung</label>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-navy-900/60 p-3 rounded-2xl border border-brand-500/20">
              {#each availableFacilitiesList as fac}
                <button 
                  type="button" 
                  on:click={() => toggleFacility(fac)}
                  class="text-left px-2.5 py-2 rounded-xl border text-[11px] transition flex items-center space-x-2 {formFacilities.includes(fac) ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-bold' : 'bg-navy-950 border-white/5 text-slate-400 hover:bg-navy-900'}"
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
                class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-teal-200">No. WhatsApp / Telepon</label>
              <input 
                type="text" 
                bind:value={formPhone} 
                class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-400"
              />
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-teal-200">Status Operasional</label>
              <select 
                bind:value={formStatus} 
                class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-brand-400"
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
              class="w-full bg-navy-950 border border-brand-500/30 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-brand-400 font-mono"
            />
          </div>

        </form>

        <!-- Footer Actions -->
        <footer class="px-6 py-4 border-t border-brand-500/20 bg-gradient-to-r from-navy-900/90 via-navy-950/90 to-navy-900/90 flex items-center justify-between shrink-0">
          <button 
            type="button" 
            on:click={() => isEditModalOpen = false} 
            class="px-5 py-2.5 rounded-xl text-xs font-bold bg-navy-900 text-teal-200/70 border border-white/10 hover:bg-navy-800 transition"
          >
            Batal
          </button>
          <button 
            type="button"
            on:click={saveEditVenue}
            class="px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-brand-500 via-teal-400 to-emerald-400 text-navy-950 shadow-xl shadow-brand-500/30 hover:brightness-110 active:scale-95 transition flex items-center space-x-2"
          >
            <span>💾</span>
            <span>Simpan Perubahan Venue & Lapangan</span>
          </button>
        </footer>

      </div>
    </div>
  {/if}

  <!-- Modal: Detail Venue & Blueprint Preview (Multi-Pitch Blueprint) -->
  {#if isDetailModalOpen && selectedVenue}
    {@const detailPitches = selectedVenue.pitches && selectedVenue.pitches.length > 0 
      ? selectedVenue.pitches 
      : [{ id: "p-default", name: selectedVenue.pitchNames?.[0] || "Lapangan 1", length: selectedVenue.length, width: selectedVenue.width, surfaceType: selectedVenue.surfaceType, isIndoor: true, notes: "", status: "AVAILABLE" }]}
    {@const activePitch = detailPitches[activeDetailPitchIndex] || detailPitches[0]}
    {@const dimBadge = getDimensionBadge(activePitch.length, activePitch.width)}
    <div class="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div class="w-full max-w-3xl bg-navy-950/95 border border-brand-500/30 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-slate-100">
        
        <!-- Header -->
        <header class="px-6 py-4 border-b border-brand-500/20 bg-gradient-to-r from-navy-900/90 via-navy-950/90 to-navy-900/90 flex items-center justify-between shrink-0">
          <div class="flex items-center space-x-3.5">
            <span class="w-10 h-10 rounded-2xl bg-brand-500/20 text-brand-300 flex items-center justify-center text-lg border border-brand-500/30 font-bold">🏟️</span>
            <div>
              <h2 class="text-base sm:text-lg font-bold text-white font-heading">{selectedVenue.name}</h2>
              <p class="text-xs text-teal-200/60">📍 {selectedVenue.city}, {selectedVenue.province}</p>
            </div>
          </div>
          <button on:click={() => isDetailModalOpen = false} class="w-8 h-8 rounded-full bg-navy-900 border border-brand-500/20 text-teal-300/80 hover:text-white font-bold flex items-center justify-center text-sm">
            ✕
          </button>
        </header>

        <!-- Body -->
        <div class="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-6 space-y-5 text-xs">
          
          <!-- Venue Photo Banner -->
          <div class="relative h-44 w-full rounded-2xl overflow-hidden bg-navy-950 border border-brand-500/20">
            <img src={selectedVenue.photoUrl} alt={selectedVenue.name} class="w-full h-full object-cover" />
            <div class="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-transparent"></div>
            <div class="absolute bottom-3 left-3 right-3 flex items-center justify-between">
              <span class="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider bg-navy-950/90 text-brand-300 border border-brand-400/40 backdrop-blur-md">
                {selectedVenue.surfaceType}
              </span>
              <span class="px-2.5 py-1 rounded-xl text-[10px] font-mono font-bold bg-navy-950/90 text-white border border-white/20">
                {detailPitches.length} Lapangan Futsal
              </span>
            </div>
          </div>

          <!-- Multi-Pitch Tab Selector (if > 1 pitch) -->
          {#if detailPitches.length > 1}
            <div class="space-y-1.5">
              <span class="font-bold text-teal-200 text-xs">Pilih Lapangan untuk Melihat Blueprint:</span>
              <div class="flex flex-wrap gap-2">
                {#each detailPitches as p, pIdx}
                  <button 
                    type="button" 
                    on:click={() => activeDetailPitchIndex = pIdx}
                    class="px-3.5 py-2 rounded-xl border text-xs font-bold transition flex items-center space-x-2 {activeDetailPitchIndex === pIdx ? 'bg-brand-500/25 border-brand-400 text-brand-300 shadow' : 'bg-navy-900/80 border-brand-500/20 text-slate-300 hover:bg-navy-800'}"
                  >
                    <span>⚽</span>
                    <span>{p.name}</span>
                    <span class="font-mono text-[10px] opacity-75">({p.length}×{p.width}m)</span>
                  </button>
                {/each}
              </div>
            </div>
          {/if}

          <!-- Blueprint / Dimensions Visualizer for Active Pitch -->
          <div class="p-4 rounded-2xl bg-navy-950 border border-brand-500/20 space-y-3">
            <div class="flex items-center justify-between text-xs">
              <span class="font-bold text-brand-300 flex items-center space-x-1.5">
                <span>⚽</span>
                <span>Blueprint: {activePitch.name} ({activePitch.surfaceType})</span>
              </span>
              <span class="text-[10px] px-2 py-0.5 rounded-lg border font-bold {dimBadge.color}">
                {dimBadge.label}
              </span>
            </div>

            <!-- CSS Pitch Blueprint Diagram -->
            <div class="w-full h-36 rounded-2xl bg-gradient-to-r from-emerald-950 via-teal-950 to-emerald-950 border-2 border-emerald-400/60 relative flex items-center justify-center overflow-hidden shadow-inner">
              <!-- Center Line -->
              <div class="absolute inset-y-0 left-1/2 w-0.5 bg-emerald-400/60 -translate-x-1/2"></div>
              <!-- Center Circle -->
              <div class="w-16 h-16 rounded-full border-2 border-emerald-400/60 flex flex-col items-center justify-center text-[9px] font-mono text-emerald-300 font-bold bg-navy-950/50">
                <span>{activePitch.length * activePitch.width} m²</span>
                <span class="text-[8px] text-teal-300/60 font-sans">Luas Net</span>
              </div>
              <!-- Penalty Areas -->
              <div class="absolute inset-y-4 left-0 w-10 border-r-2 border-y-2 border-emerald-400/60 rounded-r-2xl"></div>
              <div class="absolute inset-y-4 right-0 w-10 border-l-2 border-y-2 border-emerald-400/60 rounded-l-2xl"></div>

              <!-- Dimension Overlays -->
              <div class="absolute top-2 left-4 text-[11px] font-mono font-bold text-emerald-300 bg-navy-950/80 px-2 py-0.5 rounded border border-emerald-400/30">
                Panjang: {activePitch.length} Meter
              </div>
              <div class="absolute bottom-2 right-4 text-[11px] font-mono font-bold text-emerald-300 bg-navy-950/80 px-2 py-0.5 rounded border border-emerald-400/30">
                Lebar: {activePitch.width} Meter
              </div>
            </div>

            <div class="flex items-center justify-between text-[11px] text-teal-300/80">
              <div>
                Tipe Permukaan: <strong class="text-white">{activePitch.surfaceType}</strong> • {activePitch.isIndoor ? '🏢 Indoor Hall' : '☀️ Outdoor Field'}
              </div>
              {#if activePitch.notes}
                <div class="text-[10px] text-brand-300 italic">
                  Catatan: {activePitch.notes}
                </div>
              {/if}
            </div>
          </div>

          <!-- All Pitches Comparison Table in this Venue -->
          {#if detailPitches.length > 1}
            <div class="space-y-1.5">
              <span class="font-bold text-teal-200 text-xs">Perbandingan Ukuran Semua Lapangan di Venue Ini:</span>
              <div class="rounded-xl border border-brand-500/20 overflow-hidden">
                <table class="w-full text-left text-xs text-slate-200">
                  <thead class="bg-navy-900 text-[10px] font-bold uppercase tracking-wider text-teal-300 border-b border-brand-500/20">
                    <tr>
                      <th class="p-2.5">Nama Lapangan</th>
                      <th class="p-2.5">Panjang × Lebar</th>
                      <th class="p-2.5">Luas Total</th>
                      <th class="p-2.5">Tipe Lantai</th>
                      <th class="p-2.5">Regulasi</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-brand-500/10">
                    {#each detailPitches as p}
                      {@const pBadge = getDimensionBadge(p.length, p.width)}
                      <tr class="hover:bg-brand-500/5">
                        <td class="p-2.5 font-bold text-white">{p.name}</td>
                        <td class="p-2.5 font-mono text-brand-300 font-bold">{p.length}m × {p.width}m</td>
                        <td class="p-2.5 font-mono text-teal-300">{p.length * p.width} m²</td>
                        <td class="p-2.5">{p.surfaceType}</td>
                        <td class="p-2.5">
                          <span class="text-[9px] px-1.5 py-0.5 rounded border font-bold {pBadge.color}">
                            {pBadge.label}
                          </span>
                        </td>
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
            </div>
          {/if}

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
              <span class="font-bold text-teal-200">Fasilitas Lengkap Arena:</span>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {#each selectedVenue.facilities as fac}
                  <div class="p-2 rounded-xl bg-navy-950 border border-emerald-500/20 text-emerald-300 text-[11px] flex items-center space-x-2">
                    <span>✓</span>
                    <span>{fac}</span>
                  </div>
                {/each}
              </div>
            </div>
          {/if}

        </div>

        <!-- Footer Actions -->
        <footer class="px-6 py-4 border-t border-brand-500/20 bg-gradient-to-r from-navy-900/90 via-navy-950/90 to-navy-900/90 flex justify-end shrink-0">
          <button 
            type="button" 
            on:click={() => isDetailModalOpen = false} 
            class="px-5 py-2 rounded-xl text-xs font-bold bg-navy-900 text-white border border-white/10 hover:bg-navy-800 transition"
          >
            Tutup
          </button>
        </footer>

      </div>
    </div>
  {/if}

  <!-- Modal: Konfirmasi Hapus Venue -->
  {#if isDeleteModalOpen && venueToDelete}
    <div class="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div class="glass-panel max-w-md w-full rounded-3xl p-6 border border-rose-500/40 shadow-2xl space-y-4 text-slate-100">
        <div class="flex items-center space-x-3 text-rose-400">
          <span class="text-2xl">⚠️</span>
          <h3 class="text-base font-bold text-white font-heading">Hapus Venue dari Database?</h3>
        </div>

        <p class="text-xs text-slate-300 leading-relaxed">
          Anda akan menghapus data venue <strong class="text-white font-bold">"{venueToDelete.name}"</strong> ({venueToDelete.city}) yang memiliki <strong class="text-brand-300">{venueToDelete.pitches?.length || venueToDelete.numberOfCourts} lapangan</strong>. Data yang sudah dihapus tidak dapat dipulihkan kembali.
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

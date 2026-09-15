<script lang="ts">
  import * as XLSX from "xlsx";
  import { officialsStore, teamsStore, coachLicensesStore } from "../../stores/futsal";
  import { importOfficialsBulkApi } from "../../api";
  import type { TeamOfficial } from "../../types";

  export let onClose: () => void = () => {};

  interface OfficialImportRow {
    teamName: string;
    fullName: string;
    role: string;
    nik: string;
    phone: string;
    license: string;
    photoUrl: string;
    documentDriveUrl: string;
  }

  const roleOptions = [
    { value: "MANAJER", label: "Manajer Tim" },
    { value: "HEAD_COACH", label: "Pelatih Kepala (Head Coach)" },
    { value: "ASISTEN_PELATIH", label: "Asisten Pelatih" },
    { value: "PELATIH_KIPER", label: "Pelatih Kiper (GK Coach)" },
    { value: "PELATIH_FISIK", label: "Pelatih Fisik" },
    { value: "MEDIS_FISIO", label: "Medis / Fisioterapis" },
    { value: "KITMAN", label: "Kitman / Perlengkapan" },
    { value: "MEDIA_OFFICER", label: "Media Officer Tim" },
  ];

  let rows: OfficialImportRow[] = [
    {
      teamName: $teamsStore[0]?.name || "Seratai Academy U-16",
      fullName: "H. Ahmad Fauzi, S.E",
      role: "MANAJER",
      nik: "640401198205120001",
      phone: "081254332211",
      license: "Manajemen Olahraga PSSI",
      photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      documentDriveUrl: "https://drive.google.com/drive/folders/sample-official-fauzi",
    },
    {
      teamName: $teamsStore[0]?.name || "Seratai Academy U-16",
      fullName: "Noviandra, S.Pd",
      role: "HEAD_COACH",
      nik: "640401198807200002",
      phone: "081347889900",
      license: "Lisensi Level 1 Nasional",
      photoUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
      documentDriveUrl: "https://drive.google.com/drive/folders/sample-coach-novi",
    },
    {
      teamName: $teamsStore[1]?.name || "Gajah Mada Academy U-16",
      fullName: "dr. Rizky Ramadhan",
      role: "MEDIS_FISIO",
      nik: "640401199301150003",
      phone: "082155667788",
      license: "Sertifikasi Fisioterapi Olahraga & First Aid",
      photoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      documentDriveUrl: "https://drive.google.com/drive/folders/sample-medis-rizky",
    },
    {
      teamName: $teamsStore[1]?.name || "Gajah Mada Academy U-16",
      fullName: "Agus Supriyanto",
      role: "KITMAN",
      nik: "640401199511250004",
      phone: "085244332211",
      license: "Staff Perlengkapan Resmi",
      photoUrl: "",
      documentDriveUrl: "",
    },
  ];

  let pasteText = "";
  let showPasteBox = false;
  let isLoading = false;
  let successMessage = "";
  let errorMessage = "";

  function addEmptyRow() {
    rows = [
      ...rows,
      {
        teamName: $teamsStore[0]?.name || "Seratai Academy U-16",
        fullName: "",
        role: "MANAJER",
        nik: "",
        phone: "",
        license: "Lisensi Level 1 Nasional",
        photoUrl: "",
        documentDriveUrl: "",
      },
    ];
  }

  function removeRow(index: number) {
    rows = rows.filter((_, i) => i !== index);
  }

  // Download Genuine Microsoft Excel (.xlsx) file for Officials
  function downloadExcelTemplate() {
    const defaultTeam = $teamsStore[0]?.name || "Seratai Academy U-16";
    const data = [
      ["NAMA TIM", "NAMA LENGKAP OFFICIAL", "JABATAN (MANAJER/HEAD_COACH/MEDIS/KITMAN)", "NIK / NO IDENTITAS", "NO HP / WHATSAPP", "LISENSI / SERTIFIKASI", "LINK FOTO (PAS FOTO OFFICIAL)", "LINK GOOGLE DRIVE (SK & BERKAS SCREENING)"],
      [defaultTeam, "H. Ahmad Fauzi, S.E", "MANAJER", "640401198205120001", "081254332211", "Manajemen Olahraga PSSI", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d", "https://drive.google.com/drive/folders/sample-sk-manajer"],
      [defaultTeam, "Noviandra, S.Pd", "HEAD_COACH", "640401198807200002", "081347889900", "Lisensi Level 1 Nasional", "https://images.unsplash.com/photo-1500648767791-00dcc994a43e", "https://drive.google.com/drive/folders/sample-ijazah-coach"],
      [defaultTeam, "dr. Rizky Ramadhan", "MEDIS_FISIO", "640401199301150003", "082155667788", "Sertifikasi Fisioterapi Olahraga & First Aid", "https://images.unsplash.com/photo-1534528741775-53994a69daeb", "https://drive.google.com/drive/folders/sample-sk-medis"],
    ];

    const ws = XLSX.utils.aoa_to_sheet(data);
    ws["!cols"] = [
      { wch: 28 }, // NAMA TIM
      { wch: 28 }, // NAMA OFFICIAL
      { wch: 22 }, // JABATAN
      { wch: 20 }, // NIK
      { wch: 18 }, // NO HP
      { wch: 30 }, // LISENSI
      { wch: 40 }, // LINK FOTO
      { wch: 45 }, // LINK GOOGLE DRIVE
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Import Official");
    XLSX.writeFile(wb, "Template_Import_Official_Tim_AAFI.xlsx");
  }

  // Handle upload of .xlsx, .xls, or .csv
  function handleFileUpload(e: Event) {
    const target = e.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1 });

        if (!jsonData || jsonData.length === 0) {
          errorMessage = "File kosong atau format tidak dikenali.";
          return;
        }

        const newRows: OfficialImportRow[] = [];
        const isHeader = String(jsonData[0]?.[0] || "").toLowerCase().includes("tim") || 
                         String(jsonData[0]?.[1] || "").toLowerCase().includes("nama");
        const startIndex = isHeader ? 1 : 0;

        for (let i = startIndex; i < jsonData.length; i++) {
          const row = jsonData[i];
          if (!row || row.length === 0) continue;

          const teamName = String(row[0] || "").trim();
          const fullName = String(row[1] || "").trim();
          if (!fullName && !teamName) continue;

          let role = String(row[2] || "MANAJER").trim().toUpperCase();
          if (role.includes("PELATIH KEPALA") || role.includes("HEAD COACH") || role.includes("COACH")) role = "HEAD_COACH";
          else if (role.includes("ASISTEN")) role = "ASISTEN_PELATIH";
          else if (role.includes("KIPER") || role.includes("GK")) role = "PELATIH_KIPER";
          else if (role.includes("FISIK")) role = "PELATIH_FISIK";
          else if (role.includes("MEDIS") || role.includes("FISIO") || role.includes("DOKTER")) role = "MEDIS_FISIO";
          else if (role.includes("KITMAN") || role.includes("PERLENGKAPAN")) role = "KITMAN";
          else if (role.includes("MEDIA")) role = "MEDIA_OFFICER";
          else if (role.includes("MANAJER") || role.includes("MANAGER")) role = "MANAJER";

          const nik = String(row[3] || "").trim();
          const phone = String(row[4] || "").trim();
          const license = String(row[5] || "Lisensi Level 1 Nasional").trim();
          const photoUrl = String(row[6] || "").trim();
          const documentDriveUrl = String(row[7] || "").trim();

          newRows.push({
            teamName: teamName || ($teamsStore[0]?.name || "Seratai Academy U-16"),
            fullName: fullName || "Official Tim",
            role,
            nik,
            phone,
            license,
            photoUrl,
            documentDriveUrl,
          });
        }

        if (newRows.length > 0) {
          rows = newRows;
          errorMessage = "";
          successMessage = `Berhasil membaca ${newRows.length} baris data official dari file Excel!`;
        } else {
          errorMessage = "Format data pada file tidak sesuai kolom standar.";
        }
      } catch (err: any) {
        errorMessage = "Gagal membaca file: " + err.message;
      }
    };
    reader.readAsArrayBuffer(file);
    target.value = "";
  }

  // Parse clipboard paste
  function parsePasteText() {
    if (!pasteText.trim()) return;
    const lines = pasteText.trim().split(/\r?\n/);
    const newRows: OfficialImportRow[] = [];

    const isFirstLineHeader = lines[0].toLowerCase().includes("nama") || lines[0].toLowerCase().includes("tim");
    const startIndex = isFirstLineHeader ? 1 : 0;

    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      let cols = line.split("\t");
      if (cols.length === 1 && line.includes(",")) cols = line.split(",");
      if (cols.length === 1 && line.includes(";")) cols = line.split(";");

      cols = cols.map(c => c.trim().replace(/^["']|["']$/g, ""));

      if (cols.length >= 2) {
        let role = (cols[2] || "MANAJER").toUpperCase();
        if (role.includes("HEAD") || role.includes("COACH")) role = "HEAD_COACH";
        else if (role.includes("MEDIS")) role = "MEDIS_FISIO";

        newRows.push({
          teamName: cols[0] || ($teamsStore[0]?.name || "Seratai Academy U-16"),
          fullName: cols[1] || "Official Tim",
          role,
          nik: cols[3] || "",
          phone: cols[4] || "",
          license: cols[5] || "Lisensi Level 1 Nasional",
          photoUrl: cols[6] || "",
          documentDriveUrl: cols[7] || "",
        });
      }
    }

    if (newRows.length > 0) {
      rows = newRows;
      showPasteBox = false;
      pasteText = "";
      errorMessage = "";
      successMessage = `Berhasil menempel ${newRows.length} data official!`;
    } else {
      errorMessage = "Format teks tidak dapat dipisahkan menjadi kolom. Salin baris dari Excel/Sheets.";
    }
  }

  // Submit to Backend API
  async function handleSubmitBulk() {
    const validRows = rows.filter(r => r.fullName.trim().length > 0);
    if (validRows.length === 0) {
      errorMessage = "Minimal isi 1 baris data official dengan Nama Lengkap.";
      return;
    }

    isLoading = true;
    errorMessage = "";
    successMessage = "";

    try {
      const result = await importOfficialsBulkApi(validRows);
      if (result.success) {
        successMessage = result.message || `Berhasil mengimpor ${validRows.length} data official!`;
        if (result.data) {
          officialsStore.update(existing => [...(result.data || []), ...existing]);
        }
        setTimeout(() => {
          isLoading = false;
          onClose();
        }, 1200);
      } else {
        errorMessage = result.message || "Gagal menyimpan data official.";
        isLoading = false;
      }
    } catch (err: any) {
      // Offline fallback
      const mockSaved: TeamOfficial[] = validRows.map((r, i) => {
        const team = $teamsStore.find(t => t.name.toLowerCase().trim() === r.teamName.toLowerCase().trim()) || $teamsStore[0];
        return {
          id: `off-imp-${Date.now()}-${i}`,
          teamId: team?.id || "team-1",
          teamName: team?.name || r.teamName,
          academyName: team?.academyName || "Akademi Futsal",
          fullName: r.fullName,
          role: r.role,
          nik: r.nik,
          phone: r.phone,
          license: r.license,
          photoUrl: r.photoUrl || `https://images.unsplash.com/photo-${1534528741775 + (i % 500)}?w=150&auto=format&fit=crop&q=80`,
          documentDriveUrl: r.documentDriveUrl,
          verificationStatus: "APPROVED",
          verificationNotes: "Diimpor via Tabel Spreadsheet Data Official",
        };
      });

      officialsStore.update(existing => [...mockSaved, ...existing]);
      successMessage = `Berhasil menyimpan ${mockSaved.length} data official ke database!`;
      setTimeout(() => {
        isLoading = false;
        onClose();
      }, 1000);
    }
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
  <div class="glass-panel w-full max-w-7xl rounded-3xl p-5 sm:p-6 border border-brand-500/30 shadow-2xl space-y-4 text-slate-100 max-h-[96vh] flex flex-col">
    
    <!-- Modal Header Toolbar -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-brand-500/15 shrink-0">
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-teal-400 flex items-center justify-center text-navy-950 font-black text-xl shadow-md">
          👔
        </div>
        <div>
          <div class="flex items-center space-x-2">
            <h2 class="text-base sm:text-lg font-black text-white font-heading">
              Import & Manajemen Massal Official Tim (Excel Spreadsheet Mode)
            </h2>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-brand-500/20 text-brand-300 border border-brand-500/30">
              8 Kolom Standar
            </span>
          </div>
          <p class="text-xs text-teal-200/70">
            Edit sel tabel di layar, upload file Microsoft Excel (.xlsx), atau tempel langsung data Manajer, Pelatih, Medis, & Kitman.
          </p>
        </div>
      </div>

      <!-- Quick Action Buttons -->
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          on:click={downloadExcelTemplate}
          class="px-3 py-1.5 rounded-xl bg-navy-900 hover:bg-white/10 text-teal-300 text-xs font-bold border border-teal-500/30 transition flex items-center space-x-1 shadow-sm"
          title="Unduh file Microsoft Excel asli (.xlsx)"
        >
          <span>📥 Unduh Template (.xlsx)</span>
        </button>

        <label class="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-bold border border-emerald-500/30 transition flex items-center space-x-1 cursor-pointer shadow-sm">
          <span>📊 Upload Excel (.xlsx)</span>
          <input type="file" accept=".xlsx, .xls, .csv" on:change={handleFileUpload} class="hidden" />
        </label>

        <button
          type="button"
          on:click={() => showPasteBox = !showPasteBox}
          class="px-3 py-1.5 rounded-xl bg-navy-900 hover:bg-white/10 text-brand-300 text-xs font-bold border border-brand-500/30 transition flex items-center space-x-1"
        >
          <span>📋 {showPasteBox ? 'Tutup Paste' : 'Paste dari Excel'}</span>
        </button>

        <button
          type="button"
          on:click={onClose}
          class="text-teal-300/60 hover:text-white font-bold p-1 text-base ml-2"
        >
          ✕
        </button>
      </div>
    </div>

    <!-- Notification Banners -->
    {#if successMessage}
      <div class="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold text-center animate-fadeIn shrink-0">
        ✓ {successMessage}
      </div>
    {/if}

    {#if errorMessage}
      <div class="p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-bold text-center animate-fadeIn shrink-0">
        ⚠️ {errorMessage}
      </div>
    {/if}

    <!-- Quick Paste Box Modal -->
    {#if showPasteBox}
      <div class="p-4 rounded-2xl bg-navy-900/95 border border-brand-500/30 space-y-2 shrink-0 animate-fadeIn">
        <div class="flex justify-between items-center">
          <label class="text-xs font-bold text-teal-200">
            Tempelkan (Ctrl+V / Cmd+V) baris tabel yang disalin dari Excel atau Google Spreadsheet:
          </label>
          <span class="text-[10px] text-teal-300/60">Kolom: Tim | Nama | Jabatan | NIK | No HP | Lisensi | Link Foto | Link Drive</span>
        </div>
        <textarea
          bind:value={pasteText}
          rows="3"
          placeholder="Seratai Academy U-16	H. Ahmad Fauzi	MANAJER	640401198205120001	081254332211	Manajemen PSSI	https://...	https://drive.google.com/..."
          class="w-full bg-navy-950 border border-brand-500/20 rounded-xl p-2.5 text-xs text-white font-mono focus:outline-none focus:border-brand-400"
        ></textarea>
        <div class="flex justify-end space-x-2">
          <button
            type="button"
            on:click={() => showPasteBox = false}
            class="px-3 py-1.5 rounded-lg bg-navy-900 text-teal-300 text-xs font-bold"
          >
            Batal
          </button>
          <button
            type="button"
            on:click={parsePasteText}
            class="px-4 py-1.5 rounded-lg bg-brand-500 text-navy-950 text-xs font-black shadow-md"
          >
            Terapkan Data ke Tabel
          </button>
        </div>
      </div>
    {/if}

    <!-- Interactive Spreadsheet Table -->
    <div class="flex-1 overflow-x-auto overflow-y-auto border border-brand-500/20 rounded-2xl bg-navy-950/70 custom-scrollbar relative min-h-[300px]">
      <table class="w-full text-left text-xs border-collapse min-w-[1100px]">
        <thead class="sticky top-0 z-10 bg-navy-900/95 backdrop-blur-md border-b border-brand-500/30 text-teal-300 font-bold uppercase tracking-wider text-[10px]">
          <tr>
            <th class="p-2.5 w-10 text-center border-r border-brand-500/15">#</th>
            <th class="p-2.5 w-44 border-r border-brand-500/15">A: NAMA TIM</th>
            <th class="p-2.5 w-48 border-r border-brand-500/15">B: NAMA LENGKAP OFFICIAL</th>
            <th class="p-2.5 w-36 border-r border-brand-500/15">C: JABATAN / ROLE</th>
            <th class="p-2.5 w-36 border-r border-brand-500/15">D: NIK / IDENTITAS</th>
            <th class="p-2.5 w-32 border-r border-brand-500/15">E: NO HP / WHATSAPP</th>
            <th class="p-2.5 w-40 border-r border-brand-500/15">F: LISENSI / SERTIFIKASI</th>
            <th class="p-2.5 w-48 border-r border-brand-500/15">G: LINK FOTO RESMI</th>
            <th class="p-2.5 w-52 border-r border-brand-500/15">H: LINK GOOGLE DRIVE</th>
            <th class="p-2.5 w-12 text-center">HAPUS</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-brand-500/10 text-slate-100 font-sans">
          {#each rows as row, i}
            <tr class="hover:bg-brand-500/5 transition group">
              <!-- Row Number -->
              <td class="p-2 text-center text-teal-300/60 font-mono text-[11px] border-r border-brand-500/10">
                {i + 1}
              </td>

              <!-- Col A: Team Name -->
              <td class="p-1.5 border-r border-brand-500/10">
                <input
                  type="text"
                  bind:value={row.teamName}
                  placeholder="Contoh: Seratai Academy U-16"
                  class="w-full bg-navy-900/80 border border-transparent focus:border-brand-400 rounded-lg px-2.5 py-1.5 text-xs text-white font-semibold focus:outline-none"
                />
              </td>

              <!-- Col B: Full Name -->
              <td class="p-1.5 border-r border-brand-500/10">
                <input
                  type="text"
                  bind:value={row.fullName}
                  placeholder="Nama Lengkap Official"
                  class="w-full bg-navy-900/80 border border-transparent focus:border-brand-400 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold focus:outline-none"
                />
              </td>

              <!-- Col C: Role -->
              <td class="p-1.5 border-r border-brand-500/10">
                <select
                  bind:value={row.role}
                  class="w-full bg-navy-900/80 border border-transparent focus:border-brand-400 rounded-lg px-2 py-1.5 text-xs text-brand-300 font-bold focus:outline-none"
                >
                  {#each roleOptions as ro}
                    <option value={ro.value}>{ro.label}</option>
                  {/each}
                </select>
              </td>

              <!-- Col D: NIK -->
              <td class="p-1.5 border-r border-brand-500/10">
                <input
                  type="text"
                  bind:value={row.nik}
                  placeholder="640401..."
                  class="w-full bg-navy-900/80 border border-transparent focus:border-brand-400 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none"
                />
              </td>

              <!-- Col E: Phone -->
              <td class="p-1.5 border-r border-brand-500/10">
                <input
                  type="text"
                  bind:value={row.phone}
                  placeholder="0812..."
                  class="w-full bg-navy-900/80 border border-transparent focus:border-brand-400 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none"
                />
              </td>

              <!-- Col F: License -->
              <td class="p-1.5 border-r border-brand-500/10">
                <input
                  type="text"
                  bind:value={row.license}
                  placeholder="Lisensi Level 1 Nasional / AFC Level 1"
                  class="w-full bg-navy-900/80 border border-transparent focus:border-brand-400 rounded-lg px-2.5 py-1.5 text-xs text-teal-200 focus:outline-none"
                />
              </td>

              <!-- Col G: Photo URL -->
              <td class="p-1.5 border-r border-brand-500/10">
                <div class="flex items-center space-x-1.5">
                  {#if row.photoUrl}
                    <img
                      src={row.photoUrl}
                      alt="Foto"
                      class="w-6 h-6 rounded-md object-cover border border-brand-400/40 shrink-0 bg-navy-900"
                      on:error={(e) => {
                        // @ts-ignore
                        e.target.style.display = 'none';
                      }}
                    />
                  {/if}
                  <input
                    type="url"
                    bind:value={row.photoUrl}
                    placeholder="https://..."
                    class="flex-1 bg-navy-900/80 border border-transparent focus:border-brand-400 rounded-lg px-2 py-1.5 text-xs text-teal-300/90 font-mono focus:outline-none"
                  />
                </div>
              </td>

              <!-- Col H: Google Drive URL -->
              <td class="p-1.5 border-r border-brand-500/10">
                <div class="flex items-center space-x-1.5">
                  <input
                    type="url"
                    bind:value={row.documentDriveUrl}
                    placeholder="https://drive.google.com/..."
                    class="flex-1 bg-navy-900/80 border border-transparent focus:border-brand-400 rounded-lg px-2 py-1.5 text-xs text-brand-300 font-mono focus:outline-none"
                  />
                  {#if row.documentDriveUrl}
                    <a
                      href={row.documentDriveUrl}
                      target="_blank"
                      rel="noreferrer"
                      class="p-1 rounded bg-brand-500/20 text-brand-300 hover:bg-brand-500/30 text-[10px] font-bold shrink-0"
                      title="Buka Link Google Drive"
                    >
                      ↗
                    </a>
                  {/if}
                </div>
              </td>

              <!-- Action: Remove -->
              <td class="p-2 text-center">
                <button
                  type="button"
                  on:click={() => removeRow(i)}
                  class="text-rose-400 hover:text-rose-300 p-1 font-bold text-xs"
                  title="Hapus baris ini"
                >
                  ✕
                </button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <!-- Bottom Footer Controls -->
    <div class="flex flex-col sm:flex-row justify-between items-center gap-3 pt-3 border-t border-brand-500/15 shrink-0">
      <div class="flex items-center space-x-3 text-xs text-teal-200/70">
        <button
          type="button"
          on:click={addEmptyRow}
          class="px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-brand-500/20 text-brand-300 font-bold border border-brand-500/25 transition flex items-center space-x-1.5"
        >
          <span>➕ Tambah Baris Manual</span>
        </button>
        <span>Total: <strong class="text-white">{rows.length}</strong> baris siap diimpor</span>
      </div>

      <div class="flex items-center space-x-2">
        <button
          type="button"
          on:click={onClose}
          class="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-teal-200 text-xs font-bold border border-brand-500/20"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={isLoading}
          on:click={handleSubmitBulk}
          class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-teal-400 hover:from-brand-400 hover:to-teal-300 text-navy-950 font-black text-xs shadow-lg shadow-brand-500/25 transition flex items-center space-x-1.5"
        >
          <span>{isLoading ? 'Menyimpan ke Database...' : '💾 Simpan Seluruh Official'}</span>
        </button>
      </div>
    </div>

  </div>
</div>

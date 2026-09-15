<script lang="ts">
  import * as XLSX from "xlsx";
  import { playersStore, teamsStore } from "../../stores/futsal";
  import { importPlayersBulkApi } from "../../api";
  import type { Player } from "../../types";

  export let onClose: () => void = () => {};

  interface ImportRow {
    teamName: string;
    fullName: string;
    nisnNik: string;
    birthPlace: string;
    birthDate: string;
    photoUrl: string;
    documentDriveUrl: string;
    position?: string;
    jerseyNumber?: number;
  }

  // Initial template rows with Paser teams + Foto + Google Drive screening link
  let rows: ImportRow[] = [
    { 
      teamName: $teamsStore[0]?.name || "Seratai Academy U-16", 
      fullName: "Fajar Pratama", 
      nisnNik: "0081234567", 
      birthPlace: "Paser", 
      birthDate: "2010-05-12", 
      photoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      documentDriveUrl: "https://drive.google.com/drive/folders/sample-fajar" 
    },
    { 
      teamName: $teamsStore[1]?.name || "Assalam FC U-16", 
      fullName: "Andi Saputra", 
      nisnNik: "0089876543", 
      birthPlace: "Paser", 
      birthDate: "2010-09-20", 
      photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      documentDriveUrl: "https://drive.google.com/drive/folders/sample-andi" 
    },
    { 
      teamName: $teamsStore[2]?.name || "Gajah Mada Academy U-16", 
      fullName: "Rian Hidayat", 
      nisnNik: "0083344556", 
      birthPlace: "Paser", 
      birthDate: "2010-11-08", 
      photoUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
      documentDriveUrl: "" 
    },
    { 
      teamName: $teamsStore[3]?.name || "Assalam FC Academy U-16", 
      fullName: "Dimas Anggara", 
      nisnNik: "0095566778", 
      birthPlace: "Paser", 
      birthDate: "2011-07-25", 
      photoUrl: "",
      documentDriveUrl: "" 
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
        nisnNik: "", 
        birthPlace: "Paser", 
        birthDate: "2010-01-01", 
        photoUrl: "",
        documentDriveUrl: "" 
      },
    ];
  }

  function removeRow(index: number) {
    rows = rows.filter((_, i) => i !== index);
  }

  // Download Genuine Microsoft Excel (.xlsx) file with Photo link and Google Drive link
  function downloadExcelTemplate() {
    const defaultTeam = $teamsStore[0]?.name || "Seratai Academy U-16";
    const data = [
      ["NAMA TIM", "NAMA PEMAIN", "NISN/NIK", "TEMPAT LAHIR", "TANGGAL LAHIR", "LINK FOTO (PAS FOTO / PROFIL ATLET)", "LINK GOOGLE DRIVE (BERKAS SCREENING)"],
      [defaultTeam, "Fajar Pratama", "0081234567", "Paser", "2010-05-12", "https://images.unsplash.com/photo-1534528741775-53994a69daeb", "https://drive.google.com/drive/folders/1aBcDeFgHiJkLmNoP"],
      [defaultTeam, "Andi Saputra", "0089876543", "Paser", "2010-09-20", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d", "https://drive.google.com/drive/folders/2bCdEfGhIjKlMnOpQ"],
      [defaultTeam, "Rian Hidayat", "0083344556", "Paser", "2010-11-08", "", "https://drive.google.com/drive/folders/3cDeFgHiJkLmNoPqR"],
    ];

    const ws = XLSX.utils.aoa_to_sheet(data);
    ws["!cols"] = [
      { wch: 28 }, // NAMA TIM
      { wch: 26 }, // NAMA PEMAIN
      { wch: 18 }, // NISN/NIK
      { wch: 18 }, // TEMPAT LAHIR
      { wch: 16 }, // TANGGAL LAHIR
      { wch: 45 }, // LINK FOTO
      { wch: 45 }, // LINK GOOGLE DRIVE
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Format Import Pemain");
    XLSX.writeFile(wb, "Template_Import_Pemain_AAFI.xlsx");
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

        const newRows: ImportRow[] = [];
        const isHeader = String(jsonData[0]?.[0] || "").toLowerCase().includes("tim") || 
                         String(jsonData[0]?.[1] || "").toLowerCase().includes("nama") ||
                         String(jsonData[0]?.[0] || "").toLowerCase().includes("nama");
        const startIndex = isHeader ? 1 : 0;

        for (let i = startIndex; i < jsonData.length; i++) {
          const row = jsonData[i];
          if (!row || row.length === 0) continue;

          const teamName = String(row[0] || "").trim();
          const fullName = String(row[1] || "").trim();
          if (!fullName && !teamName) continue;

          let rawDate = String(row[4] || "2010-01-01").trim();
          // Handle numeric Excel date serial if any
          if (!isNaN(Number(rawDate)) && Number(rawDate) > 30000) {
            const d = XLSX.SSF.parse_date_code(Number(rawDate));
            rawDate = `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
          } else if (rawDate.includes("/")) {
            const parts = rawDate.split("/");
            if (parts.length === 3) {
              rawDate = `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
            }
          }

          // If row has 7 columns, Col 5 is photo and Col 6 is drive url
          // If row has 6 columns and col 5 is drive, handle accordingly
          let photoUrl = "";
          let documentDriveUrl = "";
          const col5 = String(row[5] || "").trim();
          const col6 = String(row[6] || "").trim();

          if (col6) {
            photoUrl = col5;
            documentDriveUrl = col6;
          } else if (col5.includes("drive.google") || col5.includes("drive.")) {
            documentDriveUrl = col5;
          } else {
            photoUrl = col5;
          }

          newRows.push({
            teamName: teamName || ($teamsStore[0]?.name || "Seratai Academy U-16"),
            fullName: fullName || "Atlet Futsal",
            nisnNik: String(row[2] || "").trim(),
            birthPlace: String(row[3] || "Paser").trim(),
            birthDate: rawDate,
            photoUrl,
            documentDriveUrl,
          });
        }

        if (newRows.length > 0) {
          rows = newRows;
          errorMessage = "";
          successMessage = `Berhasil membaca ${newRows.length} baris data dari file Excel!`;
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
    const newRows: ImportRow[] = [];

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
        let rawDate = cols[4] || "2010-01-01";
        if (rawDate.includes("/")) {
          const parts = rawDate.split("/");
          if (parts.length === 3) {
            rawDate = `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
          }
        }

        let photoUrl = "";
        let documentDriveUrl = "";
        const col5 = cols[5] || "";
        const col6 = cols[6] || "";

        if (col6) {
          photoUrl = col5;
          documentDriveUrl = col6;
        } else if (col5.includes("drive.google") || col5.includes("drive.")) {
          documentDriveUrl = col5;
        } else {
          photoUrl = col5;
        }

        newRows.push({
          teamName: cols[0] || ($teamsStore[0]?.name || "Seratai Academy U-16"),
          fullName: cols[1] || "",
          nisnNik: cols[2] || "",
          birthPlace: cols[3] || "Paser",
          birthDate: rawDate,
          photoUrl,
          documentDriveUrl,
        });
      }
    }

    if (newRows.length > 0) {
      rows = newRows;
      errorMessage = "";
      showPasteBox = false;
      pasteText = "";
    } else {
      errorMessage = "Format data paste tidak sesuai.";
    }
  }

  import { deduplicatePlayersApi, fetchPlayers } from "../../api";

  async function handleImportSubmit() {
    const validRows = rows.filter(r => r.fullName.trim().length > 0);
    if (validRows.length === 0) {
      errorMessage = "Harap isi minimal 1 nama pemain pada tabel sebelum melakukan import.";
      return;
    }

    isLoading = true;
    errorMessage = "";
    successMessage = "";

    try {
      const res = await importPlayersBulkApi(validRows);
      if (res.success && res.data) {
        playersStore.set(res.data);
        successMessage = `🎉 ${res.message || `Berhasil memproses ${validRows.length} data pemain!`}`;
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        errorMessage = res.message || "Gagal mengimpor data pemain.";
      }
    } catch (err: any) {
      // Offline fallback: Upsert into store instead of blind append
      playersStore.update(list => {
        const existingMap = new Map(list.map(p => [(p.nisn && p.nisn.length > 3 ? p.nisn.trim() : (p.fullName.trim().toLowerCase() + "_" + p.teamId)), p]));
        
        validRows.forEach((r, idx) => {
          const key = (r.nisnNik && r.nisnNik.trim().length > 3) ? r.nisnNik.trim() : (r.fullName.trim().toLowerCase() + "_" + ($teamsStore[0]?.id || "team-1"));
          const existing = existingMap.get(key);
          if (existing) {
            existingMap.set(key, {
              ...existing,
              birthPlace: r.birthPlace || existing.birthPlace,
              birthDate: r.birthDate || existing.birthDate,
              photoUrl: r.photoUrl || existing.photoUrl,
              documentDriveUrl: r.documentDriveUrl || existing.documentDriveUrl,
            });
          } else {
            const newPlayer: Player = {
              id: "ply-imp-" + Date.now() + "-" + idx,
              teamId: $teamsStore[0]?.id || "team-1",
              teamName: r.teamName,
              fullName: r.fullName,
              nickname: r.fullName.split(" ")[0],
              nisn: r.nisnNik,
              birthPlace: r.birthPlace,
              birthDate: r.birthDate,
              jerseyNumber: (idx % 30) + 1,
              position: (["GK", "ANCHOR", "FLANK", "PIVOT"] as const)[idx % 4],
              photoUrl: r.photoUrl || `https://images.unsplash.com/photo-${1534528741775 + (idx % 500)}?w=150&auto=format&fit=crop&q=80`,
              documentDriveUrl: r.documentDriveUrl || undefined,
              verificationStatus: "APPROVED",
              verificationNotes: "Diimpor via Tabel Spreadsheet Data Atlet",
            };
            existingMap.set(key, newPlayer);
          }
        });

        return Array.from(existingMap.values());
      });
      successMessage = `🎉 Berhasil merevisi & memproses data pemain!`;
      setTimeout(() => {
        onClose();
      }, 1200);
    } finally {
      isLoading = false;
    }
  }

  async function handleDeduplicateData() {
    isLoading = true;
    errorMessage = "";
    try {
      const res = await deduplicatePlayersApi();
      const fresh = await fetchPlayers();
      if (fresh?.length) playersStore.set(fresh);
      successMessage = `🧹 ${res.message || 'Data duplikat berhasil dibersihkan!'}`;
    } catch (err: any) {
      // Local store deduplication
      playersStore.update(list => {
        const seen = new Set<string>();
        return list.filter(p => {
          const key = p.nisn && p.nisn.length > 3 ? p.nisn.trim() : (p.fullName.trim().toLowerCase() + "_" + p.teamId);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      });
      successMessage = "🧹 Berhasil membersihkan duplikat data lokal!";
    } finally {
      isLoading = false;
    }
  }
</script>

<div class="fixed inset-0 z-50 bg-navy-950/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 overflow-y-auto">
  <div class="glass-panel max-w-7xl w-full rounded-3xl p-5 sm:p-7 border border-brand-500/30 shadow-2xl space-y-4 text-slate-100 max-h-[96vh] flex flex-col">
    
    <!-- Modal Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-brand-500/15">
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-2xl bg-emerald-600 border border-emerald-400/40 flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-emerald-600/30">
          📊
        </div>
        <div>
          <h3 class="text-lg font-bold text-white font-heading flex items-center space-x-2">
            <span>Tabel Format Import Data Pemain (Excel / Spreadsheet)</span>
            <span class="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-bold uppercase">
              Format Standar Liga
            </span>
          </h3>
          <p class="text-xs text-teal-200/70">
            Ketik langsung di tabel di bawah, copy-paste dari Excel, atau upload file Excel (.xlsx / .csv).
          </p>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center space-x-2">
        <button 
          on:click={downloadExcelTemplate}
          class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-navy-950 font-black text-xs shadow-md transition flex items-center space-x-1.5"
          title="Unduh file Microsoft Excel (.xlsx) dengan kolom yang sudah siap diisi"
        >
          <span>📥 Unduh Template File Excel (.xlsx)</span>
        </button>
        <button 
          on:click={onClose} 
          class="w-8 h-8 rounded-xl bg-navy-900 hover:bg-rose-500/20 text-teal-300 hover:text-rose-300 flex items-center justify-center font-bold text-sm transition"
        >
          ✕
        </button>
      </div>
    </div>

    <!-- Friendly Instruction & File Toolbar -->
    <div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-navy-900/90 border border-brand-500/20">
      <div class="flex flex-wrap items-center gap-2">
        <!-- Upload Excel/CSV File -->
        <label class="px-3 py-1.5 rounded-xl bg-navy-950 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold text-xs cursor-pointer shadow-sm transition flex items-center space-x-1.5">
          <span>📂 Upload File Excel (.xlsx / .csv)</span>
          <input type="file" accept=".xlsx,.xls,.csv,.tsv,.txt" on:change={handleFileUpload} class="hidden" />
        </label>

        <!-- Toggle Copy-Paste -->
        <button 
          type="button" 
          on:click={() => showPasteBox = !showPasteBox} 
          class="px-3 py-1.5 rounded-xl bg-navy-950 hover:bg-brand-500/20 text-brand-300 font-bold text-xs border border-brand-500/30 transition flex items-center space-x-1.5"
        >
          <span>📋 {showPasteBox ? 'Tutup Kolom Paste' : 'Copy-Paste dari Excel / Sheets'}</span>
        </button>

        <!-- Add New Row Button -->
        <button 
          type="button" 
          on:click={addEmptyRow} 
          class="px-3 py-1.5 rounded-xl bg-navy-950 hover:bg-white/10 text-teal-200 font-semibold text-xs border border-brand-500/20 transition flex items-center space-x-1"
        >
          <span>➕ Tambah Baris</span>
        </button>
      </div>

      <div class="text-xs font-semibold text-teal-300 flex items-center space-x-3">
        <span>Total Atlet: <strong class="text-white font-mono">{rows.length} Baris</strong></span>
        <span class="text-teal-400/30">•</span>
        <span>Siap Disimpan: <strong class="text-brand-300 font-mono">{rows.filter(r => r.fullName.trim()).length}</strong></span>
      </div>
    </div>

    <!-- Paste Box Modal/Area -->
    {#if showPasteBox}
      <div class="p-3.5 rounded-2xl bg-navy-900 border border-brand-400/40 space-y-2">
        <div class="flex justify-between items-center text-xs">
          <label class="font-bold text-teal-200">
            Tempelkan (Paste) data dari Excel / Google Sheets di bawah ini:
          </label>
          <span class="text-teal-300/60 text-[11px]">Sistem akan memisahkan baris & kolom otomatis</span>
        </div>
        <textarea 
          bind:value={pasteText}
          rows="3" 
          placeholder="Seratai Academy U-16&#9;Fajar Pratama&#9;0081234567&#9;Paser&#9;2010-05-12&#9;https://...&#9;https://drive.google.com/..."
          class="w-full bg-navy-950 border border-brand-500/30 rounded-xl p-2.5 text-xs text-teal-100 font-mono focus:outline-none focus:border-brand-400 custom-scrollbar"
        ></textarea>
        <div class="flex justify-end space-x-2">
          <button 
            type="button" 
            on:click={() => showPasteBox = false} 
            class="px-3 py-1 rounded-xl text-xs text-teal-300/70 hover:text-white"
          >
            Batal
          </button>
          <button 
            type="button" 
            on:click={parsePasteText} 
            class="px-4 py-1.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-navy-950 font-black text-xs shadow-md transition"
          >
            Terapkan ke Tabel ➔
          </button>
        </div>
      </div>
    {/if}

    <!-- Notification Alerts -->
    {#if errorMessage}
      <div class="p-2.5 rounded-2xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-semibold">
        ⚠️ {errorMessage}
      </div>
    {/if}

    {#if successMessage}
      <div class="p-2.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-semibold">
        {successMessage}
      </div>
    {/if}

    <!-- Spreadsheet Visual Container (Designed Exactly like Excel / Google Sheets Screenshot) -->
    <div class="flex-1 overflow-x-auto overflow-y-auto border-2 border-slate-700/80 rounded-2xl bg-white shadow-2xl custom-scrollbar min-h-[300px]">
      
      <!-- Excel / Google Sheets Grid -->
      <table class="w-full text-left text-xs border-collapse font-sans">
        
        <!-- Alphabet Column Headers (A, B, C, D, E, F, G) -->
        <thead class="bg-slate-100 text-slate-700 select-none sticky top-0 z-20 border-b-2 border-slate-400">
          <tr class="text-center font-bold text-[11px] bg-slate-200">
            <th class="w-10 py-1.5 border-r border-b border-slate-400 bg-slate-300/80 text-slate-800">#</th>
            <th class="py-1.5 px-3 border-r border-b border-slate-400 text-slate-800 tracking-wider">A</th>
            <th class="py-1.5 px-3 border-r border-b border-slate-400 text-slate-800 tracking-wider">B</th>
            <th class="py-1.5 px-3 border-r border-b border-slate-400 text-slate-800 tracking-wider">C</th>
            <th class="py-1.5 px-3 border-r border-b border-slate-400 text-slate-800 tracking-wider">D</th>
            <th class="py-1.5 px-3 border-r border-b border-slate-400 text-slate-800 tracking-wider">E</th>
            <th class="py-1.5 px-3 border-r border-b border-slate-400 text-slate-800 tracking-wider">F</th>
            <th class="py-1.5 px-3 border-r border-b border-slate-400 text-slate-800 tracking-wider">G</th>
            <th class="w-12 py-1.5 border-b border-slate-400 bg-slate-300/80 text-slate-600 text-[10px]">HAPUS</th>
          </tr>

          <!-- Field Name Headers with bold black text & borders matching Image 2 -->
          <tr class="text-black font-black text-xs uppercase bg-white">
            <th class="py-2.5 px-2 text-center border-r-2 border-b-2 border-slate-900 bg-slate-100 font-mono text-slate-700">
              1
            </th>
            <th class="py-2.5 px-3 border-r-2 border-b-2 border-slate-900 text-center min-w-[170px]">
              NAMA TIM
            </th>
            <th class="py-2.5 px-3 border-r-2 border-b-2 border-slate-900 text-center min-w-[180px]">
              NAMA PEMAIN
            </th>
            <th class="py-2.5 px-3 border-r-2 border-b-2 border-slate-900 text-center min-w-[120px]">
              NISN/NIK
            </th>
            <th class="py-2.5 px-3 border-r-2 border-b-2 border-slate-900 text-center min-w-[120px]">
              TEMPAT LAHIR
            </th>
            <th class="py-2.5 px-3 border-r-2 border-b-2 border-slate-900 text-center min-w-[130px]">
              TANGGAL LAHIR
            </th>
            <th class="py-2.5 px-3 border-r-2 border-b-2 border-slate-900 text-center min-w-[200px] text-amber-900">
              LINK FOTO (PAS FOTO ATLET)
            </th>
            <th class="py-2.5 px-3 border-r-2 border-b-2 border-slate-900 text-center min-w-[220px] text-teal-900">
              LINK GOOGLE DRIVE (SCREENING)
            </th>
            <th class="py-2.5 px-2 text-center border-b-2 border-slate-900 bg-slate-100">
              —
            </th>
          </tr>
        </thead>

        <!-- Data Rows with crisp grid lines matching Image 2 -->
        <tbody class="text-slate-900 bg-white divide-y-2 divide-slate-800">
          {#each rows as row, index}
            <tr class="hover:bg-teal-50/80 transition group border-b-2 border-slate-900">
              
              <!-- Row Number (2, 3, 4, 5...) -->
              <td class="py-1 px-2 text-center font-bold text-slate-600 bg-slate-100 border-r-2 border-slate-900 select-none font-mono text-xs">
                {index + 2}
              </td>

              <!-- Col A: NAMA TIM -->
              <td class="p-0 border-r-2 border-slate-900">
                <input 
                  type="text" 
                  bind:value={row.teamName} 
                  placeholder="Nama Tim..."
                  class="w-full bg-transparent px-3 py-2 text-slate-900 font-semibold focus:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </td>

              <!-- Col B: NAMA PEMAIN -->
              <td class="p-0 border-r-2 border-slate-900">
                <input 
                  type="text" 
                  bind:value={row.fullName} 
                  placeholder="Nama Lengkap Atlet *"
                  class="w-full bg-transparent px-3 py-2 text-slate-950 font-bold focus:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-slate-300"
                />
              </td>

              <!-- Col C: NISN/NIK -->
              <td class="p-0 border-r-2 border-slate-900">
                <input 
                  type="text" 
                  bind:value={row.nisnNik} 
                  placeholder="0081234567"
                  class="w-full bg-transparent px-3 py-2 text-slate-800 font-mono font-semibold focus:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </td>

              <!-- Col D: TEMPAT LAHIR -->
              <td class="p-0 border-r-2 border-slate-900">
                <input 
                  type="text" 
                  bind:value={row.birthPlace} 
                  placeholder="Paser / Tanah Grogot"
                  class="w-full bg-transparent px-3 py-2 text-slate-800 focus:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </td>

              <!-- Col E: TANGGAL LAHIR -->
              <td class="p-0 border-r-2 border-slate-900">
                <input 
                  type="date" 
                  bind:value={row.birthDate} 
                  class="w-full bg-transparent px-3 py-2 text-slate-900 font-medium focus:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </td>

              <!-- Col F: LINK FOTO -->
              <td class="p-0 border-r-2 border-slate-900">
                <input 
                  type="url" 
                  bind:value={row.photoUrl} 
                  placeholder="Link foto/pas foto..."
                  class="w-full bg-transparent px-3 py-2 text-amber-900 font-mono text-xs focus:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-slate-300"
                />
              </td>

              <!-- Col G: LINK GOOGLE DRIVE -->
              <td class="p-0 border-r-2 border-slate-900">
                <input 
                  type="url" 
                  bind:value={row.documentDriveUrl} 
                  placeholder="https://drive.google.com/..."
                  class="w-full bg-transparent px-3 py-2 text-teal-800 font-mono text-xs focus:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-teal-600 placeholder:text-slate-300"
                />
              </td>

              <!-- Action: Remove Row -->
              <td class="py-1 px-1 text-center bg-slate-50">
                <button 
                  type="button"
                  on:click={() => removeRow(index)}
                  class="w-7 h-7 rounded-lg text-rose-600 hover:bg-rose-100 hover:text-rose-800 transition text-xs font-bold"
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

    <!-- Modal Footer Controls -->
    <div class="flex flex-col sm:flex-row justify-between items-center gap-3 pt-3 border-t border-brand-500/15">
      <div class="flex flex-wrap items-center gap-2 text-xs text-teal-200/80">
        <span class="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-400/30 text-[10px]">
          ✨ Smart Upsert Aktif
        </span>
        <span class="text-[11px]">
          Data dengan NISN atau Nama yang sama akan otomatis <strong>direvisi/diperbarui</strong> (bukan diduplikasi).
        </span>
      </div>

      <div class="flex items-center space-x-2.5">
        <button 
          type="button" 
          on:click={handleDeduplicateData}
          disabled={isLoading}
          class="px-3 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 font-bold text-xs transition border border-purple-400/30 flex items-center space-x-1"
          title="Scan & bersihkan data duplikat yang ada di database"
        >
          <span>🧹 Bersihkan Duplikat</span>
        </button>

        <button 
          type="button" 
          on:click={onClose}
          class="px-4 py-2.5 rounded-xl bg-navy-900 text-teal-200/70 hover:text-white text-xs font-bold transition border border-brand-500/20"
        >
          Batal
        </button>

        <button 
          type="button" 
          on:click={handleImportSubmit}
          disabled={isLoading || rows.filter(r => r.fullName.trim()).length === 0}
          class="px-6 py-2.5 rounded-xl font-black text-xs transition shadow-lg flex items-center space-x-2 {isLoading || rows.filter(r => r.fullName.trim()).length === 0 ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-50' : 'bg-gradient-to-r from-emerald-500 via-teal-500 to-brand-400 hover:from-emerald-400 hover:to-brand-300 text-navy-950 shadow-emerald-500/25'}"
        >
          {#if isLoading}
            <span class="animate-spin">⏳</span>
            <span>Memproses & Merevisi...</span>
          {:else}
            <span>🚀 Simpan & Revisi ({rows.filter(r => r.fullName.trim()).length} Atlet)</span>
          {/if}
        </button>
      </div>
    </div>

  </div>
</div>

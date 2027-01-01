# 📚 Dokumentasi Sistem & Manual Operasional
## Platform AAFI Nasional Futsal League & Admin Management System

Dokumentasi komprehensif arsitektur teknis, panduan operasional per modul, struktur database relasional, API endpoint reference, dan panduan deployment untuk sistem manajemen liga futsal **AAFI Nasional**.

---

## 📑 Daftar Isi
1. [Ringkasan Eksekutif & Arsitektur Sistem](#1-ringkasan-eksekutif--arsitektur-sistem)
2. [Teknologi Stack & Dependensi](#2-teknologi-stack--dependensi)
3. [Struktur Direktori Monorepo](#3-struktur-direktori-monorepo)
4. [Skema Database & Relasi (SQLite + Drizzle ORM)](#4-skema-database--relasi)
5. [Dokumentasi API Endpoints (ElysiaJS + Swagger)](#5-dokumentasi-api-endpoints)
6. [Panduan Modul Frontend & Fitur Pengguna](#6-panduan-modul-frontend--fitur-pengguna)
   - 6.1 [Portal Publik & Penggemar](#61-portal-publik--penggemar)
   - 6.2 [Portal Manajer Tim (`/manager`)](#62-portal-manajer-tim-manager)
   - 6.3 [Panel Admin & Match Operator (`/admin`)](#63-panel-admin--match-operator-admin)
7. [Fitur-Fitur Khusus Futsal](#7-fitur-fitur-khusus-futsal)
8. [Panduan Instalasi, Menjalankan & Deployment](#8-panduan-instalasi-menjalankan--deployment)

---

## 1. Ringkasan Eksekutif & Arsitektur Sistem
Platform **AAFI Nasional** dirancang untuk mendigitalisasi seluruh ekosistem kompetisi futsal usia dini dan pembinaan akademi di Indonesia. Sistem ini mengintegrasikan tiga pilar utama:
- **Pilar Publik**: Wadah informasi jadwal, klasemen, bagan turnamen sistem gugur, e-ticket, dan pencarian profil atlet.
- **Pilar Manajer Akademi**: Portal mandiri klub untuk mendaftarkan pemain, mengunggah berkas legalitas (NISN/Akte/KK), dan mengajukan mutasi atlet antar klub.
- **Pilar Match Operator & Wasit**: Konsol pertandingan real-time dengan timer 2x20 menit, efek suara sirine buzzer, pencatat pelanggaran akumulasi tim (aturan 5-foul & second penalty 10m), screening QR wasit di lapangan, serta pencetakan lembar Daftar Susunan Pemain (DSP) standar A4.

---

## 2. Teknologi Stack & Dependensi

| Layer | Teknologi | Versi / Keterangan |
| :--- | :--- | :--- |
| **Language** | TypeScript | v5.4+ (Type-safe end-to-end) |
| **Frontend Framework** | SvelteKit / Svelte 4 | SSR & SPA super cepat tanpa Virtual DOM overhead |
| **Styling & Design System** | Tailwind CSS + Vanilla CSS Tokens | Dark Navy theme, Teal/Ocean Breeze accents, AAFI Gold |
| **Backend Runtime** | Bun | Runtime JS/TS berkecepatan tinggi dengan bundler bawaan |
| **Backend Framework** | ElysiaJS | Framework REST API ultra-cepat dengan validasi skema statis |
| **Database & ORM** | SQLite + Drizzle ORM | Query builder type-safe & migrasi skema |
| **Dokumentasi API** | OpenAPI / Swagger | Interactive endpoint explorer di `/swagger` |
| **Real-time Live Stream** | Server-Sent Events (SSE) | Event broadcaster seketika ke portal publik |
| **Audio Synthesizer** | Web Audio API | Sirine buzzer arena futsal (Sawtooth wave 220Hz $\rightarrow$ 160Hz) |

---

## 3. Struktur Direktori Monorepo

```
Futsal Dev/
├── package.json                    # Workspace monorepo config
├── dev.sqlite                      # Local SQLite database
├── apps/
│   ├── api/                        # Backend Elysia Service
│   │   ├── src/
│   │   │   ├── index.ts            # Entry point API & Swagger config
│   │   │   ├── db/
│   │   │   │   ├── schema.ts       # 11 Tabel Relasional Drizzle
│   │   │   │   ├── index.ts        # Database client connector
│   │   │   │   └── seed.ts         # Seeding dataset turnamen lengkap
│   │   │   └── routes/
│   │   │       ├── auth.ts         # Login & registrasi manajer
│   │   │       ├── academies.ts    # CRUD data akademi & klub
│   │   │       ├── competitions.ts # Liga & turnamen
│   │   │       ├── matches.ts      # Jadwal, skor & SSE live stream
│   │   │       ├── players.ts      # Data pemain & verifikasi dokumen
│   │   │       ├── standings.ts    # Kalkulasi klasemen otomatis
│   │   │       ├── disciplinary.ts # Rekap kartu kuning/merah & bans
│   │   │       ├── officers.ts     # Data wasit & match commissioner
│   │   │       ├── articles.ts     # CMS Berita & regulasi
│   │   │       └── uploads.ts      # Handler upload berkas identitas
│   │
│   └── web/                        # Frontend SvelteKit Application
│       ├── src/
│       │   ├── app.html
│       │   ├── app.css             # Glass-panel tokens & design styling
│       │   ├── lib/
│       │   │   ├── types.ts        # TypeScript interfaces
│       │   │   ├── mock-data.ts    # Fallback dataset
│       │   │   ├── stores/         # Svelte Stores (auth & futsal data)
│       │   │   └── components/     # UI & Business Components
│       │   │       ├── Navbar.svelte
│       │   │       ├── Footer.svelte
│       │   │       ├── ScoreBoard.svelte          (Live ticker & emoji reaction)
│       │   │       ├── StandingsTable.svelte      (Klasemen + Fairplay scoring)
│       │   │       ├── TournamentBracket.svelte   (Knockout tree)
│       │   │       ├── GroupDrawSimulator.svelte  (Undian grup TM)
│       │   │       ├── PlayerComparisonModal.svelte (Talent scouting tool)
│       │   │       ├── TicketModal.svelte         (E-Ticket QR gate pass)
│       │   │       ├── GlobalSearchModal.svelte   (Spotlight Cmd+K search)
│       │   │       ├── NotificationModal.svelte   (WhatsApp simulator)
│       │   │       └── admin/                     (Match Manager, QR Scanner, KTA)
│       │   └── routes/             # SvelteKit Pages (20 Halaman Aktif)
│       │       ├── +layout.svelte  (SSE Listener & Live Toast Banner)
│       │       ├── +page.svelte    (Portal Publik AAFI)
│       │       ├── jadwal/         (Jadwal Laga & Tiket)
│       │       ├── klasemen/       (Klasemen & Fairplay)
│       │       ├── turnamen/       (Bagan Sistem Gugur & Undian)
│       │       ├── pemain/         (Database Pemain & Scout Compare)
│       │       ├── akademi/        (Direktori Klub)
│       │       ├── berita/         (Pusat Informasi & Regulasi)
│       │       ├── video/          (Galeri Video & Highlights)
│       │       ├── pendaftaran/    (Registrasi Klub Baru)
│       │       ├── register/       (Registrasi Akun Manajer)
│       │       ├── login/          (Login Multi-role)
│       │       ├── manager/        (Portal Manajer & Mutasi Atlet)
│       │       └── admin/          (Dashboard, Pertandingan, Pemain, Akademi, Disiplin, Officers, Reports, Database)
```

---

## 4. Skema Database & Relasi

Sistem menggunakan **18 tabel utama** yang didefinisikan secara type-safe di `apps/api/src/db/schema.ts`:

1. **`users`**: Data akun pengguna, password hash (`Bun.password`), `phone`, `status`, dan role kanonik (`SUPERADMIN`, `ORGANIZER_ADMIN`, `OPERATOR`, `ACADEMY_ADMIN`).
2. **`organizers`**: Data Event Organizer (EO) & penyelenggara turnamen (Multi-EO).
3. **`academies`**: Data legalitas klub/akademi, kontak owner, kota, logo, dan status verifikasi asosiasi.
4. **`teams`**: Kategori usia tim dalam akademi (`U10`, `U12`, `U14`, `U16`, `U18`, `SENIOR`) dan nama pelatih kepala berlisensi.
5. **`players`**: Profil atlet, tanggal lahir, nomor punggung, posisi (`GK`, `ANCHOR`, `FLANK`, `PIVOT`), URL berkas dokumen (Akte, KK, NISN), dan status verifikasi (`PENDING`, `APPROVED`, `REJECTED`).
6. **`competitions`**: Format liga/piala (`LEAGUE_SINGLE_ROUND`, `GROUP_KNOCKOUT`, dll.), musim, kepemilikan `organizer_id`, dan status kompetisi.
7. **`competition_members`**: Delegasi hak akses panitia per turnamen (`ORGANIZER_ADMIN`, `MATCH_OPERATOR`, `REFEREE`, `VIEWER`) dengan opsi `expires_at`.
8. **`matches`**: Jadwal pertandingan, venue, grup, pekan, skor kandang/tandang, status (`SCHEDULED`, `LIVE`, `FT`), DSP tim A/B, dan menit berjalan.
9. **`match_events`**: Pencatat detail gol, kartu kuning, kartu merah, dan gol bunuh diri beserta menit terjadinya.
10. **`standings`**: Tabel klasemen liga terhitung otomatis per `(competition_id, team_id)`.
11. **`articles`**: CMS Berita, pengumuman, dan materi edukasi futsal.
12. **`officers`**: Data perangkat pertandingan (Wasit 1, Wasit 2, Match Commissioner, Referee Assessor, Media Officer) dan nomor lisensi resmi.
13. **`disciplinary_actions`**: Rekap sanksi akumulasi kartu dan status larangan bertanding (*Bans*).
14. **`age_categories`**: Master data kategori usia dinamis & batas tahun kelahiran.
15. **`coach_licenses`**: Master data lisensi kepelatihan futsal (Nasional / AFC).
16. **`team_officials`**: Data official & staf tim (Manajer, Pelatih, Medis, Kitman).
17. **`venues`**: Database venue lapangan, dimensi, permukaan, dan daftar lapangan.
18. **`player_transfers`**: Pengajuan dan riwayat persetujuan mutasi atlet antar akademi.

> **Akun Super Admin default (seed awal):** `admin@paserfutsal.dev` (kata sandi dari env `SUPERADMIN_PASSWORD`, default lokal `AdminPaser2026!`). Semua route mutasi API wajib menyertakan header `Authorization: Bearer <JWT>`.

---

## 5. Dokumentasi API Endpoints

Semua endpoint backend diawali dengan prefix `/api` dan dapat diuji secara interaktif melalui **Swagger UI** di `http://localhost:3001/swagger`.

### Ringkasan Endpoint Utama:
- `GET /` : Health check status backend API.
- `GET /swagger` : Interactive OpenAPI Swagger documentation.
- `POST /api/auth/login` : Autentikasi akun dan penerbitan token sesi.
- `POST /api/auth/register` : Registrasi mandiri manajer akademi.
- `GET /api/academies` : Mengambil daftar seluruh akademi terdaftar.
- `POST /api/academies` : Mendaftarkan akademi baru ke sistem.
- `GET /api/matches` : Mengambil seluruh jadwal dan skor pertandingan.
- `PATCH /api/matches/:id/score` : Memperbarui skor pertandingan secara real-time.
- `POST /api/matches/:id/events` : Menambahkan event gol atau kartu pelanggaran.
- `GET /api/matches/live-stream` : **Server-Sent Events (SSE)** stream untuk live updates.
- `GET /api/players` : Mengambil database atlet beserta status verifikasi berkas.
- `POST /api/players` : Mendaftarkan atlet baru oleh manajer.
- `PATCH /api/players/:id/verify` : Approval/rejection berkas atlet oleh admin sekretariat.
- `GET /api/standings` : Mengambil klasemen liga terupdate.
- `GET /api/disciplinary` : Mengambil data rekapitulasi kartu dan sanksi skorsing.
- `POST /api/disciplinary` : Menambahkan catatan kartu pelanggaran resmi.
- `GET /api/officers` : Mengambil data wasit dan pengawas pertandingan berlisensi.
- `POST /api/officers` : Mendaftarkan perangkat pertandingan baru.

---

## 6. Panduan Modul Frontend & Fitur Pengguna

### 6.1 Portal Publik & Penggemar
- **Spotlight Search (`⌘K` / `Ctrl+K`)**: Tekan tombol cari di Navbar atau shortcut keyboard untuk mencari pemain via NISN/Nama, klub, jadwal, atau artikel.
- **Match Center & Reaction Bar**: Pantau skor pertandingan yang sedang berlangsung dan berikan reaksi emoji penonton (🔥, 👏, ⚽).
- **Klasemen & Fairplay**: Tampilan klasemen grup standar dan toggle tabel **Poin Fairplay** (-1 kartu kuning, -3 kartu merah).
- **Bagan Turnamen (`/turnamen`)**: Visualisasi bagan sistem gugur (*Knockout Bracket*) dan tombol simulator **Undian Grup Otomatis (TM)**.
- **Database Pemain & Scouting (`/pemain`)**: Pencarian atlet, cetak KTA Digital QR, radar skill, dan perbandingan atlet berdampingan (*Head-to-Head Scout Compare*).
- **Jadwal & E-Ticket (`/jadwal`)**: Jadwal pertandingan mendatang dengan tombol cetak **E-Ticket QR Gate Pass**.

### 6.2 Portal Manajer Tim (`/manager`)
- **Manajemen Skuad**: Melihat daftar pemain resmi yang terdaftar di kategori U-16.
- **Pendaftaran Atlet Baru**: Formulir input biodata atlet dan upload scan Akte Kelahiran / Kartu Keluarga / NISN Kemdikbud.
- **Pengajuan Mutasi Atlet**: Modal pengajuan mutasi resmi antar akademi lengkap dengan upload surat pelepasan klub asal.
- **KTA Digital**: Akses cetak kartu tanda anggota digital atlet yang telah disahkan (*APPROVED*).

### 6.3 Panel Admin & Match Operator (`/admin`)
- **Live Match Operator (`/admin/pertandingan`)**:
  - Timer futsal resmi 2x20 menit dengan kontrol Play/Pause, Reset, +1m, -1m, dan selector babak.
  - Tombol sirine audio *Buzzer Horn* Web Audio API.
  - Indikator **Accumulated Fouls (5-Foul Rule)** dengan peringatan otomatis *Second Penalty 10m*.
  - **2D Tactical Pitch**: Plotting titik tembakan dan gol langsung di visual lapangan futsal.
- **Verifikasi Atlet & Scan QR (`/admin/pemain`)**:
  - Validasi berkas dokumen asli (Akte/KK/NISN).
  - Modal **Scan QR Wasit** untuk screening cepat keaslian data atlet di meja pengawas sebelum kick-off.
- **Manajemen Akademi (`/admin/akademi`)**: Tambah akademi baru dan verifikasi keanggotaan klub.
- **Disiplin & Sanksi (`/admin/disiplin`)**: Rekapitulasi kartu kuning/merah dan status suspensi otomatis.
- **Perangkat Pertandingan (`/admin/officers`)**: Penugasan Wasit 1, Wasit 2, Match Comm, dan Referee Assessor.
- **Pusat Laporan (`/admin/reports`)**: Ekspor Excel (CSV) dan cetak dokumen resmi format A4 (Daftar Susunan Pemain / DSP, Laporan Pemain, Laporan Klub) dengan kop surat dan kolom tanda tangan.
- **Database Backup & Recovery (`/admin/database`)**: Unduh full JSON relational snapshot dan simulasi pemulihan dataset turnamen.

---

## 7. Fitur-Fitur Khusus Futsal

1. **Regulasi 5 Pelanggaran Akumulasi (Accumulated Fouls)**:
   - Sesuai Futsal Laws of the Game, setiap tim dibatasi maksimal 5 pelanggaran per babak. Pelanggaran ke-6 menghasilkan tendangan penalti kedua (titik 10 meter) tanpa pagar betis.
2. **Timer Futsal 2 x 20 Menit & Sirine Lapangan**:
   - Penghitung waktu mundur bersih/kotor dengan sirine sintetis frekuensi 220Hz untuk tanda timeout dan akhir babak.
3. **Poin Kedisiplinan Fairplay**:
   - Digunakan sebagai kriteria *tie-breaker* resmi jika dua tim memiliki poin, selisih gol, dan jumlah gol memasukkan yang sama.
4. **KTA Digital & QR Code Screening**:
   - Mencegah pencurian umur (*age fraud*) dan manipulasi identitas atlet usia dini.

---

## 8. Panduan Instalasi, Menjalankan & Deployment

### Persyaratan Sistem:
- **Bun Runtime** (v1.1.0 atau lebih baru) $\rightarrow$ [bun.sh](https://bun.sh)
- Browser modern (Chrome, Edge, Safari, Firefox)

### Langkah Menjalankan Secara Lokal:
1. **Clone repository dan pasang dependensi:**
   ```bash
   bun install
   ```

2. **Seeding database awal (SQLite):**
   ```bash
   cd apps/api && bun run src/db/seed.ts && cd ../..
   ```

3. **Jalankan Backend API Server:**
   ```bash
   bun run dev:api
   # Server API aktif di http://localhost:3001
   # Dokumentasi Swagger di http://localhost:3001/swagger
   ```

4. **Jalankan Frontend SvelteKit:**
   ```bash
   bun run dev:web
   # Portal Web aktif di http://localhost:3000
   ```

5. **Build untuk Produksi:**
   ```bash
   bun run build
   ```

# ⚽ AAFI Nasional Futsal League Platform & Admin Panel

Platform digital komprehensif untuk manajemen liga futsal nasional, direktori akademi, verifikasi usia pemain (screening NISN/KK/Akte), pencatatan *live match score sheet*, bagan turnamen sistem gugur, dan portal manajer klub berbasis teknologi modern terinspirasi dari standar [AAFI Nasional](https://aafinasional.org/).

---

## 🛠️ Arsitektur & Teknologi Stack

| Layer | Teknologi | Peran & Keterangan |
| :--- | :--- | :--- |
| **Language** | **TypeScript** | *Full-stack end-to-end type safety* |
| **Frontend** | **SvelteKit / Svelte 4** | Antarmuka ultra cepat tanpa *Virtual DOM overhead*, SSR & SPA |
| **Styling** | **Tailwind CSS** + **Modern CSS Tokens** | Desain mewah (*Dark Navy* & *Ocean Breeze / AAFI Gold*) |
| **Backend Runtime** | **Bun** | Runtime JavaScript/TypeScript berkecepatan tinggi & *all-in-one tooling* |
| **API Framework** | **ElysiaJS** | Framework REST API berkecepatan tinggi dengan validasi skema statis |
| **Database & ORM** | **Drizzle ORM** + **SQLite / PostgreSQL** | Type-safe query builder, migrasi skema database |
| **Dokumentasi API**| **OpenAPI / Swagger** | Endpoint explorer interaktif di `/swagger` |
| **Real-time Live** | **Server-Sent Events (SSE)** | Live feed notifikasi gol & skor langsung ke portal publik |
| **Audio Synthesizer**| **Web Audio API** | Sirine *Buzzer Horn* futsal sintetis (Sawtooth 220Hz) |

---

## 🌟 Fitur Utama Platform

### 1. 🌐 Portal Publik & Penggemar
- **Match Center & Live Scoreboard**: Skor langsung dengan tombol **Live Emoji Reaction** (🔥, 👏, ⚽).
- **Klasemen & Poin Fairplay**: Tabel klasemen otomatis dengan perhitungan **Poin Fairplay** (-1 kuning, -3 merah).
- **Jadwal & E-Ticket Digital**: Cetak dan unduh **E-Ticket QR Gate Pass** resmi untuk penonton laga.
- **Bagan Turnamen & Undian**: Visualisasi **Bagan Sistem Gugur (Knockout Tree)** dan simulator **Undian Grup Otomatis (TM)**.
- **Database Pemain & Talent Scouting**: Filter posisi, KTA Digital, radar skill, dan komparasi atlet **Head-to-Head Scout Compare**.
- **Spotlight Global Search (`⌘K` / `Ctrl+K`)**: Pencarian instan untuk pemain, akademi, jadwal, dan regulasi berita.

### 2. 🏫 Portal Manajer Akademi (`/manager`)
- Pengelolaan skuad atlet, pendaftaran pemain baru, dan unggah berkas legalitas (Akte/KK/NISN).
- **Modul Mutasi Atlet**: Pengajuan surat pelepasan dan mutasi resmi antar klub anggota AAFI.
- **KTA Digital**: Akses cetak kartu tanda anggota digital atlet yang telah diverifikasi (*APPROVED*).

### 3. 🛠️ Panel Admin & Match Operator (`/admin`)
- **Live Match Sheet, Match Clock & Buzzer**: Timer futsal 2x20 menit, efek suara sirine *Buzzer Horn*, dan rekap gol/kartu.
- **2D Tactical Pitch & Foul Counter**: Indikator akumulasi pelanggaran tim (1-5) dengan peringatan *Second Penalty 10m* serta plot tembakan di lapangan 2D.
- **Verifikasi Atlet & Scan QR Wasit**: Screening identitas atlet di meja wasit sebelum kickoff.
- **Manajemen Disiplin & Suspensi**: Rekap kartu dan otomatisasi sanksi larangan bertanding.
- **Perangkat Pertandingan**: Penugasan Wasit 1, Wasit 2, Match Comm, Assessor, dan Media Officer.
- **Direktori Akademi**: Pendaftaran dan verifikasi status keanggotaan klub baru.
- **Pusat Laporan (A4 PDF & CSV)**: Lembar Daftar Susunan Pemain (DSP) resmi dengan kop surat AAFI & kolom tanda tangan pengawas.
- **Database Backup & Recovery**: Snapshot cadangan database relasional JSON & pemulihan data.

---

## 📂 Struktur Direktori Monorepo

```
Futsal Dev/
├── package.json               # Root monorepo workspace configuration
├── dev.sqlite                 # Database SQLite lokal
├── DOKUMENTASI_SISTEM.md      # Manual teknis & operasional lengkap
├── apps/
│   ├── api/                   # Backend Service (ElysiaJS + Drizzle ORM)
│   │   ├── src/
│   │   │   ├── index.ts       # Entrypoint Elysia Server & Swagger
│   │   │   ├── middleware/
│   │   │   │   └── auth.ts      # JWT auth guard, role check & upload path helper
│   │   │   ├── db/
│   │   │   │   ├── schema.ts  # Database Schema (18 Tabel Relasional: Multi-EO, Transfers, dll.)
│   │   │   │   ├── index.ts   # Database client connector (DATABASE_URL / DATA_DIR)
│   │   │   │   └── seed.ts    # Seeding aman (--if-empty) dengan Bun.password hashing
│   │   │   └── routes/
│   │   │       ├── auth.ts
│   │   │       ├── users.ts         # CRUD pengguna RBAC (Superadmin)
│   │   │       ├── transfers.ts     # Pengajuan & persetujuan mutasi atlet
│   │   │       ├── organizers.ts    # Event Organizer (Multi-EO)
│   │   │       ├── competition-members.ts # Delegasi panitia per kompetisi
│   │   │       ├── academies.ts
│   │   │       ├── competitions.ts
│   │   │       ├── matches.ts       # Live score, event logger & SSE stream
│   │   │       ├── players.ts       # Verifikasi berkas (NISN/KK/Akte)
│   │   │       ├── standings.ts     # Kalkulasi klasemen otomatis per kompetisi
│   │   │       ├── disciplinary.ts  # Rekap kartu & bans
│   │   │       ├── officers.ts      # Perangkat pertandingan / wasit
│   │   │       ├── officials.ts     # Official & staf tim
│   │   │       ├── age-categories.ts # Master kategori usia
│   │   │       ├── coach-licenses.ts # Master lisensi pelatih
│   │   │       ├── venues.ts        # Venue & lapangan
│   │   │       ├── articles.ts      # CMS Berita & regulasi
│   │   │       ├── proxy.ts         # Image proxy aman
│   │   │       └── uploads.ts       # Handler upload berkas dokumen
│   │
│   └── web/                   # Frontend SvelteKit (Publik + Admin Dashboard)
│       ├── src/
│       │   ├── lib/
│       │   │   ├── types.ts
│       │   │   ├── stores/          # Svelte Store data & auth
│       │   │   └── components/      # UI components, modals & tactical pitch
│       │   └── routes/              # 20 Halaman SvelteKit
│       │       ├── +layout.svelte   (SSE live alert toast)
│       │       ├── +page.svelte     (Beranda publik)
│       │       ├── jadwal/          (Jadwal & E-Ticket)
│       │       ├── klasemen/        (Klasemen & Fairplay)
│       │       ├── turnamen/        (Bagan Turnamen & Undian Grup TM)
│       │       ├── pemain/          (Database Pemain & Talent Scout)
│       │       ├── akademi/         (Direktori Klub)
│       │       ├── berita/          (Pusat Informasi & Regulasi)
│       │       ├── video/           (Galeri Video & Highlights)
│       │       ├── pendaftaran/     (Registrasi Klub Baru)
│       │       ├── register/        (Registrasi Akun Manajer)
│       │       ├── login/           (Autentikasi Multi-role)
│       │       ├── manager/         (Portal Manajer & Mutasi Atlet)
│       │       └── admin/           (Dashboard, Pertandingan, Pemain, Akademi, Disiplin, Officers, Reports, Database)
```

---

## 🚀 Cara Menjalankan

### Menjalankan Monorepo dengan Bun (Fullstack Development)
1. Pasang dependensi:
   ```bash
   bun install
   ```
2. Jalankan seeding database awal:
   ```bash
   cd apps/api && bun run src/db/seed.ts && cd ../..
   ```
3. Jalankan backend API:
   ```bash
   bun run dev:api
   # Server API aktif di http://localhost:3001
   # Dokumentasi Swagger di http://localhost:3001/swagger
   ```
4. Jalankan frontend Svelte:
   ```bash
   bun run dev:web
   # Frontend aktif di http://localhost:3000
   ```

---

## 📖 Dokumentasi Lengkap
Untuk panduan operasional mendalam, spesifikasi API, dan skema database, silakan buka file **[DOKUMENTASI_SISTEM.md](file:///Users/achmadrezafahlefi/Desktop/Futsal%20Dev/DOKUMENTASI_SISTEM.md)**.

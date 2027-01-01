# 📋 PRODUCT REQUIREMENT DOCUMENT (PRD)

---

## **Platform Manajemen Liga Futsal & Pembinaan Akademi AAFI Nasional**
*Sistem Informasi Digital Terpadu Kompetisi, Skrining Atlet Usia Dini, & Match Control Futsal*

| Dokumen Kontrol | Keterangan |
| :--- | :--- |
| **Nama Proyek** | AAFI Nasional Futsal League & Academy Management System |
| **Versi Dokumen** | v1.0.0 (Release-Ready) |
| **Status Produk** | Production-Ready / Fully Implemented Monorepo |
| **Target Pengguna** | Publik/Wali Atlet, Manajer Akademi, Match Operator/Wasit, Admin Asosiasi |
| **Tech Stack** | SvelteKit, Bun, ElysiaJS, SQLite (Drizzle ORM), SSE, Web Audio API |

---

## 1. 📌 Latar Belakang & Pernyataan Visi

### 1.1 Latar Belakang
Pengelolaan kompetisi futsal usia dini dan akademi futsal di tingkat daerah maupun nasional kerap menghadapi sejumlah kendala klasik:
1. **Risiko Pemalsuan Umur (*Age Fraud*)**: Sulitnya memvalidasi dokumen fisik (Akte Kelahiran, KK, NISN) secara cepat dan akurat di lapangan sebelum kick-off.
2. **Pencatatan Pertandingan Manual**: Keterlambatan rekapitulasi poin, pelanggaran kumulatif (*accumulated fouls*), kartu kedisiplinan, dan pembaruan klasemen yang memakan waktu berjam-jam setelah laga usai.
3. **Ketidakteraturan Mutasi Pemain**: Belum adanya sistem terpusat untuk mencatat perpindahan atlet antar akademi yang sering memicu sengketa kepemilikan atlet.
4. **Keterbatasan Akses Informasi Publik**: Wali atlet dan penggemar kesulitan memantau jadwal laga resmi, bagan turnamen sistem gugur, e-tiket, serta statistik talenta pemain muda secara real-time.

### 1.2 Pernyataan Visi Produk
> *"Menjadi platform ekosistem digital futsal nomor satu di Indonesia yang menghubungkan asosiasi, akademi, wasit, dan penggemar secara transparan, akuntabel, dan berbasis data real-time berstandar Futsal Laws of the Game."*

### 1.3 Tujuan Utama (Core Objectives)
- **Zero Age-Fraud**: Skrining dokumen atlet digital berlapis yang dilengkapi dengan kode QR dan Kartu Tanda Anggota (KTA) Digital.
- **Real-Time Match Operations**: Operasional pertandingan berbasis timer resmi 2x20 menit, audio buzzer arena, aturan 5 pelanggaran akumulasi, dan siaran langsung skor (*Server-Sent Events*).
- **Efisiensi Administrasi**: Otomatisasi cetak Daftar Susunan Pemain (DSP) A4, klasemen liga otomatis, penghitungan *fairplay score*, serta ekspor laporan CSV/Excel.

---

## 2. 👥 User Persona & Stakeholder Matrix

| Persona | Peran Utama | Kebutuhan Kunci / *Pain Points* | Modul Utama Terkait |
| :--- | :--- | :--- | :--- |
| **1. Penggemar & Wali Atlet** | Konsumen publik | Memantau jadwal anak/klub, skor langsung, klasemen, bagan knockout, membeli/mengunduh e-tiket. | Portal Publik, E-Ticket, Match Center, Video/Berita |
| **2. Manajer Tim / Klub** | Pengurus akademi | Mendaftarkan pemain baru, mengunggah legalitas (Akte/KK/NISN), mengelola skuad, mengajukan mutasi atlet resmi. | Portal Manajer (`/manager`), Pendaftaran Klub (`/pendaftaran`) |
| **3. Match Operator & Wasit** | Petugas lapangan meja pertandingan | Menjalankan timer 2x20m, membunyikan sirine buzzer, mencatat gol/kartu/fouls, skrining QR pemain di meja pengawas. | Match Operator (`/admin/pertandingan`), QR Scanner (`/admin/pemain`) |
| **4. Sekretariat & Super Admin** | Pengurus asosiasi liga | Verifikasi berkas legalitas klub & atlet, penugasan wasit berlisensi, kontrol sanksi disiplin, cetak dokumen DSP A4, backup database. | Admin Dashboard (`/admin`), Reports, Officers, Disiplin |

---

## 3. 🎯 Spesifikasi Kebutuhan Fungsional (Functional Requirements)

```mermaid
graph TD
    A[AAFI Platform] --> B[Pilar Publik]
    A --> C[Pilar Manajer Tim]
    A --> D[Pilar Admin & Match Operator]
    
    B --> B1[Live Match & Reaction]
    B --> B2[Klasemen & Fairplay]
    B --> B3[Bagan Knockout & TM Draw]
    B --> B4[Scout Comparison & KTA]
    B --> B5[E-Ticket QR Pass]
    
    C --> C1[Pendaftaran Atlet & Berkas]
    C --> C2[Pengajuan Mutasi Klub]
    C --> C3[Unduh KTA Digital]
    
    D --> D1[Konsol Timer 2x20m & Buzzer]
    D --> D2[5-Foul & Second Penalty 10m]
    D --> D3[Skrining QR Wasit]
    D --> D4[Cetak DSP Format A4]
    D --> D5[Disiplin, Officers & Backup]
```

---

### 3.1 Modul 1: Portal Publik & Pengalaman Penggemar

| ID | Fitur | Deskripsi Kebutuhan | Status |
| :--- | :--- | :--- | :--- |
| **FR-PUB-01** | **Global Spotlight Search** | Fitur pencarian cepat di seluruh sistem via modal shortcut `⌘K` / `Ctrl+K` untuk mencari atlet (berdasarkan nama atau NISN), klub, jadwal, dan berita. | ✅ Selesai |
| **FR-PUB-02** | **Live Match Ticker & Reactions** | Widget skor langsung dengan indikator menit berjalan, status babak, dan tombol interaksi emoji penonton (🔥, 👏, ⚽) untuk *fan engagement*. | ✅ Selesai |
| **FR-PUB-03** | **Klasemen Otomatis & Fairplay** | Tabel klasemen dinamis (Main, Menang, Seri, Kalah, GM, GK, SG, Poin) dilengkapi tab toggle **Poin Fairplay** (-1 kartu kuning, -3 kartu merah). | ✅ Selesai |
| **FR-PUB-04** | **Bagan Turnamen & Undian TM** | Visualisasi bagan sistem gugur (*Knockout Bracket*) 8 besar sampai Final, disertai simulator **Undian Grup Otomatis** untuk sesi Technical Meeting (TM). | ✅ Selesai |
| **FR-PUB-05** | **Talent Scouting & Comparison** | Database profil atlet lengkap dengan radar statistik, nomor punggung, posisi, riwayat klub, dan fitur komparasi *Head-to-Head* 2 pemain berdampingan. | ✅ Selesai |
| **FR-PUB-06** | **E-Ticket Gate Pass** | Generator tiket elektronik pertandingan lengkap dengan kode QR akses pintu gerbang, nomor kursi, gate masuk, dan tanggal laga. | ✅ Selesai |
| **FR-PUB-07** | **Pusat Informasi & Galeri Media** | Portal berita/artikel edukasi futsal, regulasi liga, dan galeri video highlight pertandingan. | ✅ Selesai |

---

### 3.2 Modul 2: Portal Manajer Tim & Registrasi Mandiri (`/manager`)

| ID | Fitur | Deskripsi Kebutuhan | Status |
| :--- | :--- | :--- | :--- |
| **FR-MGR-01** | **Registrasi Akademi Baru** | Formulir pendaftaran klub dengan input profil penanggung jawab, kota domisili, kontak resmi, dan upload logo klub. | ✅ Selesai |
| **FR-MGR-02** | **Manajemen Skuad Kategori Usia** | Pengelolaan daftar pemain tim U-10, U-12, U-14, U-16, U-18, dan Senior. | ✅ Selesai |
| **FR-MGR-03** | **Input Atlet & Upload Dokumen** | Form pendaftaran atlet lengkap dengan upload berkas legalitas resmi (Scan Akte Kelahiran, Kartu Keluarga, dan NISN Kemdikbud). | ✅ Selesai |
| **FR-MGR-04** | **Pengajuan Mutasi Atlet Resmi** | Modul permohonan transfer pemain antar klub dengan lampiran surat pelepasan klub asal dan persetujuan wali. | ✅ Selesai |
| **FR-MGR-05** | **Penerbitan KTA Digital** | Akses cetak Kartu Tanda Anggota (KTA) resmi digital dengan QR validasi status *Approved*. | ✅ Selesai |

---

### 3.3 Modul 3: Match Operator & Live Match Control Console (`/admin/pertandingan`)

| ID | Fitur | Deskripsi Kebutuhan | Status |
| :--- | :--- | :--- | :--- |
| **FR-MOP-01** | **Official Futsal Timer (2x20m)** | Stopwatch waktu bersih/kotor dengan kontrol Start, Pause, Reset, penyesuaian menit (+1m/-1m), dan pergantian Babak 1 / Babak 2 / Extra Time. | ✅ Selesai |
| **FR-MOP-02** | **Web Audio Synthesizer Buzzer** | Sirine audio otomatis & manual sintetis frekuensi 220Hz $\rightarrow$ 160Hz menggunakan Web Audio API tanpa ketergantungan file audio eksternal. | ✅ Selesai |
| **FR-MOP-03** | **Accumulated Fouls (5-Foul Rule)** | Penghitung pelanggaran tim per babak dengan indikator visual otomatis dan alert *Second Penalty 10m* saat mencapai pelanggaran ke-6. | ✅ Selesai |
| **FR-MOP-04** | **Pencatat Peristiwa Pertandingan** | Pencatatan pencetak gol, assist, kartu kuning, kartu merah, dan gol bunuh diri beserta menit kejadian. | ✅ Selesai |
| **FR-MOP-05** | **2D Tactical Pitch Plotting** | Lapangan taktis interaktif 2D untuk memplot titik koordinat tembakan, tendangan bebas, dan lokasi terjadinya gol. | ✅ Selesai |

---

### 3.4 Modul 4: Verifikasi Atlet & Screening Wasit (`/admin/pemain`)

| ID | Fitur | Deskripsi Kebutuhan | Status |
| :--- | :--- | :--- | :--- |
| **FR-VER-01** | **Verifikasi Dokumen Sekretariat** | Antarmuka review berkas identitas atlet (Akte, KK, NISN) dengan aksi *Approve* / *Reject* disertai catatan alasan penolakan. | ✅ Selesai |
| **FR-VER-02** | **Modal Screening QR Wasit** | Scanner QR terintegrasi untuk meja pengawas pertandingan sebelum kick-off guna memverifikasi identitas dan kelayakan bertanding pemain seketika. | ✅ Selesai |

---

### 3.5 Modul 5: Administrasi Liga, Laporan, & Database (`/admin/*`)

| ID | Fitur | Deskripsi Kebutuhan | Status |
| :--- | :--- | :--- | :--- |
| **FR-ADM-01** | **Cetak DSP Standar A4** | Layout cetak Daftar Susunan Pemain (DSP) resmi berstandar A4 siap cetak dengan kop surat, susunan starting 5, pemain cadangan, official tim, dan kolom tanda tangan. | ✅ Selesai |
| **FR-ADM-02** | **Ekspor Laporan CSV/Excel** | Fitur ekspor satu klik data pemain, data klub, dan riwayat pertandingan ke format `.csv`. | ✅ Selesai |
| **FR-ADM-03** | **Manajemen Perangkat Pertandingan** | Pendataan Wasit 1, Wasit 2, Wasit Ketiga, Timekeeper, Match Commissioner, dan Referee Assessor beserta lisensi resmi (Level 3, Level 2, Level 1 Nasional, FIFA). | ✅ Selesai |
| **FR-ADM-04** | **Manajemen Disiplin & Sanksi** | Rekapitulasi kartu kuning, kartu merah langsung, akumulasi suspensi, dan status larangan bertanding (*Bans*). | ✅ Selesai |
| **FR-ADM-05** | **Database Backup & Recovery** | Pengunduhan snapshot relasional JSON lengkap dan pemulihan dataset turnamen secara instan. | ✅ Selesai |

---

## 4. ⚡ Spesifikasi Kebutuhan Non-Fungsional (Non-Functional Requirements)

| Kategori | Spesifikasi & Standar yang Diimplementasikan |
| :--- | :--- |
| **1. Kinerja & Kecepatan** | - Frontend SvelteKit tanpa Virtual DOM overhead, waktu muat halaman awal < 1.0 detik.<br>- Backend ElysiaJS di atas runtime Bun dengan latency respon API < 15ms. |
| **2. Real-Time Broadcast** | - Server-Sent Events (SSE) pada endpoint `/api/matches/live-stream` untuk menyiarkan perubahan skor dan peristiwa laga seketika ke seluruh pengguna aktif. |
| **3. Desain & Estetika (UI/UX)** | - Dark Navy Modern Theme (`#0b132b`, `#1c2541`, `#3a506b`) dengan aksen Gold AAFI dan Glassmorphism (`backdrop-blur`).<br>- Tipografi modern sans-serif dan tata letak responsif (Mobile, Tablet, Desktop). |
| **4. Keandalan & Audio Offline** | - Penggunaan Web Audio API untuk sirine buzzer memastikan suara tetap berbunyi tanpa masalah *network latency* atau *missing audio file*. |
| **5. Keamanan & RBAC** | - Sistem otentikasi multi-role (`SUPERADMIN`, `OPERATOR`, `ACADEMY_ADMIN`) dengan password hashing dan proteksi route. |
| **6. Kepatuhan Regulasi Futsal** | - Sepenuhnya mematuhi regulasi *Futsal Laws of the Game (FIFA/PSSI)* untuk format waktu bersih 2x20m, 5 accumulated fouls, dan tie-breaker fairplay. |

---

## 5. 🗄️ Model Data & Arsitektur Database (18 Tabel Relasional)

```mermaid
erDiagram
    ORGANIZERS ||--o{ COMPETITIONS : hosts
    USERS ||--o{ COMPETITION_MEMBERS : assigned
    COMPETITIONS ||--o{ COMPETITION_MEMBERS : scopes
    USERS ||--o{ ACADEMIES : manages
    ACADEMIES ||--|{ TEAMS : owns
    TEAMS ||--|{ PLAYERS : registers
    TEAMS ||--o{ TEAM_OFFICIALS : employs
    PLAYERS ||--o{ PLAYER_TRANSFERS : requests
    COMPETITIONS ||--|{ MATCHES : schedules
    COMPETITIONS ||--|{ STANDINGS : computes
    MATCHES ||--o{ MATCH_EVENTS : records
    MATCHES ||--o{ DISCIPLINARY_ACTIONS : logs
    OFFICERS ||--o{ MATCHES : officiates
```

1. **`users`**: Akun pengguna dengan password ter-hash (`Bun.password`), `phone`, `status`, dan 4 role kanonik (`SUPERADMIN`, `ORGANIZER_ADMIN`, `OPERATOR`, `ACADEMY_ADMIN`).
2. **`organizers`**: Data Event Organizer (EO) untuk dukungan Multi-EO.
3. **`academies`**: Profil klub, kota domisili, nomor kontak, logo, dan status keanggotaan.
4. **`teams`**: Kategori kelompok umur dan pelatih kepala.
5. **`players`**: Profil atlet, tanggal lahir, posisi, dan status verifikasi berkas.
6. **`competitions`**: Data turnamen, format, kepemilikan EO, dan sistem poin.
7. **`competition_members`**: Delegasi akses panitia per turnamen.
8. **`matches`**: Detail jadwal, venue lapangan, skor, status, DSP tim A/B, dan menit laga.
9. **`match_events`**: Pencatat detail gol, assist, kartu, dan gol bunuh diri.
10. **`standings`**: Rekapitulasi klasemen terisolasi per `(competition_id, team_id)`.
11. **`articles`**: CMS Pengumuman resmi, artikel edukasi, dan regulasi.
12. **`officers`**: Data perangkat pertandingan (Wasit, Match Comm, Assessor).
13. **`disciplinary_actions`**: Rekapitulasi kartu dan sanksi larangan bertanding.
14. **`age_categories`**: Master kategori usia dinamis.
15. **`coach_licenses`**: Master lisensi kepelatihan.
16. **`team_officials`**: Data official & staf tim.
17. **`venues`**: Data venue dan spesifikasi lapangan.
18. **`player_transfers`**: Pengajuan & persetujuan mutasi atlet antar akademi.

---

## 6. 🔄 Alur Kerja Utama (User Workflows)

### 6.1 Alur Registrasi & Verifikasi Atlet
1. Manajer Tim mendaftarkan akun di portal manajer.
2. Manajer mengisi profil atlet dan mengunggah dokumen (Scan Akte Kelahiran, KK, NISN).
3. Status atlet otomatis menjadi `PENDING`.
4. Sekretariat Asosiasi memeriksa keaslian berkas di panel `/admin/pemain`.
5. Jika berkas sah, Admin mengubah status menjadi `APPROVED` dan KTA Digital dengan QR terbit.

### 6.2 Alur Hari Pertandingan (Matchday Workflow)
1. **Pre-Match**: Wasit/Pengawas melakukan screening QR pada KTA pemain di meja pengawas.
2. **DSP Generation**: Operator mencetak lembar Daftar Susunan Pemain (DSP) format A4 untuk ditandatangani kedua manajer dan wasit.
3. **Kick-Off**: Match Operator memulai timer 2x20m pada konsol `/admin/pertandingan`.
4. **Live Events**: Operator mencatat gol, kartu, dan pelanggaran (indikator 5-foul otomatis memantau penalti kedua 10m).
5. **Full Time**: Sirine buzzer berbunyi, skor terfinalisasi, klasemen dan poin fairplay otomatis terhitung di portal publik secara instan.

---

## 7. 📊 Metrik Keberhasilan (Success Metrics & KPIs)

| Metrik | Target Awal | Capaian Sistem Saat Ini |
| :--- | :--- | :--- |
| **Waktu Skrining Atlet Sebelum Laga** | < 1 menit per tim | **~10 detik per tim** dengan QR Scanner Digital |
| **Keterlambatan Update Klasemen** | < 15 menit pasca laga | **Instant (0 detik)** otomatis terhitung saat status FT |
| **Keandalan Timer & Buzzer** | 100% tanpa delay | **Real-time Web Audio API** tanpa dependensi file eksternal |
| **Kesiapan Dokumen Pertandingan (DSP)** | Standar resmi A4 | **Tersedia 1-Click Print & PDF Ready** |

---

## 8. 🚀 Rencana Pengembangan Selanjutnya (Roadmap V2 & Beyond)

1. **Payment Gateway Integration**: Pembayaran pendaftaran klub dan penjualan e-tiket online via QRIS/Virtual Account.
2. **HLS Live Streaming & Video Highlights**: Integrasi player streaming video langsung dengan overlay skor dinamis (*graphics overlay*).
3. **Integrasi WhatsApp Notification API**: Notifikasi otomatis jadwal bertanding, sanksi akumulasi kartu, dan status verifikasi berkas langsung ke nomor WhatsApp manajer tim.
4. **Integrasi FIFA Connect / SIAP PSSI Data Exporter**: Standarisasi ekspor data talenta muda ke format federasi sepak bola nasional.

---
*Dokumen ini merupakan acuan resmi spesifikasi produk dan fitur sistem AAFI Futsal League Management.*

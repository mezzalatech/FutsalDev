# 🚀 Panduan Deploy Paser Futsal Dev

Aplikasi Paser Futsal Dev terdiri dari 2 bagian:
1. **Frontend (SvelteKit Web)**: Di-deploy ke **Vercel**.
2. **Backend (Elysia + Bun API)**: Di-deploy ke **Render** atau **Koyeb** menggunakan `apps/api/Dockerfile`.

---

## Langkah 1: Deploy Backend ke Render (Persistent Storage)

1. Buka [dashboard.render.com](https://dashboard.render.com/) dan buat **Web Service** baru dari repository ini.
2. Konfigurasi service:
   - **Language / Runtime**: `Docker`
   - **Dockerfile Path**: `apps/api/Dockerfile`
   - **Instance Type**: Pilih tier yang mendukung **Persistent Disk** (atau gunakan database persistent eksternal seperti Turso/libSQL atau PostgreSQL).
3. **Wajib — Persistensi Database & Upload**:
   - Tambahkan **Persistent Disk** yang di-mount ke `/var/data`.
   - Tanpa persistent disk, data SQLite & file upload akan hilang setiap kali container restart/redeploy.
4. **Environment Variables** wajib di Backend:
   - `NODE_ENV=production`
   - `JWT_SECRET=<string acak panjang yang aman>` *(API akan menolak start di produksi jika kosong)*
   - `DATA_DIR=/var/data` *(menyimpan `dev.sqlite` di `/var/data/dev.sqlite` dan upload di `/var/data/uploads`)*
   - `PUBLIC_API_ORIGIN=https://<domain-api-anda>.onrender.com`
   - `SUPERADMIN_PASSWORD=<kata sandi kuat untuk seed awal>` *(hanya dipakai saat database masih kosong)*
5. `CMD` di `apps/api/Dockerfile` menjalankan `bun run src/db/seed.ts --if-empty && bun run src/index.ts`, sehingga database hanya di-seed saat pertama kali kosong dan **tidak menimpa data lama** saat restart.

---

## Langkah 2: Deploy Frontend ke Vercel

1. Import repository ke [vercel.com](https://vercel.com/).
2. Pada **Configure Project**:
   - **Framework Preset**: `SvelteKit`
   - **Root Directory**: `apps/web`
   - **Environment Variables**:
     - `PUBLIC_API_URL=https://<domain-api-anda>.onrender.com/api`
3. Klik **Deploy**.

> **Catatan:** Frontend membaca `PUBLIC_API_URL` secara dinamis lewat `$env/dynamic/public` di `apps/web/src/lib/api.ts`. Tidak ada lagi URL `localhost:3001` yang di-hardcode di halaman, modal, atau SSE live stream.

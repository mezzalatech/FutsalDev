# 🚀 Panduan Deploy Gratis Paser Futsal Dev (100% Free Tier)

Aplikasi Paser Futsal Dev terdiri dari 2 bagian:
1. **Frontend (SvelteKit Web)**: Di-deploy ke **Vercel** (Gratis, Cepat, Otomatis SSL HTTPS).
2. **Backend (Elysia + Bun API)**: Di-deploy ke **Render** atau **Koyeb** (Gratis, Support Docker/Bun).

---

## Opsi Terbaik: Vercel (Frontend) + Render (Backend)

### Langkah 1: Deploy Backend ke Render (Gratis)
1. Buka [dashboard.render.com](https://dashboard.render.com/) dan login dengan akun GitHub Anda.
2. Klik tombol **"New +"** lalu pilih **"Web Service"**.
3. Pilih repository GitHub: `mezzalatech/FutsalDev`.
4. Isi konfigurasi berikut:
   - **Name**: `paser-futsal-api` (atau sesuai keinginan Anda)
   - **Language / Runtime**: Pilih `Docker` (Render akan otomatis mendeteksi `apps/api/Dockerfile`)
   - **Root Directory**: Kosongkan (atau isi `.`)
   - **Dockerfile Path**: `apps/api/Dockerfile`
   - **Instance Type**: `Free` ($0/month)
5. Klik **"Create Web Service"**.
6. Setelah proses build selesai, Anda akan mendapatkan URL Backend (contoh: `https://paser-futsal-api.onrender.com`).

---

### Langkah 2: Deploy Frontend ke Vercel (Gratis)
1. Buka [vercel.com](https://vercel.com/) dan login dengan GitHub.
2. Klik **"Add New..."** -> **"Project"**.
3. Import repository GitHub: `mezzalatech/FutsalDev`.
4. Pada bagian **Configure Project**:
   - **Framework Preset**: Pilih `SvelteKit`.
   - **Root Directory**: Klik *Edit*, pilih folder `apps/web`.
   - **Environment Variables**:
     - Key: `PUBLIC_API_URL`
     - Value: `https://paser-futsal-api.onrender.com/api` (Ganti dengan URL Render backend Anda dari Langkah 1).
5. Klik **"Deploy"**.
6. Dalam 1-2 menit, website resmi Paser Futsal Dev Anda sudah live di internet dengan domain gratis (contoh: `https://futsal-dev.vercel.app`) dan bisa diakses oleh seluruh klub dan penonton!

---

## Alternatif Deploy Lainnya (Semuanya Gratis)

| Layanan | Komponen | Kelebihan |
| :--- | :--- | :--- |
| **Vercel** | Frontend Web | Sangat cepat, CDN global, support SvelteKit native, 100% gratis. |
| **Cloudflare Pages** | Frontend Web | Bandwidth tak terbatas, integrasi DNS gratis. |
| **Render** | Backend API | Mendukung Docker Bun, auto deploy dari git. |
| **Koyeb** | Backend API | Sangat cepat, support native microVM gratis. |
| **Railway** | Fullstack | Deploy monorepo langsung dalam 1 dashboard. |

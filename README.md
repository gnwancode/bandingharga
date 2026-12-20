# BandingHarga

Aplikasi web crowdsourced untuk **membandingkan harga produk grosir di Indonesia**.
Pengguna dapat scan barcode, melapor harga dengan bukti struk (OCR otomatis),
memvalidasi harga milik pengguna lain, dan membangun database harga publik yang terpercaya
(mirip model Waze/OpenStreetMap, tapi untuk harga).

Dibangun dari [project.md](./project.md) — **Fase 1 (MVP) + Fase 2** sudah termasuk.

![Halaman utama BandingHarga](docs/screenshot-landing.png)
![Halaman perbandingan produk](docs/screenshot-produk.png)

## Fitur

| Fitur | Status |
| --- | --- |
| Scan barcode (BarcodeDetector API, fallback manual) | ✅ |
| Cari produk (nama / barcode / kategori) | ✅ |
| Lapor harga multi-langkah: produk → toko → struk & harga | ✅ |
| Upload foto struk wajib + preview + potong otomatis 25% bawah (privasi) | ✅ |
| OCR otomatis (Tesseract.js) ekstrak total & kandidat nominal dari struk | ✅ |
| Anti-fraud: hash SHA-256 deteksi struk duplikat, rate limit submit/vote/upload/OCR | ✅ |
| Tabel perbandingan harga (sort termurah/termahal/terbaru, filter kota) | ✅ |
| Grafik tren harga per bulan (Recharts) | ✅ |
| Validasi komunitas: vote Valid / Tidak Valid / Report, threshold bobot → VERIFIED | ✅ |
| Sistem reputasi: poin + level Bronze/Silver/Gold (bobot vote berbeda) | ✅ |
| Papan peringkat kontributor | ✅ |
| Panel admin: moderasi pending & perlu-ditinjau, verifikasi/tolak/hapus, daftar pengguna | ✅ |
| Auth email/password (bcrypt + JWT httpOnly cookie) | ✅ |
| Halaman profil: laporan saya + riwayat reputasi | ✅ |

## Tech Stack

- **Next.js 16** (App Router, Server Components, Turbopack) — full-stack, deploy ke VPS jadi satu service
- **Prisma 7** + **SQLite** (file-based, nol konfigurasi; migrasi ke PostgreSQL tinggal ubah `DATABASE_URL` & provider)
- **Auth**: bcryptjs + jose (JWT httpOnly cookie)
- **OCR**: Tesseract.js dijalankan di child process (`scripts/ocr-worker.ts`) karena tidak kompatibel dengan bundler Next.js
- **Barcode**: native `BarcodeDetector` API (Chrome/Android) + input manual
- **UI**: Tailwind CSS v4, lucide-react, recharts

## Menjalankan Lokal

```bash
npm install
cp .env.example .env        # set SESSION_SECRET (wajib untuk produksi)
npm run db:setup            # migrasi + seed data contoh
npm run dev                 # http://localhost:3000
```

Akun demo setelah seed:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@bandingharga.id` | `admin123` |
| User | `budi@mail.com` | `password123` |

## Deploy ke VPS

Syarat: Node.js 20+ di server.

```bash
git clone <repo> bandingharga && cd bandingharga
npm ci
cp .env.example .env
# 1. buat SESSION_SECRET acak:  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# 2. jalankan database setup
npm run db:setup
# 3. build & start production
npm run build
npm run start              # port 3000
```

Rekomendasi produksi:

- **systemd** (atau pm2) untuk keep-alive — contoh unit systemd di `deploy/bandingharga.service`
- **Nginx reverse proxy** + SSL (Let's Encrypt) — contoh konfigurasi di `deploy/nginx.conf`
- Backup rutin: `dev.db` + folder `public/struk/` (cukup rsync/tar)
- Ganti `SESSION_SECRET` dengan nilai acak panjang
- Migrasi PostgreSQL: ubah provider di `prisma/schema.prisma` → `postgresql`, set `DATABASE_URL`, ganti adapter di `lib/prisma.ts` (lihat komentar), lalu `prisma migrate deploy`
- Struk foto disimpan di `public/struk/` — pasang cron untuk cleanup `NEEDS_REVIEW` lama bila perlu

> ⚠️ **Catatan UU PDP**: foto struk berisi data pribadi. App sudah menyediakan opsi
> potong otomatis bagian bawah struk sebelum upload, tapi sebagai operator kamu
> bertanggung jawab atas kebijakan retensi data, persetujuan pengguna, dan keamanan penyimpanan.

## Struktur Kode

```
app/
  page.tsx              # landing + stats + produk populer
  produk/               # cari produk + detail (tabel, grafik, vote)
  kontribusi/           # wizard lapor harga (4 langkah)
  scan/                 # scan barcode
  profil/  papan-peringkat/  admin/  masuk/  daftar/
  api/
    auth/ register login logout
    products/ stores/ prices/ prices/[id]/vote/
    upload/            # upload struk + hash duplikat
    ocr/               # spawn tesseract worker
    admin/entries/[id] # verifikasi/tolak/hapus (admin)
lib/
  prisma.ts auth.ts reputation.ts validators.ts utils.ts ocr.ts rate-limit.ts
prisma/
  schema.prisma seed.ts
scripts/
  ocr-worker.ts        # OCR di child process (di luar bundler)
  make-test-struk.py   # generator struk uji
```

## Roadmap (Fase 3)

- Notifikasi harga turun (email/push)
- API publik untuk developer
- Leaderboard gamifikasi lanjutan & badge
- Geolokasi toko (OpenStreetMap) untuk filter jarak
- Pengambilan harga otomatis terbatas dengan consent (web scraping struk digital)

# Prompt Project: Aplikasi Bandingkan Harga Produk Grosir (Crowdsourced)

## Konteks & Tujuan
Buatkan aplikasi web/mobile untuk komunitas Indonesia yang memungkinkan pengguna:
1. Scan produk (barcode/foto) di toko grosir
2. Melihat & membandingkan harga produk yang sama di berbagai toko grosir lain
3. Berkontribusi menambahkan data harga baru dengan bukti struk
4. Memvalidasi (voting) apakah harga yang diinput user lain valid/wajar

Tujuan akhir: membangun database harga produk grosir yang terpercaya sebagai referensi publik, dijaga akurat lewat verifikasi struk + validasi komunitas (mirip model crowdsourcing seperti Waze/OpenStreetMap tapi untuk harga).

---

## Fitur Utama (MVP)

### 1. Scan & Cari Produk
- Scan barcode (pakai kamera, library seperti `zxing`/`ML Kit Barcode Scanning`)
- Fallback: cari manual via nama produk jika barcode tidak ada di database
- Tampilkan hasil: nama produk, foto, kategori, daftar harga di berbagai toko + kota

### 2. Kontribusi Data Harga
- User upload: foto produk (opsional), harga, nama toko, lokasi (auto dari GPS), tanggal
- **Wajib upload foto struk** sebagai bukti pembelian
- Sistem OCR (misal Google Vision API / Tesseract) untuk auto-extract nominal & nama item dari struk, dicocokkan dengan input manual user (deteksi ketidaksesuaian)
- Foto struk disimpan tapi info sensitif (no. kartu, no. HP jika ada di struk) sebaiknya di-blur otomatis atau diminta user crop

### 3. Validasi Komunitas
- User lain bisa vote "Valid" / "Tidak Valid" / "Report" pada entri harga
- Threshold tertentu (misal 3 vote valid dari user berbeda) → status harga jadi "Terverifikasi"
- Entri yang di-report banyak / tidak ada yang validasi dalam X hari → auto masuk status "Perlu Ditinjau" atau disembunyikan

### 4. Sistem Reputasi Kontributor
- Poin untuk: submit data (+), data yang tervalidasi (++), validasi yang akurat (+)
- Penalti poin untuk: submit data palsu / struk tidak valid / sering direport
- Level kontributor (misal Bronze/Silver/Gold) mempengaruhi bobot vote mereka

### 5. Perbandingan Harga
- Halaman detail produk menampilkan tabel: Toko | Kota | Harga | Tanggal Update | Status Verifikasi
- Sort by harga termurah, filter by kota/wilayah
- Grafik tren harga produk dari waktu ke waktu (opsional, fase 2)

---

## Struktur Data (Database Schema Usulan)

```
users (id, nama, email, reputasi_score, level, created_at)

stores (id, nama, alamat, kota, koordinat_lat, koordinat_lng, jenis_toko)

products (id, nama, barcode, kategori, foto_url, satuan)

price_entries (
  id, product_id, store_id, user_id,
  harga, tanggal_beli, foto_struk_url,
  status (pending/verified/rejected),
  ocr_extracted_data (json),
  created_at
)

validations (
  id, price_entry_id, validator_user_id,
  vote (valid/invalid/report), catatan, created_at
)

reputation_log (id, user_id, aksi, poin, created_at)
```

---

## Tech Stack yang Disarankan
- **Frontend**: React Native (biar sekaligus Android & iOS) atau Flutter
- **Backend**: Node.js (Express/NestJS) atau Supabase sebagai BaaS (auth, storage, database sudah include)
- **Database**: PostgreSQL (kalau pakai Supabase, otomatis dapat ini)
- **Storage foto struk**: Supabase Storage / S3 bucket
- **OCR**: Google Cloud Vision API atau Tesseract.js (lebih murah, bisa self-host)
- **Barcode scan**: ML Kit (Android/iOS native) atau `react-native-vision-camera` + barcode plugin
- **Maps/lokasi toko**: Google Maps API atau OpenStreetMap

---

## Alur Kontribusi (User Flow)
1. User buka toko grosir → foto struk belanja
2. App/OCR extract nama item & harga dari struk
3. User pilih/scan barcode produk yang sesuai
4. User konfirmasi data (harga, toko, tanggal) — sistem auto-isi dari OCR, user tinggal koreksi kalau salah
5. Submit → status "pending"
6. User lain (min. jarak wilayah berbeda atau random reviewer) melihat entri, cek foto struk, vote valid/tidak
7. Setelah threshold tercapai → status "verified", masuk ke database publik untuk perbandingan

---

## Pertimbangan Anti-Fraud & Moderasi
- Deteksi duplikat struk (hash gambar) untuk cegah 1 struk dipakai berkali-kali
- Rate limit submission per user per hari
- Moderator/admin panel untuk review laporan (report abuse)
- Kebijakan privasi jelas soal foto struk (retensi data, blur otomatis info pribadi)

---

## Saran Scope Pembangunan (Bertahap)
**Fase 1 (MVP)**: Scan barcode, submit harga manual + upload struk, tabel perbandingan sederhana, validasi vote dasar
**Fase 2**: OCR otomatis, sistem reputasi, grafik tren harga, filter lokasi
**Fase 3**: Notifikasi harga turun, API publik untuk developer lain, gamifikasi lanjutan (leaderboard kontributor)

---

## Catatan
- Nama toko grosir di Indonesia yang relevan sebagai contoh data awal: Indomaret, Alfamart, Transmart, Lotte Mart, Hypermart, dll — sesuaikan dengan target pasar (grosir/retail besar vs toko kelontong).
- Perlu tim/kamu pastikan sendiri legalitas soal penyimpanan foto struk pihak ketiga (data pribadi di struk) sesuai UU PDP Indonesia.

import { z } from "zod";

export const registerSchema = z.object({
  nama: z.string().min(2, "Nama minimal 2 karakter").max(50),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter").max(100),
});

export const loginSchema = z.object({
  email: z.string().email("Email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const storeSchema = z.object({
  nama: z.string().min(2, "Nama toko minimal 2 karakter").max(80),
  kota: z.string().min(2, "Kota wajib diisi").max(50),
  alamat: z.string().max(200).optional().nullable(),
  jenisToko: z.string().max(30).optional().nullable(),
});

export const productSchema = z.object({
  nama: z.string().min(2, "Nama produk minimal 2 karakter").max(120),
  barcode: z.string().max(30).optional().nullable(),
  kategori: z.string().max(50).optional().nullable(),
  satuan: z.string().max(20).optional().nullable(),
});

export const priceEntrySchema = z.object({
  productId: z.string().min(1, "Produk wajib dipilih"),
  storeId: z.string().min(1, "Toko wajib dipilih"),
  harga: z.coerce.number().int().min(100, "Harga minimal 100").max(100_000_000),
  tanggalBeli: z.string().min(1, "Tanggal wajib diisi"),
  fotoStrukUrl: z.string().min(1, "Foto struk wajib diupload"),
  imageHash: z.string().min(1).optional(),
});

export const voteSchema = z.object({
  vote: z.enum(["VALID", "INVALID", "REPORT"]),
  catatan: z.string().max(300).optional(),
});

export const KOTA_LIST = [
  "Jakarta",
  "Bogor",
  "Depok",
  "Tangerang",
  "Bekasi",
  "Bandung",
  "Semarang",
  "Yogyakarta",
  "Surabaya",
  "Malang",
  "Denpasar",
  "Medan",
  "Palembang",
  "Makassar",
  "Balikpapan",
  "Pekanbaru",
  "Lampung",
  "Pontianak",
  "Padang",
  "Solo",
] as const;

export const JENIS_TOKO = ["Minimarket", "Supermarket", "Grosir", "Toko Kelontong", "Marketplace"] as const;

export const KATEGORI = [
  "Makanan & Minuman",
  "Sembako",
  "Perawatan Rumah",
  "Perawatan Diri",
  "Produk Susu",
  "Rokok & Tembakau",
  "Elektronik",
  "Lainnya",
] as const;

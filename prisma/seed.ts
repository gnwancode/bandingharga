import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../app/generated/prisma/client";
import { hash } from "bcryptjs";

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding...");
  await prisma.reputationLog.deleteMany();
  await prisma.validation.deleteMany();
  await prisma.priceEntry.deleteMany();
  await prisma.product.deleteMany();
  await prisma.store.deleteMany();
  await prisma.user.deleteMany();

  // ---------- USERS ----------
  await prisma.user.create({
    data: {
      nama: "Admin BandingHarga",
      email: "admin@bandingharga.id",
      passwordHash: await hash("admin123", 10),
      role: "ADMIN",
      reputasiScore: 500,
      level: "GOLD",
    },
  });

  const users = [];
  const names = [
    ["Budi Santoso", "budi@mail.com"],
    ["Siti Rahayu", "siti@mail.com"],
    ["Andi Wijaya", "andi@mail.com"],
    ["Dewi Lestari", "dewi@mail.com"],
    ["Rizky Pratama", "rizky@mail.com"],
    ["Maya Sari", "maya@mail.com"],
    ["Joko Susilo", "joko@mail.com"],
    ["Rina Kartika", "rina@mail.com"],
    ["Fajar Nugroho", "fajar@mail.com"],
    ["Lina Marlina", "lina@mail.com"],
  ];
  for (const [nama, email] of names) {
    const u = await prisma.user.create({
      data: {
        nama,
        email,
        passwordHash: await hash("password123", 10),
        reputasiScore: Math.floor(Math.random() * 180),
      },
    });
    u.level = u.reputasiScore >= 200 ? "GOLD" : u.reputasiScore >= 80 ? "SILVER" : "BRONZE";
    await prisma.user.update({ where: { id: u.id }, data: { level: u.level } });
    users.push(u);
  }

  // ---------- STORES ----------
  const storeData = [
    { nama: "Indomaret", kota: "Jakarta", jenisToko: "Minimarket", alamat: "Jl. Sudirman No. 12" },
    { nama: "Alfamart", kota: "Jakarta", jenisToko: "Minimarket", alamat: "Jl. Gatot Subroto No. 45" },
    { nama: "Transmart", kota: "Jakarta", jenisToko: "Supermarket", alamat: "Jl. TB Simatupang" },
    { nama: "Hypermart", kota: "Jakarta", jenisToko: "Supermarket", alamat: "Mall Taman Anggrek" },
    { nama: "Indomaret", kota: "Bandung", jenisToko: "Minimarket", alamat: "Jl. Dago No. 88" },
    { nama: "Alfamart", kota: "Bandung", jenisToko: "Minimarket", alamat: "Jl. Riau No. 21" },
    { nama: "Lotte Mart", kota: "Bandung", jenisToko: "Grosir", alamat: "Jl. Soekarno Hatta" },
    { nama: "Grosir Barokah", kota: "Semarang", jenisToko: "Grosir", alamat: "Jl. Ahmad Yani No. 300" },
    { nama: "Hypermart", kota: "Surabaya", jenisToko: "Supermarket", alamat: "Pakuwon Mall" },
    { nama: "Transmart", kota: "Surabaya", jenisToko: "Supermarket", alamat: "Supermal Pakuwon" },
    { nama: "Alfamart", kota: "Surabaya", jenisToko: "Minimarket", alamat: "Jl. Darmo No. 7" },
    { nama: "Indomaret", kota: "Yogyakarta", jenisToko: "Minimarket", alamat: "Jl. Malioboro No. 99" },
    { nama: "Grosir Makmur", kota: "Yogyakarta", jenisToko: "Grosir", alamat: "Jl. Godean KM 3" },
    { nama: "Toko Kelontong Pak Tono", kota: "Depok", jenisToko: "Toko Kelontong", alamat: "Jl. Margonda Raya" },
    { nama: "Alfamart", kota: "Medan", jenisToko: "Minimarket", alamat: "Jl. Jend. Sudirman" },
    { nama: "Lotte Mart", kota: "Medan", jenisToko: "Grosir", alamat: "Jl. Gatot Subroto Medan" },
  ];
  const stores = [];
  for (const s of storeData) {
    const created = await prisma.store.create({ data: s });
    stores.push(created);
  }

  // ---------- PRODUCTS ----------
  const productData = [
    { nama: "Minyak Goreng Sunco 2L", barcode: "8991002100598", kategori: "Sembako", satuan: "botol" },
    { nama: "Minyak Goreng Tropical 2L", barcode: "8991002105005", kategori: "Sembako", satuan: "botol" },
    { nama: "Beras Premium 5 kg", barcode: "8992719100012", kategori: "Sembako", satuan: "karung" },
    { nama: "Beras Pandan Wangi 5 kg", barcode: "8992719100029", kategori: "Sembako", satuan: "karung" },
    { nama: "Gula Pasir Gulaku 1 kg", barcode: "8992599101014", kategori: "Sembako", satuan: "kg" },
    { nama: "Tepung Terigu Segitiga Biru 1 kg", barcode: "8991002112001", kategori: "Sembako", satuan: "kg" },
    { nama: "Indomie Goreng", barcode: "8998866100003", kategori: "Makanan & Minuman", satuan: "bungkus" },
    { nama: "Indomie Ayam Bawang", barcode: "8998866101017", kategori: "Makanan & Minuman", satuan: "bungkus" },
    { nama: "Kopi Kapal Api 250 g", barcode: "8991001100566", kategori: "Makanan & Minuman", satuan: "sachet" },
    { nama: "Kopi Good Day 10x22g", barcode: "8992802115116", kategori: "Makanan & Minuman", satuan: "dus" },
    { nama: "Teh Botol Sosro 450ml", barcode: "8991001103000", kategori: "Makanan & Minuman", satuan: "botol" },
    { nama: "Susu Ultra Milk 250ml", barcode: "8990008001007", kategori: "Produk Susu", satuan: "kotak" },
    { nama: "Susu Indomilk UHT 225ml", barcode: "8990008002004", kategori: "Produk Susu", satuan: "kotak" },
    { nama: "Sabun Lux 110g", barcode: "8999999001001", kategori: "Perawatan Diri", satuan: "batang" },
    { nama: "Shampo Clear Menthol 170ml", barcode: "8999999002008", kategori: "Perawatan Diri", satuan: "botol" },
    { nama: "Pasta Gigi Pepsodent 120g", barcode: "8999999003005", kategori: "Perawatan Diri", satuan: "tube" },
    { nama: "Sabun Rinso Anti Noda 770g", barcode: "8999999004002", kategori: "Perawatan Rumah", satuan: "bungkus" },
    { nama: "Detergen So Klin 700g", barcode: "8999999005009", kategori: "Perawatan Rumah", satuan: "bungkus" },
  ];
  const products = [];
  for (const p of productData) {
    const created = await prisma.product.create({ data: p });
    products.push(created);
  }

  // ---------- PRICE ENTRIES ----------
  // bahas penyebaran harga & tanggal untuk grafik tren
  const monthsAgo = (n: number, day = 10) => {
    const d = new Date();
    d.setMonth(d.getMonth() - n);
    d.setDate(Math.min(day, 28));
    return d;
  };

  // baseline harga per produk dengan variasi toko/kota
  const base: Record<number, number> = {
    0: 24000, // sunco
    1: 23000, // tropical
    2: 82000, // beras premium
    3: 78000, // beras pandan
    4: 18000, // gula
    5: 12000, // tepung
    6: 3500, // indomie goreng
    7: 3400, // indomie ayam bawang
    8: 17000, // kapal api
    9: 28000, // good day
    10: 4500, // teh botol
    11: 6000, // ultra
    12: 5500, // indomilk
    13: 4500, // lux
    14: 18000, // clear
    15: 15000, // pepsodent
    16: 24000, // rinso
    17: 21000, // so klin
  };

  let entryIndex = 0;
  const pendingIds: string[] = [];
  for (let pi = 0; pi < products.length; pi++) {
    const product = products[pi];
    const pbase = base[pi] ?? 10000;
    const pickStores = [...stores].sort(() => Math.random() - 0.5).slice(0, 4);
    for (const store of pickStores) {
      const si = pickStores.indexOf(store);
      const drift = (si - 1.5) * 0.05 + Math.random() * 0.04;
      const harga = Math.round((pbase * (1 + drift)) / 100) * 100;
      const createdAt = monthsAgo(si, 3 + (entryIndex % 15));
      const user = users[entryIndex % users.length];
      const entry = await prisma.priceEntry.create({
        data: {
          productId: product.id,
          storeId: store.id,
          userId: user.id,
          harga,
          tanggalBeli: createdAt,
          fotoStrukUrl: "",
          status: "PENDING",
          createdAt,
        },
      });
      if (si === 0) {
        pendingIds.push(entry.id);
      }
      entryIndex++;
    }
  }

  // beberapa entri jadi VERIFIED dari validasi komunitas
  for (const id of pendingIds) {
    const validators = [...users].sort(() => Math.random() - 0.5).slice(0, 3);
    for (const v of validators) {
      await prisma.validation.create({
        data: { priceEntryId: id, validatorUserId: v.id, vote: "VALID" },
      });
    }
    await prisma.priceEntry.update({ where: { id }, data: { status: "VERIFIED" } });
  }

  const productsCount = await prisma.product.count();
  const pricesCount = await prisma.priceEntry.count();
  const storesCount = await prisma.store.count();
  console.log(`Done. Produk: ${productsCount}, Harga: ${pricesCount}, Toko: ${storesCount}`);
  console.log("Akun demo: admin@bandingharga.id / admin123 — budi@mail.com / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

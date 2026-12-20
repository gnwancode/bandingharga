import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { SearchBar } from "@/components/search-bar";
import { ProductCard } from "@/components/product-card";
import { Badge } from "@/components/ui/badge";
import { Camera, ReceiptText, Users, CheckCircle2, TrendingUp, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [stats, popular] = await Promise.all([
    Promise.all([
      prisma.product.count(),
      prisma.priceEntry.count({ where: { status: "VERIFIED" } }),
      prisma.store.count(),
    ]),
    prisma.product.findMany({
      orderBy: { priceEntries: { _count: "desc" } },
      take: 6,
      include: {
        _count: { select: { priceEntries: true } },
        priceEntries: {
          where: { status: { in: ["VERIFIED", "PENDING"] } },
          orderBy: { harga: "asc" },
          take: 3,
          include: { store: true },
        },
      },
    }),
  ]);

  const [productCount, verifiedCount] = stats;
  const kota = await prisma.store.groupBy({ by: ["kota"], _count: true, take: 6, orderBy: { _count: { kota: "desc" } } });

  return (
    <div>
      {/* HERO */}
      <section className="border-b border-border bg-gradient-to-b from-emerald-50/60 to-transparent dark:from-emerald-950/20">
        <div className="container-app py-16 md:py-24 text-center">
          <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 mb-4">
            Database harga grosir crowdsourced 🇮🇩
          </Badge>
          <h1 className="mx-auto max-w-3xl text-4xl md:text-6xl font-bold tracking-tight">
            Sebelum belanja grosir,{" "}
            <span className="text-primary">bandingkan dulu</span>.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground md:text-lg">
            Cek harga produk di berbagai toko & kota, lapor harga dengan bukti
            struk, dan bantu komunitas menjaga datanya tetap akurat.
          </p>

          <div className="mx-auto mt-8 max-w-2xl">
            <SearchBar />
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> {productCount.toLocaleString("id-ID")} produk</span>
            <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> {verifiedCount.toLocaleString("id-ID")} harga terverifikasi</span>
            <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> {kota.length} kota</span>
          </div>
        </div>
      </section>

      {/* KOTA POPULER */}
      <section className="container-app py-8">
        <div className="flex flex-wrap gap-2">
          {kota.map((k) => (
            <Link
              key={k.kota}
              href={`/produk?kota=${encodeURIComponent(k.kota)}`}
              className="rounded-full border border-border bg-card px-4 py-1.5 text-sm hover:border-primary hover:text-primary"
            >
              {k.kota} <span className="text-muted-foreground">· {k._count}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* PRODUK POPULER */}
      <section className="container-app py-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold">Produk paling banyak dilaporkan</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Data terbaru dari kontributor komunitas
            </p>
          </div>
          <Link href="/produk" className="text-sm font-medium text-primary hover:underline">
            Lihat semua →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {popular.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* CARA KERJA */}
      <section className="container-app py-16">
        <h2 className="text-center text-2xl md:text-3xl font-bold mb-10">Cara kerjanya</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: <ReceiptText className="h-6 w-6" />,
              title: "1. Lapor harga",
              desc: "Saat belanja di grosir, foto struk & isi harga produk yang kamu beli. OCR bantu ekstrak nominal otomatis.",
            },
            {
              icon: <Users className="h-6 w-6" />,
              title: "2. Validasi komunitas",
              desc: "Anggota lain mengecek foto struk & mem-vote apakah harga wajar. Butuh beberapa vote valid untuk terverifikasi.",
            },
            {
              icon: <TrendingUp className="h-6 w-6" />,
              title: "3. Bandingkan & hemat",
              desc: "Lihat harga termurah per toko & kota, pantau tren harga dari waktu ke waktu sebelum belanja.",
            },
          ].map((s) => (
            <div key={s.title} className="rounded-2xl border border-border bg-card p-6">
              <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                {s.icon}
              </span>
              <h3 className="font-semibold text-lg">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-app pb-16">
        <div className="rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-12 text-center text-white">
          <h2 className="text-2xl md:text-3xl font-bold">Punya struk belanja?</h2>
          <p className="mx-auto mt-2 max-w-lg text-emerald-50">
            Kamu bisa bantu ribuan orang tahu harga wajar. Lapor harga sekarang —
            butuh waktu kurang dari 1 menit.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/kontribusi" className="rounded-xl bg-white px-6 py-3 font-semibold text-emerald-700 hover:opacity-90">
              Lapor Harga Sekarang
            </Link>
            <Link href="/scan" className="flex items-center gap-2 rounded-xl border border-white/40 px-6 py-3 font-medium hover:bg-white/10">
              <Camera className="h-5 w-5" /> Scan Barcode
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

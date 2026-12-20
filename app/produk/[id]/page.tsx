import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatRupiah } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PriceTable } from "@/components/price-table";
import { PriceChart } from "@/components/price-chart";
import { VotePanel } from "@/components/vote-panel";
import { Package, TrendingDown, TrendingUp, Minus, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, user] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    getCurrentUser(),
  ]);
  if (!product) notFound();

  const entries = await prisma.priceEntry.findMany({
    where: {
      productId: id,
      status: { in: ["VERIFIED", "PENDING", "NEEDS_REVIEW"] },
    },
    orderBy: { harga: "asc" },
    include: {
      store: true,
      user: { select: { id: true, nama: true, level: true } },
      validations: { select: { vote: true, validatorUserId: true } },
      _count: { select: { validations: true } },
    },
  });

  const hargaList = entries.map((e) => e.harga);
  const minHarga = hargaList.length ? Math.min(...hargaList) : null;
  const maxHarga = hargaList.length ? Math.max(...hargaList) : null;
  const avgHarga = hargaList.length
    ? Math.round(hargaList.reduce((a, b) => a + b, 0) / hargaList.length)
    : null;

  // data tren bulanan (semua entri, termasuk yang sudah tidak tampil)
  const trendRows = await prisma.priceEntry.findMany({
    where: { productId: id },
    select: { harga: true, tanggalBeli: true },
  });
  const chartData = trendRows.map((r) => ({
    bulan: new Date(r.tanggalBeli).toLocaleDateString("id-ID", { month: "short", year: "2-digit" }),
    harga: r.harga,
  }));

  const verifiedCount = entries.filter((e) => e.status === "VERIFIED").length;

  return (
    <div className="container-app py-8">
      <nav className="mb-4 text-sm text-muted-foreground">
        <Link href="/produk" className="hover:text-primary">Produk</Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">{product.nama}</span>
      </nav>

      {/* Header produk */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-secondary text-muted-foreground">
            <Package className="h-8 w-8" />
          </span>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">{product.nama}</h1>
            <div className="mt-2 flex flex-wrap gap-2">
              {product.kategori && <Badge className="bg-secondary text-secondary-foreground">{product.kategori}</Badge>}
              {product.satuan && !product.nama.toLowerCase().includes(product.satuan.toLowerCase()) && <Badge className="bg-secondary text-secondary-foreground">{product.satuan}</Badge>}
              {product.barcode && (
                <Badge className="bg-secondary text-secondary-foreground font-mono">Barcode: {product.barcode}</Badge>
              )}
            </div>
          </div>
        </div>
        <Link
          href={`/kontribusi?produk=${product.id}`}
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          + Lapor harga produk ini
        </Link>
      </div>

      {/* Ringkasan */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Termurah", value: minHarga ? formatRupiah(minHarga) : "—", icon: <TrendingDown className="h-4 w-4 text-emerald-600" /> },
          { label: "Rata-rata", value: avgHarga ? formatRupiah(avgHarga) : "—", icon: <Minus className="h-4 w-4 text-sky-600" /> },
          { label: "Termahal", value: maxHarga ? formatRupiah(maxHarga) : "—", icon: <TrendingUp className="h-4 w-4 text-red-500" /> },
          { label: "Laporan", value: `${entries.length} (${verifiedCount} ✓)`, icon: <ShieldCheck className="h-4 w-4 text-primary" /> },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-center gap-3 p-4">
              {s.icon}
              <div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="font-semibold">{s.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Grafik tren */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base">Tren harga rata-rata per bulan</CardTitle>
        </CardHeader>
        <CardContent>
          <PriceChart data={chartData} />
        </CardContent>
      </Card>

      {/* Tabel perbandingan */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base">Perbandingan harga di berbagai toko</CardTitle>
          <p className="text-sm text-muted-foreground">
            Diurutkan dari termurah. Klik “Lihat struk” untuk mengecek buktinya.
          </p>
        </CardHeader>
        <CardContent>
          <PriceTable
            entries={entries.map((e) => ({
              id: e.id,
              harga: e.harga,
              tanggalBeli: e.tanggalBeli,
              status: e.status,
              fotoStrukUrl: e.fotoStrukUrl,
              store: e.store,
              user: e.user,
              _count: e._count,
            }))}
          />
        </CardContent>
      </Card>

      {/* Validasi komunitas */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base">Validasi komunitas</CardTitle>
          <p className="text-sm text-muted-foreground">
            Bantu jaga akurasi: cek foto struk lalu vote apakah harga wajar.
            Entri terverifikasi setelah cukup vote valid dari anggota berbeda.
          </p>
        </CardHeader>
        <CardContent>
          <VotePanel
            entries={entries.map((e) => ({
              id: e.id,
              harga: e.harga,
              tanggalBeli: e.tanggalBeli,
              status: e.status,
              fotoStrukUrl: e.fotoStrukUrl,
              userId: e.userId,
              store: e.store,
              user: e.user,
              _count: e._count,
              validations: e.validations,
            }))}
            currentUserId={user?.id}
          />
        </CardContent>
      </Card>
    </div>
  );
}

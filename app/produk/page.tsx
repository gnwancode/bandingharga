import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { SearchBar } from "@/components/search-bar";
import { ProductCard } from "@/components/product-card";
import { Badge } from "@/components/ui/badge";
import { PackageSearch } from "lucide-react";

export const dynamic = "force-dynamic";

async function ProductList({
  q,
  kota,
  kategori,
}: {
  q: string;
  kota: string;
  kategori: string;
}) {
  const where: Record<string, unknown> = {};
  if (q) {
    where.OR = [
      { nama: { contains: q } },
      { barcode: { contains: q } },
      { kategori: { contains: q } },
    ];
  }
  if (kategori) where.kategori = kategori;

  const [products, allKota, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 60,
      include: {
        _count: { select: { priceEntries: true } },
        priceEntries: {
          where: { status: { in: ["VERIFIED", "PENDING"] } },
          orderBy: { harga: "asc" },
          take: 3,
        },
      },
    }),
    prisma.store.findMany({
      distinct: ["kota"],
      select: { kota: true },
      orderBy: { kota: "asc" },
    }),
    prisma.product.findMany({
      distinct: ["kategori"],
      where: { kategori: { not: null } },
      select: { kategori: true },
    }),
  ]);

  const kotaList = allKota.map((k) => k.kota);
  const kategoriList = categories.map((c) => c.kategori as string);

  return (
    <>
      {/* Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {kota && (
          <Link
            href={`/produk${q ? `?q=${encodeURIComponent(q)}` : ""}`}
            className="inline-flex items-center gap-1 rounded-full border border-primary bg-primary/10 px-3 py-1 text-sm text-primary"
          >
            {kota} ✕
          </Link>
        )}
        {kategori && (
          <Link
            href={`/produk${q ? `?q=${encodeURIComponent(q)}` : ""}`}
            className="inline-flex items-center gap-1 rounded-full border border-primary bg-primary/10 px-3 py-1 text-sm text-primary"
          >
            {kategori} ✕
          </Link>
        )}
        {!kota && (
          <>
            <span className="text-sm text-muted-foreground">Kota:</span>
            {kotaList.slice(0, 10).map((k) => (
              <Link
                key={k}
                href={`/produk?${new URLSearchParams({ ...(q ? { q } : {}), kota: k })}`}
                className="rounded-full border border-border px-3 py-1 text-sm hover:border-primary hover:text-primary"
              >
                {k}
              </Link>
            ))}
          </>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <span className="text-sm text-muted-foreground">Kategori:</span>
        {kategoriList.slice(0, 8).map((k) => (
          <Link
            key={k}
            href={`/produk?${new URLSearchParams({ ...(q ? { q } : {}), kategori: k })}`}
            className="rounded-full border border-border px-3 py-1 text-sm hover:border-primary hover:text-primary"
          >
            {k}
          </Link>
        ))}
      </div>

      {/* Hasil */}
      {products.length === 0 ? (
        <div className="mt-16 flex flex-col items-center text-center">
          <PackageSearch className="h-12 w-12 text-muted-foreground/40" />
          <h3 className="mt-4 text-lg font-semibold">Produk tidak ditemukan</h3>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Belum ada data untuk pencarian ini. Kamu bisa jadi orang pertama
            yang melaporkan harga produk tersebut.
          </p>
          <Link
            href="/kontribusi"
            className="mt-4 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground"
          >
            Lapor Harga Pertama
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </>
  );
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kota?: string; kategori?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const kota = sp.kota?.trim() ?? "";
  const kategori = sp.kategori?.trim() ?? "";

  return (
    <div className="container-app py-8">
      <div className="mb-6 max-w-2xl">
        <SearchBar initial={q} />
        <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          {q && (
            <Badge className="bg-secondary text-secondary-foreground">
              Hasil untuk: “{q}”
            </Badge>
          )}
          <Link href="/scan" className="text-primary hover:underline">
            atau scan barcode →
          </Link>
        </div>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Memuat...</p>}>
        <ProductList q={q} kota={kota} kategori={kategori} />
      </Suspense>
    </div>
  );
}

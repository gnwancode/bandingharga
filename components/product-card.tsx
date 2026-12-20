import Link from "next/link";
import { formatRupiah, STATUS_LABEL } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Package } from "lucide-react";

type ProductCardProduct = {
  id: string;
  nama: string;
  kategori: string | null;
  satuan: string | null;
  _count: { priceEntries: number };
  priceEntries: { harga: number; status: string }[];
};

export function ProductCard({ product }: { product: ProductCardProduct }) {
  const minPrice = product.priceEntries[0]?.harga;
  const isVerified = product.priceEntries.some((e) => e.status === "VERIFIED");

  return (
    <Link
      href={`/produk/${product.id}`}
      className="group rounded-2xl border border-border bg-card p-5 transition hover:border-primary/50 hover:shadow-md"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-secondary text-muted-foreground">
          <Package className="h-5 w-5" />
        </span>
        {isVerified ? (
          <Badge className="bg-emerald-100 text-emerald-800">✓ Terverifikasi</Badge>
        ) : (
          <Badge className={STATUS_LABEL.PENDING.cls}>Menunggu validasi</Badge>
        )}
      </div>
      <h3 className="font-semibold leading-snug group-hover:text-primary line-clamp-2">
        {product.nama}
      </h3>
      {product.kategori && (
        <p className="mt-0.5 text-xs text-muted-foreground">{product.kategori}</p>
      )}
      <div className="mt-4 flex items-end justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Mulai dari</p>
          <p className="text-lg font-bold text-primary">
            {minPrice ? formatRupiah(minPrice) : "—"}
          </p>
        </div>
        <span className="text-xs text-muted-foreground">
          {product._count.priceEntries} laporan
        </span>
      </div>
    </Link>
  );
}

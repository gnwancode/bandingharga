import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatRupiah, formatDate, STATUS_LABEL, LEVEL_LABEL } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk");

  const [entries, logs, storeCount] = await Promise.all([
    prisma.priceEntry.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { product: true, store: true },
    }),
    prisma.reputationLog.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.store.count(),
  ]);

  const verified = entries.filter((e) => e.status === "VERIFIED").length;
  const level = LEVEL_LABEL[user.level] ?? LEVEL_LABEL.BRONZE;

  return (
    <div className="container-app max-w-4xl py-8">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-primary text-2xl font-bold text-primary-foreground">
          {user.nama.charAt(0).toUpperCase()}
        </span>
        <div>
          <h1 className="text-2xl font-bold">{user.nama}</h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
        <div className="ml-auto text-right">
          <Badge className={level.color}>{level.icon} {level.label}</Badge>
          <p className="mt-1 text-sm font-semibold">{user.reputasiScore} poin reputasi</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Laporan", value: entries.length },
          { label: "Terverifikasi", value: verified },
          { label: "Level berikutnya", value: user.level === "BRONZE" ? "Silver (80 poin)" : user.level === "SILVER" ? "Gold (200 poin)" : "—" },
          { label: "Toko terdaftar", value: storeCount },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="text-lg font-bold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid md:grid-cols-2 gap-6">
        {/* Laporan saya */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Laporan Harga Saya</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {entries.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Belum ada laporan.{" "}
                <Link href="/kontribusi" className="text-primary hover:underline">Lapor sekarang →</Link>
              </p>
            )}
            {entries.map((e) => (
              <Link
                key={e.id}
                href={`/produk/${e.productId}`}
                className="flex items-center justify-between rounded-xl border border-border p-3 hover:border-primary/50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{e.product.nama}</p>
                  <p className="text-xs text-muted-foreground">
                    {e.store.nama} · {formatDate(e.tanggalBeli)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-sm font-bold">{formatRupiah(e.harga)}</span>
                  <Badge className={STATUS_LABEL[e.status]?.cls ?? ""}>
                    {STATUS_LABEL[e.status]?.label ?? e.status}
                  </Badge>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        {/* Riwayat reputasi */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Riwayat Reputasi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {logs.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Aktivitas reputasi akan muncul di sini.
              </p>
            )}
            {logs.map((l) => (
              <div key={l.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
                <div>
                  <p className="font-medium">{l.aksi.replace(/_/g, " ").toLowerCase()}</p>
                  {l.catatan && <p className="text-xs text-muted-foreground">{l.catatan}</p>}
                </div>
                <span className={`font-bold ${l.poin >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {l.poin >= 0 ? "+" : ""}{l.poin}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

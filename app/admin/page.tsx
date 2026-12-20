import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import AdminEntryRow from "@/components/admin-entry-row";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk");
  if (user.role !== "ADMIN") redirect("/");

  const [pending, needsReview, stats, recentUsers] = await Promise.all([
    prisma.priceEntry.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: {
        product: true,
        store: true,
        user: { select: { nama: true, level: true } },
        validations: true,
        _count: { select: { validations: true } },
      },
    }),
    prisma.priceEntry.findMany({
      where: { status: "NEEDS_REVIEW" },
      orderBy: { updatedAt: "desc" },
      include: {
        product: true,
        store: true,
        user: { select: { nama: true, level: true } },
        validations: true,
        _count: { select: { validations: true } },
      },
    }),
    Promise.all([
      prisma.priceEntry.count(),
      prisma.priceEntry.count({ where: { status: "VERIFIED" } }),
      prisma.priceEntry.count({ where: { status: "PENDING" } }),
      prisma.user.count(),
    ]),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, nama: true, email: true, level: true, reputasiScore: true, createdAt: true, role: true },
    }),
  ]);

  const [totalEntries, verifiedEntries, pendingEntries, totalUsers] = stats;

  const tabs = [
    { label: `Perlu Ditinjau (${needsReview.length})`, data: needsReview, cls: "border-orange-400/50 bg-orange-50/40 dark:bg-orange-950/20" },
    { label: `Menunggu Validasi (${pendingEntries})`, data: pending, cls: "border-amber-300/60 bg-amber-50/40 dark:bg-amber-950/20" },
  ];

  return (
    <div className="container-app max-w-5xl py-8">
      <h1 className="text-2xl md:text-3xl font-bold">Panel Admin</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Moderasi laporan harga, review report, dan kelola entri.
      </p>

      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total entri", value: totalEntries },
          { label: "Terverifikasi", value: verifiedEntries },
          { label: "Menunggu validasi", value: pendingEntries },
          { label: "Pengguna", value: totalUsers },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="text-lg font-bold">{s.value.toLocaleString("id-ID")}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 space-y-8">
        {tabs.map((tab) => (
          <section key={tab.label}>
            <h2 className="mb-3 font-semibold text-lg">{tab.label}</h2>
            {tab.data.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Tidak ada entri.
              </p>
            ) : (
              <div className="space-y-3">
                {tab.data.map((entry) => (
                  <AdminEntryRow key={entry.id} entry={entry} />
                ))}
              </div>
            )}
          </section>
        ))}

        <section>
          <h2 className="mb-3 font-semibold text-lg">Pengguna terbaru</h2>
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <th className="px-4 py-3">Nama</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Level</th>
                    <th className="px-4 py-3">Poin</th>
                    <th className="px-4 py-3">Daftar</th>
                  </tr>
                </thead>
                <tbody>
                  {recentUsers.map((u) => (
                    <tr key={u.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-3 font-medium">{u.nama}</td>
                      <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                      <td className="px-4 py-3">
                        <Badge className="bg-secondary text-secondary-foreground">{u.level}</Badge>
                      </td>
                      <td className="px-4 py-3">{u.reputasiScore}</td>
                      <td className="px-4 py-3 text-muted-foreground">{formatDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}

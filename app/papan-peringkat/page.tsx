import { prisma } from "@/lib/prisma";
import { LEVEL_LABEL } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Trophy } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const users = await prisma.user.findMany({
    orderBy: [{ reputasiScore: "desc" }],
    take: 20,
    include: { _count: { select: { priceEntries: true } } },
  });

  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div className="container-app max-w-3xl py-8">
      <div className="flex items-center gap-3">
        <Trophy className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Papan Peringkat Kontributor</h1>
          <p className="text-sm text-muted-foreground">
            Semakin banyak laporan & validasi akurat, semakin tinggi reputasimu.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-2">
        {users.map((u, i) => {
          const level = LEVEL_LABEL[u.level] ?? LEVEL_LABEL.BRONZE;
          return (
            <Card key={u.id} className={i < 3 ? "border-amber-300/60 bg-amber-50/40 dark:bg-amber-950/20" : ""}>
              <CardContent className="flex items-center gap-4 p-4">
                <span className="w-8 text-center text-xl font-bold">
                  {medals[i] ?? <span className="text-sm text-muted-foreground">{i + 1}</span>}
                </span>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground font-bold">
                  {u.nama.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{u.nama}</p>
                  <p className="text-xs text-muted-foreground">
                    {u._count.priceEntries} laporan harga
                  </p>
                </div>
                <Badge className={level.color}>{level.icon} {level.label}</Badge>
                <span className="text-sm font-bold tabular-nums">{u.reputasiScore} poin</span>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

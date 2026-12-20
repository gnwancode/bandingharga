import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { voteSchema } from "@/lib/validators";
import { reevaluateEntry } from "@/lib/reputation";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  }

  const rl = rateLimit(`vote:${user.id}`, 50, 24 * 60 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Terlalu banyak vote hari ini." }, { status: 429 });
  }

  const entry = await prisma.priceEntry.findUnique({ where: { id } });
  if (!entry) {
    return NextResponse.json({ error: "Entri tidak ditemukan" }, { status: 404 });
  }
  if (entry.userId === user.id) {
    return NextResponse.json({ error: "Kamu tidak bisa memvalidasi datamu sendiri" }, { status: 400 });
  }

  const body = await req.json();
  const parsed = voteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const { vote, catatan } = parsed.data;

  const validation = await prisma.validation.upsert({
    where: {
      priceEntryId_validatorUserId: {
        priceEntryId: id,
        validatorUserId: user.id,
      },
    },
    create: {
      priceEntryId: id,
      validatorUserId: user.id,
      vote,
      catatan: catatan || null,
    },
    update: { vote, catatan: catatan || null },
  });

  await reevaluateEntry(id);
  return NextResponse.json({ ok: true, validation });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { storeSchema } from "@/lib/validators";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  const kota = req.nextUrl.searchParams.get("kota")?.trim();
  const take = Math.min(parseInt(req.nextUrl.searchParams.get("take") ?? "20"), 50);

  const where: Record<string, unknown> = {};
  if (q) where.nama = { contains: q };
  if (kota) where.kota = kota;

  const stores = await prisma.store.findMany({
    where,
    take,
    orderBy: { nama: "asc" },
    include: { _count: { select: { priceEntries: true } } },
  });

  return NextResponse.json({ stores });
}

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = storeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const { nama, kota, alamat, jenisToko } = parsed.data;

  // cegah duplikat toko dengan nama+kota yang sama (SQLite tidak support case-insensitive filter)
  const all = await prisma.store.findMany({
    select: { id: true, nama: true, kota: true },
  });
  const existing = all.find(
    (s) =>
      s.nama.toLowerCase() === nama.toLowerCase() &&
      s.kota.toLowerCase() === kota.toLowerCase()
  );
  if (existing) {
    const full = await prisma.store.findUnique({
      where: { id: existing.id },
      include: { _count: { select: { priceEntries: true } } },
    });
    return NextResponse.json({ store: full });
  }

  const store = await prisma.store.create({
    data: { nama, kota, alamat: alamat || null, jenisToko: jenisToko || null },
  });
  return NextResponse.json({ store });
}

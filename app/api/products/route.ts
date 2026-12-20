import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { productSchema } from "@/lib/validators";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  const barcode = req.nextUrl.searchParams.get("barcode")?.trim();
  const take = Math.min(parseInt(req.nextUrl.searchParams.get("take") ?? "20"), 50);

  const where: Record<string, unknown> = {};
  if (barcode) {
    where.barcode = barcode;
  } else if (q) {
    where.OR = [
      { nama: { contains: q } },
      { barcode: { contains: q } },
      { kategori: { contains: q } },
    ];
  }

  const products = await prisma.product.findMany({
    where,
    take,
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { priceEntries: true } },
      priceEntries: {
        where: { status: { in: ["VERIFIED", "PENDING"] } },
        orderBy: { harga: "asc" },
        take: 1,
        select: { harga: true, status: true },
      },
    },
  });

  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const { nama, barcode, kategori, satuan } = parsed.data;

  // kalau barcode sudah ada, kembalikan produk yang ada (anti duplikat)
  if (barcode) {
    const existing = await prisma.product.findUnique({ where: { barcode } });
    if (existing) return NextResponse.json({ product: existing });
  }

  const product = await prisma.product.create({
    data: {
      nama,
      barcode: barcode || null,
      kategori: kategori || null,
      satuan: satuan || null,
    },
  });
  return NextResponse.json({ product });
}

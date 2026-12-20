import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { priceEntrySchema } from "@/lib/validators";
import { addReputation } from "@/lib/reputation";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  }

  // Anti-fraud: maksimal 10 entri per user per hari
  const rl = rateLimit(`submit:${user.id}`, 10, 24 * 60 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Kamu sudah mencapai batas 10 laporan harga per hari." },
      { status: 429 }
    );
  }

  const body = await req.json();
  const parsed = priceEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
      { status: 400 }
    );
  }
  const { productId, storeId, harga, tanggalBeli, fotoStrukUrl, imageHash } = parsed.data;

  // anti-fraud: cek duplikat struk sekali lagi di sisi server
  if (imageHash) {
    const dup = await prisma.priceEntry.findFirst({ where: { imageHash } });
    if (dup) {
      return NextResponse.json(
        { error: "Foto struk ini sudah pernah dipakai untuk entri lain (anti-duplikat)." },
        { status: 409 }
      );
    }
  }

  // validasi referensi
  const [product, store] = await Promise.all([
    prisma.product.findUnique({ where: { id: productId } }),
    prisma.store.findUnique({ where: { id: storeId } }),
  ]);
  if (!product || !store) {
    return NextResponse.json({ error: "Produk atau toko tidak ditemukan" }, { status: 400 });
  }

  const entry = await prisma.priceEntry.create({
    data: {
      productId,
      storeId,
      userId: user.id,
      harga,
      tanggalBeli: new Date(tanggalBeli),
      fotoStrukUrl,
      imageHash: imageHash || null,
      status: "PENDING",
    },
    include: { product: true, store: true },
  });

  await addReputation(user.id, "SUBMIT", `Lapor harga ${product.nama}`);
  return NextResponse.json({ ok: true, entry }, { status: 201 });
}

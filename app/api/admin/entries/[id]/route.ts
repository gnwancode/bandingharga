import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }
  const { id } = await params;
  const body = await req.json();
  const status = String(body.status ?? "").toUpperCase();
  if (!["PENDING", "VERIFIED", "NEEDS_REVIEW", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
  }

  const entry = await prisma.priceEntry.update({
    where: { id },
    data: { status },
    include: { product: true },
  });
  return NextResponse.json({ ok: true, entry });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }
  const { id } = await params;
  await prisma.priceEntry.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
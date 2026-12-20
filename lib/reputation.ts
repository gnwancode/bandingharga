import { prisma } from "@/lib/prisma";
import { getLevelFromScore } from "@/lib/utils";

export const POIN = {
  SUBMIT: 5, // submit data harga
  SUBMIT_VALIDATED: 10, // data yang dikirim akhirnya tervalidasi
  VALIDATOR_ACCURATE: 3, // vote valid & akhirnya verified / vote invalid & akhirnya rejected
  SUBMIT_INVALID: -15, // data ditolak/direport (penalti)
  REPORTED: -10, // punya entri yang banyak di-report
} as const;

export type Aksi = keyof typeof POIN;

/** Tambah poin reputasi + simpan log + update level */
export async function addReputation(userId: string, aksi: Aksi, catatan?: string) {
  const poin = POIN[aksi];
  const user = await prisma.user.update({
    where: { id: userId },
    data: { reputasiScore: { increment: poin } },
    select: { reputasiScore: true },
  });
  await prisma.reputationLog.create({ data: { userId, aksi, poin, catatan } });
  const level = getLevelFromScore(user.reputasiScore);
  await prisma.user.update({
    where: { id: userId },
    data: { level },
  });
}

/** Bobot vote berdasarkan level: Bronze 1x, Silver 2x, Gold 3x */
export function voteWeight(level: string): number {
  if (level === "GOLD") return 3;
  if (level === "SILVER") return 2;
  return 1;
}

/** Threshold bobot vote valid dari user berbeda untuk terverifikasi */
export const VERIFY_THRESHOLD = 5;
/** Jumlah bobot report untuk auto needs_review */
export const REPORT_THRESHOLD = 3;

type ValidationWithUser = {
  vote: string;
  validatorUser: { id: string; level: string };
};

/** Evaluasi ulang status entri berdasarkan validations. Dipanggil setelah vote. */
export async function reevaluateEntry(priceEntryId: string) {
  const entry = await prisma.priceEntry.findUnique({ where: { id: priceEntryId } });
  if (!entry) return;

  const validations = (await prisma.validation.findMany({
    where: { priceEntryId },
    include: { validatorUser: { select: { id: true, level: true } } },
  })) as unknown as ValidationWithUser[];

  let validWeight = 0;
  let invalidWeight = 0;
  let reportWeight = 0;

  for (const v of validations) {
    const w = voteWeight(v.validatorUser.level);
    if (v.vote === "VALID") validWeight += w;
    else if (v.vote === "INVALID") invalidWeight += w;
    else if (v.vote === "REPORT") reportWeight += w;
  }

  // keputusan admin/status final bersifat tetap; hanya entri PENDING yang bisa
  // berubah status otomatis dari voting komunitas
  if (entry.status !== "PENDING") return;

  let status: string;
  if (reportWeight >= REPORT_THRESHOLD) {
    status = "NEEDS_REVIEW";
  } else if (invalidWeight >= VERIFY_THRESHOLD) {
    status = "REJECTED";
  } else if (validWeight >= VERIFY_THRESHOLD) {
    status = "VERIFIED";
  } else {
    status = "PENDING";
  }

  if (status === entry.status) return;

  await prisma.priceEntry.update({ where: { id: priceEntryId }, data: { status } });

  if (status === "VERIFIED") {
    await addReputation(entry.userId, "SUBMIT_VALIDATED");
    // bonus untuk validator yang menebak benar
    for (const v of validations) {
      if (v.vote === "VALID") {
        await addReputation(v.validatorUser.id, "VALIDATOR_ACCURATE", `Vote valid pada entri ${priceEntryId}`);
      }
    }
  } else if (status === "REJECTED") {
    await addReputation(entry.userId, "SUBMIT_INVALID");
    for (const v of validations) {
      if (v.vote === "INVALID") {
        await addReputation(v.validatorUser.id, "VALIDATOR_ACCURATE", `Vote invalid pada entri ${priceEntryId}`);
      }
    }
  } else if (status === "NEEDS_REVIEW") {
    await addReputation(entry.userId, "REPORTED");
  }
}

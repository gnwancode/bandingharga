export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function formatRupiah(angka: number): string {
  return "Rp" + angka.toLocaleString("id-ID");
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function timeAgo(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const menit = Math.floor(diff / 60000);
  if (menit < 1) return "baru saja";
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.floor(jam / 24);
  if (hari < 30) return `${hari} hari lalu`;
  return formatDate(d);
}

export const LEVEL_LABEL: Record<string, { label: string; color: string; icon: string }> = {
  BRONZE: { label: "Bronze", color: "text-amber-700 bg-amber-100", icon: "🥉" },
  SILVER: { label: "Silver", color: "text-slate-700 bg-slate-200", icon: "🥈" },
  GOLD: { label: "Gold", color: "text-yellow-700 bg-yellow-100", icon: "🥇" },
};

export const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "Menunggu Validasi", cls: "bg-amber-100 text-amber-800" },
  VERIFIED: { label: "Terverifikasi", cls: "bg-emerald-100 text-emerald-800" },
  NEEDS_REVIEW: { label: "Perlu Ditinjau", cls: "bg-orange-100 text-orange-800" },
  REJECTED: { label: "Ditolak", cls: "bg-red-100 text-red-800" },
};

export function getLevelFromScore(score: number): string {
  if (score >= 200) return "GOLD";
  if (score >= 80) return "SILVER";
  return "BRONZE";
}

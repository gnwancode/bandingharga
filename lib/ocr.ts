/** Logika ekstraksi harga dari teks OCR (murni, tanpa dependency) */

export function extractPrices(text: string): {
  total: number | null;
  lines: string[];
  candidates: number[];
} {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  // cari baris TOTAL / JUMLAH / BAYAR
  let total: number | null = null;
  for (const line of lines) {
    if (/total|jumlah bayar|jml bayar|^bayar|grand total/i.test(line)) {
      const nums = line.match(/\d[\d.,]*/g);
      if (nums) {
        const last = nums[nums.length - 1]
          .replace(/,\d{2}$/, "") // buang desimal ",xx"
          .replace(/[.,]/g, "");
        const cleaned = parseInt(last, 10);
        if (!isNaN(cleaned)) {
          total = cleaned;
          break;
        }
      }
    }
  }

  // semua nominal yang wajar (3-7 digit) sebagai kandidat
  const candidates = new Set<number>();
  for (const line of lines) {
    for (const m of line.matchAll(/(?:Rp\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{3,7})/g)) {
      const n = parseInt(m[1].replace(/[.,]/g, ""), 10);
      if (n >= 100 && n <= 100_000_000) candidates.add(n);
    }
  }

  return { total, lines, candidates: [...candidates].sort((a, b) => a - b) };
}

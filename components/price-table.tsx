"use client";

import { useMemo, useState } from "react";
import { formatRupiah, formatDate, STATUS_LABEL } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import { Eye, EyeOff, ArrowUpDown } from "lucide-react";

type Entry = {
  id: string;
  harga: number;
  tanggalBeli: Date;
  status: string;
  fotoStrukUrl: string;
  store: { nama: string; kota: string; jenisToko: string | null };
  user: { nama: string; level: string };
  _count: { validations: number };
};

type Props = {
  entries: Entry[];
};

type SortKey = "termurah" | "terbaru" | "termahal";

export function PriceTable({ entries }: Props) {
  const [sort, setSort] = useState<SortKey>("termurah");
  const [kota, setKota] = useState("semua");
  const [showStruk, setShowStruk] = useState<string | null>(null);

  const kotaList = useMemo(
    () => [...new Set(entries.map((e) => e.store.kota))].sort(),
    [entries]
  );

  const filtered = useMemo(() => {
    let list = kota === "semua" ? entries : entries.filter((e) => e.store.kota === kota);
    if (sort === "termurah") list = [...list].sort((a, b) => a.harga - b.harga);
    else if (sort === "termahal") list = [...list].sort((a, b) => b.harga - a.harga);
    else list = [...list].sort((a, b) => new Date(b.tanggalBeli).getTime() - new Date(a.tanggalBeli).getTime());
    return list;
  }, [entries, sort, kota]);

  const minPrice = filtered.length ? Math.min(...filtered.map((e) => e.harga)) : null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Select value={kota} onChange={(e) => setKota(e.target.value)} className="w-44">
          <option value="semua">Semua Kota</option>
          {kotaList.map((k) => (
            <option key={k} value={k}>{k}</option>
          ))}
        </Select>
        <Select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="w-44">
          <option value="termurah">Harga Termurah</option>
          <option value="termahal">Harga Termahal</option>
          <option value="terbaru">Terbaru</option>
        </Select>
        <span className="ml-auto text-sm text-muted-foreground">
          {filtered.length} laporan
        </span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-3">Toko</th>
              <th className="px-4 py-3">Kota</th>
              <th className="px-4 py-3">
                <span className="inline-flex items-center gap-1">
                  Harga <ArrowUpDown className="h-3 w-3" />
                </span>
              </th>
              <th className="px-4 py-3">Tanggal Beli</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Bukti</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((entry) => {
              const isCheapest = minPrice !== null && entry.harga === minPrice;
              return (
                <tr key={entry.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <p className="font-medium">{entry.store.nama}</p>
                    <p className="text-xs text-muted-foreground">{entry.store.jenisToko ?? "—"}</p>
                  </td>
                  <td className="px-4 py-3">{entry.store.kota}</td>
                  <td className="px-4 py-3">
                    <span className="font-bold">{formatRupiah(entry.harga)}</span>
                    {isCheapest && (
                      <Badge className="ml-2 bg-emerald-100 text-emerald-800">Termurah</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(entry.tanggalBeli)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={STATUS_LABEL[entry.status]?.cls ?? "bg-muted text-muted-foreground"}>
                      {STATUS_LABEL[entry.status]?.label ?? entry.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setShowStruk(showStruk === entry.id ? null : entry.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs hover:bg-muted"
                    >
                      {showStruk === entry.id ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {showStruk === entry.id ? "Tutup" : "Lihat struk"}
                    </button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                  Belum ada laporan harga untuk filter ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showStruk && (
        <div className="mt-4 rounded-2xl border border-border p-4">
          <p className="mb-3 text-sm font-medium">Foto struk bukti:</p>
          <div className="flex flex-wrap items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={entries.find((e) => e.id === showStruk)?.fotoStrukUrl}
              alt="Bukti struk"
              className="max-h-96 rounded-xl border border-border"
            />
            <div className="text-xs text-muted-foreground">
              <p>• Struk disimpan sebagai bukti validasi.</p>
              <p>• Sensitif? Lapor ke admin bila ada info pribadi terlihat.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

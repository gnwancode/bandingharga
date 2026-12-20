"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatRupiah, formatDate, STATUS_LABEL } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Check, X, Eye, EyeOff, AlertTriangle } from "lucide-react";

type Entry = {
  id: string;
  harga: number;
  tanggalBeli: Date;
  status: string;
  fotoStrukUrl: string;
  product: { id: string; nama: string };
  store: { nama: string; kota: string };
  user: { nama: string; level: string };
  validations: { vote: string }[];
  _count: { validations: number };
};

export default function AdminEntryRow({ entry }: { entry: Entry }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [showStruk, setShowStruk] = useState(false);

  const voteCount = (v: string) => entry.validations.filter((x) => x.vote === v).length;

  async function setStatus(status: "VERIFIED" | "REJECTED") {
    setBusy(true);
    const label =
      status === "VERIFIED"
        ? "Tandai terverifikasi?"
        : status === "REJECTED"
        ? "Tolak entri ini?"
        : "";
    if (label && !window.confirm(`${label} "${entry.product.nama}"`)) {
      setBusy(false);
      return;
    }
    await fetch(`/api/admin/entries/${entry.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    router.refresh();
    setBusy(false);
  }

  async function hapus() {
    if (!window.confirm(`Hapus permanen entri "${entry.product.nama}"?`)) return;
    setBusy(true);
    await fetch(`/api/admin/entries/${entry.id}`, { method: "DELETE" });
    router.refresh();
    setBusy(false);
  }

  return (
    <div className="rounded-2xl border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <a
            href={`/produk/${entry.product.id}`}
            className="font-medium hover:text-primary"
          >
            {entry.product.nama}
          </a>
          <p className="text-sm text-muted-foreground">
            {entry.store.nama} · {entry.store.kota} · {formatRupiah(entry.harga)} · beli {formatDate(entry.tanggalBeli)}
          </p>
          <p className="text-xs text-muted-foreground">
            Dilaporkan oleh <b>{entry.user.nama}</b> ({entry.user.level})
            {" · "}
            <span className="text-emerald-600">Valid {voteCount("VALID")}</span>
            {" · "}
            <span className="text-red-600">Invalid {voteCount("INVALID")}</span>
            {" · "}
            <span className="text-orange-600">
              <AlertTriangle className="inline h-3 w-3" /> Report {voteCount("REPORT")}
            </span>
          </p>
          <Badge className={`mt-1.5 ${STATUS_LABEL[entry.status]?.cls ?? ""}`}>
            {STATUS_LABEL[entry.status]?.label ?? entry.status}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => setShowStruk(!showStruk)}>
            {showStruk ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showStruk ? "Tutup" : "Struk"}
          </Button>
          <Button size="sm" variant="primary" disabled={busy} onClick={() => setStatus("VERIFIED")}>
            <Check className="h-4 w-4" /> Verifikasi
          </Button>
          <Button size="sm" variant="destructive" disabled={busy} onClick={() => setStatus("REJECTED")}>
            <X className="h-4 w-4" /> Tolak
          </Button>
        </div>
      </div>

      {showStruk && (
        <div className="mt-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={entry.fotoStrukUrl}
            alt="Bukti struk"
            className="max-h-80 rounded-xl border border-border"
          />
          <Button size="sm" variant="ghost" className="mt-2 text-red-600" disabled={busy} onClick={hapus}>
            Hapus entri
          </Button>
        </div>
      )}
    </div>
  );
}

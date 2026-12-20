"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { formatRupiah, STATUS_LABEL } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Check, X, Flag } from "lucide-react";

type Entry = {
  id: string;
  harga: number;
  tanggalBeli: Date;
  status: string;
  fotoStrukUrl: string;
  userId: string;
  store: { id: string; nama: string; kota: string; jenisToko: string | null };
  user: { id: string; nama: string; level: string };
  _count: { validations: number };
  validations: { vote: string; validatorUserId: string }[];
};

type Props = {
  entries: Entry[];
  currentUserId?: string;
};

export function VotePanel({ entries, currentUserId }: Props) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const myVotes = useCallback(
    (entryId: string) => {
      if (!currentUserId) return null;
      return entries.find((e) => e.id === entryId)?.validations.find(
        (v) => v.validatorUserId === currentUserId
      )?.vote;
    },
    [entries, currentUserId]
  );

  async function vote(entryId: string, vote: "VALID" | "INVALID" | "REPORT") {
    setLoadingId(entryId);
    setMessage(null);
    const res = await fetch(`/api/prices/${entryId}/vote`, {
      method: "POST",
      body: JSON.stringify({ vote }),
    });
    const data = await res.json();
    if (res.ok) {
      setMessage({ type: "ok", text: "Vote tersimpan. Terima kasih!" });
      router.refresh();
    } else {
      setMessage({
        type: "err",
        text: data.error ?? "Gagal menyimpan vote",
      });
    }
    setLoadingId(null);
  }

  const count = (entryId: string, vote: string) =>
    entries.find((e) => e.id === entryId)?.validations.filter((v) => v.vote === vote).length ?? 0;

  return (
    <div>
      {message && (
        <div
          className={`mb-4 rounded-lg p-3 text-sm ${
            message.type === "ok"
              ? "bg-emerald-50 text-emerald-800"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="space-y-3">
        {entries.map((entry) => {
          const mine = entry.userId === currentUserId;
          const myVote = myVotes(entry.id);
          return (
            <div
              key={entry.id}
              className="rounded-xl border border-border p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{entry.store.nama}</p>
                  <p className="text-xs text-muted-foreground">
                    {entry.store.kota} · {formatRupiah(entry.harga)}
                    {entry.store.jenisToko ? ` · ${entry.store.jenisToko}` : ""}
                  </p>
                </div>
                <Badge className={STATUS_LABEL[entry.status]?.cls ?? "bg-muted text-muted-foreground"}>
                  {STATUS_LABEL[entry.status]?.label ?? entry.status}
                </Badge>
              </div>
              <div className="mt-3 flex items-center gap-2">
                {mine ? (
                  <p className="text-xs text-muted-foreground">
                    Ini laporanmu sendiri — biarkan anggota lain yang menilai.
                  </p>
                ) : (
                  <>
                    <Button
                      size="sm"
                      variant={myVote === "VALID" ? "primary" : "outline"}
                      disabled={loadingId === entry.id}
                      onClick={() => vote(entry.id, "VALID")}
                      className="gap-1"
                    >
                      <Check className="h-4 w-4" /> Valid ({count(entry.id, "VALID")})
                    </Button>
                    <Button
                      size="sm"
                      variant={myVote === "INVALID" ? "destructive" : "outline"}
                      disabled={loadingId === entry.id}
                      onClick={() => vote(entry.id, "INVALID")}
                      className="gap-1"
                    >
                      <X className="h-4 w-4" /> Tidak Valid ({count(entry.id, "INVALID")})
                    </Button>
                    <Button
                      size="sm"
                      variant={myVote === "REPORT" ? "destructive" : "ghost"}
                      disabled={loadingId === entry.id}
                      onClick={() => vote(entry.id, "REPORT")}
                      className="gap-1 text-red-600"
                    >
                      <Flag className="h-4 w-4" /> Report ({count(entry.id, "REPORT")})
                    </Button>
                  </>
                )}
              </div>
              {myVote && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Vote kamu: <b>{myVote === "VALID" ? "Valid" : myVote === "INVALID" ? "Tidak Valid" : "Report"}</b>{" "}
                  (bisa kamu ubah)
                </p>
              )}
            </div>
          );
        })}
      </div>

      {!currentUserId && (
        <p className="mt-4 text-sm text-muted-foreground">
          <a href="/masuk" className="font-medium text-primary hover:underline">
            Masuk
          </a>{" "}
          untuk ikut memvalidasi harga.
        </p>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ScanLine } from "lucide-react";

export function SearchBar({ initial }: { initial?: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initial ?? "");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/produk?q=${encodeURIComponent(q)}`);
  }

  return (
    <form
      onSubmit={submit}
      className="flex w-full items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-sm focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30"
    >
      <Search className="ml-2 h-5 w-5 shrink-0 text-muted-foreground" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cari produk, mis. 'Minyak goreng', 'Indomie', 'Beras 5kg'..."
        className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
      <button
        type="submit"
        className="h-10 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90"
      >
        Cari
      </button>
      <button
        type="button"
        title="Scan barcode"
        onClick={() => router.push("/scan")}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border hover:bg-muted"
      >
        <ScanLine className="h-5 w-5" />
      </button>
    </form>
  );
}

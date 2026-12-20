import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { LEVEL_LABEL } from "@/lib/utils";
import LogoutButton from "@/components/logout-button";

export async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
      <div className="container-app flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-foreground text-sm">
            ₦
          </span>
          <span>
            Banding<span className="text-primary">Harga</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
          <Link href="/produk" className="rounded-lg px-3 py-2 hover:bg-muted">Cari Produk</Link>
          <Link href="/scan" className="rounded-lg px-3 py-2 hover:bg-muted">Scan Barcode</Link>
          <Link href="/kontribusi" className="rounded-lg px-3 py-2 hover:bg-muted">Lapor Harga</Link>
          <Link href="/papan-peringkat" className="rounded-lg px-3 py-2 hover:bg-muted">Peringkat</Link>
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link
                href="/profil"
                className="flex items-center gap-2 rounded-xl border border-border px-3 py-1.5 text-sm hover:bg-muted"
              >
                <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                  {user.nama.charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:block max-w-24 truncate">{user.nama}</span>
                {LEVEL_LABEL[user.level] && (
                  <Badge className={LEVEL_LABEL[user.level].color}>
                    {LEVEL_LABEL[user.level].icon} {LEVEL_LABEL[user.level].label}
                  </Badge>
                )}
              </Link>
              {user.role === "ADMIN" && (
                <Link href="/admin" className="rounded-xl px-3 py-2 text-sm hover:bg-muted">
                  Admin
                </Link>
              )}
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/masuk" className="rounded-xl px-4 py-2 text-sm font-medium hover:bg-muted">
                Masuk
              </Link>
              <Link
                href="/daftar"
                className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Daftar
              </Link>
            </>
          )}
        </div>
      </div>

      <nav className="md:hidden container-app flex gap-1 pb-2 text-sm font-medium overflow-x-auto">
        <Link href="/produk" className="shrink-0 rounded-lg px-3 py-1.5 hover:bg-muted">Cari</Link>
        <Link href="/scan" className="shrink-0 rounded-lg px-3 py-1.5 hover:bg-muted">Scan</Link>
        <Link href="/kontribusi" className="shrink-0 rounded-lg px-3 py-1.5 hover:bg-muted">Lapor Harga</Link>
        <Link href="/papan-peringkat" className="shrink-0 rounded-lg px-3 py-1.5 hover:bg-muted">Peringkat</Link>
      </nav>
    </header>
  );
}

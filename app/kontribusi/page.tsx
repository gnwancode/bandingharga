"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { JENIS_TOKO, KOTA_LIST, KATEGORI } from "@/lib/validators";
import { formatRupiah } from "@/lib/utils";
import {
  Package,
  Store as StoreIcon,
  ReceiptText,
  ScanLine,
  Search,
  Sparkles,
  Check,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

type Product = { id: string; nama: string; barcode: string | null; kategori: string | null; satuan: string | null };
type Store = { id: string; nama: string; kota: string; jenisToko: string | null; alamat: string | null };

type Step = 1 | 2 | 3 | 4;

function KontribusiInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselect = searchParams.get("produk");

  const [step, setStep] = useState<Step>(1);
  const [product, setProduct] = useState<Product | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [harga, setHarga] = useState("");
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().slice(0, 10));
  const [strukUrl, setStrukUrl] = useState("");
  const [strukHash, setStrukHash] = useState("");
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrCandidates, setOcrCandidates] = useState<number[]>([]);
  const [ocrTotal, setOcrTotal] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [cropBottom, setCropBottom] = useState(false);

  // pencarian produk
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<Product[]>([]);
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [newNama, setNewNama] = useState("");
  const [newBarcode, setNewBarcode] = useState("");
  const [newKategori, setNewKategori] = useState("");
  const [newSatuan, setNewSatuan] = useState("");

  // pencarian toko
  const [storeQ, setStoreQ] = useState("");
  const [storeSearching, setStoreSearching] = useState(false);
  const [storeResults, setStoreResults] = useState<Store[]>([]);
  const [showNewStore, setShowNewStore] = useState(false);
  const [newStoreNama, setNewStoreNama] = useState("");
  const [newStoreKota, setNewStoreKota] = useState("");
  const [newStoreJenis, setNewStoreJenis] = useState("");
  const [newStoreAlamat, setNewStoreAlamat] = useState("");

  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (preselect) {
      fetch(`/api/products/${preselect}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.product) {
            setProduct(data.product);
            setStep(2);
          }
        });
    }
  }, [preselect]);

  async function searchProduct(kw: string) {
    if (!kw.trim()) return;
    setSearching(true);
    const res = await fetch(`/api/products?q=${encodeURIComponent(kw)}&take=10`);
    const data = await res.json();
    setResults(data.products);
    setSearching(false);
  }

  async function searchStore(kw: string, kota?: string) {
    setStoreSearching(true);
    const params = new URLSearchParams({ take: "10" });
    if (kw.trim()) params.set("q", kw);
    if (kota) params.set("kota", kota);
    const res = await fetch(`/api/stores?${params}`);
    const data = await res.json();
    setStoreResults(data.stores);
    setStoreSearching(false);
  }

  async function createProduct() {
    if (!newNama.trim()) return;
    setError("");
    const res = await fetch("/api/products", {
      method: "POST",
      body: JSON.stringify({
        nama: newNama,
        barcode: newBarcode || null,
        kategori: newKategori || null,
        satuan: newSatuan || null,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setProduct(data.product);
      setShowNewProduct(false);
      setStep(2);
    } else {
      setError(data.error ?? "Gagal membuat produk");
    }
  }

  async function createStore() {
    if (!newStoreNama.trim() || !newStoreKota) return;
    setError("");
    const res = await fetch("/api/stores", {
      method: "POST",
      body: JSON.stringify({
        nama: newStoreNama,
        kota: newStoreKota,
        jenisToko: newStoreJenis || null,
        alamat: newStoreAlamat || null,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setStore(data.store);
      setShowNewStore(false);
      setStep(3);
    } else {
      setError(data.error ?? "Gagal membuat toko");
    }
  }

  async function onFileChange(f: File | undefined) {
    setError("");
    if (!f) return;
    // cek tipe & ukuran
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) {
      setError("Format harus JPG/PNG/WebP");
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      setError("Ukuran maksimal 8 MB");
      return;
    }

    let blob: Blob = f;
    if (cropBottom) {
      blob = await cropStruk(f);
    }

    const fd = new FormData();
    fd.append("file", blob, f.name);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setStrukUrl(data.url);
      setStrukHash(data.imageHash);
    } else {
      setError(data.error ?? "Gagal upload struk");
    }
  }

  function cropStruk(file: File): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const h = Math.round(img.height * 0.75); // buang 25% bagian bawah (area total/kartu)
        canvas.width = img.width;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("canvas"));
        ctx.drawImage(img, 0, 0, img.width, h, 0, 0, img.width, h);
        canvas.toBlob((b) => {
          URL.revokeObjectURL(url);
          if (b) resolve(b);
          else reject(new Error("toBlob"));
        }, "image/jpeg", 0.9);
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  async function runOcr() {
    if (!strukUrl) return;
    setOcrLoading(true);
    setError("");
    const res = await fetch("/api/ocr", {
      method: "POST",
      body: JSON.stringify({ url: strukUrl }),
    });
    const data = await res.json();
    setOcrLoading(false);
    if (res.ok) {
      setOcrCandidates(data.candidates ?? []);
      setOcrTotal(data.total ?? null);
      if (data.total) setHarga(String(data.total));
    } else {
      setError(data.error ?? "Gagal OCR");
    }
  }

  async function submit() {
    setError("");
    if (!product || !store || !harga || !strukUrl) {
      setError("Semua field wajib diisi");
      return;
    }
    setSubmitting(true);
    const res = await fetch("/api/prices", {
      method: "POST",
      body: JSON.stringify({
        productId: product.id,
        storeId: store.id,
        harga: parseInt(harga.replace(/[^\d]/g, ""), 10),
        tanggalBeli: tanggal,
        fotoStrukUrl: strukUrl,
        imageHash: strukHash,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      router.push(`/produk/${product.id}?baru=1`);
      router.refresh();
    } else {
      setError(data.error ?? "Gagal menyimpan");
      setSubmitting(false);
    }
  }

  return (
    <div className="container-app max-w-3xl py-8">
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold">Lapor Harga Baru</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Bantu komunitas dengan data harga terkini + bukti struk.
        </p>
      </div>

      {/* Stepper */}
      <ol className="mb-8 flex items-center gap-2 text-xs font-medium">
        {(["Produk", "Toko", "Struk & Harga", "Kirim"] as const).map((label, i) => {
          const s = (i + 1) as Step;
          const active = s === step;
          const done = s < step;
          return (
            <li key={label} className="flex flex-1 flex-col gap-1">
              <div className={`h-1.5 rounded-full ${done ? "bg-primary" : active ? "bg-primary/60" : "bg-muted"}`} />
              <span className={active || done ? "text-primary font-semibold" : "text-muted-foreground"}>
                {done && <Check className="mr-1 inline h-3 w-3" />}
                {label}
              </span>
            </li>
          );
        })}
      </ol>

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {/* STEP 1: PRODUK */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" /> Pilih Produk
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Cari nama produk..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && searchProduct(q)}
              />
              <Button onClick={() => searchProduct(q)} variant="secondary" className="shrink-0">
                <Search className="h-4 w-4" /> Cari
              </Button>
              <Link href="/scan">
                <Button variant="outline" className="shrink-0">
                  <ScanLine className="h-4 w-4" /> Scan
                </Button>
              </Link>
            </div>

            {searching && <p className="text-sm text-muted-foreground">Mencari...</p>}

            {results.length > 0 && (
              <div className="space-y-2">
                {results.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => { setProduct(p); setStep(2); }}
                    className="flex w-full items-center justify-between rounded-xl border border-border p-3 text-left hover:border-primary"
                  >
                    <span>
                      <span className="font-medium">{p.nama}</span>
                      {p.satuan && !p.nama.toLowerCase().includes(p.satuan.toLowerCase()) && (
                        <span className="ml-2 text-xs text-muted-foreground">{p.satuan}</span>
                      )}
                      <span className="block text-xs text-muted-foreground">
                        {p.kategori ?? "Tanpa kategori"}{p.barcode ? ` · ${p.barcode}` : ""}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </button>
                ))}
              </div>
            )}

            {!showNewProduct && (
              <button
                onClick={() => { setShowNewProduct(true); setResults([]); }}
                className="w-full rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground hover:border-primary hover:text-primary"
              >
                + Produk belum ada? Tambahkan produk baru
              </button>
            )}

            {showNewProduct && (
              <div className="space-y-3 rounded-xl border border-border p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Produk Baru</p>
                  <button onClick={() => setShowNewProduct(false)}><X className="h-4 w-4" /></button>
                </div>
                <div>
                  <Label>Nama produk *</Label>
                  <Input value={newNama} onChange={(e) => setNewNama(e.target.value)} placeholder="mis. Minyak Goreng Sunco 2L" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Barcode (opsional)</Label>
                    <Input value={newBarcode} onChange={(e) => setNewBarcode(e.target.value)} placeholder="8991002..." />
                  </div>
                  <div>
                    <Label>Satuan</Label>
                    <Input value={newSatuan} onChange={(e) => setNewSatuan(e.target.value)} placeholder="pcs / kg / liter" />
                  </div>
                </div>
                <div>
                  <Label>Kategori</Label>
                  <Select value={newKategori} onChange={(e) => setNewKategori(e.target.value)}>
                    <option value="">Pilih kategori...</option>
                    {KATEGORI.map((k) => <option key={k} value={k}>{k}</option>)}
                  </Select>
                </div>
                <Button onClick={createProduct}>Simpan Produk</Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* STEP 2: TOKO */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <StoreIcon className="h-5 w-5 text-primary" /> Pilih Toko / Lokasi
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Di mana kamu membeli <b>{product?.nama}</b>?
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Nama toko (mis. Indomaret, Grosir Barokah)..."
                value={storeQ}
                onChange={(e) => setStoreQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && searchStore(storeQ)}
              />
              <Select value={newStoreKota} onChange={(e) => setNewStoreKota(e.target.value)} className="w-36 shrink-0">
                <option value="">Kota...</option>
                {KOTA_LIST.map((k) => <option key={k} value={k}>{k}</option>)}
              </Select>
              <Button onClick={() => searchStore(storeQ, newStoreKota)} variant="secondary" className="shrink-0">
                Cari
              </Button>
            </div>

            {storeSearching && <p className="text-sm text-muted-foreground">Mencari...</p>}

            {storeResults.length > 0 && (
              <div className="space-y-2">
                {storeResults.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => { setStore(s); setStep(3); }}
                    className="flex w-full items-center justify-between rounded-xl border border-border p-3 text-left hover:border-primary"
                  >
                    <span>
                      <span className="font-medium">{s.nama}</span>
                      <span className="ml-2 text-xs text-muted-foreground">{s.jenisToko ?? ""}</span>
                      <span className="block text-xs text-muted-foreground">{s.kota}{s.alamat ? ` · ${s.alamat}` : ""}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </button>
                ))}
              </div>
            )}

            {!showNewStore && (
              <button
                onClick={() => { setShowNewStore(true); setStoreResults([]); }}
                className="w-full rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground hover:border-primary hover:text-primary"
              >
                + Toko belum terdaftar? Tambahkan toko baru
              </button>
            )}

            {showNewStore && (
              <div className="space-y-3 rounded-xl border border-border p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Toko Baru</p>
                  <button onClick={() => setShowNewStore(false)}><X className="h-4 w-4" /></button>
                </div>
                <div>
                  <Label>Nama toko *</Label>
                  <Input value={newStoreNama} onChange={(e) => setNewStoreNama(e.target.value)} placeholder="mis. Grosir Barokah" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Kota *</Label>
                    <Select value={newStoreKota} onChange={(e) => setNewStoreKota(e.target.value)}>
                      <option value="">Pilih kota...</option>
                      {KOTA_LIST.map((k) => <option key={k} value={k}>{k}</option>)}
                    </Select>
                  </div>
                  <div>
                    <Label>Jenis toko</Label>
                    <Select value={newStoreJenis} onChange={(e) => setNewStoreJenis(e.target.value)}>
                      <option value="">Pilih...</option>
                      {JENIS_TOKO.map((j) => <option key={j} value={j}>{j}</option>)}
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Alamat (opsional)</Label>
                  <Input value={newStoreAlamat} onChange={(e) => setNewStoreAlamat(e.target.value)} />
                </div>
                <Button onClick={createStore}>Simpan Toko</Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* STEP 3: STRUK & HARGA */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ReceiptText className="h-5 w-5 text-primary" /> Struk & Harga
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Upload struk */}
            <div>
              <Label>Foto struk (wajib, sebagai bukti)</Label>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onFileChange(e.target.files?.[0])}
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border p-8 text-sm text-muted-foreground hover:border-primary"
              >
                {strukUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={strukUrl} alt="Preview struk" className="max-h-48 rounded-lg" />
                    <span className="text-primary">✓ Struk terupload — klik untuk ganti</span>
                  </>
                ) : (
                  <>
                    <ReceiptText className="h-10 w-10" />
                    Klik untuk upload foto struk (JPG/PNG, maks 8 MB)
                  </>
                )}
              </button>
              <label className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={cropBottom}
                  onChange={(e) => {
                    setCropBottom(e.target.checked);
                    setStrukUrl("");
                  }}
                  className="accent-primary"
                />
                Potong otomatis 25% bagian bawah struk (area total & kartu) sebelum upload — privasi lebih aman
              </label>
            </div>

            {/* OCR */}
            {strukUrl && (
              <div className="rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950/30">
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="secondary" onClick={runOcr} disabled={ocrLoading}>
                    <Sparkles className="h-4 w-4" />
                    {ocrLoading ? "Membaca struk..." : "Extract otomatis (OCR)"}
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    OCR membaca nominal dari struk — tetap cek manual ya!
                  </span>
                </div>
                {ocrTotal && (
                  <p className="mt-3 text-sm">
                    Deteksi total: <b>{formatRupiah(ocrTotal)}</b>{" "}
                    <span className="text-muted-foreground">(sudah diisi otomatis)</span>
                  </p>
                )}
                {ocrCandidates.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">Nominal lain terdeteksi:</span>
                    {ocrCandidates.map((c) => (
                      <button
                        key={c}
                        onClick={() => setHarga(String(c))}
                        className="rounded-full border border-emerald-300 px-2.5 py-0.5 text-xs hover:bg-emerald-100"
                      >
                        {formatRupiah(c)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Harga produk ini (Rp) *</Label>
                <Input
                  type="number"
                  inputMode="numeric"
                  value={harga}
                  onChange={(e) => setHarga(e.target.value)}
                  placeholder="mis. 25000"
                  min={100}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {harga ? formatRupiah(parseInt(harga.replace(/[^\d]/g, "") || "0")) : "Harga per satuan produk"}
                </p>
              </div>
              <div>
                <Label>Tanggal beli *</Label>
                <Input type="date" value={tanggal} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setTanggal(e.target.value)} />
              </div>
            </div>

            <div className="rounded-xl bg-muted p-4 text-sm">
              <p className="font-medium">Ringkasan</p>
              <p className="mt-1 text-muted-foreground">
                {product?.nama} · {store?.nama} ({store?.kota}) · {formatRupiah(parseInt(harga.replace(/[^\d]/g, "") || "0"))}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 4: KONFIRMASI */}
      {step === 4 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Check className="h-5 w-5 text-primary" /> Konfirmasi & Kirim
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 text-sm">
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-muted-foreground">Produk</span><b>{product?.nama}</b>
              </div>
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-muted-foreground">Toko</span><b>{store?.nama} — {store?.kota}</b>
              </div>
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-muted-foreground">Harga</span>
                <b>{formatRupiah(parseInt(harga.replace(/[^\d]/g, "") || "0"))}</b>
              </div>
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-muted-foreground">Tanggal beli</span><b>{tanggal}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Bukti struk</span>
                <Badge className="bg-emerald-100 text-emerald-800">✓ Terlampir</Badge>
              </div>
            </div>
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              ⚠️ Data kamu akan tampil sebagai <b>“Menunggu Validasi”</b> hingga cukup
              vote valid dari anggota lain. Pastikan harga & struk sesuai.
            </p>
            <Button onClick={submit} loading={submitting} className="w-full" size="lg">
              Kirim Laporan Harga
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Nav bawah */}
      <div className="mt-6 flex justify-between">
        {step > 1 && (
          <Button variant="outline" onClick={() => setStep((s) => (s - 1) as Step)}>
            <ChevronLeft className="h-4 w-4" /> Kembali
          </Button>
        )}
        {step === 2 && store && (
          <Button onClick={() => setStep(3)}>
            Lanjut <ChevronRight className="h-4 w-4" />
          </Button>
        )}
        {step === 3 && store && strukUrl && harga && (
          <Button onClick={() => setStep(4)}>
            Lanjut <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

export default function KontribusiPage() {
  return (
    <Suspense fallback={<p className="container-app py-8 text-sm text-muted-foreground">Memuat...</p>}>
      <KontribusiInner />
    </Suspense>
  );
}

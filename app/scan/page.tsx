"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Camera, CameraOff, ScanLine, Package } from "lucide-react";

type FoundProduct = {
  id: string;
  nama: string;
  barcode: string | null;
  kategori: string | null;
  satuan: string | null;
};

export default function ScanPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanningRef = useRef(false);

  const [cameraOn, setCameraOn] = useState(false);
  const [supported] = useState(() => "BarcodeDetector" in window);
  const [cameraError, setCameraError] = useState("");
  const [lastCode, setLastCode] = useState("");
  const [found, setFound] = useState<FoundProduct | null>(null);
  const [searching, setSearching] = useState(false);
  const [manual, setManual] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    return () => stopCamera();
  }, []);

  async function startCamera() {
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOn(true);
      scanningRef.current = true;
      requestAnimationFrame(scanLoop);
    } catch (e) {
      setCameraError(
        "Tidak bisa mengakses kamera. Pastikan izin kamera diberikan, atau gunakan input manual di bawah."
      );
      console.error(e);
    }
  }

  function stopCamera() {
    scanningRef.current = false;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  }

  async function scanLoop() {
    if (!scanningRef.current || !("BarcodeDetector" in window)) return;
    try {
      const detector = new (window as unknown as { BarcodeDetector: new (o: object) => { detect(v: HTMLVideoElement): Promise<{ rawValue: string }[]> } }).BarcodeDetector({
        formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "qr_code"],
      });
      if (videoRef.current && videoRef.current.readyState >= 2) {
        const codes = await detector.detect(videoRef.current);
        if (codes.length > 0 && codes[0].rawValue) {
          handleCode(codes[0].rawValue);
          return;
        }
      }
    } catch {
      // detector gagal — fallback manual
    }
    requestAnimationFrame(scanLoop);
  }

  async function handleCode(code: string) {
    if (scanningRef.current === false) return; // sudah diproses
    scanningRef.current = false;
    setLastCode(code);
    setSearching(true);
    setFound(null);
    setNotFound(false);
    stopCamera();
    const res = await fetch(`/api/products?barcode=${encodeURIComponent(code)}`);
    const data = await res.json();
    setSearching(false);
    if (data.products?.length > 0) {
      setFound(data.products[0]);
    } else {
      setNotFound(true);
    }
  }

  async function manualSearch() {
    if (!manual.trim()) return;
    setSearching(true);
    setNotFound(false);
    setFound(null);
    const res = await fetch(`/api/products?barcode=${encodeURIComponent(manual.trim())}`);
    const data = await res.json();
    setSearching(false);
    if (data.products?.length > 0) {
      setFound(data.products[0]);
    } else {
      setNotFound(true);
    }
  }

  return (
    <div className="container-app max-w-2xl py-8">
      <h1 className="text-2xl md:text-3xl font-bold">Scan Barcode</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Arahkan kamera ke barcode produk untuk langsung melihat perbandingan harga.
      </p>

      <div className="mt-6 space-y-6">
        <Card>
          <CardContent className="p-4">
            {!cameraOn ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <ScanLine className="h-12 w-12 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">
                  {supported === false
                    ? "Browser kamu tidak mendukung pemindaian kamera otomatis (BarcodeDetector). Gunakan input manual di bawah."
                    : "Scan otomatis memakai kamera. Pindai di tempat terang & pegang kamera stabil."}
                </p>
                {supported !== false && (
                  <Button onClick={startCamera}>
                    <Camera className="h-4 w-4" /> Nyalakan Kamera
                  </Button>
                )}
                {cameraError && <p className="text-sm text-destructive">{cameraError}</p>}
              </div>
            ) : (
              <div className="relative">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="aspect-video w-full rounded-xl bg-black object-cover"
                />
                <div className="pointer-events-none absolute inset-0 m-auto h-40 w-72 rounded-2xl border-2 border-emerald-400/80" />
                <Button
                  onClick={stopCamera}
                  variant="secondary"
                  size="sm"
                  className="absolute right-3 top-3"
                >
                  <CameraOff className="h-4 w-4" /> Stop
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Input manual */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Input manual</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input
                value={manual}
                onChange={(e) => setManual(e.target.value)}
                placeholder="Ketik nomor barcode, mis. 8991002100598"
                onKeyDown={(e) => e.key === "Enter" && manualSearch()}
                className="font-mono"
              />
              <Button onClick={manualSearch} variant="secondary">Cari</Button>
            </div>
          </CardContent>
        </Card>

        {/* Hasil */}
        {searching && <p className="text-sm text-muted-foreground">Mencari produk...</p>}

        {lastCode && (
          <div className="rounded-xl bg-muted p-3 text-xs text-muted-foreground">
            Barcode terakhir: <span className="font-mono">{lastCode}</span>
          </div>
        )}

        {found && (
          <Card className="border-primary/40">
            <CardContent className="flex items-start justify-between gap-4 p-5">
              <div className="flex items-start gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
                  <Package className="h-6 w-6" />
                </span>
                <div>
                  <p className="font-semibold">{found.nama}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {found.kategori && <Badge className="bg-secondary text-secondary-foreground">{found.kategori}</Badge>}
                    {found.satuan && <Badge className="bg-secondary text-secondary-foreground">{found.satuan}</Badge>}
                  </div>
                </div>
              </div>
              <Button size="sm" onClick={() => router.push(`/produk/${found.id}`)}>
                Lihat Harga →
              </Button>
            </CardContent>
          </Card>
        )}

        {notFound && (
          <div className="rounded-2xl border border-border p-5 text-center">
            <p className="font-medium">Produk dengan barcode ini belum ada di database</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Kamu bisa jadi kontributor pertama untuk produk ini.
            </p>
            <Link
              href={`/kontribusi?barcode=${encodeURIComponent(lastCode || manual)}`}
              className="mt-4 inline-block rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground"
            >
              Lapor Harga Produk Ini
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

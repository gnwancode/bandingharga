import { NextRequest, NextResponse } from "next/server";
import { execFile } from "node:child_process";
import path from "node:path";
import { existsSync } from "node:fs";
import { promisify } from "node:util";
import { getSession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 120;
export const runtime = "nodejs";

const execFileAsync = promisify(execFile);

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  }
  const rl = rateLimit(`ocr:${user.id}`, 30, 60 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Terlalu banyak permintaan OCR. Coba lagi nanti." }, { status: 429 });
  }

  const body = await req.json();
  const url: string | undefined = body.url;
  if (!url || !url.startsWith("/struk/")) {
    return NextResponse.json({ error: "URL gambar tidak valid" }, { status: 400 });
  }

  const filePath = path.join(process.cwd(), "public", url);
  if (!existsSync(filePath)) {
    return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });
  }

  try {
    // Jalankan OCR di child process terpisah (tesseract.js tidak kompatibel dengan bundler Next.js)
    const script = path.join(process.cwd(), "scripts", "ocr-worker.ts");
    const { stdout } = await execFileAsync(
      process.execPath,
      ["--import", "tsx", script, filePath],
      { timeout: 110_000, maxBuffer: 10 * 1024 * 1024 }
    );

    // stdout berisi JSON dari worker (log tesseract mengalir ke stderr)
    const outputLine = stdout.split("\n").find((l) => l.trim().startsWith("{"));
    if (!outputLine) {
      throw new Error("OCR worker tidak mengembalikan hasil");
    }
    const result = JSON.parse(outputLine);
    if (!result.ok) throw new Error("OCR worker error");

    return NextResponse.json({
      ok: true,
      text: result.text,
      total: result.total,
      candidates: result.candidates,
      lines: result.lines,
    });
  } catch (e) {
    console.error("OCR error:", e);
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      { error: `Gagal memproses OCR. ${msg.includes("timeout") ? "Waktu habis, coba lagi." : "Coba lagi atau isi manual."}` },
      { status: 500 }
    );
  }
}

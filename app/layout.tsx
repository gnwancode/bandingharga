import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BandingHarga — Bandingkan Harga Produk di Toko Grosir Indonesia",
  description:
    "Database harga produk grosir crowdsourced. Scan barcode, bandingkan harga antar toko, dan bantu validasi harga dengan bukti struk.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Navbar />
        <main className="min-h-[calc(100vh-64px)]">{children}</main>
        <footer className="border-t border-border py-8 mt-16">
          <div className="container-app flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
            <p>© {new Date().getFullYear()} BandingHarga — database harga grosir komunitas.</p>
            <p>Dibuat dengan 💚 oleh kontributor Indonesia.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}

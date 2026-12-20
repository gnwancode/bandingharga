"use client";

import { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatRupiah } from "@/lib/utils";

type DataPoint = { bulan: string; harga: number };

export function PriceChart({ data }: { data: DataPoint[] }) {
  const chartData = useMemo(() => {
    if (!data.length) return [];
    const map = new Map<string, { sum: number; count: number }>();
    for (const d of data) {
      const cur = map.get(d.bulan) ?? { sum: 0, count: 0 };
      cur.sum += d.harga;
      cur.count += 1;
      map.set(d.bulan, cur);
    }
    return [...map.entries()]
      .map(([bulan, v]) => ({
        bulan,
        harga: Math.round(v.sum / v.count),
      }))
      .sort((a, b) => a.bulan.localeCompare(b.bulan));
  }, [data]);

  if (chartData.length < 2) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Butuh minimal 2 bulan data untuk menampilkan tren harga. Kamu bisa bantu
        melengkapi dengan melapor harga terbaru!
      </p>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="bulan" tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
          <YAxis
            tick={{ fontSize: 11 }}
            stroke="var(--muted-foreground)"
            tickFormatter={(v: number) => `${Math.round(v / 1000)}rb`}
            width={56}
          />
          <Tooltip
            formatter={(value) => [formatRupiah(Number(value)), "Harga rata-rata"]}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid var(--border)",
              fontSize: 12,
            }}
          />
          <Line
            type="monotone"
            dataKey="harga"
            stroke="var(--primary)"
            strokeWidth={2.5}
            dot={{ r: 4, fill: "var(--primary)" }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

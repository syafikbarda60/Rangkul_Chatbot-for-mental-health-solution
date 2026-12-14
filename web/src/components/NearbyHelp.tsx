"use client";
// "Linked to nearest professional help": map searches around the student, opened in their own maps app.
import { useState } from "react";
import { mapsUrl, NEARBY } from "@/lib/safety";
import { Icon } from "./Icon";

export function NearbyHelp({ campus }: { campus?: string }) {
  const [at, setAt] = useState<{ lat: number; lng: number }>();
  const [asking, setAsking] = useState(false);
  const locate = () => {
    if (!navigator.geolocation) return;
    setAsking(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setAt({ lat: p.coords.latitude, lng: p.coords.longitude }); setAsking(false); },
      () => setAsking(false),
      { timeout: 8000, maximumAge: 6e5 },
    );
  };
  return (
    <div className="neu-raised rounded-2xl p-5">
      <p className="font-display text-lg font-medium">Bantuan profesional terdekat</p>
      <p className="mt-1 text-sm text-ink-soft">Buka peta untuk menemukan layanan di sekitarmu{at ? ", memakai lokasimu saat ini" : ""}.</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {NEARBY.map((n) => (
          <a
            key={n.q}
            href={mapsUrl(n.label === "Layanan konseling" && campus ? `layanan konseling ${campus}` : n.q, at)}
            target="_blank"
            rel="noopener noreferrer"
            className="neu-raised-sm flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors hover:text-pen active:neu-pressed"
          >
            <Icon name="pin" size={17} className="shrink-0 text-pen" />{n.label}
          </a>
        ))}
      </div>
      {!at && (
        <button type="button" onClick={locate} disabled={asking} className="mt-3 text-sm font-medium text-pen underline-offset-2 hover:underline disabled:opacity-60">
          {asking ? "Mencari lokasimu..." : "Pakai lokasiku agar lebih tepat"}
        </button>
      )}
      <p className="mt-3 text-xs text-ink-soft">Rangkul tidak menyimpan lokasimu; lokasi hanya masuk ke tautan peta yang kamu buka.</p>
    </div>
  );
}

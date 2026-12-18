// The help directory (GET /api/help) as places on a map, nearest first. Runs in the browser: the student's
// location is used here and never sent anywhere.
import type { HelpCity, HelpService } from "./types";

export const KIND_LABEL: Record<HelpService["kind"], string> = {
  rumah_sakit: "Rumah sakit", puskesmas: "Puskesmas", klinik: "Klinik", biro: "Biro psikologi", lainnya: "Layanan psikologi",
};

export type LatLng = { lat: number; lng: number };
/** A service with its city. `approx`: the exact spot isn't known, so it sits at the city's centre. */
export type Place = HelpService & { city: string; province: string; citySlug: string; at: LatLng | null; approx: boolean };

/** Great-circle distance in km. */
export function km(a: LatLng, b: LatLng) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function places(cities: HelpCity[]): Place[] {
  return cities.flatMap((c) => c.services.map((s) => {
    const own = s.lat != null && s.lng != null ? { lat: s.lat, lng: s.lng } : null;
    const centre = c.lat != null && c.lng != null ? { lat: c.lat, lng: c.lng } : null;
    return { ...s, city: c.name, province: c.province, citySlug: c.slug, at: own ?? centre, approx: !own };
  }));
}

/** The places closest to `at`, each with its distance. Places with no position at all are left out. */
export function nearest(all: Place[], at: LatLng, n = 12) {
  return all
    .filter((p): p is Place & { at: LatLng } => p.at !== null)
    .map((p) => ({ ...p, km: km(at, p.at) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, n);
}

/** The IPK page's own maps link when it has one, else the spot, else a search for the name in its city. */
export function directionsUrl(p: Place) {
  if (p.mapsUrl) return p.mapsUrl;
  if (p.at && !p.approx) return `https://www.google.com/maps/dir/?api=1&destination=${p.at.lat},${p.at.lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name}, ${p.city}`)}`;
}

export const fmtKm = (d: number) => (d < 1 ? `${Math.round(d * 1000)} m` : `${d < 10 ? d.toFixed(1).replace(".", ",") : Math.round(d)} km`);

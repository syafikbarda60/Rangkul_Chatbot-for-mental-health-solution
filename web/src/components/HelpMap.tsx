"use client";
// The help directory on an OpenStreetMap map (Leaflet: no API key, no account). Leaflet touches `window`,
// so it loads in the browser only, after the page has rendered.
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { CircleMarker, Map as LeafletMap } from "leaflet";
import { KIND_LABEL, type LatLng, type Place } from "@/lib/help";

const COLOR: Record<Place["kind"], string> = { rumah_sakit: "#3346d3", puskesmas: "#1f6e4c", klinik: "#b0548a", biro: "#c77a12", lainnya: "#485063" };

export function HelpMap({ places, focus, me, picked, onPick }: {
  places: Place[];
  /** Where to look: the student's spot or a chosen city, with how close to zoom. */
  focus: (LatLng & { zoom: number }) | null;
  me: LatLng | null;
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const dots = useRef(new Map<string, CircleMarker>());
  const meDot = useRef<CircleMarker | null>(null);
  const pick = useRef(onPick);
  const target = useRef(focus);
  useEffect(() => { pick.current = onPick; });

  // One map for the page's life; markers are redrawn when the places change.
  useEffect(() => {
    let gone = false;
    const markers = dots.current;
    void import("leaflet").then((L) => {
      if (gone || !box.current || map.current) return;
      map.current = L.map(box.current, { zoomControl: true, scrollWheelZoom: false }).setView([-2.5, 117.5], 5);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map.current);
      draw(L);
    });
    // The page may mount hidden (AppShell shows it once the data is in): re-measure whenever the box changes size.
    const watch = new ResizeObserver(() => {
      const m = map.current;
      if (!m) return;
      const wasHidden = m.getSize().x === 0;
      m.invalidateSize();
      if (wasHidden && target.current) m.setView([target.current.lat, target.current.lng], target.current.zoom);
    });
    if (box.current) watch.observe(box.current);
    return () => { gone = true; watch.disconnect(); map.current?.remove(); map.current = null; markers.clear(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function draw(L: typeof import("leaflet")) {
    const m = map.current;
    if (!m) return;
    dots.current.forEach((d) => d.remove());
    dots.current.clear();
    for (const p of places) {
      if (!p.at) continue;
      const dot = L.circleMarker([p.at.lat, p.at.lng], {
        radius: 8, color: "#fff", weight: 2, fillColor: COLOR[p.kind], fillOpacity: p.approx ? 0.45 : 0.95,
      }).addTo(m);
      dot.bindTooltip(`${p.name}<br><small>${KIND_LABEL[p.kind]}, ${p.city}${p.approx ? " (perkiraan)" : ""}</small>`);
      dot.on("click", () => pick.current(p.id));
      dots.current.set(p.id, dot);
    }
  }
  useEffect(() => { void import("leaflet").then(draw); }, [places]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    target.current = focus;
    const m = map.current;
    // A hidden map has no size yet and would fly to the wrong place; the resize watcher sets the view once it shows.
    if (focus && m && m.getSize().x > 0) m.flyTo([focus.lat, focus.lng], focus.zoom, { duration: 0.8 });
  }, [focus]);

  useEffect(() => {
    void import("leaflet").then((L) => {
      meDot.current?.remove();
      if (me && map.current) meDot.current = L.circleMarker([me.lat, me.lng], { radius: 9, color: "#fff", weight: 3, fillColor: "#f5e663", fillOpacity: 1 }).bindTooltip("Lokasimu").addTo(map.current);
    });
  }, [me]);

  useEffect(() => {
    dots.current.forEach((d, id) => d.setStyle({ radius: id === picked ? 12 : 8, weight: id === picked ? 3 : 2 }));
    const d = picked ? dots.current.get(picked) : null;
    if (d && map.current) { map.current.panTo(d.getLatLng()); d.openTooltip(); }
  }, [picked]);

  return <div ref={box} className="relative z-0 h-[22rem] w-full overflow-hidden rounded-2xl lg:h-[34rem]" role="region" aria-label="Peta layanan psikologi" />;
}

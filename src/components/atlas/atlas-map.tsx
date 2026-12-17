"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LMap, LayerGroup } from "leaflet";
import "leaflet/dist/leaflet.css";
import "./atlas.css";
import { PUNE } from "@/lib/atlas-data";

export type MapMarker = {
  id: string;
  kind: "friend" | "place" | "fav" | "concert" | "event" | "post";
  badge?: string;
  lat: number;
  lng: number;
  img?: string;
  title: string;
  sub?: string;
  /** Show the label bubble all the time instead of only on hover. */
  bubble?: boolean;
};

type Props = {
  markers: MapMarker[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  user: { lat: number; lng: number };
  fly: { lat: number; lng: number; zoom?: number; nonce: number } | null;
};

const BADGE: Partial<Record<MapMarker["kind"], string>> = { place: "☕", fav: "★", concert: "♪", event: "📅", post: "📍" };

function div(cls: string, text?: string) {
  const d = document.createElement("div");
  d.className = cls;
  if (text) d.textContent = text;
  return d;
}

function img(src?: string) {
  const i = document.createElement("img");
  if (src) i.src = src;
  i.alt = "";
  i.draggable = false;
  return i;
}

// Marker DOM is built with createElement/textContent (never HTML strings) because names come from user data.
function markerEl(m: MapMarker, selected: boolean) {
  const root = div(`am am-${m.kind}${selected ? " am-sel" : ""}`);
  if (m.kind === "friend") {
    root.append(img(m.img));
    return root;
  }
  const photo = div("am-photo");
  photo.append(img(m.img));
  root.append(photo, div("am-tail"), div("am-badge", m.badge ?? BADGE[m.kind]));
  return root;
}

function tipEl(m: MapMarker) {
  const root = document.createElement("div");
  const b = document.createElement("b");
  b.textContent = m.title;
  root.append(b);
  if (m.sub) {
    const s = document.createElement("span");
    s.textContent = m.sub;
    root.append(s);
  }
  return root;
}

export default function AtlasMap({ markers, selectedId, onSelect, user, fly }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LMap | null>(null);
  const layerRef = useRef<LayerGroup | null>(null);
  const LRef = useRef<typeof import("leaflet") | null>(null);
  const [ready, setReady] = useState(false);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  useEffect(() => {
    let cancelled = false;
    let ro: ResizeObserver | undefined;
    (async () => {
      const mod = await import("leaflet");
      const L = (mod as unknown as { default?: typeof mod }).default ?? mod;
      if (cancelled || !box.current) return;
      const map = L.map(box.current, { center: [PUNE.lat, PUNE.lng], zoom: 12, zoomControl: false, attributionControl: true });
      L.control.zoom({ position: "topleft" }).addTo(map);
      const carto = L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
        subdomains: "abcd",
        maxZoom: 19,
        attribution: "© OpenStreetMap · © CARTO",
      }).addTo(map);
      // If the CARTO tiles can't load (blocked network, ad blocker), switch to plain OpenStreetMap tiles.
      let failures = 0;
      carto.on("tileerror", () => {
        if (++failures === 3) {
          map.removeLayer(carto);
          L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors" }).addTo(map);
        }
      });
      setTimeout(() => map.invalidateSize(), 300);
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      LRef.current = L;
      ro = new ResizeObserver(() => map.invalidateSize());
      ro.observe(box.current);
      setReady(true);
    })();
    return () => {
      cancelled = true;
      ro?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const L = LRef.current;
    const layer = layerRef.current;
    if (!ready || !L || !layer) return;
    layer.clearLayers();
    L.circle([user.lat, user.lng], { radius: 1800, color: "#4f46e5", weight: 1, fillColor: "#6366f1", fillOpacity: 0.12, interactive: false }).addTo(layer);
    L.marker([user.lat, user.lng], {
      icon: L.divIcon({ className: "atlas-divicon", html: div("am-me"), iconSize: [18, 18], iconAnchor: [9, 9] }),
      interactive: false,
      zIndexOffset: 500,
    }).addTo(layer);
    for (const m of markers) {
      const selected = m.id === selectedId;
      const friend = m.kind === "friend";
      const size = friend ? 40 : 58;
      const marker = L.marker([m.lat, m.lng], {
        icon: L.divIcon({
          className: "atlas-divicon",
          html: markerEl(m, selected),
          iconSize: [size, size],
          iconAnchor: [size / 2, friend ? size / 2 : size],
        }),
        zIndexOffset: selected ? 1000 : 0,
      });
      marker.bindTooltip(tipEl(m), {
        permanent: !!m.bubble,
        direction: "top",
        offset: [0, friend ? -22 : -60],
        className: "atlas-tip",
        opacity: 1,
      });
      marker.on("click", () => onSelectRef.current(m.id));
      marker.addTo(layer);
    }
  }, [ready, markers, selectedId, user]);

  useEffect(() => {
    if (ready && fly) mapRef.current?.flyTo([fly.lat, fly.lng], fly.zoom ?? 15, { duration: 0.9 });
  }, [ready, fly]);

  return <div ref={box} className="atlas-map absolute inset-0" />;
}

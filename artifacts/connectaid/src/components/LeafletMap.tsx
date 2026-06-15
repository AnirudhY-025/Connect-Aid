import { useEffect, useRef } from "react";
import type { Location, Responder } from "@/types/emergency";

interface LeafletMapProps {
  userLocation: Location;
  responders?: Responder[];
  className?: string;
  zoom?: number;
}

const TYPE_CONFIG: Record<string, { color: string; emoji: string }> = {
  hospital: { color: "#ef4444", emoji: "🏥" },
  ambulance: { color: "#f97316", emoji: "🚑" },
  "police station": { color: "#3b82f6", emoji: "👮" },
  police: { color: "#3b82f6", emoji: "👮" },
  "fire station": { color: "#f97316", emoji: "🚒" },
  fire: { color: "#f97316", emoji: "🚒" },
  default: { color: "#6b7280", emoji: "📍" },
};

function getTypeConfig(type: string) {
  const key = type.toLowerCase();
  return TYPE_CONFIG[key] ?? TYPE_CONFIG.default;
}

export function LeafletMap({
  userLocation,
  responders = [],
  className = "",
  zoom = 13,
}: LeafletMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const map = L.map(mapRef.current!, {
        center: [userLocation.lat, userLocation.lng],
        zoom,
        zoomControl: true,
        attributionControl: true,
      });

      mapInstanceRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      const userIcon = L.divIcon({
        html: `<div style="
          width:20px;height:20px;border-radius:50%;
          background:#3b82f6;border:3px solid white;
          box-shadow:0 0 0 4px rgba(59,130,246,0.3),0 2px 6px rgba(0,0,0,0.4);
        "></div>`,
        className: "",
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
        .addTo(map)
        .bindPopup("<b>📍 Your Location</b>")
        .openPopup();

      responders.forEach((r) => {
        if (!r.location?.lat || !r.location?.lng) return;
        const cfg = getTypeConfig(r.type);

        const icon = L.divIcon({
          html: `<div style="
            width:36px;height:36px;border-radius:50%;
            background:${cfg.color};border:2px solid white;
            display:flex;align-items:center;justify-content:center;
            font-size:18px;box-shadow:0 2px 8px rgba(0,0,0,0.4);
            cursor:pointer;
          ">${cfg.emoji}</div>`,
          className: "",
          iconSize: [36, 36],
          iconAnchor: [18, 18],
          popupAnchor: [0, -20],
        });

        const popupContent = `
          <div style="min-width:200px;font-family:sans-serif">
            <strong style="font-size:14px">${r.name}</strong><br/>
            <span style="color:#6b7280;font-size:12px">${r.address}</span><br/>
            <div style="margin-top:6px;display:flex;gap:8px;font-size:12px">
              <span>📏 ${r.distance.toFixed(1)} km</span>
              ${r.eta ? `<span>⏱ ${r.eta}</span>` : ""}
              ${r.phone ? `<span>📞 ${r.phone}</span>` : ""}
            </div>
          </div>
        `;

        L.marker([r.location.lat, r.location.lng], { icon })
          .addTo(map)
          .bindPopup(popupContent);
      });

      if (responders.length > 0) {
        const allPoints = [
          [userLocation.lat, userLocation.lng] as [number, number],
          ...responders
            .filter((r) => r.location?.lat && r.location?.lng)
            .map((r) => [r.location.lat, r.location.lng] as [number, number]),
        ];
        if (allPoints.length > 1) {
          map.fitBounds(L.latLngBounds(allPoints), { padding: [40, 40] });
        }
      }
    })();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [userLocation.lat, userLocation.lng, zoom, responders]);

  return (
    <div
      ref={mapRef}
      className={`rounded-xl overflow-hidden border border-white/10 ${className}`}
      style={{ height: "400px", width: "100%" }}
    />
  );
}

import type { Responder } from "../types/emergency.js";
import { logger } from "./logger.js";

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const SERVICE_AMENITIES: Record<string, string[]> = {
  hospital: ["hospital"],
  ambulance: ["hospital"],
  "police station": ["police"],
  police: ["police"],
  "fire station": ["fire_station"],
  fire: ["fire_station"],
  medical: ["hospital"],
  disaster: ["fire_station"],
  general: ["hospital", "police"],
  "emergency services": ["hospital", "police"],
};

export async function findNearbyResponders(
  serviceType: string,
  latitude: number,
  longitude: number,
  radiusMeters: number = 10000,
  limit: number = 3
): Promise<Responder[]> {
  const key = serviceType.trim().toLowerCase();
  const amenities = SERVICE_AMENITIES[key] ?? ["hospital"];

  const nodeQueries = amenities
    .map(
      (a) => `
  node["amenity"="${a}"](around:${radiusMeters},${latitude},${longitude});
  way["amenity"="${a}"](around:${radiusMeters},${latitude},${longitude});`
    )
    .join("\n");

  const query = `[out:json][timeout:30];(\n${nodeQueries}\n);out center;`;

  logger.info({ serviceType, latitude, longitude }, "[Overpass] Querying for responders");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  let elements: any[] = [];
  try {
    const res = await fetch(OVERPASS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      logger.warn({ status: res.status }, "[Overpass] Non-200 response");
      return [];
    }

    const data = await res.json() as { elements: any[] };
    elements = data.elements ?? [];
  } catch (err) {
    clearTimeout(timeout);
    logger.error({ err }, "[Overpass] Request failed");
    return [];
  }

  const responders: Responder[] = elements
    .filter((el) => el.tags?.name)
    .map((el) => {
      const lat = el.lat ?? el.center?.lat ?? 0;
      const lng = el.lon ?? el.center?.lon ?? 0;
      const distance = haversine(latitude, longitude, lat, lng);
      const etaMin = Math.ceil((distance / 40) * 60);
      return {
        name: el.tags.name as string,
        address:
          (el.tags["addr:full"] as string) ||
          [el.tags["addr:street"], el.tags["addr:city"]]
            .filter(Boolean)
            .join(", ") ||
          "Address not available",
        distance: parseFloat(distance.toFixed(2)),
        type: serviceType,
        placeId: String(el.id),
        location: { lat, lng },
        phone:
          (el.tags["contact:phone"] as string) ||
          (el.tags.phone as string) ||
          undefined,
        hours: (el.tags.opening_hours as string) || "24/7",
        eta: `${etaMin} min`,
      } satisfies Responder;
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);

  logger.info(
    { count: responders.length, serviceType },
    "[Overpass] Responders found"
  );
  return responders;
}

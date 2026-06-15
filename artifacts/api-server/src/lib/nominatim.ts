import { logger } from "./logger.js";

export interface GeoAddress {
  street: string;
  area: string;
  city: string;
  state: string;
  formatted: string;
}

export async function reverseGeocode(lat: number, lng: number): Promise<GeoAddress> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "ConnectAidAI/1.0 (emergency-response)" },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) throw new Error(`Nominatim ${res.status}`);

    const data = await res.json() as {
      display_name?: string;
      address?: Record<string, string>;
    };

    const a = data.address ?? {};
    return {
      street: a.road || a.pedestrian || a.footway || "Unknown Street",
      area: a.suburb || a.neighbourhood || a.village || "Unknown Area",
      city: a.city || a.town || a.county || "Unknown City",
      state: a.state || "Unknown State",
      formatted: data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    };
  } catch (err) {
    clearTimeout(timeout);
    logger.warn({ err }, "[Nominatim] Reverse geocode failed, using coords");
    return {
      street: "Unknown Street",
      area: "Unknown Area",
      city: "Unknown City",
      state: "Unknown State",
      formatted: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    };
  }
}

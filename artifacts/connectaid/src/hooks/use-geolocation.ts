import { useState, useEffect, useCallback } from "react";
import type { Location } from "@/types/emergency";

export interface GeolocationState {
  location: Location | null;
  error: string | null;
  loading: boolean;
  permission: "granted" | "denied" | "prompt" | "unsupported";
}

export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    location: null,
    error: null,
    loading: false,
    permission: "prompt",
  });

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setState((s) => ({
        ...s,
        permission: "unsupported",
        error: "Geolocation is not supported by your browser.",
      }));
      return;
    }

    setState((s) => ({ ...s, loading: true, error: null }));

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setState({
          location: {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          },
          error: null,
          loading: false,
          permission: "granted",
        });
      },
      (err) => {
        setState((s) => ({
          ...s,
          loading: false,
          permission: err.code === 1 ? "denied" : "prompt",
          error:
            err.code === 1
              ? "Location access denied. Please enable it in browser settings."
              : "Unable to retrieve your location. Please try again.",
        }));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, []);

  useEffect(() => {
    requestLocation();
  }, [requestLocation]);

  return { ...state, requestLocation };
}

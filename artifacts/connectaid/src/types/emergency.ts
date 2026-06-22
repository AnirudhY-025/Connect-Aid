export interface Location {
  lat: number;
  lng: number;
  address?: string;
}

export interface Responder {
  name: string;
  address: string;
  distance: number;
  type: string;
  placeId: string;
  location: Location;
  phone?: string;
  email?: string;
  rating?: number;
  hours?: string;
  eta?: string;
  dispatchStatus?: string;
  isFallbackContact?: boolean;
}

export interface EmergencyAnalysis {
  category: string;
  severity: number;
  priority: "Low" | "Medium" | "High" | "Critical";
  recommendedServices: string[];
  reason: string;
  estimatedResponseTime: string;
  recommendations: string[];
  instructions: string[];
  confidence: number;
  victims: string;
  assessment: string;
}

export interface IncidentReport {
  type: string;
  severity: string;
  victims: string;
  requiredServices: string[];
  assessment: string;
}

export interface Alert {
  id: string;
  userId?: string;
  message: string;
  category: string;
  severity?: number;
  priority?: string;
  location: Location;
  responders: Responder[];
  dispatchedTo?: Responder;
  status: string;
  statusHistory: { status: string; timestamp: string }[];
  incidentReport?: IncidentReport;
  createdAt: string;
}

export type EmergencyCategory =
  | "Medical Emergency"
  | "Police Emergency"
  | "Fire Emergency"
  | "Road Accident"
  | "Disaster Emergency"
  | "General Emergency";

export const CATEGORY_COLORS: Record<string, string> = {
  "Medical Emergency": "#ef4444",
  "Police Emergency": "#3b82f6",
  "Fire Emergency": "#f97316",
  "Road Accident": "#eab308",
  "Disaster Emergency": "#8b5cf6",
  "General Emergency": "#6b7280",
};

export const CATEGORY_ICONS: Record<string, string> = {
  "Medical Emergency": "🏥",
  "Police Emergency": "👮",
  "Fire Emergency": "🔥",
  "Road Accident": "🚗",
  "Disaster Emergency": "⛈️",
  "General Emergency": "🆘",
};

export const SERVICE_ICONS: Record<string, string> = {
  Hospital: "🏥",
  Ambulance: "🚑",
  "Police Station": "👮",
  "Fire Station": "🚒",
};

export const STATUS_FLOW = ["active", "accepted", "on_the_way", "arrived", "resolved"];

export const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  accepted: "Accepted",
  on_the_way: "On The Way",
  arrived: "Arrived",
  resolved: "Resolved",
};

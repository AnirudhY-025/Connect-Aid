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
  priority?: number;
  hours?: string;
  dispatchStatus?: string;
  assignedService?: string;
  eta?: string;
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

export interface InsertAlert {
  userId?: string;
  message: string;
  category: string;
  severity?: number;
  priority?: string;
  location: Location;
  responders?: Responder[];
  dispatchedTo?: Responder;
  incidentReport?: IncidentReport;
}

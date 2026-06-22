import { randomUUID } from "crypto";
import type { Alert, InsertAlert } from "../types/emergency.js";

export interface IStorage {
  createAlert(alert: InsertAlert): Promise<Alert>;
  getAlert(id: string): Promise<Alert | undefined>;
  getAllAlerts(userId?: string): Promise<Alert[]>;
  updateAlertStatus(id: string, status: string): Promise<Alert | undefined>;
}

export class MemStorage implements IStorage {
  private alerts: Map<string, Alert> = new Map();

  async createAlert(data: InsertAlert): Promise<Alert> {
    const id = randomUUID();
    const alert: Alert = {
      id,
      userId: data.userId,
      message: data.message,
      category: data.category,
      severity: data.severity,
      priority: data.priority,
      location: data.location,
      responders: data.responders ?? [],
      dispatchedTo: data.dispatchedTo,
      status: "active",
      statusHistory: [{ status: "active", timestamp: new Date().toISOString() }],
      incidentReport: data.incidentReport,
      createdAt: new Date().toISOString(),
    };
    this.alerts.set(id, alert);
    return alert;
  }

  async getAlert(id: string): Promise<Alert | undefined> {
    return this.alerts.get(id);
  }

  async getAllAlerts(userId?: string): Promise<Alert[]> {
    return [...this.alerts.values()]
      .filter((a) => !userId || a.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async updateAlertStatus(id: string, status: string): Promise<Alert | undefined> {
    const alert = this.alerts.get(id);
    if (!alert) return undefined;
    const updated: Alert = {
      ...alert,
      status,
      statusHistory: [
        ...(alert.statusHistory ?? []),
        { status, timestamp: new Date().toISOString() },
      ],
    };
    this.alerts.set(id, updated);
    return updated;
  }
}

export const storage = new MemStorage();

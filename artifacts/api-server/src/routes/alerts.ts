import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { storage } from "../lib/storage.js";
import type { InsertAlert, Responder } from "../types/emergency.js";

const router: IRouter = Router();

const CATEGORY_PRIMARY_SERVICE: Record<string, string[]> = {
  "police emergency":    ["police station"],
  "medical emergency":  ["hospital", "ambulance"],
  "fire emergency":     ["fire station"],
  "road accident":      ["hospital", "ambulance", "police station"],
  "disaster emergency": ["fire station", "hospital"],
  "general emergency":  ["hospital", "police station"],
};

function pickDispatchTarget(category: string, responders: Responder[]): Responder | undefined {
  if (!responders.length) return undefined;
  const key = category.trim().toLowerCase();
  const preferred = CATEGORY_PRIMARY_SERVICE[key] ?? [];
  for (const svc of preferred) {
    const match = responders.find((r) => r.type.toLowerCase().includes(svc.toLowerCase()));
    if (match) return match;
  }
  return responders[0];
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const auth = getAuth(req);
  const userId = auth?.sessionClaims?.userId || auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  (req as any).userId = userId;
  next();
}

router.post("/alerts", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const body = req.body as InsertAlert;
  const userId = (req as any).userId as string;

  if (!body.message || !body.category || !body.location) {
    res.status(400).json({ error: "message, category, and location are required" });
    return;
  }

  const dispatchedTo = pickDispatchTarget(body.category, body.responders ?? []);
  req.log.info(
    { category: body.category, dispatchedTo: dispatchedTo?.name },
    "[dispatch] Auto-assigned nearest responder"
  );

  const alert = await storage.createAlert({ ...body, userId, dispatchedTo });
  res.status(201).json(alert);
});

router.get("/alerts", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).userId as string;
  const alerts = await storage.getAllAlerts(userId);
  res.json(alerts);
});

router.get("/alerts/:id", async (req: Request, res: Response): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const alert = await storage.getAlert(raw);
  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  res.json(alert);
});

router.patch("/alerts/:id/status", async (req: Request, res: Response): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const { status } = req.body as { status?: string };

  if (!status) {
    res.status(400).json({ error: "status is required" });
    return;
  }

  const alert = await storage.updateAlertStatus(raw, status);
  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  res.json(alert);
});

export default router;

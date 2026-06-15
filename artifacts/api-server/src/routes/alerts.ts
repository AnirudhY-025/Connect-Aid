import { Router, type IRouter } from "express";
import { storage } from "../lib/storage.js";
import type { InsertAlert } from "../types/emergency.js";

const router: IRouter = Router();

router.post("/alerts", async (req, res): Promise<void> => {
  const body = req.body as InsertAlert;

  if (!body.message || !body.category || !body.location) {
    res.status(400).json({ error: "message, category, and location are required" });
    return;
  }

  const alert = await storage.createAlert(body);
  res.status(201).json(alert);
});

router.get("/alerts", async (_req, res): Promise<void> => {
  const alerts = await storage.getAllAlerts();
  res.json(alerts);
});

router.get("/alerts/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const alert = await storage.getAlert(raw);
  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  res.json(alert);
});

router.patch("/alerts/:id/status", async (req, res): Promise<void> => {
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

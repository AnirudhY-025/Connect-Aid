import { Router, type IRouter } from "express";
import { analyzeEmergency } from "../lib/gemini.js";
import { findNearbyResponders } from "../lib/overpass.js";
import { reverseGeocode } from "../lib/nominatim.js";

const router: IRouter = Router();

router.post("/emergency/analyze", async (req, res): Promise<void> => {
  const { message, locationContext } = req.body as {
    message?: string;
    locationContext?: string;
  };

  if (!message || typeof message !== "string" || message.trim().length < 3) {
    res.status(400).json({ error: "Message is required (min 3 chars)" });
    return;
  }

  req.log.info({ len: message.length }, "[analyze] Processing");
  const analysis = await analyzeEmergency(message, locationContext);
  res.json(analysis);
});

router.post("/emergency/dispatch", async (req, res): Promise<void> => {
  const { message, locationContext } = req.body as {
    message?: string;
    locationContext?: string;
  };

  if (!message || typeof message !== "string" || message.trim().length < 3) {
    res.status(400).json({ error: "Message is required (min 3 chars)" });
    return;
  }

  const analysis = await analyzeEmergency(message, locationContext);
  const normCategory = (analysis.category || "").trim().toLowerCase();

  let dispatchServices: string[] = analysis.recommendedServices?.length
    ? analysis.recommendedServices
    : ["Hospital", "Police Station"];

  if (
    normCategory === "general emergency" ||
    normCategory === "general" ||
    normCategory === "emergency services"
  ) {
    dispatchServices = ["Hospital", "Police Station"];
  }

  res.json({
    dispatchServices,
    priority: analysis.priority,
    severity: analysis.severity,
    reason: analysis.reason,
    estimatedResponseTime: analysis.estimatedResponseTime,
    recommendations: analysis.recommendations,
    instructions: analysis.instructions,
    victims: analysis.victims,
    assessment: analysis.assessment,
    confidence: analysis.confidence,
    category: analysis.category,
  });
});

router.get("/emergency/responders", async (req, res): Promise<void> => {
  const { lat, lng, type } = req.query as {
    lat?: string;
    lng?: string;
    type?: string;
  };

  if (!lat || !lng) {
    res.status(400).json({ error: "lat and lng are required" });
    return;
  }

  const latitude = parseFloat(lat);
  const longitude = parseFloat(lng);

  if (isNaN(latitude) || isNaN(longitude)) {
    res.status(400).json({ error: "Invalid coordinates" });
    return;
  }

  const serviceType = type || "hospital";
  req.log.info({ latitude, longitude, serviceType }, "[responders] Searching");

  const responders = await findNearbyResponders(serviceType, latitude, longitude, 10000, 5);
  res.json(responders);
});

router.get("/location/geocode", async (req, res): Promise<void> => {
  const { lat, lng } = req.query as { lat?: string; lng?: string };

  if (!lat || !lng) {
    res.status(400).json({ error: "lat and lng are required" });
    return;
  }

  const latitude = parseFloat(lat);
  const longitude = parseFloat(lng);

  if (isNaN(latitude) || isNaN(longitude)) {
    res.status(400).json({ error: "Invalid coordinates" });
    return;
  }

  const address = await reverseGeocode(latitude, longitude);
  res.json(address);
});

export default router;

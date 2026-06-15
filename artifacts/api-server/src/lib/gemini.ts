import { GoogleGenAI } from "@google/genai";
import type { EmergencyAnalysis } from "../types/emergency.js";
import { logger } from "./logger.js";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function analyzeEmergency(
  message: string,
  locationContext?: string
): Promise<EmergencyAnalysis> {
  const systemPrompt = `You are an expert emergency response AI for India. Analyze the emergency and respond with structured JSON.

EMERGENCY CATEGORIES — use EXACTLY these strings:
- "Medical Emergency" → health, injury, unconscious, heart attack, stroke, bleeding, collapse
- "Police Emergency" → assault, robbery, theft, harassment, violence, crime, domestic violence
- "Fire Emergency" → fire, smoke, explosion, gas leak, burning
- "Road Accident" → vehicle collision, car crash, bike accident, traffic accident
- "Disaster Emergency" → flood, earthquake, building collapse, landslide
- "General Emergency" → only when truly no category fits

SEVERITY SCORE (integer 0–100):
  81–100 = Critical (life-threatening, immediate response)
  61–80  = High (urgent, serious risk)
  31–60  = Medium (needs attention)
  0–30   = Low (minor, non-urgent)

PRIORITY:
  severity ≥ 80 → "Critical"
  severity ≥ 60 → "High"
  severity ≥ 30 → "Medium"
  else → "Low"

REQUIRED SERVICES BY CATEGORY:
  Medical Emergency   → ["Hospital", "Ambulance"]
  Police Emergency    → ["Police Station"]
  Fire Emergency      → ["Fire Station", "Ambulance"]
  Road Accident       → ["Hospital", "Ambulance", "Police Station"]
  Disaster Emergency  → ["Fire Station", "Hospital", "Police Station"]
  General Emergency   → ["Hospital", "Police Station"]

Return ONLY valid JSON (no markdown) matching this exact schema:
{
  "category": string,
  "severity": integer 0-100,
  "priority": "Low"|"Medium"|"High"|"Critical",
  "recommendedServices": string[],
  "reason": string (1 sentence),
  "estimatedResponseTime": string (e.g. "5-10 minutes"),
  "recommendations": string[] (3-5 immediate actions),
  "instructions": string[] (3-5 first aid or safety steps),
  "confidence": integer 0-100,
  "victims": string (e.g. "1 unconscious person", "unknown"),
  "assessment": string (2-3 sentence clinical assessment)
}`;

  const input = locationContext
    ? `Location context: ${locationContext}\n\nEmergency report: ${message}`
    : message;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
      contents: [{ role: "user", parts: [{ text: input }] }],
    });

    const raw = (response.text || "{}").trim().replace(/^```json\n?/, "").replace(/```\n?$/, "");
    const analysis: EmergencyAnalysis = JSON.parse(raw);

    const normCategory = (analysis.category || "").trim().toLowerCase();
    if (
      normCategory === "general" ||
      normCategory === "emergency services" ||
      normCategory === "general emergency" ||
      !analysis.recommendedServices?.length
    ) {
      analysis.recommendedServices = ["Hospital", "Police Station"];
    }

    return analysis;
  } catch (err) {
    logger.error({ err }, "[Gemini] analyzeEmergency failed");
    return {
      category: "General Emergency",
      severity: 50,
      priority: "Medium",
      recommendedServices: ["Hospital", "Police Station"],
      reason: "Could not analyze message. Dispatching general emergency services.",
      estimatedResponseTime: "10-15 minutes",
      recommendations: ["Call 112 immediately", "Stay calm", "Stay at your location"],
      instructions: ["Do not move injured persons", "Apply pressure to wounds if any"],
      confidence: 30,
      victims: "Unknown",
      assessment: "Unable to assess due to analysis error. Emergency services dispatched.",
    };
  }
}

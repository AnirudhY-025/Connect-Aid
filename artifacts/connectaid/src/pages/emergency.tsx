import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic, MicOff, Send, MapPin, AlertTriangle, CheckCircle,
  Loader2, ChevronLeft, Phone, Clock, Users, Shield,
  Activity, Star, Navigation, Mail, MessageCircle
} from "lucide-react";
import { WaveformAnimation } from "@/components/WaveformAnimation";
import { LeafletMap } from "@/components/LeafletMap";
import { useGeolocation } from "@/hooks/use-geolocation";
import type { EmergencyAnalysis, Responder, Alert, Location } from "@/types/emergency";
import { CATEGORY_ICONS, CATEGORY_COLORS, SERVICE_ICONS } from "@/types/emergency";

const QUICK_TYPES = [
  { label: "Medical", icon: "🏥" },
  { label: "Police", icon: "👮" },
  { label: "Fire", icon: "🔥" },
  { label: "Road Accident", icon: "🚗" },
  { label: "Disaster", icon: "⛈️" },
];

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Medical: [
    "heart", "breathing", "breath", "unconscious", "collapsed", "collapse",
    "bleeding", "bleed", "injury", "injured", "hurt", "pain", "sick", "illness",
    "ambulance", "hospital", "stroke", "attack", "seizure", "overdose", "fell",
    "fall", "faint", "dizzy", "vomit", "chest", "not moving", "not breathing",
    "pulse", "wound", "fracture", "broken bone", "diabetic", "allergic", "choking",
    "burn", "scald", "pregnant", "labour", "delivery", "baby",
  ],
  Police: [
    "theft", "stolen", "steal", "stole", "robbery", "robbed", "rob", "burglary",
    "burglar", "assault", "assaulted", "attack", "attacked", "fight", "knife",
    "gun", "weapon", "harass", "harassment", "crime", "criminal", "murder",
    "missing", "kidnap", "kidnapped", "abduct", "rape", "fraud", "scam",
    "cheated", "domestic", "violence", "drunk", "trespassing", "break-in",
    "broke in", "vandalism", "threat", "threatened", "stalking", "hit me",
  ],
  Fire: [
    "fire", "smoke", "burning", "burn", "flames", "flame", "explosion",
    "exploded", "blast", "gas leak", "gas smell", "on fire", "caught fire",
    "house fire", "forest fire",
  ],
  "Road Accident": [
    "accident", "crash", "crashed", "collision", "collide", "vehicle", "car",
    "bike", "motorcycle", "truck", "bus", "auto", "hit and run", "road",
    "traffic", "rammed", "skidded", "overturned", "fell off road",
  ],
  Disaster: [
    "flood", "flooding", "flooded", "earthquake", "quake", "landslide",
    "cyclone", "storm", "hurricane", "tornado", "building collapse",
    "collapsed building", "tsunami", "sinkhole", "avalanche",
  ],
};

function detectCategoryFromText(text: string): string {
  const lower = text.toLowerCase();
  const scores: Record<string, number> = {};
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    scores[cat] = keywords.filter((kw) => lower.includes(kw)).length;
  }
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return best && best[1] > 0 ? best[0] : "";
}

function buildDispatchMessage(
  alert: Alert,
  analysis: EmergencyAnalysis | null,
  address: string
): string {
  const d = alert.dispatchedTo;
  const mapsLink = `https://www.google.com/maps?q=${alert.location.lat},${alert.location.lng}`;
  return [
    `🚨 EMERGENCY DISPATCH — ConnectAid AI`,
    ``,
    `Incident ID : ${alert.id.slice(0, 8).toUpperCase()}`,
    `Type        : ${alert.category}`,
    `Priority    : ${alert.priority ?? "Unknown"}`,
    ``,
    `📍 Location  : ${address || `${alert.location.lat.toFixed(5)}, ${alert.location.lng.toFixed(5)}`}`,
    `🗺 Maps Link  : ${mapsLink}`,
    ``,
    analysis ? `📋 Assessment : ${analysis.assessment}` : "",
    analysis ? `👤 Victims    : ${analysis.victims}` : "",
    ``,
    d
      ? `✅ Dispatched to: ${d.name} (${d.distance.toFixed(1)} km away, ETA ${d.eta ?? "unknown"})`
      : "⚠ No nearby responder auto-assigned — please respond to location above.",
    ``,
    `Please acknowledge receipt and respond immediately.`,
    `— ConnectAid AI Emergency System`,
  ]
    .filter((l) => l !== undefined)
    .join("\n");
}

type Step = "input" | "analyzing" | "results";

function PriorityBadge({ priority }: { priority: string }) {
  const colors: Record<string, string> = {
    Critical: "bg-red-500/20 text-red-400 border-red-500/50",
    High: "bg-orange-500/20 text-orange-400 border-orange-500/50",
    Medium: "bg-yellow-500/20 text-yellow-400 border-yellow-500/50",
    Low: "bg-green-500/20 text-green-400 border-green-500/50",
  };
  return (
    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${colors[priority] || colors.Medium}`}>
      {priority}
    </span>
  );
}

export default function Emergency() {
  const [searchParams] = useLocation();
  const { location, error: geoError, loading: geoLoading, permission, requestLocation } = useGeolocation();

  const [step, setStep] = useState<Step>("input");
  const [message, setMessage] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [autoDetected, setAutoDetected] = useState("");
  const [userOverrode, setUserOverrode] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [analysis, setAnalysis] = useState<EmergencyAnalysis | null>(null);
  const [responders, setResponders] = useState<Responder[]>([]);
  const [createdAlert, setCreatedAlert] = useState<Alert | null>(null);
  const [loadingResponders, setLoadingResponders] = useState(false);
  const [manualPhone, setManualPhone] = useState("");
  const [manualEmail, setManualEmail] = useState("");
  const [geocodedAddress, setGeocodedAddress] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const [interimText, setInterimText] = useState("");
  const finalTranscriptRef = useRef("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const type = params.get("type");
    if (type) setSelectedType(type);
  }, []);

  useEffect(() => {
    if (location) {
      fetch(`/api/location/geocode?lat=${location.lat}&lng=${location.lng}`)
        .then((r) => r.json())
        .then((data) => setGeocodedAddress(data.formatted || ""))
        .catch(() => {});
    }
  }, [location]);

  const handleMessageChange = (text: string) => {
    setMessage(text);
    if (!userOverrode) {
      const detected = detectCategoryFromText(text);
      setAutoDetected(detected);
      if (detected) setSelectedType(detected);
      else if (!userOverrode) setSelectedType("");
    }
  };

  const handleTypeClick = (label: string) => {
    if (selectedType === label) {
      setSelectedType("");
      setUserOverrode(false);
    } else {
      setSelectedType(label);
      setUserOverrode(true);
    }
  };

  const toggleVoice = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      setInterimText("");
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice recognition is not supported in this browser. Try Chrome or Edge.");
      return;
    }

    finalTranscriptRef.current = message;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-IN";
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsRecording(true);
      setError(null);
    };

    recognition.onresult = (e: any) => {
      let interim = "";
      let newFinal = finalTranscriptRef.current;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const transcript = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          newFinal = newFinal ? `${newFinal} ${transcript}` : transcript;
          finalTranscriptRef.current = newFinal;
        } else {
          interim += transcript;
        }
      }
      setMessage(finalTranscriptRef.current);
      setInterimText(interim);
      if (!userOverrode) {
        const combined = `${finalTranscriptRef.current} ${interim}`.trim();
        const detected = detectCategoryFromText(combined);
        setAutoDetected(detected);
        if (detected) setSelectedType(detected);
      }
    };

    recognition.onerror = (e: any) => {
      setIsRecording(false);
      setInterimText("");
      if (e.error === "not-allowed" || e.error === "permission-denied") {
        setError("Microphone access denied. Please allow microphone access in your browser settings and try again.");
      } else if (e.error === "no-speech") {
        setError("No speech detected. Make sure your microphone is working and try again.");
      } else if (e.error === "network") {
        setError("Network error during speech recognition. Check your connection and try again.");
      } else if (e.error !== "aborted") {
        setError(`Voice recognition error: ${e.error}. Try again.`);
      }
    };

    recognition.onend = () => {
      setIsRecording(false);
      setInterimText("");
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch {
      setError("Could not start voice recognition. Please try again.");
    }
  };

  const handleAnalyze = async () => {
    if (!message.trim() && !selectedType) {
      setError("Please describe the emergency or select a type.");
      return;
    }

    const fullMessage = selectedType && !message.trim()
      ? `${selectedType} emergency. Please respond.`
      : selectedType
        ? `${selectedType} emergency: ${message}`
        : message;

    setStep("analyzing");
    setError(null);

    try {
      const locationContext = geocodedAddress || (location ? `${location.lat},${location.lng}` : undefined);

      const res = await fetch("/api/emergency/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: fullMessage, locationContext }),
      });

      if (!res.ok) throw new Error("Analysis failed");
      const data: EmergencyAnalysis = await res.json();
      setAnalysis(data);
      setStep("results");

      if (location) {
        fetchResponders(data.recommendedServices, location);
      }
    } catch {
      setError("Analysis failed. Please try again or call 112 directly.");
      setStep("input");
    }
  };

  const fetchResponders = async (services: string[], loc: Location) => {
    setLoadingResponders(true);
    try {
      const all: Responder[] = [];
      await Promise.all(
        services.slice(0, 3).map(async (svc) => {
          const type = svc.toLowerCase();
          const res = await fetch(
            `/api/emergency/responders?lat=${loc.lat}&lng=${loc.lng}&type=${encodeURIComponent(type)}`
          );
          if (res.ok) {
            const data: Responder[] = await res.json();
            all.push(...data.map((r) => ({ ...r, type: svc })));
          }
        })
      );
      all.sort((a, b) => a.distance - b.distance);
      setResponders(all);
    } catch {
      setResponders([]);
    } finally {
      setLoadingResponders(false);
    }
  };

  const handleCreateAlert = async () => {
    if (!analysis || !location) return;

    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `${selectedType ? selectedType + ": " : ""}${message}`,
          category: analysis.category,
          severity: analysis.severity,
          priority: analysis.priority,
          location: { ...location, address: geocodedAddress },
          responders,
          incidentReport: {
            type: analysis.category,
            severity: `${analysis.severity}/100`,
            victims: analysis.victims,
            requiredServices: analysis.recommendedServices,
            assessment: analysis.assessment,
          },
        }),
      });
      if (res.ok) {
        const alert: Alert = await res.json();
        setCreatedAlert(alert);
      }
    } catch {
      setError("Failed to create incident. Please call 112.");
    }
  };

  const severityColor = analysis
    ? analysis.severity >= 80
      ? "#ef4444"
      : analysis.severity >= 60
        ? "#f97316"
        : analysis.severity >= 30
          ? "#eab308"
          : "#22c55e"
    : "#6b7280";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 pt-16">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={() => setStep("input")}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white">Report Emergency</h1>
            <p className="text-slate-400 text-sm">
              {step === "input" && "Describe your emergency for AI triage"}
              {step === "analyzing" && "AI is analyzing your emergency..."}
              {step === "results" && "Analysis complete — responders located"}
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === "input" && (
            <motion.div
              key="input"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-white font-semibold">Emergency Type</h2>
                  {autoDetected && !userOverrode && (
                    <span className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2.5 py-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Auto-detected from your description
                    </span>
                  )}
                  {userOverrode && selectedType && (
                    <span className="text-xs text-slate-400">
                      Manually selected · <button onClick={() => { setUserOverrode(false); handleMessageChange(message); }} className="text-slate-300 underline underline-offset-2 hover:text-white">reset</button>
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {QUICK_TYPES.map(({ label, icon }) => {
                    const isSelected = selectedType === label;
                    const isAutoThis = autoDetected === label && !userOverrode;
                    return (
                      <button
                        key={label}
                        onClick={() => handleTypeClick(label)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
                          isSelected && isAutoThis
                            ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300 ring-1 ring-emerald-500/30"
                            : isSelected
                            ? "bg-red-500/20 border-red-500/50 text-red-300"
                            : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        <span>{icon}</span>
                        {label}
                        {isAutoThis && isSelected && (
                          <span className="text-[10px] bg-emerald-500/20 text-emerald-400 rounded px-1 py-0.5 leading-none">AI</span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {!selectedType && !message && (
                  <p className="text-slate-500 text-xs mt-3">
                    Pick a type manually, or just describe the emergency below — we'll detect it automatically.
                  </p>
                )}
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-white font-semibold">Describe the Emergency</h2>
                  {isRecording && <WaveformAnimation bars={6} />}
                </div>

                <div className={`relative rounded-xl border transition-colors ${isRecording ? "border-red-500/50" : "border-white/10"}`}>
                  <textarea
                    value={message}
                    onChange={(e) => handleMessageChange(e.target.value)}
                    placeholder="Describe what's happening… (e.g., 'My phone was stolen' or 'Person collapsed')"
                    className="w-full bg-white/5 rounded-xl px-4 py-3 text-white placeholder-slate-500 text-sm resize-none focus:outline-none min-h-[100px]"
                  />
                  {interimText && (
                    <div className="px-4 pb-3 text-slate-400 text-sm italic">
                      {interimText}
                      <span className="inline-block w-1.5 h-4 bg-slate-400 ml-1 align-middle animate-pulse rounded-sm" />
                    </div>
                  )}
                </div>

                {isRecording && (
                  <p className="text-red-400 text-xs mt-2 flex items-center gap-1.5">
                    <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    Listening… speak clearly, then tap Stop when done
                  </p>
                )}

                <div className="flex items-center justify-between mt-3">
                  <button
                    onClick={toggleVoice}
                    type="button"
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                      isRecording
                        ? "bg-red-500/30 border border-red-500/50 text-red-300 hover:bg-red-500/40"
                        : "bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    {isRecording ? "Stop recording" : "Tap to speak"}
                  </button>

                  <div className="flex items-center gap-2">
                    {location ? (
                      <span className="text-emerald-400 text-xs flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> Location ready
                      </span>
                    ) : (
                      <button
                        onClick={requestLocation}
                        className="text-slate-400 text-xs flex items-center gap-1 hover:text-white"
                      >
                        <MapPin className="w-3 h-3" />
                        {geoLoading ? "Getting location..." : "Get location"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleAnalyze}
                  disabled={!message.trim() && !selectedType}
                  className="flex-1 flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-4 rounded-xl font-semibold text-lg transition-colors"
                >
                  <Send className="w-5 h-5" />
                  Analyze Emergency
                </button>
                <a
                  href="tel:112"
                  className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 border border-white/20 text-white px-6 py-4 rounded-xl font-semibold transition-colors"
                >
                  <Phone className="w-5 h-5" />
                  Call 112
                </a>
              </div>

              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-amber-300 text-sm">
                <AlertTriangle className="w-4 h-4 inline mr-2" />
                For life-threatening emergencies, call <strong>112</strong> immediately.
              </div>
            </motion.div>
          )}

          {step === "analyzing" && (
            <motion.div
              key="analyzing"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="text-center py-24 space-y-6"
            >
              <div className="relative w-24 h-24 mx-auto">
                <div className="absolute inset-0 rounded-full border-4 border-red-500/20" />
                <div className="absolute inset-0 rounded-full border-t-4 border-red-500 animate-spin" />
                <div className="absolute inset-3 rounded-full bg-red-500/10 flex items-center justify-center">
                  <Brain className="w-8 h-8 text-red-400" />
                </div>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">AI Analyzing Emergency</h2>
                <p className="text-slate-400">Gemini is assessing severity and finding nearby responders...</p>
              </div>
              <div className="flex justify-center gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-1"><Shield className="w-4 h-4" /> Categorizing</span>
                <span className="flex items-center gap-1"><Activity className="w-4 h-4" /> Risk assessment</span>
                <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> Finding responders</span>
              </div>
            </motion.div>
          )}

          {step === "results" && analysis && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{CATEGORY_ICONS[analysis.category] || "🆘"}</span>
                    <div>
                      <h2 className="text-white font-bold text-xl">{analysis.category}</h2>
                      <p className="text-slate-400 text-sm mt-0.5">{analysis.reason}</p>
                    </div>
                  </div>
                  <PriorityBadge priority={analysis.priority} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                  <div className="bg-white/5 rounded-xl p-3 text-center">
                    <div className="text-white font-bold text-sm">{analysis.estimatedResponseTime}</div>
                    <div className="text-slate-400 text-xs mt-0.5">Response ETA</div>
                  </div>
                  <div className="bg-white/5 rounded-xl p-3 text-center">
                    <div className="text-white font-bold text-sm">{analysis.confidence}%</div>
                    <div className="text-slate-400 text-xs mt-0.5">AI Confidence</div>
                  </div>
                  <div className="bg-white/5 rounded-xl p-3 text-center">
                    <div className="text-white font-bold text-sm truncate">{analysis.victims}</div>
                    <div className="text-slate-400 text-xs mt-0.5">Victims</div>
                  </div>
                </div>

                <div className="mb-5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-slate-300 text-xs font-medium">Threat Level</span>
                    <span className="text-xs font-bold" style={{ color: severityColor }}>
                      {analysis.priority}
                    </span>
                  </div>
                  <div className="h-3 w-full bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${analysis.severity}%`,
                        background: `linear-gradient(90deg, #22c55e, ${severityColor})`,
                      }}
                    />
                  </div>
                  <div className="flex justify-between mt-1 text-[10px] text-slate-600">
                    <span>Low</span><span>Medium</span><span>High</span><span>Critical</span>
                  </div>
                </div>

                <div className="mb-4">
                  <div className="text-slate-300 text-sm font-medium mb-2">Required Services</div>
                  <div className="flex flex-wrap gap-2">
                    {analysis.recommendedServices.map((svc) => (
                      <span key={svc} className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-slate-300">
                        {SERVICE_ICONS[svc] || "🆘"} {svc}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="text-slate-400 text-sm bg-white/5 rounded-xl p-3">
                  <strong className="text-slate-200">Assessment: </strong>
                  {analysis.assessment}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
                  <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-400" /> Immediate Actions
                  </h3>
                  <ul className="space-y-2">
                    {analysis.recommendations.map((rec, i) => (
                      <li key={i} className="text-slate-300 text-sm flex items-start gap-2">
                        <span className="text-red-400 font-bold mt-0.5">{i + 1}.</span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
                  <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-blue-400" /> First Aid Instructions
                  </h3>
                  <ul className="space-y-2">
                    {analysis.instructions.map((inst, i) => (
                      <li key={i} className="text-slate-300 text-sm flex items-start gap-2">
                        <span className="text-blue-400 font-bold mt-0.5">{i + 1}.</span>
                        {inst}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-white font-semibold flex items-center gap-2">
                    <Navigation className="w-4 h-4 text-emerald-400" />
                    Nearby Responders
                  </h3>
                  {loadingResponders && (
                    <span className="flex items-center gap-1.5 text-slate-400 text-xs">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Locating...
                    </span>
                  )}
                </div>

                {!location ? (
                  <div className="text-center py-6 text-slate-400 text-sm">
                    <MapPin className="w-6 h-6 mx-auto mb-2 opacity-50" />
                    Enable location to find nearby hospitals, police &amp; fire stations.
                  </div>
                ) : (
                  <>
                    <LeafletMap userLocation={location} responders={responders} className="mb-5" />

                    {responders.length === 0 && !loadingResponders ? (
                      <div className="text-center py-5 text-slate-400 text-sm">
                        <MapPin className="w-5 h-5 mx-auto mb-1.5 opacity-40" />
                        No responders found nearby. Call <strong className="text-white">112</strong> directly.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {(() => {
                          const maxDist = Math.max(...responders.map((r) => r.distance), 1);
                          const TYPE_COLORS: Record<string, string> = {
                            Hospital: "text-blue-400 bg-blue-500/10 border-blue-500/20",
                            Ambulance: "text-blue-400 bg-blue-500/10 border-blue-500/20",
                            "Police Station": "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
                            "Fire Station": "text-orange-400 bg-orange-500/10 border-orange-500/20",
                          };
                          const BAR_COLORS: Record<string, string> = {
                            Hospital: "bg-blue-500",
                            Ambulance: "bg-blue-500",
                            "Police Station": "bg-yellow-500",
                            "Fire Station": "bg-orange-500",
                          };
                          return responders.map((r, i) => {
                            const barPct = Math.max(8, Math.round((1 - r.distance / maxDist) * 100));
                            const typeColor = TYPE_COLORS[r.type] || "text-slate-300 bg-white/5 border-white/10";
                            const barColor = BAR_COLORS[r.type] || "bg-slate-500";
                            const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${r.location.lat},${r.location.lng}`;
                            return (
                              <div key={i} className="bg-white/5 border border-white/8 rounded-xl p-4 hover:bg-white/8 transition-colors">
                                <div className="flex items-start gap-3">
                                  <span className="text-2xl mt-0.5 shrink-0">{SERVICE_ICONS[r.type] || "📍"}</span>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap mb-1">
                                      <span className="text-white font-semibold text-sm leading-tight">{r.name}</span>
                                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${typeColor}`}>
                                        {r.type}
                                      </span>
                                      {i === 0 && (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                                          Nearest
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-slate-400 text-xs mb-2 truncate">{r.address}</div>

                                    <div className="flex items-center gap-2 mb-2">
                                      <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                        <div
                                          className={`h-full rounded-full ${barColor} transition-all`}
                                          style={{ width: `${barPct}%` }}
                                        />
                                      </div>
                                      <span className="text-white font-bold text-sm tabular-nums shrink-0">
                                        {r.distance.toFixed(1)} km
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-3 flex-wrap">
                                      {r.eta && (
                                        <span className="flex items-center gap-1 text-xs text-slate-400">
                                          <Clock className="w-3 h-3" /> {r.eta} away
                                        </span>
                                      )}
                                      {r.hours && (
                                        <span className="text-xs text-slate-500">{r.hours}</span>
                                      )}
                                      {r.phone && (
                                        <a
                                          href={`tel:${r.phone}`}
                                          className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                                        >
                                          <Phone className="w-3 h-3" /> {r.phone}
                                        </a>
                                      )}
                                      <a
                                        href={mapsUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 ml-auto"
                                      >
                                        <Navigation className="w-3 h-3" /> Directions
                                      </a>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    )}
                  </>
                )}
              </div>

              {createdAlert ? (
                <div className="rounded-2xl overflow-hidden border border-emerald-500/30">
                  <div className="bg-emerald-500/10 px-5 py-4 flex items-center gap-3 border-b border-emerald-500/20">
                    <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <h3 className="text-emerald-400 font-bold">Alert Dispatched</h3>
                      <p className="text-slate-400 text-xs">
                        Incident ID: <code className="text-emerald-300 font-mono">{createdAlert.id.slice(0, 8).toUpperCase()}</code>
                        {" · "}Tracking live in EOC Dashboard
                      </p>
                    </div>
                  </div>

                  {createdAlert.dispatchedTo ? (
                    <div className="bg-white/3 px-5 py-4">
                      <p className="text-slate-400 text-xs font-medium uppercase tracking-wide mb-3">
                        Auto-dispatched to nearest responder
                      </p>
                      <div className="flex items-start gap-3">
                        <span className="text-3xl mt-0.5 shrink-0">
                          {SERVICE_ICONS[createdAlert.dispatchedTo.type] || "📍"}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-white font-bold text-base leading-tight">
                            {createdAlert.dispatchedTo.name}
                          </div>
                          <div className="text-slate-400 text-xs mt-0.5 mb-2 truncate">
                            {createdAlert.dispatchedTo.address}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <span className="flex items-center gap-1.5 bg-white/5 rounded-lg px-2.5 py-1.5 text-xs text-white font-medium">
                              <MapPin className="w-3 h-3 text-emerald-400" />
                              {createdAlert.dispatchedTo.distance.toFixed(1)} km away
                            </span>
                            {createdAlert.dispatchedTo.eta && (
                              <span className="flex items-center gap-1.5 bg-white/5 rounded-lg px-2.5 py-1.5 text-xs text-white font-medium">
                                <Clock className="w-3 h-3 text-blue-400" />
                                ETA: {createdAlert.dispatchedTo.eta}
                              </span>
                            )}
                            {createdAlert.dispatchedTo.phone && (
                              <a href={`tel:${createdAlert.dispatchedTo.phone}`}
                                className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-2.5 py-1.5 text-xs text-emerald-300 font-medium hover:bg-emerald-500/20 transition-colors"
                              >
                                <Phone className="w-3 h-3" />
                                {createdAlert.dispatchedTo.phone}
                                {createdAlert.dispatchedTo.isFallbackContact && (
                                  <span className="text-slate-500 font-normal ml-1">(national helpline)</span>
                                )}
                              </a>
                            )}
                            {createdAlert.dispatchedTo.email && (
                              <a href={`mailto:${createdAlert.dispatchedTo.email}`}
                                className="flex items-center gap-1.5 bg-blue-500/10 border border-blue-500/25 rounded-lg px-2.5 py-1.5 text-xs text-blue-300 font-medium hover:bg-blue-500/20 transition-colors"
                              >
                                <Mail className="w-3 h-3" />
                                {createdAlert.dispatchedTo.email}
                              </a>
                            )}
                          </div>
                          {createdAlert.dispatchedTo.isFallbackContact && (
                            <p className="text-amber-400/70 text-[11px] mt-2 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              This station has no direct contact listed on OpenStreetMap. Using national helpline number.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white/3 px-5 py-4 text-slate-400 text-sm">
                      No nearby responders found automatically. Please call <strong className="text-white">112</strong> directly.
                    </div>
                  )}

                  {/* Send details section */}
                  {(() => {
                    const d = createdAlert.dispatchedTo;
                    const resolvedPhone = manualPhone.trim() || (d?.isFallbackContact ? "" : d?.phone ?? "");
                    const resolvedEmail = manualEmail.trim() || (d?.isFallbackContact ? "" : d?.email ?? "");
                    const msg = buildDispatchMessage(createdAlert, analysis, geocodedAddress);
                    const waNum = resolvedPhone.replace(/\D/g, "");
                    const waUrl = waNum
                      ? `https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`
                      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
                    const subject = encodeURIComponent(`🚨 Emergency Dispatch — ${createdAlert.category} [${createdAlert.id.slice(0, 8).toUpperCase()}]`);
                    const mailUrl = `mailto:${resolvedEmail}?subject=${subject}&body=${encodeURIComponent(msg)}`;
                    const noContact = !resolvedPhone && !resolvedEmail;
                    return (
                      <div className="bg-white/3 px-5 py-4 border-t border-white/5 space-y-3">
                        <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">
                          Send incident details to station
                        </p>

                        {(d?.isFallbackContact || !d?.phone || !d?.email) && (
                          <div className="space-y-2">
                            <p className="text-slate-500 text-xs">
                              Station contact not on OpenStreetMap. Enter their number/email to send directly:
                            </p>
                            <div className="flex gap-2">
                              <input
                                type="tel"
                                value={manualPhone}
                                onChange={(e) => setManualPhone(e.target.value)}
                                placeholder="Station phone / WhatsApp"
                                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-white/20"
                              />
                              <input
                                type="email"
                                value={manualEmail}
                                onChange={(e) => setManualEmail(e.target.value)}
                                placeholder="Station email (optional)"
                                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-white/20"
                              />
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-2 bg-green-500/15 hover:bg-green-500/25 border border-green-500/30 text-green-300 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" />
                            {waNum ? "WhatsApp" : "WhatsApp (pick contact)"}
                          </a>
                          <a
                            href={mailUrl}
                            className="flex items-center justify-center gap-2 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-300 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                          >
                            <Mail className="w-4 h-4" />
                            {resolvedEmail ? "Email" : "Email (enter address)"}
                          </a>
                        </div>
                        {noContact && (
                          <p className="text-slate-600 text-[11px] text-center">
                            Enter a number above or click WhatsApp to choose the contact manually
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  <div className="bg-white/3 px-5 py-3 border-t border-white/5 flex gap-3">
                    <a
                      href="/responder"
                      className="flex-1 flex items-center justify-center gap-2 bg-white/8 hover:bg-white/12 border border-white/10 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                    >
                      <Activity className="w-4 h-4" /> Track in EOC Dashboard
                    </a>
                    <a
                      href="tel:112"
                      className="flex items-center justify-center gap-2 bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                    >
                      <Phone className="w-4 h-4" /> Call 112
                    </a>
                  </div>
                </div>
              ) : (
                <div className="flex gap-3">
                  <button
                    onClick={handleCreateAlert}
                    disabled={!location}
                    className="flex-1 flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white px-6 py-4 rounded-xl font-semibold transition-colors"
                  >
                    <AlertTriangle className="w-5 h-5" />
                    Dispatch Nearest Responder
                  </button>
                  <a
                    href="tel:112"
                    className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 border border-white/20 text-white px-6 py-4 rounded-xl font-semibold transition-colors"
                  >
                    <Phone className="w-5 h-5" />
                    Call 112
                  </a>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Brain(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} {...props}>
      <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
      <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
      <path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4" />
      <path d="M17.599 6.5a3 3 0 0 0 .399-1.375" />
      <path d="M6.003 5.125A3 3 0 0 0 6.401 6.5" />
      <path d="M3.477 10.896a4 4 0 0 1 .585-.396" />
      <path d="M19.938 10.5a4 4 0 0 1 .585.396" />
      <path d="M6 18a4 4 0 0 1-1.967-.516" />
      <path d="M19.967 17.484A4 4 0 0 1 18 18" />
    </svg>
  );
}

import { Link } from "wouter";
import { motion } from "framer-motion";
import { Shield, AlertTriangle, Phone, MapPin, Brain, Zap, Activity, BarChart3, History, ChevronRight, Heart } from "lucide-react";
import { useGeolocation } from "@/hooks/use-geolocation";
import { useEffect, useState } from "react";
import type { Alert } from "@/types/emergency";

const EMERGENCY_TYPES = [
  { icon: "🏥", label: "Medical", color: "from-red-500 to-rose-600", desc: "Heart attack, injury, unconscious" },
  { icon: "👮", label: "Police", color: "from-blue-500 to-blue-700", desc: "Assault, robbery, violence" },
  { icon: "🔥", label: "Fire", color: "from-orange-500 to-red-600", desc: "Fire, gas leak, explosion" },
  { icon: "🚗", label: "Road Accident", color: "from-yellow-500 to-amber-600", desc: "Vehicle crash, collision" },
  { icon: "⛈️", label: "Disaster", color: "from-purple-500 to-violet-700", desc: "Flood, earthquake, collapse" },
  { icon: "🆘", label: "General", color: "from-slate-500 to-slate-700", desc: "Other emergency help" },
];

const HOW_IT_WORKS = [
  { step: "1", icon: Brain, title: "Describe Emergency", desc: "Type or speak your emergency in any language. Our AI understands and categorizes instantly." },
  { step: "2", icon: MapPin, title: "AI Analyzes & Locates", desc: "Gemini AI assesses severity, priority, and finds real nearby responders using OpenStreetMap data." },
  { step: "3", icon: Zap, title: "Instant Dispatch", desc: "View hospitals, police stations, and fire brigades on an interactive map with live ETAs." },
];

export default function Landing() {
  const { location, permission } = useGeolocation();
  const [recentAlerts, setRecentAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    fetch("/api/alerts")
      .then((r) => r.json())
      .then((data: Alert[]) => setRecentAlerts(data.slice(0, 3)))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950/20 to-slate-900 pt-16">
      <section className="relative max-w-7xl mx-auto px-4 pt-20 pb-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 rounded-full px-4 py-1.5 text-sm font-medium mb-6">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            AI-Powered Emergency Response
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
            ConnectAid{" "}
            <span className="bg-gradient-to-r from-red-400 to-orange-400 bg-clip-text text-transparent">
              AI
            </span>
          </h1>

          <p className="text-xl text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed">
            Intelligent emergency dispatch powered by Gemini AI. Report emergencies, find responders
            on a live map, and get real-time incident tracking.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6">
            <Link href="/emergency">
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-8 py-4 rounded-xl font-semibold text-lg shadow-lg shadow-red-500/30 transition-colors"
              >
                <AlertTriangle className="w-5 h-5" />
                Report Emergency
                <ChevronRight className="w-4 h-4" />
              </motion.button>
            </Link>
            <Link href="/responder">
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/15 border border-white/20 text-white px-8 py-4 rounded-xl font-semibold text-lg backdrop-blur-sm transition-colors"
              >
                <Activity className="w-5 h-5" />
                EOC Dashboard
              </motion.button>
            </Link>
          </div>

          {permission === "granted" && location && (
            <div className="inline-flex items-center gap-2 text-emerald-400 text-sm">
              <MapPin className="w-4 h-4" />
              Location detected — ready for emergency response
            </div>
          )}
        </motion.div>

        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-500/5 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl" />
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-center text-3xl font-bold text-white mb-4">Emergency Categories</h2>
        <p className="text-center text-slate-400 mb-12">Our AI recognizes and responds to all major emergency types</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {EMERGENCY_TYPES.map((cat) => (
            <Link key={cat.label} href={`/emergency?type=${encodeURIComponent(cat.label)}`}>
              <motion.div
                whileHover={{ scale: 1.03, y: -2 }}
                className="group cursor-pointer bg-white/5 border border-white/10 rounded-2xl p-6 hover:border-white/20 hover:bg-white/8 transition-all"
              >
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${cat.color} flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform`}>
                  {cat.icon}
                </div>
                <h3 className="text-white font-semibold mb-1">{cat.label}</h3>
                <p className="text-slate-400 text-sm">{cat.desc}</p>
              </motion.div>
            </Link>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-center text-3xl font-bold text-white mb-4">How It Works</h2>
        <p className="text-center text-slate-400 mb-12">Fast, intelligent emergency response in three steps</p>
        <div className="grid md:grid-cols-3 gap-8">
          {HOW_IT_WORKS.map(({ step, icon: Icon, title, desc }) => (
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center"
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-red-500/20 to-orange-500/20 border border-red-500/30 flex items-center justify-center mx-auto mb-4">
                <Icon className="w-8 h-8 text-red-400" />
              </div>
              <div className="text-red-400 text-sm font-bold mb-2">STEP {step}</div>
              <h3 className="text-white font-bold text-lg mb-2">{title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {recentAlerts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-16">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-white">Recent Incidents</h2>
            <Link href="/history" className="text-red-400 hover:text-red-300 text-sm font-medium flex items-center gap-1">
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {recentAlerts.map((alert) => (
              <div key={alert.id} className="bg-white/5 border border-white/10 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-medium text-white">{alert.category}</span>
                  <span className={`ml-auto text-xs px-2 py-0.5 rounded-full ${
                    alert.status === "resolved"
                      ? "bg-green-500/20 text-green-400"
                      : "bg-red-500/20 text-red-400"
                  }`}>
                    {alert.status}
                  </span>
                </div>
                <p className="text-slate-400 text-sm line-clamp-2">{alert.message}</p>
                <p className="text-slate-500 text-xs mt-2">
                  {new Date(alert.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { icon: Brain, label: "AI-Powered Triage", desc: "Gemini 2.5 Flash" },
            { icon: MapPin, label: "Free Maps", desc: "OpenStreetMap" },
            { icon: Phone, label: "Emergency Hotline", desc: "India 112" },
            { icon: Heart, label: "Always Available", desc: "24/7 Response" },
          ].map(({ icon: Icon, label, desc }) => (
            <div key={label} className="text-center">
              <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-3">
                <Icon className="w-6 h-6 text-red-400" />
              </div>
              <div className="text-white font-semibold text-sm">{label}</div>
              <div className="text-slate-500 text-xs mt-0.5">{desc}</div>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/10 py-8 text-center text-slate-500 text-sm">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Shield className="w-4 h-4 text-red-400" />
          <span className="text-white font-medium">ConnectAid AI</span>
        </div>
        <p>AI-powered emergency response ecosystem • For emergencies call 112</p>
      </footer>
    </div>
  );
}

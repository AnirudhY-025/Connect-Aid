import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, Clock, MapPin, ChevronRight, RefreshCw,
  AlertTriangle, CheckCircle, Users, ArrowRight, Phone
} from "lucide-react";
import type { Alert } from "@/types/emergency";
import { CATEGORY_ICONS, STATUS_LABELS, STATUS_FLOW } from "@/types/emergency";

const STATUS_TRANSITIONS: Record<string, string> = {
  active: "accepted",
  accepted: "on_the_way",
  on_the_way: "arrived",
  arrived: "resolved",
};

const STATUS_COLORS: Record<string, string> = {
  active: "bg-red-500/20 text-red-400 border-red-500/30",
  accepted: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  on_the_way: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  arrived: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  resolved: "bg-green-500/20 text-green-400 border-green-500/30",
};

const CATEGORY_FILTER_TABS = ["All", "Medical", "Police", "Fire", "Road Accident", "Disaster"];

function AlertCard({ alert, onStatusUpdate }: { alert: Alert; onStatusUpdate: (id: string, status: string) => void }) {
  const nextStatus = STATUS_TRANSITIONS[alert.status];
  const isResolved = alert.status === "resolved";
  const [updating, setUpdating] = useState(false);

  const handleUpdate = async () => {
    if (!nextStatus || updating) return;
    setUpdating(true);
    await onStatusUpdate(alert.id, nextStatus);
    setUpdating(false);
  };

  const severityPct = alert.severity ?? (alert.incidentReport ? 60 : 50);
  const severityColor =
    severityPct >= 80 ? "bg-red-500" : severityPct >= 60 ? "bg-orange-500" : severityPct >= 30 ? "bg-yellow-500" : "bg-green-500";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{CATEGORY_ICONS[alert.category] || "🆘"}</span>
          <div>
            <h3 className="text-white font-semibold">{alert.category}</h3>
            <p className="text-slate-400 text-xs mt-0.5">
              {new Date(alert.createdAt).toLocaleString()} • ID: {alert.id.slice(0, 8)}
            </p>
          </div>
        </div>
        <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${STATUS_COLORS[alert.status] || STATUS_COLORS.active}`}>
          {STATUS_LABELS[alert.status] || alert.status}
        </span>
      </div>

      <p className="text-slate-300 text-sm bg-white/5 rounded-xl px-3 py-2 line-clamp-2">
        {alert.message}
      </p>

      <div className="grid grid-cols-2 gap-3 text-sm">
        {alert.incidentReport && (
          <>
            <div className="bg-white/5 rounded-xl p-3">
              <div className="text-slate-400 text-xs mb-1 flex items-center gap-1">
                <Users className="w-3 h-3" /> Victims
              </div>
              <div className="text-white font-medium">{alert.incidentReport.victims}</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3">
              <div className="text-slate-400 text-xs mb-1">Services Required</div>
              <div className="text-white font-medium text-xs">
                {alert.incidentReport.requiredServices?.join(", ") || "—"}
              </div>
            </div>
          </>
        )}
        {alert.location && (
          <div className="bg-white/5 rounded-xl p-3 col-span-2">
            <div className="text-slate-400 text-xs mb-1 flex items-center gap-1">
              <MapPin className="w-3 h-3" /> Location
            </div>
            <div className="text-white font-medium text-xs">
              {alert.location.address || `${alert.location.lat?.toFixed(4)}, ${alert.location.lng?.toFixed(4)}`}
            </div>
          </div>
        )}
      </div>

      {severityPct > 0 && (
        <div>
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Severity</span>
            <span>{severityPct}/100</span>
          </div>
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className={`h-full rounded-full ${severityColor}`} style={{ width: `${severityPct}%` }} />
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 mt-1">
        <div className="flex-1 flex items-center gap-1">
          {STATUS_FLOW.map((s, i) => (
            <div key={s} className="flex items-center gap-1">
              <div className={`w-2 h-2 rounded-full ${
                STATUS_FLOW.indexOf(alert.status) >= i ? severityColor : "bg-white/10"
              }`} />
              {i < STATUS_FLOW.length - 1 && <div className="w-4 h-px bg-white/10" />}
            </div>
          ))}
        </div>

        {!isResolved && nextStatus && (
          <button
            onClick={handleUpdate}
            disabled={updating}
            className="flex items-center gap-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-300 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
          >
            {updating ? (
              <RefreshCw className="w-3 h-3 animate-spin" />
            ) : (
              <ArrowRight className="w-3 h-3" />
            )}
            Mark {STATUS_LABELS[nextStatus]}
          </button>
        )}

        {isResolved && (
          <span className="flex items-center gap-1 text-green-400 text-xs">
            <CheckCircle className="w-3 h-3" /> Resolved
          </span>
        )}
      </div>
    </motion.div>
  );
}

export default function Responder() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("All");
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await fetch("/api/alerts");
      if (res.ok) {
        const data: Alert[] = await res.json();
        setAlerts(data);
        setLastUpdated(new Date());
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 5000);
    return () => clearInterval(interval);
  }, [fetchAlerts]);

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/alerts/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const updated: Alert = await res.json();
        setAlerts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      }
    } catch {
      // silent
    }
  };

  const filtered = alerts.filter((a) => {
    if (activeFilter === "All") return true;
    return a.category.toLowerCase().includes(activeFilter.toLowerCase());
  });

  const stats = {
    total: alerts.length,
    active: alerts.filter((a) => a.status === "active").length,
    critical: alerts.filter((a) => (a.severity ?? 0) >= 80).length,
    resolved: alerts.filter((a) => a.status === "resolved").length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 pt-16">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white">EOC Dashboard</h1>
            <p className="text-slate-400 text-sm mt-1">
              Emergency Operations Centre • Auto-refreshes every 5s
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-slate-500 text-xs">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
            <button
              onClick={fetchAlerts}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Incidents", value: stats.total, icon: Activity, color: "text-white" },
            { label: "Active", value: stats.active, icon: AlertTriangle, color: "text-red-400" },
            { label: "Critical", value: stats.critical, icon: AlertTriangle, color: "text-orange-400" },
            { label: "Resolved", value: stats.resolved, icon: CheckCircle, color: "text-green-400" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Icon className={`w-4 h-4 ${color}`} />
                <span className="text-slate-400 text-xs">{label}</span>
              </div>
              <div className={`text-3xl font-bold ${color}`}>{value}</div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
          {CATEGORY_FILTER_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveFilter(tab)}
              className={`shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                activeFilter === tab
                  ? "bg-red-500/20 text-red-400 border border-red-500/40"
                  : "bg-white/5 text-slate-400 border border-white/10 hover:bg-white/10"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-24">
            <RefreshCw className="w-8 h-8 text-red-400 animate-spin mx-auto mb-4" />
            <p className="text-slate-400">Loading incidents...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 bg-white/5 border border-white/10 rounded-2xl">
            <Activity className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-white font-semibold text-lg mb-2">No incidents</h3>
            <p className="text-slate-400 text-sm">
              {activeFilter !== "All"
                ? `No ${activeFilter} incidents found`
                : "No emergency reports yet. Reports from the Emergency page will appear here."}
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            <AnimatePresence>
              {filtered.map((alert) => (
                <AlertCard key={alert.id} alert={alert} onStatusUpdate={handleStatusUpdate} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

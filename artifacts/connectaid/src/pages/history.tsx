import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, Filter, History, MapPin, Clock, Users, ChevronDown, ChevronUp } from "lucide-react";
import type { Alert } from "@/types/emergency";
import { CATEGORY_ICONS, CATEGORY_COLORS, STATUS_LABELS } from "@/types/emergency";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-red-500/20 text-red-400 border-red-500/30",
  accepted: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  on_the_way: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  arrived: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  resolved: "bg-green-500/20 text-green-400 border-green-500/30",
};

function AlertRow({ alert }: { alert: Alert }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      layout
      className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden"
    >
      <button
        className="w-full text-left p-5"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{CATEGORY_ICONS[alert.category] || "🆘"}</span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-white font-medium">{alert.category}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full border ${STATUS_COLORS[alert.status] || STATUS_COLORS.active}`}>
                  {STATUS_LABELS[alert.status] || alert.status}
                </span>
                {alert.priority && (
                  <span className="text-xs text-slate-400">
                    Priority: {alert.priority}
                  </span>
                )}
              </div>
              <p className="text-slate-400 text-sm mt-1 line-clamp-1">{alert.message}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-slate-500 text-xs hidden sm:block">
              {new Date(alert.createdAt).toLocaleString()}
            </span>
            {expanded ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </div>
        </div>
      </button>

      {expanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="border-t border-white/10 p-5 space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            {alert.incidentReport && (
              <>
                <div>
                  <span className="text-slate-400">Severity: </span>
                  <span className="text-white">{alert.incidentReport.severity}</span>
                </div>
                <div>
                  <span className="text-slate-400">Victims: </span>
                  <span className="text-white">{alert.incidentReport.victims}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-400">Assessment: </span>
                  <span className="text-white">{alert.incidentReport.assessment}</span>
                </div>
                {alert.incidentReport.requiredServices?.length > 0 && (
                  <div className="sm:col-span-2">
                    <span className="text-slate-400">Services: </span>
                    <span className="text-white">{alert.incidentReport.requiredServices.join(", ")}</span>
                  </div>
                )}
              </>
            )}
            {alert.location && (
              <div className="sm:col-span-2 flex items-start gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400 mt-0.5" />
                <span className="text-white text-sm">
                  {alert.location.address || `${alert.location.lat?.toFixed(4)}, ${alert.location.lng?.toFixed(4)}`}
                </span>
              </div>
            )}
          </div>

          {alert.statusHistory?.length > 1 && (
            <div>
              <span className="text-slate-400 text-xs uppercase tracking-wider">Status Timeline</span>
              <div className="mt-2 space-y-1">
                {alert.statusHistory.map((h, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-400" />
                    <span className="text-slate-300 capitalize">{STATUS_LABELS[h.status] || h.status}</span>
                    <span className="text-slate-500 ml-auto">
                      {new Date(h.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {alert.responders?.length > 0 && (
            <div>
              <span className="text-slate-400 text-xs uppercase tracking-wider">Responders Dispatched ({alert.responders.length})</span>
              <div className="mt-2 space-y-1">
                {alert.responders.map((r, i) => (
                  <div key={i} className="text-xs text-slate-300 flex justify-between">
                    <span>{r.name}</span>
                    <span className="text-slate-500">{r.distance.toFixed(1)} km</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}

export default function HistoryPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");

  const categories = ["All", ...Array.from(new Set(alerts.map((a) => a.category)))];
  const statuses = ["All", "active", "accepted", "on_the_way", "arrived", "resolved"];

  useEffect(() => {
    fetch("/api/alerts")
      .then((r) => r.json())
      .then((data: Alert[]) => { setAlerts(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = alerts.filter((a) => {
    const matchSearch =
      !search ||
      a.message.toLowerCase().includes(search.toLowerCase()) ||
      a.category.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCategory === "All" || a.category === filterCategory;
    const matchStatus = filterStatus === "All" || a.status === filterStatus;
    return matchSearch && matchCat && matchStatus;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 pt-16">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white">Incident History</h1>
          <p className="text-slate-400 text-sm mt-1">
            {alerts.length} total incidents recorded
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="search"
              placeholder="Search incidents..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/50"
            />
          </div>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/50"
          >
            {categories.map((c) => <option key={c} value={c} className="bg-slate-800">{c}</option>)}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/50"
          >
            {statuses.map((s) => (
              <option key={s} value={s} className="bg-slate-800">
                {s === "All" ? "All Statuses" : STATUS_LABELS[s] || s}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="text-center py-24">
            <div className="w-10 h-10 border-4 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-400">Loading history...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 bg-white/5 border border-white/10 rounded-2xl">
            <History className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-white font-semibold mb-2">No incidents found</h3>
            <p className="text-slate-400 text-sm">
              {alerts.length === 0
                ? "No incidents have been reported yet."
                : "No incidents match your current filters."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((alert) => (
              <AlertRow key={alert.id} alert={alert} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

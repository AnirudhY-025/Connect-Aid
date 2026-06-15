import { useState, useEffect } from "react";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { BarChart3, TrendingUp, Activity, CheckCircle, AlertTriangle, Clock } from "lucide-react";
import type { Alert } from "@/types/emergency";
import { CATEGORY_COLORS } from "@/types/emergency";

const STATUS_COLORS: Record<string, string> = {
  active: "#ef4444",
  accepted: "#3b82f6",
  on_the_way: "#f97316",
  arrived: "#eab308",
  resolved: "#22c55e",
};

export default function Dashboard() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/alerts")
      .then((r) => r.json())
      .then((data: Alert[]) => { setAlerts(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const categoryData = Object.entries(
    alerts.reduce<Record<string, number>>((acc, a) => {
      acc[a.category] = (acc[a.category] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, count]) => ({ name: name.replace(" Emergency", "").replace(" Accident", " Acc."), count, color: CATEGORY_COLORS[name] || "#6b7280" }));

  const statusData = Object.entries(
    alerts.reduce<Record<string, number>>((acc, a) => {
      acc[a.status] = (acc[a.status] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name: name.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()), value, color: STATUS_COLORS[name] || "#6b7280" }));

  const avgSeverity = alerts.length
    ? Math.round(alerts.reduce((sum, a) => sum + (a.severity || 0), 0) / alerts.length)
    : 0;

  const daily = alerts.reduce<Record<string, number>>((acc, a) => {
    const day = new Date(a.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" });
    acc[day] = (acc[day] || 0) + 1;
    return acc;
  }, {});

  const dailyData = Object.entries(daily)
    .slice(-7)
    .map(([day, count]) => ({ day, count }));

  const stats = [
    { label: "Total Incidents", value: alerts.length, icon: Activity, color: "text-white" },
    { label: "Active Now", value: alerts.filter((a) => a.status !== "resolved").length, icon: AlertTriangle, color: "text-red-400" },
    { label: "Resolved", value: alerts.filter((a) => a.status === "resolved").length, icon: CheckCircle, color: "text-green-400" },
    { label: "Avg Severity", value: `${avgSeverity}/100`, icon: TrendingUp, color: "text-orange-400" },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 pt-16 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 pt-16">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white">Analytics Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">Real-time incident analytics and response metrics</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white/5 border border-white/10 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Icon className={`w-5 h-5 ${color}`} />
                <span className="text-slate-400 text-sm">{label}</span>
              </div>
              <div className={`text-3xl font-bold ${color}`}>{value}</div>
            </div>
          ))}
        </div>

        {alerts.length === 0 ? (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-16 text-center">
            <BarChart3 className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h3 className="text-white font-semibold text-xl mb-2">No Data Yet</h3>
            <p className="text-slate-400">Report emergencies to see analytics populate here.</p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-2 gap-6">
            {categoryData.length > 0 && (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                <h3 className="text-white font-semibold mb-6 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-red-400" />
                  Incidents by Category
                </h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={categoryData} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ background: "#1e293b", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: "#fff" }}
                      cursor={{ fill: "rgba(255,255,255,0.05)" }}
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {categoryData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {statusData.length > 0 && (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                <h3 className="text-white font-semibold mb-6 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-blue-400" />
                  Status Distribution
                </h3>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: "#1e293b", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: "#fff" }}
                    />
                    <Legend formatter={(value) => <span style={{ color: "#94a3b8", fontSize: "12px" }}>{value}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {dailyData.length > 1 && (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 lg:col-span-2">
                <h3 className="text-white font-semibold mb-6 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-purple-400" />
                  Daily Incident Volume (Last 7 Days)
                </h3>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={dailyData} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="day" tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ background: "#1e293b", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: "#fff" }}
                      cursor={{ fill: "rgba(255,255,255,0.05)" }}
                    />
                    <Bar dataKey="count" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

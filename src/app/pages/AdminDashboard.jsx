import Topbar from "../../components/Topbar";
import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";

import { collection, onSnapshot, query } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../lib/authContext";

function tsToMillis(ts) {
  // Firestore Timestamp -> ms
  if (!ts) return 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (ts.seconds) return ts.seconds * 1000;
  return 0;
}

export default function AdminDashboard() {
  const { profile } = useAuth();
  const [live, setLive] = useState([]);

  // ✅ Live monitor: activeSessions
  useEffect(() => {
    const qy = query(collection(db, "activeSessions"));
    const unsub = onSnapshot(qy, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setLive(list);
    });
    return () => unsub();
  }, []);

  // Show only "online" sessions (fresh ping)
  const liveNow = useMemo(() => {
    const now = Date.now();
    return live
      .map((s) => ({ ...s, lastPingMs: tsToMillis(s.lastPing) }))
      .filter((s) => now - s.lastPingMs <= 12000) // 12 sec freshness window
      .sort((a, b) => b.lastPingMs - a.lastPingMs);
  }, [live]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Topbar title="Admin Dashboard" name={profile?.name || "Admin"} />

      <div className="p-6">
        <div className="max-w-6xl mx-auto space-y-5">
          {/* Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card title="Live Students" value={String(liveNow.length)} />
            <Card title="Max Students" value="5" />
            <Card title="Status" value="Monitoring" />
            <Card title="Project" value="ProctorAI" />
          </div>

          {/* Live Monitor */}
          <div className="rounded-2xl bg-white p-5 shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-semibold text-slate-900">Live Monitor</div>
                <div className="text-sm text-slate-500 mt-1">
                  Students currently writing exams (updates every few seconds).
                </div>
              </div>

              <Link
                to="/admin/logs"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Open Logs
              </Link>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b">
                    <th className="py-2">Student</th>
                    <th className="py-2">Exam ID</th>
                    <th className="py-2">Violations (live)</th>
                    <th className="py-2">Last Ping</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {liveNow.length === 0 ? (
                    <tr>
                      <td className="py-4 text-slate-500" colSpan={5}>
                        No active students right now. Start an exam from a student device.
                      </td>
                    </tr>
                  ) : (
                    liveNow.map((s) => (
                      <tr key={s.id} className="border-b">
                        <td className="py-3 font-semibold text-slate-900">{s.name || "—"}</td>
                        <td className="py-3 text-slate-700">{s.examId || "—"}</td>
                        <td className="py-3 text-red-600 font-semibold">{s.violations ?? 0}</td>
                        <td className="py-3 text-slate-600">
                          {s.lastPingMs ? new Date(s.lastPingMs).toLocaleTimeString() : "—"}
                        </td>
                        <td className="py-3">
                          <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                            LIVE
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-3 text-xs text-slate-500">
              Note: If a student closes the browser suddenly, they auto-disappear after ~12 seconds.
            </div>
          </div>

          {/* Quick Actions */}
          <div className="rounded-2xl bg-white p-5 shadow-md flex items-center justify-between">
            <div>
              <div className="text-lg font-semibold text-slate-900">Admin Actions</div>
              <div className="text-sm text-slate-500 mt-1">
                View violations, attendance, and result attempts in logs.
              </div>
            </div>
            <div className="flex gap-3">
              <Link
                to="/admin/logs"
                className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                View Logs
              </Link>
              <Link
                to="/student"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Open Student View
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Card({ title, value }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-md">
      <div className="text-sm text-slate-500">{title}</div>
      <div className="mt-1 text-2xl font-bold text-slate-900">{value}</div>
    </div>
  );
}

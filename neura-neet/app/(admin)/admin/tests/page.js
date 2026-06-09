"use client";
import { useState, useEffect } from "react";

export default function AdminTestsPage() {
  const [attempts, setAttempts] = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    fetch("/api/admin/tests")
      .then((r) => r.json())
      .then((d) => { setAttempts(d.attempts || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Test Attempts</h1>
        <p className="text-sm mt-1" style={{ color: "#6b7280" }}>All student test activity</p>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: "1px solid #2d2d44", background: "#13131f" }}>
              {["Student","Test","Score","Time","Date"].map((h) => (
                <th key={h} className="text-left px-5 py-3 font-semibold" style={{ color: "#6b7280" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-5 py-8 text-center" style={{ color: "#4a4a6a" }}>Loading...</td></tr>
            ) : attempts.length === 0 ? (
              <tr><td colSpan={5} className="px-5 py-8 text-center" style={{ color: "#4a4a6a" }}>No tests taken yet</td></tr>
            ) : attempts.map((a) => {
              const pct   = a.score != null ? Math.round((a.score / (a.totalMarks || 1)) * 100) : null;
              const color = pct == null ? "#6b7280" : pct >= 75 ? "#22c55e" : pct >= 50 ? "#f59e0b" : "#f87171";
              return (
                <tr key={a.id} style={{ borderBottom: "1px solid #1a1a2e" }}>
                  <td className="px-5 py-3 font-medium text-white">{a.user?.name || "—"}</td>
                  <td className="px-5 py-3" style={{ color: "#9ca3af" }}>{a.test?.title || "—"}</td>
                  <td className="px-5 py-3">
                    {pct != null ? (
                      <span className="font-bold" style={{ color }}>{a.score}/{a.totalMarks} ({pct}%)</span>
                    ) : (
                      <span style={{ color: "#4a4a6a" }}>In progress</span>
                    )}
                  </td>
                  <td className="px-5 py-3" style={{ color: "#6b7280" }}>
                    {a.timeTaken ? `${Math.round(a.timeTaken / 60)}m` : "—"}
                  </td>
                  <td className="px-5 py-3" style={{ color: "#4a4a6a" }}>
                    {new Date(a.startedAt).toLocaleDateString("en-IN")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

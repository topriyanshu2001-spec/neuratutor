"use client";
import { useState, useEffect } from "react";
import Link from "next/link";

export default function AdminPage() {
  const [status,   setStatus]   = useState(null);
  const [students, setStudents] = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/status").then((r) => r.json()).catch(() => null),
      fetch("/api/admin/students").then((r) => r.json()).catch(() => ({ students: [] })),
    ]).then(([s, st]) => {
      setStatus(s);
      setStudents(st.students || []);
      setLoading(false);
    });
  }, []);

  const GEN_TYPES     = ["NOTES_STANDARD","FLASHCARDS","MINDMAP","FORMULAS","QUESTIONS_EASY","QUESTIONS_MEDIUM","QUESTIONS_HARD"];
  const chapterCount  = { Biology: 38, Chemistry: 29, Physics: 19 };
  const subjectColor  = { Biology: "#22c55e", Chemistry: "#f59e0b", Physics: "#3b82f6" };

  // Count done per subject
  const doneBySubject = { Biology: 0, Chemistry: 0, Physics: 0 };
  if (status?.done) {
    for (const d of status.done) {
      const p   = d.chapterId.split("_")[0];
      const sub = p === "bio" ? "Biology" : p === "chem" ? "Chemistry" : "Physics";
      doneBySubject[sub] = (doneBySubject[sub] || 0) + 1;
    }
  }

  return (
    <div className="space-y-8 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Admin Overview</h1>
        <p className="text-sm mt-1" style={{ color: "#6b7280" }}>Platform health and content generation status</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Questions",  value: status?.summary?.totalQuestions  ?? "—", icon: "❓" },
          { label: "Total Flashcards", value: status?.summary?.totalFlashcards ?? "—", icon: "🃏" },
          { label: "Registered Students", value: students.length,                       icon: "👥" },
          { label: "Tasks Completed",  value: status?.summary?.completed       ?? "—", icon: "✅" },
        ].map((s) => (
          <div key={s.label} className="card">
            <div className="text-2xl mb-2">{s.icon}</div>
            <div className="text-2xl font-bold text-white">{loading ? "—" : s.value.toLocaleString?.() ?? s.value}</div>
            <div className="text-sm mt-1" style={{ color: "#6b7280" }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Content generation progress */}
      <div className="card">
        <h2 className="font-bold text-white mb-5">Content Generation Progress</h2>
        {loading ? (
          <div className="text-sm" style={{ color: "#6b7280" }}>Loading...</div>
        ) : (
          <div className="space-y-5">
            {["Biology","Chemistry","Physics"].map((sub) => {
              const done  = doneBySubject[sub] || 0;
              const total = chapterCount[sub] * GEN_TYPES.length;
              const pct   = Math.min(100, Math.round((done / total) * 100));
              return (
                <div key={sub}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-white">{sub}</span>
                    <span style={{ color: subjectColor[sub] }}>{done}/{total} ({pct}%)</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${pct}%`, background: subjectColor[sub] }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {status?.summary?.failed > 0 && (
          <div className="mt-4 px-4 py-3 rounded-lg text-sm"
            style={{ background: "#2d050580", color: "#f87171", border: "1px solid #f8717130" }}>
            ⚠️ {status.summary.failed} tasks failed — re-run:{" "}
            <code className="ml-1 px-1 rounded" style={{ background: "#1a1a2e" }}>node scripts/generate.mjs</code>
          </div>
        )}

        <div className="mt-4 px-4 py-3 rounded-lg text-xs" style={{ background: "#1a1a2e", color: "#6b7280" }}>
          💡 Run on laptop:{" "}
          <code className="text-indigo-400">node scripts/generate.mjs --priority 3</code>
        </div>
      </div>

      {/* Recent students */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-white">Recent Students</h2>
          <Link href="/admin/students" className="text-sm" style={{ color: "#6366f1" }}>View all →</Link>
        </div>
        {students.length === 0 ? (
          <div className="text-sm py-4 text-center" style={{ color: "#4a4a6a" }}>No students yet</div>
        ) : (
          <div className="space-y-2">
            {students.slice(0, 8).map((s) => (
              <div key={s.id} className="flex items-center justify-between py-2 border-b" style={{ borderColor: "#1a1a2e" }}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
                    style={{ background: "#6366f1" }}>
                    {s.name?.[0]?.toUpperCase() || "?"}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">{s.name}</div>
                    <div className="text-xs" style={{ color: "#6b7280" }}>{s.email}</div>
                  </div>
                </div>
                <div className="text-xs" style={{ color: "#4a4a6a" }}>
                  {new Date(s.createdAt).toLocaleDateString("en-IN")}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

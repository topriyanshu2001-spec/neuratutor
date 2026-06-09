"use client";
import { useState, useEffect } from "react";
import { ALL_CHAPTERS }        from "@/lib/neet-chapters";

export default function AdminContentPage() {
  const [status,  setStatus]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState("ALL");

  useEffect(() => {
    fetch("/api/admin/status")
      .then((r) => r.json())
      .then((d) => { setStatus(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const doneSet = new Set(
    (status?.done || []).map((d) => `${d.chapterId}__${d.type}`)
  );

  const TYPES = ["NOTES_STANDARD","FLASHCARDS","MINDMAP","FORMULAS","QUESTIONS_EASY","QUESTIONS_MEDIUM","QUESTIONS_HARD"];

  const chapters = filter === "ALL"
    ? ALL_CHAPTERS
    : ALL_CHAPTERS.filter((c) => c.subject === filter);

  const getChapterPct = (ch) => {
    const done = TYPES.filter((t) => doneSet.has(`${ch.id}__${t}`)).length;
    return Math.round((done / TYPES.length) * 100);
  };

  return (
    <div className="space-y-6 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Content Status</h1>
        <p className="text-sm mt-1" style={{ color: "#6b7280" }}>
          {loading ? "Loading..." : `${status?.summary?.completed || 0} tasks done`}
        </p>
      </div>

      <div className="flex gap-2">
        {["ALL","Biology","Chemistry","Physics"].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
            style={{ background: filter === f ? "#6366f1" : "#1a1a2e", color: filter === f ? "white" : "#6b7280" }}>
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {chapters.map((ch) => {
          const pct   = loading ? 0 : getChapterPct(ch);
          const color = ch.subject === "Biology" ? "#22c55e" : ch.subject === "Chemistry" ? "#f59e0b" : "#3b82f6";
          return (
            <div key={ch.id} className="card py-3">
              <div className="flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-white truncate">{ch.name}</span>
                    <span className="text-xs flex-shrink-0 ml-4" style={{ color: pct === 100 ? "#22c55e" : "#6b7280" }}>
                      {pct}%
                    </span>
                  </div>
                  <div className="progress-bar" style={{ height: 4 }}>
                    <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
                  </div>
                </div>
                {/* Individual type dots */}
                <div className="flex gap-1 flex-shrink-0">
                  {TYPES.map((t) => (
                    <div key={t} title={t}
                      className="w-2 h-2 rounded-full"
                      style={{ background: doneSet.has(`${ch.id}__${t}`) ? color : "#2d2d44" }} />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="text-xs flex gap-4" style={{ color: "#4a4a6a" }}>
        <span>Dots (left→right): Notes | Cards | Map | Formulas | Q-Easy | Q-Med | Q-Hard</span>
      </div>
    </div>
  );
}

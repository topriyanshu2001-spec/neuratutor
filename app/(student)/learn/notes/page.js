"use client";
import { useState, useEffect } from "react";
import { NEET_CHAPTERS } from "@/lib/neet-chapters";

const LEVELS = ["BEGINNER", "STANDARD", "ADVANCED"];
const SUBJECTS = ["Biology", "Chemistry", "Physics"];

export default function NotesPage() {
  const [subject,   setSubject]   = useState("Biology");
  const [chapter,   setChapter]   = useState(null);
  const [level,     setLevel]     = useState("STANDARD");
  const [notes,     setNotes]     = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState("");

  const chapters = NEET_CHAPTERS[subject]?.chapters || [];

  async function loadNotes(chapterId, lvl) {
    setLoading(true); setError(""); setNotes(null);
    try {
      const res  = await fetch(`/api/notes/${chapterId}?level=${lvl}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load notes");
      setNotes(data.notes);
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  }

  function selectChapter(ch) {
    setChapter(ch);
    loadNotes(ch.id, level);
  }

  function changeLevel(lvl) {
    setLevel(lvl);
    if (chapter) loadNotes(chapter.id, lvl);
  }

  const subjectColor = { Biology: "#22c55e", Chemistry: "#f59e0b", Physics: "#3b82f6" };

  return (
    <div className="flex gap-6 h-[calc(100vh-4rem)]">
      {/* Left — chapter list */}
      <div className="w-72 flex-shrink-0 flex flex-col gap-4">
        {/* Subject tabs */}
        <div className="flex gap-2">
          {SUBJECTS.map((s) => (
            <button key={s} onClick={() => { setSubject(s); setChapter(null); setNotes(null); }}
              className="flex-1 py-2 rounded-lg text-xs font-semibold transition-all"
              style={{ background: subject === s ? `${subjectColor[s]}20` : "#1a1a2e", color: subject === s ? subjectColor[s] : "#6b7280", border: `1px solid ${subject === s ? subjectColor[s] + "44" : "#2d2d44"}` }}>
              {s === "Biology" ? "🧬" : s === "Chemistry" ? "⚗️" : "⚡"} {s}
            </button>
          ))}
        </div>

        {/* Chapter list */}
        <div className="flex-1 overflow-y-auto space-y-1">
          {chapters.map((ch) => (
            <button key={ch.id} onClick={() => selectChapter(ch)}
              className="w-full text-left px-4 py-3 rounded-lg transition-all text-sm"
              style={{
                background:   chapter?.id === ch.id ? `${subjectColor[subject]}15` : "transparent",
                color:        chapter?.id === ch.id ? "white" : "#9ca3af",
                borderLeft:   `3px solid ${chapter?.id === ch.id ? subjectColor[subject] : "transparent"}`,
              }}>
              <div className="font-medium leading-snug">{ch.name}</div>
              <div className="text-xs mt-0.5" style={{ color: "#4a4a6a" }}>Class {ch.class} • {ch.unit}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Right — notes content */}
      <div className="flex-1 overflow-y-auto">
        {!chapter ? (
          <div className="flex flex-col items-center justify-center h-full" style={{ color: "#4a4a6a" }}>
            <div className="text-6xl mb-4">📖</div>
            <div className="text-lg font-medium">Select a chapter to read notes</div>
            <div className="text-sm mt-2">Choose a subject and chapter from the left</div>
          </div>
        ) : (
          <div>
            {/* Chapter header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold text-white">{chapter.name}</h1>
                <p className="text-sm mt-1" style={{ color: "#6b7280" }}>Class {chapter.class} • {chapter.unit}</p>
              </div>

              {/* Level selector */}
              <div className="flex gap-2">
                {LEVELS.map((l) => (
                  <button key={l} onClick={() => changeLevel(l)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                    style={{ background: level === l ? "#6366f1" : "#1a1a2e", color: level === l ? "white" : "#6b7280" }}>
                    {l === "BEGINNER" ? "😊 Easy" : l === "STANDARD" ? "📚 Standard" : "🎯 Advanced"}
                  </button>
                ))}
              </div>
            </div>

            {/* Loading */}
            {loading && (
              <div className="flex items-center gap-3 py-12 justify-center" style={{ color: "#6b7280" }}>
                <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                Loading notes...
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="card" style={{ borderColor: "#f8717130", color: "#f87171" }}>
                ⚠️ {error === "Notes not yet generated" ? "Notes for this chapter are being generated. Check back soon!" : error}
              </div>
            )}

            {/* Notes content */}
            {notes && (
              <div className="space-y-6 fade-in">
                {/* Summary */}
                <div className="card" style={{ borderColor: "#6366f144", background: "#6366f110" }}>
                  <p className="text-sm leading-relaxed" style={{ color: "#c7d2fe" }}>{notes.summary}</p>
                </div>

                {/* Sections */}
                {notes.sections?.map((sec, i) => (
                  <div key={i} className="card space-y-3">
                    <h3 className="font-bold text-white text-lg">{sec.heading}</h3>
                    <p className="text-sm leading-relaxed" style={{ color: "#9ca3af" }}>{sec.content}</p>

                    {sec.keyPoints?.length > 0 && (
                      <div>
                        <div className="text-xs font-semibold mb-2" style={{ color: "#6366f1" }}>KEY POINTS</div>
                        <ul className="space-y-1">
                          {sec.keyPoints.map((pt, j) => (
                            <li key={j} className="flex gap-2 text-sm" style={{ color: "#d1d5db" }}>
                              <span style={{ color: "#6366f1" }}>→</span> {pt}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {sec.example && (
                      <div className="px-4 py-3 rounded-lg text-sm" style={{ background: "#22c55e10", borderLeft: "3px solid #22c55e", color: "#86efac" }}>
                        💡 {sec.example}
                      </div>
                    )}

                    {sec.neetTip && (
                      <div className="px-4 py-3 rounded-lg text-sm" style={{ background: "#f59e0b10", borderLeft: "3px solid #f59e0b", color: "#fde68a" }}>
                        🎯 NEET Tip: {sec.neetTip}
                      </div>
                    )}
                  </div>
                ))}

                {/* Important terms */}
                {notes.importantTerms?.length > 0 && (
                  <div className="card">
                    <h3 className="font-bold text-white mb-3">Important Terms</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {notes.importantTerms.map((t, i) => (
                        <div key={i} className="px-3 py-2 rounded-lg" style={{ background: "#12121f" }}>
                          <div className="text-sm font-semibold text-white">{t.term}</div>
                          <div className="text-xs mt-0.5" style={{ color: "#9ca3af" }}>{t.definition}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Common mistakes */}
                {notes.commonMistakes?.length > 0 && (
                  <div className="card" style={{ borderColor: "#f8717130" }}>
                    <h3 className="font-bold mb-3" style={{ color: "#f87171" }}>⚠️ Common Mistakes</h3>
                    <ul className="space-y-2">
                      {notes.commonMistakes.map((m, i) => (
                        <li key={i} className="flex gap-2 text-sm" style={{ color: "#fca5a5" }}>
                          <span>✗</span> {m}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Remember this */}
                {notes.rememberThis && (
                  <div className="card text-center pulse-glow" style={{ borderColor: "#6366f188" }}>
                    <div className="text-xs font-semibold mb-2" style={{ color: "#6366f1" }}>REMEMBER THIS</div>
                    <div className="font-semibold text-white">{notes.rememberThis}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

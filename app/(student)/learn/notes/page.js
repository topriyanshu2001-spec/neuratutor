"use client";
import { useState, useEffect, useRef } from "react";
import { NEET_CHAPTERS } from "@/lib/neet-chapters";

const LEVELS   = ["BEGINNER", "STANDARD", "ADVANCED"];
const SUBJECTS = ["Biology", "Chemistry", "Physics"];
const SUBJ_COLOR = { Biology: "#22c55e", Chemistry: "#f59e0b", Physics: "#3b82f6" };
const SUBJ_ICON  = { Biology: "🧬", Chemistry: "⚗️", Physics: "⚡" };
const LEVEL_LABEL = { BEGINNER: "Easy", STANDARD: "Standard", ADVANCED: "Advanced" };

function useReveal() {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown(true), { threshold: 0.08 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, shown];
}

function Reveal({ children, delay = 0 }) {
  const [ref, shown] = useReveal();
  return (
    <div ref={ref} style={{
      opacity:    shown ? 1 : 0,
      transform:  shown ? "translateY(0)" : "translateY(20px)",
      transition: `opacity .6s ease ${delay}ms, transform .6s cubic-bezier(.2,.7,.2,1) ${delay}ms`,
    }}>
      {children}
    </div>
  );
}

export default function NotesPage() {
  const [subject, setSubject] = useState("Biology");
  const [chapter, setChapter] = useState(null);
  const [level,   setLevel]   = useState("STANDARD");
  const [notes,   setNotes]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const chapters = NEET_CHAPTERS[subject]?.chapters || [];
  const color     = SUBJ_COLOR[subject];

  async function loadNotes(chapterId, lvl) {
    setLoading(true); setError(""); setNotes(null);
    try {
      const res  = await fetch(`/api/notes/${chapterId}?level=${lvl}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load notes");
      setNotes(data.notes);
    } catch (e) { setError(e.message); }
    setLoading(false);
  }

  function selectChapter(ch) { setChapter(ch); loadNotes(ch.id, level); }
  function changeLevel(lvl)   { setLevel(lvl); if (chapter) loadNotes(chapter.id, lvl); }

  return (
    <div className="flex gap-0" style={{ height: "calc(100vh - 4rem)", margin: "-2rem", width: "calc(100% + 4rem)" }}>
      <style>{`
        @keyframes nt-bounce    { 0%,100%{transform:translateY(0);opacity:.4} 50%{transform:translateY(-4px);opacity:1} }
        @keyframes nt-crossfade { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:none} }
        .nt-ch:hover { background: #15151f !important; color: #e8e8f0 !important; }
        .nt-notes-body { animation: nt-crossfade .35s cubic-bezier(.2,.7,.2,1); }
        @media (prefers-reduced-motion: reduce){ *{animation:none !important; transition:none !important} }
      `}</style>

      {/* ── Left: chapter sidebar ── */}
      <div className="flex flex-col flex-shrink-0" style={{ width: 272, background: "#101017", borderRight: "1px solid #1d1d2c" }}>

        {/* Subject tabs */}
        <div className="flex p-3 gap-1.5 flex-shrink-0" style={{ borderBottom: "1px solid #1d1d2c" }}>
          {SUBJECTS.map((s) => {
            const c      = SUBJ_COLOR[s];
            const active = subject === s;
            return (
              <button key={s} onClick={() => { setSubject(s); setChapter(null); setNotes(null); }}
                className="flex-1 py-2 rounded-lg text-xs font-semibold transition-all"
                style={{
                  background: active ? `${c}18` : "transparent",
                  color:      active ? c : "#7a7a95",
                  border:     `1px solid ${active ? c + "44" : "#1d1d2c"}`,
                }}>
                {SUBJ_ICON[s]}
              </button>
            );
          })}
        </div>

        {/* Subject label */}
        <div className="px-4 py-2.5 flex-shrink-0">
          <span className="text-xs font-semibold uppercase tracking-widest" style={{ color }}>{subject}</span>
          <span className="text-xs ml-2" style={{ color: "#7a7a95" }}>{chapters.length} chapters</span>
        </div>

        {/* Chapter list */}
        <div className="flex-1 overflow-y-auto">
          {chapters.map((ch) => {
            const active = chapter?.id === ch.id;
            return (
              <button key={ch.id} onClick={() => selectChapter(ch)}
                className="nt-ch w-full text-left px-4 py-3 transition-all"
                style={{
                  background:  active ? `${color}12` : "transparent",
                  borderLeft:  `3px solid ${active ? color : "transparent"}`,
                  color:       active ? "#e8e8f0" : "#9a9ab5",
                }}>
                <div className="text-sm font-medium leading-snug">{ch.name}</div>
                <div className="text-xs mt-0.5" style={{ color: "#7a7a95" }}>Class {ch.class} · {ch.unit}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Right: notes content ── */}
      <div className="flex-1 overflow-y-auto" style={{ background: "#0a0a0f" }}>

        {!chapter ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center h-full gap-4" style={{ color: "#7a7a95" }}>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
              style={{ background: "#101017", border: "1px solid #1d1d2c" }}>📖</div>
            <div>
              <div className="font-semibold text-center" style={{ color: "#e8e8f0" }}>Select a chapter</div>
              <div className="text-sm text-center mt-1" style={{ color: "#7a7a95" }}>Choose any chapter from the {subject} list</div>
            </div>
          </div>
        ) : (
          <div className="px-8 py-6 space-y-5 max-w-3xl">

            {/* Chapter header */}
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full mb-2"
                  style={{ background: `${color}15`, color, border: `1px solid ${color}30` }}>
                  {SUBJ_ICON[subject]} {subject}
                </div>
                <h1 className="font-black tracking-tight" style={{ fontSize: "clamp(1.3rem,2.5vw,1.8rem)", color: "#e8e8f0" }}>
                  {chapter.name}
                </h1>
                <p className="text-sm mt-1" style={{ color: "#7a7a95" }}>Class {chapter.class} · {chapter.unit}</p>
              </div>

              {/* Level segmented control */}
              <div className="flex p-1 rounded-xl flex-shrink-0" style={{ background: "#101017", border: "1px solid #1d1d2c" }}>
                {LEVELS.map((l) => (
                  <button key={l} onClick={() => changeLevel(l)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all"
                    style={{
                      background: level === l ? "#6366f1" : "transparent",
                      color:      level === l ? "white" : "#7a7a95",
                    }}>
                    {LEVEL_LABEL[l]}
                  </button>
                ))}
              </div>
            </div>

            {/* Loading */}
            {loading && (
              <div className="flex items-center justify-center gap-2 py-16" style={{ color: "#7a7a95" }}>
                <div className="flex gap-1.5">
                  {[0, 150, 300].map((d) => (
                    <span key={d} className="w-2 h-2 rounded-full"
                      style={{ background: "#6366f1", animation: `nt-bounce 1s ${d}ms infinite` }} />
                  ))}
                </div>
                <span className="text-sm">Loading notes…</span>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="rounded-2xl px-5 py-4 text-sm" style={{ background: "#101017", border: "1px solid #f8717130", color: "#f87171" }}>
                ⚠️ {error === "Notes not yet generated"
                  ? "Notes for this chapter are being generated. Check back soon!"
                  : error}
              </div>
            )}

            {/* Notes content — keyed so crossfade replays on level switch */}
            {notes && (
              <div key={`${chapter?.id}-${level}`} className="nt-notes-body space-y-5">

                {/* Summary */}
                <Reveal>
                  <div className="rounded-2xl px-5 py-4" style={{ background: "#6366f10e", border: "1px solid #6366f133" }}>
                    <div className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: "#6366f1" }}>Chapter Overview</div>
                    <p className="text-sm leading-relaxed" style={{ color: "#c7d2fe" }}>{notes.summary}</p>
                  </div>
                </Reveal>

                {/* Sections */}
                {notes.sections?.map((sec, i) => (
                  <Reveal key={i} delay={i * 60}>
                    <div className="rounded-2xl p-5 space-y-4" style={{ background: "#101017", border: "1px solid #1d1d2c" }}>
                      <h3 className="font-bold text-base" style={{ color: "#e8e8f0" }}>{sec.heading}</h3>
                      <p className="text-sm leading-relaxed" style={{ color: "#c7c7e0" }}>{sec.content}</p>

                      {sec.keyPoints?.length > 0 && (
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: "#6366f1" }}>Key Points</div>
                          <ul className="space-y-1.5">
                            {sec.keyPoints.map((pt, j) => (
                              <li key={j} className="flex gap-2.5 text-sm" style={{ color: "#c7c7e0" }}>
                                <span className="flex-shrink-0 mt-0.5" style={{ color: "#6366f1" }}>→</span>
                                {pt}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {sec.example && (
                        <div className="rounded-xl px-4 py-3 text-sm" style={{ background: "#6366f10d", borderLeft: "3px solid #6366f1", color: "#a5b4fc" }}>
                          <span className="font-semibold">NEET Tip: </span>{sec.example}
                        </div>
                      )}

                      {sec.neetTip && (
                        <div className="rounded-xl px-4 py-3 text-sm" style={{ background: "#f59e0b0d", borderLeft: "3px solid #f59e0b", color: "#fde68a" }}>
                          <span className="font-semibold">🎯 Exam focus: </span>{sec.neetTip}
                        </div>
                      )}
                    </div>
                  </Reveal>
                ))}

                {/* Important terms */}
                {notes.importantTerms?.length > 0 && (
                  <Reveal>
                    <div className="rounded-2xl p-5" style={{ background: "#101017", border: "1px solid #1d1d2c" }}>
                      <div className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "#a5b4fc" }}>Key Terms</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {notes.importantTerms.map((t, i) => (
                          <div key={i} className="rounded-xl px-3.5 py-2.5" style={{ background: "#0a0a0f", border: "1px solid #1d1d2c" }}>
                            <div className="text-sm font-semibold" style={{ color: "#e8e8f0" }}>{t.term}</div>
                            <div className="text-xs mt-0.5 leading-relaxed" style={{ color: "#9a9ab5" }}>{t.definition}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Reveal>
                )}

                {/* Common mistakes */}
                {notes.commonMistakes?.length > 0 && (
                  <Reveal>
                    <div className="rounded-2xl p-5" style={{ background: "#101017", border: "1px solid #f59e0b30" }}>
                      <div className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "#f59e0b" }}>⚠️ Common Mistakes</div>
                      <ul className="space-y-2">
                        {notes.commonMistakes.map((m, i) => (
                          <li key={i} className="flex gap-2.5 text-sm" style={{ color: "#fde68a" }}>
                            <span className="flex-shrink-0">✗</span>{m}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Reveal>
                )}

                {/* Remember this */}
                {notes.rememberThis && (
                  <Reveal>
                    <div className="rounded-2xl p-5 text-center relative overflow-hidden"
                      style={{ background: "linear-gradient(135deg,#1a1a2e,#12121c)", border: "1px solid #6366f144" }}>
                      <div style={{ position: "absolute", top: -40, left: "50%", transform: "translateX(-50%)", width: 200, height: 200, background: "radial-gradient(circle,#6366f120,transparent 60%)", pointerEvents: "none" }} />
                      <div className="relative">
                        <div className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: "#6366f1" }}>Remember This</div>
                        <div className="font-bold text-sm" style={{ color: "#e8e8f0" }}>{notes.rememberThis}</div>
                      </div>
                    </div>
                  </Reveal>
                )}

              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

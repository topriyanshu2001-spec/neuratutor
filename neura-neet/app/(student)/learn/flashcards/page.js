"use client";
import { useState, useEffect } from "react";
import { NEET_CHAPTERS }       from "@/lib/neet-chapters";

const SUBJECTS = ["Biology", "Chemistry", "Physics"];
const subjectColor = { Biology: "#22c55e", Chemistry: "#f59e0b", Physics: "#3b82f6" };

export default function FlashcardsPage() {
  const [subject,  setSubject]  = useState("Biology");
  const [chapter,  setChapter]  = useState(null);
  const [cards,    setCards]    = useState([]);
  const [idx,      setIdx]      = useState(0);
  const [flipped,  setFlipped]  = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [done,     setDone]     = useState(false);
  const [score,    setScore]    = useState({ know: 0, review: 0 });

  const chapters = NEET_CHAPTERS[subject]?.chapters || [];

  async function loadCards(ch) {
    setLoading(true); setCards([]); setIdx(0); setFlipped(false); setDone(false); setScore({ know: 0, review: 0 });
    const res  = await fetch(`/api/flashcards/${ch.id}`);
    const data = await res.json();
    setCards(data.cards || []);
    setLoading(false);
  }

  function selectChapter(ch) {
    setChapter(ch);
    loadCards(ch);
  }

  function mark(knew) {
    setScore((s) => ({ ...s, know: s.know + (knew ? 1 : 0), review: s.review + (!knew ? 1 : 0) }));
    if (idx + 1 >= cards.length) { setDone(true); return; }
    setFlipped(false);
    setTimeout(() => setIdx((i) => i + 1), 150);
  }

  const card   = cards[idx];
  const tagColor = { definition: "#6366f1", formula: "#f59e0b", diagram: "#22c55e", concept: "#3b82f6", exception: "#f87171" };

  return (
    <div className="flex gap-6 h-[calc(100vh-4rem)]">
      {/* Left sidebar */}
      <div className="w-72 flex-shrink-0 flex flex-col gap-4">
        <div className="flex gap-2">
          {SUBJECTS.map((s) => (
            <button key={s} onClick={() => { setSubject(s); setChapter(null); setCards([]); }}
              className="flex-1 py-2 rounded-lg text-xs font-semibold transition-all"
              style={{ background: subject === s ? `${subjectColor[s]}20` : "#1a1a2e", color: subject === s ? subjectColor[s] : "#6b7280", border: `1px solid ${subject === s ? subjectColor[s] + "44" : "#2d2d44"}` }}>
              {s[0]}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto space-y-1">
          {chapters.map((ch) => (
            <button key={ch.id} onClick={() => selectChapter(ch)}
              className="w-full text-left px-4 py-3 rounded-lg text-sm transition-all"
              style={{ background: chapter?.id === ch.id ? `${subjectColor[subject]}15` : "transparent", color: chapter?.id === ch.id ? "white" : "#9ca3af", borderLeft: `3px solid ${chapter?.id === ch.id ? subjectColor[subject] : "transparent"}` }}>
              {ch.name}
            </button>
          ))}
        </div>
      </div>

      {/* Right — flashcard area */}
      <div className="flex-1 flex flex-col items-center justify-center">
        {!chapter ? (
          <div className="text-center" style={{ color: "#4a4a6a" }}>
            <div className="text-6xl mb-4">🃏</div>
            <div className="text-lg font-medium">Select a chapter</div>
          </div>
        ) : loading ? (
          <div className="flex items-center gap-3" style={{ color: "#6b7280" }}>
            <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            Loading flashcards...
          </div>
        ) : done ? (
          <div className="card text-center max-w-md w-full fade-in">
            <div className="text-5xl mb-4">🎉</div>
            <h2 className="text-xl font-bold text-white mb-2">Session Complete!</h2>
            <div className="flex justify-center gap-8 my-6">
              <div><div className="text-3xl font-bold" style={{ color: "#22c55e" }}>{score.know}</div><div className="text-sm" style={{ color: "#6b7280" }}>I knew it</div></div>
              <div><div className="text-3xl font-bold" style={{ color: "#f87171" }}>{score.review}</div><div className="text-sm" style={{ color: "#6b7280" }}>Need review</div></div>
            </div>
            <button onClick={() => { setIdx(0); setFlipped(false); setDone(false); setScore({ know: 0, review: 0 }); }}
              className="btn-primary w-full">
              Restart
            </button>
          </div>
        ) : card ? (
          <div className="w-full max-w-xl space-y-6">
            {/* Progress */}
            <div className="flex items-center justify-between text-sm mb-2">
              <span style={{ color: "#6b7280" }}>{idx + 1} / {cards.length}</span>
              <span className="badge" style={{ background: `${tagColor[card.tag] || "#6366f1"}20`, color: tagColor[card.tag] || "#a5b4fc" }}>{card.tag}</span>
              <span className={`badge badge-${card.difficulty}`}>{card.difficulty}</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${((idx + 1) / cards.length) * 100}%` }} />
            </div>

            {/* Card */}
            <div
              onClick={() => setFlipped(!flipped)}
              className="cursor-pointer select-none"
              style={{ minHeight: 240 }}>
              <div className="card text-center p-8 transition-all fade-in" style={{ minHeight: 240, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", borderColor: flipped ? "#22c55e44" : "#2d2d44" }}>
                {!flipped ? (
                  <>
                    <div className="text-xs font-semibold mb-4" style={{ color: "#6b7280" }}>QUESTION — Tap to reveal</div>
                    <div className="text-lg font-semibold text-white leading-relaxed">{card.front}</div>
                  </>
                ) : (
                  <>
                    <div className="text-xs font-semibold mb-4" style={{ color: "#22c55e" }}>ANSWER</div>
                    <div className="text-base text-white leading-relaxed">{card.back}</div>
                  </>
                )}
              </div>
            </div>

            {/* Action buttons */}
            {flipped && (
              <div className="flex gap-4 fade-in">
                <button onClick={() => mark(false)} className="flex-1 py-3 rounded-xl font-semibold transition-all"
                  style={{ background: "#f8717120", color: "#f87171", border: "1px solid #f8717144" }}>
                  ✗ Need Review
                </button>
                <button onClick={() => mark(true)} className="flex-1 py-3 rounded-xl font-semibold transition-all"
                  style={{ background: "#22c55e20", color: "#22c55e", border: "1px solid #22c55e44" }}>
                  ✓ Got It
                </button>
              </div>
            )}

            {!flipped && (
              <button onClick={() => setFlipped(true)} className="btn-primary w-full">
                Reveal Answer
              </button>
            )}
          </div>
        ) : (
          <div className="card" style={{ color: "#f87171" }}>Flashcards not yet generated for this chapter.</div>
        )}
      </div>
    </div>
  );
}

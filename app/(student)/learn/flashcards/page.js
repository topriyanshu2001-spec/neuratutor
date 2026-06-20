"use client";
import { useState } from "react";
import { NEET_CHAPTERS } from "@/lib/neet-chapters";

const SUBJECTS    = ["Biology", "Chemistry", "Physics"];
const SUBJ_COLOR  = { Biology: "#22c55e", Chemistry: "#f59e0b", Physics: "#3b82f6" };
const SUBJ_ICON   = { Biology: "🧬", Chemistry: "⚗️", Physics: "⚡" };
const TAG_COLOR   = { definition: "#6366f1", formula: "#f59e0b", diagram: "#22c55e", concept: "#3b82f6", exception: "#f87171" };
const DIFF_COLOR  = { easy: "#22c55e", medium: "#f59e0b", hard: "#f87171" };

export default function FlashcardsPage() {
  const [subject, setSubject] = useState("Biology");
  const [chapter, setChapter] = useState(null);
  const [cards,   setCards]   = useState([]);
  const [idx,     setIdx]     = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);
  const [score,   setScore]   = useState({ know: 0, review: 0 });
  const [leaving, setLeaving] = useState(false); // "right" | "left" | false
  const [entering, setEntering] = useState(false);

  const chapters = NEET_CHAPTERS[subject]?.chapters || [];
  const color    = SUBJ_COLOR[subject];

  // ── Logic (unchanged) ────────────────────────────────────────────────────

  async function loadCards(ch) {
    setLoading(true); setCards([]); setIdx(0); setFlipped(false);
    setDone(false); setScore({ know: 0, review: 0 });
    const res  = await fetch(`/api/flashcards/${ch.id}`);
    const data = await res.json();
    setCards(data.cards || []);
    setLoading(false);
  }

  function selectChapter(ch) { setChapter(ch); loadCards(ch); }

  function mark(knew) {
    setScore((s) => ({ ...s, know: s.know + (knew ? 1 : 0), review: s.review + (!knew ? 1 : 0) }));
    if (idx + 1 >= cards.length) { setDone(true); return; }
    // fly-off direction: know → right, review → left
    setLeaving(knew ? "right" : "left");
    setTimeout(() => {
      setFlipped(false);
      setIdx((i) => i + 1);
      setLeaving(false);
      setEntering(true);
      setTimeout(() => setEntering(false), 350);
    }, 280);
  }

  function restart() {
    setIdx(0); setFlipped(false); setDone(false);
    setScore({ know: 0, review: 0 }); setLeaving(false); setEntering(false);
  }

  const card     = cards[idx];
  const progress = cards.length ? ((idx + 1) / cards.length) * 100 : 0;

  return (
    <div className="flex gap-0" style={{ height: "calc(100vh - 4rem)", margin: "-2rem", width: "calc(100% + 4rem)" }}>
      <style>{`
        @keyframes nt-bounce   { 0%,100%{transform:translateY(0);opacity:.4} 50%{transform:translateY(-4px);opacity:1} }
        @keyframes fc-enter    { from{opacity:0;transform:translateX(32px) scale(.96)} to{opacity:1;transform:translateX(0) scale(1)} }
        @keyframes fc-fly-right{ to{opacity:0;transform:translateX(120%) rotate(8deg) scale(.9)} }
        @keyframes fc-fly-left { to{opacity:0;transform:translateX(-120%) rotate(-8deg) scale(.9)} }
        .nt-ch:hover { background:#15151f !important; color:#e8e8f0 !important; }
        .fc-scene { perspective: 1200px; }
        .fc-card  { position:relative; transform-style:preserve-3d; transition:transform .5s cubic-bezier(.4,0,.2,1); width:100%; height:100%; }
        .fc-card.flipped { transform: rotateY(180deg) scale(1.02); }
        .fc-face  { position:absolute; inset:0; backface-visibility:hidden; -webkit-backface-visibility:hidden; border-radius:24px; }
        .fc-back  { transform: rotateY(180deg); }
        .fc-enter     { animation: fc-enter     .32s cubic-bezier(.2,.7,.2,1) both; }
        .fc-fly-right { animation: fc-fly-right .28s cubic-bezier(.4,0,1,1) forwards; }
        .fc-fly-left  { animation: fc-fly-left  .28s cubic-bezier(.4,0,1,1) forwards; }
        @media (prefers-reduced-motion: reduce){ *{animation:none !important; transition:none !important} }
      `}</style>

      {/* ── Left sidebar ── */}
      <div className="flex flex-col flex-shrink-0" style={{ width: 272, background: "#101017", borderRight: "1px solid #1d1d2c" }}>

        {/* Subject tabs */}
        <div className="flex p-3 gap-1.5 flex-shrink-0" style={{ borderBottom: "1px solid #1d1d2c" }}>
          {SUBJECTS.map((s) => {
            const c = SUBJ_COLOR[s]; const active = subject === s;
            return (
              <button key={s} onClick={() => { setSubject(s); setChapter(null); setCards([]); }}
                className="flex-1 py-2 rounded-lg text-xs font-semibold transition-all"
                style={{ background: active ? `${c}18` : "transparent", color: active ? c : "#7a7a95", border: `1px solid ${active ? c + "44" : "#1d1d2c"}` }}>
                {SUBJ_ICON[s]}
              </button>
            );
          })}
        </div>

        <div className="px-4 py-2.5 flex-shrink-0">
          <span className="text-xs font-semibold uppercase tracking-widest" style={{ color }}>{subject}</span>
        </div>

        <div className="flex-1 overflow-y-auto">
          {chapters.map((ch) => {
            const active = chapter?.id === ch.id;
            return (
              <button key={ch.id} onClick={() => selectChapter(ch)}
                className="nt-ch w-full text-left px-4 py-3 transition-all"
                style={{ background: active ? `${color}12` : "transparent", borderLeft: `3px solid ${active ? color : "transparent"}`, color: active ? "#e8e8f0" : "#9a9ab5" }}>
                <div className="text-sm font-medium leading-snug">{ch.name}</div>
                <div className="text-xs mt-0.5" style={{ color: "#7a7a95" }}>Class {ch.class}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Right: flashcard area ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8" style={{ background: "#0a0a0f" }}>

        {!chapter && (
          <div className="flex flex-col items-center gap-4" style={{ color: "#7a7a95" }}>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
              style={{ background: "#101017", border: "1px solid #1d1d2c" }}>🃏</div>
            <div className="text-center">
              <div className="font-semibold" style={{ color: "#e8e8f0" }}>Select a chapter</div>
              <div className="text-sm mt-1">Pick any chapter from the list to start</div>
            </div>
          </div>
        )}

        {loading && (
          <div className="flex items-center gap-2" style={{ color: "#7a7a95" }}>
            <div className="flex gap-1.5">
              {[0,150,300].map((d) => (
                <span key={d} className="w-2 h-2 rounded-full"
                  style={{ background: "#6366f1", animation: `nt-bounce 1s ${d}ms infinite` }} />
              ))}
            </div>
            <span className="text-sm">Loading flashcards…</span>
          </div>
        )}

        {/* Done screen */}
        {done && (
          <div className="max-w-sm w-full text-center space-y-6">
            <div className="rounded-3xl p-8 relative overflow-hidden"
              style={{ background: "linear-gradient(135deg,#1a1a2e,#12121c)", border: "1px solid #2a2a44" }}>
              <div style={{ position:"absolute", top:-60, left:"50%", transform:"translateX(-50%)", width:240, height:240, background:"radial-gradient(circle,#6366f125,transparent 60%)", pointerEvents:"none" }} />
              <div className="text-5xl mb-4 relative">🎉</div>
              <h2 className="font-black text-xl mb-1 relative" style={{ color: "#e8e8f0" }}>Session Complete!</h2>
              <p className="text-sm mb-6 relative" style={{ color: "#7a7a95" }}>{chapter?.name}</p>
              <div className="flex justify-center gap-10 mb-6 relative">
                <div>
                  <div className="font-black text-3xl" style={{ color: "#22c55e" }}>{score.know}</div>
                  <div className="text-xs mt-0.5" style={{ color: "#7a7a95" }}>Know it ✓</div>
                </div>
                <div>
                  <div className="font-black text-3xl" style={{ color: "#f59e0b" }}>{score.review}</div>
                  <div className="text-xs mt-0.5" style={{ color: "#7a7a95" }}>Review ↻</div>
                </div>
              </div>
              <button onClick={restart}
                className="w-full py-3 rounded-xl font-semibold text-white text-sm relative"
                style={{ background: "linear-gradient(135deg,#6366f1,#7c3aed)" }}>
                Restart Session
              </button>
            </div>
          </div>
        )}

        {/* Active card */}
        {!loading && !done && card && (
          <div className="w-full max-w-lg space-y-5">

            {/* Progress row */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold" style={{ color: "#a5b4fc" }}>{idx + 1} / {cards.length}</span>
              <div className="flex items-center gap-2">
                {card.tag && (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full"
                    style={{ background: `${TAG_COLOR[card.tag] || "#6366f1"}18`, color: TAG_COLOR[card.tag] || "#a5b4fc", border: `1px solid ${TAG_COLOR[card.tag] || "#6366f1"}30` }}>
                    {card.tag}
                  </span>
                )}
                {card.difficulty && (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full"
                    style={{ background: `${DIFF_COLOR[card.difficulty] || "#6366f1"}18`, color: DIFF_COLOR[card.difficulty] || "#a5b4fc" }}>
                    {card.difficulty}
                  </span>
                )}
              </div>
            </div>

            {/* Thin progress bar with glowing tip */}
            <div className="rounded-full overflow-hidden relative" style={{ height: 3, background: "#1d1d2c" }}>
              <div className="h-full rounded-full relative" style={{ width: `${progress}%`, background: "linear-gradient(90deg,#6366f1,#8b5cf6)", transition: "width .5s cubic-bezier(.2,.7,.2,1)" }}>
                <div style={{ position:"absolute", right:0, top:"50%", transform:"translateY(-50%)", width:6, height:6, borderRadius:"50%", background:"#a5b4fc", boxShadow:"0 0 6px #a5b4fc" }} />
              </div>
            </div>

            {/* Deck depth — stacked cards behind */}
            <div className="relative" style={{ height: 260 }}>
              {cards.length > idx + 2 && (
                <div className="absolute inset-0 rounded-3xl" style={{ background:"#101017", border:"1px solid #1d1d2c", transform:"rotate(2deg) translateY(6px)", zIndex:0 }} />
              )}
              {cards.length > idx + 1 && (
                <div className="absolute inset-0 rounded-3xl" style={{ background:"#101017", border:"1px solid #1d1d2c", transform:"rotate(1deg) translateY(3px)", zIndex:1 }} />
              )}

            {/* 3D flip card */}
            <div className={`fc-scene absolute inset-0 ${leaving === "right" ? "fc-fly-right" : leaving === "left" ? "fc-fly-left" : entering ? "fc-enter" : ""}`}
              style={{ zIndex: 2 }}>
              <div className={`fc-card ${flipped ? "flipped" : ""}`}
                onClick={() => setFlipped((f) => !f)}
                style={{ cursor: "pointer", userSelect: "none" }}>

                {/* Front */}
                <div className="fc-face fc-front flex flex-col items-center justify-center rounded-3xl p-8 text-center"
                  style={{ background: "linear-gradient(135deg,#101017,#15151f)", border: "1px solid #1d1d2c", boxShadow: "0 8px 40px #6366f110, inset 0 1px 0 #ffffff06" }}>
                  <div className="text-xs font-semibold uppercase tracking-widest mb-5" style={{ color: "#7a7a95" }}>
                    Question — tap to reveal
                  </div>
                  <div className="font-semibold text-lg leading-relaxed" style={{ color: "#e8e8f0" }}>{card.front}</div>
                </div>

                {/* Back */}
                <div className="fc-face fc-back flex flex-col items-center justify-center rounded-3xl p-8 text-center"
                  style={{ background: "linear-gradient(135deg,#0d1a14,#101017)", border: "1px solid #22c55e33", boxShadow: "0 8px 40px #22c55e0a, inset 0 1px 0 #ffffff06" }}>
                  <div className="text-xs font-semibold uppercase tracking-widest mb-5" style={{ color: "#22c55e" }}>
                    Answer
                  </div>
                  <div className="text-base leading-relaxed" style={{ color: "#e8e8f0" }}>{card.back}</div>
                </div>
              </div>
            </div>
            </div>{/* /deck */}

            {/* Action buttons */}
            {flipped ? (
              <div className="flex gap-3">
                <button onClick={() => mark(false)}
                  className="flex-1 py-3.5 rounded-xl font-semibold text-sm transition-all"
                  style={{ background: "#f59e0b12", color: "#f59e0b", border: "1px solid #f59e0b33" }}>
                  ↻ Review Again
                </button>
                <button onClick={() => mark(true)}
                  className="flex-1 py-3.5 rounded-xl font-semibold text-sm transition-all"
                  style={{ background: "#22c55e12", color: "#22c55e", border: "1px solid #22c55e33" }}>
                  ✓ Know It
                </button>
              </div>
            ) : (
              <button onClick={() => setFlipped(true)}
                className="w-full py-3.5 rounded-xl font-semibold text-sm text-white transition-all"
                style={{ background: "linear-gradient(135deg,#6366f1,#7c3aed)" }}>
                Reveal Answer
              </button>
            )}

            {/* Hint */}
            <p className="text-xs text-center" style={{ color: "#3a3a5a" }}>
              Tap the card to flip · then mark how well you know it
            </p>
          </div>
        )}

        {!loading && !done && chapter && cards.length === 0 && !loading && (
          <div className="rounded-2xl px-5 py-4 text-sm text-center" style={{ background: "#101017", border: "1px solid #1d1d2c", color: "#f87171" }}>
            Flashcards not yet generated for this chapter.
          </div>
        )}
      </div>
    </div>
  );
}

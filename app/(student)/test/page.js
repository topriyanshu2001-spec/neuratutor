"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { NEET_CHAPTERS } from "@/lib/neet-chapters";
import { useSession }    from "next-auth/react";

// ── Anti-cheat hook ────────────────────────────
function useAntiCheat({ onViolation, maxViolations = 3 }) {
  const violations  = useRef(0);
  const [warning,   setWarning]  = useState(null);
  const [autoSubmit, setAutoSubmit] = useState(false);

  useEffect(() => {
    function handleBlur() {
      violations.current++;
      const remaining = maxViolations - violations.current;
      if (violations.current >= maxViolations) {
        setAutoSubmit(true);
        onViolation("auto_submit");
      } else {
        setWarning(`⚠️ Tab switch detected! ${remaining} warning${remaining === 1 ? "" : "s"} left before auto-submit.`);
        setTimeout(() => setWarning(null), 4000);
      }
    }
    function handleVisibility() { if (document.hidden) handleBlur(); }
    function handleRightClick(e) { e.preventDefault(); }
    function handleCopy(e)  { e.preventDefault(); }
    function handleCut(e)   { e.preventDefault(); }
    function handlePaste(e) { e.preventDefault(); }
    function handleKeyDown(e) {
      if (e.key === "PrintScreen") { e.preventDefault(); setWarning("⚠️ Screenshots are not allowed during tests."); setTimeout(() => setWarning(null), 3000); }
      if (e.ctrlKey && e.key === "p")                    e.preventDefault();
      if (e.key === "F12")                               e.preventDefault();
      if (e.ctrlKey && e.shiftKey && e.key === "I")     e.preventDefault();
      if (e.ctrlKey && e.key === "u")                    e.preventDefault();
    }
    window.addEventListener("blur",              handleBlur);
    document.addEventListener("visibilitychange", handleVisibility);
    document.addEventListener("contextmenu",     handleRightClick);
    document.addEventListener("copy",            handleCopy);
    document.addEventListener("cut",             handleCut);
    document.addEventListener("paste",           handlePaste);
    document.addEventListener("keydown",         handleKeyDown);
    return () => {
      window.removeEventListener("blur",              handleBlur);
      document.removeEventListener("visibilitychange", handleVisibility);
      document.removeEventListener("contextmenu",     handleRightClick);
      document.removeEventListener("copy",            handleCopy);
      document.removeEventListener("cut",             handleCut);
      document.removeEventListener("paste",           handlePaste);
      document.removeEventListener("keydown",         handleKeyDown);
    };
  }, [maxViolations, onViolation]);

  return { warning, autoSubmit, violationCount: violations.current };
}

// ── Watermark ────────────────────────────────
function Watermark({ studentId, name }) {
  const text = `${name} • ${studentId?.slice(-6)?.toUpperCase()} • NeuraTutor`;
  return (
    <div className="fixed inset-0 pointer-events-none select-none z-0 overflow-hidden opacity-5" style={{ userSelect:"none" }}>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="absolute w-full text-white text-sm font-bold whitespace-nowrap"
          style={{ top:`${i*13}%`, transform:"rotate(-25deg)", transformOrigin:"center" }}>
          {text} &nbsp;&nbsp;&nbsp; {text} &nbsp;&nbsp;&nbsp; {text}
        </div>
      ))}
    </div>
  );
}

// ── Test Selector ──────────────────────────────
function TestSelector({ onStart }) {
  const [type,       setType]    = useState("CHAPTER");
  const [subject,    setSubject] = useState("Biology");
  const [chapter,    setChapter] = useState("");
  const [difficulty, setDiff]    = useState("mixed");
  const [loading,    setLoading] = useState(false);
  const [error,      setError]   = useState("");

  const chapters = NEET_CHAPTERS[subject]?.chapters || [];

  async function start() {
    if (type === "CHAPTER" && !chapter) { setError("Please select a chapter"); return; }
    setLoading(true); setError("");
    const res  = await fetch("/api/test/create", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({
        type,
        ...(type==="CHAPTER" ? {chapterId:chapter,difficulty} : {}),
        ...(type==="SUBJECT"  ? {subject} : {}),
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data.error||"Failed to create test. Content may still be generating."); return; }
    onStart(data);
  }

  const TEST_TYPES = [
    ["CHAPTER","📖","Chapter Test","25Q · 30 min"],
    ["SUBJECT","📚","Subject Test","90Q · 90 min"],
    ["FULL_MOCK","🎯","Full Mock","180Q · 200 min"],
  ];
  const SUBJECTS = [["Biology","🧬","#22c55e"],["Chemistry","⚗️","#f59e0b"],["Physics","⚡","#3b82f6"]];
  const DIFFS    = [["mixed","Mixed"],["easy","Easy"],["medium","Medium"],["hard","Hard"]];
  const DIFF_CLR = { easy:"#22c55e", medium:"#f59e0b", hard:"#f87171", mixed:"#6366f1" };

  return (
    <div className="max-w-lg mx-auto py-4">
      <style>{`@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`}</style>
      <div className="mb-6">
        <h1 className="font-black tracking-tight" style={{ fontSize:"clamp(1.4rem,3vw,2rem)", color:"#e8e8f0" }}>Start a Test</h1>
        <p className="text-sm mt-1" style={{ color:"#7a7a95" }}>Tab switching is monitored · 3 violations = auto-submit</p>
      </div>

      <div className="rounded-3xl p-6 space-y-6" style={{ background:"#101017", border:"1px solid #1d1d2c" }}>

        {/* Test type */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color:"#a5b4fc" }}>Test Type</div>
          <div className="grid grid-cols-3 gap-3">
            {TEST_TYPES.map(([v,icon,label,detail]) => {
              const active = type === v;
              return (
                <button key={v} onClick={() => setType(v)}
                  className="py-4 px-3 rounded-2xl text-center transition-all"
                  style={{ background:active?"#6366f118":"#0a0a0f", border:`1.5px solid ${active?"#6366f1":"#1d1d2c"}` }}>
                  <div className="text-2xl mb-1.5">{icon}</div>
                  <div className="text-xs font-semibold" style={{ color:active?"#e8e8f0":"#9a9ab5" }}>{label}</div>
                  <div className="text-xs mt-0.5" style={{ color:"#7a7a95" }}>{detail}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Subject */}
        {type !== "FULL_MOCK" && (
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color:"#a5b4fc" }}>Subject</div>
            <div className="flex gap-2">
              {SUBJECTS.map(([s,icon,color]) => {
                const active = subject === s;
                return (
                  <button key={s} onClick={() => { setSubject(s); setChapter(""); }}
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all"
                    style={{ background:active?`${color}18`:"#0a0a0f", color:active?color:"#7a7a95", border:`1px solid ${active?color+"44":"#1d1d2c"}` }}>
                    {icon} {s}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Chapter select */}
        {type === "CHAPTER" && (
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color:"#a5b4fc" }}>Chapter</div>
            <select value={chapter} onChange={(e) => setChapter(e.target.value)}
              className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
              style={{ background:"#0a0a0f", border:"1px solid #1d1d2c", color:chapter?"#e8e8f0":"#7a7a95" }}>
              <option value="">Select a chapter…</option>
              {chapters.map((ch) => (
                <option key={ch.id} value={ch.id}>Class {ch.class} — {ch.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Difficulty */}
        {type === "CHAPTER" && (
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color:"#a5b4fc" }}>Difficulty</div>
            <div className="flex gap-2">
              {DIFFS.map(([v,l]) => {
                const active = difficulty === v; const c = DIFF_CLR[v];
                return (
                  <button key={v} onClick={() => setDiff(v)}
                    className="flex-1 py-2 rounded-xl text-xs font-semibold transition-all"
                    style={{ background:active?`${c}18`:"#0a0a0f", color:active?c:"#7a7a95", border:`1px solid ${active?c+"44":"#1d1d2c"}` }}>
                    {l}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl px-4 py-3 text-sm" style={{ background:"#f8717110", border:"1px solid #f8717130", color:"#f87171" }}>
            {error}
          </div>
        )}

        <button onClick={start} disabled={loading}
          className="w-full py-3.5 rounded-xl font-semibold text-white text-sm transition-all"
          style={{ background:loading?"#1d1d2c":"linear-gradient(135deg,#6366f1,#7c3aed)", opacity:loading?0.7:1 }}>
          {loading ? "Preparing test…" : "Start Test →"}
        </button>
      </div>
    </div>
  );
}

// ── Test Engine ────────────────────────────────
function TestEngine({ testData, onFinish, studentName, studentId }) {
  const { attemptId, questions, duration } = testData;
  const [answers,    setAnswers]    = useState({});
  const [current,    setCurrent]    = useState(0);
  const [timeLeft,   setTimeLeft]   = useState(duration * 60);
  const [submitting, setSubmitting] = useState(false);
  const startTime = useRef(Date.now());
  const timerRef  = useRef(null);
  const handleSubmitRef = useRef(null);

  const handleSubmit = useCallback(async (reason = "manual") => {
    if (submitting) return;
    clearInterval(timerRef.current);
    setSubmitting(true);
    const res  = await fetch("/api/test/submit", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({
        attemptId,
        timeTaken: Math.round((Date.now() - startTime.current) / 1000),
        submitReason: reason,
        answers: questions.map((q) => ({ questionId:q.id, selected:answers[q.id]||null })),
      }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (res.ok) onFinish(data);
  }, [submitting, attemptId, questions, answers, onFinish]);

  handleSubmitRef.current = handleSubmit;

  const { warning, autoSubmit } = useAntiCheat({
    onViolation: (type) => { if (type==="auto_submit") handleSubmitRef.current("auto_submit_tab_switch"); },
    maxViolations: 3,
  });

  useEffect(() => { if (autoSubmit) handleSubmitRef.current("auto_submit_tab_switch"); }, [autoSubmit]);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeLeft((s) => {
        if (s <= 1) { clearInterval(timerRef.current); handleSubmitRef.current("time_up"); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  const fmt = (s) =>
    `${String(Math.floor(s/3600)).padStart(2,"0")}:${String(Math.floor((s%3600)/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;

  const timePct   = (timeLeft / (duration * 60)) * 100;
  const timeColor = timePct > 33 ? "#22c55e" : timePct > 15 ? "#f59e0b" : "#f87171";
  const attempted = Object.keys(answers).length;
  const q         = questions[current];

  return (
    <div className="flex relative" style={{ height:"calc(100vh - 4rem)", margin:"-2rem", width:"calc(100% + 4rem)" }}>
      <style>{`
        @keyframes nt-q-in     { from{opacity:0;transform:translateX(24px)} to{opacity:1;transform:none} }
        @keyframes nt-opt-pick { 0%{transform:scale(1)} 40%{transform:scale(1.025)} 100%{transform:scale(1)} }
        @keyframes nt-timer-pulse { 0%,100%{opacity:1} 50%{opacity:.55} }
        .nt-q-slide { animation: nt-q-in .28s cubic-bezier(.2,.7,.2,1); }
        .nt-opt-sel { animation: nt-opt-pick .25s cubic-bezier(.2,.7,.2,1); }
        @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
      `}</style>

      <Watermark studentId={studentId} name={studentName} />

      {/* Tab-switch warning toast */}
      {warning && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-2xl font-semibold text-sm shadow-xl"
          style={{ background:"#f59e0b", color:"#1f1f0a" }}>
          {warning}
        </div>
      )}

      {/* Submitting overlay */}
      {submitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background:"#0a0a0fee" }}>
          <div className="rounded-3xl p-10 text-center" style={{ background:"#101017", border:"1px solid #1d1d2c" }}>
            <div className="w-8 h-8 border-2 border-t-transparent rounded-full mx-auto mb-4"
              style={{ borderColor:"#6366f1", borderTopColor:"transparent", animation:"spin 1s linear infinite" }} />
            <div className="font-semibold" style={{ color:"#e8e8f0" }}>Submitting your test…</div>
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden" style={{ background:"#0a0a0f" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3 flex-shrink-0"
          style={{ background:"#101017", borderBottom:"1px solid #1d1d2c" }}>
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold" style={{ color:"#e8e8f0" }}>Q {current+1} / {questions.length}</span>
            <span className="text-xs px-2.5 py-1 rounded-full font-semibold"
              style={{ background:"#6366f115", color:"#a5b4fc", border:"1px solid #6366f130" }}>
              {attempted} answered
            </span>
          </div>
          <div className="flex items-center gap-3">
            {/* Timer pill — pulses when under 1 minute */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono font-bold text-sm"
              style={{
                background: `${timeColor}12`,
                color: timeColor,
                border: `1px solid ${timeColor}30`,
                animation: timePct < 8 ? "nt-timer-pulse 1s ease-in-out infinite" : "none",
              }}>
              ⏱ {fmt(timeLeft)}
            </div>
            <button onClick={() => handleSubmit("manual")} disabled={submitting}
              className="px-4 py-1.5 rounded-xl font-semibold text-sm text-white"
              style={{ background:"linear-gradient(135deg,#6366f1,#7c3aed)" }}>
              Submit
            </button>
          </div>
        </div>

        {/* Question body */}
        <div className="flex-1 overflow-y-auto px-8 py-6 relative z-10">
          <div key={current} className="nt-q-slide max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color:"#7a7a95" }}>
              Question {current + 1}
            </div>
            <p className="font-medium leading-relaxed mb-6" style={{ color:"#e8e8f0", fontSize:"1rem", userSelect:"none" }}>
              {q?.question}
            </p>
            <div className="space-y-3">
              {["A","B","C","D"].map((opt) => {
                const selected = answers[q?.id] === opt;
                return (
                  <button key={opt}
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]:opt }))}
                    className={`w-full text-left px-5 py-4 rounded-2xl transition-all text-sm ${selected ? "nt-opt-sel" : ""}`}
                    style={{
                      background: selected ? "#6366f118" : "#101017",
                      border:     `1.5px solid ${selected ? "#6366f1" : "#1d1d2c"}`,
                      color:      selected ? "#e8e8f0" : "#9a9ab5",
                      userSelect: "none",
                    }}>
                    <span className="font-bold mr-3" style={{ color:selected?"#a5b4fc":"#3a3a5a" }}>{opt}.</span>
                    {q?.[`option${opt}`]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom nav */}
        <div className="flex gap-3 px-8 py-4 flex-shrink-0"
          style={{ borderTop:"1px solid #1d1d2c", background:"#101017" }}>
          <button onClick={() => setCurrent((c) => Math.max(0,c-1))} disabled={current===0}
            className="flex-1 py-3 rounded-xl text-sm font-semibold transition-all"
            style={{ background:"#0a0a0f", color:current===0?"#3a3a5a":"#9a9ab5", border:"1px solid #1d1d2c", opacity:current===0?0.4:1 }}>
            ← Previous
          </button>
          <button onClick={() => setCurrent((c) => Math.min(questions.length-1,c+1))} disabled={current===questions.length-1}
            className="flex-1 py-3 rounded-xl text-sm font-semibold text-white transition-all"
            style={{ background:current===questions.length-1?"#1d1d2c":"linear-gradient(135deg,#6366f1,#7c3aed)", opacity:current===questions.length-1?0.4:1 }}>
            Next →
          </button>
        </div>
      </div>

      {/* Question palette sidebar */}
      <div className="flex flex-col flex-shrink-0 overflow-y-auto p-4"
        style={{ width:200, background:"#101017", borderLeft:"1px solid #1d1d2c" }}>
        <div className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color:"#7a7a95" }}>Questions</div>
        <div className="grid gap-1.5" style={{ gridTemplateColumns:"repeat(5,1fr)" }}>
          {questions.map((qp,i) => {
            const answered  = !!answers[qp.id];
            const isCurrent = current === i;
            return (
              <button key={i} onClick={() => setCurrent(i)}
                className="w-8 h-8 rounded-lg text-xs font-bold transition-all"
                style={{
                  background: isCurrent?"#6366f1":answered?"#22c55e18":"#0a0a0f",
                  color:      isCurrent?"white":answered?"#22c55e":"#7a7a95",
                  border:     `1px solid ${isCurrent?"#6366f1":answered?"#22c55e44":"#1d1d2c"}`,
                }}>
                {i+1}
              </button>
            );
          })}
        </div>

        <div className="mt-4 space-y-2">
          {[["#22c55e","Answered"],["#0a0a0f","Not visited"]].map(([bg,label]) => (
            <div key={label} className="flex items-center gap-2 text-xs" style={{ color:"#7a7a95" }}>
              <div className="w-3.5 h-3.5 rounded-md flex-shrink-0"
                style={{ background:bg==="#0a0a0f"?bg:`${bg}18`, border:`1px solid ${bg==="#0a0a0f"?"#1d1d2c":bg+"44"}` }} />
              {label}
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-xl px-3 py-2.5 text-xs" style={{ background:"#f8717108", color:"#f87171", border:"1px solid #f8717120" }}>
          ⚠️ Tab switching is monitored
        </div>
      </div>
    </div>
  );
}

// ── Circular score ring ──────────────────────
function ScoreRing({ percentage, color }) {
  const [displayed, setDisplayed] = useState(0);
  const r    = 54;
  const circ = 2 * Math.PI * r;

  useEffect(() => {
    const start = performance.now();
    const dur   = 1200;
    function tick(now) {
      const p = Math.min((now - start) / dur, 1);
      const e = 1 - Math.pow(1 - p, 3);
      setDisplayed(percentage * e);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }, [percentage]);

  const offset = circ * (1 - Math.min(displayed, 100) / 100);
  return (
    <svg width={132} height={132} viewBox="0 0 132 132">
      <circle cx={66} cy={66} r={r} fill="none" stroke="#1d1d2c" strokeWidth={10} />
      <circle cx={66} cy={66} r={r} fill="none" stroke={color} strokeWidth={10}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round" transform="rotate(-90 66 66)" />
      <text x="50%" y="50%" dominantBaseline="middle" textAnchor="middle"
        fill={color} fontSize="22" fontWeight="900" fontFamily="inherit">
        {Math.round(displayed)}%
      </text>
    </svg>
  );
}

// ── Result Screen ──────────────────────────────
function ResultScreen({ result, onRetry }) {
  const { score, totalMarks, percentage, correct, wrong, skipped, questions, answers } = result;
  const [expanded, setExpanded] = useState(null);
  const ansMap = Object.fromEntries((answers||[]).map((a) => [a.questionId,a]));
  const [label,color] = percentage>=85?["Excellent! 🏆","#22c55e"]:percentage>=60?["Good Work! 👍","#f59e0b"]:["Keep Practicing! 💪","#f87171"];

  return (
    <div className="max-w-3xl mx-auto space-y-6 py-4">
      <style>{`
        @keyframes nt-fadein { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        .nt-ri { animation: nt-fadein .5s ease both; }
        @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
      `}</style>

      {/* Score card */}
      <div className="nt-ri rounded-3xl p-8 relative overflow-hidden text-center"
        style={{ background:"linear-gradient(135deg,#1a1a2e,#12121c)", border:`1.5px solid ${color}33` }}>
        <div style={{ position:"absolute", top:-60, left:"50%", transform:"translateX(-50%)", width:280, height:280, background:`radial-gradient(circle,${color}15,transparent 60%)`, pointerEvents:"none" }} />
        <div className="relative flex flex-col items-center gap-4">
          <ScoreRing percentage={percentage} color={color} />
          <div>
            <div className="font-black text-2xl mb-0.5" style={{ color:"#e8e8f0" }}>{score} / {totalMarks}</div>
            <div className="font-bold text-lg" style={{ color }}>{label}</div>
          </div>
          <div className="flex gap-10">
            {[["✓",correct,"#22c55e","Correct"],["✗",wrong,"#f87171","Wrong"],["—",skipped,"#7a7a95","Skipped"]].map(([s,v,c,l]) => (
              <div key={l} className="text-center">
                <div className="font-black text-2xl" style={{ color:c }}>{v}</div>
                <div className="text-xs mt-0.5" style={{ color:"#7a7a95" }}>{s} {l}</div>
              </div>
            ))}
          </div>
          <button onClick={onRetry}
            className="px-8 py-3 rounded-xl font-semibold text-white text-sm"
            style={{ background:"linear-gradient(135deg,#6366f1,#7c3aed)" }}>
            Take Another Test
          </button>
        </div>
      </div>

      {/* Question review */}
      <div className="text-sm font-semibold uppercase tracking-widest" style={{ color:"#7a7a95" }}>Question Review</div>
      <div className="space-y-3">
        {questions?.map((q,i) => {
          const ans  = ansMap[q.id];
          const isC  = ans?.isCorrect;
          const open = expanded === i;
          const borderColor = isC===true?"#22c55e44":isC===false?"#f8717144":"#1d1d2c";
          return (
            <div key={q.id} className="rounded-2xl p-4 cursor-pointer transition-all"
              style={{ background:"#101017", border:`1.5px solid ${borderColor}` }}
              onClick={() => setExpanded(open?null:i)}>
              <div className="flex items-start gap-3">
                <span className="flex-shrink-0 text-lg">{isC===true?"✅":isC===false?"❌":"⬜"}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium" style={{ color:"#e8e8f0" }}>
                    {i+1}. {q.question.length>120?q.question.slice(0,120)+"…":q.question}
                  </div>
                  {open && (
                    <div className="mt-3 space-y-2">
                      {["A","B","C","D"].map((opt) => {
                        const isRight = opt===q.correct, isSel = opt===ans?.selected;
                        return (
                          <div key={opt} className="px-3.5 py-2.5 rounded-xl text-sm"
                            style={{ background:isRight?"#22c55e12":isSel?"#f8717112":"#0a0a0f", color:isRight?"#86efac":isSel?"#fca5a5":"#9a9ab5", border:`1px solid ${isRight?"#22c55e44":isSel?"#f8717144":"#1d1d2c"}` }}>
                            <span className="font-bold mr-2">{opt}.</span>{q[`option${opt}`]}
                            {isRight&&<span className="ml-2 text-xs opacity-60">← Correct</span>}
                            {isSel&&!isRight&&<span className="ml-2 text-xs opacity-60">← Your answer</span>}
                          </div>
                        );
                      })}
                      <div className="px-4 py-3 rounded-xl text-sm"
                        style={{ background:"#6366f10e", color:"#c7d2fe", borderLeft:"3px solid #6366f1" }}>
                        💡 {q.explanation}
                      </div>
                      {q.ncertRef && <div className="text-xs" style={{ color:"#3a3a5a" }}>📚 {q.ncertRef}</div>}
                    </div>
                  )}
                </div>
                <span className="text-xs flex-shrink-0 mt-0.5" style={{ color:"#3a3a5a" }}>{open?"▲":"▼"}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────
export default function TestPage() {
  const { data: session } = useSession();
  const [phase,    setPhase]    = useState("select");
  const [testData, setTestData] = useState(null);
  const [result,   setResult]   = useState(null);

  if (phase==="select") return <TestSelector onStart={(d) => { setTestData(d); setPhase("test"); }} />;
  if (phase==="test")   return (
    <TestEngine
      testData={testData}
      studentName={session?.user?.name||"Student"}
      studentId={session?.user?.id||""}
      onFinish={(r) => { setResult(r); setPhase("result"); }}
    />
  );
  if (phase==="result") return <ResultScreen result={result} onRetry={() => { setPhase("select"); setTestData(null); setResult(null); }} />;
}

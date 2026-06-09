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
    // 1. Tab switch / window blur detection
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

    // 2. Visibility change (phone lock, app switch)
    function handleVisibility() {
      if (document.hidden) handleBlur();
    }

    // 3. Right-click disable
    function handleRightClick(e) { e.preventDefault(); }

    // 4. Copy / cut / paste disable
    function handleCopy(e)  { e.preventDefault(); }
    function handleCut(e)   { e.preventDefault(); }
    function handlePaste(e) { e.preventDefault(); }

    // 5. Print screen / screenshot shortcut (best effort)
    function handleKeyDown(e) {
      // Block PrintScreen
      if (e.key === "PrintScreen") {
        e.preventDefault();
        setWarning("⚠️ Screenshots are not allowed during tests.");
        setTimeout(() => setWarning(null), 3000);
      }
      // Block Ctrl+P (print)
      if (e.ctrlKey && e.key === "p") { e.preventDefault(); }
      // Block F12 devtools
      if (e.key === "F12") { e.preventDefault(); }
      // Block Ctrl+Shift+I devtools
      if (e.ctrlKey && e.shiftKey && e.key === "I") { e.preventDefault(); }
      // Block Ctrl+U view source
      if (e.ctrlKey && e.key === "u") { e.preventDefault(); }
    }

    window.addEventListener("blur",             handleBlur);
    document.addEventListener("visibilitychange", handleVisibility);
    document.addEventListener("contextmenu",    handleRightClick);
    document.addEventListener("copy",           handleCopy);
    document.addEventListener("cut",            handleCut);
    document.addEventListener("paste",          handlePaste);
    document.addEventListener("keydown",        handleKeyDown);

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

// ── Watermark component ────────────────────────
function Watermark({ studentId, name }) {
  const text = `${name} • ${studentId?.slice(-6)?.toUpperCase()} • NeuraTutor`;
  return (
    <div className="fixed inset-0 pointer-events-none select-none z-0 overflow-hidden opacity-5"
      style={{ userSelect: "none" }}>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="absolute w-full text-white text-sm font-bold whitespace-nowrap"
          style={{ top: `${i * 13}%`, transform: "rotate(-25deg)", transformOrigin: "center" }}>
          {text} &nbsp;&nbsp;&nbsp; {text} &nbsp;&nbsp;&nbsp; {text}
        </div>
      ))}
    </div>
  );
}

// ── Test Selector ──────────────────────────────
function TestSelector({ onStart }) {
  const [type,       setType]      = useState("CHAPTER");
  const [subject,    setSubject]   = useState("Biology");
  const [chapter,    setChapter]   = useState("");
  const [difficulty, setDiff]      = useState("mixed");
  const [loading,    setLoading]   = useState(false);
  const [error,      setError]     = useState("");

  const chapters = NEET_CHAPTERS[subject]?.chapters || [];

  async function start() {
    if (type === "CHAPTER" && !chapter) { setError("Please select a chapter"); return; }
    setLoading(true); setError("");

    const res  = await fetch("/api/test/create", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({
        type,
        ...(type === "CHAPTER" ? { chapterId: chapter, difficulty } : {}),
        ...(type === "SUBJECT"  ? { subject }                        : {}),
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data.error || "Failed to create test. Content may still be generating."); return; }
    onStart(data);
  }

  return (
    <div className="max-w-lg mx-auto fade-in">
      <h1 className="text-2xl font-bold text-white mb-2">Start a Test</h1>
      <p className="text-sm mb-8" style={{ color: "#6b7280" }}>
        Note: Tab switching during tests is monitored. 3 switches = auto submit.
      </p>

      <div className="card space-y-6">
        <div>
          <label className="block text-sm font-medium mb-3" style={{ color: "#a5b4fc" }}>Test Type</label>
          <div className="grid grid-cols-3 gap-3">
            {[["CHAPTER","📖 Chapter","25Q • 30min"],["SUBJECT","📚 Subject","90Q • 90min"],["FULL_MOCK","🎯 Full Mock","180Q • 200min"]].map(([v,l,d]) => (
              <button key={v} onClick={() => setType(v)}
                className="py-3 px-2 rounded-xl text-center transition-all"
                style={{ background: type===v ? "#6366f120":"#12121f", border:`1px solid ${type===v?"#6366f1":"#2d2d44"}` }}>
                <div className="text-sm font-semibold text-white">{l}</div>
                <div className="text-xs mt-1" style={{ color:"#6b7280" }}>{d}</div>
              </button>
            ))}
          </div>
        </div>

        {type !== "FULL_MOCK" && (
          <div>
            <label className="block text-sm font-medium mb-3" style={{ color:"#a5b4fc" }}>Subject</label>
            <div className="flex gap-2">
              {[["Biology","🧬","#22c55e"],["Chemistry","⚗️","#f59e0b"],["Physics","⚡","#3b82f6"]].map(([s,icon,color]) => (
                <button key={s} onClick={() => { setSubject(s); setChapter(""); }}
                  className="flex-1 py-2 rounded-lg text-sm font-semibold transition-all"
                  style={{ background:subject===s?`${color}20`:"#12121f", color:subject===s?color:"#6b7280", border:`1px solid ${subject===s?color+"44":"#2d2d44"}` }}>
                  {icon} {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {type === "CHAPTER" && (
          <div>
            <label className="block text-sm font-medium mb-3" style={{ color:"#a5b4fc" }}>Chapter</label>
            <select className="input" value={chapter} onChange={(e) => setChapter(e.target.value)}>
              <option value="">Select chapter...</option>
              {chapters.map((ch) => <option key={ch.id} value={ch.id}>Class {ch.class} — {ch.name}</option>)}
            </select>
          </div>
        )}

        {type === "CHAPTER" && (
          <div>
            <label className="block text-sm font-medium mb-3" style={{ color:"#a5b4fc" }}>Difficulty</label>
            <div className="flex gap-2">
              {[["mixed","Mixed"],["easy","Easy"],["medium","Medium"],["hard","Hard"]].map(([v,l]) => (
                <button key={v} onClick={() => setDiff(v)}
                  className="flex-1 py-2 rounded-lg text-sm transition-all"
                  style={{ background:difficulty===v?"#6366f120":"#12121f", color:difficulty===v?"#a5b4fc":"#6b7280", border:`1px solid ${difficulty===v?"#6366f144":"#2d2d44"}` }}>
                  {l}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && <div className="text-sm px-3 py-2 rounded-lg" style={{ background:"#2d050580", color:"#f87171" }}>{error}</div>}
        <button onClick={start} disabled={loading} className="btn-primary w-full">
          {loading ? "Preparing test..." : "Start Test →"}
        </button>
      </div>
    </div>
  );
}

// ── Test Engine (full anti-cheat) ──────────────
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
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({
        attemptId,
        timeTaken: Math.round((Date.now() - startTime.current) / 1000),
        submitReason: reason,
        answers: questions.map((q) => ({
          questionId: q.id,
          selected:   answers[q.id] || null,
        })),
      }),
    });

    const data = await res.json();
    setSubmitting(false);
    if (res.ok) onFinish(data);
  }, [submitting, attemptId, questions, answers, onFinish]);

  handleSubmitRef.current = handleSubmit;

  // Anti-cheat
  const { warning, autoSubmit } = useAntiCheat({
    onViolation: (type) => { if (type === "auto_submit") handleSubmitRef.current("auto_submit_tab_switch"); },
    maxViolations: 3,
  });

  // Auto submit on violation limit
  useEffect(() => {
    if (autoSubmit) handleSubmitRef.current("auto_submit_tab_switch");
  }, [autoSubmit]);

  // Timer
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
    <div className="flex -mt-8 -mx-8 relative" style={{ height:"calc(100vh - 0px)", width:"calc(100% + 4rem)" }}>

      {/* Watermark */}
      <Watermark studentId={studentId} name={studentName} />

      {/* Tab switch warning */}
      {warning && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl font-semibold text-sm shadow-lg"
          style={{ background:"#f59e0b", color:"#1f1f1f" }}>
          {warning}
        </div>
      )}

      {/* Submitting overlay */}
      {submitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background:"#0f0f13ee" }}>
          <div className="card text-center px-12 py-8">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <div className="text-white font-semibold">Submitting your test...</div>
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3 border-b flex-shrink-0"
          style={{ background:"#13131f", borderColor:"#2d2d44" }}>
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-white">Q {current+1}/{questions.length}</span>
            <span className="badge" style={{ background:"#6366f120", color:"#a5b4fc" }}>{attempted} answered</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono text-lg font-bold" style={{ color:timeColor }}>{fmt(timeLeft)}</span>
            <button onClick={() => handleSubmit("manual")} disabled={submitting} className="btn-primary py-1.5 px-4 text-sm">
              Submit
            </button>
          </div>
        </div>

        {/* Question */}
        <div className="flex-1 overflow-y-auto p-6 relative z-10">
          <div className="max-w-2xl">
            <p className="text-base font-medium text-white leading-relaxed mb-6"
              style={{ userSelect:"none" }}>
              {q?.question}
            </p>
            <div className="space-y-3">
              {["A","B","C","D"].map((opt) => {
                const selected = answers[q?.id] === opt;
                return (
                  <button key={opt}
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                    className="w-full text-left px-5 py-4 rounded-xl transition-all text-sm"
                    style={{ background:selected?"#6366f120":"#1a1a2e", border:`2px solid ${selected?"#6366f1":"#2d2d44"}`, color:selected?"white":"#9ca3af", userSelect:"none" }}>
                    <span className="font-bold mr-3" style={{ color:selected?"#a5b4fc":"#4a4a6a" }}>{opt}.</span>
                    {q?.[`option${opt}`]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Nav */}
        <div className="flex gap-3 px-6 py-4 border-t flex-shrink-0" style={{ borderColor:"#2d2d44" }}>
          <button onClick={() => setCurrent((c) => Math.max(0,c-1))} disabled={current===0} className="btn-secondary flex-1">← Prev</button>
          <button onClick={() => setCurrent((c) => Math.min(questions.length-1,c+1))} disabled={current===questions.length-1} className="btn-primary flex-1">Next →</button>
        </div>
      </div>

      {/* Question palette */}
      <div className="w-52 flex flex-col border-l overflow-y-auto p-4 flex-shrink-0 relative z-10"
        style={{ background:"#13131f", borderColor:"#2d2d44" }}>
        <div className="text-xs font-semibold mb-3" style={{ color:"#6b7280" }}>QUESTIONS</div>
        <div className="grid grid-cols-5 gap-1.5">
          {questions.map((q,i) => {
            const answered  = !!answers[q.id];
            const isCurrent = current===i;
            return (
              <button key={i} onClick={() => setCurrent(i)}
                className="w-8 h-8 rounded text-xs font-semibold"
                style={{ background:isCurrent?"#6366f1":answered?"#22c55e20":"#1a1a2e", color:isCurrent?"white":answered?"#22c55e":"#6b7280", border:`1px solid ${isCurrent?"#6366f1":answered?"#22c55e44":"#2d2d44"}` }}>
                {i+1}
              </button>
            );
          })}
        </div>
        <div className="mt-4 space-y-1.5 text-xs" style={{ color:"#6b7280" }}>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded" style={{ background:"#22c55e20",border:"1px solid #22c55e44" }}/> Answered</div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded" style={{ background:"#1a1a2e",border:"1px solid #2d2d44" }}/> Not visited</div>
        </div>
        <div className="mt-4 text-xs px-2 py-2 rounded-lg" style={{ background:"#2d050520",color:"#f87171",border:"1px solid #f8717120" }}>
          ⚠️ Switching tabs or apps is monitored
        </div>
      </div>
    </div>
  );
}

// ── Result Screen ──────────────────────────────
function ResultScreen({ result, onRetry }) {
  const { score, totalMarks, percentage, correct, wrong, skipped, questions, answers } = result;
  const [expanded, setExpanded] = useState(null);
  const ansMap  = Object.fromEntries((answers||[]).map((a) => [a.questionId,a]));
  const [label,color] = percentage>=85?["Excellent! 🏆","#22c55e"]:percentage>=60?["Good Work! 👍","#f59e0b"]:["Keep Practicing! 💪","#f87171"];

  return (
    <div className="max-w-3xl mx-auto space-y-6 fade-in">
      <div className="card text-center" style={{ borderColor:color+"44" }}>
        <div className="text-4xl font-black mb-1" style={{ color }}>{score}/{totalMarks}</div>
        <div className="text-xl font-bold text-white">{label}</div>
        <div className="text-sm mt-1" style={{ color:"#6b7280" }}>{percentage}%</div>
        <div className="flex justify-center gap-10 mt-5">
          {[["✓",correct,"#22c55e","Correct"],["✗",wrong,"#f87171","Wrong"],["—",skipped,"#6b7280","Skipped"]].map(([s,v,c,l]) => (
            <div key={l}><div className="text-2xl font-bold" style={{ color:c }}>{v}</div><div className="text-xs mt-0.5" style={{ color:"#6b7280" }}>{s} {l}</div></div>
          ))}
        </div>
        <button onClick={onRetry} className="btn-primary mt-6">Take Another Test</button>
      </div>

      <h2 className="font-bold text-white">Question Review</h2>
      <div className="space-y-3">
        {questions?.map((q,i) => {
          const ans   = ansMap[q.id];
          const isC   = ans?.isCorrect;
          const open  = expanded===i;
          const bCol  = isC===true?"#22c55e44":isC===false?"#f8717144":"#2d2d44";
          return (
            <div key={q.id} className="card cursor-pointer" style={{ borderColor:bCol }} onClick={() => setExpanded(open?null:i)}>
              <div className="flex items-start gap-3">
                <span className="text-lg flex-shrink-0">{isC===true?"✅":isC===false?"❌":"⬜"}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white">{i+1}. {q.question.length>120?q.question.slice(0,120)+"…":q.question}</div>
                  {open && (
                    <div className="mt-3 space-y-2 fade-in">
                      {["A","B","C","D"].map((opt) => {
                        const isRight=opt===q.correct, isSel=opt===ans?.selected;
                        return (
                          <div key={opt} className="px-3 py-2 rounded-lg text-sm"
                            style={{ background:isRight?"#22c55e15":isSel?"#f8717115":"#12121f", color:isRight?"#86efac":isSel?"#fca5a5":"#9ca3af", border:`1px solid ${isRight?"#22c55e44":isSel?"#f8717144":"transparent"}` }}>
                            <span className="font-bold mr-2">{opt}.</span>{q[`option${opt}`]}
                            {isRight&&<span className="ml-2 text-xs opacity-70">← Correct</span>}
                            {isSel&&!isRight&&<span className="ml-2 text-xs opacity-70">← Your answer</span>}
                          </div>
                        );
                      })}
                      <div className="px-3 py-3 rounded-lg text-sm" style={{ background:"#6366f110",color:"#c7d2fe",borderLeft:"3px solid #6366f1" }}>
                        💡 {q.explanation}
                      </div>
                      {q.ncertRef&&<div className="text-xs" style={{ color:"#4a4a6a" }}>📚 {q.ncertRef}</div>}
                    </div>
                  )}
                </div>
                <span className="text-xs flex-shrink-0" style={{ color:"#4a4a6a" }}>{open?"▲":"▼"}</span>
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
      studentName={session?.user?.name || "Student"}
      studentId={session?.user?.id || ""}
      onFinish={(r) => { setResult(r); setPhase("result"); }}
    />
  );
  if (phase==="result") return <ResultScreen result={result} onRetry={() => { setPhase("select"); setTestData(null); setResult(null); }} />;
}

"use client";
import { useEffect, useState, useRef } from "react";
import { useSession }                  from "next-auth/react";
import Link                            from "next/link";
import { CountUp }                     from "@/components/ui/animate";

function useReveal() {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && setShown(true),
      { threshold: 0.1 }
    );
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
      transform:  shown ? "translateY(0)" : "translateY(24px)",
      transition: `opacity .7s ease ${delay}ms, transform .7s cubic-bezier(.2,.7,.2,1) ${delay}ms`,
    }}>
      {children}
    </div>
  );
}

const SUBJECT_COLOR = { Biology: "#22c55e", Chemistry: "#f59e0b", Physics: "#3b82f6" };
const SUBJECT_ICON  = { Biology: "🧬",      Chemistry: "⚗️",       Physics: "⚡" };

export default function DashboardPage() {
  const { data: session } = useSession();
  const [perf,    setPerf]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/performance")
      .then((r) => r.json())
      .then((d) => { setPerf(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const name     = session?.user?.name?.split(" ")[0] || "Student";
  const hour     = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const STATS = [
    { label: "Study Streak",    value: `${perf?.streak?.current || 0}d`,                           icon: "🔥" },
    { label: "Tests Taken",     value: perf?.totalTestsTaken || 0,                                  icon: "📝" },
    { label: "Mistakes to Fix", value: perf?.mistakeCount    || 0,                                  icon: "⚠️" },
    { label: "Study Time",      value: `${Math.round((perf?.totalStudyMinutes || 0) / 60)}h`,       icon: "⏱️" },
  ];

  const ACTIONS = [
    { href: "/learn/notes",      icon: "📖", title: "Read Notes",   desc: "AI notes, 3 levels",        color: "#6366f1" },
    { href: "/learn/flashcards", icon: "🃏", title: "Flashcards",   desc: "Active-recall revision",     color: "#22c55e" },
    { href: "/tutor",            icon: "🧠", title: "Ask Neura",    desc: "24/7 AI doubt solver",       color: "#8b5cf6" },
    { href: "/test",             icon: "📝", title: "Take a Test",  desc: "Chapter, subject or mock",   color: "#3b82f6" },
    { href: "/performance",      icon: "📊", title: "Performance",  desc: "Trends & weak areas",        color: "#a5b4fc" },
    { href: "/learn/mindmap",    icon: "🗺️", title: "Mind Maps",   desc: "Visual chapter summaries",   color: "#ec4899" },
  ];

  return (
    <div className="relative space-y-8 pb-12">
      <style>{`
        @keyframes nt-streak { 0%,100%{transform:scale(1)} 50%{transform:scale(1.25)} }
        .nt-card { transition: transform .25s ease, border-color .25s ease, background .25s ease, box-shadow .25s ease; }
        .nt-card:hover { transform: translateY(-4px); border-color: #6366f199 !important; background: #15151f !important; box-shadow: 0 12px 30px #6366f130; }
        .nt-cta  { transition: transform .15s ease, box-shadow .3s ease; }
        .nt-cta:hover { transform: translateY(-2px); box-shadow: 0 12px 30px #6366f155; }
        @media (prefers-reduced-motion: reduce){ *{animation:none !important; transition:none !important} }
      `}</style>

      {/* scoped ambient glow — absolute so it stays within the layout column */}
      <div style={{ position: "absolute", top: -60, right: -60, width: 480, height: 480, background: "radial-gradient(circle,#6366f118,transparent 65%)", pointerEvents: "none", zIndex: 0 }} />

      {/* ── Welcome header ── */}
      <Reveal>
        <div className="relative flex items-start justify-between flex-wrap gap-4" style={{ zIndex: 1 }}>
          <div>
            <p className="text-xs mb-1.5" style={{ color: "#7a7a95" }}>
              {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <h1 className="font-black tracking-tight" style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)", color: "#e8e8f0" }}>
              {greeting},{" "}
              <span style={{ background: "linear-gradient(90deg,#818cf8,#c084fc)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                {name}
              </span>{" "}
              <span style={{ WebkitTextFillColor: "initial" }}>👋</span>
            </h1>
            <p className="text-sm mt-1" style={{ color: "#7a7a95" }}>Your NEET prep dashboard</p>
          </div>
          <Link href="/test"
            className="nt-cta px-5 py-2.5 rounded-xl font-semibold text-white text-sm flex-shrink-0"
            style={{ background: "linear-gradient(135deg,#6366f1,#7c3aed)" }}>
            Start Test →
          </Link>
        </div>
      </Reveal>

      {/* ── Stat cards ── */}
      <div className="relative grid grid-cols-2 lg:grid-cols-4 gap-4" style={{ zIndex: 1 }}>
        {[
          { label:"Study Streak", icon:"🔥", iconStyle:{ animation:"nt-streak 2s ease-in-out infinite" }, node: loading ? "—" : <><CountUp end={perf?.streak?.current||0} /><span className="text-lg">d</span></> },
          { label:"Tests Taken",  icon:"📝", iconStyle:{},                                                  node: loading ? "—" : <CountUp end={perf?.totalTestsTaken||0} /> },
          { label:"Mistakes",     icon:"⚠️", iconStyle:{},                                                  node: loading ? "—" : <CountUp end={perf?.mistakeCount||0} /> },
          { label:"Study Time",   icon:"⏱️", iconStyle:{},                                                  node: loading ? "—" : <><CountUp end={Math.round((perf?.totalStudyMinutes||0)/60)} /><span className="text-lg">h</span></> },
        ].map((s, i) => (
          <Reveal key={s.label} delay={i * 80}>
            <div className="nt-card rounded-2xl p-5" style={{ background: "#101017", border: "1px solid #1d1d2c" }}>
              <div className="text-xl mb-3" style={s.iconStyle}>{s.icon}</div>
              <div className="font-black text-3xl mb-1" style={{ color: "#a5b4fc" }}>
                {s.node}
              </div>
              <div className="text-xs" style={{ color: "#7a7a95" }}>{s.label}</div>
            </div>
          </Reveal>
        ))}
      </div>

      {/* ── Subject accuracy ── */}
      <div className="relative" style={{ zIndex: 1 }}>
        <Reveal>
          <p className="text-xs font-semibold mb-3 uppercase tracking-widest" style={{ color: "#7a7a95" }}>
            Subject Accuracy
          </p>
        </Reveal>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {["Biology", "Chemistry", "Physics"].map((subj, i) => {
            const color = SUBJECT_COLOR[subj];
            const acc   = perf?.subjectAccuracy?.[subj] || 0;
            return (
              <Reveal key={subj} delay={i * 80}>
                <div className="nt-card rounded-2xl p-5" style={{ background: "#101017", border: "1px solid #1d1d2c" }}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span>{SUBJECT_ICON[subj]}</span>
                      <span className="font-semibold text-sm" style={{ color: "#e8e8f0" }}>{subj}</span>
                    </div>
                    <span className="font-black text-lg" style={{ color }}>
                      {loading ? "—" : <><CountUp end={acc} /><span>%</span></>}
                    </span>
                  </div>
                  <div className="rounded-full overflow-hidden" style={{ height: 4, background: "#1d1d2c" }}>
                    <div style={{
                      height: "100%", borderRadius: "9999px",
                      width: loading ? "0%" : `${acc}%`,
                      background: color,
                      transition: "width 1s cubic-bezier(.2,.7,.2,1)",
                    }} />
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>

      {/* ── Today's focus ── */}
      <Reveal delay={80}>
        <div className="relative rounded-2xl p-6 overflow-hidden" style={{ background: "linear-gradient(135deg,#1a1a2e,#12121c)", border: "1px solid #2a2a44", zIndex: 1 }}>
          <div style={{ position: "absolute", top: -80, right: -60, width: 280, height: 280, background: "radial-gradient(circle,#6366f122,transparent 60%)", pointerEvents: "none" }} />
          <div className="relative flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full mb-3"
                style={{ background: "#6366f115", color: "#a5b4fc", border: "1px solid #6366f133" }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#6366f1" }} />
                Today's Focus
              </div>
              <h3 className="font-bold mb-1" style={{ color: "#e8e8f0" }}>Keep your streak going</h3>
              <p className="text-sm" style={{ color: "#7a7a95" }}>Practice a chapter test or revise flashcards to stay on track.</p>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <Link href="/learn/flashcards"
                className="nt-cta px-4 py-2 rounded-xl text-sm font-semibold text-white"
                style={{ background: "linear-gradient(135deg,#6366f1,#7c3aed)" }}>
                Revise →
              </Link>
              <Link href="/test"
                className="px-4 py-2 rounded-xl text-sm font-semibold"
                style={{ background: "#1d1d2c", color: "#c7c7e0", border: "1px solid #26263c" }}>
                Take test
              </Link>
            </div>
          </div>
        </div>
      </Reveal>

      {/* ── Quick actions ── */}
      <div className="relative" style={{ zIndex: 1 }}>
        <Reveal>
          <p className="text-xs font-semibold mb-3 uppercase tracking-widest" style={{ color: "#7a7a95" }}>
            Quick Start
          </p>
        </Reveal>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {ACTIONS.map((item, i) => (
            <Reveal key={item.href} delay={(i % 3) * 80}>
              <Link href={item.href}
                className="nt-card block rounded-2xl p-5"
                style={{ background: "#101017", border: "1px solid #1d1d2c", textDecoration: "none" }}>
                <div className="w-10 h-10 flex items-center justify-center rounded-xl mb-4 text-xl"
                  style={{ background: `${item.color}18`, border: `1px solid ${item.color}30` }}>
                  {item.icon}
                </div>
                <div className="font-semibold text-sm" style={{ color: "#e8e8f0" }}>{item.title}</div>
                <div className="text-xs mt-1" style={{ color: "#7a7a95" }}>{item.desc}</div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>

      {/* ── Weak areas ── */}
      {!loading && perf?.weakChapters?.length > 0 && (
        <Reveal>
          <div className="relative rounded-2xl p-5" style={{ background: "#101017", border: "1px solid #f8717130", zIndex: 1 }}>
            <p className="text-xs font-semibold mb-4 uppercase tracking-widest" style={{ color: "#f87171" }}>
              ⚠️  Needs Attention
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {perf.weakChapters.map((ch) => (
                <Link key={ch.name} href="/learn/notes"
                  className="flex items-center justify-between px-4 py-3 rounded-xl"
                  style={{ background: "#13131e", border: "1px solid #1d1d2c", textDecoration: "none" }}>
                  <div>
                    <div className="text-sm font-medium" style={{ color: "#e8e8f0" }}>{ch.name}</div>
                    <div className="text-xs mt-0.5" style={{ color: "#7a7a95" }}>{ch.subject}</div>
                  </div>
                  <span className="text-sm font-black" style={{ color: "#f87171" }}>{ch.accuracy}%</span>
                </Link>
              ))}
            </div>
          </div>
        </Reveal>
      )}
    </div>
  );
}

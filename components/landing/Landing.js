"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";

/* ─────────────────────────────────────────────────────────
   NeuraTutor landing page
   Audience: NEET coaching institute owners (B2B buyers)
   Direction: premium dark, AI-forward, restrained motion
   ───────────────────────────────────────────────────────── */

const SUBJECTS = [
  { key: "B", name: "Biology",   color: "#22c55e", q: "Which cell organelle is the site of photosynthesis?" },
  { key: "C", name: "Chemistry", color: "#f59e0b", q: "What hybridisation does carbon show in ethyne?" },
  { key: "P", name: "Physics",   color: "#3b82f6", q: "A body in projectile motion — what stays constant?" },
];

function useReveal() {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && setShown(true),
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, shown];
}

function Reveal({ children, delay = 0 }) {
  const [ref, shown] = useReveal();
  return (
    <div
      ref={ref}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? "translateY(0)" : "translateY(24px)",
        transition: `opacity .7s ease ${delay}ms, transform .7s cubic-bezier(.2,.7,.2,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

/* Hero — a live "AI tutor answering" loop that rotates through subjects */
function HeroDemo() {
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState("");
  const subj = SUBJECTS[i];

  useEffect(() => {
    let char = 0;
    setTyped("");
    const type = setInterval(() => {
      char++;
      setTyped(subj.q.slice(0, char));
      if (char >= subj.q.length) clearInterval(type);
    }, 28);
    const next = setTimeout(() => setI((p) => (p + 1) % SUBJECTS.length), 4200);
    return () => { clearInterval(type); clearTimeout(next); };
  }, [i]);

  return (
    <div
      className="rounded-2xl p-5 w-full max-w-md"
      style={{
        background: "linear-gradient(180deg,#15151f,#101017)",
        border: "1px solid #23233a",
        boxShadow: `0 0 60px ${subj.color}18, inset 0 1px 0 #ffffff08`,
        transition: "box-shadow .8s ease",
      }}
    >
      <div className="flex items-center gap-2 mb-4">
        {SUBJECTS.map((s, idx) => (
          <span
            key={s.key}
            className="text-xs font-semibold px-2.5 py-1 rounded-lg transition-all"
            style={{
              background: idx === i ? s.color + "22" : "#1c1c2a",
              color: idx === i ? s.color : "#5b5b76",
              border: `1px solid ${idx === i ? s.color + "55" : "transparent"}`,
            }}
          >
            {s.name}
          </span>
        ))}
      </div>

      {/* student bubble */}
      <div className="flex justify-end mb-3">
        <div
          className="text-sm px-3.5 py-2.5 rounded-2xl rounded-br-md max-w-[85%]"
          style={{ background: "#6366f1", color: "white", minHeight: 20 }}
        >
          {typed}
          <span className="inline-block w-1.5 h-4 ml-0.5 align-middle animate-pulse" style={{ background: "#ffffff99" }} />
        </div>
      </div>

      {/* tutor bubble */}
      <div className="flex items-start gap-2">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0"
          style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
        >🧠</div>
        <div
          className="text-sm px-3.5 py-2.5 rounded-2xl rounded-tl-md"
          style={{ background: "#1a1a28", color: "#c7c7e0", border: "1px solid #26263c" }}
        >
          <span style={{ color: subj.color }}>Neura</span> is solving this step by step…
          <span className="inline-flex gap-1 ml-1">
            <Dot d={0} /><Dot d={150} /><Dot d={300} />
          </span>
        </div>
      </div>
    </div>
  );
}

function Dot({ d }) {
  return (
    <span
      className="w-1.5 h-1.5 rounded-full inline-block"
      style={{ background: "#6366f1", animation: `nt-bounce 1s ${d}ms infinite ease-in-out` }}
    />
  );
}

const FEATURES = [
  { icon: "📘", title: "Complete notes, 3 levels", body: "Every chapter explained from beginner to advanced — full NCERT coverage, written for NEET." },
  { icon: "🃏", title: "Flashcards & mind maps", body: "Active-recall flashcards and visual mind maps for fast, sticky revision." },
  { icon: "📝", title: "Huge question bank", body: "Hundreds of questions per chapter with 14-day rotation, so practice never gets stale." },
  { icon: "🧠", title: "Neura — AI doubt tutor", body: "Students type or photograph any doubt and get a clear, step-by-step solution instantly." },
  { icon: "🎯", title: "Full NTA-style mocks", body: "Timed mock papers that mirror the real exam, with deep performance analysis." },
  { icon: "🔒", title: "Built for institutes", body: "Device-locked accounts, anti-cheat test mode, and per-student licensing you control." },
];

const STATS = [
  { n: "86", l: "Chapters covered" },
  { n: "3", l: "Subjects, Class 11 + 12" },
  { n: "24/7", l: "AI doubt solving" },
  { n: "100%", l: "NCERT-aligned" },
];

export default function Landing() {
  return (
    <div style={{ background: "#0a0a0f", color: "#e8e8f0", minHeight: "100vh", overflowX: "hidden" }}>
      <style>{`
        @keyframes nt-bounce { 0%,100%{transform:translateY(0);opacity:.4} 50%{transform:translateY(-4px);opacity:1} }
        @keyframes nt-float  { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
        @keyframes nt-grid   { 0%{background-position:0 0} 100%{background-position:40px 40px} }
        .nt-link:hover { color:#fff !important; }
        .nt-cta { transition: transform .15s ease, box-shadow .3s ease; }
        .nt-cta:hover { transform: translateY(-2px); box-shadow: 0 12px 30px #6366f155; }
        .nt-card { transition: transform .25s ease, border-color .25s ease, background .25s ease; }
        .nt-card:hover { transform: translateY(-4px); border-color:#6366f199; background:#15151f; }
        @media (prefers-reduced-motion: reduce){ *{animation:none !important; transition:none !important} }
      `}</style>

      {/* ambient grid + glow */}
      <div style={{
        position: "fixed", inset: 0, pointerEvents: "none", opacity: 0.5,
        backgroundImage: "linear-gradient(#ffffff06 1px,transparent 1px),linear-gradient(90deg,#ffffff06 1px,transparent 1px)",
        backgroundSize: "40px 40px", animation: "nt-grid 8s linear infinite", maskImage: "radial-gradient(ellipse at 50% 0%, #000 0%, transparent 70%)",
      }} />
      <div style={{ position: "fixed", top: -200, left: "50%", transform: "translateX(-50%)", width: 700, height: 700, background: "radial-gradient(circle,#6366f130,transparent 60%)", pointerEvents: "none" }} />

      {/* nav */}
      <nav className="relative flex items-center justify-between px-6 md:px-10 py-5 max-w-6xl mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-white"
            style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>N</div>
          <span className="font-bold text-lg">NeuraTutor</span>
        </div>
        <div className="flex items-center gap-6 text-sm" style={{ color: "#9a9ab5" }}>
          <a href="#features" className="nt-link hidden md:inline transition-colors">Features</a>
          <a href="#how" className="nt-link hidden md:inline transition-colors">How it works</a>
          <Link href="/login" className="nt-link transition-colors">Sign in</Link>
          <Link href="/login" className="nt-cta px-4 py-2 rounded-lg font-semibold text-white"
            style={{ background: "#6366f1" }}>Book a demo</Link>
        </div>
      </nav>

      {/* hero */}
      <section className="relative max-w-6xl mx-auto px-6 md:px-10 pt-12 md:pt-20 pb-24 grid md:grid-cols-2 gap-12 items-center">
        <div>
          <Reveal>
            <span className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full mb-6"
              style={{ background: "#6366f115", color: "#a5b4fc", border: "1px solid #6366f133" }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#6366f1" }} />
              AI-powered NEET preparation
            </span>
          </Reveal>
          <Reveal delay={80}>
            <h1 className="font-black leading-[1.05] tracking-tight mb-6"
              style={{ fontSize: "clamp(2.2rem,5vw,3.6rem)" }}>
              Give every student a<br />
              <span style={{ background: "linear-gradient(90deg,#818cf8,#c084fc)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                personal AI tutor.
              </span>
            </h1>
          </Reveal>
          <Reveal delay={160}>
            <p className="text-base md:text-lg mb-8 max-w-md leading-relaxed" style={{ color: "#9a9ab5" }}>
              NeuraTutor gives your coaching institute a complete NEET platform — full notes, flashcards,
              mock tests, and a 24/7 AI doubt-solver — under your own brand.
            </p>
          </Reveal>
          <Reveal delay={240}>
            <div className="flex flex-wrap gap-3">
              <Link href="/login" className="nt-cta px-6 py-3.5 rounded-xl font-semibold text-white"
                style={{ background: "linear-gradient(135deg,#6366f1,#7c3aed)" }}>
                Book a demo →
              </Link>
              <a href="#features" className="px-6 py-3.5 rounded-xl font-semibold transition-colors"
                style={{ background: "#16161f", color: "#c7c7e0", border: "1px solid #26263c" }}>
                See features
              </a>
            </div>
          </Reveal>
        </div>

        <Reveal delay={200}>
          <div style={{ animation: "nt-float 5s ease-in-out infinite" }}>
            <HeroDemo />
          </div>
        </Reveal>
      </section>

      {/* stats strip */}
      <section className="relative max-w-5xl mx-auto px-6 md:px-10 pb-20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {STATS.map((s, i) => (
            <Reveal key={s.l} delay={i * 80}>
              <div className="text-center py-6 rounded-2xl" style={{ background: "#101017", border: "1px solid #1d1d2c" }}>
                <div className="font-black text-3xl mb-1" style={{ color: "#a5b4fc" }}>{s.n}</div>
                <div className="text-xs" style={{ color: "#7a7a95" }}>{s.l}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* features */}
      <section id="features" className="relative max-w-6xl mx-auto px-6 md:px-10 py-16">
        <Reveal>
          <h2 className="font-black text-center mb-3" style={{ fontSize: "clamp(1.8rem,4vw,2.6rem)" }}>
            Everything a NEET aspirant needs
          </h2>
          <p className="text-center mb-14 max-w-xl mx-auto" style={{ color: "#9a9ab5" }}>
            One platform replaces scattered notes, question PDFs, and unanswered doubts.
          </p>
        </Reveal>
        <div className="grid md:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 100}>
              <div className="nt-card h-full rounded-2xl p-6" style={{ background: "#101017", border: "1px solid #1d1d2c" }}>
                <div className="text-3xl mb-4">{f.icon}</div>
                <h3 className="font-bold text-lg mb-2">{f.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "#9a9ab5" }}>{f.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="relative max-w-5xl mx-auto px-6 md:px-10 py-16">
        <Reveal>
          <h2 className="font-black text-center mb-14" style={{ fontSize: "clamp(1.8rem,4vw,2.6rem)" }}>
            Live in three steps
          </h2>
        </Reveal>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { step: "Onboard", body: "We set up your institute account and add your students with seat-based licences." },
            { step: "Students learn", body: "They study notes, drill questions, take mocks, and ask Neura any doubt, 24/7." },
            { step: "You track", body: "See every student's progress, weak chapters, and mock scores from one dashboard." },
          ].map((s, i) => (
            <Reveal key={s.step} delay={i * 120}>
              <div className="relative rounded-2xl p-6 h-full" style={{ background: "#101017", border: "1px solid #1d1d2c" }}>
                <div className="font-black text-5xl mb-3" style={{ color: "#1d1d2c" }}>{i + 1}</div>
                <h3 className="font-bold text-lg mb-2" style={{ marginTop: -28, paddingLeft: 2 }}>{s.step}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "#9a9ab5" }}>{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative max-w-4xl mx-auto px-6 md:px-10 py-20">
        <Reveal>
          <div className="rounded-3xl p-10 md:p-14 text-center relative overflow-hidden"
            style={{ background: "linear-gradient(135deg,#1a1a2e,#12121c)", border: "1px solid #2a2a44" }}>
            <div style={{ position: "absolute", top: -100, left: "50%", transform: "translateX(-50%)", width: 400, height: 400, background: "radial-gradient(circle,#6366f125,transparent 60%)" }} />
            <h2 className="font-black mb-4 relative" style={{ fontSize: "clamp(1.6rem,4vw,2.4rem)" }}>
              Ready to modernise your institute?
            </h2>
            <p className="mb-8 relative max-w-md mx-auto" style={{ color: "#9a9ab5" }}>
              Bring AI-powered NEET prep to your students under your own brand. See it in a 15-minute demo.
            </p>
            <Link href="/login" className="nt-cta inline-block px-8 py-4 rounded-xl font-semibold text-white relative"
              style={{ background: "linear-gradient(135deg,#6366f1,#7c3aed)" }}>
              Book your demo →
            </Link>
          </div>
        </Reveal>
      </section>

      {/* footer */}
      <footer className="relative border-t" style={{ borderColor: "#16161f" }}>
        <div className="max-w-6xl mx-auto px-6 md:px-10 py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-sm" style={{ color: "#6a6a85" }}>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg flex items-center justify-center font-black text-white text-xs"
              style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>N</div>
            <span className="font-semibold" style={{ color: "#c7c7e0" }}>NeuraTutor</span>
          </div>
          <span>© {new Date().getFullYear()} NeuraTutor · AI-powered NEET preparation</span>
        </div>
      </footer>
    </div>
  );
}

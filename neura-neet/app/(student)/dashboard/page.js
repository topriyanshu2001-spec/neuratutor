"use client";
import { useEffect, useState } from "react";
import { useSession }          from "next-auth/react";
import Link                    from "next/link";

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

  return (
    <div className="space-y-8 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{greeting}, {name} 👋</h1>
          <p className="mt-1 text-sm" style={{ color: "#6b7280" }}>
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
          </p>
        </div>
        <Link href="/test" className="btn-primary">Start Test →</Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Study Streak",     value: `${perf?.streak?.current || 0} days`, icon: "🔥" },
          { label: "Tests Taken",      value: perf?.totalTestsTaken || 0,            icon: "📝" },
          { label: "Mistakes to Fix",  value: perf?.mistakeCount    || 0,            icon: "⚠️" },
          { label: "Study Time",       value: `${Math.round((perf?.totalStudyMinutes || 0) / 60)}h`, icon: "⏱️" },
        ].map((s) => (
          <div key={s.label} className="card">
            <div className="text-2xl mb-2">{s.icon}</div>
            <div className="text-2xl font-bold text-white">{loading ? "—" : s.value}</div>
            <div className="text-sm mt-1" style={{ color: "#6b7280" }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Subject accuracy */}
      <div className="card">
        <h2 className="font-bold text-white mb-4">Subject Accuracy</h2>
        <div className="space-y-4">
          {[["Biology","🧬","#22c55e"],["Chemistry","⚗️","#f59e0b"],["Physics","⚡","#3b82f6"]].map(([s, icon, color]) => {
            const acc = perf?.subjectAccuracy?.[s] || 0;
            return (
              <div key={s}>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-white">{icon} {s}</span>
                  <span style={{ color }}>{loading ? "—" : `${acc}%`}</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${acc}%`, background: color }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="font-bold text-white mb-4">Quick Start</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { href: "/learn/notes",      icon: "📖", title: "Read Notes",     desc: "AI chapter notes in 3 levels",      color: "#6366f1" },
            { href: "/learn/flashcards", icon: "🃏", title: "Flashcards",     desc: "Quick revision cards",              color: "#22c55e" },
            { href: "/tutor",            icon: "🤖", title: "Ask Neura",       desc: "24/7 AI doubt solver",              color: "#f59e0b" },
            { href: "/test",             icon: "📝", title: "Take a Test",     desc: "Chapter, subject or full mock",     color: "#3b82f6" },
            { href: "/performance",      icon: "📊", title: "Performance",     desc: "Trends, ranks and weak areas",      color: "#8b5cf6" },
            { href: "/learn/mindmap",    icon: "🗺️", title: "Mind Maps",      desc: "Visual chapter summaries",          color: "#ec4899" },
          ].map((item) => (
            <Link key={item.href} href={item.href}
              className="card card-hover flex items-start gap-4 no-underline"
              style={{ textDecoration: "none" }}>
              <div className="w-10 h-10 flex items-center justify-center rounded-xl flex-shrink-0 text-xl"
                style={{ background: `${item.color}20` }}>
                {item.icon}
              </div>
              <div>
                <div className="font-semibold text-white">{item.title}</div>
                <div className="text-sm mt-0.5" style={{ color: "#6b7280" }}>{item.desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Weak areas */}
      {!loading && perf?.weakChapters?.length > 0 && (
        <div className="card" style={{ borderColor: "#f8717130" }}>
          <h2 className="font-bold mb-3" style={{ color: "#f87171" }}>⚠️ Needs Attention</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {perf.weakChapters.map((ch) => (
              <Link key={ch.name} href="/learn/notes"
                className="flex items-center justify-between px-4 py-3 rounded-lg"
                style={{ background: "#1a1a2e", textDecoration: "none" }}>
                <div>
                  <div className="text-sm text-white">{ch.name}</div>
                  <div className="text-xs" style={{ color: "#6b7280" }}>{ch.subject}</div>
                </div>
                <span className="text-sm font-bold" style={{ color: "#f87171" }}>{ch.accuracy}%</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

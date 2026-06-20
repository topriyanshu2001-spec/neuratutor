"use client";
import { useState, useEffect } from "react";
import { CountUp } from "@/components/ui/animate";

const SUBJ_COLOR = { Biology: "#22c55e", Chemistry: "#f59e0b", Physics: "#3b82f6" };
const SUBJ_ICON  = { Biology: "🧬", Chemistry: "⚗️", Physics: "⚡" };

export default function PerformancePage() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/performance")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64 gap-2">
      <style>{`@keyframes nt-bounce{0%,100%{transform:translateY(0);opacity:.4}50%{transform:translateY(-4px);opacity:1}}`}</style>
      {[0,150,300].map((d) => (
        <span key={d} className="w-2 h-2 rounded-full"
          style={{ background:"#6366f1", animation:`nt-bounce 1s ${d}ms infinite` }} />
      ))}
      <span className="text-sm ml-2" style={{ color:"#7a7a95" }}>Loading performance data…</span>
    </div>
  );

  if (!data) return (
    <div className="rounded-2xl px-5 py-4 text-sm" style={{ background:"#101017", border:"1px solid #f8717130", color:"#f87171" }}>
      Failed to load performance data.
    </div>
  );

  const chartH  = 140;
  const maxPct  = Math.max(...(data.scoreTrend?.map((t) => t.percentage)||[0]), 10);

  return (
    <div className="space-y-6 max-w-4xl">
      <style>{`
        @keyframes nt-fadein{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        .nt-pi{animation:nt-fadein .5s ease both}
        @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
      `}</style>

      <div>
        <h1 className="font-black tracking-tight" style={{ fontSize:"clamp(1.4rem,3vw,2rem)", color:"#e8e8f0" }}>My Performance</h1>
        <p className="text-sm mt-1" style={{ color:"#7a7a95" }}>Track progress and spot weak areas</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label:"Study Streak",  end:data.streak?.current||0,                          suffix:"d",   icon:"🔥", sub:`Best: ${data.streak?.longest||0} days`, color:"#f59e0b" },
          { label:"Tests Taken",   end:data.totalTestsTaken||0,                           suffix:"",    icon:"📝", sub:"All attempts",                          color:"#6366f1" },
          { label:"Study Time",    end:Math.floor((data.totalStudyMinutes||0)/60),        suffix:"h",   icon:"⏱️", sub:"Total on platform",                     color:"#3b82f6" },
          { label:"Open Mistakes", end:data.mistakeCount||0,                              suffix:"",    icon:"📌", sub:"Needs revision",                        color:"#f87171" },
        ].map((s,i) => (
          <div key={s.label} className="nt-pi rounded-2xl p-5" style={{ background:"#101017", border:"1px solid #1d1d2c", animationDelay:`${i*60}ms` }}>
            <div className="text-2xl mb-3">{s.icon}</div>
            <div className="flex items-end gap-1">
              <span className="font-black text-3xl" style={{ color:s.color }}><CountUp end={s.end} suffix={s.suffix} /></span>
              <span className="text-sm mb-0.5" style={{ color:"#7a7a95" }}></span>
            </div>
            <div className="text-xs font-semibold mt-1" style={{ color:"#9a9ab5" }}>{s.label}</div>
            <div className="text-xs mt-0.5" style={{ color:"#3a3a5a" }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Subject accuracy */}
      <div className="rounded-2xl p-6 nt-pi" style={{ background:"#101017", border:"1px solid #1d1d2c", animationDelay:"80ms" }}>
        <div className="text-xs font-semibold uppercase tracking-widest mb-5" style={{ color:"#7a7a95" }}>Subject Accuracy</div>
        <div className="space-y-5">
          {["Biology","Chemistry","Physics"].map((s) => {
            const acc   = data.subjectAccuracy?.[s] || 0;
            const color = SUBJ_COLOR[s];
            const grade = acc >= 75 ? "Strong 💪" : acc >= 50 ? "Average" : "Needs Work ⚠️";
            return (
              <div key={s}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-semibold" style={{ color:"#e8e8f0" }}>{SUBJ_ICON[s]} {s}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs" style={{ color:"#7a7a95" }}>{grade}</span>
                    <span className="font-black text-lg" style={{ color }}><CountUp end={acc} suffix="%" /></span>
                  </div>
                </div>
                <div className="rounded-full overflow-hidden" style={{ height:4, background:"#1d1d2c" }}>
                  <div className="h-full rounded-full" style={{ width:`${acc}%`, background:color, transition:"width 1s cubic-bezier(.4,0,.2,1)" }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Score trend chart */}
      {data.scoreTrend?.length > 0 && (
        <div className="rounded-2xl p-6 nt-pi" style={{ background:"#101017", border:"1px solid #1d1d2c", animationDelay:"120ms" }}>
          <div className="text-xs font-semibold uppercase tracking-widest mb-5" style={{ color:"#7a7a95" }}>Score Trend</div>
          <div className="relative overflow-x-auto">
            <svg width="100%" height={chartH + 28} viewBox={`0 0 ${Math.max(data.scoreTrend.length * 48, 400)} ${chartH + 28}`}
              preserveAspectRatio="none" style={{ minWidth:300 }}>
              {/* Grid */}
              {[0,25,50,75,100].map((pct) => {
                const y = chartH - (pct / 100) * chartH;
                return (
                  <g key={pct}>
                    <line x1="0" y1={y} x2="100%" y2={y} stroke="#1d1d2c" strokeWidth="1" />
                    <text x="4" y={y - 3} fill="#3a3a5a" fontSize="9">{pct}%</text>
                  </g>
                );
              })}
              {/* Bars */}
              {data.scoreTrend.map((t,i) => {
                const total = data.scoreTrend.length;
                const bW    = Math.floor(100 / total * 0.55);
                const bX    = Math.floor(i * (100 / total) + (100 / total) * 0.225);
                const bH    = Math.max(2, (t.percentage / 100) * chartH);
                const c     = t.percentage >= 75 ? "#22c55e" : t.percentage >= 50 ? "#f59e0b" : "#f87171";
                return (
                  <g key={i}>
                    <rect x={`${bX}%`} y={chartH - bH} width={`${bW}%`} height={bH} rx="3"
                      fill={c} opacity="0.85" />
                    <text x={`${bX + bW/2}%`} y={chartH + 16} textAnchor="middle" fill="#3a3a5a" fontSize="9">
                      {new Date(t.date).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}

      {/* Weak + Strong areas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.weakChapters?.length > 0 && (
          <div className="rounded-2xl p-5 nt-pi" style={{ background:"#101017", border:"1.5px solid #f8717130", animationDelay:"160ms" }}>
            <div className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color:"#f87171" }}>⚠️ Weak Areas</div>
            <div className="space-y-3">
              {data.weakChapters.map((ch) => (
                <div key={ch.name} className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium" style={{ color:"#e8e8f0" }}>{ch.name}</div>
                    <div className="text-xs" style={{ color:"#7a7a95" }}>{ch.subject}</div>
                  </div>
                  <span className="font-black text-sm" style={{ color:"#f87171" }}>{ch.accuracy}%</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {data.strongChapters?.length > 0 && (
          <div className="rounded-2xl p-5 nt-pi" style={{ background:"#101017", border:"1.5px solid #22c55e30", animationDelay:"160ms" }}>
            <div className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color:"#22c55e" }}>💪 Strong Areas</div>
            <div className="space-y-3">
              {data.strongChapters.map((ch) => (
                <div key={ch.name} className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium" style={{ color:"#e8e8f0" }}>{ch.name}</div>
                    <div className="text-xs" style={{ color:"#7a7a95" }}>{ch.subject}</div>
                  </div>
                  <span className="font-black text-sm" style={{ color:"#22c55e" }}>{ch.accuracy}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Rank prediction */}
      {data.rankPrediction && (
        <div className="rounded-3xl p-6 relative overflow-hidden nt-pi"
          style={{ background:"linear-gradient(135deg,#1a1a2e,#12121c)", border:"1.5px solid #6366f144", animationDelay:"200ms" }}>
          <div style={{ position:"absolute", top:-60, right:-60, width:240, height:240, background:"radial-gradient(circle,#6366f120,transparent 60%)", pointerEvents:"none" }} />
          <div className="relative">
            <div className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color:"#a5b4fc" }}>🎯 NEET Rank Prediction</div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-4">
              <div>
                <div className="font-black text-3xl" style={{ color:"#a5b4fc" }}>{data.rankPrediction.score}</div>
                <div className="text-xs mt-1" style={{ color:"#7a7a95" }}>Predicted Score /720</div>
              </div>
              <div>
                <div className="font-black text-xl" style={{ color:"#e8e8f0" }}>{data.rankPrediction.rankRange}</div>
                <div className="text-xs mt-1" style={{ color:"#7a7a95" }}>Predicted Rank</div>
              </div>
              {data.rankPrediction.breakdown && (
                <>
                  {[["Biology","#22c55e"],["Chemistry","#f59e0b"],["Physics","#3b82f6"]].map(([s,c]) => (
                    <div key={s}>
                      <div className="font-black text-xl" style={{ color:c }}>{data.rankPrediction.breakdown[s.toLowerCase()]||"—"}</div>
                      <div className="text-xs mt-1" style={{ color:"#7a7a95" }}>{s}</div>
                    </div>
                  ))}
                </>
              )}
            </div>
            {data.rankPrediction.advice && (
              <p className="text-sm" style={{ color:"#9a9ab5" }}>💡 {data.rankPrediction.advice}</p>
            )}
          </div>
        </div>
      )}

      {/* Empty state */}
      {data.scoreTrend?.length === 0 && (
        <div className="rounded-2xl py-16 text-center" style={{ background:"#101017", border:"1px solid #1d1d2c" }}>
          <div className="text-5xl mb-4">📊</div>
          <div className="font-bold" style={{ color:"#e8e8f0" }}>No test data yet</div>
          <div className="text-sm mt-2" style={{ color:"#7a7a95" }}>Take some tests to see your performance trends here</div>
        </div>
      )}
    </div>
  );
}

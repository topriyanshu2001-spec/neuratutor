"use client";
import { useState, useEffect } from "react";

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
    <div className="flex items-center justify-center h-64 gap-3" style={{ color: "#6b7280" }}>
      <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      Loading your performance data...
    </div>
  );

  if (!data) return <div className="card" style={{ color: "#f87171" }}>Failed to load performance data.</div>;

  const maxScore   = Math.max(...(data.scoreTrend?.map((t) => t.totalMarks) || [720]));
  const chartH     = 120;

  return (
    <div className="space-y-8 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">My Performance</h1>
        <p className="text-sm mt-1" style={{ color: "#6b7280" }}>Track your progress and identify weak areas</p>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Study Streak",   value: `${data.streak?.current || 0} days`,  icon: "🔥", sub: `Best: ${data.streak?.longest || 0} days`     },
          { label: "Tests Taken",    value: data.totalTestsTaken || 0,             icon: "📝", sub: "Total attempts"                               },
          { label: "Study Time",     value: `${Math.floor((data.totalStudyMinutes || 0)/60)}h ${(data.totalStudyMinutes || 0)%60}m`, icon: "⏱️", sub: "Total on platform" },
          { label: "Open Mistakes",  value: data.mistakeCount || 0,                icon: "📌", sub: "Needs revision"                               },
        ].map((s) => (
          <div key={s.label} className="card">
            <div className="text-2xl mb-2">{s.icon}</div>
            <div className="text-2xl font-bold text-white">{s.value}</div>
            <div className="text-xs mt-1" style={{ color: "#6b7280" }}>{s.label}</div>
            <div className="text-xs mt-0.5" style={{ color: "#4a4a6a" }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Subject accuracy */}
      <div className="card">
        <h2 className="font-bold text-white mb-5">Subject Accuracy</h2>
        <div className="space-y-5">
          {[["Biology","🧬","#22c55e"],["Chemistry","⚗️","#f59e0b"],["Physics","⚡","#3b82f6"]].map(([s,icon,color]) => {
            const acc = data.subjectAccuracy?.[s] || 0;
            const grade = acc >= 75 ? "Strong 💪" : acc >= 50 ? "Average" : "Needs Work ⚠️";
            return (
              <div key={s}>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-white">{icon} {s}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs" style={{ color: "#6b7280" }}>{grade}</span>
                    <span className="font-bold" style={{ color }}>{acc}%</span>
                  </div>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${acc}%`, background: color }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Score trend chart */}
      {data.scoreTrend?.length > 0 && (
        <div className="card">
          <h2 className="font-bold text-white mb-4">Score Trend</h2>
          <div className="relative" style={{ height: chartH + 40 }}>
            <svg width="100%" height={chartH} className="overflow-visible">
              {/* Grid lines */}
              {[0,25,50,75,100].map((pct) => (
                <g key={pct}>
                  <line x1="0" y1={chartH - (pct / 100) * chartH} x2="100%" y2={chartH - (pct / 100) * chartH}
                    stroke="#2d2d44" strokeWidth="1" strokeDasharray="4" />
                  <text x="0" y={chartH - (pct / 100) * chartH - 4} fill="#4a4a6a" fontSize="10">{pct}%</text>
                </g>
              ))}

              {/* Bars */}
              {data.scoreTrend.map((t, i) => {
                const barW = Math.max(8, (100 / data.scoreTrend.length) * 0.6);
                const barX = (i / data.scoreTrend.length) * 100 + (100 / data.scoreTrend.length) * 0.2;
                const barH = (t.percentage / 100) * chartH;
                const color = t.percentage >= 75 ? "#22c55e" : t.percentage >= 50 ? "#f59e0b" : "#f87171";
                return (
                  <g key={i}>
                    <rect x={`${barX}%`} y={chartH - barH} width={`${barW}%`} height={barH} rx="3" fill={color} opacity="0.8" />
                    <text x={`${barX + barW / 2}%`} y={chartH + 14} textAnchor="middle" fill="#6b7280" fontSize="9">
                      {new Date(t.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Weak chapters */}
        {data.weakChapters?.length > 0 && (
          <div className="card" style={{ borderColor: "#f8717130" }}>
            <h2 className="font-bold mb-4" style={{ color: "#f87171" }}>⚠️ Weak Areas</h2>
            <div className="space-y-3">
              {data.weakChapters.map((ch) => (
                <div key={ch.name} className="flex justify-between items-center">
                  <div>
                    <div className="text-sm font-medium text-white">{ch.name}</div>
                    <div className="text-xs" style={{ color: "#6b7280" }}>{ch.subject}</div>
                  </div>
                  <div className="text-sm font-bold" style={{ color: "#f87171" }}>{ch.accuracy}%</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Strong chapters */}
        {data.strongChapters?.length > 0 && (
          <div className="card" style={{ borderColor: "#22c55e30" }}>
            <h2 className="font-bold mb-4" style={{ color: "#22c55e" }}>💪 Strong Areas</h2>
            <div className="space-y-3">
              {data.strongChapters.map((ch) => (
                <div key={ch.name} className="flex justify-between items-center">
                  <div>
                    <div className="text-sm font-medium text-white">{ch.name}</div>
                    <div className="text-xs" style={{ color: "#6b7280" }}>{ch.subject}</div>
                  </div>
                  <div className="text-sm font-bold" style={{ color: "#22c55e" }}>{ch.accuracy}%</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Rank prediction */}
      {data.rankPrediction && (
        <div className="card" style={{ borderColor: "#6366f144", background: "#6366f10a" }}>
          <h2 className="font-bold text-white mb-4">🎯 NEET Rank Prediction</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <div className="text-2xl font-bold" style={{ color: "#a5b4fc" }}>{data.rankPrediction.score}</div>
              <div className="text-xs mt-1" style={{ color: "#6b7280" }}>Predicted Score /720</div>
            </div>
            <div>
              <div className="text-xl font-bold text-white">{data.rankPrediction.rankRange}</div>
              <div className="text-xs mt-1" style={{ color: "#6b7280" }}>Predicted Rank</div>
            </div>
          </div>
          {data.rankPrediction.advice && (
            <p className="mt-4 text-sm" style={{ color: "#9ca3af" }}>💡 {data.rankPrediction.advice}</p>
          )}
        </div>
      )}

      {data.scoreTrend?.length === 0 && (
        <div className="card text-center py-12" style={{ color: "#4a4a6a" }}>
          <div className="text-4xl mb-3">📊</div>
          <div className="font-medium text-white">No test data yet</div>
          <div className="text-sm mt-1">Take some tests to see your performance trends here</div>
        </div>
      )}
    </div>
  );
}

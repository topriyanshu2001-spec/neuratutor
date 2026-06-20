"use client";
import { useState, useEffect, useRef } from "react";
import { NEET_CHAPTERS } from "@/lib/neet-chapters";

const SUBJECTS   = ["Biology", "Chemistry", "Physics"];
const SUBJ_COLOR = { Biology: "#22c55e", Chemistry: "#f59e0b", Physics: "#3b82f6" };
const SUBJ_ICON  = { Biology: "🧬", Chemistry: "⚗️", Physics: "⚡" };

function normalizeMindmap(data) {
  if (!data) return null;
  if (data.label && data.children) return data;
  const toNode = (n) => ({
    label:    n.label || n.root || n.name || "",
    color:    n.color,
    children: (n.children || n.branches || []).map(toNode),
  });
  if (data.root || data.branches) {
    return {
      label:    typeof data.root === "string" ? data.root : (data.root?.label || "Mind Map"),
      color:    "#6366f1",
      children: (data.branches || []).map(toNode),
    };
  }
  return toNode(data);
}

// ── Recursive node ───────────────────────────────────────────────────────
function MindNode({ node, depth = 0, angle = 0, cx = 0, cy = 0, radius = 160,
                    animDelay = 0, onTooltip, hoveredKey, onHover, nodeKey = "root" }) {
  const [expanded, setExpanded] = useState(depth < 2);
  const children   = node.children || [];
  const angleStep  = children.length > 0 ? (Math.PI * 1.5) / children.length : 0;
  const startAngle = angle - (angleStep * (children.length - 1)) / 2;

  const r      = depth === 0 ? 46 : depth === 1 ? 35 : 26;
  const color  = node.color || (depth === 0 ? "#6366f1" : depth === 1 ? "#4a4a9a" : "#2d2d5a");
  const label  = node.label || "";
  const isHov  = hoveredKey === nodeKey;

  return (
    <g>
      {/* Float wrapper — gentle continuous float per node */}
      <g style={{
        animation: `nt-float ${4.5 + depth * 0.7}s ease-in-out ${(animDelay % 600)}ms infinite`,
      }}>
        {/* Entrance wrapper — springs in on mount */}
        <g style={{
          transformBox: "fill-box",
          transformOrigin: "center",
          animation: `nt-node-in .5s cubic-bezier(.34,1.56,.64,1) ${animDelay}ms both`,
        }}>
          {/* Glow ring — visible on hover */}
          {isHov && (
            <circle cx={cx} cy={cy} r={r + 10} fill={color} opacity="0.14"
              style={{ pointerEvents: "none" }} />
          )}
          {/* Main circle */}
          <circle cx={cx} cy={cy} r={r}
            fill={depth === 0 ? color : `${color}22`}
            stroke={color}
            strokeWidth={depth === 0 ? 0 : isHov ? 2 : 1.5}
            style={{
              cursor:    children.length ? "pointer" : "default",
              filter:    isHov ? `drop-shadow(0 0 8px ${color})` : "none",
              transition: "filter .2s, stroke-width .2s",
            }}
            onClick={() => children.length && setExpanded((e) => !e)}
            onMouseEnter={(e) => { onHover(nodeKey); onTooltip(e, label, color); }}
            onMouseLeave={() => { onHover(null); onTooltip(null); }}
          />
          {/* Label */}
          <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central"
            fill={depth === 0 ? "white" : (isHov ? "white" : color)}
            fontSize={depth === 0 ? 11 : depth === 1 ? 9 : 8}
            fontWeight={depth < 2 ? 700 : 500}
            style={{ pointerEvents: "none", userSelect: "none", transition: "fill .2s" }}>
            {label.length > 13 ? label.slice(0, 12) + "…" : label}
          </text>
          {/* Expand indicator */}
          {children.length > 0 && depth > 0 && !expanded && (
            <text x={cx + r - 4} y={cy - r + 4} textAnchor="middle" dominantBaseline="central"
              fill={color} fontSize="9" fontWeight="700" style={{ pointerEvents: "none" }}>
              +{children.length}
            </text>
          )}
        </g>
      </g>

      {/* Lines + children */}
      {expanded && children.map((child, i) => {
        const a  = startAngle + i * angleStep;
        const r2 = depth === 0 ? radius : radius * 0.72;
        const nx = cx + Math.cos(a) * r2;
        const ny = cy + Math.sin(a) * r2;
        const childKey = `${nodeKey}-${i}`;
        return (
          <g key={i} style={{ animation: `nt-node-in .4s ease ${animDelay + 100 + i * 60}ms both` }}>
            {/* Connection line */}
            <line x1={cx} y1={cy} x2={nx} y2={ny}
              stroke={color} strokeWidth={depth === 0 ? 1.5 : 1}
              opacity={hoveredKey === childKey || hoveredKey === nodeKey ? 0.7 : 0.25}
              style={{ transition: "opacity .2s" }}
              strokeDasharray={depth > 0 ? "3 2" : "none"} />
            <MindNode
              node={child} depth={depth + 1} angle={a} cx={nx} cy={ny}
              radius={r2 * 0.65}
              animDelay={animDelay + 120 + i * 70}
              onTooltip={onTooltip} hoveredKey={hoveredKey}
              onHover={onHover} nodeKey={childKey}
            />
          </g>
        );
      })}
    </g>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────
export default function MindMapPage() {
  const [subject, setSubject] = useState("Biology");
  const [chapter, setChapter] = useState(null);
  const [mindmap, setMindmap] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");
  const [hovKey,  setHovKey]  = useState(null);

  const svgRef     = useRef(null);
  const tooltipRef = useRef(null);
  const [pan,  setPan]  = useState({ x: 0, y: 0, scale: 1 });
  const dragging = useRef(false);
  const lastPos  = useRef({ x: 0, y: 0 });

  const chapters = NEET_CHAPTERS[subject]?.chapters || [];
  const color    = SUBJ_COLOR[subject];

  async function loadMap(ch) {
    setLoading(true); setError(""); setMindmap(null);
    const res  = await fetch(`/api/mindmap/${ch.id}`);
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data.error || "Not available"); return; }
    setMindmap(normalizeMindmap(data.mindmap));
    setPan({ x: 0, y: 0, scale: 1 });
  }

  function selectChapter(ch) { setChapter(ch); loadMap(ch); }

  // Pan/zoom handlers (logic unchanged)
  function onMouseDown(e) { dragging.current = true; lastPos.current = { x: e.clientX, y: e.clientY }; }
  function onMouseMove(e) {
    if (!dragging.current) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    setPan((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
    lastPos.current = { x: e.clientX, y: e.clientY };
    // Move tooltip with mouse
    if (tooltipRef.current?.style.display === "block") {
      const rect = svgRef.current?.getBoundingClientRect();
      if (rect) {
        tooltipRef.current.style.left = `${e.clientX - rect.left + 14}px`;
        tooltipRef.current.style.top  = `${e.clientY - rect.top  - 36}px`;
      }
    }
  }
  function onMouseUp() { dragging.current = false; }
  function onWheel(e) {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setPan((p) => ({ ...p, scale: Math.min(3, Math.max(0.3, p.scale * delta)) }));
  }

  // Zero-re-render tooltip via direct DOM
  function handleTooltip(event, label, clr) {
    const el = tooltipRef.current;
    if (!el) return;
    if (!event) { el.style.display = "none"; return; }
    el.textContent  = label;
    el.style.display      = "block";
    el.style.borderColor  = clr || "#6366f1";
    const rect = svgRef.current?.getBoundingClientRect();
    if (rect) {
      el.style.left = `${event.clientX - rect.left + 14}px`;
      el.style.top  = `${event.clientY - rect.top  - 36}px`;
    }
  }

  return (
    <div className="flex gap-0" style={{ height: "calc(100vh - 4rem)", margin: "-2rem", width: "calc(100% + 4rem)" }}>
      <style>{`
        @keyframes nt-node-in { from{opacity:0;transform:scale(0.2)} to{opacity:1;transform:scale(1)} }
        @keyframes nt-float   { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-3px)} }
        @keyframes nt-bounce  { 0%,100%{transform:translateY(0);opacity:.4} 50%{transform:translateY(-4px);opacity:1} }
        .nt-ch:hover { background:#15151f !important; color:#e8e8f0 !important; }
        @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
      `}</style>

      {/* ── Left sidebar ── */}
      <div className="flex flex-col flex-shrink-0" style={{ width: 272, background: "#101017", borderRight: "1px solid #1d1d2c" }}>

        {/* Subject tabs */}
        <div className="flex p-3 gap-1.5 flex-shrink-0" style={{ borderBottom: "1px solid #1d1d2c" }}>
          {SUBJECTS.map((s) => {
            const c = SUBJ_COLOR[s]; const active = subject === s;
            return (
              <button key={s} onClick={() => { setSubject(s); setChapter(null); setMindmap(null); }}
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

      {/* ── SVG canvas ── */}
      <div className="flex-1 relative overflow-hidden nt-grid-bg"
        style={{ background: "#08080e", cursor: "grab" }}
        ref={svgRef}
        onMouseDown={onMouseDown} onMouseMove={onMouseMove}
        onMouseUp={onMouseUp} onMouseLeave={onMouseUp}
        onWheel={onWheel}>

        {/* Tooltip */}
        <div ref={tooltipRef} style={{
          display: "none", position: "absolute", pointerEvents: "none",
          background: "#101017", border: "1px solid #6366f1", color: "#e8e8f0",
          padding: "5px 12px", borderRadius: 10, fontSize: 12, fontWeight: 600,
          zIndex: 20, whiteSpace: "nowrap", boxShadow: "0 4px 20px #0008",
        }} />

        {/* Empty state */}
        {!chapter && (
          <div className="flex flex-col items-center justify-center h-full gap-4" style={{ color: "#3a3a5a" }}>
            <div className="text-6xl" style={{ filter: "grayscale(.5)" }}>🗺️</div>
            <div className="text-center">
              <div className="font-semibold" style={{ color: "#e8e8f0" }}>Select a chapter</div>
              <div className="text-sm mt-1">Drag to pan · Scroll to zoom · Click nodes to expand</div>
            </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center h-full gap-3">
            <div className="flex gap-1.5">
              {[0,150,300].map((d) => (
                <span key={d} className="w-2.5 h-2.5 rounded-full"
                  style={{ background: "#6366f1", animation: `nt-bounce 1s ${d}ms infinite` }} />
              ))}
            </div>
            <span className="text-sm" style={{ color: "#7a7a95" }}>Building mind map…</span>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="flex flex-col items-center justify-center h-full gap-3" style={{ color: "#f87171" }}>
            <div className="text-4xl">⚠️</div>
            <div className="text-sm">{error === "Mind map not yet generated" ? "Mind map is being generated — check back soon!" : error}</div>
          </div>
        )}

        {/* Mind map SVG */}
        {mindmap && !loading && (
          <>
            <svg width="100%" height="100%" style={{ overflow: "visible", display: "block" }}>
              <defs>
                <radialGradient id="mm-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                </radialGradient>
              </defs>
              {/* Ambient center glow */}
              <ellipse cx="50%" cy="50%" rx="35%" ry="35%" fill="url(#mm-glow)" />
              <g transform={`translate(${(svgRef.current?.clientWidth || 700) / 2 + pan.x}, ${(svgRef.current?.clientHeight || 500) / 2 + pan.y}) scale(${pan.scale})`}>
                <MindNode node={mindmap} depth={0} cx={0} cy={0}
                  radius={170} animDelay={0}
                  onTooltip={handleTooltip}
                  hoveredKey={hovKey} onHover={setHovKey}
                  nodeKey="root" />
              </g>
            </svg>

            {/* Controls */}
            <div className="absolute bottom-4 right-4 flex gap-2">
              {[["−", 0.8], ["↺", 1], ["+", 1.2]].map(([lbl, factor]) => (
                <button key={lbl}
                  onClick={() => setPan((p) => factor === 1 ? {x:0,y:0,scale:1} : {...p, scale:Math.min(3,Math.max(0.3,p.scale*factor))})}
                  className="w-9 h-9 rounded-xl text-sm font-bold transition-all"
                  style={{ background:"#101017", color:"#a5b4fc", border:"1px solid #1d1d2c" }}>
                  {lbl}
                </button>
              ))}
            </div>

            <div className="absolute top-4 left-4 text-xs px-3 py-1.5 rounded-lg"
              style={{ background:"#10101788", color:"#7a7a95", backdropFilter:"blur(8px)" }}>
              {chapter?.name} · drag to pan · scroll to zoom · tap nodes to expand
            </div>
          </>
        )}
      </div>
    </div>
  );
}

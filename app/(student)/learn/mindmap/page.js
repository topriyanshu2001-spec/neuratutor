"use client";
import { useState, useEffect, useRef } from "react";
import { NEET_CHAPTERS } from "@/lib/neet-chapters";

const SUBJECTS = ["Biology", "Chemistry", "Physics"];
const subjectColor = { Biology: "#22c55e", Chemistry: "#f59e0b", Physics: "#3b82f6" };

// Convert saved {root, branches} shape into the {label, children} the renderer expects
function normalizeMindmap(data) {
  if (!data) return null;
  // Already in node form
  if (data.label && data.children) return data;
  // Convert {root: "name", branches: [...]} → {label, children}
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

// Recursive node renderer
function MindNode({ node, depth = 0, angle = 0, cx = 0, cy = 0, radius = 160 }) {
  const [expanded, setExpanded] = useState(depth < 2);
  const children = node.children || [];
  const angleStep = children.length > 0 ? (Math.PI * 1.5) / children.length : 0;
  const startAngle = angle - (angleStep * (children.length - 1)) / 2;

  return (
    <g>
      {/* Node circle */}
      <circle cx={cx} cy={cy} r={depth === 0 ? 40 : depth === 1 ? 32 : 24}
        fill={node.color || (depth === 0 ? "#6366f1" : depth === 1 ? "#1a1a2e" : "#13131f")}
        stroke={node.color || "#6366f1"} strokeWidth="1.5"
        style={{ cursor: children.length ? "pointer" : "default" }}
        onClick={() => children.length && setExpanded(!expanded)} />

      {/* Label */}
      <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central"
        fill="white" fontSize={depth === 0 ? 11 : depth === 1 ? 9 : 8}
        style={{ pointerEvents: "none", userSelect: "none" }}>
        {node.label?.slice(0, 12)}
      </text>

      {/* Children */}
      {expanded && children.map((child, i) => {
        const a   = startAngle + i * angleStep;
        const r   = depth === 0 ? radius : radius * 0.7;
        const nx  = cx + Math.cos(a) * r;
        const ny  = cy + Math.sin(a) * r;
        return (
          <g key={i}>
            <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={node.color || "#6366f1"} strokeWidth="1" opacity="0.4" />
            <MindNode node={child} depth={depth + 1} angle={a} cx={nx} cy={ny} radius={radius * 0.65} />
          </g>
        );
      })}
    </g>
  );
}

export default function MindMapPage() {
  const [subject,  setSubject]  = useState("Biology");
  const [chapter,  setChapter]  = useState(null);
  const [mindmap,  setMindmap]  = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");
  const svgRef = useRef(null);
  const [pan, setPan] = useState({ x: 0, y: 0, scale: 1 });
  const dragging = useRef(false);
  const lastPos  = useRef({ x: 0, y: 0 });

  const chapters = NEET_CHAPTERS[subject]?.chapters || [];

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

  // Pan handlers
  function onMouseDown(e) { dragging.current = true; lastPos.current = { x: e.clientX, y: e.clientY }; }
  function onMouseMove(e) {
    if (!dragging.current) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    setPan((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
    lastPos.current = { x: e.clientX, y: e.clientY };
  }
  function onMouseUp() { dragging.current = false; }
  function onWheel(e) {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setPan((p) => ({ ...p, scale: Math.min(3, Math.max(0.3, p.scale * delta)) }));
  }

  return (
    <div className="flex gap-6 h-[calc(100vh-4rem)]">
      {/* Left sidebar */}
      <div className="w-64 flex-shrink-0 flex flex-col gap-4">
        <div className="flex gap-1.5">
          {SUBJECTS.map((s) => (
            <button key={s} onClick={() => { setSubject(s); setChapter(null); setMindmap(null); }}
              className="flex-1 py-2 rounded-lg text-xs font-semibold transition-all"
              style={{ background: subject === s ? `${subjectColor[s]}20` : "#1a1a2e", color: subject === s ? subjectColor[s] : "#6b7280", border: `1px solid ${subject === s ? subjectColor[s] + "44" : "#2d2d44"}` }}>
              {s[0]}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto space-y-1">
          {chapters.map((ch) => (
            <button key={ch.id} onClick={() => selectChapter(ch)}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm transition-all"
              style={{ background: chapter?.id === ch.id ? `${subjectColor[subject]}15` : "transparent", color: chapter?.id === ch.id ? "white" : "#9ca3af", borderLeft: `3px solid ${chapter?.id === ch.id ? subjectColor[subject] : "transparent"}` }}>
              {ch.name}
            </button>
          ))}
        </div>
      </div>

      {/* Right — SVG canvas */}
      <div className="flex-1 relative rounded-xl overflow-hidden" style={{ background: "#0d0d1a", border: "1px solid #2d2d44", cursor: "grab" }}
        onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp}
        onWheel={onWheel}>

        {!chapter ? (
          <div className="flex flex-col items-center justify-center h-full" style={{ color: "#4a4a6a" }}>
            <div className="text-6xl mb-4">🗺️</div>
            <div className="text-lg font-medium">Select a chapter to view its mind map</div>
            <div className="text-sm mt-1">Click and drag to pan • Scroll to zoom</div>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center h-full gap-3" style={{ color: "#6b7280" }}>
            <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            Generating mind map...
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full" style={{ color: "#f87171" }}>
            <div className="text-4xl mb-3">⚠️</div>
            <div>{error === "Mind map not yet generated" ? "Mind map is being generated. Check back soon!" : error}</div>
          </div>
        ) : mindmap ? (
          <>
            <svg ref={svgRef} width="100%" height="100%" style={{ overflow: "visible" }}>
              <g transform={`translate(${(svgRef.current?.clientWidth || 600) / 2 + pan.x}, ${(svgRef.current?.clientHeight || 500) / 2 + pan.y}) scale(${pan.scale})`}>
                <MindNode node={mindmap} depth={0} cx={0} cy={0} />
              </g>
            </svg>

            {/* Controls */}
            <div className="absolute bottom-4 right-4 flex gap-2">
              {[["−", 0.8], ["Reset", 1], ["+", 1.2]].map(([label, factor]) => (
                <button key={label} onClick={() => setPan((p) => factor === 1 ? { x: 0, y: 0, scale: 1 } : { ...p, scale: Math.min(3, Math.max(0.3, p.scale * factor)) })}
                  className="px-3 py-1.5 rounded-lg text-sm font-bold"
                  style={{ background: "#1a1a2e", color: "#a5b4fc", border: "1px solid #2d2d44" }}>
                  {label}
                </button>
              ))}
            </div>

            <div className="absolute top-4 left-4 text-xs" style={{ color: "#4a4a6a" }}>
              {chapter.name} • Drag to pan • Scroll to zoom • Click nodes to expand
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

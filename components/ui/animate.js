"use client";
import { useEffect, useRef, useState } from "react";

// ── useInView ─────────────────────────────────────────────────────────────
export function useInView(threshold = 0.08) {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVis(true); io.disconnect(); } },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, vis];
}

// ── Reveal: fade + translateY on scroll ───────────────────────────────────
export function Reveal({ children, delay = 0, y = 24, className = "" }) {
  const [ref, vis] = useInView();
  return (
    <div ref={ref} className={className} style={{
      opacity:    vis ? 1 : 0,
      transform:  vis ? "none" : `translateY(${y}px)`,
      transition: `opacity .7s ease ${delay}ms, transform .7s cubic-bezier(.2,.7,.2,1) ${delay}ms`,
      willChange: "transform, opacity",
    }}>
      {children}
    </div>
  );
}

// ── CountUp: 0 → end on first scroll-into-view ────────────────────────────
export function CountUp({ end, duration = 900, suffix = "", prefix = "", decimals = 0 }) {
  const [ref, vis] = useInView();
  const [n, setN]  = useState(0);
  const raf        = useRef(null);
  const num        = parseFloat(end) || 0;

  useEffect(() => {
    if (!vis || num === 0) { if (num === 0) setN(0); return; }
    const t0 = performance.now();
    function tick(now) {
      const p = Math.min((now - t0) / duration, 1);
      const e = 1 - Math.pow(1 - p, 4); // easeOutQuart
      setN(parseFloat((num * e).toFixed(decimals)));
      if (p < 1) raf.current = requestAnimationFrame(tick);
      else setN(num);
    }
    raf.current = requestAnimationFrame(tick);
    return () => raf.current && cancelAnimationFrame(raf.current);
  }, [vis, num, duration, decimals]);

  const display = decimals > 0 ? n.toFixed(decimals) : Math.round(n).toLocaleString();
  return <span ref={ref}>{prefix}{display}{suffix}</span>;
}

// ── Skeleton shimmer placeholder ──────────────────────────────────────────
export function Skeleton({ height = 16, width = "100%", rounded = 8, className = "" }) {
  return (
    <div className={`nt-skeleton ${className}`}
      style={{ height, width, borderRadius: rounded, display: "block" }} />
  );
}

export function SkeletonCard({ rows = 3, className = "" }) {
  return (
    <div className={`rounded-2xl p-5 space-y-3 ${className}`}
      style={{ background: "#101017", border: "1px solid #1d1d2c" }}>
      <Skeleton height={18} rounded={6} />
      {Array.from({ length: rows - 1 }).map((_, i) => (
        <Skeleton key={i} height={13} rounded={4} width={`${80 - i * 18}%`} />
      ))}
    </div>
  );
}

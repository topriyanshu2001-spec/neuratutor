"use client";
// Remounts on every navigation → replays nt-page-in animation each time
export default function Template({ children }) {
  return <div className="nt-page">{children}</div>;
}

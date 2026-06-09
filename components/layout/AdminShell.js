"use client";
import Link              from "next/link";
import { usePathname }   from "next/navigation";
import { signOut, useSession } from "next-auth/react";

const ADMIN_NAV = [
  { href: "/admin",          icon: "⊞",  label: "Overview"  },
  { href: "/admin/students", icon: "👥",  label: "Students"  },
  { href: "/admin/tests",    icon: "📝",  label: "Tests"     },
  { href: "/admin/content",  icon: "📚",  label: "Content"   },
];

export default function AdminShell({ children }) {
  const path              = usePathname();
  const { data: session } = useSession();

  return (
    <div className="flex min-h-screen">
      <aside className="fixed left-0 top-0 h-screen w-60 flex flex-col z-10"
        style={{ background: "#13131f", borderRight: "1px solid #2d2d44" }}>

        {/* Logo */}
        <div className="p-5 border-b" style={{ borderColor: "#2d2d44" }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-white text-xs"
              style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}>NT</div>
            <div>
              <div className="font-bold text-white text-sm">NeuraTutor</div>
              <div className="text-xs" style={{ color: "#6366f1" }}>Admin Panel</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5">
          {ADMIN_NAV.map((item) => {
            const active = path === item.href;
            return (
              <Link key={item.href} href={item.href}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all"
                style={{
                  background: active ? "#6366f115" : "transparent",
                  color:      active ? "#a5b4fc"   : "#6b7280",
                  borderLeft: `3px solid ${active ? "#6366f1" : "transparent"}`,
                }}>
                <span>{item.icon}</span>{item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t space-y-2" style={{ borderColor: "#2d2d44" }}>
          <div className="text-xs truncate" style={{ color: "#4a4a6a" }}>{session?.user?.email}</div>
          <button onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full text-xs py-2 rounded-lg"
            style={{ color: "#6b7280", background: "#1a1a2e" }}>
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 ml-60 p-8 min-h-screen" style={{ background: "#0f0f13" }}>
        {children}
      </main>
    </div>
  );
}

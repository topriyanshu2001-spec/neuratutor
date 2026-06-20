"use client";
import Link            from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

const NAV = [
  { href: "/dashboard",        icon: "⊞",  label: "Dashboard"   },
  { href: "/learn/notes",      icon: "📖",  label: "Notes"       },
  { href: "/learn/flashcards", icon: "🃏",  label: "Flashcards"  },
  { href: "/learn/mindmap",    icon: "🗺️",  label: "Mind Maps"   },
  { href: "/test",             icon: "📝",  label: "Tests"       },
  { href: "/tutor",            icon: "🤖",  label: "AI Tutor"    },
  { href: "/performance",      icon: "📊",  label: "Performance" },
  { href: "/account/devices",  icon: "🔐",  label: "My Devices"  },
];

export default function Sidebar() {
  const path              = usePathname();
  const { data: session } = useSession();

  function isActive(href) {
    if (["/dashboard","/test","/tutor","/performance"].includes(href)) return path === href;
    return path.startsWith(href);
  }

  return (
    <>
      <style>{`
        .sb-item { transition: background .2s, color .2s, border-color .2s, transform .15s; }
        .sb-item:hover { background: #15151f !important; color: #e8e8f0 !important; transform: translateX(2px); }
        .sb-item:active { transform: translateX(1px) scale(0.99); }
        .sb-signout { transition: background .2s, color .2s; }
        .sb-signout:hover { background: #15151f !important; color: #a5b4fc !important; }
        @media(prefers-reduced-motion:reduce){ .sb-item,.sb-signout{ transition:none !important; transform:none !important } }
      `}</style>

      <aside className="fixed left-0 top-0 h-screen w-64 flex flex-col z-10"
        style={{ background:"#101017", borderRight:"1px solid #1d1d2c" }}>

        {/* Logo */}
        <div className="p-5 flex-shrink-0" style={{ borderBottom:"1px solid #1d1d2c" }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-white text-sm"
              style={{ background:"linear-gradient(135deg,#6366f1,#8b5cf6)" }}>NT</div>
            <div>
              <div className="font-bold text-sm leading-none" style={{ color:"#e8e8f0" }}>NeuraTutor</div>
              <div className="text-xs mt-0.5" style={{ color:"#6366f1" }}>NEET Prep AI</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link key={item.href} href={item.href}
                className="sb-item flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium"
                style={{
                  background:  active ? "#6366f118" : "transparent",
                  color:       active ? "#a5b4fc"   : "#7a7a95",
                  borderLeft:  `3px solid ${active ? "#6366f1" : "transparent"}`,
                }}>
                <span className="w-5 text-center text-base">{item.icon}</span>
                {item.label}
                {active && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ background:"#6366f1" }} />
                )}
              </Link>
            );
          })}
        </nav>

        {/* User footer */}
        <div className="p-4 flex-shrink-0" style={{ borderTop:"1px solid #1d1d2c" }}>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 text-white"
              style={{ background:"linear-gradient(135deg,#6366f1,#8b5cf6)" }}>
              {session?.user?.name?.[0]?.toUpperCase() || "S"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate" style={{ color:"#e8e8f0" }}>
                {session?.user?.name || "Student"}
              </div>
              <div className="text-xs truncate" style={{ color:"#7a7a95" }}>
                {session?.user?.email}
              </div>
            </div>
          </div>
          <button onClick={() => signOut({ callbackUrl:"/login" })}
            className="sb-signout w-full text-xs py-2 rounded-xl"
            style={{ color:"#7a7a95", background:"#0a0a0f", border:"1px solid #1d1d2c" }}>
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}

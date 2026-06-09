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
    <aside className="fixed left-0 top-0 h-screen w-64 flex flex-col z-10"
      style={{ background:"#13131f", borderRight:"1px solid #2d2d44" }}>
      <div className="p-6 border-b" style={{ borderColor:"#2d2d44" }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white"
            style={{ background:"linear-gradient(135deg,#6366f1,#8b5cf6)" }}>NT</div>
          <div>
            <div className="font-bold text-white text-base leading-none">NeuraTutor</div>
            <div className="text-xs mt-0.5" style={{ color:"#6366f1" }}>NEET Prep AI</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-0.5 overflow-y-auto">
        {NAV.map((item) => {
          const active = isActive(item.href);
          return (
            <Link key={item.href} href={item.href}
              className="flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all text-sm font-medium"
              style={{ background:active?"#6366f115":"transparent", color:active?"#a5b4fc":"#6b7280", borderLeft:`3px solid ${active?"#6366f1":"transparent"}` }}>
              <span className="w-5 text-center">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t" style={{ borderColor:"#2d2d44" }}>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0"
            style={{ background:"#6366f1" }}>
            {session?.user?.name?.[0]?.toUpperCase() || "S"}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-white truncate">{session?.user?.name || "Student"}</div>
            <div className="text-xs truncate" style={{ color:"#6b7280" }}>{session?.user?.email}</div>
          </div>
        </div>
        <button onClick={() => signOut({ callbackUrl:"/login" })}
          className="w-full text-sm py-2 rounded-lg" style={{ color:"#6b7280", background:"#1a1a2e" }}>
          Sign Out
        </button>
      </div>
    </aside>
  );
}

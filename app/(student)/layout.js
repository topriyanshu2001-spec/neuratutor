// app/(student)/layout.js
import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import { redirect }         from "next/navigation";
import Sidebar              from "@/components/layout/Sidebar";
import { keepAlive }        from "@/lib/ai-engine";

export default async function StudentLayout({ children }) {
  const session = await getServerSession(authOptions);

  // Not logged in â†’ login
  if (!session) redirect("/login");

  // Admins â†’ admin panel
  if (["INSTITUTE_ADMIN", "SUPER_ADMIN"].includes(session.user.role)) redirect("/admin");

  // Keep Neon alive on every student page load
  keepAlive().catch(() => {});

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 ml-64 min-h-screen" style={{ background: "#0a0a0f" }}>
        <div className="max-w-6xl mx-auto p-8">
          {children}
        </div>
      </main>
    </div>
  );
}


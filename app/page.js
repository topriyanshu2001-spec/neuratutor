// app/page.js — public landing page (institutes see this); logged-in users are redirected
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Landing from "@/components/landing/Landing";

export default async function RootPage() {
  const session = await getServerSession(authOptions);
  if (session) {
    if (["INSTITUTE_ADMIN", "SUPER_ADMIN"].includes(session.user.role)) redirect("/admin");
    redirect("/dashboard");
  }
  return <Landing />;
}

// app/page.js — root redirect
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export default async function RootPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  if (["INSTITUTE_ADMIN","SUPER_ADMIN"].includes(session.user.role)) redirect("/admin");
  redirect("/dashboard");
}

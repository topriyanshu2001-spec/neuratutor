import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import { redirect }         from "next/navigation";
import AdminShell           from "@/components/layout/AdminShell";

export default async function AdminLayout({ children }) {
  const session = await getServerSession(authOptions);

  if (!session) redirect("/login");
  if (!["INSTITUTE_ADMIN","SUPER_ADMIN"].includes(session.user.role)) redirect("/dashboard");

  return <AdminShell>{children}</AdminShell>;
}

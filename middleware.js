import { withAuth }    from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path  = req.nextUrl.pathname;

    // Block non-admins from admin routes
    if (path.startsWith("/admin") && !["INSTITUTE_ADMIN","SUPER_ADMIN"].includes(token?.role)) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/learn/:path*",
    "/test",
    "/test/:path*",
    "/tutor",
    "/tutor/:path*",
    "/performance",
    "/performance/:path*",
    "/admin",
    "/admin/:path*",
  ],
};

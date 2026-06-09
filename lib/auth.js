import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider       from "next-auth/providers/google";
import prisma              from "@/lib/prisma";
import bcrypt              from "bcryptjs";
import { checkRateLimit, logLoginAttempt } from "@/lib/device";

export const authOptions = {
  providers: [

    // Google OAuth — students sign in with Gmail
    GoogleProvider({
      clientId:     process.env.GOOGLE_CLIENT_ID     || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),

    // Email/Password — kept for admin accounts only
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email:    { label: "Email",    type: "email"    },
        password: { label: "Password", type: "password" },
        ip:       { label: "IP",       type: "text"     },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const email = credentials.email.toLowerCase().trim();
        const ip    = credentials.ip || "unknown";

        // Rate limit: block after 10 failed attempts in 15 min
        const allowed = await checkRateLimit(email, ip, prisma);
        if (!allowed) {
          await logLoginAttempt(email, ip, false, prisma);
          throw new Error("TOO_MANY_ATTEMPTS");
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.isActive || user.password === "GOOGLE_OAUTH") {
          await logLoginAttempt(email, ip, false, prisma);
          return null;
        }

        const valid = await bcrypt.compare(credentials.password, user.password);
        if (!valid) {
          await logLoginAttempt(email, ip, false, prisma);
          return null;
        }

        await logLoginAttempt(email, ip, true, prisma);
        return { id: user.id, email: user.email, name: user.name, role: user.role, ip };
      },
    }),
  ],

  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        try {
          let dbUser = await prisma.user.findUnique({ where: { email: user.email } });

          if (!dbUser) {
            dbUser = await prisma.user.create({
              data: {
                email:    user.email,
                name:     user.name  || user.email.split("@")[0],
                image:    user.image || null,
                password: "GOOGLE_OAUTH",
                role:     "STUDENT",
              },
            });
          }

          if (!dbUser.isActive) return "/login?error=AccountDisabled";

          user.id   = dbUser.id;
          user.role = dbUser.role;
          return true;
        } catch {
          return "/login?error=ServerError";
        }
      }
      return true;
    },

    async jwt({ token, user }) {
      if (user) { token.id = user.id; token.role = user.role; }
      return token;
    },

    async session({ session, token }) {
      if (token) { session.user.id = token.id; session.user.role = token.role; }
      return session;
    },
  },

  pages:   { signIn: "/login", error: "/login" },
  session: { strategy: "jwt", maxAge: 24 * 60 * 60 },
  secret:  process.env.NEXTAUTH_SECRET,
};

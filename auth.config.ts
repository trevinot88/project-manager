import type { NextAuthConfig } from "next-auth";

// Edge-compatible auth config (no Node.js-only modules like bcryptjs)
// Used by middleware. Providers with bcryptjs are added only in lib/auth.ts.
export const authConfig: NextAuthConfig = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = (user as { id: string; role: string }).id;
        token.role = (user as { id: string; role: string }).role;
        token.name = user.name;
        token.email = user.email;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.name = token.name as string;
        session.user.email = token.email as string;
      }
      return session;
    },
  },
  providers: [], // providers with Node.js deps are added in lib/auth.ts
};

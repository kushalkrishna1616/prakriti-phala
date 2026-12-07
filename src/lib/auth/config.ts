import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { isAllowlistedAdminEmail } from "./admin.ts";
import { verifyPassword } from "./password.ts";
import { connectToDatabase } from "../db/mongoose.ts";
import { checkRateLimit, getClientIp } from "../security/ratelimit.ts";
import { loginSchema } from "../validation/auth.ts";
import { UserModel } from "../../models/index.ts";

export type UserRole = "customer" | "staff" | "admin" | "owner";

export function isGoogleAuthConfigured(): boolean {
  return Boolean(
    process.env.AUTH_GOOGLE_ID?.trim() && process.env.AUTH_GOOGLE_SECRET?.trim()
  );
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

const providers = [
  Credentials({
    name: "Email and Password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(rawCredentials, request) {
      const parsed = loginSchema.safeParse({
        email: rawCredentials?.email,
        password: rawCredentials?.password,
      });
      if (!parsed.success) return null;

      const email = parsed.data.email;
      const ip = request ? getClientIp(request) : "unknown";

      const [ipLimit, emailLimit] = await Promise.all([
        checkRateLimit(`rl:login:ip:${ip}`, 10, 60),
        checkRateLimit(`rl:login:email:${email}`, 5, 60),
      ]);
      if (!ipLimit.allowed || !emailLimit.allowed) {
        return null;
      }

      await connectToDatabase();
      const user = await UserModel.findOne({ email })
        .select("+passwordHash")
        .exec();

      if (!user || !user.passwordHash) {
        return null;
      }

      if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
        return null;
      }

      const valid = await verifyPassword(user.passwordHash, parsed.data.password);
      if (!valid) {
        const nextFailed = (user.failedLoginAttempts ?? 0) + 1;
        const lockUpdate =
          nextFailed >= MAX_FAILED_ATTEMPTS
            ? {
                failedLoginAttempts: nextFailed,
                lockedUntil: new Date(Date.now() + LOCKOUT_MS),
              }
            : { failedLoginAttempts: nextFailed };

        await UserModel.updateOne({ _id: user._id }, { $set: lockUpdate });
        return null;
      }

      if (user.failedLoginAttempts > 0 || user.lockedUntil) {
        await UserModel.updateOne(
          { _id: user._id },
          { $set: { failedLoginAttempts: 0, lockedUntil: null } }
        );
      }

      return {
        id: String(user._id),
        email: user.email,
        name: user.name || user.email.split("@")[0] || "Customer",
        role: user.role as UserRole,
        emailVerified: user.emailVerified ?? null,
      };
    },
  }),
  ...(isGoogleAuthConfigured()
    ? [
        Google({
          clientId: process.env.AUTH_GOOGLE_ID!.trim(),
          clientSecret: process.env.AUTH_GOOGLE_SECRET!.trim(),
        }),
      ]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === "production"
          ? "__Secure-pp.session-token"
          : "pp.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  pages: {
    signIn: "/en/login",
    error: "/en/login",
  },
  providers,
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google" && user.email) {
        await connectToDatabase();
        const normalizedEmail = user.email.trim().toLowerCase();
        const googleVerified = Boolean(
          (profile as { email_verified?: boolean } | undefined)?.email_verified
        );

        const existing = await UserModel.findOne({ email: normalizedEmail });
        const allowlistedVerifiedAdmin =
          googleVerified && isAllowlistedAdminEmail(normalizedEmail);

        if (!existing) {
          const assignedRole: UserRole = allowlistedVerifiedAdmin
            ? "admin"
            : "customer";
          const created = await UserModel.create({
            email: normalizedEmail,
            name: user.name?.trim() || normalizedEmail.split("@")[0] || "Customer",
            role: assignedRole,
            authProviders: ["google"],
            emailVerified: googleVerified ? new Date() : null,
          });
          user.id = String(created._id);
          user.role = assignedRole;
        } else {
          const updateOps: Record<string, unknown> = {};
          if (!existing.authProviders.includes("google")) {
            updateOps.authProviders = [...existing.authProviders, "google"];
          }
          if (!existing.emailVerified && googleVerified) {
            updateOps.emailVerified = new Date();
          }
          if (
            allowlistedVerifiedAdmin &&
            existing.role !== "admin" &&
            existing.role !== "owner"
          ) {
            updateOps.role = "admin";
          }
          if (Object.keys(updateOps).length > 0) {
            await UserModel.updateOne({ _id: existing._id }, { $set: updateOps });
          }
          user.id = String(existing._id);
          user.role = (updateOps.role as UserRole | undefined) ?? (existing.role as UserRole);
        }
      }
      return true;
    },

    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
        token.role = (user as { role?: UserRole }).role ?? "customer";
      }

      if (token.userId) {
        try {
          await connectToDatabase();
          const dbUser = await UserModel.findById(token.userId)
            .select("role emailVerified name email")
            .lean();
          if (dbUser) {
            token.role = dbUser.role as UserRole;
            token.emailVerified = dbUser.emailVerified
              ? dbUser.emailVerified.toISOString()
              : null;
            token.name = dbUser.name;
            token.email = dbUser.email;
          } else {
            delete token.userId;
            delete token.role;
          }
        } catch {
          // Keep existing claims if transient DB hiccup occurs
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user && token.userId) {
        session.user.id = String(token.userId);
        session.user.role = (token.role as UserRole) ?? "customer";
        session.user.emailVerified = token.emailVerified
          ? new Date(String(token.emailVerified))
          : null;
      }
      return session;
    },
  },
});

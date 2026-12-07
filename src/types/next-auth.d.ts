export {};

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
      role: "customer" | "staff" | "admin" | "owner";
      emailVerified: Date | null;
    };
  }

  interface User {
    role?: "customer" | "staff" | "admin" | "owner";
    emailVerified?: Date | null;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    userId?: string;
    role?: "customer" | "staff" | "admin" | "owner";
    emailVerified?: string | null;
  }
}

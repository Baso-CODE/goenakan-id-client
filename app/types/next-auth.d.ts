import type { DefaultSession } from "next-auth";

interface GoogleAuthTracking {
  id: string;
  event: "sign_up" | "login";
}

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      roleId?: string | null;
      accessToken: string;
    } & DefaultSession["user"];

    googleAuthTracking?: GoogleAuthTracking;
  }

  interface User {
    role?: string;
    roleId?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    roleId?: string | null;
    accessToken: string;

    googleAuthTracking?: GoogleAuthTracking;
  }
}

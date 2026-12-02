"use client";

import GoogleAuthTracking from "@/app/lib/tracking/googleAuthTracking";
import { SessionProvider } from "next-auth/react";

export function NextAuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <GoogleAuthTracking />

      {children}
    </SessionProvider>
  );
}

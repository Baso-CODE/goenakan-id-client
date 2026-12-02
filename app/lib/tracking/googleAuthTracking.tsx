"use client";

import { useSession } from "next-auth/react";
import { useEffect, useRef } from "react";

import { pushDataLayer } from "@/app/lib/tracking/dataLayer";

const STORAGE_KEY = "goenakan_last_google_auth_tracking_id";

export default function GoogleAuthTracking() {
  const { data: session, status, update } = useSession();

  const tracking = session?.googleAuthTracking;

  const handledRef = useRef<string | null>(null);

  useEffect(() => {
    if (status !== "authenticated" || !tracking?.id) {
      return;
    }

    if (tracking.event !== "sign_up" && tracking.event !== "login") {
      return;
    }

    const eventId = tracking.id;

    // Mencegah duplikasi akibat re-render.
    if (handledRef.current === eventId) {
      return;
    }

    handledRef.current = eventId;

    let alreadySent = false;

    // Mencegah duplikasi setelah refresh.
    try {
      alreadySent = localStorage.getItem(STORAGE_KEY) === eventId;
    } catch {
      // Storage mungkin dibatasi browser.
    }

    if (!alreadySent) {
      pushDataLayer({
        event: tracking.event,
        method: "google",
      });

      try {
        localStorage.setItem(STORAGE_KEY, eventId);
      } catch {
        // Tetap lanjut menghapus flag JWT.
      }
    }

    // Hapus pending tracking dari JWT.
    void update({
      acknowledgeGoogleTrackingId: eventId,
    }).catch((error) => {
      console.warn("[GTM] Failed to clear Google auth tracking:", error);
    });
  }, [status, tracking?.id, tracking?.event, update]);

  return null;
}

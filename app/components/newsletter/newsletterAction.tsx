"use client";

import {
  confirmNewsletter,
  unsubscribeNewsletter,
} from "@/app/api/newsletter/subscribeNewsletter.api";

import { Button } from "@/components/ui/button";

import { Link } from "@/i18n/routing";

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MailCheck,
  MailMinus,
} from "lucide-react";

import { useLocale } from "next-intl";

import { useEffect, useRef, useState } from "react";

type ActionMode = "confirm" | "unsubscribe";

type ActionStatus =
  | "loading"
  | "ready"
  | "submitting"
  | "success"
  | "error"
  | "invalid";

const translations = {
  id: {
    confirmTitle: "Konfirmasi Langganan Newsletter",

    confirmDescription:
      "Aktifkan langganan Anda untuk menerima penawaran eksklusif, berita, dan informasi produk terbaru dari Goenakan Indonesia.",

    confirmButton: "Konfirmasi Langganan",

    confirmSuccess: "Langganan berhasil diaktifkan!",

    confirmSuccessDescription:
      "Terima kasih telah bergabung dengan newsletter Goenakan Indonesia.",

    unsubscribeTitle: "Berhenti Berlangganan",

    unsubscribeDescription:
      "Anda dapat berhenti menerima komunikasi marketing melalui email kapan saja.",

    unsubscribeButton: "Berhenti Berlangganan",

    unsubscribeSuccess: "Permintaan berhenti berlangganan diproses.",

    unsubscribeSuccessDescription:
      "Jika tautan Anda masih berlaku, langganan telah dinonaktifkan. Anda dapat mendaftar kembali kapan saja.",

    invalidTitle: "Tautan tidak valid",

    invalidDescription:
      "Tautan tidak lengkap, kedaluwarsa, atau sudah digunakan. Silakan kembali ke website untuk mendaftar ulang jika diperlukan.",

    retry: "Coba Lagi",

    requestError: "Permintaan belum berhasil. Silakan coba kembali.",

    rateLimit: "Terlalu banyak percobaan. Silakan coba kembali nanti.",

    processing: "Memproses...",

    home: "Kembali ke Beranda",

    manage: "Berhenti Berlangganan",
  },

  en: {
    confirmTitle: "Confirm Your Newsletter Subscription",

    confirmDescription:
      "Activate your subscription to receive exclusive offers, news, and product updates from Goenakan Indonesia.",

    confirmButton: "Confirm Subscription",

    confirmSuccess: "Subscription successfully activated!",

    confirmSuccessDescription:
      "Thank you for joining the Goenakan Indonesia newsletter.",

    unsubscribeTitle: "Unsubscribe from Newsletter",

    unsubscribeDescription:
      "You can stop receiving marketing communications by email at any time.",

    unsubscribeButton: "Unsubscribe",

    unsubscribeSuccess: "Unsubscribe request processed.",

    unsubscribeSuccessDescription:
      "If your link was valid, your subscription has been deactivated. You can sign up again anytime.",

    invalidTitle: "Invalid link",

    invalidDescription:
      "This link is incomplete, expired, or has already been used. Return to our website to sign up again if needed.",

    retry: "Try Again",

    requestError: "Your request could not be completed. Please try again.",

    rateLimit: "Too many attempts. Please try again later.",

    processing: "Processing...",

    home: "Back to Homepage",

    manage: "Unsubscribe",
  },
} as const;

export default function NewsletterAction({ mode }: { mode: ActionMode }) {
  const locale = useLocale() === "en" ? "en" : "id";

  const t = translations[locale];

  const isConfirm = mode === "confirm";

  const tokenRef = useRef("");

  const submittingRef = useRef(false);

  const [status, setStatus] = useState<ActionStatus>("loading");

  const [error, setError] = useState("");

  const [unsubscribeToken, setUnsubscribeToken] = useState("");

  // Membaca token dari URL fragment.
  // Tidak mengubah status subscription
  // ketika halaman dibuka.
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));

    const token = params.get("token") ?? "";

    if (!/^[a-f0-9]{64}$/.test(token)) {
      setStatus("invalid");
      return;
    }

    tokenRef.current = token;

    setStatus("ready");
  }, [mode]);

  const handleAction = async () => {
    if (
      submittingRef.current ||
      !tokenRef.current ||
      status === "success" ||
      status === "invalid"
    ) {
      return;
    }

    submittingRef.current = true;

    setStatus("submitting");
    setError("");

    try {
      if (isConfirm) {
        const result = await confirmNewsletter(tokenRef.current);

        setUnsubscribeToken(result.data?.unsubscribeToken ?? "");
      } else {
        await unsubscribeNewsletter(tokenRef.current);
      }

      tokenRef.current = "";

      // Hilangkan token dari address bar
      // setelah berhasil diproses.
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname,
      );

      setStatus("success");
    } catch (err) {
      const message = err instanceof Error ? err.message : "";

      if (message === "INVALID_REQUEST") {
        setStatus("invalid");

        return;
      }

      setError(message === "RATE_LIMITED" ? t.rateLimit : t.requestError);

      setStatus("error");
    } finally {
      submittingRef.current = false;
    }
  };

  const actionTitle = isConfirm ? t.confirmTitle : t.unsubscribeTitle;

  const actionDescription = isConfirm
    ? t.confirmDescription
    : t.unsubscribeDescription;

  const ActionIcon = isConfirm ? MailCheck : MailMinus;

  return (
    <section className="flex min-h-[65vh] items-center justify-center bg-[#faf9f7] px-4 py-16 md:py-24">
      <div className="w-full max-w-xl border border-stone-200 bg-white p-6 text-center sm:p-12">
        {status === "loading" ? (
          <Loader2 className="mx-auto size-8 animate-spin text-stone-500" />
        ) : status === "success" ? (
          <div role="status" className="space-y-6">
            <CheckCircle2
              className="mx-auto size-14 text-emerald-700"
              strokeWidth={1.3}
            />

            <h1 className="text-2xl leading-snug text-stone-900 md:text-3xl">
              {isConfirm ? t.confirmSuccess : t.unsubscribeSuccess}
            </h1>

            <p className="text-sm leading-relaxed text-stone-500">
              {isConfirm
                ? t.confirmSuccessDescription
                : t.unsubscribeSuccessDescription}
            </p>

            <Button
              asChild
              className="rounded-none bg-[#3d342b] px-8 py-6 text-white hover:bg-[#2a2420]">
              <Link href="/">{t.home}</Link>
            </Button>

            {isConfirm && unsubscribeToken && (
              <div>
                <a
                  href={`/${locale}/newsletter/unsubscribe#token=${encodeURIComponent(unsubscribeToken)}`}
                  className="text-xs text-stone-500 underline underline-offset-4">
                  {t.manage}
                </a>
              </div>
            )}
          </div>
        ) : status === "invalid" ? (
          <div className="space-y-6">
            <AlertCircle
              className="mx-auto size-14 text-amber-700"
              strokeWidth={1.3}
            />

            <h1 className="text-2xl text-stone-900 md:text-3xl">
              {t.invalidTitle}
            </h1>

            <p className="text-sm leading-relaxed text-stone-500">
              {t.invalidDescription}
            </p>

            <Button
              asChild
              variant="outline"
              className="rounded-none px-8 py-6">
              <Link href="/">{t.home}</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <ActionIcon
              className="mx-auto size-14 text-[#8b735f]"
              strokeWidth={1.3}
            />

            <h1 className="text-2xl leading-snug text-stone-900 md:text-3xl">
              {actionTitle}
            </h1>

            <p className="text-sm leading-relaxed text-stone-500">
              {actionDescription}
            </p>

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <Button
              type="button"
              onClick={handleAction}
              disabled={status === "submitting"}
              className="w-full rounded-none bg-[#3d342b] px-6 py-6 text-white hover:bg-[#2a2420] sm:w-auto">
              {status === "submitting" && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}

              {status === "submitting"
                ? t.processing
                : status === "error"
                  ? t.retry
                  : isConfirm
                    ? t.confirmButton
                    : t.unsubscribeButton}
            </Button>

            <div>
              <Link
                href="/"
                className="text-xs text-stone-500 underline underline-offset-4">
                {t.home}
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

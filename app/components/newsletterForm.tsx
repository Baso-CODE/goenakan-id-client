"use client";

import { subscribeNewsletter } from "@/app/api/newsletter/subscribeNewsletter.api";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useLocale } from "next-intl";
import { type FormEvent, useId, useRef, useState } from "react";

type NewsletterFormProps = {
  placeholder: string;
  terms: string;
  buttonText: string;
};

const translations = {
  id: {
    emailLabel: "Alamat email",
    loading: "Memproses...",
    invalidEmail: "Masukkan alamat email yang valid.",
    consentRequired:
      "Anda perlu menyetujui komunikasi marketing terlebih dahulu.",
    successTitle: "Periksa kotak masuk email Anda!",
    successDescription:
      "Jika pendaftaran memerlukan konfirmasi, kami akan mengirimkan tautan konfirmasi melalui email. Periksa juga folder spam. Jika belum diterima, coba daftar kembali setelah 5 menit.",
    error: "Pendaftaran belum berhasil. Silakan coba kembali.",
    rateLimit: "Terlalu banyak percobaan. Silakan coba lagi nanti.",
    tryAgain: "Daftar kembali",
  },
  en: {
    emailLabel: "Email address",
    loading: "Processing...",
    invalidEmail: "Please enter a valid email address.",
    consentRequired: "Please agree to receive marketing communications.",
    successTitle: "Check your email inbox!",

    successDescription:
      "If your subscription requires confirmation, we will send a confirmation link to your email. Please check your spam folder as well. If you have not received it, try signing up again after 5 minutes.",
    error: "Subscription failed. Please try again.",
    rateLimit: "Too many attempts. Please try again later.",
    tryAgain: "Sign up again",
  },
} as const;

export default function NewsletterForm({
  placeholder,
  terms,
  buttonText,
}: NewsletterFormProps) {
  const locale = useLocale() === "en" ? "en" : "id";
  const t = translations[locale];

  const emailId = useId();
  const termsId = useId();
  const errorId = useId();

  const submittingRef = useRef(false);

  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current || isSuccess) return;

    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (
      !normalizedEmail ||
      normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      setError(t.invalidEmail);
      return;
    }

    if (!consent) {
      setError(t.consentRequired);
      return;
    }

    submittingRef.current = true;
    setIsLoading(true);

    try {
      const result = await subscribeNewsletter({
        email: normalizedEmail,
        consent: true,
        locale,
      });

      if (!result.success) {
        throw new Error("SUBSCRIPTION_FAILED");
      }

      setIsSuccess(true);
      setEmail("");
      setConsent(false);
    } catch (err) {
      setError(
        err instanceof Error && err.message === "RATE_LIMITED"
          ? t.rateLimit
          : t.error,
      );
    } finally {
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div role="status" className="flex flex-col gap-4 mt-4 md:mt-0 py-6">
        <CheckCircle2 className="size-9 text-emerald-700" strokeWidth={1.5} />

        <h3 className="text-xl text-gray-900">{t.successTitle}</h3>

        <p className="text-sm text-gray-500 leading-relaxed">
          {t.successDescription}
        </p>
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setIsSuccess(false);
              setError("");
            }}>
            {t.tryAgain}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isLoading}
      className="flex flex-col gap-8 mt-4 md:mt-0">
      <div className="relative">
        <label htmlFor={emailId} className="sr-only">
          {t.emailLabel}
        </label>

        <Input
          id={emailId}
          type="email"
          name="email"
          value={email}
          placeholder={placeholder}
          autoComplete="email"
          maxLength={254}
          required
          disabled={isLoading}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            setError("");
          }}
          className="w-full border-0 border-b border-gray-400 rounded-none px-0 py-6 text-lg focus-visible:ring-0 focus-visible:border-black placeholder:text-gray-400 placeholder:uppercase placeholder:tracking-widest"
        />
      </div>

      <div className="flex items-start space-x-3">
        <Checkbox
          id={termsId}
          checked={consent}
          disabled={isLoading}
          aria-required="true"
          onCheckedChange={(checked) => {
            setConsent(checked === true);
            setError("");
          }}
          className="mt-1 rounded-none border-gray-400 data-[state=checked]:bg-black data-[state=checked]:text-white"
        />

        <label
          htmlFor={termsId}
          className="text-sm text-gray-500 leading-snug cursor-pointer">
          {terms}
        </label>
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div>
        <Button
          type="submit"
          variant="outline"
          disabled={isLoading}
          className="w-full md:w-auto px-12 py-6 text-base uppercase tracking-widest border-gray-900 text-gray-900 hover:bg-[#b08e75] hover:text-white rounded-none transition-all">
          {isLoading && <Loader2 className="mr-2 size-4 animate-spin" />}

          {isLoading ? t.loading : buttonText}
        </Button>
      </div>
    </form>
  );
}

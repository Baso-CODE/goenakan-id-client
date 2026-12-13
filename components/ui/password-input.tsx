"use client";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Eye, EyeOff } from "lucide-react";
import { useLocale } from "next-intl";
import type { ComponentProps } from "react";
import { useState } from "react";

type PasswordInputProps = Omit<ComponentProps<"input">, "type">;

export function PasswordInput({
  className,
  disabled,
  ...props
}: PasswordInputProps) {
  const locale = useLocale();
  const isEn = locale === "en";

  const [showPassword, setShowPassword] = useState(false);

  const visibilityLabel = showPassword
    ? isEn
      ? "Hide password"
      : "Sembunyikan kata sandi"
    : isEn
      ? "Show password"
      : "Tampilkan kata sandi";

  return (
    <div className="relative w-full min-w-0">
      <Input
        {...props}
        type={showPassword ? "text" : "password"}
        disabled={disabled}
        className={cn(className, "pr-12")}
      />

      <button
        type="button"
        disabled={disabled}
        onClick={() => setShowPassword((previous) => !previous)}
        aria-label={visibilityLabel}
        title={visibilityLabel}
        className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-sm text-stone-500 hover:text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50">
        {showPassword ? (
          <EyeOff size={18} aria-hidden="true" />
        ) : (
          <Eye size={18} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

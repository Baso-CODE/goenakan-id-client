"use client";

import { Copy } from "lucide-react";
import { useLocale } from "next-intl";
import { toast } from "sonner";

interface CopyOrderNumberProps {
  orderNumber: string;
  className?: string;
}

export function CopyOrderNumber({ orderNumber, className = "" }: CopyOrderNumberProps) {
  const isEn = useLocale() === "en";
  const label = isEn ? "Copy order number" : "Salin nomor pesanan";

  const handleCopy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(orderNumber);
      toast.success(isEn ? "Order number copied." : "Nomor pesanan berhasil disalin.");
    } catch {
      toast.error(isEn ? "Unable to copy. Please select and copy the order number manually." : "Gagal menyalin. Silakan pilih dan salin nomor pesanan secara manual.");
    }
  };

  if (typeof orderNumber !== "string" || !orderNumber.length) return null;

  return (
    <button type="button" aria-label={label} title={label} onClick={() => void handleCopy()} className={`inline-flex items-center justify-center shrink-0 h-9 w-9 rounded-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`}>
      <Copy className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

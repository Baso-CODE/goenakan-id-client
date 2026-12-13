"use client";

import { pushDataLayer } from "@/app/lib/tracking/dataLayer";
import { apiUrl } from "@/app/utils/ApiUrl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { useLocale } from "next-intl";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { OrderTrackingResult } from "./orderTrackingResult";

export function OrderTracking() {
  const locale = useLocale();
  const isEn = locale === "en";

  const [orderId, setOrderId] = useState("");
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any | null>(null);

  const trackingRef = useRef(false);

  const text = {
    rateLimited: isEn
      ? "Too many tracking attempts. Please try again later."
      : "Terlalu banyak percobaan pelacakan. Silakan coba kembali nanti.",
    description: isEn
      ? "To track your order, please enter your order number and the email address or phone number used during checkout."
      : "Untuk melacak pesanan Anda, masukkan nomor pesanan dan alamat email atau nomor telepon yang digunakan saat checkout.",

    orderNumber: isEn ? "Order Number" : "Nomor Pesanan",

    orderPlaceholder: isEn
      ? "Found in your order confirmation email"
      : "Terdapat pada email konfirmasi pesanan",

    contact: isEn ? "Email / Phone Number" : "Email / Nomor Telepon",

    contactPlaceholder: isEn
      ? "Email or phone number used during checkout"
      : "Email atau nomor telepon saat checkout",

    required: isEn
      ? "Order number and email or phone number are required."
      : "Nomor pesanan dan email atau nomor telepon wajib diisi.",

    notFound: isEn
      ? "Order not found or contact information does not match."
      : "Pesanan tidak ditemukan atau informasi kontak tidak cocok.",

    success: isEn
      ? "Order tracking information loaded successfully."
      : "Data pelacakan pesanan berhasil dimuat.",

    error: isEn
      ? "Unable to track your order. Please try again."
      : "Gagal melacak pesanan. Silakan coba kembali.",

    tracking: isEn ? "Tracking..." : "Melacak...",

    trackNow: isEn ? "Track Now" : "Lacak Pesanan",
  };

  const handleTrack = async () => {
    if (trackingRef.current) return;

    const normalizedOrderId = orderId.trim();
    const normalizedContact = email.trim();

    if (!normalizedOrderId || !normalizedContact) {
      toast.error(text.required);
      return;
    }

    trackingRef.current = true;
    setIsLoading(true);

    try {
      const res = await fetch(`${apiUrl}/tracking`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderNumber: normalizedOrderId,
          contactInfo: normalizedContact,
        }),
      });

      if (res.status === 429) {
        toast.error(text.rateLimited);
        return;
      }

      if (res.status === 404 || res.status === 403) {
        pushDataLayer({
          event: "track_order",
          result: "not_found",
        });

        toast.error(text.notFound);
        return;
      }

      const json = await res.json();

      if (!res.ok || !json.success || !json.data) {
        throw new Error("Order tracking request failed.");
      }

      pushDataLayer({
        event: "track_order",
        result: "found",
      });

      setResult(json.data);
      toast.success(text.success);
    } catch (error) {
      console.error("Tracking error:", error);
      toast.error(text.error);
    } finally {
      trackingRef.current = false;
      setIsLoading(false);
    }
  };

  if (result) {
    return <OrderTrackingResult {...result} onClose={() => setResult(null)} />;
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-stone-500 leading-relaxed">
        {text.description}
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleTrack();
        }}
        className="border border-stone-200 rounded-sm bg-white p-4 sm:p-6 flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] items-center gap-2 sm:gap-4">
          <Label
            htmlFor="tracking-order-number"
            className="text-sm text-stone-700 font-medium">
            {text.orderNumber}
          </Label>

          <Input
            id="tracking-order-number"
            placeholder={text.orderPlaceholder}
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            disabled={isLoading}
            autoComplete="off"
            required
            className="rounded-xs border-stone-300 focus-visible:ring-stone-400 text-sm placeholder:text-stone-400"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] items-center gap-2 sm:gap-4">
          <Label
            htmlFor="tracking-contact"
            className="text-sm text-stone-700 font-medium">
            {text.contact}
          </Label>

          <Input
            id="tracking-contact"
            placeholder={text.contactPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
            autoComplete="off"
            required
            className="rounded-xs border-stone-300 focus-visible:ring-stone-400 text-sm placeholder:text-stone-400"
          />
        </div>

        <div className="flex">
          <Button
            type="submit"
            disabled={!orderId.trim() || !email.trim() || isLoading}
            className="w-full sm:w-auto bg-[#463b34] hover:bg-stone-700 text-white text-xs font-bold tracking-widest uppercase rounded-none px-8 sm:px-16 py-6 flex items-center gap-2">
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}

            {isLoading ? text.tracking : text.trackNow}
          </Button>
        </div>
      </form>
    </div>
  );
}

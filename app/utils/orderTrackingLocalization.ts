const STATUS_LABELS: Record<string, { en: string; id: string }> = {
  PENDING: {
    en: "Pending",
    id: "Menunggu",
  },
  PENDING_PAYMENT: {
    en: "Pending Payment",
    id: "Menunggu Pembayaran",
  },
  PAID: {
    en: "Paid",
    id: "Sudah Dibayar",
  },
  PROCESSING: {
    en: "Processing",
    id: "Sedang Diproses",
  },
  IN_PRODUCTION: {
    en: "In Production",
    id: "Dalam Produksi",
  },
  PREPARED: {
    en: "Prepared",
    id: "Disiapkan",
  },
  DISPATCHED: {
    en: "Dispatched",
    id: "Telah Dikirim",
  },
  IN_TRANSIT: {
    en: "In Transit",
    id: "Dalam Perjalanan",
  },
  SHIPPED: {
    en: "Shipped",
    id: "Dikirim",
  },
  ARRIVED: {
    en: "Arrived",
    id: "Telah Tiba",
  },
  DELIVERED: {
    en: "Delivered",
    id: "Telah Diterima",
  },
  COMPLETED: {
    en: "Completed",
    id: "Selesai",
  },
  CANCELLED: {
    en: "Cancelled",
    id: "Dibatalkan",
  },
  FAILED: {
    en: "Failed",
    id: "Gagal",
  },
  EXPIRED: {
    en: "Expired",
    id: "Kedaluwarsa",
  },
  SENT: {
    en: "Sent",
    id: "Dikirim",
  },
};

const SHIPPING_METHOD_LABELS: Record<string, { en: string; id: string }> = {
  LAND: {
    en: "Land Freight",
    id: "Pengiriman Darat",
  },
  SEA: {
    en: "Sea Freight",
    id: "Pengiriman Laut",
  },
  AIR: {
    en: "Air Freight",
    id: "Pengiriman Udara",
  },
};

function normalizeKey(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
}

export function getTrackingStatusLabel(
  status: unknown,
  locale: string,
): string {
  if (typeof status !== "string" || !status.trim()) {
    return locale === "en" ? "Not Available" : "Belum Tersedia";
  }

  const label = STATUS_LABELS[normalizeKey(status)];

  return label ? label[locale === "en" ? "en" : "id"] : status.trim();
}

export function getShippingMethodLabel(
  method: unknown,
  locale: string,
): string {
  if (typeof method !== "string" || !method.trim()) {
    return locale === "en" ? "Not Available" : "Belum Tersedia";
  }

  const label = SHIPPING_METHOD_LABELS[normalizeKey(method)];

  return label ? label[locale === "en" ? "en" : "id"] : method.trim();
}

export function formatTrackingDate(
  value: string | Date | null | undefined,
  locale: string,
  includeTime = false,
): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(includeTime
      ? {
          hour: "2-digit",
          minute: "2-digit",
        }
      : {}),
  }).format(date);
}

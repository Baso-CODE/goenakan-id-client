"use client";

import { CopyOrderNumber } from "@/app/components/shared/CopyOrderNumber";
import { formatAttributeLabel } from "@/app/utils/formatAttributeLabel";
import { formatCurrency } from "@/app/utils/formatCurrency";
import {
  formatTrackingDate,
  getShippingMethodLabel,
  getTrackingStatusLabel,
} from "@/app/utils/orderTrackingLocalization";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Package, Truck, X } from "lucide-react";
import { useLocale } from "next-intl";
import Image from "next/image";

export function OrderTrackingResult({
  orderNumber,
  dateOrder,
  status,
  totalAmount,
  currencyCode = "IDR",
  shippingAddress,
  items,
  productionDetails,
  shippingDetails,
  onClose,
}: any) {
  const locale = useLocale();
  const isEn = locale === "en";

  const currencyOptions = {
    locale: isEn ? "en-US" : "id-ID",
  };

  let parsedAddress = shippingAddress;
  try {
    if (typeof shippingAddress === "string") {
      parsedAddress = JSON.parse(shippingAddress);
    }
  } catch (e) {
    parsedAddress = { fullAddress: shippingAddress };
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
      {/* ── Left: Order Detail ── */}
      <div className="border border-stone-200 rounded-sm bg-white overflow-hidden shadow-sm">
        {/* Order Number Header */}
        <div className="bg-stone-100 px-5 py-4 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-stone-500 mb-1">
              {isEn ? "Order Details" : "Detail Pesanan"}
            </p>
            <div className="flex items-center gap-2 min-w-0">
              <p className="text-xl font-bold text-stone-900 tracking-tight break-all">{orderNumber}</p>
              <CopyOrderNumber orderNumber={orderNumber} className="text-stone-600 hover:bg-stone-200" />
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="w-7 h-7 rounded-sm text-stone-500 hover:text-stone-800 hover:bg-stone-200">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="px-5 py-4 flex flex-col gap-4">
          {/* Created Date & Status */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-stone-400">
                {isEn ? "Order Date" : "Tanggal Pesanan"}
              </p>
              <p className="text-sm text-stone-700 mt-0.5">
                {formatTrackingDate(dateOrder, locale)}
              </p>
            </div>
            <Badge
              className={`text-xs font-semibold rounded-sm px-3 py-1 ${
                ["PAID", "COMPLETED", "ARRIVED", "DELIVERED"].includes(status)
                  ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                  : ["PENDING", "PENDING_PAYMENT"].includes(status)
                    ? "bg-amber-50 text-amber-600 border border-amber-200"
                    : [
                          "PROCESSING",
                          "IN_PRODUCTION",
                          "SHIPPED",
                          "IN_TRANSIT",
                        ].includes(status)
                      ? "bg-blue-50 text-blue-600 border border-blue-200"
                      : ["CANCELLED", "FAILED", "EXPIRED"].includes(status)
                        ? "bg-red-50 text-red-600 border border-red-200"
                        : "bg-stone-50 text-stone-600 border border-stone-200"
              }`}>
              {getTrackingStatusLabel(status, locale)}
            </Badge>
          </div>

          <Separator className="bg-stone-100" />

          {/* Order Items */}
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold text-stone-500 mb-2">
              {isEn ? "Order Items" : "Produk Pesanan"} ({items?.length || 0})
            </p>
            <div className="flex flex-col divide-y divide-stone-100">
              {items?.map((item: any, index: number) => (
                <div key={index} className="flex gap-3 py-3 items-start">
                  {/* Gambar Produk */}
                  <div className="relative w-16 h-16 shrink-0 bg-stone-100 rounded-sm overflow-hidden border border-stone-200">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-[10px] text-stone-400">
                        {isEn ? "No Image" : "Tidak Ada Gambar"}
                      </div>
                    )}
                  </div>

                  {/* Informasi Produk & Varian */}
                  <div className="flex flex-1 min-w-0 justify-between gap-2">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <p className="text-sm font-semibold text-stone-800 wrap-break-words">
                        {item.name}
                        {item.variantName
                          ? ` - ${formatAttributeLabel(item.variantName)}`
                          : ""}
                      </p>
                      {/* Tampilkan atribut varian jika ada */}
                      {item.attributes && item.attributes.length > 0 && (
                        <div className="text-xs text-stone-500 flex flex-wrap gap-x-2">
                          {item.attributes.map(
                            (
                              attr: { name: string; value: string },
                              aIdx: number,
                            ) => (
                              <span key={aIdx} className="wrap-break-words">
                                <span className="capitalize">{attr.name}</span>:{" "}
                                {formatAttributeLabel(attr.value)}
                              </span>
                            ),
                          )}
                        </div>
                      )}
                      <p className="text-xs text-stone-500 mt-1">
                        {isEn ? "Quantity" : "Jumlah"} (Qty):{" "}
                        <span className="font-medium text-stone-800">
                          {item.quantity}
                        </span>
                      </p>
                    </div>

                    {/* Harga */}
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-stone-800 font-mono">
                        {formatCurrency(
                          Number(item.totalPrice),
                          currencyCode,
                          currencyOptions,
                        )}
                      </p>
                      <p className="text-[11px] text-stone-400 font-mono">
                        {item.quantity} x{" "}
                        {formatCurrency(
                          Number(item.unitPrice),
                          currencyCode,
                          currencyOptions,
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator className="bg-stone-100" />

          {/* Payment & Shipping Address Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="flex flex-col gap-1">
              <p className="text-xs font-semibold text-stone-500">
                {isEn ? "Total Payment" : "Total Pembayaran"}
              </p>
              <p className="text-base font-bold text-stone-900 font-mono">
                {formatCurrency(
                  Number(totalAmount),
                  currencyCode,
                  currencyOptions,
                )}
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-xs font-semibold text-stone-500">
                {isEn ? "Shipping Address" : "Alamat Pengiriman"}
              </p>
              <p className="text-xs text-stone-600 leading-relaxed">
                {typeof parsedAddress === "object"
                  ? parsedAddress.fullAddress || JSON.stringify(parsedAddress)
                  : parsedAddress}
              </p>
            </div>
          </div>
        </div>
      </div>
      {/* ── Right: Tracking Timeline (Production & Shipping) ── */}
      <div className="flex flex-col gap-4">
        {/* Production Tracking Section */}
        <div className="border border-stone-200 rounded-sm bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-stone-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Package className="w-4 h-4 text-blue-600" />{" "}
            {isEn ? "Production Status" : "Status Produksi"}
          </p>

          {!productionDetails || productionDetails.length === 0 ? (
            <p className="text-xs text-stone-400 italic">
              {isEn
                ? "No production steps recorded."
                : "Belum ada tahap produksi tercatat."}
            </p>
          ) : (
            <div className="flex flex-col space-y-3">
              {productionDetails.map((prod: any, idx: number) => (
                <div
                  key={idx}
                  className="flex justify-between items-center text-xs border-b border-stone-100 pb-2">
                  <div>
                    <span className="font-semibold text-stone-700">
                      {isEn ? "Step" : "Langkah"} {prod.step}
                    </span>

                    <p className="text-stone-500 text-[11px] break-words">
                      {prod.notes ||
                        getTrackingStatusLabel(prod.status, locale)}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px] shrink-0">
                    {getTrackingStatusLabel(prod.status, locale)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Shipping & Delivery Timeline Section */}
        <div className="border border-stone-200 rounded-sm bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-stone-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Truck className="w-4 h-4 text-emerald-600" />{" "}
            {isEn ? "Shipping History" : "Riwayat Pengiriman"}
          </p>

          {!shippingDetails || shippingDetails.length === 0 ? (
            <p className="text-xs text-stone-400 italic">
              {isEn
                ? "No active shipping information yet."
                : "Belum ada data pengiriman aktif."}{" "}
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {shippingDetails.map((ship: any, sIdx: number) => (
                <div key={sIdx} className="flex flex-col gap-2">
                  <div className="bg-stone-50 p-2 rounded text-xs border border-stone-100">
                    <span className="font-bold text-stone-700 break-words">
                      {isEn ? "Tracking Number" : "Nomor Resi"}:{" "}
                      {ship.trackingNumber ||
                        (isEn ? "Not Available" : "Belum Tersedia")}
                    </span>
                    <p className="text-stone-500 text-[11px]">
                      {isEn ? "Shipping Method" : "Metode Pengiriman"}:{" "}
                      {getShippingMethodLabel(ship.method, locale)}
                    </p>

                    <p className="text-stone-500 text-[11px] mt-1">
                      {isEn ? "Status" : "Status Pengiriman"}:{" "}
                      {getTrackingStatusLabel(ship.status, locale)}
                    </p>
                  </div>

                  {/* Timeline Perjalanan */}
                  <div className="flex flex-col pl-2 mt-1 border-l-2 border-stone-200 space-y-3">
                    {ship.timeline?.map((t: any, tIdx: number) => (
                      <div key={tIdx} className="relative pl-3 text-xs">
                        <div className="absolute -left-4.25 top-1 w-2.5 h-2.5 rounded-full bg-emerald-600 ring-4 ring-white" />
                        <p className="font-semibold text-stone-800">
                          {getTrackingStatusLabel(t.status, locale)}
                        </p>
                        {t.city && (
                          <p className="text-stone-500 text-[11px]">
                            {isEn ? "Location" : "Lokasi"}: {t.city}{" "}
                          </p>
                        )}
                        {t.note && (
                          <p className="text-stone-400 text-[10px] italic">
                            {t.note}
                          </p>
                        )}
                        <span className="text-[10px] text-stone-400">
                          {formatTrackingDate(t.date, locale, true)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

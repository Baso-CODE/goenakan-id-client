"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";

import { Product } from "@/app/types/product.type";
import { getOptimizedImageUrl } from "@/app/utils/mediaOptimization";
import { Link } from "@/i18n/routing";

// 1. Impor komponen Tooltip dari Shadcn UI
import { EcommerceListContext } from "@/app/lib/tracking/dataLayer";
import { trackProductSelection } from "@/app/lib/tracking/productList";
import { formatCurrency } from "@/app/utils/formatCurrency";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ProductCardProps {
  product: Product;
  listContext?: EcommerceListContext;
  index?: number;
}

export function ProductCard({
  product,
  listContext,
  index = 0,
}: ProductCardProps) {
  const t = useTranslations("Product-Card");
  const currency = product.currencyCode || "IDR";
  const secondaryImage = product.secondaryImage && product.secondaryImage !== product.image ? product.secondaryImage : null;
  const secondarySrc = secondaryImage ? getOptimizedImageUrl(secondaryImage, 600) || secondaryImage : null;
  const [hovered, setHovered] = useState(false);
  const [requestedSrc, setRequestedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const showSecondary = Boolean(hovered && secondarySrc && loadedSrc === secondarySrc);

  return (
    <Link
      href={`/products/${product.slug}`}
      onClick={() => {
        if (listContext) {
          trackProductSelection(product, listContext, index);
        }
      }}
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse" || !secondarySrc || !window.matchMedia("(any-hover: hover) and (any-pointer: fine)").matches) return;
        setRequestedSrc(secondarySrc);
        setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onPointerCancel={() => setHovered(false)}
      className="group flex flex-col h-full">
      <div className="relative flex flex-col h-full bg-white border border-stone-100 rounded-sm overflow-hidden transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
        {/* Bagian Gambar */}
        <div className="relative aspect-4/5 bg-stone-50 overflow-hidden shrink-0">
          <Image
            src={getOptimizedImageUrl(product.image, 600) || product.image}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
          {secondarySrc && requestedSrc === secondarySrc && (
            <Image
              key={secondarySrc}
              src={secondarySrc}
              alt=""
              aria-hidden="true"
              fill
              loading="eager"
              onLoad={() => setLoadedSrc(secondarySrc)}
              onError={() => setLoadedSrc(null)}
              className={`pointer-events-none object-cover transition-opacity duration-300 motion-reduce:transition-none ${showSecondary ? "opacity-100" : "opacity-0"}`}
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          )}
        </div>

        {/* Bagian Informasi Produk */}
        <div className="flex flex-col gap-1.5 p-4 pt-3 pb-4 flex-1">
          {/* 2. Bungkus judul dengan Tooltip */}
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                {/* line-clamp-2 akan memastikan teks selalu terpotong jika lebih dari 2 baris */}
                <h3 className="font-semibold text-stone-800 text-[15px] leading-snug tracking-tight line-clamp-2 text-left cursor-default">
                  {product.name}
                </h3>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                align="center"
                className="max-w-62.5 text-center">
                <p className="text-sm">{product.name}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Bagian Harga */}
          <div className="flex flex-col gap-0.5 mt-1">
            <p className="text-stone-400 text-xs line-through">
              {formatCurrency(product.regularPrice, currency)}/pcs
            </p>
            <p className="text-stone-800 text-sm font-medium">
              {formatCurrency(product.bulkPrice, currency)}/pcs{" "}
              <span className="text-stone-400 font-normal">
                min. {product.minOrder} pcs
              </span>
            </p>
          </div>

          {/* Bagian Badge Terjual */}
          {/* <div className="pt-1 mt-auto">
            <Badge
              variant="secondary"
              className="text-xs text-stone-400 bg-stone-50 border-0 px-0 font-normal">
              {product.sold.toLocaleString("id-ID")} {t("sold")}
            </Badge>
          </div> */}
        </div>
      </div>
    </Link>
  );
}

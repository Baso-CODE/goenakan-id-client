"use client";

import type { RelatedProduct } from "@/app/types/articles/articleDetail.type";

import {
  PRODUCT_LISTS,
  trackProductSelection,
} from "@/app/lib/tracking/productList";

import { useProductListView } from "@/app/lib/tracking/useProductListView";

import { Link } from "@/i18n/routing";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

interface StickyProductSidebarProps {
  products?: RelatedProduct[];
  ctaHref?: string;
  ctaLabel?: string;
}

export function StickyProductSidebar({
  products = [],
  ctaHref = "/products",
  ctaLabel = "Konsultasi di WhatsApp",
}: StickyProductSidebarProps) {
  const pathname = usePathname();

  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");

    const updateVisibility = () => {
      setIsDesktop(mediaQuery.matches);
    };

    updateVisibility();

    mediaQuery.addEventListener("change", updateVisibility);

    return () => {
      mediaQuery.removeEventListener("change", updateVisibility);
    };
  }, []);

  useProductListView({
    products,
    context: PRODUCT_LISTS.articleSidebar,
    enabled: isDesktop,
    scope: pathname,
  });

  if (!products.length) {
    return null;
  }

  return (
    <aside className="sticky top-28 flex flex-col gap-3">
      <div className="border border-stone-200 rounded-sm bg-white p-3">
        {/* Title */}
        <p className="text-base font-semibold text-stone-700 mb-3 text-center">
          Our Best Souvenirs
        </p>

        {/* Product Grid 2 col */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          {products.map((product, index) => (
            <Link
              key={product.id}
              href={product.href}
              onClick={() => {
                trackProductSelection(
                  product,
                  PRODUCT_LISTS.articleSidebar,
                  index,
                );
              }}
              className="group flex flex-col gap-1">
              <div className="relative aspect-square w-full bg-stone-100 rounded-sm overflow-hidden">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  className="object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                  sizes="100px"
                />
              </div>

              <p className="text-xs text-stone-500 text-center leading-tight line-clamp-2 group-hover:text-stone-700 transition-colors">
                {product.name}
              </p>
            </Link>
          ))}
        </div>

        {/* CTA Button */}
        <Link
          href={ctaHref}
          className="block w-full text-center bg-[#3d342b] text-white text-[13px] py-2 rounded-sm hover:bg-[#2a2420] transition-colors">
          {ctaLabel}
        </Link>
      </div>
    </aside>
  );
}

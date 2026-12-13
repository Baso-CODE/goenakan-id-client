"use client";

import type { RelatedProduct } from "@/app/types/articles/articleDetail.type";

import {
  PRODUCT_LISTS,
  trackProductSelection,
} from "@/app/lib/tracking/productList";

import { useProductListView } from "@/app/lib/tracking/useProductListView";
import { Link } from "@/i18n/routing";
import { MessageCircle } from "lucide-react";
import { useLocale } from "next-intl";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const SALES_WHATSAPP_NUMBER = "6282387902238";

interface StickyProductSidebarProps {
  products?: RelatedProduct[];
  articleTitle: string;
}

const translations = {
  id: {
    title: "Pilihan Souvenir Terbaik",
    consultation: "Konsultasi di WhatsApp",
    productWhatsapp: "Tanya Produk",
    articleMessage: (title: string) =>
      `Halo MinGoena, saya baru saja membaca artikel "${title}" di website Goenakan Indonesia.\n\nSaya ingin berkonsultasi mengenai kebutuhan souvenir dan custom merchandise. Bisakah tim Sales membantu saya?`,
    productMessage: (name: string) =>
      `Halo MinGoena, saya tertarik dengan produk "${name}" yang saya temukan pada artikel di website Goenakan Indonesia.\n\nBoleh minta informasi lebih lanjut mengenai produk, harga, dan minimum pemesanannya?`,
  },
  en: {
    title: "Our Best Souvenirs",
    consultation: "Consult on WhatsApp",
    productWhatsapp: "Ask About Product",
    articleMessage: (title: string) =>
      `Hi MinGoena, I just read the article "${title}" on the Goenakan Indonesia website.\n\nI would like to discuss my souvenir and custom merchandise requirements. Could someone from the Sales team assist me?`,
    productMessage: (name: string) =>
      `Hi MinGoena, I am interested in "${name}", which I found in an article on the Goenakan Indonesia website.\n\nCould you please provide more information about the product, pricing, and minimum order quantity?`,
  },
} as const;

function buildWhatsappUrl(message: string): string {
  return `https://wa.me/${SALES_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function StickyProductSidebar({
  products = [],
  articleTitle,
}: StickyProductSidebarProps) {
  const pathname = usePathname();
  const locale = useLocale();

  const t = locale === "en" ? translations.en : translations.id;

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

  // Pertahankan tracking view_item_list existing.
  useProductListView({
    products,
    context: PRODUCT_LISTS.articleSidebar,
    enabled: isDesktop,
    scope: pathname,
  });

  if (!products.length) {
    return null;
  }

  const consultationUrl = buildWhatsappUrl(t.articleMessage(articleTitle));

  return (
    <aside className="sticky top-28 flex flex-col gap-3">
      <div className="border border-stone-200 rounded-sm bg-white p-3">
        {/* Sidebar Title */}
        <p className="text-base font-semibold text-stone-700 mb-3 text-center">
          {t.title}
        </p>

        {/* Related Product Grid */}
        <div className="grid grid-cols-2 gap-x-2 gap-y-4 mb-4">
          {products.map((product, index) => (
            <div key={product.id} className="flex min-w-0 flex-col gap-2">
              {/* Product Card — select_item tracking */}
              <Link
                href={product.href}
                onClick={() => {
                  trackProductSelection(
                    product,
                    PRODUCT_LISTS.articleSidebar,
                    index,
                  );
                }}
                className="group flex flex-1 flex-col gap-1">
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

              {/* WhatsApp Product CTA — outside Product Link */}
              <a
                href={buildWhatsappUrl(t.productMessage(product.name))}
                target="_blank"
                rel="noopener noreferrer"
                data-wa-cta="article_related_product"
                aria-label={`${t.productWhatsapp}: ${product.name}`}
                className="flex w-full min-h-8 items-center justify-center gap-1 rounded-sm border border-[#16803c]/20 bg-[#f0fdf4] px-1.5 py-1.5 text-center text-[10px] font-medium leading-tight text-[#16803c] transition-colors hover:border-[#16803c]/40 hover:bg-green-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600">
                <MessageCircle className="size-3.5 shrink-0" />
                <span>{t.productWhatsapp}</span>
              </a>
            </div>
          ))}
        </div>

        {/* General Article Consultation CTA */}
        <a
          href={consultationUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-wa-cta="article_sidebar_consultation"
          className="flex w-full items-center justify-center gap-2 rounded-sm bg-[#3d342b] px-2 py-2.5 text-center text-[13px] font-medium text-white transition-colors hover:bg-[#2a2420] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3d342b] focus-visible:ring-offset-2">
          <MessageCircle className="size-4 shrink-0" />
          <span>{t.consultation}</span>
        </a>
      </div>
    </aside>
  );
}

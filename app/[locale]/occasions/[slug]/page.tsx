import { getPublicEventCategoryBySlug } from "@/app/api/portfolio/getEventCategory.api";
import { Link } from "@/i18n/routing";
import { ArrowLeft, ImageOff } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { notFound } from "next/navigation";

interface OccasionPageProps {
  params: Promise<{ slug: string; locale: string }>;
}

export default async function OccasionDetailPage({
  params,
}: OccasionPageProps) {
  const { slug, locale } = await params;
  const t = await getTranslations({ locale, namespace: "Occasions" });

  const categoryDetail = await getPublicEventCategoryBySlug(slug, locale);

  if (!categoryDetail) {
    notFound();
  }

  const portfolios = categoryDetail.portfolios || [];

  return (
    <main className="w-full min-h-screen bg-white py-10 md:py-20">
      <div className="container">
        <Link href="/occasions" className="mb-6 inline-flex items-center gap-2 text-sm text-stone-500 hover:text-[#a88b75]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("backList")}
        </Link>
        {/* === Header Detail Kategori === */}
        <div className="flex flex-col items-center mb-8 md:mb-12 text-center">
          <h1 className="text-3xl md:text-5xl font-normal text-gray-900 mb-4">
            {categoryDetail.title}
          </h1>
          <p className="text-gray-500 italic">
            {t("detailDescription")}
          </p>
        </div>

        {/* === Grid Children / Portfolios === */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">
          {portfolios.length === 0 && (
            <p className="col-span-full py-16 text-center text-stone-500">{t("emptyDetail")}</p>
          )}
          {portfolios.map((item) => (
            <div key={item.id} className="group block min-w-0">
              <div className="relative w-full aspect-square bg-stone-100 mb-4 overflow-hidden rounded-md flex items-center justify-center">
                {item.image ? (
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 1023px) 50vw, 33vw"
                  />
                ) : (
                  /* Fallback jika gambar portofolio kosong */
                  <div className="flex flex-col items-center text-stone-400">
                    <ImageOff className="w-10 h-10 mb-2 stroke-[1.5]" />
                    <span className="text-xs font-medium uppercase tracking-wider">
                      {t("noImage")}
                    </span>
                  </div>
                )}
              </div>

              <h3 className="text-sm md:text-lg font-semibold text-gray-900 break-words">
                {item.title}
              </h3>

              {item.clientName && <p className="text-xs md:text-sm text-gray-500">{t("forClient", { client: item.clientName })}</p>}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

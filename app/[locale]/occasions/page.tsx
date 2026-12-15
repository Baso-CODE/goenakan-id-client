import { getPublicEventCategories } from "@/app/api/portfolio/getEventCategory.api";
import { Link } from "@/i18n/routing";
import { ArrowLeft, ImageOff } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";

export default async function OccasionsPage() {
  const t = await getTranslations("Occasions");

  // Mendapatkan bahasa aktif saat ini dari server
  const locale = await getLocale();

  // Mengambil data dari API backend berdasarkan bahasa
  const categories = await getPublicEventCategories(locale);

  return (
    <main className="w-full min-h-screen bg-white py-10 md:py-20">
      <div className="container">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-stone-500 hover:text-[#a88b75]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("backHome")}
        </Link>
        {/* === Header Section === */}
        <div className="flex flex-col lg:flex-row justify-between items-start gap-4 lg:gap-16 mb-8 md:mb-12">
          {/* Judul (Kiri) */}
          <h1 className="text-3xl md:text-4xl lg:text-[40px] font-normal text-gray-900 leading-tight lg:w-1/2">
            {t("title")}
          </h1>

          {/* Deskripsi (Kanan) */}
          <p className="text-base md:text-lg text-gray-800 leading-relaxed lg:w-1/2 lg:pt-3">
            {t("description")}
          </p>
        </div>

        {/* === Grid Section === */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-7 md:gap-x-8 md:gap-y-10">
          {categories.length > 0 ? (
            categories.map((category) => (
              <Link
                href={`/occasions/${category.slug}`}
                key={category.id}
                className="group block">
                <div className="flex flex-col items-center">
                  {/* Kotak Gambar */}
                  <div className="relative w-full aspect-square bg-stone-100 mb-3 md:mb-5 overflow-hidden rounded-sm transition-all duration-300 group-hover:shadow-md flex items-center justify-center">
                    {category.image ? (
                      <Image
                        src={category.image}
                        alt={category.title}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        sizes="(max-width: 1023px) 50vw, 33vw"
                      />
                    ) : (
                      /* Fallback jika gambar tidak tersedia dari API */
                      <div className="flex flex-col items-center text-gray-400">
                        <ImageOff className="w-8 h-8 md:w-12 md:h-12 mb-2 stroke-[1.5]" />
                        <span className="text-xs text-center font-medium">
                          {t("noImage")}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Teks Judul Kategori */}
                  <h3 className="text-sm md:text-xl font-medium text-gray-900 text-center break-words group-hover:text-[#C4A48E] transition-colors">
                    {category.title}
                  </h3>
                </div>
              </Link>
            ))
          ) : (
            /* Empty State jika API mengembalikan array kosong */
            <div className="col-span-full text-center py-20 text-gray-500">
              {t("emptyList")}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

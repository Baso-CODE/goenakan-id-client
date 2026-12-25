import { Link } from "@/i18n/routing";
import { ImageOff } from "lucide-react";
import { useLocale } from "next-intl";
import Image from "next/image";
export interface SuccessStoryData {
  id: string;
  slug: string;
  clientName: string;
  clients?: { id: string; name: string }[];
  title: string;
  heroImageUrl: string;
  createdAt: string;
}

interface SuccessStoryCardProps {
  story: SuccessStoryData;
}

export function SuccessStoryCard({ story }: SuccessStoryCardProps) {
  const locale = useLocale();
  const isEn = locale === "en";
  const names = story.clients?.map((client) => client.name) ?? [];
  const clientBadge = names.length > 0
    ? names.slice(0, 2).join(", ")
    : story.clientName;
  const additionalCount = Math.max(0, names.length - 2);

  const formattedDate = new Date(story.createdAt).toLocaleDateString(
    isEn ? "en-US" : "id-ID",
    {
      month: "long",
      day: "numeric",
      year: "numeric",
    },
  );

  return (
    <Link
      href={`/success-story/${story.slug}`}
      className="group flex flex-col h-full bg-white rounded-xl overflow-hidden border border-stone-100 shadow-sm hover:shadow-md transition-shadow duration-300">
      {/* Container Gambar */}
      <div className="relative w-full aspect-4/3 overflow-hidden bg-stone-100 flex items-center justify-center">
        {/*  PENGKONDISIAN GAMBAR: Cek apakah story.heroImageUrl ada */}
        {story.heroImageUrl ? (
          <Image
            src={story.heroImageUrl}
            alt={story.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        ) : (
          /*  TAMPILAN JIKA TIDAK ADA GAMBAR */
          <div className="flex flex-col items-center justify-center text-stone-400 p-4">
            <ImageOff className="w-10 h-10 mb-2 stroke-[1.5]" />
            <span className="text-xs uppercase tracking-wider font-medium">
              {isEn ? "No Image" : "Tidak Ada Gambar"}{" "}
            </span>
          </div>
        )}

        {/* Badge Klien di atas gambar */}
        <div
          title={names.length ? names.join(", ") : story.clientName}
          className="absolute top-3 left-3 right-3 flex w-fit max-w-[calc(100%_-_1.5rem)] items-center gap-1.5 bg-white/90 backdrop-blur-sm px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-stone-700 rounded-sm">
          <span className="min-w-0 truncate">{clientBadge}</span>
          {additionalCount > 0 && (
            <span className="shrink-0">+{additionalCount} {isEn ? "more" : "lainnya"}</span>
          )}
        </div>
      </div>

      {/* Container Konten */}
      <div className="p-5 flex flex-col flex-1">
        <span className="text-xs text-stone-400 mb-2 font-medium">
          {formattedDate}
        </span>
        <h3 className="text-lg font-bold text-stone-800 leading-tight mb-4 group-hover:text-[#b5956a] transition-colors line-clamp-3 flex-1">
          {story.title}
        </h3>

        {/* Teks "Read More" di bagian bawah */}
        <div className="mt-auto flex items-center text-xs font-bold text-[#b5956a] uppercase tracking-wide">
          {isEn ? "Read Story" : "Baca Cerita"}
          <span className="ml-1 transition-transform duration-300 group-hover:translate-x-1">
            →
          </span>
        </div>
      </div>
    </Link>
  );
}

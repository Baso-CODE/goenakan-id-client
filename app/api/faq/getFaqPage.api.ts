import { FaqItem } from "@/app/types/faqLanding.type";
import { apiUrl } from "@/app/utils/ApiUrl";

interface MainFaqResponse {
  data: FaqItem[];
  meta?: { hasNext?: boolean; total?: number };
}

export async function getMainFaqs(): Promise<FaqItem[]> {
  try {
    const faqs: FaqItem[] = [];
    const seen = new Set<string>();
    const take = 50;
    for (let page = 1; ; page++) {
      const res = await fetch(
        `${apiUrl}/content/faqs/public/main?take=${take}&page=${page}`,
        { method: "GET", next: { revalidate: 300, tags: ["main-faqs"] } },
      );
      if (!res.ok) throw new Error(`FAQ request failed: ${res.status}`);
      const json = (await res.json()) as MainFaqResponse;
      if (!Array.isArray(json.data)) throw new Error("Invalid FAQ response");
      const before = faqs.length;
      for (const faq of json.data) {
        if (!seen.has(faq.id)) {
          seen.add(faq.id);
          faqs.push(faq);
        }
      }
      if (json.meta?.hasNext !== true) {
        if (typeof json.meta?.total === "number" && faqs.length < json.meta.total) {
          throw new Error("Incomplete FAQ pagination; please retry");
        }
        return faqs;
      }
      if (faqs.length === before) throw new Error("FAQ pagination made no progress");
    }
  } catch (error) {
    console.error("Gagal mengambil data FAQ Utama:", error);
    return [];
  }
}

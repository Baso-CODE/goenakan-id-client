import type { FaqItem } from "@/app/types/faqLanding.type";

export interface PublicFaqGroup {
  id: string;
  nameId: string;
  nameEn: string;
  faqs: FaqItem[];
}

// Preserve the public API's category order of first appearance. Never group
// by translated name: separate categories can share the same display label.
export function groupFaqs(faqs: FaqItem[]): PublicFaqGroup[] {
  const groups = new Map<string, PublicFaqGroup>();
  const seen = new Set<string>();
  for (const faq of faqs) {
    if (!faq.isActive || seen.has(faq.id)) continue;
    seen.add(faq.id);
    const category = faq.category;
    const id = category?.id || faq.categoryId || "uncategorized";
    let group = groups.get(id);
    if (!group) {
      group = {
        id,
        nameId: category?.nameId || category?.nameEn || "Pertanyaan Umum",
        nameEn: category?.nameEn || category?.nameId || "General Questions",
        faqs: [],
      };
      groups.set(id, group);
    }
    group.faqs.push(faq);
  }
  return Array.from(groups.values(), (group) => ({
    ...group,
    faqs: [...group.faqs].sort(
      (a, b) => a.displayOrder - b.displayOrder || a.id.localeCompare(b.id),
    ),
  }));
}

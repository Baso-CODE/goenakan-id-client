"use client";

import { groupFaqs } from "@/app/lib/faq/groupFaqs";
import { FaqItem } from "@/app/types/faqLanding.type";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";

export interface FaqPageProps {
  title?: string;
  faqs: FaqItem[];
}

export function FaqPage({ title, faqs }: FaqPageProps) {
  const locale = useLocale();
  const t = useTranslations("Faq");
  const isEn = locale === "en";
  const groups = useMemo(() => groupFaqs(faqs ?? []), [faqs]);
  const [activeId, setActiveId] = useState("");
  const [openId, setOpenId] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(groups[0] ? [groups[0].id] : []),
  );
  const [mobileNav, setMobileNav] = useState(false);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const categoryRefs = useRef<Record<string, HTMLElement | null>>({});

  const question = (faq: FaqItem) =>
    isEn ? faq.questionEn || faq.questionId : faq.questionId || faq.questionEn;
  const categoryName = (group: (typeof groups)[number]) =>
    isEn ? group.nameEn : group.nameId;

  useEffect(() => {
    const handleScroll = () => {
      const offset = (document.querySelector("header")?.getBoundingClientRect().height ?? 100) + 32;
      let current = "";
      for (const group of groups) {
        for (const faq of group.faqs) {
          const el = itemRefs.current[faq.id];
          if (el && el.getBoundingClientRect().top <= offset) current = faq.id;
        }
      }
      setActiveId(current);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [groups]);

  const scrollTo = (el: HTMLElement | null | undefined) => {
    if (!el) return;
    const offset = (document.querySelector("header")?.getBoundingClientRect().height ?? 100) + 24;
    window.scrollTo({
      top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };
  const openQuestion = (id: string, groupId: string) => {
    setExpanded((previous) => new Set([...previous, groupId]));
    setOpenId(id);
    setActiveId(id);
    setMobileNav(false);
    // Let React commit accordion and mobile navigation layout before scrolling.
    requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(itemRefs.current[id])));
  };
  const toggleCategory = (id: string) => {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (!groups.length) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 px-6">
        <p className="text-stone-500 text-center">{isEn ? "No FAQ available." : "Belum ada pertanyaan yang tersedia."}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 pt-12 pb-16">
      <div className="container mx-auto">
        <h1 className="text-2xl md:text-3xl font-semibold text-stone-800 mb-7">{title || t("title")}</h1>
        <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-6 lg:gap-10 items-start">
          <aside className="lg:sticky lg:top-28 lg:self-start lg:max-h-[calc(100vh-120px)] lg:overflow-y-auto min-w-0">
            <button type="button" onClick={() => setMobileNav((v) => !v)} aria-expanded={mobileNav} aria-controls="faq-quick-nav" className="lg:hidden w-full flex items-center justify-between border border-stone-200 rounded-sm bg-white px-4 py-3 text-sm font-semibold text-stone-700">
              {isEn ? "Quick Navigation" : "Navigasi Cepat"}
              <ChevronDown size={16} className={mobileNav ? "rotate-180" : ""} />
            </button>
            <p className="hidden lg:block text-[12px] font-bold text-stone-700 uppercase tracking-widest mb-4">{isEn ? "Quick Navigation" : "Navigasi Cepat"}</p>
            <nav id="faq-quick-nav" aria-label={isEn ? "FAQ navigation" : "Navigasi FAQ"} className={`${mobileNav ? "block" : "hidden"} lg:block mt-2 lg:mt-0`}>
              {groups.map((group) => (
                <div key={group.id} className="border-b border-stone-200/70 last:border-0">
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => { setMobileNav(false); requestAnimationFrame(() => scrollTo(categoryRefs.current[group.id])); }} className="flex-1 min-w-0 text-left text-sm font-medium text-stone-700 hover:text-stone-900 py-2 break-words">{categoryName(group)}</button>
                    <button type="button" aria-expanded={expanded.has(group.id)} aria-controls={`faq-nav-${group.id}`} aria-label={`${isEn ? "Toggle" : "Buka atau tutup"} ${categoryName(group)}`} onClick={() => toggleCategory(group.id)} className="shrink-0 p-2 text-stone-600 hover:text-stone-900">
                      <ChevronDown size={16} className={`transition-transform motion-reduce:transition-none ${expanded.has(group.id) ? "rotate-180" : ""}`} />
                    </button>
                  </div>
                  {expanded.has(group.id) && (
                    <ul id={`faq-nav-${group.id}`} className="pl-3 mb-3 flex flex-col gap-1 border-l border-stone-200">
                      {group.faqs.map((faq, index) => (
                        <li key={faq.id}>
                          <button type="button" aria-current={activeId === faq.id ? "location" : undefined} onClick={() => openQuestion(faq.id, group.id)} className={`text-left text-xs leading-snug break-words py-1.5 hover:text-stone-900 ${activeId === faq.id ? "font-semibold text-stone-900" : "text-stone-600"}`}>
                            {index + 1}. {question(faq)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </nav>
          </aside>
          <Accordion type="single" collapsible value={openId} onValueChange={setOpenId} className="flex flex-col gap-8 min-w-0">
            {groups.map((group) => (
              <section key={group.id} id={`faq-category-${group.id}`} ref={(el) => { categoryRefs.current[group.id] = el; }} className="scroll-mt-32 flex flex-col gap-3 min-w-0">
                <h2 className="text-xl md:text-2xl font-semibold text-stone-800 mb-1 break-words">{categoryName(group)}</h2>
                {group.faqs.map((faq) => (
                  <div key={faq.id} id={faq.id} ref={(el) => { itemRefs.current[faq.id] = el; }} className="scroll-mt-32 min-w-0">
                    <AccordionItem value={faq.id} className={`bg-[#463b34] rounded-sm border px-4 sm:px-5 transition-colors ${activeId === faq.id ? "border-stone-400" : "border-transparent"}`}>
                      <AccordionTrigger className="text-left text-sm font-semibold text-white hover:no-underline py-4 break-words">{question(faq)}</AccordionTrigger>
                      <AccordionContent className="pb-5 text-white break-words">
                        <div className="[&>ol]:list-decimal [&>ol]:ml-6 [&>ul]:list-disc [&>ul]:ml-6 space-y-2 [&_img]:max-w-full overflow-x-auto" dangerouslySetInnerHTML={{ __html: isEn ? faq.answerEn || faq.answerId || "" : faq.answerId || faq.answerEn || "" }} />
                      </AccordionContent>
                    </AccordionItem>
                  </div>
                ))}
              </section>
            ))}
          </Accordion>
        </div>
      </div>
    </div>
  );
}

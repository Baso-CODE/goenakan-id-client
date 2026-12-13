import type { Metadata } from "next";

import NewsletterAction from "@/app/components/newsletter/newsletterAction";

export const metadata: Metadata = {
  title: "Newsletter Unsubscribe",

  robots: {
    index: false,
    follow: false,
  },

  referrer: "no-referrer",
};

export default function NewsletterUnsubscribePage() {
  return <NewsletterAction mode="unsubscribe" />;
}

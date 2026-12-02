import { getArticleData } from "@/app/api/articles/getArticleBySlug.api";
import { ArticleDetailPage } from "@/app/components/article/detail/articleDetailPage";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";
interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const article = await getArticleData(slug);

  if (!article) {
    return {
      title: "Article Not Found",
      robots: { index: false, follow: false },
    };
  }

  const siteUrl = "https://goenakan.id";
  const currentUrl = `${siteUrl}/${locale}/article/${encodeURIComponent(slug)}`;

  const title =
    locale === "en"
      ? article.title_en || article.title_id || article.title
      : article.title_id || article.title;

  const content =
    locale === "en"
      ? article.content_en || article.content_id || article.content
      : article.content_id || article.content;

  const description = String(content || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 155);

  const hasEnglishVersion = Boolean(
    article.title_en?.trim() && article.content_en?.trim(),
  );

  return {
    title,
    description,
    alternates: {
      canonical: currentUrl,
      languages: {
        id: `${siteUrl}/id/article/${encodeURIComponent(slug)}`,
        ...(hasEnglishVersion
          ? {
              en: `${siteUrl}/en/article/${encodeURIComponent(slug)}`,
            }
          : {}),
      },
    },
    openGraph: {
      title,
      description,
      url: currentUrl,
      type: "article",
      images: article.coverImage ? [article.coverImage] : [],
    },
  };
}

export default async function ArticleSlugPage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const locale = await getLocale();

  const rawArticle = await getArticleData(slug);

  if (!rawArticle) {
    notFound();
  }

  const getTranslatedValue = (data: any, key: "title" | "content") => {
    if (locale === "en" && data[`${key}_en`]) {
      return data[`${key}_en`];
    }
    return data[`${key}_id`] || data[key] || "";
  };

  const mappedRelatedProducts =
    rawArticle.relatedProducts?.map((rp: any) => {
      const product = rp.product;

      const imageUrl =
        product.images && product.images.length > 0
          ? product.images[0].url
          : "/images/products/demo-products.png";

      const productName =
        locale === "en"
          ? product.name_en || product.name
          : product.name || product.name_en;

      return {
        id: product.id,
        name: productName,
        image: imageUrl,
        href: `/products/${product.slug}`,

        sku: product.sku ?? null,
        trackingVariantId: product.trackingVariantId ?? null,
        trackingVariantSku: product.trackingVariantSku ?? null,
        itemCategoryEn: product.itemCategoryEn ?? null,
        itemCategoryName: product.itemCategoryName ?? null,
        trackingPriceIdr: product.trackingPriceIdr ?? null,
      };
    }) || [];

  const mappedRelevantArticles =
    rawArticle.relevantArticles?.map((rel: any) => {
      const relContent = getTranslatedValue(rel, "content");
      return {
        id: rel.id,
        title: getTranslatedValue(rel, "title"),
        href: `/article/${rel.slug}`,
        image: rel.coverImage,
        excerpt: relContent
          ? relContent.replace(/<[^>]*>?/gm, "").substring(0, 100) + "..."
          : "",
      };
    }) || [];

  const resolveNavNode = (node: any) => {
    if (!node) return undefined;
    return {
      title: getTranslatedValue(node, "title"),
      href: node.href || `/article/${node.slug}`,
    };
  };

  const article = {
    id: rawArticle.id,
    title: getTranslatedValue(rawArticle, "title"),
    category:
      (locale === "en"
        ? rawArticle.category?.name_en?.trim() ||
          rawArticle.category?.name_id?.trim()
        : rawArticle.category?.name_id?.trim() ||
          rawArticle.category?.name_en?.trim()) ||
      (locale === "en" ? "Uncategorized" : "Tanpa Kategori"),
    categoryNameId: rawArticle.category?.name_id?.trim() || "",
    categorySlug: rawArticle.category?.slug || "",
    author: rawArticle.author?.name || "Admin",
    date: new Date(
      rawArticle.publishedAt || rawArticle.createdAt,
    ).toLocaleDateString(locale === "en" ? "en-US" : "id-ID", {
      month: "long",
      day: "numeric",
      year: "numeric",
    }),
    coverImage: rawArticle.coverImage,
    content: getTranslatedValue(rawArticle, "content"),
    source: rawArticle.source || undefined,
    prevArticle: resolveNavNode(rawArticle.prevArticle),
    nextArticle: resolveNavNode(rawArticle.nextArticle),
    relatedProducts: mappedRelatedProducts,
    relevantArticles: mappedRelevantArticles,
  };

  return <ArticleDetailPage article={article} />;
}

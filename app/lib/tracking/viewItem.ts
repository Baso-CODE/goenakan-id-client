import type { ProductDetail } from "@/app/types/productDetail.type";

import type { ProductListTrackingFields } from "@/app/types/product.type";

import type { EcommerceItem } from "./dataLayer";

export type TrackableProduct = ProductListTrackingFields & {
  id: string;
  name: string;
};

// ==========================================
// SHARED PRODUCT ECOMMERCE BUILDER
// ==========================================
export function listProductToViewItem(
  product: TrackableProduct,
): EcommerceItem | null {
  const itemId = product.trackingVariantId?.trim() || product.id?.trim();

  const itemSku = product.trackingVariantSku?.trim() || product.sku?.trim();

  const categoryEn = product.itemCategoryEn?.trim();

  const category2 = product.itemCategoryName?.trim();

  const rawPrice = product.trackingPriceIdr;

  const price =
    rawPrice === null || rawPrice === undefined ? NaN : Number(rawPrice);

  if (
    !itemId ||
    !itemSku ||
    !product.id ||
    !product.name ||
    !categoryEn ||
    !category2 ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    console.warn("[GTM] Product tracking data belum lengkap.", {
      productId: product.id,
      variantId: product.trackingVariantId,
    });

    return null;
  }

  return {
    item_id: itemId,
    item_group_id: product.id,
    item_variant: itemSku,
    item_name: product.name,
    item_category: categoryEn,
    item_category2: category2,
    price,
    quantity: 1,
  };
}

// ==========================================
// PRODUCT DETAIL - EXISTING VIEW_ITEM
// ==========================================
export function productToViewItem(
  product: ProductDetail,
): EcommerceItem | null {
  const variant = product.variants?.[0];

  return listProductToViewItem({
    id: product.id,
    name: product.name,
    sku: product.sku,

    trackingVariantId: variant?.id ?? null,

    trackingVariantSku: variant?.sku ?? null,

    itemCategoryEn: product.itemCategoryEn,

    itemCategoryName: product.itemCategoryName,

    trackingPriceIdr:
      variant?.trackingPriceIdr ?? product.trackingBasePriceIdr ?? null,
  });
}

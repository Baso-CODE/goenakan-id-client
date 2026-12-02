import { pushEcommerceEvent, type EcommerceListContext } from "./dataLayer";

import { listProductToViewItem, type TrackableProduct } from "./viewItem";

// ==========================================
// STANDARD PRODUCT LISTS
// ==========================================
export const PRODUCT_LISTS = {
  homeBestSeller: {
    item_list_id: "home_best_seller",
    item_list_name: "Home Best Seller",
  },

  relatedProducts: {
    item_list_id: "related_products",
    item_list_name: "Related Products",
  },

  searchResults: {
    item_list_id: "search_results",
    item_list_name: "Search Results",
  },

  articleSidebar: {
    item_list_id: "article_sidebar",
    item_list_name: "Article Sidebar",
  },
} satisfies Record<string, EcommerceListContext>;

// ==========================================
// VIEW ITEM LIST
// ==========================================
export function trackProductList(
  products: TrackableProduct[],
  context: EcommerceListContext,
  startIndex: number = 0,
): boolean {
  const items = products.flatMap((product, index) => {
    const item = listProductToViewItem(product);

    if (!item) return [];

    return [
      {
        ...item,
        index: startIndex + index,
      },
    ];
  });

  if (!items.length) {
    return false;
  }

  return pushEcommerceEvent("view_item_list", items, context);
}

// ==========================================
// SELECT ITEM
// ==========================================
export function trackProductSelection(
  product: TrackableProduct,
  context: EcommerceListContext,
  index: number,
): boolean {
  const item = listProductToViewItem(product);

  if (!item) return false;

  return pushEcommerceEvent(
    "select_item",
    [
      {
        ...item,
        index,
      },
    ],
    context,
  );
}

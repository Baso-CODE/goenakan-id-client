"use client";

import { useEffect, useRef } from "react";

import type { EcommerceListContext } from "./dataLayer";

import type { TrackableProduct } from "./viewItem";

import { trackProductList } from "./productList";

interface UseProductListViewOptions {
  products: TrackableProduct[];
  context: EcommerceListContext;
  enabled?: boolean;
  scope?: string;
}

export function useProductListView({
  products,
  context,
  enabled = true,
  scope = "",
}: UseProductListViewOptions) {
  const previousRef = useRef<{
    listKey: string;
    productIds: string[];
  } | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const listKey = JSON.stringify([context.item_list_id, scope]);

    const productIds = products.map((product) => product.id);

    const previous = previousRef.current;

    const sameList = previous?.listKey === listKey;

    const isIdentical =
      sameList &&
      previous.productIds.length === productIds.length &&
      previous.productIds.every((id, index) => id === productIds[index]);

    // Mencegah event dobel akibat
    // re-render dan React Strict Mode.
    if (isIdentical) return;

    const isAppend =
      sameList &&
      productIds.length > previous.productIds.length &&
      previous.productIds.every((id, index) => id === productIds[index]);

    const startIndex = isAppend ? previous.productIds.length : 0;

    previousRef.current = {
      listKey,
      productIds,
    };

    const newProducts = products.slice(startIndex);

    if (newProducts.length === 0) {
      return;
    }

    trackProductList(newProducts, context, startIndex);
  }, [products, context, enabled, scope]);
}

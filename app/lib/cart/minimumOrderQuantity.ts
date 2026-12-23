type MinimumQuantityItem = {
  quantity: number;
  minimumOrderQuantity?: number | null;
};

export function normalizeMinimumOrderQuantity(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0
    ? value
    : null;
}

export function isValidQuantity(quantity: unknown, minimum: number): boolean {
  return typeof quantity === "number" && Number.isSafeInteger(quantity) && quantity >= minimum;
}

/** Missing MOQ metadata is not a confirmed MOQ of 1. Refresh before checkout. */
export function isCartQuantityValid(item: MinimumQuantityItem): boolean {
  const minimum = normalizeMinimumOrderQuantity(item.minimumOrderQuantity);
  return minimum !== null && isValidQuantity(item.quantity, minimum);
}

export function minimumQuantityMessage(minimum: number | null, locale: string): string {
  if (minimum === null) {
    return locale === "en"
      ? "Unable to verify minimum quantity. Refresh the cart and try again."
      : "Minimum pembelian belum terverifikasi. Muat ulang keranjang.";
  }
  return locale === "en"
    ? `Minimum order: ${minimum} pcs.`
    : `Minimum pembelian: ${minimum} pcs.`;
}

type ProductMinimum = {
  minimumOrderQuantity?: number | null;
  minimumOrderQuantityAir?: number | null;
};

export function getProductMinimumOrderQuantity(
  product: ProductMinimum,
  variant: ProductMinimum | null | undefined,
  isAir: boolean,
  activeTiers: readonly { minQty?: number }[],
): number {
  const selectedMinimum = isAir
    ? variant?.minimumOrderQuantityAir
    : variant?.minimumOrderQuantity;
  const productMinimum = isAir
    ? product.minimumOrderQuantityAir
    : product.minimumOrderQuantity;
  const explicit = normalizeMinimumOrderQuantity(selectedMinimum);
  if (explicit !== null) return explicit;
  // The product-level value is authoritative only without a selected variant.
  // Older cached detail responses can derive MOQ from their displayed tiers.
  if (!variant) {
    const parent = normalizeMinimumOrderQuantity(productMinimum);
    if (parent !== null) return parent;
  }
  const minimums = activeTiers
    .map((tier) => normalizeMinimumOrderQuantity(tier.minQty))
    .filter((value): value is number => value !== null);
  return minimums.length ? Math.min(...minimums) : 1;
}

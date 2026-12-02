export interface EcommerceItem {
  item_id: string;
  item_group_id: string;
  item_variant: string;
  item_name: string;
  item_category: string;
  item_category2: string;
  price: number;
  quantity: number;

  // Product list tracking
  index?: number;

  // Custom Ecommerce Fields v1.7
  is_custom?: "yes" | "no";
  print_method?: string;
  print_sides?: number;
  logo_count?: number;
}

export type EcommerceEventName =
  | "view_item"
  | "add_to_cart"
  | "begin_checkout"
  | "view_item_list"
  | "select_item"
  | "view_cart";

export interface EcommerceListContext {
  item_list_id: string;
  item_list_name: string;
}

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function pushDataLayer(event: Record<string, unknown>): void {
  if (typeof window === "undefined") return;

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(event);
}

function isValidEcommerceItem(item: EcommerceItem): boolean {
  return (
    Boolean(
      item.item_id &&
      item.item_group_id &&
      item.item_variant &&
      item.item_name &&
      item.item_category &&
      item.item_category2,
    ) &&
    Number.isFinite(item.price) &&
    item.price >= 0 &&
    Number.isSafeInteger(item.quantity) &&
    item.quantity > 0
  );
}

export function pushEcommerceEvent(
  eventName: EcommerceEventName,
  items: EcommerceItem[],
  listContext?: EcommerceListContext,
): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  if (!items.length) {
    return false;
  }

  const isListEvent =
    eventName === "view_item_list" || eventName === "select_item";

  const validItems = items.filter(isValidEcommerceItem);

  // Event list boleh melewati item invalid.
  // Event existing tetap menggunakan validasi
  // sebagaimana implementasi sebelumnya.
  if (
    validItems.length === 0 ||
    (!isListEvent && validItems.length !== items.length)
  ) {
    console.warn(
      `[dataLayer] ${eventName} tidak dikirim: data item belum valid.`,
    );

    return false;
  }

  if (
    isListEvent &&
    (!listContext?.item_list_id?.trim() || !listContext?.item_list_name?.trim())
  ) {
    console.warn(`[dataLayer] ${eventName}: list context belum valid.`);

    return false;
  }

  const value = validItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  const payload = {
    event: eventName,

    ecommerce: {
      currency: "IDR",

      ...(isListEvent
        ? {
            item_list_id: listContext!.item_list_id,
            item_list_name: listContext!.item_list_name,
          }
        : {
            value,
          }),

      items: validItems,
    },
  };

  // Reset ecommerce sebelum event baru.
  pushDataLayer({
    ecommerce: null,
  });

  pushDataLayer(payload);

  return true;
}

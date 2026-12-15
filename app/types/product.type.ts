export interface ProductListTrackingFields {
  sku?: string | null;
  trackingVariantId?: string | null;
  trackingVariantSku?: string | null;
  itemCategoryEn?: string | null;
  itemCategoryName?: string | null;
  trackingPriceIdr?: number | null;
}
export interface Product extends ProductListTrackingFields {
  id: string;
  name: string;
  regularPrice: number;
  bulkPrice: number;
  currencyCode?: string;
  minOrder: number;
  sold: number;
  slug: string;
  image: string;
  secondaryImage?: string | null;
  category: string;
  availability: "in_stock" | "out_of_stock";
  itemCategoryName?: string | null;
  itemNameString?: string | null;
}

export interface FilterState {
  category: string;
  itemCategory?: string;
  itemName?: string;

  minPrice: string;
  maxPrice: string;
  availability: string;
  sort: string;
  attributes: Record<string, string>;
}

export interface FilterOption {
  label: string;
  value: string;
}

// ==========================================
// STRUKTUR HIERARKI KATEGORI
// ==========================================
export interface ItemNameOption extends FilterOption {
  id: string;
}

export interface ItemCategoryOption extends FilterOption {
  id: string;
  itemNames: ItemNameOption[];
}

export interface CategoryOption extends FilterOption {
  id: string;
  name_en?: string | null;
  itemCategories: ItemCategoryOption[];
}
// ==========================================

export interface DynamicFilterOptions {
  categories: CategoryOption[];
  attributes: {
    name: string;
    options: FilterOption[];
  }[];
}

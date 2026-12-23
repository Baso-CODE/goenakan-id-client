export type MediaType = "image" | "video";

export interface MockupArea {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  description?: string;
  physicalWidth?: number;
  physicalHeight?: number;
  unit?: string;
  rotation?: number;
}

export interface MediaItem {
  id: string;
  type: MediaType;
  url: string;
  isFeatured?: boolean | null;
  sortOrder?: number | null;
  mockupAreas?: MockupArea[];
  attributeValueId?: string | null;
  altText?: string | null;
  mockupSideName?: string | null;
  printPositionValueId?: string | null;
  printSideValueId?: string | null;
  isColorCustomizable?: boolean;
  colorMaskUrl?: string | null;
}

export interface AttributeDisplay {
  name: string;
  value: string;
  type?: string;
  parentValueId?: string | null;
  attributeValueId?: string | null;
}

export interface PriceTier {
  label: string;
  subtitle?: string;
  pricePerPcs: number;
  minQty: number;
  maxQty: number | null;
  badge?: string;
  freightMode?: "SEA" | "AIR" | null;
}

export interface ProductVariantDisplay {
  id: string;
  name: string;
  sku: string;
  price: number | null;
  priceAir?: number | null;
  images: MediaItem[];
  attributes: AttributeDisplay[];

  minimumOrderQuantity?: number;
  minimumOrderQuantityAir?: number;
  priceTiers?: PriceTier[];
  priceTiersAir?: PriceTier[];
  stock: number;

  rawWeight: number | null;
  width: number | null;
  height: number | null;
  length: number | null;

  weightString: string;
  dimensionsString: string;

  trackingPriceIdr?: number | null;
}

export interface ProductDetail {
  id: string;
  sku: string;
  category: string;
  name: string;
  basePrice: number;
  basePriceAir?: number | null;
  availableFreightModes?: "SEA" | "AIR" | "BOTH";
  showFreightSelector?: boolean;
  currencyCode?: string;
  sold: number;
  media: MediaItem[];
  variants?: ProductVariantDisplay[];
  minimumOrderQuantity?: number;
  minimumOrderQuantityAir?: number;
  priceTiers: PriceTier[];
  priceTiersAir?: PriceTier[];
  description: string;
  stock: number;

  weight: string;
  dimensions: string;
  accessories: string[];
  whatsappNumber: string;

  materialType?: string | null;
  rawWeight?: number | null;
  width?: number | null;
  height?: number | null;
  length?: number | null;
  isCustom?: boolean;
  isMadeByOrder?: boolean;
  isMultiFace?: boolean;
  mockupFrontImageId?: string | null;
  mockupBackImageId?: string | null;
  attributeValues?: ProductAttributeValueDetail[];
  foreignPriceAdjuster?: number;
  colorMockupTrigger?: string;

  // Metadata GTM / GA4
  categoryId?: string;
  itemCategoryName?: string | null;
  itemCategoryEn?: string | null;
  trackingBasePriceIdr?: number | null;
}

export interface ProductAttributeValueDetail {
  id: string;
  attributeId: string;
  attributeValueId: string;
  priceModifier: number;
  value: string;
  attributeName: string;
  attributeType?: string;
  parentValueId?: string | null;
  weight?: number | null;
  width?: number | null;
  height?: number | null;
  length?: number | null;
}

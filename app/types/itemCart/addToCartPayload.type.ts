export interface AddToCartPayload {
  id: string;
  name: string;
  price: number;
  minimumOrderQuantity?: number;
  image: string;
  variantId?: string | null;

  weight?: string;
  dimensions?: string;

  materialType?: string | null;
  rawWeight?: number | null;
  width?: number | null;
  height?: number | null;
  length?: number | null;
  customization?: any;
  // TAMBAHAN BARU:
  selectedAttributes?: any;
  freightMode?: "SEA" | "AIR";

  notes?: string | null;
}

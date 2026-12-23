"use client";

import { saveCheckoutSelection } from "@/app/lib/cart/checkoutSelection";
import { isCartQuantityValid, isValidQuantity, minimumQuantityMessage, normalizeMinimumOrderQuantity } from "@/app/lib/cart/minimumOrderQuantity";
import { pushEcommerceEvent } from "@/app/lib/tracking/dataLayer";
import { cartToEcommerceItems } from "@/app/lib/tracking/ecommerce";
import { useCartStore } from "@/app/store/useCartStore";
import { formatAttributeLabel } from "@/app/utils/formatAttributeLabel";
import { formatCurrency } from "@/app/utils/formatCurrency";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link, useRouter } from "@/i18n/routing";
import { Loader2, Minus, Plus } from "lucide-react";
import { useSession } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { OrderTracking } from "./orderTracking";

interface CustomizationZone {
  image: string;
  fileName: string;
  label: string;
  logoCount?: number;
}

function getCustomizationDetails(
  customization: any,
): CustomizationZone[] | null {
  if (!customization) return null;
  try {
    const data =
      typeof customization === "string"
        ? JSON.parse(customization)
        : customization;
    if (data && data.zones) {
      return Object.values(data.zones) as CustomizationZone[];
    }
  } catch (e) {
    console.error("Failed to parse customization", e);
  }
  return null;
}

export default function CartPage() {
  const t = useTranslations("Cart");
  const locale = useLocale();
  const isEn = locale === "en";

  const [isCartUpdating, setIsCartUpdating] = useState(false);
  const cartUpdatingRef = useRef(false);
  const { data: session, status } = useSession();

  const token = session?.user?.accessToken;

  const { cartItems, loading, fetchCart, updateQty, removeItem, currencyCode } =
    useCartStore();
  const handleQuantityChange = async (
    id: string | number,
    nextQuantity: number,
  ) => {
    if (cartUpdatingRef.current || useCartStore.getState().loading) {
      return;
    }

    const currentItem = useCartStore
      .getState()
      .cartItems.find((item) => item.id === id);

    if (!currentItem) return;

    if (!Number.isSafeInteger(nextQuantity) || nextQuantity < 1) {
      toast.error(
        isEn
          ? "Please enter a valid quantity."
          : "Masukkan jumlah produk yang valid.",
      );
      return;
    }

    const minimum = normalizeMinimumOrderQuantity(currentItem.minimumOrderQuantity);
    if (minimum === null || !isValidQuantity(nextQuantity, minimum)) {
      toast.error(minimumQuantityMessage(minimum, locale));
      return;
    }
    if (nextQuantity === currentItem.quantity) return;

    const delta = nextQuantity - currentItem.quantity;

    cartUpdatingRef.current = true;
    setIsCartUpdating(true);

    try {
      await updateQty(id, delta, token, locale);
    } finally {
      cartUpdatingRef.current = false;
      setIsCartUpdating(false);
    }
  };

  const handleRemoveItem = async (id: string | number) => {
    if (cartUpdatingRef.current || useCartStore.getState().loading) {
      return;
    }

    cartUpdatingRef.current = true;
    setIsCartUpdating(true);

    try {
      await removeItem(id, token);
    } finally {
      cartUpdatingRef.current = false;
      setIsCartUpdating(false);
    }
  };

  const [activeTab, setActiveTab] = useState("cart");

  const [readyCartKey, setReadyCartKey] = useState<string | null>(null);

  const trackedCartKeyRef = useRef<string | null>(null);

  const cartKey =
    status === "authenticated" ? `user:${session?.user?.id || ""}` : "guest";
  const router = useRouter();

  const [selection, setSelection] = useState<{
    scope: string;
    excludedIds: string[];
  }>({
    scope: "",
    excludedIds: [],
  });

  const excludedIds = selection.scope === cartKey ? selection.excludedIds : [];

  const selectedCartItems = cartItems.filter(
    (item) => !excludedIds.includes(String(item.id)),
  );

  const invalidSelectedItem = selectedCartItems.find((item) => !isCartQuantityValid(item));

  const allSelected =
    cartItems.length > 0 && selectedCartItems.length === cartItems.length;

  const partiallySelected = selectedCartItems.length > 0 && !allSelected;

  const toggleCartItem = (id: string | number, checked: boolean) => {
    const itemId = String(id);

    setSelection((previous) => {
      const currentIds = previous.scope === cartKey ? previous.excludedIds : [];

      return {
        scope: cartKey,
        excludedIds: checked
          ? currentIds.filter((value) => value !== itemId)
          : [...new Set([...currentIds, itemId])],
      };
    });
  };

  const toggleAllCartItems = (checked: boolean) => {
    setSelection({
      scope: cartKey,
      excludedIds: checked ? [] : cartItems.map((item) => String(item.id)),
    });
  };

  // ==========================================
  // FETCH CART
  // ==========================================
  useEffect(() => {
    let cancelled = false;

    setReadyCartKey(null);

    if (status === "loading") return;

    const loadCart = async () => {
      try {
        await fetchCart(token);

        if (!cancelled) {
          setReadyCartKey(cartKey);
        }
      } catch (error) {
        console.error("Failed to load cart:", error);
      }
    };

    void loadCart();

    return () => {
      cancelled = true;
    };
  }, [status, token, cartKey, fetchCart]);

  // ==========================================
  // GA4 VIEW CART TRACKING
  // ==========================================
  useEffect(() => {
    // Reset ketika pengguna meninggalkan tab Cart.
    if (activeTab !== "cart") {
      trackedCartKeyRef.current = null;
      return;
    }

    // Tunggu autentikasi dan fetch cart selesai.
    if (
      status === "loading" ||
      loading ||
      readyCartKey !== cartKey ||
      cartItems.length === 0
    ) {
      return;
    }

    // Jangan kirim event berulang ketika Qty berubah.
    if (trackedCartKeyRef.current === cartKey) {
      return;
    }

    const ecommerceItems = cartToEcommerceItems(cartItems);

    if (!ecommerceItems?.length) {
      return;
    }

    const sent = pushEcommerceEvent("view_cart", ecommerceItems);

    if (sent) {
      trackedCartKeyRef.current = cartKey;
    }
  }, [activeTab, status, loading, readyCartKey, cartKey, cartItems]);

  const totalPrice = selectedCartItems.reduce(
    (acc, item) => acc + item.price * item.quantity,
    0,
  );

  const totalItems = selectedCartItems.reduce(
    (acc, item) => acc + item.quantity,
    0,
  );

  const handleCheckout = () => {
    if (
      cartUpdatingRef.current ||
      useCartStore.getState().loading ||
      status === "loading" ||
      readyCartKey !== cartKey ||
      selectedCartItems.length === 0
    ) {
      return;
    }

    if (invalidSelectedItem) {
      toast.error(minimumQuantityMessage(
        normalizeMinimumOrderQuantity(invalidSelectedItem.minimumOrderQuantity), locale,
      ));
      return;
    }
    if (status === "authenticated" && (!session?.user?.id || !token)) {
      return;
    }

    try {
      saveCheckoutSelection(
        cartKey,
        selectedCartItems.map((item) => item.id),
      );

      router.push("/checkout");
    } catch {
      toast.error(
        isEn ? "Unable to prepare checkout." : "Gagal menyiapkan checkout.",
      );
    }
  };
  return (
    <div className="min-h-screen bg-stone-50 pt-4">
      <div className="container">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-transparent border-b border-stone-200 rounded-none w-full justify-start h-auto p-0 mb-8 gap-0">
            <TabsTrigger
              value="cart"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-stone-900 data-[state=active]:bg-transparent data-[state=active]:shadow-none pb-3 mr-6 text-sm text-stone-400 data-[state=active]:text-stone-900 data-[state=active]:font-semibold px-0">
              {t("tabs.myCart")}
              {cartItems.length > 0 && (
                <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-stone-800 text-white text-[10px] font-bold">
                  {cartItems.length}
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="tracking"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-stone-900 data-[state=active]:bg-transparent data-[state=active]:shadow-none pb-3 mr-6 text-sm text-stone-400 data-[state=active]:text-stone-900 data-[state=active]:font-semibold px-0">
              {t("tabs.orderTracking")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="cart" className="mt-0">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 gap-2">
                <Loader2 className="h-6 w-6 animate-spin text-stone-400" />
                <p className="text-stone-400 text-sm italic tracking-widest">
                  {t("status.loading")}
                </p>
              </div>
            ) : cartItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center gap-3">
                <p className="text-stone-400 text-sm">{t("status.empty")}</p>
                <Button variant="link" asChild className="text-stone-600 p-0">
                  <Link href="/products">{t("status.continueShopping")}</Link>
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id="select-all-cart"
                      checked={
                        allSelected
                          ? true
                          : partiallySelected
                            ? "indeterminate"
                            : false
                      }
                      disabled={isCartUpdating || loading}
                      onCheckedChange={(checked) =>
                        toggleAllCartItems(checked === true)
                      }
                    />

                    <label
                      htmlFor="select-all-cart"
                      className="text-sm font-semibold text-stone-700 cursor-pointer">
                      {isEn ? "Select All" : "Pilih Semua"}
                    </label>
                  </div>

                  <span className="text-xs text-stone-500">
                    {selectedCartItems.length}/{cartItems.length}{" "}
                    {isEn ? "selected" : "dipilih"}
                  </span>
                </div>
                <div className="flex flex-col">
                  {cartItems.map((item, i) => {
                    const customData =
                      typeof item.customization === "string"
                        ? JSON.parse(item.customization)
                        : item.customization;

                    return (
                      <div key={item.id}>
                        <div className="flex gap-3 sm:gap-5 py-6">
                          <div className="flex items-start pt-2 shrink-0">
                            <Checkbox
                              checked={!excludedIds.includes(String(item.id))}
                              disabled={isCartUpdating || loading}
                              aria-label={
                                isEn
                                  ? `Select ${item.name}`
                                  : `Pilih ${item.name}`
                              }
                              onCheckedChange={(checked) =>
                                toggleCartItem(item.id, checked === true)
                              }
                            />
                          </div>
                          <div className="relative w-28 h-28 shrink-0 bg-stone-100 rounded-sm overflow-hidden border border-stone-200">
                            <Image
                              src={item.image}
                              alt={item.name}
                              fill
                              className="object-cover p-1"
                              sizes="112px"
                            />
                          </div>

                          <div className="flex flex-col justify-between flex-1 min-w-0">
                            <div>
                              <p className="text-sm font-semibold text-stone-800">
                                {item.name}
                              </p>

                              <div className="mt-1.5 flex flex-col gap-0.5 text-[11px] text-stone-500">
                                {item.materialType && (
                                  <p>
                                    <span className="font-medium text-stone-600">
                                      {t("table.material")}:
                                    </span>{" "}
                                    {item.materialType}
                                  </p>
                                )}
                                {item.dimensions && (
                                  <p>
                                    <span className="font-medium text-stone-600">
                                      {t("table.dimensions")}:
                                    </span>{" "}
                                    {item.dimensions}
                                  </p>
                                )}
                                {item.weight && (
                                  <p>
                                    <span className="font-medium text-stone-600">
                                      {t("table.weight")}:
                                    </span>{" "}
                                    {item.weight}
                                  </p>
                                )}

                                {customData?.freightMode && (
                                  <p>
                                    <span className="font-medium text-stone-600">
                                      {t("table.shippingMethod")}:
                                    </span>{" "}
                                    <span className="font-semibold text-stone-700">
                                      {customData.freightMode === "AIR"
                                        ? t("table.airFreight")
                                        : t("table.seaFreight")}
                                    </span>
                                  </p>
                                )}

                                {/* Product attributes */}
                                {customData?.resolvedAttributes?.map(
                                  (
                                    attr: {
                                      name: string;
                                      modifier: number;
                                    },
                                    idx: number,
                                  ) => (
                                    <p key={idx} className="wrap-break-words">
                                      <span className="font-medium text-stone-600">
                                        {isEn ? "Option" : "Pilihan"}:
                                      </span>{" "}
                                      {formatAttributeLabel(attr.name)}
                                      {attr.modifier > 0 && (
                                        <span className="text-emerald-600 ml-1">
                                          (+
                                          {formatCurrency(
                                            attr.modifier,
                                            currencyCode,
                                          )}
                                          )
                                        </span>
                                      )}
                                    </p>
                                  ),
                                )}
                              </div>

                              {/* Gunakan formatCurrency dinamis */}
                              <p className="text-sm font-bold text-stone-800 mt-3">
                                {formatCurrency(item.price, currencyCode)}
                              </p>

                              {getCustomizationDetails(item.customization) && (
                                <div className="mt-3 p-2.5 bg-stone-100 rounded-sm border border-stone-200 self-start max-w-sm">
                                  <p className="text-[9px] font-bold text-stone-600 uppercase tracking-widest mb-1.5">
                                    {isEn ? "Custom Logo" : "Logo Kustom"}:
                                  </p>
                                  <div className="flex flex-col gap-1.5">
                                    {getCustomizationDetails(
                                      item.customization,
                                    )!.map((zone, idx) => (
                                      <div
                                        key={idx}
                                        className="flex items-center gap-2 text-[10px] text-stone-600">
                                        <div className="relative w-6 h-6 bg-white border border-stone-300 rounded-sm overflow-hidden shrink-0 flex items-center justify-center">
                                          <Image
                                            src={zone.image}
                                            alt={zone.label}
                                            width={100}
                                            height={100}
                                            className="w-full h-full object-contain"
                                          />
                                        </div>
                                        <div className="min-w-0">
                                          <span className="font-semibold text-stone-800 block leading-tight">
                                            {zone.label}{" "}
                                            {zone.logoCount &&
                                            zone.logoCount > 1
                                              ? `(x${zone.logoCount})`
                                              : ""}
                                          </span>
                                          <span className="text-stone-400 text-[9px] truncate block max-w-37.5">
                                            {zone.fileName}
                                          </span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-end justify-between shrink-0">
                            <div className="flex flex-col items-end gap-2">
                              <p className="text-xs text-stone-500 font-medium uppercase tracking-wider">
                                {t("table.qty")}
                              </p>
                              <div className="flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="w-6 h-6 rounded-sm border-stone-300"
                                  disabled={
                                    item.quantity <= (normalizeMinimumOrderQuantity(item.minimumOrderQuantity) ?? Infinity) ||
                                    isCartUpdating ||
                                    loading
                                  }
                                  aria-label={
                                    isEn
                                      ? "Decrease quantity"
                                      : "Kurangi jumlah"
                                  }
                                  onClick={() =>
                                    void handleQuantityChange(
                                      item.id,
                                      item.quantity - 1,
                                    )
                                  }>
                                  <Minus className="w-3 h-3" />
                                </Button>

                                <input
                                  key={`${item.id}-${item.quantity}`}
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  defaultValue={item.quantity}
                                  disabled={isCartUpdating || loading}
                                  autoComplete="off"
                                  aria-label={
                                    isEn
                                      ? `Quantity for ${item.name}`
                                      : `Jumlah ${item.name}`
                                  }
                                  className="h-7 w-14 sm:w-16 rounded-sm border border-stone-300 bg-white text-center text-sm font-medium text-stone-800 outline-none transition-colors focus:border-stone-600 focus:ring-1 focus:ring-stone-400 disabled:opacity-50"
                                  onFocus={(e) => e.currentTarget.select()}
                                  onBlur={(e) => {
                                    const input = e.currentTarget;
                                    const rawValue = input.value.trim();

                                    const currentQuantity =
                                      useCartStore
                                        .getState()
                                        .cartItems.find(
                                          (cartItem) => cartItem.id === item.id,
                                        )?.quantity ?? item.quantity;

                                    if (
                                      !/^\d+$/.test(rawValue) ||
                                      !Number.isSafeInteger(Number(rawValue)) ||
                                      Number(rawValue) < 1
                                    ) {
                                      input.value = String(currentQuantity);

                                      toast.error(
                                        isEn
                                          ? "Please enter a valid quantity."
                                          : "Masukkan jumlah produk yang valid.",
                                      );
                                      return;
                                    }

                                    const nextQuantity = Number(rawValue);

                                    input.value = String(currentQuantity);

                                    void handleQuantityChange(
                                      item.id,
                                      nextQuantity,
                                    );
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      e.currentTarget.blur();
                                    }

                                    if (e.key === "Escape") {
                                      e.currentTarget.value = String(
                                        item.quantity,
                                      );
                                      e.currentTarget.blur();
                                    }
                                  }}
                                />

                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="w-6 h-6 rounded-sm border-stone-300"
                                  disabled={isCartUpdating || loading || normalizeMinimumOrderQuantity(item.minimumOrderQuantity) === null}
                                  aria-label={
                                    isEn ? "Increase quantity" : "Tambah jumlah"
                                  }
                                  onClick={() =>
                                    void handleQuantityChange(
                                      item.id,
                                      Math.max(item.quantity + 1, normalizeMinimumOrderQuantity(item.minimumOrderQuantity) ?? 1),
                                    )
                                  }>
                                  <Plus className="w-3 h-3" />
                                </Button>
                              </div>

                              <p className={`text-[11px] text-right ${isCartQuantityValid(item) ? "text-stone-500" : "text-red-600 font-medium"}`}>
                                {minimumQuantityMessage(normalizeMinimumOrderQuantity(item.minimumOrderQuantity), locale)}
                              </p>
                              {!isCartQuantityValid(item) && normalizeMinimumOrderQuantity(item.minimumOrderQuantity) !== null && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={isCartUpdating || loading}
                                  onClick={() => void handleQuantityChange(item.id, normalizeMinimumOrderQuantity(item.minimumOrderQuantity)!)}
                                >
                                  {isEn ? "Set to minimum" : "Atur ke minimum"}
                                </Button>
                              )}

                              {isCartUpdating && (
                                <p
                                  role="status"
                                  className="text-[10px] text-stone-400 flex items-center gap-1">
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                  {isEn ? "Updating..." : "Memperbarui..."}
                                </p>
                              )}
                            </div>

                            <Button
                              type="button"
                              variant="link"
                              disabled={isCartUpdating || loading}
                              onClick={() => void handleRemoveItem(item.id)}
                              className="text-[11px] text-stone-500 p-0 h-auto hover:text-red-600 uppercase tracking-wider transition-colors">
                              {t("table.remove")}
                            </Button>
                          </div>
                        </div>

                        {i < cartItems.length - 1 && (
                          <Separator className="bg-stone-200" />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-col items-end mt-4 gap-4 bg-stone-100/50 p-6 rounded-sm border border-stone-200">
                  <div className="flex justify-between w-full max-w-sm items-center">
                    <p className="text-xs text-stone-500 uppercase tracking-widest">
                      {t("summary.subtotal", { count: totalItems })}
                    </p>
                    {/* Gunakan formatCurrency dinamis untuk subtotal */}
                    <p className="text-xl font-bold text-stone-900">
                      {formatCurrency(totalPrice, currencyCode)}
                    </p>
                  </div>
                  <p className="text-[10px] text-stone-400 w-full max-w-sm text-right">
                    {t("summary.taxNote")}
                  </p>
                  {invalidSelectedItem && (
                    <p role="alert" className="text-xs text-red-600 text-right max-w-sm">
                      {isEn ? "Adjust the selected product quantity before checkout." : "Sesuaikan jumlah produk terpilih sebelum checkout."}
                      {" "}{invalidSelectedItem.name}: {minimumQuantityMessage(normalizeMinimumOrderQuantity(invalidSelectedItem.minimumOrderQuantity), locale)}
                    </p>
                  )}
                  <Button
                    type="button"
                    disabled={
                      isCartUpdating ||
                      loading ||
                      status === "loading" ||
                      readyCartKey !== cartKey ||
                      selectedCartItems.length === 0 ||
                      !!invalidSelectedItem
                    }
                    onClick={handleCheckout}
                    className="w-full max-w-sm bg-[#463b34] hover:bg-stone-700 text-white text-xs font-bold tracking-widest uppercase rounded-sm py-6 mt-2 disabled:opacity-50">
                    {isCartUpdating ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />

                        {isEn ? "Updating cart..." : "Memperbarui keranjang..."}
                      </>
                    ) : (
                      `${t("summary.checkout")} (${selectedCartItems.length})`
                    )}
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="tracking" className="mt-0">
            <OrderTracking />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

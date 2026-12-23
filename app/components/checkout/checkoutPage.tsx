/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import {
  getGuestOrderHeaders,
  saveGuestOrderToken,
} from "@/app/lib/guestOrderAccess";
import { pushEcommerceEvent } from "@/app/lib/tracking/dataLayer";
import { cartToEcommerceItems } from "@/app/lib/tracking/ecommerce";
import { getAttribution } from "@/app/lib/tracking/getAttribution";
import {
  readCheckoutCart,
  removeOrderedCartItems,
} from "@/app/store/useCartStore";

import {
  clearCheckoutSelection,
  readCheckoutSelection,
} from "@/app/lib/cart/checkoutSelection";

import { isSameCartConfiguration } from "@/app/lib/cart/cartItemIdentity";
import { canonicalCountry, SHIPPING_ADDRESS_ERROR_PREFIX, shippingAddressIssueMessage, validateCheckoutAddress } from "@/app/lib/address/shippingAddress";
import { useShippingRegions } from "@/app/lib/address/useShippingRegions";
import { isCartQuantityValid, minimumQuantityMessage, normalizeMinimumOrderQuantity } from "@/app/lib/cart/minimumOrderQuantity";
import type { CartItemUI } from "@/app/types/itemCart/cartItemUI.type";
import { apiUrl } from "@/app/utils/ApiUrl";
import { formatCurrency } from "@/app/utils/formatCurrency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Link, useRouter } from "@/i18n/routing";
import { countries } from "@/lib/countries";
import { cn } from "@/lib/utils";
import {
  Check,
  ChevronsUpDown,
  Loader2,
  Lock,
  MapPin,
  ShieldCheck,
  X,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useLocale } from "next-intl";
import Image from "next/image";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AddressManager } from "../profile/addressManager";

interface CustomerAddress {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  country: string;
  province: string;
  city: string;
  district: string;
  subDistrict: string;
  postalCode: string;
  fullAddress: string;
  isDefault: boolean;
}


// Komponen ComboBox internal untuk pemilihan wilayah
function RegionCombobox({
  label,
  value,
  list,
  placeholder,
  disabled,
  loading,
  onChange,
}: {
  label: string;
  value: string;
  list: any[];
  placeholder: string;
  disabled: boolean;
  loading?: boolean;
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col gap-1">
      <Label className="text-xs text-stone-500">{label}</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled || loading}
            className={cn(
              "w-full justify-between h-10 font-normal rounded-none border-stone-300 text-sm bg-white",
              !value && "text-stone-400",
            )}>
            <span className="truncate">
              {loading ? "Loading..." : value || placeholder}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] p-0"
          align="start">
          <Command>
            <CommandInput placeholder="Cari..." className="text-sm" />
            <CommandList className="max-h-[240px] overflow-y-auto overscroll-contain touch-pan-y">
              {loading ? (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  Loading data...
                </div>
              ) : (
                <CommandEmpty>Tidak ditemukan</CommandEmpty>
              )}
              <CommandGroup>
                {Array.isArray(list) &&
                  list.map((item, idx) => (
                    <CommandItem
                      key={item.code || idx}
                      value={item.name}
                      onSelect={() => {
                        onChange(item.name);
                        setOpen(false);
                      }}>
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          value === item.name ? "opacity-100" : "opacity-0",
                        )}
                      />
                      {item.name}
                    </CommandItem>
                  ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

interface CustomizationZone {
  image: string;
  fileName: string;
  label: string;
  logoCount?: number;
}

function getCustomizationDetails(
  customization: unknown,
): CustomizationZone[] | null {
  if (!customization) return null;

  try {
    const data =
      typeof customization === "string"
        ? JSON.parse(customization)
        : customization;

    if (!data || typeof data !== "object" || !("zones" in data)) {
      return null;
    }

    const zones = data.zones;

    if (!zones || typeof zones !== "object" || Array.isArray(zones)) {
      return null;
    }

    return Object.values(zones).filter((zone): zone is CustomizationZone => {
      if (!zone || typeof zone !== "object") return false;

      return (
        "image" in zone &&
        typeof zone.image === "string" &&
        "label" in zone &&
        typeof zone.label === "string" &&
        "fileName" in zone &&
        typeof zone.fileName === "string"
      );
    });
  } catch (error) {
    console.error("Failed to parse customization:", error);
    return null;
  }
}

interface CheckoutState {
  scope: string;
  status: "loading" | "ready" | "error";
  items: CartItemUI[];
  currencyCode: string;
}

const EMPTY_CHECKOUT_ITEMS: CartItemUI[] = [];
export default function CheckoutPage() {
  const router = useRouter();
  const locale = useLocale();
  const { data: session, status: sessionStatus } = useSession();

  const token = session?.user?.accessToken;

  const checkoutScope =
    sessionStatus === "loading"
      ? null
      : sessionStatus === "authenticated"
        ? session?.user?.id && token
          ? `user:${session.user.id}`
          : null
        : "guest";

  const [checkoutState, setCheckoutState] = useState<CheckoutState>({
    scope: "",
    status: "loading",
    items: [],
    currencyCode: "IDR",
  });

  const checkoutReady =
    checkoutScope !== null &&
    checkoutState.scope === checkoutScope &&
    checkoutState.status === "ready";

  const cartItems = checkoutReady ? checkoutState.items : EMPTY_CHECKOUT_ITEMS;

  const currencyCode = checkoutReady ? checkoutState.currencyCode : "IDR";
  const invalidCheckoutItem = cartItems.find((item) => !isCartQuantityValid(item));

  useEffect(() => {
    if (!checkoutScope) return;

    let cancelled = false;

    const loadSelectedItems = async () => {
      setCheckoutState({
        scope: checkoutScope,
        status: "loading",
        items: [],
        currencyCode: "IDR",
      });

      try {
        const ids = readCheckoutSelection(checkoutScope);

        if (!ids?.length) {
          throw new Error("No selected checkout items.");
        }

        const freshCart = await readCheckoutCart(token);

        const items = freshCart.items.filter((item) =>
          ids.includes(String(item.id)),
        );

        if (items.length !== ids.length || items.length === 0) {
          throw new Error("Selected cart items changed.");
        }

        if (!cancelled) {
          setCheckoutState({
            scope: checkoutScope,
            status: "ready",
            items,
            currencyCode: freshCart.currencyCode,
          });
        }
      } catch (error) {
        console.error("Checkout preparation error:", error);

        if (!cancelled) {
          setCheckoutState({
            scope: checkoutScope,
            status: "error",
            items: [],
            currencyCode: "IDR",
          });
        }
      }
    };

    void loadSelectedItems();

    return () => {
      cancelled = true;
    };
  }, [checkoutScope, token]);

  // ==========================================
  // GTM - BEGIN CHECKOUT
  // ==========================================

  useEffect(() => {
    // Jangan kirim jika keranjang kosong.
    if (!cartItems.length || cartItems.some((item) => !isCartQuantityValid(item))) return;

    // Kontrak GA4 tetap IDR: cartToEcommerceItems memakai
    // trackingPriceIdr yang disediakan backend untuk semua negara.

    const items = cartToEcommerceItems(cartItems);

    // Jangan kirim event dengan data item yang belum lengkap.
    if (!items?.length) return;

    // Urutkan agar perubahan urutan cart tidak dianggap
    // sebagai checkout baru.
    const fingerprint = JSON.stringify(
      [...items]
        .sort((a, b) =>
          `${a.item_id}:${a.item_variant}`.localeCompare(
            `${b.item_id}:${b.item_variant}`,
          ),
        )
        .map((item) => ({
          id: item.item_id,
          variant: item.item_variant,
          price: item.price,
          quantity: item.quantity,
        })),
    );

    const storageKey = `gk_begin_checkout:${fingerprint}`;

    // Mencegah duplikasi ketika refresh atau React StrictMode.
    if (sessionStorage.getItem(storageKey) === "sent") {
      return;
    }

    const sent = pushEcommerceEvent("begin_checkout", items);

    if (sent) {
      sessionStorage.setItem(storageKey, "sent");
    }
  }, [cartItems, currencyCode]);

  const [addNote, setAddNote] = useState(false);
  const [note, setNote] = useState("");
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

  const [userAddresses, setUserAddresses] = useState<CustomerAddress[]>([]);

  const [showAddressModal, setShowAddressModal] = useState(false);

  const [showAddAddressDialog, setShowAddAddressDialog] = useState(false);
  const [addressToEdit, setAddressToEdit] = useState<CustomerAddress | null>(null);

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null,
  );

  // Form State mencakup subDistrict (Kelurahan)
  const [form, setForm] = useState({
    email: session?.user?.email || "",
    fullName: "",
    phone: "",
    country: "Indonesia",
    province: "",
    city: "",
    district: "",
    subDistrict: "",
    postalCode: "",
    address: "",
    label: "",
  });

  const [openCountry, setOpenCountry] = useState(false);
  const {
    isIndonesia, provinces, cities, districts, subDistricts, globalStates, globalCities,
    loadingRegion, regionError, retryRegions,
  } = useShippingRegions(form);
  const shippingValidation = validateCheckoutAddress(form);

  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  const total = subtotal;
  const totalQty = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const [isProcessing, setIsProcessing] = useState(false);
  const placingOrderRef = useRef(false);
  const applyAddressToForm = (addr: CustomerAddress) => {
    setSelectedAddressId(addr.id);

    setForm((prev) => ({
      ...prev,
      fullName: addr.recipient,
      phone: addr.phone,
      country: canonicalCountry(addr.country) || addr.country || "",
      province: addr.province || "",
      city: addr.city || "",
      district: addr.district || "",
      subDistrict: addr.subDistrict || "",
      postalCode: addr.postalCode || "",
      address: addr.fullAddress,
      label: addr.label,
    }));
  };

  const handleAddressCreated = (address: CustomerAddress) => {
    setUserAddresses((previous) => {
      const remaining = previous
        .filter((item) => item.id !== address.id)
        .map((item) =>
          address.isDefault ? { ...item, isDefault: false } : item,
        );

      return [address, ...remaining].sort(
        (a, b) => Number(b.isDefault) - Number(a.isDefault),
      );
    });

    applyAddressToForm(address);

    setShowAddAddressDialog(false);
    setAddressToEdit(null);
    setShowAddressModal(false);
  };

  const handlePlaceOrder = async () => {
    if (
      placingOrderRef.current ||
      !checkoutReady ||
      !checkoutScope ||
      cartItems.length === 0 ||
      isLoadingProfile
    ) {
      return;
    }

    if (invalidCheckoutItem) {
      toast.error(minimumQuantityMessage(normalizeMinimumOrderQuantity(invalidCheckoutItem.minimumOrderQuantity), locale));
      router.push("/cart");
      return;
    }
    const validatedAddress = validateCheckoutAddress(form);
    if (validatedAddress.issues.length > 0) {
      toast.error(shippingAddressIssueMessage(validatedAddress.issues, locale));
      return;
    }

    placingOrderRef.current = true;
    setIsProcessing(true);

    let createdOrderId: string | null = null;
    let orderRequestStarted = false;

    try {
      const attribution = await getAttribution();

      const freshCart = await readCheckoutCart(token);

      const ids = readCheckoutSelection(checkoutScope);

      if (!ids?.length) {
        throw new Error(
          locale === "en"
            ? "Please select your products again."
            : "Silakan pilih kembali produk Anda.",
        );
      }

      const orderedItems = freshCart.items.filter((item) =>
        ids.includes(String(item.id)),
      );

      const invalidFreshItem = orderedItems.find((item) => !isCartQuantityValid(item));
      if (invalidFreshItem) {
        toast.error(minimumQuantityMessage(normalizeMinimumOrderQuantity(invalidFreshItem.minimumOrderQuantity), locale));
        router.push("/cart");
        return;
      }

      const cartChanged =
        orderedItems.length !== ids.length ||
        orderedItems.length !== cartItems.length ||
        freshCart.currencyCode !== currencyCode ||
        orderedItems.some((item) => {
          const previous = cartItems.find(
            (entry) => String(entry.id) === String(item.id),
          );

          return (
            !previous ||
            previous.quantity !== item.quantity ||
            previous.minimumOrderQuantity !== item.minimumOrderQuantity ||
            previous.price !== item.price ||
            !isSameCartConfiguration(previous, item)
          );
        });

      if (cartChanged || orderedItems.length === 0) {
        toast.error(
          locale === "en"
            ? "Your cart has changed. Please review it again."
            : "Keranjang Anda berubah. Silakan periksa kembali.",
        );

        router.push("/cart");
        return;
      }

      const orderSubtotal = orderedItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      );

      orderRequestStarted = true;

      const createOrderRes = await fetch(`${apiUrl}/web-orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          form: {
            ...form,
            fullName: validatedAddress.values.recipient,
            phone: validatedAddress.values.phone,
            country: validatedAddress.values.country,
            province: validatedAddress.values.province,
            city: validatedAddress.values.city,
            district: validatedAddress.values.district,
            subDistrict: validatedAddress.values.subDistrict,
            postalCode: validatedAddress.values.postalCode,
            address: validatedAddress.values.fullAddress,
            email: validatedAddress.values.email,
          },
          items: orderedItems.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            customization: item.customization,
            selectedAttributes: item.selectedAttributes || null,
            notes: item.notes ?? null,
          })),
          note,
          subtotal: orderSubtotal,
          shippingCost: 0,
          totalAmount: orderSubtotal,
          attribution: {
            ...(attribution ?? {}),
            event_source_url: `${window.location.origin}${window.location.pathname}`,
          },
        }),
      });

      const orderData = await createOrderRes.json();

      if (!createOrderRes.ok || !orderData.success || !orderData.data?.id) {
        // A known address rejection occurs before order persistence, unlike an ambiguous network error.
        if (createOrderRes.status === 400 && typeof orderData.message === "string" &&
            orderData.message.startsWith(SHIPPING_ADDRESS_ERROR_PREFIX)) {
          orderRequestStarted = false;
        }
        throw new Error(
          orderData.message ||
            (locale === "en"
              ? "Failed to create order."
              : "Gagal membuat pesanan."),
        );
      }

      const newOrderId = String(orderData.data.id);

      createdOrderId = newOrderId;

      // Pertahankan guest order access existing.
      if (!token) {
        const guestToken = orderData.data.guestAccessToken;

        if (!guestToken) {
          throw new Error(
            locale === "en"
              ? "Guest access token is missing."
              : "Guest access token tidak tersedia.",
          );
        }

        saveGuestOrderToken(newOrderId, guestToken);
      }

      // Pesanan sudah dibuat oleh backend.
      // Hapus hanya produk yang masuk pesanan tersebut.
      try {
        const failedIds = await removeOrderedCartItems(
          orderedItems,
          freshCart,
          token,
        );

        if (failedIds.length > 0) {
          toast.warning(
            locale === "en"
              ? "Order created, but some cart items need to be reviewed."
              : "Pesanan dibuat, tetapi beberapa item keranjang perlu diperiksa.",
          );
        }
      } catch (cleanupError) {
        console.error("Order cart cleanup failed:", cleanupError);

        toast.warning(
          locale === "en"
            ? "Order created. Please review your remaining cart."
            : "Pesanan dibuat. Silakan periksa sisa keranjang Anda.",
        );
      }

      clearCheckoutSelection();

      const payRes = await fetch(`${apiUrl}/web-orders/${newOrderId}/pay`, {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...getGuestOrderHeaders(newOrderId),
        },
      });

      const payData = await payRes.json();

      if (!payRes.ok || !payData.success) {
        throw new Error(
          locale === "en"
            ? "Failed to prepare payment."
            : "Gagal menyiapkan pembayaran.",
        );
      }

      const snapTokenFromApi = payData.data?.token;
      const redirectUrl = payData.data?.redirect_url;

      let redirected = false;

      const redirectToOrder = (paymentStatus: "success" | "pending") => {
        if (redirected) return;

        redirected = true;

        router.push(`/order-status?id=${newOrderId}&status=${paymentStatus}`);
      };

      if (snapTokenFromApi && window.snap?.pay) {
        window.snap.pay(snapTokenFromApi, {
          onSuccess: function () {
            toast.success(
              locale === "en"
                ? "Payment received. Verifying your order."
                : "Pembayaran diterima. Sedang memverifikasi pesanan.",
            );

            redirectToOrder("success");
          },

          onPending: function () {
            toast.info(
              locale === "en"
                ? "Waiting for your payment."
                : "Menunggu pembayaran Anda.",
            );

            redirectToOrder("pending");
          },

          onError: function () {
            toast.error(
              locale === "en"
                ? "Payment failed. Please retry from your order page."
                : "Pembayaran gagal. Silakan coba kembali dari halaman pesanan.",
            );

            redirectToOrder("pending");
          },

          onClose: function () {
            toast.warning(
              locale === "en"
                ? "Your payment is not completed."
                : "Anda belum menyelesaikan pembayaran.",
            );

            redirectToOrder("pending");
          },
        });
      } else if (redirectUrl) {
        window.location.assign(redirectUrl);
      } else {
        throw new Error(
          locale === "en"
            ? "Payment session is unavailable."
            : "Sesi pembayaran tidak tersedia.",
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      toast.error(message);

      if (createdOrderId) {
        router.push(`/order-status?id=${createdOrderId}&status=pending`);
      } else if (orderRequestStarted) {
        toast.warning(
          locale === "en"
            ? "Order creation could not be confirmed. Check your orders before trying again."
            : "Pembuatan pesanan belum dapat dikonfirmasi. Periksa pesanan Anda sebelum mencoba kembali.",
        );
      }
    } finally {
      // Jangan membuka kembali tombol ketika order mungkin
      // sudah dibuat atau popup pembayaran sedang aktif.
      if (!orderRequestStarted) {
        placingOrderRef.current = false;
        setIsProcessing(false);
      }
    }
  };

  useEffect(() => {
    const loadProfileAddress = async () => {
      if (!token) return;
      setIsLoadingProfile(true);
      try {
        const res = await fetch(`${apiUrl}/customer-profile/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();

        if (json.success && json.data) {
          const profile = json.data;
          const addresses = profile.addresses || [];
          setUserAddresses(addresses);

          const defaultAddr =
            addresses.find((a: CustomerAddress) => a.isDefault) || addresses[0];
          if (defaultAddr) applyAddressToForm(defaultAddr);

          setForm((prev) => ({
            ...prev,
            email: profile.user?.email || prev.email,
          }));
        }
      } catch (error) {
        console.error("Gagal memuat profil", error);
      } finally {
        setIsLoadingProfile(false);
      }
    };

    loadProfileAddress();
  }, [token]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev, [name]: value,
      ...(name === "province" && value !== prev.province ? { city: "", district: "", subDistrict: "", postalCode: "" } : {}),
      ...(name === "city" && value !== prev.city ? { district: "", subDistrict: "", postalCode: "" } : {}),
      ...(name === "district" && value !== prev.district ? { subDistrict: "", postalCode: "" } : {}),
    }));
  };
  if (
    sessionStatus === "loading" ||
    (checkoutScope !== null &&
      (checkoutState.scope !== checkoutScope ||
        checkoutState.status === "loading"))
  ) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-stone-500" />

        <p className="text-sm text-stone-500">
          {locale === "en" ? "Preparing checkout..." : "Menyiapkan checkout..."}
        </p>
      </div>
    );
  }
  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 gap-4">
        <p className="text-stone-500 uppercase tracking-widest text-sm">
          {locale === "en"
            ? "Please return to your cart and select the products you want to purchase."
            : "Silakan kembali ke keranjang dan pilih produk yang ingin dibeli."}{" "}
        </p>
        <Button asChild className="bg-[#463b34] rounded-none">
          <Link href="/products">Kembali Belanja</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <Script
        src="https://app.sandbox.midtrans.com/snap/snap.js"
        data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY}
        strategy="lazyOnload"
      />

      <div className="min-h-screen bg-stone-50 pt-24 pb-16">
        <div className="container ">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_350px] gap-8 items-start">
            {/* ── Left Side ── */}
            <div className="flex flex-col gap-8">
              <div className="flex flex-col gap-4 relative">
                {isLoadingProfile && (
                  <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-md">
                    <Loader2 className="w-6 h-6 animate-spin text-stone-500" />
                  </div>
                )}

                <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                  <h2 className="text-sm font-bold uppercase tracking-widest text-stone-800 flex items-center gap-2">
                    <MapPin className="w-4 h-4" /> Shipping Address
                  </h2>
                  {token && (
                    <Button
                      type="button"
                      variant="link"
                      disabled={isProcessing || isLoadingProfile}
                      onClick={() => {
                        if (userAddresses.length > 0) {
                          setShowAddressModal(true);
                        } else {
                          setAddressToEdit(null);
                          setShowAddAddressDialog(true);
                        }
                      }}
                      className="text-xs text-blue-600 p-0 h-auto font-bold uppercase tracking-tighter">
                      {userAddresses.length > 0
                        ? locale === "en"
                          ? "Change Address"
                          : "Ubah Alamat"
                        : locale === "en"
                          ? "+ Add New Address"
                          : "+ Tambah Alamat Baru"}
                    </Button>
                  )}
                </div>

                {/* Email Section */}
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-bold text-stone-400 ml-1">
                    {locale === "en" ? "Contact Email (optional)" : "Email Kontak (opsional)"}
                  </Label>
                  <Input
                    name="email"
                    type="email"
                    placeholder="Order detail will be sent to this email"
                    value={form.email}
                    onChange={handleChange}
                    className="rounded-none border-stone-300 bg-white"
                  />
                </div>

                {/* Address Selection Card / Manual Form dengan API Wilayah */}
                {token && userAddresses.length > 0 ? (
                  <div className="p-4 border border-stone-200 bg-white shadow-sm space-y-2">
                    <Badge
                      variant="outline"
                      className="text-[9px] uppercase rounded-none border-stone-300 text-stone-500 font-bold">
                      {form.label || "Address"}
                    </Badge>
                    <div className="flex flex-col gap-0.5">
                      <p className="text-sm font-bold text-stone-800">
                        {form.fullName}
                      </p>
                      <p className="text-xs text-stone-500">{form.phone}</p>
                      <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                        {form.address}
                      </p>
                      <p className="text-xs text-stone-400 font-medium uppercase">
                        {form.subDistrict ? `${form.subDistrict}, ` : ""}
                        {form.district ? `${form.district}, ` : ""}
                        {form.city}, {form.province} {form.postalCode}
                      </p>
                      <p className="text-xs text-stone-500">{form.country}</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isProcessing || isLoadingProfile || !selectedAddressId}
                        onClick={() => {
                          const selectedAddress = userAddresses.find((item) => item.id === selectedAddressId);
                          if (selectedAddress) {
                            setAddressToEdit(selectedAddress);
                            setShowAddAddressDialog(true);
                          }
                        }}
                        className="self-start mt-2 rounded-none"
                      >
                        {locale === "en" ? "Edit / complete address" : "Edit / lengkapi alamat"}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      name="fullName"
                      aria-label={locale === "en" ? "Recipient name" : "Nama penerima"}
                      aria-required
                      placeholder={locale === "en" ? "Recipient Name *" : "Nama Penerima *"}
                      value={form.fullName}
                      onChange={handleChange}
                      className="rounded-none border-stone-300 bg-white"
                    />
                    <Input
                      name="phone"
                      type="tel"
                      aria-label={locale === "en" ? "Phone number" : "Nomor telepon"}
                      aria-required
                      placeholder={locale === "en" ? "Phone Number *" : "Nomor Telepon *"}
                      value={form.phone}
                      onChange={handleChange}
                      className="rounded-none border-stone-300 bg-white"
                    />

                    {/* Negara / Country */}
                    <div className="flex flex-col gap-1 md:col-span-2">
                      <Label className="text-xs text-stone-500">
                        Negara / Country *
                      </Label>
                      <Popover open={openCountry} onOpenChange={setOpenCountry}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            className="w-full justify-between h-10 font-normal rounded-none border-stone-300 text-sm bg-white">
                            {form.country ? (
                              <span className="flex items-center gap-2 truncate">
                                <span>
                                  {
                                    countries.find(
                                      (c) => c.name === form.country,
                                    )?.flag
                                  }
                                </span>
                                {form.country}
                              </span>
                            ) : (
                              "Pilih Negara"
                            )}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent
                          className="w-[var(--radix-popover-trigger-width)] p-0"
                          align="start">
                          <Command>
                            <CommandInput
                              placeholder="Cari negara..."
                              className="text-sm"
                            />
                            <CommandList className="max-h-[240px] overflow-y-auto overscroll-contain touch-pan-y">
                              <CommandEmpty>Tidak ditemukan.</CommandEmpty>
                              <CommandGroup>
                                {countries.map((c) => (
                                  <CommandItem
                                    key={c.code}
                                    value={c.name}
                                    onSelect={() => {
                                      setForm((prev) => ({
                                        ...prev,
                                        country: c.name,
                                        province: "",
                                        city: "",
                                        district: "",
                                        subDistrict: "",
                                        postalCode: "",
                                      }));
                                      setOpenCountry(false);
                                    }}>
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        form.country === c.name
                                          ? "opacity-100"
                                          : "opacity-0",
                                      )}
                                    />
                                    <span>
                                      {c.flag} {c.name}
                                    </span>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>

                    {/* Provinsi */}
                    {isIndonesia || globalStates.length > 0 ? (
                      <RegionCombobox
                        label={isIndonesia ? "Provinsi *" : "State / Provinsi (opsional)"}
                        placeholder="Pilih Provinsi"
                        list={isIndonesia ? provinces : globalStates}
                        value={form.province}
                        disabled={!form.country}
                        loading={loadingRegion}
                        onChange={(val) =>
                          setForm((prev) => ({
                            ...prev,
                            province: val,
                            city: "",
                            district: "",
                            subDistrict: "",
                            postalCode: "",
                          }))
                        }
                      />
                    ) : (
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs text-stone-500">
                          State / Provinsi (opsional)
                        </Label>
                        <Input
                          placeholder="Masukkan Provinsi"
                          value={form.province}
                          onChange={handleChange}
                          name="province"
                          disabled={!form.country}
                          className="rounded-none border-stone-300 bg-white"
                        />
                      </div>
                    )}

                    {/* Kota / Kabupaten */}
                    {isIndonesia || globalCities.length > 0 ? (
                      <RegionCombobox
                        label="Kota / Kabupaten *"
                        placeholder="Pilih Kota"
                        list={isIndonesia ? cities : globalCities}
                        value={form.city}
                        disabled={!form.province}
                        loading={loadingRegion}
                        onChange={(val) =>
                          setForm((prev) => ({
                            ...prev,
                            city: val,
                            district: "",
                            subDistrict: "",
                            postalCode: "",
                          }))
                        }
                      />
                    ) : (
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs text-stone-500">
                          Kota / Kabupaten *
                        </Label>
                        <Input
                          placeholder="Masukkan Kota"
                          value={form.city}
                          onChange={handleChange}
                          name="city"
                          aria-required
                          disabled={!form.country}
                          className="rounded-none border-stone-300 bg-white"
                        />
                      </div>
                    )}

                    {/* Kecamatan */}
                    {isIndonesia ? (
                      <RegionCombobox
                        label="Kecamatan *"
                        placeholder="Pilih Kecamatan"
                        list={districts}
                        value={form.district}
                        disabled={!form.city}
                        loading={loadingRegion}
                        onChange={(val) =>
                          setForm((prev) => ({
                            ...prev,
                            district: val,
                            subDistrict: "",
                            postalCode: "",
                          }))
                        }
                      />
                    ) : (
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs text-stone-500">
                          Kecamatan (Opsional)
                        </Label>
                        <Input
                          placeholder="Masukkan Kecamatan"
                          value={form.district}
                          onChange={handleChange}
                          name="district"
                          disabled={!form.city}
                          className="rounded-none border-stone-300 bg-white"
                        />
                      </div>
                    )}

                    {/* Kelurahan */}
                    {isIndonesia ? (
                      <RegionCombobox
                        label="Desa / Kelurahan *"
                        placeholder="Pilih Kelurahan"
                        list={subDistricts}
                        value={form.subDistrict}
                        disabled={!form.district}
                        loading={loadingRegion}
                        onChange={(val) =>
                          setForm((prev) => ({ ...prev, subDistrict: val, postalCode: prev.subDistrict === val ? prev.postalCode : "" }))
                        }
                      />
                    ) : (
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs text-stone-500">
                          Kelurahan (Opsional)
                        </Label>
                        <Input
                          placeholder="Masukkan Kelurahan"
                          value={form.subDistrict}
                          onChange={handleChange}
                          name="subDistrict"
                          disabled={!form.city}
                          className="rounded-none border-stone-300 bg-white"
                        />
                      </div>
                    )}

                    {/* Kode Pos */}
                    <div className="flex flex-col gap-1 md:col-span-2">
                      <Label className="text-xs text-stone-500">{isIndonesia ? "Kode Pos * (5 digit)" : "Postal Code (if applicable)"}</Label>
                      <Input
                        name="postalCode"
                        aria-required={isIndonesia}
                        inputMode={isIndonesia ? "numeric" : "text"}
                        maxLength={isIndonesia ? 5 : 20}
                        placeholder="Postal Code"
                        value={form.postalCode}
                        onChange={handleChange}
                        className="rounded-none border-stone-300 bg-white"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <Textarea
                        name="address"
                        aria-required
                        maxLength={1000}
                        placeholder={locale === "en" ? "Full Address * (street, building/house number, unit, landmark)" : "Alamat Lengkap * (jalan, nomor rumah/gedung, RT/RW, unit, patokan jika ada)"}
                        value={form.address}
                        onChange={handleChange}
                        rows={3}
                        className="rounded-none border-stone-300 bg-white resize-none"
                      />
                    </div>
                  </div>
                )}
                {regionError && !(token && userAddresses.length > 0) && (
                  <div role="status" className="text-xs text-red-600 flex items-center gap-2">
                    {locale === "en" ? "Unable to load regions." : "Wilayah gagal dimuat."}
                    <Button type="button" size="sm" variant="outline" onClick={retryRegions}>
                      {locale === "en" ? "Retry" : "Coba lagi"}
                    </Button>
                  </div>
                )}
                {shippingValidation.issues.length > 0 && (
                  <p role="status" className="text-xs text-red-600 leading-relaxed">
                    {shippingAddressIssueMessage(shippingValidation.issues, locale)}
                  </p>
                )}
              </div>
              <Separator />

              {/* Payment Info */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase tracking-widest text-stone-800">
                    Payment Method
                  </h2>
                  <div className="flex items-center gap-1 text-[10px] text-green-600 font-bold uppercase tracking-tighter">
                    <ShieldCheck className="w-3 h-3" />
                    Secure Payment
                  </div>
                </div>

                <div className="border border-stone-200 rounded-none bg-white overflow-hidden">
                  <div className="bg-stone-50 p-4 border-b border-stone-100 flex items-center justify-between">
                    <div className="flex flex-col gap-0.5">
                      <p className="text-xs font-bold text-stone-700">
                        Midtrans Payment Gateway
                      </p>
                      <p className="text-[10px] text-stone-500 uppercase tracking-tight flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5" /> Encrypted & Secured
                      </p>
                    </div>
                    <Image
                      src="/images/midtrans-payment.png"
                      alt="Midtrans"
                      width={70}
                      height={18}
                      className="object-contain transition-all"
                    />
                  </div>

                  <div className="p-4 space-y-5">
                    {/* Category: E-Wallet & QRIS */}
                    <div className="space-y-3">
                      <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest">
                        QRIS & E-Wallet
                      </p>
                      <div className="flex flex-wrap gap-2 items-center transition-all duration-300">
                        <div className="relative h-12 w-30">
                          <Image
                            src="/images/payment/qris.png"
                            alt="QRIS"
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="relative h-12 w-20">
                          <Image
                            src="/images/payment/gopay_landscape.png"
                            alt="GoPay"
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="relative h-4 w-20">
                          <Image
                            src="/images/payment/shopeepay.png"
                            alt="ShopeePay"
                            fill
                            className="object-contain"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Category: Virtual Accounts */}
                    <div className="space-y-3">
                      <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest">
                        Virtual Account (VA)
                      </p>
                      <div className="flex flex-wrap gap-3 items-center transition-all duration-300">
                        <div className="relative h-4 w-12">
                          <Image
                            src="/images/payment/bca.png"
                            alt="BCA"
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="relative h-5 w-16">
                          <Image
                            src="/images/payment/mandiri.png"
                            alt="Mandiri"
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="relative h-4 w-12">
                          <Image
                            src="/images/payment/bni.png"
                            alt="BNI"
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="relative h-4 w-12">
                          <Image
                            src="/images/payment/bri.png"
                            alt="BRI"
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="relative h-6 w-24">
                          <Image
                            src="/images/payment/permata_bank.png"
                            alt="Permata"
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="relative h-8 w-24">
                          <Image
                            src="/images/payment/cimbniaga.png"
                            alt="Cimb Niaga"
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="relative h-8 w-24">
                          <Image
                            src="/images/payment/maybank.png"
                            alt="May Bank"
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="relative h-8 w-24">
                          <Image
                            src="/images/payment/bank_mega.png"
                            alt="Bank Mega"
                            fill
                            className="object-contain"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Category: Cards */}
                    <div className="space-y-3">
                      <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest">
                        Credit / Debit Card
                      </p>
                      <div className="flex flex-wrap gap-5 items-center transition-all duration-300">
                        <div className="relative h-5 w-10">
                          <Image
                            src="/images/payment/visa.png"
                            alt="Visa"
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="relative h-5 w-10">
                          <Image
                            src="/images/payment/mastercard.png"
                            alt="Mastercard"
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="relative h-5 w-10">
                          <Image
                            src="/images/payment/jcb.png"
                            alt="JCB"
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="relative h-5 w-16">
                          <Image
                            src="/images/payment/american_express.png"
                            alt="Amex"
                            fill
                            className="object-contain"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Category: Convenience Store */}
                    <div className="space-y-3">
                      <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest">
                        Convenience Store
                      </p>
                      <div className="flex flex-wrap gap-5 items-center transition-all duration-300">
                        <div className="relative h-5 w-14">
                          <Image
                            src="/images/payment/alfamart.png"
                            alt="Alfamart"
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="relative h-5 w-14">
                          <Image
                            src="/images/payment/indomaret.png"
                            alt="Indomaret"
                            fill
                            className="object-contain"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-stone-50 p-3 text-center border-t border-stone-100">
                    <p className="text-[9px] text-stone-400 leading-relaxed italic">
                      Anda akan diarahkan ke halaman pembayaran aman Midtrans
                      untuk menyelesaikan transaksi.
                    </p>
                  </div>
                </div>
              </div>
              <Button
                variant="link"
                asChild
                className="p-0 h-auto text-xs text-stone-400 hover:text-stone-800 uppercase tracking-widest font-bold">
                <Link href="/cart">← Return to Cart</Link>
              </Button>
            </div>

            {/* ── Right Side: Summary ── */}
            <div className="sticky top-24">
              <div className="border border-stone-200 rounded-none bg-white shadow-sm overflow-hidden">
                <div className="p-4 bg-stone-50 border-b border-stone-200 font-bold uppercase text-xs tracking-widest text-stone-800">
                  Order Summary
                </div>

                <div className="flex flex-col divide-y divide-stone-100 max-h-80 overflow-y-auto">
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex gap-3 p-4">
                      <div className="relative w-16 h-16 shrink-0 bg-stone-100 border border-stone-200">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-cover p-1"
                          sizes="64px"
                        />
                        <span className="absolute -top-2 -right-2 w-5 h-5 bg-[#463b34] text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                          {item.quantity}
                        </span>
                      </div>
                      <div className="flex flex-col flex-1 min-w-0 gap-1">
                        <p className="text-[11px] font-bold text-stone-800 leading-tight uppercase">
                          {item.name}
                        </p>
                        <p className="text-[10px] text-stone-400 italic">
                          {item.materialType}
                        </p>

                        {(() => {
                          const customData =
                            typeof item.customization === "string"
                              ? JSON.parse(item.customization)
                              : item.customization;
                          if (!customData?.freightMode) return null;
                          return (
                            <p className="text-[10px] text-stone-600">
                              <span className="font-medium text-stone-500">
                                {locale === "en"
                                  ? "Shipping Method:"
                                  : "Jalur Pengiriman:"}
                              </span>{" "}
                              <span className="font-semibold text-stone-700">
                                {customData.freightMode === "AIR"
                                  ? locale === "en"
                                    ? "Air Freight (AIR)"
                                    : "Jalur Udara (AIR)"
                                  : locale === "en"
                                    ? "Sea Freight (SEA)"
                                    : "Jalur Laut (SEA)"}
                              </span>
                            </p>
                          );
                        })()}

                        {/* PERBAIKAN 3: Ganti formatRupiah jadi formatCurrency dinamis */}
                        <p className="text-xs font-bold text-stone-800 mt-1">
                          {formatCurrency(item.price, currencyCode)}
                        </p>

                        {getCustomizationDetails(item?.customization) && (
                          <div className="mt-1.5 p-1.5 bg-stone-100 rounded-sm border border-stone-200 self-start max-w-full">
                            <p className="text-[8px] font-bold text-stone-600 uppercase tracking-widest mb-1">
                              Logo Kustom:
                            </p>
                            <div className="flex flex-col gap-1">
                              {getCustomizationDetails(
                                item?.customization,
                              )!.map((zone, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center gap-1.5 text-[9px] text-stone-600">
                                  <div className="relative w-5 h-5 bg-white border border-stone-300 rounded-sm overflow-hidden shrink-0 flex items-center justify-center">
                                    <Image
                                      width={100}
                                      height={100}
                                      src={zone.image}
                                      alt={zone.label}
                                      className="w-full h-full object-contain"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <span className="font-semibold text-stone-800 block leading-none">
                                      {zone.label}{" "}
                                      {zone.logoCount && zone.logoCount > 1
                                        ? `(x${zone.logoCount})`
                                        : ""}
                                    </span>
                                    <span className="text-stone-400 text-[8px] truncate block max-w-30">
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
                  ))}
                </div>

                <div className="px-4 py-3 bg-white border-t border-stone-100 space-y-2">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="addNote"
                      checked={addNote}
                      onCheckedChange={(v) => setAddNote(!!v)}
                      className="rounded-none border-stone-300"
                    />
                    <Label
                      htmlFor="addNote"
                      className="text-[11px] text-stone-500 cursor-pointer uppercase font-bold tracking-tighter">
                      Add a note to your order
                    </Label>
                  </div>
                  {addNote && (
                    <Textarea
                      placeholder="Contoh: Packing kayu, atau warna cadangan..."
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      rows={2}
                      className="rounded-none border-stone-200 border-2 text-xs resize-none focus-visible:ring-stone-400"
                    />
                  )}
                </div>

                <div className="p-4 space-y-3 bg-white border-t border-stone-200">
                  <div className="flex justify-between text-xs">
                    <span className="text-stone-500">
                      Subtotal ({totalQty} items)
                    </span>

                    {/* PERBAIKAN 4: Ganti formatRupiah jadi formatCurrency dinamis */}
                    <span className="font-bold text-stone-800">
                      {formatCurrency(subtotal, currencyCode)}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex justify-between items-center py-2 font-bold uppercase tracking-widest text-stone-900">
                    <span className="text-sm">Total</span>

                    {/* PERBAIKAN 5: Ganti formatRupiah jadi formatCurrency dinamis */}
                    <span className="text-base">
                      {formatCurrency(total, currencyCode)}
                    </span>
                  </div>

                  {invalidCheckoutItem && (
                    <div role="alert" className="text-xs text-red-600 space-y-2">
                      <p>{invalidCheckoutItem.name}: {minimumQuantityMessage(normalizeMinimumOrderQuantity(invalidCheckoutItem.minimumOrderQuantity), locale)}</p>
                      <Link href="/cart" className="underline font-medium">
                        {locale === "en" ? "Return to cart" : "Kembali ke keranjang"}
                      </Link>
                    </div>
                  )}
                  <Button
                    onClick={handlePlaceOrder}
                    disabled={
                      isProcessing ||
                      isLoadingProfile ||
                      !checkoutReady ||
                      cartItems.length === 0 ||
                      !!invalidCheckoutItem ||
                      shippingValidation.issues.length > 0
                    }
                    className="w-full bg-[#463b34] hover:bg-stone-800 text-white text-xs font-bold tracking-[0.2em] rounded-none py-6 transition-all">
                    {isProcessing ? "PROCESSING..." : "CONFIRM ORDER"}
                  </Button>

                  <div className="bg-blue-50/50 p-3 mt-4 border border-blue-100 rounded-sm">
                    <p className="text-[10px] text-blue-700 leading-relaxed italic text-center">
                      *Please note: All transactions are securely processed in
                      Indonesian Rupiah (IDR). Your credit card provider will
                      automatically convert the final amount to your local
                      currency.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showAddressModal && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <Card className="w-full max-w-lg bg-white rounded-none shadow-2xl overflow-hidden border-none">
            <div className="p-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
              <h3 className="font-bold uppercase text-xs tracking-[0.2em] text-stone-800">
                My Saved Addresses
              </h3>
              <button
                onClick={() => setShowAddressModal(false)}
                className="hover:rotate-90 transition-transform">
                <X className="w-5 h-5 text-stone-400" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-3">
              {userAddresses.map((addr) => (
                <div
                  key={addr.id}
                  onClick={() => {
                    applyAddressToForm(addr);
                    setShowAddressModal(false);
                  }}
                  className={cn(
                    "p-4 border cursor-pointer transition-all group relative",
                    selectedAddressId === addr.id
                      ? "border-[#463b34] bg-stone-50/50"
                      : "border-stone-200 hover:border-stone-400",
                  )}>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge
                      variant="outline"
                      className="text-[9px] uppercase rounded-none border-stone-300 font-bold px-2">
                      {addr.label}
                    </Badge>
                    {addr.isDefault && (
                      <Badge className="bg-blue-600 text-[8px] uppercase rounded-none px-2 font-bold border-none text-white">
                        Default
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm font-bold text-stone-800 mb-0.5">
                    {addr.recipient}
                  </p>
                  <p className="text-xs text-stone-500 mb-2">{addr.phone}</p>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    {addr.fullAddress}
                  </p>
                  <p className="text-[10px] text-stone-400 mt-1 uppercase font-medium">
                    {addr.district}, {addr.city}, {addr.province},{" "}
                    {addr.postalCode}
                  </p>
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-stone-100 bg-stone-50 text-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowAddressModal(false);
                  setAddressToEdit(null);
                  setShowAddAddressDialog(true);
                }}
                className="w-full rounded-none border-stone-300 text-[10px] font-bold tracking-widest uppercase py-6">
                {locale === "en" ? "+ Add New Address" : "+ Tambah Alamat Baru"}
              </Button>
            </div>
          </Card>
        </div>
      )}
      {token && showAddAddressDialog && (
        <AddressManager
          addOnly
          initialAddress={addressToEdit ?? undefined}
          onCreated={handleAddressCreated}
          onClose={() => {
            setShowAddAddressDialog(false);
            setAddressToEdit(null);

            if (userAddresses.length > 0) {
              setShowAddressModal(true);
            }
          }}
        />
      )}
    </>
  );
}

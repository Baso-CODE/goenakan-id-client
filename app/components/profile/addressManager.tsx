/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import { apiUrl } from "@/app/utils/ApiUrl";
import { canonicalCountry, shippingAddressIssueMessage, validateShippingAddress } from "@/app/lib/address/shippingAddress";
import { useShippingRegions } from "@/app/lib/address/useShippingRegions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { countries } from "@/lib/countries";

import { cn } from "@/lib/utils";
import { Check, ChevronsUpDown } from "lucide-react";
import { useSession } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";

// ==========================================
// KONFIGURASI API WILAYAH
// ==========================================

interface ExtendedSession {
  user: {
    accessToken: string;
  };
}

interface Address {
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

type DialogMode = "add" | "edit" | null;

const EMPTY_FORM = {
  label: "",
  recipient: "",
  phone: "",
  country: "Indonesia",
  province: "",
  city: "",
  district: "",
  subDistrict: "",
  postalCode: "",
  fullAddress: "",
};

// ==========================================
// KOMPONEN COMBOBOX WILAYAH (INTERNAL)
// ==========================================
function RegionCombobox({
  label,
  value,
  list,
  placeholder,
  disabled,
  loading,
  onChange,
  portalContainer,
}: {
  label: string;
  value: string;
  list: any[];
  placeholder: string;
  disabled: boolean;
  loading?: boolean;
  onChange: (val: string) => void;
  portalContainer?: HTMLElement | null;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col gap-1">
      <Label className="text-xs text-stone-500">{label}</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild type="button">
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled || loading}
            className={cn(
              "w-full justify-between h-10 font-normal rounded-sm border-stone-300 text-sm",
              !value && "text-stone-400 bg-white",
            )}>
            <span className="truncate">
              {loading ? "Loading..." : value || placeholder}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          portalContainer={portalContainer}
          className="z-[70] w-[var(--radix-popover-trigger-width)] p-0"
          align="start"
          collisionPadding={12}>
          <Command>
            <CommandInput
              placeholder={`Cari ${label.toLowerCase()}...`}
              className="text-sm"
            />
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

// ==========================================
// MAIN COMPONENT: ADDRESS MANAGER
// ==========================================
function addressToForm(address: Address) {
  return {
    label: address.label || "",
    recipient: address.recipient || "",
    phone: address.phone || "",
    country: canonicalCountry(address.country) || address.country || "",
    province: address.province || "",
    city: address.city || "",
    district: address.district || "",
    subDistrict: address.subDistrict || "",
    postalCode: address.postalCode || "",
    fullAddress: address.fullAddress || "",
  };
}

interface AddressManagerProps {
  addOnly?: boolean;
  initialAddress?: Address;
  onCreated?: (address: Address) => void;
  onClose?: () => void;
}

export function AddressManager({
  addOnly = false,
  initialAddress,
  onCreated,
  onClose,
}: AddressManagerProps = {}) {
  const t = useTranslations("Address");
  const locale = useLocale();
  const { data: session, status } = useSession();
  const token = (session as ExtendedSession)?.user?.accessToken;

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(!addOnly);

  const [dialogMode, setDialogMode] = useState<DialogMode>(
    addOnly ? (initialAddress ? "edit" : "add") : null,
  );
  const [editingId, setEditingId] = useState<string | null>(initialAddress?.id ?? null);
  const [form, setForm] = useState(() => initialAddress ? addressToForm(initialAddress) : EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [dialogContainer, setDialogContainer] = useState<HTMLDivElement | null>(
    null,
  );
  const [openCountry, setOpenCountry] = useState(false);
  const {
    isIndonesia, provinces, cities, districts, subDistricts, globalStates, globalCities,
    loadingRegion, regionError, retryRegions,
  } = useShippingRegions(form);
  const validation = validateShippingAddress(form, { requireLabel: true });

  // === FETCH ALAMAT DARI DATABASE ===
  const fetchAddresses = async () => {
    if (status === "loading" || !token) return;
    try {
      setLoading(true);
      const res = await fetch(`${apiUrl}/addresses`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) setAddresses(json.data);
    } catch (error) {
      toast.error("Gagal memuat alamat.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!addOnly) {
      void fetchAddresses();
    }
  }, [token, addOnly]);

  // === HANDLERS ===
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

  const closeDialog = () => {
    if (isSaving) return;

    setOpenCountry(false);
    setDialogMode(null);

    if (addOnly) {
      onClose?.();
    }
  };

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setDialogMode("add");
  };

  const openEdit = (address: Address) => {
    setForm(addressToForm(address));
    setEditingId(address.id);
    setDialogMode("edit");
  };

  const handleSave = async () => {
    if (!token || isSaving || !dialogMode) return;

    const { values, issues } = validateShippingAddress(form, { requireLabel: true });
    if (issues.length > 0) {
      toast.error(shippingAddressIssueMessage(issues, locale));
      return;
    }
    const payload = {
      label: values.label, recipient: values.recipient, phone: values.phone,
      country: values.country, province: values.province, city: values.city,
      district: values.district, subDistrict: values.subDistrict,
      postalCode: values.postalCode, fullAddress: values.fullAddress,
    };

    setIsSaving(true);

    try {
      const isCreating = dialogMode === "add";

      const url = isCreating
        ? `${apiUrl}/addresses`
        : `${apiUrl}/addresses/${editingId}`;

      const method = isCreating ? "POST" : "PUT";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        toast.error(
          locale === "en"
            ? "Failed to save address. Please try again."
            : json.message || "Gagal menyimpan alamat.",
        );
        return;
      }

      toast.success(
        locale === "en"
          ? "Address saved successfully."
          : "Alamat berhasil disimpan.",
      );

      setOpenCountry(false);
      setDialogMode(null);

      if (addOnly) {
        if (json.data?.id) {
          onCreated?.(json.data as Address);
        } else {
          onClose?.();
        }
        return;
      }

      await fetchAddresses();
    } catch (error) {
      console.error("Failed to save address:", error);

      toast.error(
        locale === "en"
          ? "An error occurred while saving the address."
          : "Terjadi kesalahan saat menyimpan alamat.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSetDefault = async (id: string) => {
    if (!token) return;
    try {
      setAddresses((prev) =>
        prev.map((a) => ({ ...a, isDefault: a.id === id })),
      );
      await fetch(`${apiUrl}/addresses/${id}/set-default`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (error) {
      fetchAddresses();
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    const confirmDelete = window.confirm("Yakin ingin menghapus alamat ini?");
    if (!confirmDelete) return;

    try {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      await fetch(`${apiUrl}/addresses/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchAddresses();
    } catch (error) {
      fetchAddresses();
    }
  };

  const inputClass =
    "rounded-sm border-stone-300 focus-visible:ring-stone-400 bg-white text-sm h-10";

  if (loading) {
    return <div className="text-sm text-stone-500">{t("loading")}</div>;
  }

  return (
    <>
      {!addOnly && (
        <div className="flex flex-col gap-4">
          <h2 className="text-xs font-bold tracking-widest text-stone-700 uppercase">
            {t("savedAddresses")}
          </h2>

          {/* Address Cards */}
          <div className="flex flex-col gap-3">
            {addresses.map((address) => (
              <div
                key={address.id}
                className="border border-stone-200 rounded-sm bg-stone-50 px-5 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      {address.isDefault && (
                        <Badge className="bg-[#b5956a] text-white text-[10px] px-2 py-0.5 rounded-sm font-semibold tracking-wide">
                          {t("defaultBadge")}
                        </Badge>
                      )}
                      <span className="text-xs font-semibold text-stone-600 uppercase tracking-wide">
                        {address.label}
                      </span>
                    </div>
                    <div className="text-sm text-stone-600 leading-relaxed">
                      <p className="font-semibold text-stone-800">
                        {address.recipient} — {address.phone}
                      </p>
                      <p>{address.fullAddress}</p>
                      <p>
                        {address.subDistrict ? `${address.subDistrict}, ` : ""}
                        {address.district ? `${address.district}, ` : ""}
                        {address.city}
                      </p>
                      <p>
                        {address.province}
                        {address.postalCode ? `, ${address.postalCode}` : ""}
                      </p>
                      <p>{address.country}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <Button
                      variant="ghost"
                      onClick={() => openEdit(address)}
                      className="text-xs text-stone-500 hover:text-stone-800 h-auto p-0 font-semibold tracking-wide uppercase cursor-pointer">
                      {t("actions.edit")}
                    </Button>
                    {!address.isDefault && (
                      <>
                        <Button
                          variant="ghost"
                          onClick={() => handleSetDefault(address.id)}
                          className="text-[11px] text-stone-400 hover:text-stone-600 h-auto p-0 cursor-pointer">
                          {t("actions.setDefault")}
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => handleDelete(address.id)}
                          className="text-[11px] text-red-400 hover:text-red-600 h-auto p-0 cursor-pointer">
                          {t("actions.remove")}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}

            <button
              onClick={openAdd}
              className="border border-stone-200 rounded-sm bg-white px-5 py-5 text-center text-xs font-semibold text-stone-400 hover:text-stone-600 hover:bg-stone-50 transition-colors tracking-widest uppercase cursor-pointer">
              + {t("actions.addNew")}
            </button>
          </div>
        </div>
      )}

      <Dialog
        open={dialogMode !== null}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}>
        <DialogContent
          ref={setDialogContainer}
          className="sm:max-w-2xl rounded-sm max-h-[90dvh] flex flex-col overflow-visible">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-stone-800">
              {dialogMode === "add"
                ? t("dialog.addTitle")
                : t("dialog.editTitle")}
            </DialogTitle>
          </DialogHeader>
          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain py-2 pr-1">
            {/* Row 1: Label */}
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-stone-500">
                {t("dialog.label")} *
              </Label>
              <Input
                name="label"
                placeholder={t("dialog.placeholders.label")}
                value={form.label}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
            {/* Row 2: Recipient & Phone */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <Label className="text-xs text-stone-500">
                  {t("dialog.recipient")} *
                </Label>
                <Input
                  name="recipient"
                  placeholder={t("dialog.placeholders.recipient")}
                  value={form.recipient}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs text-stone-500">
                  {t("dialog.phone")} *
                </Label>
                <Input
                  name="phone"
                  type="tel"
                  aria-required
                  placeholder={t("dialog.placeholders.phone")}
                  value={form.phone}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
            </div>
            {/* Row 3: Full Address */}
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-stone-500">
                {t("dialog.fullAddress")} *
              </Label>
              <textarea
                name="fullAddress"
                aria-required
                maxLength={1000}
                rows={3}
                placeholder={t("dialog.placeholders.fullAddress")}
                value={form.fullAddress}
                onChange={handleChange}
                className={`p-3 border resize-none ${inputClass}`}
              />
            </div>
            {/* Row 4: LOGIKA WILAYAH API */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-stone-100">
              {/* COUNTRY */}
              <div className="flex flex-col gap-1">
                <Label className="text-xs text-stone-500">Negara *</Label>
                <Popover open={openCountry} onOpenChange={setOpenCountry}>
                  <PopoverTrigger asChild type="button">
                    <Button
                      variant="outline"
                      role="combobox"
                      className={cn(
                        "w-full justify-between h-10 font-normal rounded-sm border-stone-300 text-sm",
                        !form.country && "text-stone-400 bg-white",
                      )}>
                      {form.country ? (
                        <span className="flex items-center gap-2 truncate">
                          <span>
                            {
                              countries.find((c) => c.name === form.country)
                                ?.flag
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
                    portalContainer={dialogContainer}
                    className="z-[70] w-[var(--radix-popover-trigger-width)] p-0"
                    align="start"
                    collisionPadding={12}>
                    <Command>
                      <CommandInput
                        placeholder="Cari negara..."
                        className="text-sm"
                      />
                      <CommandList className="max-h-[240px] overflow-y-auto overscroll-contain touch-pan-y">
                        <CommandEmpty>Negara tidak ditemukan.</CommandEmpty>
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

              {/* PROVINCE / STATE */}
              {isIndonesia || globalStates.length > 0 ? (
                <RegionCombobox
                  portalContainer={dialogContainer}
                  label={isIndonesia ? `${t("dialog.province")} *` : `${t("dialog.province")} (opsional)`}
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
                    {t("dialog.province")}
                  </Label>
                  <Input
                    placeholder="Masukkan Provinsi"
                    value={form.province}
                    onChange={handleChange}
                    name="province"
                    disabled={!form.country}
                    className={inputClass}
                  />
                </div>
              )}

              {/* CITY */}
              {isIndonesia || globalCities.length > 0 ? (
                <RegionCombobox
                  label={`${t("dialog.city")} *`}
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
                    {t("dialog.city")}
                  </Label>
                  <Input
                    placeholder="Masukkan Kota"
                    value={form.city}
                    onChange={handleChange}
                    name="city"
                    aria-required
                    disabled={!form.country}
                    className={inputClass}
                  />
                </div>
              )}

              {/* DISTRICT */}
              {isIndonesia ? (
                <RegionCombobox
                  label={`${t("dialog.district")} *`}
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
                    {t("dialog.district")}
                  </Label>
                  <Input
                    placeholder="Masukkan Kecamatan"
                    value={form.district}
                    onChange={handleChange}
                    name="district"
                    disabled={!form.city}
                    className={inputClass}
                  />
                </div>
              )}

              {/* SUBDISTRICT (KELURAHAN) */}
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
                    className={inputClass}
                  />
                </div>
              )}

              {/* POSTAL CODE */}
              <div className="flex flex-col gap-1">
                <Label className="text-xs text-stone-500">
                  {t("dialog.postalCode")} {isIndonesia ? "* (5 digit)" : "(if applicable)"}
                </Label>
                <Input
                  name="postalCode"
                  aria-required={isIndonesia}
                  inputMode={isIndonesia ? "numeric" : "text"}
                  maxLength={isIndonesia ? 5 : 20}
                  placeholder={t("dialog.placeholders.postalCode")}
                  value={form.postalCode}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
            </div>
            {regionError && (
              <div role="status" className="text-xs text-red-600 flex items-center gap-2">
                {locale === "en" ? "Unable to load regions." : "Wilayah gagal dimuat."}
                <Button type="button" size="sm" variant="outline" onClick={retryRegions}>
                  {locale === "en" ? "Retry" : "Coba lagi"}
                </Button>
              </div>
            )}
            {validation.issues.length > 0 && (
              <p role="status" className="text-xs text-red-600 leading-relaxed">
                {shippingAddressIssueMessage(validation.issues, locale)}
              </p>
            )}
          </div>
          <div className="flex shrink-0 gap-3 pt-2 mt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={closeDialog}
              className="flex-1 rounded-sm border-stone-300 text-stone-600 text-sm h-10">
              {t("dialog.buttons.cancel")}
            </Button>
            <Button
              onClick={handleSave}
              disabled={
                validation.issues.length > 0 ||
                isSaving
              }
              className="flex-1 bg-[#3d342b] hover:bg-[#2a2420] text-white rounded-sm text-sm h-10">
              {isSaving
                ? t("dialog.buttons.saving")
                : dialogMode === "add"
                  ? t("dialog.buttons.saveNew")
                  : t("dialog.buttons.update")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

"use client";

import { apiUrl } from "@/app/utils/ApiUrl";
import { useEffect, useState } from "react";

type Region = { code?: string; name: string };
type Mode = "wilayah" | "states" | "cities";
type RegionState = { key: string; status: "ready" | "error"; items: Region[] };
const EMPTY: Region[] = [];
const GLOBAL_API_URL = "https://countriesnow.space/api/v0.1";

function useRegionRequest(url: string | null, mode: Mode, body: string | null, revision: number) {
  const key = url ? JSON.stringify([url, mode, body, revision]) : "";
  const [state, setState] = useState<RegionState | null>(null);
  useEffect(() => {
    if (!url || !key) return;
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 12000);
    const load = async () => {
      try {
        const response = await fetch(url, {
          signal: controller.signal,
          ...(body ? { method: "POST", headers: { "Content-Type": "application/json" }, body } : {}),
        });
        if (!response.ok) throw new Error("Region request failed");
        const json = await response.json();
        const items = mode === "states" ? json.data?.states : json.data;
        if (!Array.isArray(items)) throw new Error("Invalid region response");
        const parsed: Region[] = items.flatMap<Region>((item: unknown) => {
          if (mode === "cities" && typeof item === "string") return [{ name: item }];
          if (!item || typeof item !== "object" || !("name" in item) || typeof item.name !== "string") return [];
          if (mode === "wilayah" && (!("code" in item) || typeof item.code !== "string")) return [];
          return [{ name: item.name, ...("code" in item && typeof item.code === "string" ? { code: item.code } : {}) }];
        });
        if (active) setState({ key, status: "ready", items: parsed });
      } catch {
        if (active) setState({ key, status: "error", items: EMPTY });
      } finally {
        clearTimeout(timeout);
      }
    };
    void load();
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [url, mode, body, key]);
  // Key guard: even before effects run, old parent's options cannot be shown.
  const current = key && state?.key === key ? state : null;
  return {
    items: current?.items ?? EMPTY,
    loading: Boolean(key && !current),
    error: current?.status === "error",
  };
}

export function useShippingRegions(form: {
  country: string; province: string; city: string; district: string;
}) {
  const [revision, setRevision] = useState(0);
  const isIndonesia = form.country === "Indonesia";
  const base = `${apiUrl}/wilayah`;
  const provinces = useRegionRequest(isIndonesia ? `${base}/provinces` : null, "wilayah", null, revision);
  const province = provinces.items.find((item) => item.name === form.province);
  const cities = useRegionRequest(isIndonesia && province?.code ? `${base}/regencies/${encodeURIComponent(province.code)}` : null, "wilayah", null, revision);
  const city = cities.items.find((item) => item.name === form.city);
  const districts = useRegionRequest(isIndonesia && city?.code ? `${base}/districts/${encodeURIComponent(city.code)}` : null, "wilayah", null, revision);
  const district = districts.items.find((item) => item.name === form.district);
  const subDistricts = useRegionRequest(isIndonesia && district?.code ? `${base}/villages/${encodeURIComponent(district.code)}` : null, "wilayah", null, revision);
  const globalStates = useRegionRequest(
    !isIndonesia && form.country ? `${GLOBAL_API_URL}/countries/states` : null,
    "states", JSON.stringify({ country: form.country }), revision,
  );
  const globalCities = useRegionRequest(
    !isIndonesia && form.country && form.province ? `${GLOBAL_API_URL}/countries/state/cities` : null,
    "cities", JSON.stringify({ country: form.country, state: form.province }), revision,
  );
  return {
    isIndonesia,
    provinces: provinces.items, cities: cities.items, districts: districts.items, subDistricts: subDistricts.items,
    globalStates: globalStates.items, globalCities: globalCities.items,
    loadingRegion: [provinces, cities, districts, subDistricts, globalStates, globalCities].some((result) => result.loading),
    regionError: isIndonesia && [provinces, cities, districts, subDistricts].some((result) => result.error),
    retryRegions: () => setRevision((previous) => previous + 1),
  };
}

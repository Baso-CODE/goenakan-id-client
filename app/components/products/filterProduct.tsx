"use client";

import {
  getFilteredProductsAPI,
  getFilterOptionsAPI,
} from "@/app/api/products/getFilteredProduct.api";
import { trackProductList } from "@/app/lib/tracking/productList";
import {
  DynamicFilterOptions,
  FilterState,
  Product,
} from "@/app/types/product.type";
import { useLocale } from "next-intl";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { FilterBar } from "./Filterbar";
import { LoadMoreButton } from "./Loadmorebutton";
import { PageHeader } from "./Pageheader";
import { ProductGrid } from "./Productgrid";

const DEFAULT_FILTERS: FilterState = {
  category: "all",
  itemCategory: "all",
  itemName: "all",
  minPrice: "",
  maxPrice: "",
  availability: "all",
  sort: "best_selling",
  attributes: {},
};

const getFiltersFromUrl = (params: URLSearchParams): FilterState => {
  let attributes: Record<string, string> = {};

  try {
    const raw = params.get("attributes");

    if (raw) {
      const parsed = JSON.parse(raw);

      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        attributes = Object.fromEntries(
          Object.entries(parsed).filter(
            (entry): entry is [string, string] => typeof entry[1] === "string",
          ),
        );
      }
    }
  } catch {
    attributes = {};
  }

  return {
    ...DEFAULT_FILTERS,
    category: params.get("category") || "all",
    itemCategory: params.get("itemCategory") || "all",
    itemName: params.get("itemName") || "all",
    minPrice: params.get("minPrice") || "",
    maxPrice: params.get("maxPrice") || "",
    availability: params.get("availability") || "all",
    sort: params.get("sort") || "best_selling",
    attributes,
  };
};

const getUserCountryFromCookie = (): string => {
  if (typeof document === "undefined") return "ID";

  const match = document.cookie.match(/(^|;)\s*USER_COUNTRY\s*=\s*([^;]+)/);
  return match ? match[2] : "ID";
};

function getProductsListContext(
  category: string,
  products: Product[],
  options: DynamicFilterOptions,
) {
  if (!category || category === "all") {
    return {
      item_list_id: "all",
      item_list_name: "All Products",
    };
  }

  const categoryOption = options.categories.find(
    (option) => option.value === category,
  );

  const categoryName =
    categoryOption?.name_en?.trim() ||
    products
      .find((product) => product.itemCategoryEn)
      ?.itemCategoryEn?.trim() ||
    category;

  return {
    item_list_id: category,
    item_list_name: categoryName,
  };
}

export default function FilterProduct() {
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isNavigationPending, startTransition] = useTransition();

  const queryString = searchParams.toString();

  const searchParam = searchParams.get("search") || "";

  const pageParam = Math.max(1, Number(searchParams.get("page")) || 1);

  const filters = useMemo(
    () => getFiltersFromUrl(new URLSearchParams(queryString)),
    [queryString],
  );

  const [products, setProducts] = useState<Product[]>([]);
  const [filterOptions, setFilterOptions] = useState<DynamicFilterOptions>({
    categories: [],
    attributes: [],
  });

  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const loadedProductsRef = useRef<{
    scope: string;
    page: number;
    products: Product[];
    hasMore: boolean;
  } | null>(null);

  const filterOptionsRef = useRef<DynamicFilterOptions>({
    categories: [],
    attributes: [],
  });

  useEffect(() => {
    let cancelled = false;

    const fetchOptions = async () => {
      const options = await getFilterOptionsAPI(locale);

      if (cancelled) return;

      filterOptionsRef.current = options;
      setFilterOptions(options);
    };

    void fetchOptions();

    return () => {
      cancelled = true;
    };
  }, [locale]);

  // Handle Fetch data dari Page 1 sampai Page aktif saat ini

  useEffect(() => {
    let cancelled = false;

    const userCountry = getUserCountryFromCookie();

    const scope = JSON.stringify({
      filters: {
        ...filters,
        attributes: Object.fromEntries(
          Object.entries(filters.attributes || {}).sort(([a], [b]) =>
            a.localeCompare(b),
          ),
        ),
      },
      search: searchParam,
      locale,
      country: userCountry,
    });

    const previous = loadedProductsRef.current;

    // Filter dan page yang sudah dimuat
    // tidak perlu di-fetch atau di-track ulang.
    if (previous?.scope === scope && previous.page === pageParam) {
      setIsLoading(false);
      setIsLoadingMore(false);

      return;
    }

    const isAppending = previous?.scope === scope && pageParam > previous.page;

    const fetchProductsData = async () => {
      if (isAppending) {
        setIsLoadingMore(true);
        setIsLoading(false);
      } else {
        setIsLoading(true);
        setIsLoadingMore(false);
      }

      let accumulatedProducts: Product[] =
        isAppending && previous ? [...previous.products] : [];

      const startIndex = accumulatedProducts.length;

      const firstPage = isAppending && previous ? previous.page + 1 : 1;

      let latestHasMore = false;

      try {
        for (
          let currentPage = firstPage;
          currentPage <= pageParam;
          currentPage++
        ) {
          const result = await getFilteredProductsAPI(
            filters,
            currentPage,
            searchParam,
            userCountry,
            locale,
          );

          // Abaikan response lama jika user
          // sudah mengganti kategori/filter.
          if (cancelled) return;

          accumulatedProducts = [...accumulatedProducts, ...result.data];

          latestHasMore = result.meta.hasNext;
        }

        if (cancelled) return;

        const newlyLoadedProducts = accumulatedProducts.slice(startIndex);

        loadedProductsRef.current = {
          scope,
          page: pageParam,
          products: accumulatedProducts,
          hasMore: latestHasMore,
        };

        setProducts(accumulatedProducts);
        setHasMore(latestHasMore);

        // Event hanya untuk produk
        // yang baru dimuat.
        const listContext = getProductsListContext(
          filters.category,
          accumulatedProducts,
          filterOptionsRef.current,
        );

        if (newlyLoadedProducts.length > 0) {
          trackProductList(newlyLoadedProducts, listContext, startIndex);
        }
      } catch (error) {
        if (cancelled) return;

        console.error("Failed to load products:", error);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    };

    void fetchProductsData();

    return () => {
      cancelled = true;
    };
  }, [filters, searchParam, locale, pageParam]);

  const updateUrlParams = (newPage: number, newFilters: FilterState) => {
    const params = new URLSearchParams(searchParams.toString());

    params.set("page", String(newPage));

    const setFilterParam = (
      key: string,
      value?: string,
      defaultValue = "all",
    ) => {
      if (value && value !== defaultValue) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    };

    // Kategori utama
    setFilterParam("category", newFilters.category);

    // Item Category
    setFilterParam("itemCategory", newFilters.itemCategory);

    // Item Name
    setFilterParam("itemName", newFilters.itemName);

    // Harga
    setFilterParam("minPrice", newFilters.minPrice, "");

    setFilterParam("maxPrice", newFilters.maxPrice, "");

    // Ketersediaan
    setFilterParam("availability", newFilters.availability);

    // Urutan produk
    setFilterParam("sort", newFilters.sort, "best_selling");

    // Atribut tambahan
    const attributes = Object.fromEntries(
      Object.entries(newFilters.attributes || {}).filter(
        ([, value]) => value !== "" && value !== "all",
      ),
    );

    if (Object.keys(attributes).length > 0) {
      params.set("attributes", JSON.stringify(attributes));
    } else {
      params.delete("attributes");
    }

    startTransition(() => {
      router.replace(`?${params.toString()}`, { scroll: false });
    });
  };

  const handleFilterChange = (
    keyOrObj: keyof FilterState | Partial<FilterState>,
    value?: string,
  ) => {
    let updatedFilters: FilterState;

    if (typeof keyOrObj === "object") {
      updatedFilters = {
        ...filters,
        ...keyOrObj,
      };
    } else {
      updatedFilters = {
        ...filters,
        [keyOrObj]: value || "",
      };

      if (keyOrObj === "category") {
        updatedFilters.itemCategory = "all";
        updatedFilters.itemName = "all";
      }

      if (keyOrObj === "itemCategory") {
        updatedFilters.itemName = "all";
      }
    }

    updateUrlParams(1, updatedFilters);
  };

  const handleLoadMore = () => {
    if (isLoading || isLoadingMore || isNavigationPending || !hasMore) {
      return;
    }

    updateUrlParams(pageParam + 1, filters);
  };

  return (
    <div className="min-h-screen bg-stone-50 font-sans">
      <PageHeader title="Our Product" />
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-7">
          <FilterBar
            filters={filters}
            onFilterChange={handleFilterChange}
            dynamicOptions={filterOptions}
          />
        </div>
        <ProductGrid
          products={products}
          isLoading={isLoading}
          listContext={getProductsListContext(
            filters.category,
            products,
            filterOptions,
          )}
        />
        {!isLoading && (
          <LoadMoreButton
            onClick={handleLoadMore}
            isLoading={isLoadingMore || isNavigationPending}
            hasMore={hasMore}
          />
        )}
      </main>
    </div>
  );
}

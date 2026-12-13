"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  ChevronRight,
  Globe,
  Menu,
  Package,
  Search,
  ShoppingBag,
  User,
} from "lucide-react";
import Image from "next/image";
import * as React from "react";

import { useLocale, useTranslations } from "next-intl";

import { pushDataLayer } from "@/app/lib/tracking/dataLayer";
import { useCartStore } from "@/app/store/useCartStore";
import { Link, usePathname, useRouter } from "@/i18n/routing";

export default function Navbar() {
  const [isScrolled, setIsScrolled] = React.useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };
  // State untuk fitur Search
  const [searchQuery, setSearchQuery] = React.useState("");
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);

  const cartItems = useCartStore((state) => state.cartItems);

  // PERUBAHAN DI SINI: Hanya menghitung jumlah jenis produk di dalam keranjang
  const totalItems = cartItems.length;

  const t = useTranslations("Navbar");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const currentPath = pathname.replace(/\/+$/, "") || "/";

  const isActiveLink = (href: string) =>
    href === "/"
      ? currentPath === "/"
      : currentPath === href || currentPath.startsWith(`${href}/`);

  const getAriaCurrent = (href: string) =>
    currentPath === href ? "page" : isActiveLink(href) ? "location" : undefined;

  React.useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname, locale]);

  React.useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1280px)");
    const handleBreakpoint = () => {
      if (desktop.matches) setIsMobileMenuOpen(false);
    };
    desktop.addEventListener("change", handleBreakpoint);
    return () => desktop.removeEventListener("change", handleBreakpoint);
  }, []);

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { name: t("home"), href: "/" },
    { name: t("products"), href: "/products" },
    { name: t("about"), href: "/about" },
    { name: t("contact"), href: "/contact" },
    { name: t("article"), href: "/article" },
    { name: t("success-story"), href: "/success-story" },
  ];

  const switchLanguage = (newLocale: "id" | "en") => {
    router.replace(pathname, { locale: newLocale, scroll: false });
  };

  // Fungsi untuk menangani saat pencarian disubmit
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const searchTerm = searchQuery.trim();

    if (!searchTerm) return;

    // Hindari mengirim email atau nomor telepon ke GA4.
    const containsEmail = /[^\s@]+@[^\s@]+/.test(searchTerm);

    const containsPhone =
      /^\+?[\d\s().-]+$/.test(searchTerm) &&
      searchTerm.replace(/\D/g, "").length >= 8;

    if (!containsEmail && !containsPhone) {
      pushDataLayer({
        event: "search",
        search_term: searchTerm,
      });
    }

    router.push(`/search?q=${encodeURIComponent(searchTerm)}`);

    setIsSearchOpen(false);
    setSearchQuery("");
  };

  return (
    <header
      className={cn(
        "sticky top-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out",
        isScrolled
          ? "bg-white/80 backdrop-blur-md shadow-sm py-4"
          : "bg-transparent py-6",
      )}>
      <div className="container">
        {/* MENGGUNAKAN FLEX JUSTIFY-BETWEEN DENGAN STRUKTUR 3 BAGIAN YANG SEIMBANG */}
        <div className="flex items-center justify-between gap-2 xl:grid xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] xl:gap-4">
          {/* --- 1. DESKTOP NAV (KIRI) --- */}
          <nav className="hidden min-w-0 items-center gap-3 xl:flex 2xl:gap-5">
            {navLinks.map((link) => {
              const isProduct = link.href === "/products";
              const isActive = isActiveLink(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={getAriaCurrent(link.href)}
                  className={cn(
                    "group shrink-0 whitespace-nowrap text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b5956a] focus-visible:ring-offset-2",
                    isProduct
                      ? "inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#463b34] px-4 font-semibold text-white hover:bg-[#2f2722]"
                      : "relative rounded-sm font-medium tracking-wide text-gray-800 hover:text-[#463b34] after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:rounded-full after:bg-[#b5956a] after:origin-left after:transition-transform after:duration-200 motion-reduce:after:transition-none",
                    !isProduct &&
                      (isActive
                        ? "text-[#463b34] after:scale-x-100"
                        : "after:scale-x-0 hover:after:scale-x-100"),
                    isProduct &&
                      isActive &&
                      "ring-2 ring-[#b5956a] ring-offset-2",
                  )}>
                  <span>{link.name}</span>
                  {isProduct && (
                    <ArrowRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-0.5"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* --- 2. LOGO (MOBILE) --- */}
          <div className="flex shrink-0 xl:hidden">
            <Link href="/" className="hover:opacity-80 transition-opacity">
              <Image
                alt="Goenakan Logo"
                src={"/images/GG.png"}
                width={32}
                height={32}
              />
            </Link>
          </div>

          {/* --- 3. LOGO (DESKTOP / TENGAH) --- */}
          <div className="hidden shrink-0 justify-center xl:flex">
            <Link href="/" className="hover:opacity-80 transition-opacity">
              <Image
                alt="Goenakan Logo"
                src={"/images/GG.png"}
                width={40}
                height={40}
              />
            </Link>
          </div>

          {/* --- 4. UTILITIES (KANAN) --- */}
          <div className="flex min-w-0 flex-1 items-center justify-end gap-1 sm:gap-2">
            {/* PRIMARY PRODUCT CTA — MOBILE & TABLET */}
            <Link
              href="/products"
              aria-current={getAriaCurrent("/products")}
              className={cn(
                "group inline-flex min-h-10 shrink-0 items-center justify-center gap-1 rounded-full bg-[#463b34] px-2.5 text-xs font-semibold text-white transition-colors duration-200 hover:bg-[#2f2722] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b5956a] focus-visible:ring-offset-2 sm:gap-2 sm:px-4 sm:text-sm xl:hidden",
                isActiveLink("/products") &&
                  "ring-2 ring-[#b5956a] ring-offset-2",
              )}>
              <span>{t("products")}</span>
              <ArrowRight
                aria-hidden="true"
                className="h-3 w-3 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-0.5 sm:h-3.5 sm:w-3.5"
              />
            </Link>
            {/* TOMBOL BAHASA DESKTOP */}
            <div className="hidden sm:flex items-center gap-2 mr-2 md:mr-4 text-sm font-medium">
              <button
                onClick={() => switchLanguage("id")}
                className={cn(
                  "transition-colors",
                  locale === "id"
                    ? "text-black font-bold"
                    : "text-gray-400 hover:text-black",
                )}>
                ID
              </button>
              <span className="text-gray-300">|</span>
              <button
                onClick={() => switchLanguage("en")}
                className={cn(
                  "transition-colors",
                  locale === "en"
                    ? "text-black font-bold"
                    : "text-gray-400 hover:text-black",
                )}>
                EN
              </button>
            </div>

            <Link href={"/profile"} className="hidden shrink-0 sm:flex">
              <Button variant="ghost" size="icon" className="rounded-full">
                <User className="h-5 w-5 text-gray-800" />
              </Button>
            </Link>

            {/* KOTAK PENCARIAN SHADCN (POPOVER) */}
            <Popover open={isSearchOpen} onOpenChange={setIsSearchOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={
                    locale === "id" ? "Cari produk" : "Search products"
                  }
                  className="h-9 w-9 shrink-0 rounded-full sm:h-10 sm:w-10">
                  <Search className="h-5 w-5 text-gray-800" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="mt-2 w-72 max-w-[calc(100vw-2rem)] p-3">
                <form
                  onSubmit={handleSearchSubmit}
                  className="flex items-center gap-2">
                  <Input
                    type="text"
                    placeholder="Search product..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-9 text-xs focus-visible:ring-1 focus-visible:ring-stone-400"
                    autoFocus
                  />
                  <Button
                    type="submit"
                    size="sm"
                    className="bg-[#b5956a] hover:bg-[#a07d55] text-white h-9 px-3">
                    <Search className="w-4 h-4" />
                  </Button>
                </form>
              </PopoverContent>
            </Popover>

            <div className="flex items-center gap-2">
              <Link href="/cart">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={locale === "id" ? "Keranjang" : "Cart"}
                  className="group relative h-9 w-9 shrink-0 rounded-full sm:h-10 sm:w-10">
                  <ShoppingBag className="h-5 w-5 text-gray-800" />

                  {totalItems > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#463b34] text-[10px] font-bold text-white transition-transform group-hover:scale-110">
                      {totalItems > 99 ? "99+" : totalItems}
                    </span>
                  )}
                </Button>
              </Link>
            </div>

            {/* --- BURGER MENU (MOBILE) --- */}
            <div className="shrink-0 xl:hidden">
              <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={locale === "id" ? "Buka menu" : "Open menu"}
                    className="h-9 w-9 shrink-0 rounded-full sm:h-10 sm:w-10">
                    <Menu className="h-6 w-6 text-gray-900" />
                  </Button>
                </SheetTrigger>

                <SheetContent
                  side="left"
                  className="w-[85vw] sm:w-87.5 flex flex-col h-full p-0">
                  <SheetHeader className="p-6 border-b border-gray-100">
                    <SheetTitle className="text-left flex items-center gap-3">
                      <Image
                        alt="Logo"
                        src={"/images/gg-nav-menu.webp"}
                        width={128}
                        height={80}
                      />
                    </SheetTitle>
                  </SheetHeader>

                  <nav className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-6">
                    {navLinks.map((link) => {
                      const isProduct = link.href === "/products";
                      const isActive = isActiveLink(link.href);

                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={closeMobileMenu}
                          aria-current={getAriaCurrent(link.href)}
                          className={cn(
                            "group flex shrink-0 items-center justify-between gap-3 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b5956a] focus-visible:ring-offset-2",
                            isProduct
                              ? "min-h-12 rounded-full bg-[#463b34] px-4 py-3 text-lg font-semibold text-white hover:bg-[#2f2722]"
                              : "rounded-md border-l-[3px] px-3 py-2 text-xl",
                            !isProduct &&
                              (isActive
                                ? "border-[#b5956a] bg-[#f4eee7] font-semibold text-[#463b34]"
                                : "border-transparent text-gray-800 hover:bg-stone-50 hover:text-[#463b34]"),
                            isProduct &&
                              isActive &&
                              "ring-2 ring-[#b5956a] ring-offset-2",
                          )}>
                          <span className="flex items-center gap-3">
                            {isProduct && (
                              <Package
                                aria-hidden="true"
                                className="h-5 w-5 shrink-0"
                              />
                            )}
                            {link.name}
                          </span>
                          {isProduct ? (
                            <ArrowRight
                              aria-hidden="true"
                              className="h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-0.5"
                            />
                          ) : (
                            <ChevronRight
                              aria-hidden="true"
                              className={cn(
                                "h-4 w-4 shrink-0 text-[#b5956a] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100",
                                isActive ? "opacity-100" : "opacity-0",
                              )}
                            />
                          )}
                        </Link>
                      );
                    })}
                  </nav>

                  <div className="p-6 bg-gray-50 border-t border-gray-100 space-y-4">
                    <Link
                      href="/profile"
                      onClick={closeMobileMenu}
                      className="flex items-center gap-4 text-sm font-medium text-gray-600 hover:text-black transition-colors bg-white p-3 rounded-md shadow-sm border border-gray-100">
                      <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                        <User className="w-4 h-4 text-gray-600" />
                      </div>

                      <span>{t("profile")}</span>
                    </Link>

                    <div className="flex items-center justify-between text-sm font-medium text-gray-500 px-1">
                      <div className="flex items-center gap-2">
                        <Globe className="w-4 h-4" />
                        <span>{t("language")}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            closeMobileMenu();
                            switchLanguage("id");
                          }}
                          className={
                            locale === "id"
                              ? "text-black font-bold"
                              : "hover:text-black"
                          }>
                          ID
                        </button>
                        <span className="text-gray-300">|</span>
                        <button
                          onClick={() => {
                            closeMobileMenu();
                            switchLanguage("en");
                          }}
                          className={
                            locale === "en"
                              ? "text-black font-bold"
                              : "hover:text-black"
                          }>
                          EN
                        </button>
                      </div>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

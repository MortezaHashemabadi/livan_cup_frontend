"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpLeft, Info } from "lucide-react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { useCategories, useProducts } from "@/lib/hooks/use-catalog";
import {
  flattenToVariants,
  type VariantListItem,
} from "@/lib/api/endpoints/catalog";
import PriceMatrixTable from "@/components/products/PriceMatrixTable";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

function startingPriceOf(item: VariantListItem): number {
  return item.variant.price_tiers.length
    ? Math.min(...item.variant.price_tiers.map((t) => parseFloat(t.unit_price)))
    : Infinity;
}

export default function PriceListPage() {
  const { data: categories = [], isLoading: loadingCategories } =
    useCategories();
  const { data: products = [], isLoading: loadingProducts } = useProducts();
  const [activeTab, setActiveTab] = useState<string | null>(null);

  const mainCategories = useMemo(
    () => categories.filter((c) => c.parent === null),
    [categories],
  );

  const variantItems = useMemo(() => flattenToVariants(products), [products]);

  const rootSlugOf = (categorySlug: string): string => {
    let current = categories.find((c) => c.slug === categorySlug);
    while (current && current.parent !== null) {
      const parent = categories.find((c) => c.id === current!.parent);
      if (!parent) break;
      current = parent;
    }
    return current?.slug ?? categorySlug;
  };

  // دسته‌بندی بر اساس کتگوری برگ (leaf) خودِ محصول — هر leaf یه جدول جدا می‌شه
  const itemsByLeaf = useMemo(() => {
    const map: Record<string, VariantListItem[]> = {};
    variantItems.forEach((item) => {
      const leafSlug = item.product.category_slug;
      if (!map[leafSlug]) map[leafSlug] = [];
      map[leafSlug].push(item);
    });
    Object.values(map).forEach((list) =>
      list.sort((a, b) => startingPriceOf(a) - startingPriceOf(b)),
    );
    return map;
  }, [variantItems]);

  // leaf-slug ها رو زیر تب دسته‌ی ریشه‌شون گروه می‌کنیم
  const leavesByRoot = useMemo(() => {
    const map: Record<string, string[]> = {};
    Object.keys(itemsByLeaf).forEach((leafSlug) => {
      const rootSlug = rootSlugOf(leafSlug);
      if (!map[rootSlug]) map[rootSlug] = [];
      map[rootSlug].push(leafSlug);
    });
    return map;
  }, [itemsByLeaf, categories]);

  const isLoading = loadingCategories || loadingProducts;
  const currentTab = activeTab ?? mainCategories[0]?.slug ?? "";

  return (
    <div className="pt-8 pb-20">
      <div className="max-w-5xl mx-auto px-6 lg:px-8">
        <div className="mb-10">
          <h1 className="font-display font-extrabold text-4xl md:text-5xl tracking-tight mb-4">
            لیست قیمت
          </h1>
          <p className="text-lg text-muted-foreground">
            قیمت محصولات بر اساس تیراژ سفارش متفاوت است؛ بازه‌ی قیمت هر واریانت
            را در جدول زیر می‌بینید.
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-6">
            <div className="flex gap-2.5">
              <Skeleton className="h-11 w-32 rounded-full" />
              <Skeleton className="h-11 w-32 rounded-full" />
            </div>
            <Skeleton className="h-72 w-full rounded-3xl" />
          </div>
        ) : mainCategories.length === 0 ? (
          <div className="rounded-3xl bg-white border border-border/70 p-10 text-center text-muted-foreground">
            دسته‌بندی‌ای یافت نشد.
          </div>
        ) : (
          <Tabs
            dir="rtl"
            value={currentTab}
            onValueChange={setActiveTab}
            className="gap-8"
          >
            <TabsPrimitive.List className="flex flex-wrap items-center gap-2.5">
              {mainCategories.map((cat) => {
                const isActive = currentTab === cat.slug;
                return (
                  <TabsPrimitive.Trigger
                    key={cat.id}
                    value={cat.slug}
                    className={`rounded-full px-6 py-2.5 text-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isActive
                        ? "bg-[#18181B] text-[#FFF8F0] font-semibold border border-[#18181B] shadow-sm"
                        : "bg-white text-foreground font-medium border border-border/80 shadow-xs hover:bg-[#F7F3EC]"
                    }`}
                  >
                    {cat.name}
                  </TabsPrimitive.Trigger>
                );
              })}
            </TabsPrimitive.List>

            {mainCategories.map((cat) => {
              const leafSlugs = leavesByRoot[cat.slug] ?? [];
              return (
                <TabsContent
                  key={cat.id}
                  value={cat.slug}
                  className="space-y-8"
                >
                  {leafSlugs.length === 0 ? (
                    <div className="rounded-3xl bg-white border border-border/70 p-10 text-center text-muted-foreground">
                      محصولی در این دسته یافت نشد.
                    </div>
                  ) : (
                    leafSlugs.map((leafSlug) => {
                      const leafCategory = categories.find(
                        (c) => c.slug === leafSlug,
                      );
                      const items = itemsByLeaf[leafSlug] ?? [];
                      const axes = leafCategory?.price_table_axes;

                      return (
                        <section
                          key={leafSlug}
                          dir="rtl"
                          className="rounded-3xl bg-white border border-border/70 shadow-[0_4px_24px_-6px_rgba(0,0,0,0.06)] overflow-hidden"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 sm:px-7 sm:py-5 border-b border-border/60 bg-secondary/35">
                            <h2 className="font-heading font-bold text-lg sm:text-xl text-foreground">
                              {leafCategory?.name ?? leafSlug}
                            </h2>
                            <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-medium text-muted-foreground border border-border/60">
                              واحد قیمت: تومان (کمترین تیراژ)
                            </span>
                          </div>

                          {axes ? (
                            <PriceMatrixTable items={items} axes={axes} />
                          ) : (
                            <Table>
                              <TableHeader>
                                <TableRow className="bg-[#F7F3EC] hover:bg-[#F7F3EC] border-b border-border/70">
                                  <TableHead className="text-right font-bold text-foreground px-6 py-3.5">
                                    نام محصول
                                  </TableHead>
                                  <TableHead className="text-right font-bold text-foreground px-6 py-3.5">
                                    مشخصات
                                  </TableHead>
                                  <TableHead className="text-right font-bold text-foreground px-6 py-3.5">
                                    شروع قیمت
                                  </TableHead>
                                  <TableHead className="text-left font-bold text-foreground px-6 py-3.5 w-24">
                                    جزئیات
                                  </TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {items.map((item) => {
                                  const { product, variant } = item;
                                  const variantLabel =
                                    variant.attribute_values
                                      .map((av) => av.value)
                                      .join(" · ");
                                  const startingPrice = variant.price_tiers
                                    .length
                                    ? Math.min(
                                        ...variant.price_tiers.map((t) =>
                                          parseFloat(t.unit_price),
                                        ),
                                      )
                                    : null;
                                  const href = `/products/${product.slug}?variant=${variant.id}`;
                                  return (
                                    <TableRow
                                      key={variant.id}
                                      className="border-b border-border/50 even:bg-[#FCFBF8] hover:bg-soft-blue/25 transition-colors"
                                    >
                                      <TableCell className="px-6 py-4 font-semibold text-foreground">
                                        <Link
                                          href={href}
                                          className="hover:text-cobalt transition-colors"
                                        >
                                          {product.name}
                                        </Link>
                                      </TableCell>
                                      <TableCell className="px-6 py-4 text-muted-foreground">
                                        {variantLabel || "—"}
                                      </TableCell>
                                      <TableCell className="px-6 py-4 font-semibold text-foreground tabular-nums">
                                        {startingPrice !== null ? (
                                          <>
                                            از{" "}
                                            {startingPrice.toLocaleString(
                                              "fa-IR",
                                            )}{" "}
                                            <span className="text-xs font-normal text-muted-foreground">
                                              تومان
                                            </span>
                                          </>
                                        ) : (
                                          <span className="text-muted-foreground/40">
                                            —
                                          </span>
                                        )}
                                      </TableCell>
                                      <TableCell className="px-6 py-4 text-left">
                                        <Link
                                          href={href}
                                          aria-label={`مشاهده ${product.name}`}
                                          className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-foreground hover:bg-cobalt hover:text-white transition-colors"
                                        >
                                          <span>مشاهده</span>
                                          <ArrowUpLeft className="h-3.5 w-3.5" />
                                        </Link>
                                      </TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          )}
                        </section>
                      );
                    })
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        )}

        <div className="mt-10 bg-white border border-border/70 rounded-3xl p-6 sm:p-7 text-sm text-muted-foreground space-y-2 shadow-xs">
          <div className="flex items-center gap-2 font-semibold text-foreground mb-2">
            <Info className="h-4 w-4 text-cobalt shrink-0" />
            <span>توضیحات</span>
          </div>
          <p>
            قیمت‌های جدول بر اساس کمترین تیراژ سفارش هر واریانت محاسبه شده و
            ممکن است با افزایش تعداد سفارش کاهش یابد.
          </p>
          <p>قیمت‌ها به تومان و بدون احتساب هزینه‌ی ارسال است.</p>
          <p>
            برای مشاهده‌ی جزئیات کامل و گزینه‌های هر محصول، روی نام یا قیمت آن
            کلیک کنید.
          </p>
        </div>
      </div>
    </div>
  );
}

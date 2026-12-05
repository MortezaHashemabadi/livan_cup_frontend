"use client";
import { useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Package } from "lucide-react";
import LazyImage from "@/components/ui/lazy-image";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories, useProducts } from "@/lib/hooks/use-catalog";
import type { Category } from "@/lib/api/endpoints/catalog";
import { resolveMediaUrl } from "@/lib/media";

function getCategorySortPriority(cat: Category): number {
  const name = cat.name.replace(/[\s\u200c]+/g, "").toLowerCase();
  const slug = cat.slug.toLowerCase();

  if (
    name.includes("لیوانکاغذی") ||
    slug.includes("paper-cup") ||
    slug.includes("paper_cup")
  ) {
    return 0;
  }
  if (name.includes("بگ") || slug.includes("bag")) {
    return 1;
  }
  if (
    name.includes("نگهدارنده") ||
    name.includes("هولدر") ||
    slug.includes("holder")
  ) {
    return 3;
  }
  return 2;
}

function getBentoSpanClass(index: number, total: number): string {
  if (index < 2) {
    // اگر فقط ۱ دسته باشد تمام عرض را بگیرد، در غیر این صورت دو کارت بزرگ ۲×۲
    return total === 1
      ? "md:col-span-4 md:row-span-2 min-h-[360px]"
      : "md:col-span-2 md:row-span-2 min-h-[360px]";
  }

  const smallIndex = index - 2;
  const smallTotal = total - 2;
  const remainder = smallTotal % 4;
  const lastRowCount = remainder === 0 ? 4 : remainder;
  const isLastRow = smallIndex >= smallTotal - lastRowCount;

  if (!isLastRow || lastRowCount === 4) {
    return "md:col-span-1 min-h-[220px]";
  }
  if (lastRowCount === 1) {
    return "md:col-span-4 min-h-[220px]";
  }
  if (lastRowCount === 2) {
    return "md:col-span-2 min-h-[220px]";
  }
  // lastRowCount === 3: دو کارت تک‌ستونه + کارت آخر دوستونه (مثل چیدمان ۵تایی بنتو)
  return smallIndex === smallTotal - 1
    ? "md:col-span-2 min-h-[220px]"
    : "md:col-span-1 min-h-[220px]";
}

export default function Categories() {
  const { data: categories = [], isLoading } = useCategories();
  const { data: products = [] } = useProducts();

  const displayCategories = useMemo(
    () =>
      categories
        .filter((c) => c.parent !== null)
        .sort((a, b) => getCategorySortPriority(a) - getCategorySortPriority(b)),
    [categories],
  );

  // استخراج حداقل تیراژ و کمترین قیمت واحد برای هر دسته از داده‌های محصولات بک‌اند
  const statsByCategorySlug = useMemo(() => {
    const map: Record<string, { minQty: number | null; minPrice: number | null }> =
      {};

    displayCategories.forEach((cat) => {
      const subtreeSlugs = new Set<string>([cat.slug]);
      const queue = [cat.id];
      while (queue.length > 0) {
        const id = queue.shift()!;
        categories.forEach((c) => {
          if (c.parent === id && !subtreeSlugs.has(c.slug)) {
            subtreeSlugs.add(c.slug);
            queue.push(c.id);
          }
        });
      }

      let minQty: number | null = null;
      let minPrice: number | null = null;

      products.forEach((product) => {
        if (!subtreeSlugs.has(product.category_slug)) return;
        product.variants.forEach((variant) => {
          variant.price_tiers.forEach((tier) => {
            if (Number.isFinite(tier.min_quantity)) {
              minQty =
                minQty === null
                  ? tier.min_quantity
                  : Math.min(minQty, tier.min_quantity);
            }
            const price = parseFloat(tier.unit_price);
            if (Number.isFinite(price)) {
              minPrice = minPrice === null ? price : Math.min(minPrice, price);
            }
          });
        });
      });

      map[cat.slug] = { minQty, minPrice };
    });

    return map;
  }, [categories, displayCategories, products]);

  if (!isLoading && displayCategories.length === 0) return null;

  return (
    <section className="py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-12 max-w-2xl md:mb-16"
        >
          <p className="mb-4 text-sm font-semibold text-cobalt">محصولات</p>
          <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            چی لازم داری؟
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            از لیوان و بگ تا دربوش و نگه‌دارنده؛ همه‌چیز برای بسته‌بندی برندت.
          </p>
        </motion.div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4 md:auto-rows-[260px]">
            <Skeleton className="md:col-span-2 md:row-span-2 min-h-[360px] rounded-[32px]" />
            <Skeleton className="md:col-span-2 md:row-span-2 min-h-[360px] rounded-[32px]" />
            <Skeleton className="md:col-span-1 min-h-[220px] rounded-[32px]" />
            <Skeleton className="md:col-span-1 min-h-[220px] rounded-[32px]" />
            <Skeleton className="md:col-span-2 min-h-[220px] rounded-[32px]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4 md:auto-rows-[260px]">
            {displayCategories.map((cat, i) => {
              const big = i < 2;
              const spanClass = getBentoSpanClass(i, displayCategories.length);
              const imgSrc = resolveMediaUrl(cat.image) ?? cat.image;
              const stats = statsByCategorySlug[cat.slug];
              const chips: string[] = [];
              if (big && stats) {
                if (stats.minQty !== null) {
                  chips.push(
                    `حداقل سفارش ${stats.minQty.toLocaleString("fa-IR")} عدد`,
                  );
                }
                if (stats.minPrice !== null) {
                  chips.push(
                    `از ${stats.minPrice.toLocaleString("fa-IR")} تومان`,
                  );
                }
              }

              return (
                <motion.div
                  key={cat.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.5, delay: i * 0.08 }}
                  className={spanClass}
                >
                  <Link
                    href={`/products?category=${cat.slug}`}
                    className="group relative block h-full w-full overflow-hidden rounded-[32px] bg-secondary"
                  >
                    {/* عکس با زوم آروم روی hover */}
                    {imgSrc ? (
                      <LazyImage
                        src={imgSrc}
                        alt={cat.name}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Package className="h-12 w-12 text-muted-foreground/20" />
                      </div>
                    )}

                    {/* گرادیان تیره از پایین برای خوانایی متن */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

                    {/* محتوا */}
                    <div
                      className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 ${
                        big ? "p-7 md:p-8" : "p-5 md:p-6"
                      }`}
                    >
                      <div>
                        {big && chips.length > 0 && (
                          <div className="mb-3 flex flex-wrap gap-2">
                            {chips.map((t) => (
                              <span
                                key={t}
                                className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                        <h3
                          className={`font-heading font-bold text-white ${
                            big ? "text-2xl md:text-3xl" : "text-lg md:text-xl"
                          }`}
                        >
                          {cat.name}
                        </h3>
                        {big && cat.description && (
                          <p className="mt-1.5 text-sm text-white/75">
                            {cat.description}
                          </p>
                        )}
                      </div>

                      {/* فلش */}
                      <span
                        className={`flex shrink-0 items-center justify-center rounded-full bg-white text-foreground transition-all duration-300 group-hover:bg-cobalt group-hover:text-white ${
                          big ? "h-12 w-12" : "h-10 w-10"
                        }`}
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

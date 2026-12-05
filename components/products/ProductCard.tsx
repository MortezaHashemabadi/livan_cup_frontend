"use client";
import LazyImage from "@/components/ui/lazy-image";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-context";
import {
  getVariantImage,
  getVariantHoverImage,
  isNewVariant,
  type VariantListItem,
} from "@/lib/api/endpoints/catalog";

const NEXT_PUBLIC_MEDIA_URL =
  process.env.NEXT_PUBLIC_MEDIA_URL ?? "http://127.0.0.1:8000";

// حداکثر تعداد چیپ مشخصات روی عکس
const MAX_CHIPS = 3;

export default function ProductCard({ item }: { item: VariantListItem }) {
  const { product, variant } = item;
  const { addItem } = useCart();
  const image = getVariantImage(variant);
  const hoverImage = getVariantHoverImage(variant);
  const startingPrice = variant.price_tiers.length
    ? Math.min(...variant.price_tiers.map((t) => parseFloat(t.unit_price)))
    : null;
  const minQty = variant.price_tiers[0]?.min_quantity ?? null;
  const chips = variant.attribute_values
    .map((av) => av.value)
    .filter(Boolean)
    .slice(0, MAX_CHIPS);
  const isInStock = variant.stock_status === "in_stock";
  const isComingSoon = variant.stock_status === "coming_soon";
  const isNew = isNewVariant(variant);

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isInStock) return;
    addItem(variant.id, minQty ?? 1);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="group"
    >
      <Link
        href={`/products/${product.slug}?variant=${variant.id}`}
        className="block"
      >
        <div className="rounded-3xl bg-cream overflow-hidden mb-4 aspect-square relative">
          {image ? (
            <>
              <LazyImage
                src={`${NEXT_PUBLIC_MEDIA_URL}${image}`}
                alt={product.name}
                className={`w-full h-full object-cover transition-opacity duration-500 ${
                  hoverImage
                    ? "group-hover:opacity-0"
                    : "transition-transform group-hover:scale-105"
                }`}
              />
              {hoverImage && (
                <LazyImage
                  src={`${NEXT_PUBLIC_MEDIA_URL}${hoverImage}`}
                  alt={product.name}
                  skeleton={false}
                  fade={false}
                  className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ShoppingBag className="w-12 h-12 text-muted-foreground/20" />
            </div>
          )}

          {/* ستون بالای عکس: اول چیپ‌های مشخصات، بعد برچسب‌های وضعیت */}
          <div className="absolute inset-x-4 top-4 z-10 flex flex-col items-start gap-2">
            {chips.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {chips.map((c) => (
                  <span
                    key={c}
                    className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-foreground shadow-sm backdrop-blur-sm"
                  >
                    {c}
                  </span>
                ))}
              </div>
            )}

            {!isInStock && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  isComingSoon
                    ? "bg-soft-peach text-orange-700"
                    : "bg-destructive text-white"
                }`}
              >
                {isComingSoon ? "به‌زودی موجود می‌شود" : "ناموجود"}
              </span>
            )}

            {isNew && (
              <span className="rounded-full bg-cobalt px-3 py-1 text-xs font-semibold text-white">
                جدید
              </span>
            )}
          </div>

          {isInStock && (
            <div className="absolute bottom-4 left-4 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
              <Button
                onClick={handleAdd}
                size="sm"
                className="!bg-white !text-foreground !border-none !shadow-lg hover:!bg-white rounded-full h-10 px-5 text-xs font-medium shadow-lg cursor-pointer"
              >
                افزودن به سبد
              </Button>
            </div>
          )}
        </div>

        <div className="px-1">
          <h3 className="font-heading font-semibold text-base mb-2 group-hover:text-cobalt transition-colors">
            {product.name}
          </h3>
          {startingPrice !== null && (
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="font-heading font-bold text-lg">
                از {startingPrice.toLocaleString("fa-IR")} تومان
              </span>
              <span className="text-xs text-muted-foreground">/ عدد</span>
            </div>
          )}
          {minQty !== null && (
            <p className="mt-1 text-xs text-muted-foreground">
              حداقل سفارش {minQty.toLocaleString("fa-IR")} عدد
            </p>
          )}
        </div>
      </Link>
    </motion.div>
  );
}

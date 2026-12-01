"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import ReviewsSection from "@/components/products/ReviewsSection";
import {
  ShoppingBag,
  ArrowLeft,
  ArrowUpLeft,
  Images,
  Sparkles,
  Loader2,
  Check,
  Upload,
  X,
  Users,
} from "lucide-react";
import RecommendedProducts from "@/components/products/RecommendedProducts";
import ColorPickerInput from "@/components/products/ColorPickerInput";
import QuantityInput from "@/components/products/QuantityInput";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from "@/components/ui/carousel";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useCategories, useProduct } from "@/lib/hooks/use-catalog";
import {
  getAttributeGroups,
  getPairwiseReachableValues,
  getBlockingAttributes,
  findVariant,
  getUnitPrice,
  getVariantImage,
  getDefaultChoiceId,
  getMinQuantity,
  type Category,
  type OptionGroup,
} from "@/lib/api/endpoints/catalog";
import { useSearchParams } from "next/navigation";
import { useCart } from "@/lib/cart-context";
import { resolveMediaUrl } from "@/lib/media";
import { useDesigns } from "@/lib/hooks/use-designs";
import { FolderOpen, Wand2 } from "lucide-react";

const NEXT_PUBLIC_MEDIA_URL =
  process.env.NEXT_PUBLIC_MEDIA_URL ?? "http://127.0.0.1:8000";

const stylePresets = [
  {
    id: "minimal_cafe",
    name: "کافه مینیمال",
    prompt: "طراحی مینیمال با رنگ‌های خاکی ملایم و تایپوگرافی مدرن.",
  },
  {
    id: "modern_geometric",
    name: "هندسی مدرن",
    prompt: "الگوهای هندسی پررنگ با رنگ‌های پاستلی، سبک انتزاعی معاصر.",
  },
  {
    id: "vintage_coffee",
    name: "رترو",
    prompt: "برندینگ قهوه‌خانه‌ی قدیمی با تایپوگرافی وینتیج و رنگ قهوه‌ای گرم.",
  },
  {
    id: "luxury_gold",
    name: "لوکس طلایی",
    prompt: "طراحی پرمیوم با جزئیات فویل طلایی و پس‌زمینه‌ی سرمه‌ای.",
  },
  {
    id: "japanese_minimal",
    name: "ژاپنی",
    prompt: "سبک وابی‌سابی با شکوفه‌ی گیلاس و رنگ‌های ملایم طبیعی.",
  },
  {
    id: "botanical",
    name: "گیاهی",
    prompt: "نقاشی‌های دستی گیاهی با برگ و گل در تن‌های سبز کم‌رنگ.",
  },
];

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold text-muted-foreground/50 uppercase tracking-wider mb-3">
      {children}
    </p>
  );
}

function resolveGalleryTag(
  categoryName: string,
  categorySlug: string,
  categories: Category[],
): string {
  let current = categories.find((c) => c.slug === categorySlug);
  while (current && current.parent !== null) {
    const parent = categories.find((c) => c.id === current!.parent);
    if (!parent) break;
    current = parent;
  }

  const rootSlug = (current?.slug ?? categorySlug).toLowerCase();
  const rootName = current?.name ?? categoryName;

  if (
    rootSlug === "bag" ||
    rootSlug.includes("bag") ||
    rootName.includes("بگ") ||
    categoryName.includes("بگ")
  ) {
    return "bag";
  }
  if (
    rootSlug === "livan" ||
    rootSlug.includes("livan") ||
    rootSlug.includes("cup") ||
    rootName.includes("لیوان") ||
    categoryName.includes("لیوان")
  ) {
    return "livan";
  }
  return rootSlug;
}

const displayImageRef = { current: null as string | null };

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const variantIdFromUrl = searchParams.get("variant");
  const { data: product, isLoading } = useProduct(slug);
  const { data: categories = [] } = useCategories();
  const { addItem } = useCart();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selected, setSelected] = useState<Record<string, string>>({});
  const [selectedOptions, setSelectedOptions] = useState<
    Record<number, number>
  >({});
  const [fabricColor, setFabricColor] = useState("تک رنگ روشن");
  const [printColor, setPrintColor] = useState("");
  const [topColor, setTopColor] = useState("");
  const [bottomColor, setBottomColor] = useState("");
  const [hintKey, setHintKey] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(100);
  const { data: savedDesigns = [] } = useDesigns();
  const [selectedDesignId, setSelectedDesignId] = useState<number | null>(null);
  // طراحی
  const [designMode, setDesignMode] = useState<
    "ai" | "upload" | "consultation"
  >("ai");
  const [isGenerating, setIsGenerating] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [uploadedPreviews, setUploadedPreviews] = useState<string[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    if (!product) return;
    const target = variantIdFromUrl
      ? product.variants.find((v) => v.id === Number(variantIdFromUrl))
      : null;
    const fallback =
      product.variants.find((v) => v.stock_status === "in_stock") ||
      product.variants[0];
    const chosen = target || fallback;
    if (chosen) {
      const initial: Record<string, string> = {};
      chosen.attribute_values.forEach((av) => {
        initial[av.attribute_slug] = av.value;
      });
      setSelected(initial);
      setQuantity(getMinQuantity(chosen) ?? 100);
    }
  }, [product, variantIdFromUrl]);

  // با تغییر ترکیب (سایز/گرماژ/فرم) تعداد هیچ‌وقت زیر حداقل سفارش واریانت جدید نماند
  useEffect(() => {
    if (!product) return;
    const variant = findVariant(product, selected);
    const min = variant ? getMinQuantity(variant) : null;
    if (min !== null) setQuantity((q) => (q < min ? min : q));
  }, [product, selected]);

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("فایل تصویری انتخاب کنید");
      return;
    }
    setUploadedFiles((prev) => [...prev, file]);
    setUploadedPreviews((prev) => [...prev, URL.createObjectURL(file)]);
  };

  if (isLoading) {
    return (
      <div className="pt-8 pb-20 max-w-7xl mx-auto px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16">
          <Skeleton className="aspect-square rounded-[40px]" />
          <div className="space-y-4 pt-8">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="pt-8 pb-20 text-center">
        <p className="text-muted-foreground mb-4">محصول پیدا نشد</p>
        <Link href="/products" className="text-cobalt hover:underline">
          بازگشت به محصولات
        </Link>
      </div>
    );
  }

  const attributeGroups = getAttributeGroups(product);
  const availableGroups = getAttributeGroups(product, selected);
  const pairwiseReachable = getPairwiseReachableValues(product, selected);
  const matchedVariant = findVariant(product, selected);
  const getEffectiveChoiceId = (group: OptionGroup): number | undefined => {
    if (selectedOptions[group.id] !== undefined)
      return selectedOptions[group.id];
    return getDefaultChoiceId(group);
  };
  const baseUnitPrice = matchedVariant
    ? getUnitPrice(matchedVariant, quantity)
    : null;
  const optionTotal = matchedVariant
    ? matchedVariant.option_groups.reduce((sum, g) => {
        const choice = g.choices.find((c) => c.id === getEffectiveChoiceId(g));
        return sum + (choice ? parseFloat(choice.price_modifier) : 0);
      }, 0)
    : 0;
  const unitPrice = baseUnitPrice !== null ? baseUnitPrice + optionTotal : null;
  const totalPrice = unitPrice !== null ? unitPrice * quantity : null;

  const minQuantity = matchedVariant ? getMinQuantity(matchedVariant) : null;
  const belowMinimum = minQuantity !== null && quantity < minQuantity;
  const chosenName = (groupName: string) => {
    const group = matchedVariant?.option_groups.find(
      (g) => g.name === groupName,
    );
    if (!group) return undefined;
    return group.choices.find((c) => c.id === getEffectiveChoiceId(group))
      ?.name;
  };
  const hasColorCountGroup = !!matchedVariant?.option_groups.some(
    (g) => g.name === "تعداد رنگ",
  );
  const isTwoColor = chosenName("تعداد رنگ") === "دو رنگ";
  const usesCustomPrintColor = chosenName("رنگ چاپ") === "معمولی";

  const variantImages = matchedVariant
    ? [...matchedVariant.images].sort((a, b) => a.order - b.order)
    : [];

  const handleSelect = (groupSlug: string, value: string) => {
    const next = { ...selected, [groupSlug]: value };
    if (!findVariant(product, next)) return;
    setSelected(next);
  };

  const handleAddToCart = async () => {
    if (!matchedVariant) return;
    if (matchedVariant.stock_status !== "in_stock") {
      toast.error("این ترکیب در حال حاضر موجود نیست");
      return;
    }
    if (belowMinimum && minQuantity !== null) {
      toast.error(
        `حداقل سفارش این محصول ${minQuantity.toLocaleString("fa-IR")} عدد است`,
      );
      return;
    }
    if (unitPrice === null) {
      toast.error("برای این تعداد قیمتی ثبت نشده است");
      return;
    }
    if (isTwoColor && (!topColor.trim() || !bottomColor.trim())) {
      toast.error("رنگ بالا و پایین بگ را مشخص کنید");
      return;
    }

    const selectedOptionIds = matchedVariant.option_groups
      .map((g) => getEffectiveChoiceId(g))
      .filter((id): id is number => id !== undefined);

    // فقط رنگ‌هایی که برای انتخاب فعلی معنی دارند ارسال می‌شوند
    const singleFabricColor =
      hasColorCountGroup && !isTwoColor
        ? fabricColor.trim() || undefined
        : undefined;
    const top = isTwoColor ? topColor.trim() : undefined;
    const bottom = isTwoColor ? bottomColor.trim() : undefined;
    const customPrintColor = usesCustomPrintColor
      ? printColor.trim() || undefined
      : undefined;

    // طرح ذخیره‌شده فقط در حالت «طرح‌های ذخیره‌شده» و فایل فقط در حالت «آپلود»
    const design =
      designMode === "ai" ? (selectedDesignId ?? undefined) : undefined;
    const files: (File | undefined)[] =
      designMode === "upload" && uploadedFiles.length > 0
        ? uploadedFiles
        : [undefined];

    try {
      // برای هر فایل یک آیتم جدا؛ پشت‌سرهم تا سبد هم‌زمان ساخته نشود
      for (const file of files) {
        await addItem(
          matchedVariant.id,
          quantity,
          design,
          file,
          selectedOptionIds,
          singleFabricColor,
          customPrintColor,
          top,
          bottom,
        );
      }
    } catch {
      return; // پیام خطا را cart-context نشان داده است
    }
    if (designMode === "consultation") {
      sessionStorage.setItem("needs_design_consultation", "1");
    }
  };

  const galleryTag = resolveGalleryTag(
    product.category,
    product.category_slug,
    categories,
  );
  const galleryLabel =
    galleryTag === "bag"
      ? "مشاهده نمونه طرح‌های بگ"
      : galleryTag === "livan"
        ? "مشاهده نمونه طرح‌های لیوان"
        : "مشاهده نمونه طرح‌ها در گالری";
  const galleryHref = galleryTag
    ? `/gallery?tag=${encodeURIComponent(galleryTag)}`
    : "/gallery";

  return (
    <div className="pt-8 pb-20">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex justify-end">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
          >
            بازگشت به محصولات
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 xl:gap-16 items-start">
          <div className="lg:sticky lg:top-28 space-y-5 lg:max-w-md">
            <div className="relative rounded-[40px] bg-cream overflow-hidden">
              <Carousel opts={{ direction: "rtl" }} className="w-full">
                <CarouselContent className="ms-0">
                  {variantImages.length > 0 ? (
                    variantImages.map((img) => (
                      <CarouselItem key={img.id} className="ps-0">
                        <img
                          src={`${NEXT_PUBLIC_MEDIA_URL}${img.image}`}
                          alt={img.alt_text || product.name}
                          className="w-full aspect-square object-cover"
                        />
                      </CarouselItem>
                    ))
                  ) : (
                    <CarouselItem className="ps-0">
                      <div className="w-full aspect-square flex items-center justify-center">
                        <ShoppingBag className="w-16 h-16 text-muted-foreground/20" />
                      </div>
                    </CarouselItem>
                  )}
                </CarouselContent>
                {variantImages.length > 1 && (
                  <>
                    <CarouselPrevious className="!start-auto !inset-y-auto !top-1/2 !-translate-y-1/2 !right-3 !bg-white !text-foreground !border-none !shadow-lg hover:!bg-white" />
                    <CarouselNext className="!end-auto !inset-y-auto !top-1/2 !-translate-y-1/2 !left-3 !bg-white !text-foreground !border-none !shadow-lg hover:!bg-white" />
                  </>
                )}
              </Carousel>

              {matchedVariant?.stock_status === "out_of_stock" && (
                <div className="absolute top-5 right-5 bg-destructive text-white rounded-full px-3 py-1.5 text-xs font-semibold">
                  ناموجود
                </div>
              )}

              {isGenerating && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute inset-0 bg-white/60 backdrop-blur-sm flex flex-col items-center justify-center gap-3"
                >
                  <Loader2 className="w-8 h-8 text-cobalt animate-spin" />
                  <p className="text-sm font-medium text-foreground">
                    در حال ساخت طرح…
                  </p>
                </motion.div>
              )}
            </div>

            <Link
              href={galleryHref}
              className="group flex items-center justify-between gap-4 rounded-3xl bg-white border border-border/70 px-5 py-4 shadow-2xs hover:border-cobalt/40 hover:bg-soft-blue/20 transition-all duration-200"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="h-11 w-11 rounded-2xl bg-cobalt/10 text-cobalt flex items-center justify-center shrink-0 group-hover:bg-cobalt group-hover:text-white transition-colors">
                  <Images className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-heading font-semibold text-sm text-foreground truncate">
                    {galleryLabel}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">
                    الهام از طرح‌های اجراشده در گالری
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-cobalt shrink-0">
                <span>گالری</span>
                <ArrowUpLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>

            {matchedVariant && (
              <div className="bg-secondary rounded-3xl p-6">
                <h3 className="font-heading font-semibold text-sm mb-4">
                  تعرفه‌ی پله‌ای
                </h3>
                <div className="space-y-2">
                  {matchedVariant.price_tiers.map((tier, i) => {
                    const isActive =
                      quantity >= tier.min_quantity &&
                      (tier.max_quantity === null ||
                        quantity <= tier.max_quantity);
                    const rangeLabel =
                      tier.max_quantity === null
                        ? `${tier.min_quantity.toLocaleString("fa-IR")}+ عدد`
                        : `${tier.min_quantity.toLocaleString("fa-IR")} – ${tier.max_quantity.toLocaleString("fa-IR")} عدد`;
                    return (
                      <div
                        key={i}
                        className={`flex items-center justify-between px-4 py-3 rounded-2xl ${isActive ? "bg-cobalt/10 border border-cobalt/20" : "bg-background/60"}`}
                      >
                        <span className="text-sm text-muted-foreground">
                          {rangeLabel}
                        </span>
                        <span
                          className={`font-heading font-bold text-sm ${isActive ? "text-cobalt" : "text-foreground"}`}
                        >
                          {(
                            parseFloat(tier.unit_price) + optionTotal
                          ).toLocaleString("fa-IR")}{" "}
                          تومان
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="bg-white rounded-3xl border border-border/50 p-6 space-y-5">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">
                    قیمت واحد
                  </p>
                  <p className="font-display font-extrabold text-3xl">
                    {unitPrice !== null
                      ? `${unitPrice.toLocaleString("fa-IR")} تومان`
                      : "تعیین نشده"}
                  </p>
                </div>
                <QuantityInput
                  value={quantity}
                  min={minQuantity ?? 1}
                  step={50}
                  onChange={setQuantity}
                />
              </div>

              {belowMinimum && minQuantity !== null && (
                <p className="text-xs text-destructive">
                  حداقل سفارش این محصول {minQuantity.toLocaleString("fa-IR")}{" "}
                  عدد است
                </p>
              )}

              <Button
                onClick={handleAddToCart}
                disabled={
                  !matchedVariant ||
                  matchedVariant.stock_status !== "in_stock" ||
                  belowMinimum ||
                  unitPrice === null
                }
                className={`w-full rounded-full h-14 font-medium text-base shadow-none ${
                  matchedVariant?.stock_status === "coming_soon"
                    ? "bg-soft-peach text-orange-700 hover:bg-soft-peach/90"
                    : matchedVariant?.stock_status === "out_of_stock"
                      ? "bg-destructive/10 text-destructive hover:bg-destructive/10"
                      : "bg-foreground hover:bg-foreground/90 text-background"
                }`}
              >
                {matchedVariant?.stock_status === "coming_soon" ? (
                  "به‌زودی موجود می‌شود"
                ) : matchedVariant?.stock_status === "out_of_stock" ? (
                  "ناموجود"
                ) : (
                  <>
                    <ShoppingBag className="w-5 h-5 ml-2" />
                    افزودن به سبد{" "}
                    {totalPrice !== null &&
                      `— ${totalPrice.toLocaleString("fa-IR")} تومان`}
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-7">
            <div>
              <Badge className="bg-cobalt/10 text-cobalt border-0 rounded-full px-3 py-1 mb-3">
                <Sparkles className="w-3 h-3 ml-1" />
                {product.category}
              </Badge>
              <h1 className="font-display font-extrabold text-3xl md:text-4xl tracking-tight mb-3">
                {product.name}
              </h1>
              {(matchedVariant?.description?.trim() || product.description) && (
                <p className="text-muted-foreground leading-relaxed">
                  {matchedVariant?.description?.trim() || product.description}
                </p>
              )}
              {product.features.length > 0 && (
                <ul className="grid sm:grid-cols-1 gap-3 mt-5">
                  {product.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm ">
                      <Check className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-secondary/40 rounded-3xl p-6">
              <SectionLabel>تنظیمات سفارش</SectionLabel>
              <div className="flex flex-wrap gap-x-8 gap-y-5">
                {attributeGroups.map((group) => (
                  <div key={group.slug} className="min-w-[140px]">
                    <p className="text-sm font-medium mb-2.5">{group.label}</p>
                    <div className="flex flex-wrap gap-2">
                      {group.values
                        .filter(
                          (value) =>
                            pairwiseReachable[group.slug]?.has(value) ?? true,
                        )
                        .map((value) => {
                          const isAvailable =
                            availableGroups
                              .find((g) => g.slug === group.slug)
                              ?.values.includes(value) ?? false;
                          const key = `${group.slug}-${value}`;
                          const blockers = !isAvailable
                            ? getBlockingAttributes(
                                product,
                                selected,
                                group.slug,
                                value,
                              )
                            : [];
                          const hintText =
                            blockers.length > 0
                              ? `در ${blockers.map((b) => b.value).join(" و ")} موجود نیست`
                              : "با این ترکیب موجود نیست";
                          return (
                            <div key={value} className="relative">
                              {hintKey === key && (
                                <div className="absolute -top-9 right-1/2 translate-x-1/2 whitespace-nowrap bg-foreground text-background text-xs px-3 py-1.5 rounded-lg z-10">
                                  {hintText}
                                </div>
                              )}
                              <button
                                onMouseEnter={() =>
                                  !isAvailable && setHintKey(key)
                                }
                                onMouseLeave={() => setHintKey(null)}
                                onClick={() => {
                                  if (!isAvailable) {
                                    setHintKey(key);
                                    return;
                                  }
                                  handleSelect(group.slug, value);
                                }}
                                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                                  !isAvailable
                                    ? "bg-secondary/40 text-muted-foreground/30 cursor-not-allowed"
                                    : selected[group.slug] === value
                                      ? "bg-foreground text-background"
                                      : "bg-secondary text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                {value}
                              </button>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>
              {matchedVariant && (
                <p className="text-xs text-muted-foreground/50">
                  کد محصول: {matchedVariant.sku}
                </p>
              )}
            </div>
            {matchedVariant &&
              matchedVariant.option_groups.length > 0 &&
              (() => {
                const priorityOrder = ["نوع دستگیره", "تعداد رنگ", "رنگ چاپ"];
                const orderedGroups = [
                  ...priorityOrder
                    .map((name) =>
                      matchedVariant.option_groups.find((g) => g.name === name),
                    )
                    .filter((g): g is NonNullable<typeof g> => !!g),
                  ...matchedVariant.option_groups.filter(
                    (g) => !priorityOrder.includes(g.name),
                  ),
                ];
                return (
                  <div className="bg-secondary/40 rounded-3xl p-6 space-y-6">
                    <SectionLabel>گزینه‌های تولید</SectionLabel>
                    {orderedGroups.map((group) => {
                      const renderChoices = () => (
                        <>
                          <p className="text-sm font-medium mb-2.5">
                            {group.name}
                            {group.is_required && (
                              <span className="text-destructive"> *</span>
                            )}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {group.choices.map((choice) => (
                              <button
                                key={choice.id}
                                onClick={() =>
                                  setSelectedOptions((prev) => ({
                                    ...prev,
                                    [group.id]: choice.id,
                                  }))
                                }
                                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                                  getEffectiveChoiceId(group) === choice.id
                                    ? "bg-foreground text-background"
                                    : "bg-secondary text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                {choice.name}
                                {parseFloat(choice.price_modifier) !== 0 && (
                                  <span className="opacity-70">
                                    {" "}
                                    (
                                    {parseFloat(choice.price_modifier) > 0
                                      ? "+"
                                      : ""}
                                    {parseFloat(
                                      choice.price_modifier,
                                    ).toLocaleString("fa-IR")}
                                    )
                                  </span>
                                )}
                              </button>
                            ))}
                          </div>
                        </>
                      );

                      if (group.name === "تعداد رنگ") {
                        return (
                          <div
                            key={group.id}
                            className="grid grid-cols-2 gap-4"
                          >
                            <div>{renderChoices()}</div>
                            <div>
                              {isTwoColor ? (
                                <div className="space-y-3">
                                  <div>
                                    <p className="text-sm font-medium mb-2.5">
                                      رنگ پارچه بالا
                                    </p>
                                    <ColorPickerInput
                                      value={topColor}
                                      onChange={setTopColor}
                                      placeholder="مثلاً مشکی"
                                    />
                                  </div>
                                  <div>
                                    <p className="text-sm font-medium mb-2.5">
                                      رنگ پارچه پایین
                                    </p>
                                    <ColorPickerInput
                                      value={bottomColor}
                                      onChange={setBottomColor}
                                      placeholder="مثلاً سفید"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <p className="text-sm font-medium mb-2.5">
                                    رنگ پارچه
                                  </p>
                                  <ColorPickerInput
                                    value={fabricColor}
                                    onChange={setFabricColor}
                                    placeholder="مثلاً سرمه‌ای"
                                  />
                                </>
                              )}
                            </div>
                          </div>
                        );
                      }

                      if (group.name === "رنگ چاپ") {
                        const showPrintColor =
                          group.choices.find(
                            (c) => c.id === getEffectiveChoiceId(group),
                          )?.name === "معمولی";
                        return (
                          <div
                            key={group.id}
                            className="grid grid-cols-1 gap-4"
                          >
                            <div>{renderChoices()}</div>
                            {showPrintColor && (
                              <div>
                                <p className="text-sm font-medium mb-2.5">
                                  رنگ چاپ دلخواه
                                </p>
                                <ColorPickerInput
                                  value={printColor}
                                  onChange={setPrintColor}
                                  placeholder="مثلاً قرمز"
                                />
                              </div>
                            )}
                          </div>
                        );
                      }

                      return <div key={group.id}>{renderChoices()}</div>;
                    })}
                  </div>
                );
              })()}
            <div className="bg-secondary/40 rounded-3xl overflow-hidden">
              <div className="px-6 pt-6 pb-4">
                <SectionLabel>گزینه‌های طراحی</SectionLabel>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    {
                      mode: "ai",
                      icon: FolderOpen,
                      title: "طرح‌های ذخیره‌شده",
                      desc: "از طرح‌های قبلی استفاده کن",
                    },
                    {
                      mode: "upload",
                      icon: Upload,
                      title: "آپلود طرح",
                      desc: "فایل آماده خودت را آپلود کن",
                    },
                    {
                      mode: "consultation",
                      icon: Users,
                      title: "مشاوره طراحی",
                      desc: "تیم طراحی بعد از ثبت سفارش با شما تماس می‌گیرد",
                    },
                  ].map(({ mode, icon: Icon, title, desc }) => (
                    <button
                      key={mode}
                      onClick={() => setDesignMode(mode as any)}
                      className={`relative rounded-2xl p-4 text-right transition-all duration-200 border-2 ${
                        designMode === mode
                          ? "border-cobalt bg-white shadow-sm"
                          : "border-transparent bg-secondary/60 hover:bg-secondary"
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2.5 ${
                          designMode === mode ? "bg-cobalt/10" : "bg-secondary"
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 ${
                            designMode === mode
                              ? "text-cobalt"
                              : "text-muted-foreground"
                          }`}
                        />
                      </div>

                      <p
                        className={`text-sm font-semibold mb-0.5 ${
                          designMode === mode
                            ? "text-foreground"
                            : "text-muted-foreground"
                        }`}
                      >
                        {title}
                      </p>

                      <p className="text-xs text-muted-foreground leading-snug">
                        {desc}
                      </p>

                      {designMode === mode && (
                        <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-cobalt flex items-center justify-center">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <AnimatePresence mode="wait">
                {designMode === "ai" && (
                  <motion.div
                    key="designs-panel"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="px-6 pb-6 pt-4 border-t border-border/30">
                      <div className="rounded-2xl bg-white border border-border/50 p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-muted-foreground">
                            طرح مورد نظر را انتخاب کنید
                          </p>
                          <Link
                            href="/designer"
                            className="flex items-center gap-1 text-xs font-medium text-cobalt hover:opacity-80 transition-opacity"
                          >
                            <Wand2 className="w-3 h-3" />
                            طرح جدید
                          </Link>
                        </div>

                        {savedDesigns.length === 0 ? (
                          <div className="text-center py-8">
                            <FolderOpen className="w-8 h-8 text-muted-foreground/20 mx-auto mb-3" />
                            <p className="text-sm text-muted-foreground mb-4">
                              هنوز طرحی ذخیره نشده
                            </p>
                            <Link href="/designer">
                              <Button
                                variant="outline"
                                size="sm"
                                className="rounded-full gap-2"
                              >
                                <Wand2 className="w-3.5 h-3.5" />
                                تولید طرح با هوش مصنوعی
                              </Button>
                            </Link>
                          </div>
                        ) : (
                          <div className="grid grid-cols-3 gap-3">
                            {savedDesigns.map((design) => (
                              <button
                                key={design.id}
                                onClick={() =>
                                  setSelectedDesignId(
                                    selectedDesignId === design.id
                                      ? null
                                      : design.id,
                                  )
                                }
                                className={`relative group rounded-2xl overflow-hidden aspect-square border-2 transition-all duration-200 ${
                                  selectedDesignId === design.id
                                    ? "border-cobalt shadow-sm"
                                    : "border-transparent hover:border-cobalt/30"
                                }`}
                              >
                                {design.thumbnail ? (
                                  <img
                                    src={resolveMediaUrl(design.thumbnail)}
                                    alt={design.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-secondary flex items-center justify-center">
                                    <Wand2 className="w-5 h-5 text-muted-foreground/30" />
                                  </div>
                                )}
                                {selectedDesignId === design.id && (
                                  <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-cobalt flex items-center justify-center">
                                    <Check className="w-3 h-3 text-white" />
                                  </div>
                                )}
                                <div className="absolute bottom-0 left-0 right-0 bg-foreground/60 px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <p className="text-[9px] text-white truncate">
                                    {design.name || "بدون نام"}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}

                {designMode === "upload" && (
                  <motion.div
                    key="upload-panel"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="px-6 pb-6 pt-4 border-t border-border/30 space-y-4">
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDragOver(true);
                        }}
                        onDragLeave={() => setIsDragOver(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDragOver(false);
                          Array.from(e.dataTransfer.files).forEach(
                            handleFileSelect,
                          );
                        }}
                        onClick={() => fileInputRef.current?.click()}
                        className={`rounded-2xl border-2 border-dashed p-8 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all duration-200 ${isDragOver ? "border-cobalt bg-cobalt/5" : "border-border/50 bg-white hover:border-cobalt/40 hover:bg-secondary/30"}`}
                      >
                        <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center">
                          <Upload className="w-5 h-5 text-muted-foreground" />
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-medium mb-0.5">
                            فایل‌ها را رها کنید
                          </p>
                          <p className="text-xs text-muted-foreground">
                            یا کلیک کنید · PNG, JPG, SVG · چند فایل
                          </p>
                        </div>
                      </div>

                      {uploadedPreviews.length > 0 && (
                        <div className="grid grid-cols-3 gap-3">
                          {uploadedPreviews.map((preview, i) => (
                            <div key={i} className="relative group">
                              <div className="rounded-2xl overflow-hidden aspect-square bg-cream">
                                <img
                                  src={preview}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <button
                                onClick={() => {
                                  setUploadedFiles((prev) =>
                                    prev.filter((_, j) => j !== i),
                                  );
                                  setUploadedPreviews((prev) =>
                                    prev.filter((_, j) => j !== i),
                                  );
                                }}
                                className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-foreground/80 text-background flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <X className="w-3 h-3" />
                              </button>
                              <p className="text-[10px] text-muted-foreground mt-1 truncate">
                                {uploadedFiles[i]?.name}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          Array.from(e.target.files || []).forEach(
                            handleFileSelect,
                          );
                          e.target.value = "";
                        }}
                      />
                    </div>
                  </motion.div>
                )}
                {designMode === "consultation" && (
                  <motion.div
                    key="consultation-panel"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="px-6 pb-6 pt-4 border-t border-border/30">
                      <div className="rounded-2xl bg-white border border-border/50 p-5 space-y-4">
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-xl bg-cobalt/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <Users className="w-4 h-4 text-cobalt" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold mb-1">
                              تیم طراحی با شما تماس خواهد گرفت
                            </p>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                              نیازی به آپلود فایل یا تولید هوش مصنوعی نیست. پس
                              از ثبت سفارش شما، تیم طراحی ما با شما تماس خواهد
                              گرفت تا نیازهای شما را جمع‌آوری کرده و با توجه به
                              دیزاین مد نظر شما لیوان شما را طراحی میکنند.
                            </p>
                          </div>
                        </div>
                        <div className="rounded-xl bg-soft-blue/40 border border-cobalt/10 px-4 py-3">
                          <p className="text-xs text-cobalt/80 leading-relaxed text-right">
                            پس از ثبت سفارش، تیم طراحی با شما تماس خواهد گرفت و
                            طرح مورد نظر شما را دریافت و آماده‌سازی خواهد کرد.
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Check className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                          معمولا ظرف ۱ روز کاری
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
        <div className="mt-12 space-y-8">
          <RecommendedProducts
            variants={matchedVariant?.related_variants ?? []}
          />
          <ReviewsSection productId={product.id} />
        </div>
      </div>
    </div>
  );
}

"use client";
import { useState } from "react";
import { X, SlidersHorizontal, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useCategories } from "@/lib/hooks/use-catalog";
import type { AttributeGroup } from "@/lib/api/endpoints/catalog";

interface Props {
  category: string;
  onCategoryChange: (category: string) => void;
  attributeGroups: AttributeGroup[];
  attributeFilters: Record<string, string>;
  onAttributeChange: (slug: string, value: string) => void;
  onClearAll: () => void;
}

// تعداد چیپ قابل نمایش قبل از «نمایش همه»
const VISIBLE_LIMIT = 6;
// چند گروه اول به‌صورت پیش‌فرض باز باشن
const DEFAULT_OPEN_COUNT = 2;

// عنوان‌هایی که می‌خوای عوض بشن (کلید = عنوان فعلی از بک‌اند)
// بهتره بعداً توی خود بک‌اند اصلاح بشه
const LABEL_OVERRIDE: Record<string, string> = {
  "مناسب برای": "حجم لیوان (cc)",
};

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-9 w-full items-center justify-center rounded-xl border px-2 text-center text-xs font-medium leading-tight transition-all duration-200 ${
        active
          ? "border-cobalt bg-cobalt text-white"
          : "border-transparent bg-secondary text-muted-foreground hover:border-border hover:bg-white hover:text-foreground"
      }`}
    >
      <bdi dir="ltr" className="[unicode-bidi:isolate]">
        {children}
      </bdi>
    </button>
  );
}

/* یک گروه فیلتر: عنوان قابل‌کلیک + چیپ‌ها */
function Section({
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  title: string;
  summary?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-border/60 py-4 first:pt-0 last:border-b-0">
      <button
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 text-start"
      >
        <span className="font-heading text-sm font-semibold">{title}</span>
        <span className="flex min-w-0 items-center gap-2">
          {!open && summary && (
            <span className="max-w-[7rem] truncate rounded-full bg-cobalt/10 px-2 py-0.5 text-[11px] font-semibold text-cobalt">
              {summary}
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300 ${
              open ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>

      {/* باز و بسته شدن نرم بدون کتابخانه */}
      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="pt-3">{children}</div>
        </div>
      </div>
    </div>
  );
}

// مقدارهای کوتاه ← ۳ ستون، بلندتر ← ۲ ستون
const gridClass = (values: string[]) =>
  Math.max(...values.map((v) => v.length)) <= 7
    ? "grid grid-cols-3 gap-1.5"
    : "grid grid-cols-2 gap-1.5";

function FilterContent({
  category,
  onCategoryChange,
  attributeGroups,
  attributeFilters,
  onAttributeChange,
  onClearAll,
}: Props) {
  const { data: categories = [] } = useCategories();

  // باز/بسته بودنی که کاربر دستی تعیین کرده؛ اگه نبود، پیش‌فرض حساب می‌شه
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const visibleGroups = attributeGroups.filter(
    (group) => group.values.length > 1 || Boolean(attributeFilters[group.slug]),
  );

  const activeCategory = categories.find((c) => c.slug === category);
  const hasCategories = categories.length > 1;

  const isOpen = (key: string, index: number, hasActive: boolean) =>
    toggled[key] ?? (hasActive || index < DEFAULT_OPEN_COUNT);
  const toggle = (key: string, current: boolean) =>
    setToggled((s) => ({ ...s, [key]: !current }));

  // فیلترهای فعال برای ردیف بالا
  const activeChips: { key: string; label: string; remove: () => void }[] = [];
  if (category && activeCategory) {
    activeChips.push({
      key: "category",
      label: activeCategory.name,
      remove: () => onCategoryChange(""),
    });
  }
  visibleGroups.forEach((g) => {
    const v = attributeFilters[g.slug];
    if (v) {
      activeChips.push({
        key: g.slug,
        label: v,
        remove: () => onAttributeChange(g.slug, ""),
      });
    }
  });

  return (
    <div>
      {/* فیلترهای فعال */}
      {activeChips.length > 0 && (
        <div className="mb-5 rounded-2xl bg-secondary/60 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">
              فیلترهای فعال
            </span>
            <button
              onClick={onClearAll}
              className="text-xs font-medium text-cobalt hover:underline"
            >
              حذف همه
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeChips.map((c) => (
              <button
                key={c.key}
                onClick={c.remove}
                className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium shadow-sm transition-colors hover:bg-destructive/10"
                aria-label={`حذف فیلتر ${c.label}`}
              >
                {c.label}
                <X className="h-3 w-3 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* دسته‌بندی */}
      {hasCategories && (
        <Section
          title="دسته‌بندی"
          summary={activeCategory?.name}
          open={isOpen("category", 0, Boolean(category))}
          onToggle={() =>
            toggle("category", isOpen("category", 0, Boolean(category)))
          }
        >
          <div className={gridClass(categories.map((c) => c.name))}>
            {categories.map((cat) => (
              <Chip
                key={cat.slug}
                active={category === cat.slug}
                onClick={() =>
                  onCategoryChange(category === cat.slug ? "" : cat.slug)
                }
              >
                {cat.name}
              </Chip>
            ))}
          </div>
        </Section>
      )}

      {/* گروه‌های ویژگی */}
      {visibleGroups.map((group, i) => {
        const selected = attributeFilters[group.slug];
        const index = i + (hasCategories ? 1 : 0);
        const open = isOpen(group.slug, index, Boolean(selected));
        const title = LABEL_OVERRIDE[group.label] ?? group.label;

        // وقتی لیست بلنده فقط چند تا اول، ولی انتخاب‌شده همیشه دیده بشه
        const showAll = expanded[group.slug];
        let values = group.values;
        if (!showAll && values.length > VISIBLE_LIMIT) {
          values = values.slice(0, VISIBLE_LIMIT);
          if (selected && !values.includes(selected)) {
            values = [...values.slice(0, VISIBLE_LIMIT - 1), selected];
          }
        }
        const hiddenCount = group.values.length - values.length;

        return (
          <Section
            key={group.slug}
            title={title}
            summary={selected}
            open={open}
            onToggle={() => toggle(group.slug, open)}
          >
            <div className={gridClass(group.values)}>
              {values.map((value) => (
                <Chip
                  key={value}
                  active={selected === value}
                  onClick={() =>
                    onAttributeChange(
                      group.slug,
                      selected === value ? "" : value,
                    )
                  }
                >
                  {value}
                </Chip>
              ))}
            </div>

            {group.values.length > VISIBLE_LIMIT && (
              <button
                onClick={() =>
                  setExpanded((s) => ({ ...s, [group.slug]: !showAll }))
                }
                className="mt-3 text-xs font-medium text-cobalt hover:underline"
              >
                {showAll
                  ? "نمایش کمتر"
                  : `نمایش همه (${hiddenCount.toLocaleString("fa-IR")}+)`}
              </button>
            )}
          </Section>
        );
      })}
    </div>
  );
}

export default function ProductFilters(props: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const activeCount =
    (props.category ? 1 : 0) +
    Object.values(props.attributeFilters).filter(Boolean).length;

  return (
    <>
      {/* دسکتاپ: ستون چسبیده با اسکرول داخلی */}
      <div className="hidden lg:block">
        <div className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pe-2 [scrollbar-width:thin]">
          <FilterContent {...props} />
        </div>
      </div>

      {/* موبایل: پنل کشویی با دکمه‌ی ثابت پایین */}
      <div className="lg:hidden">
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" className="rounded-full gap-2">
              <SlidersHorizontal className="w-4 h-4" />
              فیلترها
              {activeCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-cobalt text-white text-xs flex items-center justify-center">
                  {activeCount.toLocaleString("fa-IR")}
                </span>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="flex w-80 flex-col p-0">
            <SheetHeader className="border-b border-border/60 p-5">
              <SheetTitle className="font-heading">فیلترها</SheetTitle>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto p-5">
              <FilterContent {...props} />
            </div>

            <div className="border-t border-border/60 bg-white p-4">
              <Button
                onClick={() => setSheetOpen(false)}
                className="h-12 w-full rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
              >
                نمایش نتایج
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}

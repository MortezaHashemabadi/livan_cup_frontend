"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Loader2, Minus, Plus } from "lucide-react";

type GalleryItem = {
  src: string;
  name: string;
};

type CategoryTab = {
  slug: string;
  name: string;
};

type InfiniteGalleryProps = {
  items: GalleryItem[];
  categories: CategoryTab[];
  selectedCategory: string;
  onSelectCategory: (slug: string) => void;
  isFetching?: boolean;
};

const CELL = 200;
const GAP = 80;
const STEP = CELL + GAP;
const BUFFER = 1;
const MIN_SCALE = 1;
const MAX_SCALE = 2.5;

function mod(n: number, m: number) {
  return ((n % m) + m) % m;
}

function cellHash(row: number, col: number) {
  let h = row * 374761393 + col * 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return Math.abs(h);
}

const ORTHO_OFFSETS: readonly [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];
const DIAG_OFFSETS: readonly [number, number][] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];
const DIST2_OFFSETS: readonly [number, number][] = [
  [-2, 0],
  [2, 0],
  [0, -2],
  [0, 2],
];

function cellPhase(row: number, col: number) {
  return 3 * mod(row, 3) + mod(col, 3);
}

// چیدمان قطعی بدون تکرار همسایه‌ها: برای N>=5 همسایه‌های عمودی/افقی و برای N>=9 تمام ۸ همسایه متمایزند
function getCellItemIndex(
  row: number,
  col: number,
  count: number,
  cache: Map<string, number>,
): number {
  if (count <= 1) return 0;
  if (count === 2) return mod(row + col, 2);
  if (count === 3) return mod(row + col, 3);
  if (count === 4) return 2 * mod(row, 2) + mod(col, 2);

  const key = `${row},${col}`;
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  const p = cellPhase(row, col);
  const ortho = new Set<number>();
  const diag = new Set<number>();
  const dist2 = new Set<number>();

  for (const [dr, dc] of ORTHO_OFFSETS) {
    const nr = row + dr;
    const nc = col + dc;
    if (cellPhase(nr, nc) < p) {
      ortho.add(getCellItemIndex(nr, nc, count, cache));
    }
  }
  for (const [dr, dc] of DIAG_OFFSETS) {
    const nr = row + dr;
    const nc = col + dc;
    if (cellPhase(nr, nc) < p) {
      diag.add(getCellItemIndex(nr, nc, count, cache));
    }
  }
  for (const [dr, dc] of DIST2_OFFSETS) {
    const nr = row + dr;
    const nc = col + dc;
    if (cellPhase(nr, nc) < p) {
      dist2.add(getCellItemIndex(nr, nc, count, cache));
    }
  }

  const all = Array.from({ length: count }, (_, i) => i);
  const tier1 = all.filter(
    (i) => !ortho.has(i) && !diag.has(i) && !dist2.has(i),
  );
  const tier2 =
    tier1.length > 0 ? tier1 : all.filter((i) => !ortho.has(i) && !diag.has(i));
  const pool = tier2.length > 0 ? tier2 : all.filter((i) => !ortho.has(i));

  const candidates = pool.length > 0 ? pool : all;
  const chosen = candidates[mod(cellHash(row, col), candidates.length)];
  cache.set(key, chosen);
  return chosen;
}

export default function InfiniteGallery({
  items,
  categories,
  selectedCategory,
  onSelectCategory,
  isFetching = false,
}: InfiniteGalleryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const [view, setView] = useState({ x: 0, y: 0, scale: 1 });
  const viewRef = useRef({ x: 0, y: 0, scale: 1 });

  const [isAnimating, setIsAnimating] = useState(false);
  const [focusedCell, setFocusedCell] = useState<{
    row: number;
    col: number;
  } | null>(null);

  const filterOptions = [
    { slug: "", label: "همه" },
    ...categories.map((cat) => ({ slug: cat.slug, label: cat.name })),
  ];

  const dragRef = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    startX: 0,
    startY: 0,
  });
  const pinchRef = useRef<{ dist: number } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // آپدیت تابع برای پشتیبانی از زوم نرم دکمه‌ها با پارامتر smooth
  const zoomAt = useCallback(
    (clientX: number, clientY: number, factor: number, smooth = false) => {
      if (isAnimating) return;

      const current = viewRef.current;
      const newScale = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, current.scale * factor),
      );

      if (newScale === current.scale) return;

      setFocusedCell(null);

      const worldX = (clientX - current.x) / current.scale;
      const worldY = (clientY - current.y) / current.scale;

      const newX = clientX - worldX * newScale;
      const newY = clientY - worldY * newScale;

      // اگر زوم از طریق دکمه بود، انیمیشن نرم را فعال کن
      if (smooth) {
        setIsAnimating(true);
        setTimeout(() => {
          setIsAnimating(false);
        }, 500);
      }

      viewRef.current = { x: newX, y: newY, scale: newScale };
      setView({ x: newX, y: newY, scale: newScale });
    },
    [isAnimating],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement | null)?.closest("[data-gallery-dock]")) {
        return;
      }
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const factor = Math.exp(-e.deltaY * 0.001);
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, factor); // زوم آنی اسکرول
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (isAnimating) return;
    dragRef.current = {
      dragging: true,
      lastX: e.clientX,
      lastY: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
    };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.dragging || isAnimating) return;

    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;

    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      setFocusedCell(null);
    }

    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    viewRef.current.x += dx;
    viewRef.current.y += dy;
    setView({ ...viewRef.current });
  };

  const handleCellClick = (row: number, col: number) => {
    if (!size.w || !size.h) return;

    const cellCenterX = col * STEP + CELL / 2;
    const cellCenterY = row * STEP + CELL / 2;

    const viewportCenterX = size.w / 2;
    const viewportCenterY = size.h / 2;

    const newX = viewportCenterX - cellCenterX * MAX_SCALE;
    const newY = viewportCenterY - cellCenterY * MAX_SCALE;

    setIsAnimating(true);
    setFocusedCell({ row, col });

    viewRef.current = { x: newX, y: newY, scale: MAX_SCALE };
    setView({ x: newX, y: newY, scale: MAX_SCALE });

    setTimeout(() => {
      setIsAnimating(false);
    }, 500);
  };

  const stopDrag = (e: React.PointerEvent) => {
    if (!dragRef.current.dragging) return;

    const moveDistance = Math.hypot(
      e.clientX - dragRef.current.startX,
      e.clientY - dragRef.current.startY,
    );

    if (moveDistance < 5) {
      const rect = containerRef.current!.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      const worldX = (clickX - viewRef.current.x) / viewRef.current.scale;
      const worldY = (clickY - viewRef.current.y) / viewRef.current.scale;

      const col = Math.floor(worldX / STEP);
      const row = Math.floor(worldY / STEP);

      const cellLeft = col * STEP;
      const cellTop = row * STEP;
      if (
        worldX >= cellLeft &&
        worldX <= cellLeft + CELL &&
        worldY >= cellTop &&
        worldY <= cellTop + CELL
      ) {
        handleCellClick(row, col);
      } else {
        setFocusedCell(null);
      }
    }

    dragRef.current.dragging = false;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length !== 2 || isAnimating) return;
    const [a, b] = [e.touches[0], e.touches[1]];
    const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

    if (pinchRef.current) {
      const factor = dist / pinchRef.current.dist;
      const rect = containerRef.current!.getBoundingClientRect();
      const cx = (a.clientX + b.clientX) / 2 - rect.left;
      const cy = (a.clientY + b.clientY) / 2 - rect.top;
      zoomAt(cx, cy, factor); // زوم آنی پینچ موبایل
    }
    pinchRef.current = { dist };
  };

  const onTouchEnd = () => {
    pinchRef.current = null;
  };

  // ارسال پارامتر true برای اجرای نرم زوم دکمه‌ها
  const zoomButton = (factor: number) => () =>
    zoomAt(size.w / 2, size.h / 2, factor, true);

  const resetZoom = () => {
    if (isAnimating || !size.w || !size.h) return;
    zoomAt(size.w / 2, size.h / 2, MIN_SCALE / viewRef.current.scale, true);
  };

  const hasViewport = Boolean(size.w && size.h && items.length > 0);
  const worldLeft = hasViewport ? -view.x / view.scale : 0;
  const worldTop = hasViewport ? -view.y / view.scale : 0;
  const worldRight = hasViewport ? worldLeft + size.w / view.scale : 0;
  const worldBottom = hasViewport ? worldTop + size.h / view.scale : 0;

  const colStart = hasViewport ? Math.floor(worldLeft / STEP) - BUFFER : 0;
  const colEnd = hasViewport ? Math.ceil(worldRight / STEP) + BUFFER : -1;
  const rowStart = hasViewport ? Math.floor(worldTop / STEP) - BUFFER : 0;
  const rowEnd = hasViewport ? Math.ceil(worldBottom / STEP) + BUFFER : -1;

  const cells = useMemo(() => {
    if (!hasViewport || items.length === 0) return [];
    const cache = new Map<string, number>();
    const list: { row: number; col: number; index: number }[] = [];
    for (let row = rowStart; row <= rowEnd; row++) {
      for (let col = colStart; col <= colEnd; col++) {
        list.push({
          row,
          col,
          index: getCellItemIndex(row, col, items.length, cache),
        });
      }
    }
    return list;
  }, [hasViewport, rowStart, rowEnd, colStart, colEnd, items.length]);

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stopDrag}
      onPointerLeave={stopDrag}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      className={`relative h-full w-full touch-none select-none overflow-hidden ${
        focusedCell ? "cursor-default" : "cursor-grab active:cursor-grabbing"
      }`}
    >
      <div
        className="absolute left-0 top-0"
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          transformOrigin: "0 0",
          transition: isAnimating
            ? "transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)"
            : "none",
        }}
      >
        {cells.map(({ row, col, index }) => {
          const item = items[index];
          const isFocused =
            focusedCell?.row === row && focusedCell?.col === col;

          return (
            <div
              key={`${row}_${col}`}
              className="absolute overflow-hidden rounded-xl bg-gray-200/50 transition-all duration-500 ease-out hover:cursor-pointer"
              style={{
                left: col * STEP,
                top: row * STEP,
                width: CELL,
                height: CELL,
                zIndex: isFocused ? 50 : 1,
                transform: isFocused ? "scale(1.05)" : "scale(1)",
                boxShadow: isFocused ? "0 30px 60px rgba(0,0,0,0.4)" : "none",
              }}
            >
              <div
                className={`absolute right-2 top-2 z-10 rounded-md bg-black/70 px-2 py-1 text-[12px] font-medium text-white backdrop-blur-sm pointer-events-none transition-opacity duration-500 ${
                  isFocused ? "opacity-100" : "opacity-0"
                }`}
              >
                {item.name}
              </div>

              <Image
                src={item.src}
                alt={item.name}
                fill
                unoptimized={true}
                className="object-cover"
                draggable={false}
              />
            </div>
          );
        })}
      </div>

      {items.length === 0 && !isFetching && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <p className="rounded-full bg-white/90 px-5 py-2.5 text-sm font-medium text-zinc-700 shadow-sm border border-stone-200/80">
            طرحی در این دسته‌بندی ثبت نشده است
          </p>
        </div>
      )}

      {/* نوار کنترل یکپارچه پایین وسط */}
      {(() => {
        const atMax = view.scale >= MAX_SCALE;
        const atMin = view.scale <= MIN_SCALE;

        return (
          <nav
            data-gallery-dock
            aria-label="کنترل‌های گالری"
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            className="absolute bottom-5 sm:bottom-7 left-1/2 -translate-x-1/2 z-[60] max-w-[calc(100vw-24px)] flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#18181B] px-2 py-1.5 text-white border border-white/10 shadow-[0_16px_40px_-8px_rgba(0,0,0,0.45),0_4px_12px_rgba(0,0,0,0.2)]"
          >
            {/* دکمه برگشت */}
            <Link
              href="/"
              aria-label="بازگشت به صفحه اصلی"
              title="بازگشت به صفحه اصلی"
              className="flex h-9 items-center justify-center gap-1.5 rounded-full bg-zinc-800 px-3 sm:px-3.5 text-xs font-medium text-white hover:bg-zinc-700 active:scale-95 transition-all shrink-0"
            >
              <ArrowRight className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">بازگشت</span>
            </Link>

            <div className="h-5 w-px bg-white/15 shrink-0" aria-hidden="true" />

            {/* فیلترها بر اساس دسته‌بندی */}
            <div
              role="group"
              aria-label="فیلتر دسته‌بندی طرح‌ها"
              className="flex items-center gap-1 rounded-full bg-zinc-800/90 p-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-w-[48vw] sm:max-w-[52vw]"
            >
              {filterOptions.map((option) => {
                const isActive = selectedCategory === option.slug;
                return (
                  <button
                    key={option.slug || "all"}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setFocusedCell(null);
                      onSelectCategory(option.slug);
                    }}
                    className={`h-7 shrink-0 rounded-full px-2.5 sm:px-3.5 text-xs whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? "bg-white text-zinc-950 font-semibold shadow-sm"
                        : "text-zinc-300 font-medium hover:text-white hover:bg-white/10"
                    }`}
                  >
                    <span>{option.label}</span>
                    {isActive && isFetching && (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="h-5 w-px bg-white/15 shrink-0" aria-hidden="true" />

            {/* کنترل‌های زوم */}
            <div
              role="group"
              aria-label="کنترل بزرگ‌نمایی"
              className="flex items-center gap-1 shrink-0"
            >
              <button
                type="button"
                onClick={zoomButton(1 / 1.3)}
                disabled={atMin}
                aria-label="کوچک‌نمایی"
                title="کوچک‌نمایی"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800 text-white hover:bg-zinc-700 active:scale-95 transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-zinc-800 disabled:active:scale-100"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={resetZoom}
                disabled={atMin}
                aria-label="بازنشانی بزرگ‌نمایی"
                title="بازنشانی بزرگ‌نمایی"
                className="hidden sm:inline-flex h-9 min-w-[46px] items-center justify-center rounded-full px-1.5 text-[11px] font-medium tabular-nums text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-default disabled:hover:bg-transparent disabled:hover:text-zinc-300"
              >
                {Math.round(view.scale * 100)}%
              </button>
              <button
                type="button"
                onClick={zoomButton(1.3)}
                disabled={atMax}
                aria-label="بزرگ‌نمایی"
                title="بزرگ‌نمایی"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800 text-white hover:bg-zinc-700 active:scale-95 transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-zinc-800 disabled:active:scale-100"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </nav>
        );
      })()}
    </div>
  );
}

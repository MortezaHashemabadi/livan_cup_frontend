"use client";

import { Suspense, useCallback, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import InfiniteGallery from "@/components/gallery/InfiniteGallery";
import { useGallery } from "@/lib/hooks/use-gallery";
import { useCategories } from "@/lib/hooks/use-catalog";

const NEXT_PUBLIC_MEDIA_URL =
  process.env.NEXT_PUBLIC_MEDIA_URL ?? "http://127.0.0.1:8000";

function GalleryFallback() {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        backgroundColor: "#FFF8F0",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <p className="text-muted-foreground text-sm">در حال بارگذاری...</p>
    </div>
  );
}

function GalleryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedCategory = searchParams.get("tag") ?? "";
  const { data: categories = [] } = useCategories();

  const handleSelectCategory = useCallback(
    (slug: string) => {
      router.replace(
        slug ? `/gallery?tag=${encodeURIComponent(slug)}` : "/gallery",
        { scroll: false },
      );
    },
    [router],
  );

  const {
    data: galleryImages = [],
    isLoading,
    isFetching,
  } = useGallery(selectedCategory || undefined);

  const switcherCategories = useMemo(() => {
    const roots = categories.filter((c) => c.parent === null);
    const list = roots.length > 0 ? roots : categories;
    return list.map((c) => ({ slug: c.slug, name: c.name }));
  }, [categories]);

  const images = useMemo(
    () =>
      galleryImages.map((img) => ({
        src: img.image.startsWith("http")
          ? img.image
          : `${NEXT_PUBLIC_MEDIA_URL}${img.image}`,
        name: img.title || img.tag || "طرح لیوان",
      })),
    [galleryImages],
  );

  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, []);

  if (isLoading && galleryImages.length === 0) return <GalleryFallback />;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        width: "100vw",
        height: "100vh",
        backgroundColor: "#FFF8F0",
      }}
    >
      <InfiniteGallery
        items={images}
        categories={switcherCategories}
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
        isFetching={isFetching}
      />
    </div>
  );
}

export default function GalleryPage() {
  return (
    <Suspense fallback={<GalleryFallback />}>
      <GalleryContent />
    </Suspense>
  );
}

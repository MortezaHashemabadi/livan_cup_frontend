"use client";
import Link from "next/link";
import type {
  PriceTableAxes,
  VariantListItem,
} from "@/lib/api/endpoints/catalog";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";

function getAttrValue(item: VariantListItem, slug: string): string {
  return (
    item.variant.attribute_values.find((av) => av.attribute_slug === slug)
      ?.value ?? ""
  );
}

function getAttrLabel(items: VariantListItem[], slug: string): string {
  for (const item of items) {
    const av = item.variant.attribute_values.find(
      (a) => a.attribute_slug === slug,
    );
    if (av) return av.attribute;
  }
  return slug;
}

interface ColNode {
  value: string;
  children: ColNode[];
}

function buildColTree(
  items: VariantListItem[],
  columns: string[],
  level: number,
): ColNode[] {
  if (level >= columns.length) return [];
  const slug = columns[level];
  const seen: string[] = [];
  items.forEach((item) => {
    const v = getAttrValue(item, slug);
    if (!seen.includes(v)) seen.push(v);
  });
  return seen.map((value) => {
    const subset = items.filter((item) => getAttrValue(item, slug) === value);
    return { value, children: buildColTree(subset, columns, level + 1) };
  });
}

function flattenLeaves(nodes: ColNode[], path: string[] = []): string[][] {
  if (nodes.length === 0) return [path];
  return nodes.flatMap((n) => flattenLeaves(n.children, [...path, n.value]));
}

function countLeaves(node: ColNode): number {
  if (node.children.length === 0) return 1;
  return node.children.reduce((sum, c) => sum + countLeaves(c), 0);
}

function getNodesAtLevel(
  nodes: ColNode[],
  targetLevel: number,
  current = 0,
): ColNode[] {
  if (current === targetLevel) return nodes;
  return nodes.flatMap((n) => getNodesAtLevel(n.children, targetLevel, current + 1));
}

export default function PriceMatrixTable({
  items,
  axes,
}: {
  items: VariantListItem[];
  axes: PriceTableAxes;
}) {
  const { rows, columns } = axes;

  const rowKeys: string[] = [];
  const rowCombos: Record<string, string[]> = {};
  items.forEach((item) => {
    const combo = rows.map((slug) => getAttrValue(item, slug));
    const key = combo.join("|");
    if (!(key in rowCombos)) {
      rowKeys.push(key);
      rowCombos[key] = combo;
    }
  });

  const colTree = buildColTree(items, columns, 0);
  const leafPaths = flattenLeaves(colTree);
  const headerDepth = Math.max(columns.length, 1);
  const rowLabel = rows.map((slug) => getAttrLabel(items, slug)).join(" / ");

  const findItem = (rowKey: string, colPath: string[]) =>
    items.find((item) => {
      const rowMatch = rows.every(
        (slug, i) => getAttrValue(item, slug) === rowCombos[rowKey][i],
      );
      const colMatch = columns.every(
        (slug, i) => getAttrValue(item, slug) === colPath[i],
      );
      return rowMatch && colMatch;
    });

  if (items.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        موردی برای نمایش وجود ندارد.
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        {Array.from({ length: headerDepth }, (_, level) => {
          const isLeafRow = level === headerDepth - 1;
          const levelNodes =
            columns.length > 0 ? getNodesAtLevel(colTree, level) : [];

          return (
            <TableRow
              key={level}
              className="bg-[#F7F3EC] hover:bg-[#F7F3EC] border-b border-border/70"
            >
              {level === 0 && (
                <TableHead
                  rowSpan={headerDepth}
                  className="sticky right-0 z-20 bg-[#F7F3EC] text-right align-middle font-bold text-foreground px-5 py-3.5 border-e border-border/70 min-w-[140px]"
                >
                  {rowLabel}
                </TableHead>
              )}
              {isLeafRow
                ? leafPaths.map((path) => (
                    <TableHead
                      key={path.join("|")}
                      className="text-center font-semibold text-foreground/85 px-4 py-3 border-s border-border/50 whitespace-nowrap"
                    >
                      {path[path.length - 1] || "قیمت"}
                    </TableHead>
                  ))
                : levelNodes.map((node, idx) => (
                    <TableHead
                      key={`${level}-${idx}-${node.value}`}
                      colSpan={countLeaves(node)}
                      className="text-center font-bold text-foreground px-4 py-3 border-s border-border/60 bg-[#EFE9DF]/80"
                    >
                      {node.value}
                    </TableHead>
                  ))}
            </TableRow>
          );
        })}
      </TableHeader>
      <TableBody>
        {rowKeys.map((rowKey) => (
          <TableRow
            key={rowKey}
            className="group border-b border-border/50 even:bg-[#FCFBF8] hover:bg-soft-blue/25 transition-colors"
          >
            <TableCell className="sticky right-0 z-10 bg-white group-even:bg-[#FCFBF8] group-hover:bg-[#EFF6FD] font-semibold text-foreground px-5 py-3.5 border-e border-border/60 whitespace-nowrap transition-colors">
              {rowCombos[rowKey].join(" × ")}
            </TableCell>
            {leafPaths.map((path) => {
              const match = findItem(rowKey, path);
              const price = match?.variant.price_tiers.length
                ? Math.min(
                    ...match.variant.price_tiers.map((t) =>
                      parseFloat(t.unit_price),
                    ),
                  )
                : null;
              return (
                <TableCell
                  key={path.join("|")}
                  className="text-center px-3 py-2.5 border-s border-border/40 tabular-nums"
                >
                  {match && price !== null ? (
                    <Link
                      href={`/products/${match.product.slug}?variant=${match.variant.id}`}
                      title={`مشاهده ${match.product.name}`}
                      className="inline-flex items-center justify-center rounded-xl px-3 py-1.5 font-semibold text-foreground hover:bg-cobalt/10 hover:text-cobalt transition-colors tabular-nums"
                    >
                      {price.toLocaleString("fa-IR")}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground/40 select-none">
                      —
                    </span>
                  )}
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

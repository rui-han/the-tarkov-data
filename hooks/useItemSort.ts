"use client";

import { useTableSort } from "@/hooks/useTableSort";
import type { ItemSortKey, SortOrder } from "@/types/item";

// text columns start ascending, numeric columns start with the biggest value
const DESC_FIRST: ReadonlySet<ItemSortKey> = new Set<ItemSortKey>([
  "weight",
  "lastLowPrice",
  "changeLast48hPercent",
  "bestSellPrice",
]);

export function useItemSort(
  initialKey: ItemSortKey = "name",
  initialOrder: SortOrder = "asc",
) {
  return useTableSort<ItemSortKey>(initialKey, initialOrder, DESC_FIRST);
}

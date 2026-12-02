"use client";

import { useCallback, useState } from "react";
import type { SortOrder } from "@/types/item";

/**
 * Sort state of a table. Clicking the sorted column flips the direction;
 * clicking another column sorts by it, starting ascending, except for the
 * `descFirst` columns (prices, counts...) which start with the biggest value.
 * Pass a module-level Set so the callback keeps its identity.
 */
export function useTableSort<K extends string>(
  initialKey: K,
  initialOrder: SortOrder,
  descFirst: ReadonlySet<K>,
) {
  const [sortKey, setSortKey] = useState<K>(initialKey);
  const [order, setOrder] = useState<SortOrder>(initialOrder);

  const handleSort = useCallback(
    (key: K) => {
      if (key === sortKey) {
        setOrder((o) => (o === "asc" ? "desc" : "asc"));
      } else {
        setSortKey(key);
        setOrder(descFirst.has(key) ? "desc" : "asc");
      }
    },
    [sortKey, descFirst],
  );

  return { sortKey, order, handleSort };
}

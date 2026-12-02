"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";

/**
 * Pagination of an already filtered and sorted list. `resetKey` is any string
 * that changes when the list changes (filters, sort, game mode...): the table
 * then goes back to the first page. A page that no longer exists (the list got
 * shorter) is shown as the last one that does.
 *
 * `paginationProps` spreads straight onto MUI's <TablePagination>.
 */
export function usePagination<T>(
  items: readonly T[],
  {
    resetKey,
    initialRowsPerPage = 25,
  }: { resetKey: string; initialRowsPerPage?: number },
) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(initialRowsPerPage);
  const count = items.length;

  useEffect(() => {
    setPage(0);
  }, [resetKey, rowsPerPage]);

  const lastPage = Math.max(0, Math.ceil(count / rowsPerPage) - 1);
  const currentPage = Math.min(page, lastPage);

  const visible = useMemo(
    () =>
      items.slice(
        currentPage * rowsPerPage,
        currentPage * rowsPerPage + rowsPerPage,
      ),
    [items, currentPage, rowsPerPage],
  );

  const onPageChange = useCallback((_event: unknown, next: number) => {
    setPage(next);
  }, []);
  const onRowsPerPageChange = useCallback(
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setRowsPerPage(parseInt(event.target.value, 10));
    },
    [],
  );

  return {
    visible,
    paginationProps: {
      count,
      page: currentPage,
      rowsPerPage,
      onPageChange,
      onRowsPerPageChange,
    },
  };
}

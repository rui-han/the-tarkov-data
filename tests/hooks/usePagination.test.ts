import { describe, it, expect } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { usePagination } from "@/hooks/usePagination";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

describe("usePagination", () => {
  it("shows the first page and moves between pages", () => {
    const items = range(60);
    const { result } = renderHook(() =>
      usePagination(items, { resetKey: "a" }),
    );

    expect(result.current.visible).toHaveLength(25);
    expect(result.current.paginationProps.count).toBe(60);

    act(() => result.current.paginationProps.onPageChange(null, 2));
    expect(result.current.paginationProps.page).toBe(2);
    expect(result.current.visible).toEqual(range(60).slice(50));
  });

  it("goes back to the first page when the reset key changes", () => {
    const items = range(60);
    const { result, rerender } = renderHook(
      ({ key }) => usePagination(items, { resetKey: key }),
      { initialProps: { key: "a" } },
    );

    act(() => result.current.paginationProps.onPageChange(null, 2));
    rerender({ key: "b" });
    expect(result.current.paginationProps.page).toBe(0);
  });

  it("shows the last existing page when the list gets shorter", () => {
    const { result, rerender } = renderHook(
      ({ items }) => usePagination(items, { resetKey: "same" }),
      { initialProps: { items: range(60) } },
    );

    act(() => result.current.paginationProps.onPageChange(null, 2));
    rerender({ items: range(10) });
    expect(result.current.paginationProps.page).toBe(0);
    expect(result.current.visible).toHaveLength(10);
  });

  it("changes the page size and returns to the first page", () => {
    const items = range(120);
    const { result } = renderHook(() =>
      usePagination(items, { resetKey: "a" }),
    );

    act(() => result.current.paginationProps.onPageChange(null, 1));
    act(() =>
      result.current.paginationProps.onRowsPerPageChange({
        target: { value: "50" },
      } as never),
    );
    expect(result.current.paginationProps.rowsPerPage).toBe(50);
    expect(result.current.paginationProps.page).toBe(0);
    expect(result.current.visible).toHaveLength(50);
  });
});

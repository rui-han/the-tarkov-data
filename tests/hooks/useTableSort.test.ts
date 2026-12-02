import { describe, it, expect } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useTableSort } from "@/hooks/useTableSort";

type Key = "name" | "price";
const DESC_FIRST: ReadonlySet<Key> = new Set<Key>(["price"]);

describe("useTableSort", () => {
  it("starts with the given sort", () => {
    const { result } = renderHook(() =>
      useTableSort<Key>("name", "asc", DESC_FIRST),
    );
    expect(result.current).toMatchObject({ sortKey: "name", order: "asc" });
  });

  it("flips the direction when the same column is clicked again", () => {
    const { result } = renderHook(() =>
      useTableSort<Key>("name", "asc", DESC_FIRST),
    );

    act(() => result.current.handleSort("name"));
    expect(result.current.order).toBe("desc");
    act(() => result.current.handleSort("name"));
    expect(result.current.order).toBe("asc");
  });

  it("starts another column ascending, or descending for descFirst columns", () => {
    const { result } = renderHook(() =>
      useTableSort<Key>("name", "asc", DESC_FIRST),
    );

    act(() => result.current.handleSort("price"));
    expect(result.current).toMatchObject({ sortKey: "price", order: "desc" });
    act(() => result.current.handleSort("name"));
    expect(result.current).toMatchObject({ sortKey: "name", order: "asc" });
  });
});

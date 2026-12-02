import { describe, it, expect } from "vitest";
import {
  isRecord,
  listFrom,
  num,
  numOrNull,
  positiveOrNull,
  records,
  refId,
  refIds,
  str,
  strings,
} from "@/lib/parse";

describe("readers", () => {
  it("str / num / numOrNull never throw and fall back", () => {
    expect(str("a")).toBe("a");
    expect(str(5)).toBe("");
    expect(num(3)).toBe(3);
    expect(num("3")).toBe(0);
    expect(num(NaN, 7)).toBe(7);
    expect(numOrNull(0)).toBe(0);
    expect(numOrNull(Infinity)).toBeNull();
    expect(numOrNull("1")).toBeNull();
  });

  it("positiveOrNull treats zero and negatives as none", () => {
    expect(positiveOrNull(5)).toBe(5);
    expect(positiveOrNull(0)).toBeNull();
    expect(positiveOrNull(-1)).toBeNull();
    expect(positiveOrNull("5")).toBeNull();
  });

  it("isRecord excludes null and arrays", () => {
    expect(isRecord({})).toBe(true);
    expect(isRecord([])).toBe(false);
    expect(isRecord(null)).toBe(false);
    expect(isRecord("x")).toBe(false);
  });

  it("records keeps only objects", () => {
    expect(records([{ a: 1 }, null, 5, [1]])).toEqual([{ a: 1 }]);
    expect(records("nope")).toEqual([]);
  });

  it("refId / refIds read ids or objects carrying one", () => {
    expect(refId("abc")).toBe("abc");
    expect(refId({ id: "abc" })).toBe("abc");
    expect(refId({ name: "x" })).toBe("");
    expect(refId(null)).toBe("");
    expect(refIds(["a", { id: "b" }, null, {}])).toEqual(["a", "b"]);
    expect(refIds("a")).toEqual([]);
  });

  it("strings accepts one string or a list", () => {
    expect(strings("a")).toEqual(["a"]);
    expect(strings(["a", 1, "b"])).toEqual(["a", "b"]);
    expect(strings(5)).toEqual([]);
  });
});

describe("listFrom", () => {
  it("reads a keyed collection, a bare array or an id-keyed object", () => {
    expect(listFrom({ items: [1, 2] }, "items")).toEqual([1, 2]);
    expect(listFrom({ items: { a: 1, b: 2 } }, "items")).toEqual([1, 2]);
    expect(listFrom([1, 2], "items")).toEqual([1, 2]);
    expect(listFrom({ a: 1, b: 2 }, "items")).toEqual([1, 2]);
    expect(listFrom(null, "items")).toEqual([]);
  });
});

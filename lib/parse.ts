import { toArray } from "@/lib/tarkovApi";

/**
 * Small, forgiving readers for the untyped JSON that comes from the data
 * source: they never throw and always return something of the right type.
 */
export type UnknownRecord = Record<string, unknown>;

export const isRecord = (v: unknown): v is UnknownRecord =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export const str = (v: unknown): string => (typeof v === "string" ? v : "");

export const num = (v: unknown, fallback = 0): number =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;

export const numOrNull = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

/** A price-like number: zero and negatives mean "none". */
export const positiveOrNull = (v: unknown): number | null =>
  typeof v === "number" && v > 0 ? v : null;

export const records = (v: unknown): UnknownRecord[] =>
  Array.isArray(v) ? v.filter(isRecord) : [];

/** A reference is either an id string or an object carrying an id. */
export const refId = (v: unknown): string =>
  typeof v === "string" ? v : isRecord(v) ? str(v.id) : "";

export const refIds = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(refId).filter(Boolean) : [];

export const strings = (v: unknown): string[] =>
  typeof v === "string"
    ? [v]
    : Array.isArray(v)
    ? v.filter((x): x is string => typeof x === "string")
    : [];

/**
 * The payload is `{ <key>: { <id>: {...} } }`; a bare array or an id-keyed
 * object is accepted too.
 */
export function listFrom(data: unknown, key: string): unknown[] {
  const inner = isRecord(data) && data[key] != null ? data[key] : data;
  return toArray<unknown>(inner);
}

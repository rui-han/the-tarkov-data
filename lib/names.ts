import { isRecord } from "@/lib/parse";

/**
 * A translation dictionary, e.g. from `hideout_en`:
 * { "hideout_area_23_name": "Gym", ... }. Values are checked when read.
 */
export type Translations = Readonly<Record<string, unknown>>;

/** One shared empty dictionary, so "no translations yet" has a stable identity. */
export const EMPTY_TRANSLATIONS: Translations = Object.freeze(
  {} as Record<string, unknown>,
);

/** The `*_en` files are plain key -> text objects; anything else is ignored. */
export function parseTranslations(data: unknown): Translations {
  return isRecord(data) ? data : EMPTY_TRANSLATIONS;
}

/** Look a key up in a dictionary; undefined if missing or not a string. */
export function translate(
  translations: Translations | undefined,
  key: string | undefined,
): string | undefined {
  if (!translations || !key) return undefined;
  const value = translations[key];
  return typeof value === "string" && value !== "" ? value : undefined;
}

/**
 * Untranslated strings look like "hideout_area_23_name" or
 * "54cb50c76803fa8b248b4571 Nickname".
 */
export function looksUntranslated(text: string | null | undefined): boolean {
  if (!text) return true;
  return (
    /^[0-9a-f]{24}(\s|$)/i.test(text) ||
    /^hideout_/i.test(text) ||
    /^[a-z0-9]+(_[a-z0-9]+)+$/.test(text)
  );
}

/** "air-filtering-unit" -> "Air Filtering Unit" */
export function prettifyName(normalizedName: string): string {
  return normalizedName
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** "ExperienceRate" -> "Experience Rate", "aim_drills" -> "Aim drills" */
export function humanizeId(id: string): string {
  return id
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
}

/**
 * Best available display name: the dictionary entry for `name`, then `name`
 * itself if it is already readable, then a prettified normalizedName.
 */
export function displayName(
  name: string | undefined,
  normalizedName: string | undefined,
  fallback = "Unknown",
  translations?: Translations,
): string {
  const translated = translate(translations, name);
  if (translated) return translated;
  if (name && !looksUntranslated(name)) return name;
  if (normalizedName) return prettifyName(normalizedName);
  return name || fallback;
}

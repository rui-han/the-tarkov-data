import { toArray } from "@/lib/tarkovApi";
import {
  displayName,
  humanizeId,
  looksUntranslated,
  prettifyName,
  translate,
  type Translations,
} from "@/lib/names";
import {
  isRecord,
  num,
  numOrNull,
  positiveOrNull,
  records,
  refId,
  str,
  type UnknownRecord,
} from "@/lib/parse";
import { buyPrice } from "@/lib/pricing";
import { safeUrl } from "@/lib/safeUrl";
import type {
  HideoutBonus,
  HideoutItem,
  HideoutLevel,
  HideoutStation,
  ItemRequirement,
  LevelSummary,
  Skill,
  StationDependent,
  Trader,
} from "@/types/hideout";

// What used to be defined in this file and is now shared (translations and
// names, price and duration formatting, the price policy) is still importable
// from here, so existing imports keep working.
export * from "@/lib/names";
export * from "@/lib/format";
export * from "@/lib/pricing";

/* ------------------------------------------------------------------ */
/* unwrapping the payload                                             */
/* ------------------------------------------------------------------ */

/**
 * The static files may be a bare array, an id-keyed object, `{ [key]: ... }`
 * or wrapped in `{ data: ... }`. Find the part that holds the list.
 */
function unwrap(data: unknown, key: string): unknown {
  let current = data;
  for (let depth = 0; depth < 2 && isRecord(current); depth++) {
    if (current[key] != null) return current[key];
    if (isRecord(current.data) || Array.isArray(current.data)) {
      current = current.data;
    } else {
      break;
    }
  }
  return current;
}

function extractList(data: unknown, key: string): unknown[] {
  return toArray<unknown>(unwrap(data, key));
}

/* ------------------------------------------------------------------ */
/* stations                                                           */
/* ------------------------------------------------------------------ */

function isFoundInRaid(attributes: unknown): boolean {
  if (Array.isArray(attributes)) {
    return attributes.some(
      (a) =>
        isRecord(a) && a.name === "foundInRaid" && String(a.value) === "true",
    );
  }
  return isRecord(attributes) && attributes.foundInRaid === true;
}

function parseBonuses(
  raw: unknown,
  levelId: string,
  translations?: Translations,
): HideoutBonus[] {
  return records(raw)
    .map((b, i) => {
      const type = str(b.type);
      const key = str(b.name);
      return {
        id: `${levelId}-bonus-${i}`,
        type,
        label:
          translate(translations, key) ??
          humanizeId(type || key.replace(/^hideout_/i, "")),
        value: numOrNull(b.value),
        skillId: refId(b.skill),
      };
    })
    .filter((b) => b.label !== "");
}

function parseLevel(
  raw: UnknownRecord,
  stationId: string,
  index: number,
  translations?: Translations,
): HideoutLevel {
  const level = num(raw.level, index + 1);
  const id = str(raw.id) || `${stationId}-${level}`;
  const descriptionKey = str(raw.description);
  const description = translate(translations, descriptionKey) ?? descriptionKey;

  return {
    id,
    level,
    constructionTime: num(raw.constructionTime),
    description: looksUntranslated(description) ? "" : description,
    stationRequirements: records(raw.stationLevelRequirements)
      .map((r, i) => ({
        id: str(r.id) || `station-${i}`,
        stationId: refId(r.station),
        level: num(r.level, 1),
      }))
      .filter((r) => r.stationId !== ""),
    traderRequirements: records(raw.traderRequirements)
      .map((r, i) => ({
        id: str(r.id) || `trader-${i}`,
        traderId: refId(r.trader) || str(r.traderId),
        level: num(r.level ?? r.value, 1),
      }))
      .filter((r) => r.traderId !== ""),
    itemRequirements: records(raw.itemRequirements)
      .map((r, i) => ({
        id: str(r.id) || `item-${i}`,
        itemId: refId(r.item),
        count: num(r.count ?? r.quantity, 1),
        foundInRaid: isFoundInRaid(r.attributes),
      }))
      .filter((r) => r.itemId !== ""),
    skillRequirements: records(raw.skillRequirements).map((r, i) => {
      const skillObject = isRecord(r.skill) ? r.skill : null;
      const rawName = str(r.name) || str(skillObject?.name);
      return {
        id: str(r.id) || `skill-${i}`,
        name: translate(translations, rawName) ?? rawName,
        skillId: refId(r.skill) || rawName,
        level: num(r.level, 1),
      };
    }),
    bonuses: parseBonuses(raw.bonuses, id, translations),
  };
}

function parseStation(
  raw: UnknownRecord,
  translations?: Translations,
): HideoutStation {
  const id = str(raw.id);
  const normalizedName = str(raw.normalizedName);

  return {
    id,
    name: displayName(str(raw.name), normalizedName, id, translations),
    normalizedName,
    areaType: typeof raw.areaType === "number" ? raw.areaType : null,
    imageLink: safeUrl(raw.imageLink),
    levels: records(raw.levels)
      .map((l, i) => parseLevel(l, id, i, translations))
      .sort((a, b) => a.level - b.level),
  };
}

/** Normalize the `hideout` payload into stations sorted in in-game order. */
export function parseStations(
  data: unknown,
  translations?: Translations,
): HideoutStation[] {
  return extractList(data, "hideoutStations")
    .filter(
      (v): v is UnknownRecord =>
        isRecord(v) && typeof v.id === "string" && Array.isArray(v.levels),
    )
    .map((raw) => parseStation(raw, translations))
    .sort(
      (a, b) =>
        (a.areaType ?? 999) - (b.areaType ?? 999) ||
        a.name.localeCompare(b.name),
    );
}

/** Every item id referenced by any level of any station. */
export function collectItemIds(stations: HideoutStation[]): Set<string> {
  const ids = new Set<string>();
  for (const station of stations) {
    for (const level of station.levels) {
      for (const req of level.itemRequirements) ids.add(req.itemId);
    }
  }
  return ids;
}

/* ------------------------------------------------------------------ */
/* traders & items                                                    */
/* ------------------------------------------------------------------ */

export function parseTraders(
  data: unknown,
  translations?: Translations,
): Map<string, Trader> {
  const map = new Map<string, Trader>();
  for (const raw of extractList(data, "traders")) {
    if (!isRecord(raw) || typeof raw.id !== "string") continue;
    const normalizedName = str(raw.normalizedName);
    map.set(raw.id, {
      id: raw.id,
      name: displayName(str(raw.name), normalizedName, raw.id, translations),
      normalizedName,
      imageLink: safeUrl(raw.imageLink),
    });
  }
  return map;
}

/**
 * Pick out only the requested items from the (huge) items payload, so we keep
 * a few dozen small objects instead of thousands. Only what the hideout needs
 * is kept; the price is the flea price (see lib/pricing.ts).
 */
export function parseItems(
  data: unknown,
  ids: ReadonlySet<string>,
  translations?: Translations,
): Map<string, HideoutItem> {
  const map = new Map<string, HideoutItem>();
  if (ids.size === 0) return map;

  for (const raw of extractList(data, "items")) {
    if (!isRecord(raw) || typeof raw.id !== "string" || !ids.has(raw.id)) {
      continue;
    }
    map.set(raw.id, {
      id: raw.id,
      name: displayName(
        str(raw.name),
        str(raw.normalizedName),
        raw.id,
        translations,
      ),
      iconLink: safeUrl(raw.iconLink) ?? safeUrl(raw.gridImageLink),
      lastLowPrice: positiveOrNull(raw.lastLowPrice),
    });
  }
  return map;
}

/* ------------------------------------------------------------------ */
/* cost                                                               */
/* ------------------------------------------------------------------ */

/** What one of the item costs (the flea price; roubles are worth 1). */
export function unitPrice(
  item: HideoutItem | undefined,
  itemId: string,
): number | null {
  return buyPrice(itemId, item);
}

export function levelCost(
  requirements: ItemRequirement[],
  itemsById: ReadonlyMap<string, HideoutItem>,
): { total: number; missing: number } {
  let total = 0;
  let missing = 0;
  for (const req of requirements) {
    const price = unitPrice(itemsById.get(req.itemId), req.itemId);
    if (price == null) missing++;
    else total += price * req.count;
  }
  return { total, missing };
}

/**
 * Station opened when /hideout is visited without an id: the first one in
 * in-game order that actually has levels. Change this if you'd rather start
 * on a specific station.
 */
export function pickDefaultStation(
  stations: HideoutStation[],
): HideoutStation | undefined {
  return stations.find((s) => s.levels.length > 0) ?? stations[0];
}

/**
 * One summary row per level of a station, with running totals from level 1.
 * Levels are already sorted ascending by parseStations.
 */
export function summarizeLevels(
  station: HideoutStation,
  itemsById: ReadonlyMap<string, HideoutItem>,
): LevelSummary[] {
  let cumulativeCost = 0;
  let cumulativeMissing = 0;
  let cumulativeTime = 0;

  return station.levels.map((level) => {
    const { total, missing } = levelCost(level.itemRequirements, itemsById);
    cumulativeCost += total;
    cumulativeMissing += missing;
    cumulativeTime += level.constructionTime;

    return {
      level: level.level,
      constructionTime: level.constructionTime,
      itemCount: level.itemRequirements.length,
      firCount: level.itemRequirements.filter((r) => r.foundInRaid).length,
      cost: total,
      missing,
      cumulativeCost,
      cumulativeMissing,
      cumulativeTime,
    };
  });
}

/**
 * Station levels that list `stationId` at exactly `level` as a requirement,
 * in in-game station order.
 */
export function dependentsOf(
  stations: HideoutStation[],
  stationId: string,
  level: number,
): StationDependent[] {
  const result: StationDependent[] = [];
  for (const station of stations) {
    for (const l of station.levels) {
      if (
        l.stationRequirements.some(
          (r) => r.stationId === stationId && r.level === level,
        )
      ) {
        result.push({
          stationId: station.id,
          stationName: station.name,
          level: l.level,
        });
      }
    }
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* skills & bonuses                                                   */
/* ------------------------------------------------------------------ */

/**
 * Skill id -> skill. The list sits next to `items` in the items payload:
 * `{ items: {...}, skills: [{ id, name, normalizedName, imageLink }] }`.
 * `name` is just the id ("AimDrills"), so the readable name comes from the
 * dictionary, else from `normalizedName` ("aim-drills" -> "Aim Drills").
 */
export function parseSkills(
  data: unknown,
  translations?: Translations,
): Map<string, Skill> {
  const map = new Map<string, Skill>();
  const list = isRecord(data) ? toArray<unknown>(data.skills) : [];

  for (const raw of list) {
    if (!isRecord(raw) || typeof raw.id !== "string") continue;
    const normalizedName = str(raw.normalizedName);
    map.set(raw.id, {
      id: raw.id,
      name:
        translate(translations, str(raw.name)) ??
        (normalizedName ? prettifyName(normalizedName) : humanizeId(raw.id)),
      imageLink: safeUrl(raw.imageLink),
    });
  }
  return map;
}

/** Display name for a skill id; ids missing from the list are humanized. */
export function skillLabel(
  skillsById: ReadonlyMap<string, Skill>,
  skillId: string,
): string {
  return skillsById.get(skillId)?.name ?? humanizeId(skillId);
}

/**
 * Bonus types whose value is a fraction (0.15 = +15%). These are the ones
 * confirmed against real data; every other type shows its raw number rather
 * than a guessed unit.
 */
const PERCENT_BONUS_TYPES = new Set([
  "ExperienceRate",
  "SkillGroupLevelingBoost",
]);

/** "+15%", "+10", "-5%"; empty when the bonus has no value. */
export function formatBonusValue(type: string, value: number | null): string {
  if (value == null) return "";
  const sign = value > 0 ? "+" : "";
  if (PERCENT_BONUS_TYPES.has(type)) {
    return `${sign}${Math.round(value * 1000) / 10}%`;
  }
  return `${sign}${value}`;
}

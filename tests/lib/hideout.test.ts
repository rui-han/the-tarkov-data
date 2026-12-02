import { describe, it, expect } from "vitest";
import {
  ROUBLES_ID,
  collectItemIds,
  displayName,
  formatDuration,
  levelCost,
  looksUntranslated,
  parseItems,
  parseStations,
  parseTraders,
  parseTranslations,
  translate,
  pickDefaultStation,
  formatCost,
  summarizeLevels,
  dependentsOf,
  parseSkills,
  skillLabel,
  humanizeId,
  formatBonusValue,
  EMPTY_TRANSLATIONS,
} from "@/lib/hideout";
import type { HideoutItem, ItemRequirement } from "@/types/hideout";

const gym = {
  id: "6377a9b9a93bde8fa30eb79a",
  name: "hideout_area_23_name",
  normalizedName: "gym",
  areaType: 23,
  imageLink: "https://assets.tarkov.dev/station-gym.png",
  levels: [
    {
      id: "6377a9b9a93bde8fa30eb79a-1",
      level: 1,
      constructionTime: 14400,
      traderRequirements: [],
      stationLevelRequirements: [
        {
          id: "6377a9b9a93bde8fa30eb79a-1-0",
          station: "637b39f02e873739ec490215",
          level: 6,
        },
      ],
      itemRequirements: [
        {
          id: "6377a9b9a93bde8fa30eb79a-1-1",
          item: "590c2e1186f77425357b6124",
          count: 1,
          attributes: { foundInRaid: true },
        },
        {
          id: "6377a9b9a93bde8fa30eb79a-1-4",
          item: "57347c77245977448d35f6e2",
          count: 5,
          attributes: { foundInRaid: false },
        },
      ],
      skillRequirements: [],
      bonuses: [],
      description: "hideout_area_23_stage_1_description",
    },
  ],
};

const vents = { ...gym, id: "vents", normalizedName: "vents", areaType: 0 };

// what `hideout_en` looks like: translation key -> text
const hideoutEn = {
  hideout_area_23_name: "Gymnasium",
  hideout_area_23_stage_1_description: "Train your physical skills.",
};

describe("looksUntranslated / displayName", () => {
  it("detects translation keys", () => {
    expect(looksUntranslated("hideout_area_23_name")).toBe(true);
    expect(looksUntranslated("54cb50c76803fa8b248b4571 Nickname")).toBe(true);
    expect(looksUntranslated("Prapor")).toBe(false);
  });

  it("falls back to a prettified normalizedName", () => {
    expect(displayName("hideout_area_23_name", "gym")).toBe("Gym");
    expect(displayName(undefined, "air-filtering-unit")).toBe(
      "Air Filtering Unit",
    );
  });

  it("keeps real names", () => {
    expect(displayName("Gym", "gym")).toBe("Gym");
  });

  it("prefers the dictionary entry", () => {
    expect(displayName("hideout_area_23_name", "gym", "x", hideoutEn)).toBe(
      "Gymnasium",
    );
  });
});

describe("translations", () => {
  it("translate only returns non-empty strings", () => {
    const t = { a: "A", b: "", c: 3 };
    expect(translate(t, "a")).toBe("A");
    expect(translate(t, "b")).toBeUndefined();
    expect(translate(t, "c")).toBeUndefined();
    expect(translate(t, "missing")).toBeUndefined();
    expect(translate(undefined, "a")).toBeUndefined();
  });

  it("parseTranslations ignores non-objects", () => {
    expect(parseTranslations(hideoutEn)).toBe(hideoutEn);
    expect(parseTranslations(null)).toEqual({});
    expect(parseTranslations([1, 2])).toEqual({});
  });
  it("returns one shared empty dictionary when there is none", () => {
    expect(parseTranslations(null)).toBe(EMPTY_TRANSLATIONS);
    expect(parseTranslations(undefined)).toBe(EMPTY_TRANSLATIONS);
  });
});

describe("parseStations", () => {
  it("parses an id-keyed object", () => {
    const [station] = parseStations({ [gym.id]: gym });
    expect(station.name).toBe("Gym");
    expect(station.levels).toHaveLength(1);

    const level = station.levels[0];
    expect(level.constructionTime).toBe(14400);
    // untranslated description is dropped
    expect(level.description).toBe("");
    // station references are plain ids
    expect(level.stationRequirements[0]).toEqual({
      id: "6377a9b9a93bde8fa30eb79a-1-0",
      stationId: "637b39f02e873739ec490215",
      level: 6,
    });
    // `count` + attributes.foundInRaid
    expect(level.itemRequirements[0]).toMatchObject({
      itemId: "590c2e1186f77425357b6124",
      count: 1,
      foundInRaid: true,
    });
    expect(level.itemRequirements[1]).toMatchObject({
      count: 5,
      foundInRaid: false,
    });
  });

  it("uses the dictionary for names and descriptions", () => {
    const [station] = parseStations({ [gym.id]: gym }, hideoutEn);
    expect(station.name).toBe("Gymnasium");
    expect(station.levels[0].description).toBe("Train your physical skills.");
  });

  it("accepts a { data } wrapper and a bare array", () => {
    expect(parseStations({ data: { [gym.id]: gym } })).toHaveLength(1);
    expect(parseStations([gym])).toHaveLength(1);
    expect(parseStations({ hideoutStations: [gym] })).toHaveLength(1);
  });

  it("sorts by areaType", () => {
    const stations = parseStations({ [gym.id]: gym, vents });
    expect(stations.map((s) => s.id)).toEqual(["vents", gym.id]);
  });

  it("returns [] for junk, including a translation dictionary", () => {
    expect(parseStations(null)).toEqual([]);
    expect(parseStations({})).toEqual([]);
    expect(parseStations("nope")).toEqual([]);
    // hideout_en is a key -> text map, not station data
    expect(parseStations(hideoutEn)).toEqual([]);
  });
});

describe("collectItemIds", () => {
  it("collects every referenced item id once", () => {
    const ids = collectItemIds(parseStations([gym, vents]));
    expect(ids).toEqual(
      new Set(["590c2e1186f77425357b6124", "57347c77245977448d35f6e2"]),
    );
  });
});

describe("parseTraders", () => {
  const prapor = {
    id: "54cb50c76803fa8b248b4571",
    name: "54cb50c76803fa8b248b4571 Nickname",
    normalizedName: "prapor",
    imageLink: "https://assets.tarkov.dev/54cb50c76803fa8b248b4571.webp",
  };

  it("resolves untranslated names from normalizedName", () => {
    const traders = parseTraders({ [prapor.id]: prapor });
    expect(traders.get(prapor.id)?.name).toBe("Prapor");
  });

  it("uses the dictionary when available", () => {
    const traders = parseTraders(
      { [prapor.id]: prapor },
      { "54cb50c76803fa8b248b4571 Nickname": "Prapor (Nickname)" },
    );
    expect(traders.get(prapor.id)?.name).toBe("Prapor (Nickname)");
  });
});

describe("parseItems", () => {
  const items = [
    {
      id: "590c2e1186f77425357b6124",
      name: "590c2e1186f77425357b6124 Name",
      normalizedName: "toolset",
      iconLink: "https://example.com/toolset.webp",
      lastLowPrice: 100,
      avg24hPrice: 120,
    },
    { id: "other", name: "Other", normalizedName: "other" },
  ];
  const wanted = new Set(["590c2e1186f77425357b6124"]);

  it("keeps only the requested items", () => {
    const map = parseItems({ items }, wanted);
    expect(map.size).toBe(1);
    expect(map.get("590c2e1186f77425357b6124")).toEqual({
      id: "590c2e1186f77425357b6124",
      name: "Toolset",
      iconLink: "https://example.com/toolset.webp",
      lastLowPrice: 100,
    });
  });

  it("uses the dictionary for the item name", () => {
    const map = parseItems({ items }, wanted, {
      "590c2e1186f77425357b6124 Name": "Toolset (Real Name)",
    });
    expect(map.get("590c2e1186f77425357b6124")?.name).toBe(
      "Toolset (Real Name)",
    );
  });

  it("also works for an id-keyed items object", () => {
    const keyed = Object.fromEntries(items.map((i) => [i.id, i]));
    expect(parseItems({ items: keyed }, wanted).size).toBe(1);
  });

  it("only counts the current lowest offer as a price", () => {
    const map = parseItems(
      {
        items: [
          { id: "x", name: "X", lastLowPrice: 0 },
          { id: "y", name: "Y", low24hPrice: 50, avg24hPrice: 60 },
        ],
      },
      new Set(["x", "y"]),
    );
    expect(map.get("x")?.lastLowPrice).toBeNull();
    expect(map.get("y")?.lastLowPrice).toBeNull();
  });
});

describe("levelCost", () => {
  const items = new Map<string, HideoutItem>([
    ["a", { id: "a", name: "A", lastLowPrice: 1000 }],
    ["b", { id: "b", name: "B", lastLowPrice: null }],
  ]);
  const req = (itemId: string, count: number): ItemRequirement => ({
    id: itemId,
    itemId,
    count,
    foundInRaid: false,
  });

  it("sums count × unit price, counts roubles 1:1, reports unknowns", () => {
    const result = levelCost(
      [req("a", 2), req("b", 1), req(ROUBLES_ID, 100000), req("zzz", 1)],
      items,
    );
    // b has no offer and zzz is unknown: both are missing, neither is guessed
    expect(result).toEqual({ total: 2000 + 100000, missing: 2 });
  });
});

describe("formatDuration", () => {
  it("formats seconds", () => {
    expect(formatDuration(0)).toBe("Instant");
    expect(formatDuration(45)).toBe("1m");
    expect(formatDuration(1800)).toBe("30m");
    expect(formatDuration(14400)).toBe("4h");
    expect(formatDuration(5400)).toBe("1h 30m");
  });
});

describe("pickDefaultStation", () => {
  const empty = {
    ...gym,
    id: "empty",
    normalizedName: "empty",
    areaType: 0,
    levels: [],
  };
  const full = { ...gym, id: "full", normalizedName: "full", areaType: 1 };

  it("skips stations without levels", () => {
    const stations = parseStations([full, empty]);
    // empty sorts first by areaType, but has nothing to show
    expect(stations[0].id).toBe("empty");
    expect(pickDefaultStation(stations)?.id).toBe("full");
  });

  it("falls back to the first station, and to undefined for none", () => {
    expect(pickDefaultStation(parseStations([empty]))?.id).toBe("empty");
    expect(pickDefaultStation([])).toBeUndefined();
  });
});

describe("formatCost", () => {
  it("marks a lower bound when some items have no price", () => {
    expect(formatCost(1500, 0)).toBe("1,500 ₽");
    expect(formatCost(1500, 2)).toBe("≥ 1,500 ₽");
    expect(formatCost(0, 1)).toBe("N/A");
  });
});

describe("summarizeLevels", () => {
  const level = (n: number, time: number, requirements: unknown[]) => ({
    ...gym.levels[0],
    id: `s-${n}`,
    level: n,
    constructionTime: time,
    itemRequirements: requirements,
  });
  const [station] = parseStations({
    s: {
      ...gym,
      id: "s",
      levels: [
        level(1, 100, [
          { id: "a", item: "p", count: 2, attributes: { foundInRaid: true } },
        ]),
        level(2, 200, [{ id: "b", item: "q", count: 1, attributes: {} }]),
      ],
    },
  });
  const prices = new Map<string, HideoutItem>([
    ["p", { id: "p", name: "P", lastLowPrice: 100 }],
    ["q", { id: "q", name: "Q", lastLowPrice: null }],
  ]);

  it("totals each level and keeps running sums", () => {
    const [one, two] = summarizeLevels(station, prices);
    expect(one).toMatchObject({
      level: 1,
      constructionTime: 100,
      itemCount: 1,
      firCount: 1,
      cost: 200,
      missing: 0,
      cumulativeCost: 200,
      cumulativeTime: 100,
    });
    // q has no price: not counted, but flagged
    expect(two).toMatchObject({
      level: 2,
      cost: 0,
      missing: 1,
      cumulativeCost: 200,
      cumulativeMissing: 1,
      cumulativeTime: 300,
    });
  });
});

describe("dependentsOf", () => {
  const stations = parseStations({
    a: {
      ...gym,
      id: "a",
      normalizedName: "a",
      areaType: 1,
      levels: [
        {
          ...gym.levels[0],
          id: "a-1",
          level: 1,
          stationLevelRequirements: [{ id: "r", station: "b", level: 2 }],
        },
      ],
    },
    b: { ...gym, id: "b", normalizedName: "b", areaType: 2 },
  });

  it("finds the levels that need a given station level", () => {
    expect(dependentsOf(stations, "b", 2)).toEqual([
      { stationId: "a", stationName: "A", level: 1 },
    ]);
  });

  it("returns nothing when no level asks for it", () => {
    expect(dependentsOf(stations, "b", 1)).toEqual([]);
    expect(dependentsOf(stations, "zzz", 2)).toEqual([]);
  });
});

describe("bonuses", () => {
  const withBonuses = {
    ...gym,
    id: "b",
    levels: [
      {
        ...gym.levels[0],
        bonuses: [
          {
            type: "ExperienceRate",
            name: "hideout_ExperienceRate",
            value: 0.15,
            passive: true,
            production: false,
          },
          {
            type: "SkillGroupLevelingBoost",
            name: "hideout_SkillGroupLevelingBoost",
            value: 0.3,
            passive: true,
            production: false,
            skill: "Practical",
          },
        ],
      },
    ],
  };

  it("parses bonuses, falling back to the type split into words", () => {
    const [station] = parseStations({ b: withBonuses });
    expect(station.levels[0].bonuses).toEqual([
      {
        id: "6377a9b9a93bde8fa30eb79a-1-bonus-0",
        type: "ExperienceRate",
        label: "Experience Rate",
        value: 0.15,
        skillId: "",
      },
      {
        id: "6377a9b9a93bde8fa30eb79a-1-bonus-1",
        type: "SkillGroupLevelingBoost",
        label: "Skill Group Leveling Boost",
        value: 0.3,
        skillId: "Practical",
      },
    ]);
  });

  it("uses the dictionary text when there is one", () => {
    const [station] = parseStations(
      { b: withBonuses },
      { hideout_ExperienceRate: "Experience gain" },
    );
    expect(station.levels[0].bonuses[0].label).toBe("Experience gain");
  });

  it("is empty for levels without bonuses", () => {
    const [station] = parseStations({ [gym.id]: gym });
    expect(station.levels[0].bonuses).toEqual([]);
  });
});

describe("formatBonusValue", () => {
  it("shows fractions as percentages only for the known types", () => {
    expect(formatBonusValue("ExperienceRate", 0.15)).toBe("+15%");
    expect(formatBonusValue("SkillGroupLevelingBoost", 0.3)).toBe("+30%");
    expect(formatBonusValue("ExperienceRate", -0.1)).toBe("-10%");
    // unknown unit: raw number, no guessed %
    expect(formatBonusValue("StashSize", 10)).toBe("+10");
    expect(formatBonusValue("TextBonus", null)).toBe("");
  });
});

describe("skills", () => {
  const payload = {
    items: {},
    skills: [
      {
        id: "AimDrills",
        name: "AimDrills",
        normalizedName: "aim-drills",
        imageLink: "https://example.com/aim.webp",
      },
      { id: "Assault", name: "Assault", normalizedName: "assault-rifles" },
    ],
  };

  it("builds readable names from normalizedName", () => {
    const skills = parseSkills(payload);
    expect(skills.get("AimDrills")).toMatchObject({
      name: "Aim Drills",
      imageLink: "https://example.com/aim.webp",
    });
    expect(skills.get("Assault")?.name).toBe("Assault Rifles");
  });

  it("prefers the dictionary", () => {
    const skills = parseSkills(payload, { AimDrills: "Aim drills (EN)" });
    expect(skills.get("AimDrills")?.name).toBe("Aim drills (EN)");
  });

  it("returns an empty map when there are no skills", () => {
    expect(parseSkills(null).size).toBe(0);
    expect(parseSkills({ items: {} }).size).toBe(0);
  });

  it("humanizes ids that are missing from the list", () => {
    const skills = parseSkills(payload);
    expect(skillLabel(skills, "AimDrills")).toBe("Aim Drills");
    expect(skillLabel(skills, "Practical")).toBe("Practical");
    expect(humanizeId("SkillGroupLevelingBoost")).toBe(
      "Skill Group Leveling Boost",
    );
  });

  it("reads the skill id of a skill requirement", () => {
    const [station] = parseStations({
      s: {
        ...gym,
        id: "s",
        levels: [
          {
            ...gym.levels[0],
            skillRequirements: [{ id: "r1", skill: "Strength", level: 3 }],
          },
        ],
      },
    });
    expect(station.levels[0].skillRequirements[0]).toMatchObject({
      skillId: "Strength",
      level: 3,
    });
  });
});

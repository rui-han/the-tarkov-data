import { describe, it, expect } from "vitest";
import { parseAmmo } from "@/lib/ammo";
import { parseItems } from "@/lib/hideout";
import { parseItemList } from "@/lib/items";
import { ROUBLES_ID, buyPrice, fleaPrice, sellValue } from "@/lib/pricing";

describe("fleaPrice", () => {
  it("is the current lowest offer, nothing else", () => {
    expect(fleaPrice({ lastLowPrice: 100 })).toBe(100);
    expect(fleaPrice({ lastLowPrice: null })).toBeNull();
    expect(fleaPrice(undefined)).toBeNull();
  });
});

describe("buyPrice", () => {
  it("counts roubles 1:1 and never falls back to an average", () => {
    expect(buyPrice(ROUBLES_ID, undefined)).toBe(1);
    expect(buyPrice("x", { lastLowPrice: 250 })).toBe(250);
    expect(buyPrice("x", { lastLowPrice: null })).toBeNull();
    expect(buyPrice("x", undefined)).toBeNull();
  });
});

describe("sellValue", () => {
  it("is the flea price, else the best trader price", () => {
    expect(sellValue("x", { lastLowPrice: 100, bestSell: { price: 40 } })).toBe(
      100,
    );
    expect(
      sellValue("x", { lastLowPrice: null, bestSell: { price: 40 } }),
    ).toBe(40);
    expect(sellValue("x", { lastLowPrice: null, bestSell: null })).toBeNull();
    expect(sellValue(ROUBLES_ID, undefined)).toBe(1);
    expect(sellValue("x", undefined)).toBeNull();
  });
});

describe("every page reads the same price", () => {
  const raw = {
    id: "590c2e1186f77425357b6124",
    name: "590c2e1186f77425357b6124 Name",
    normalizedName: "toolset",
    types: ["ammo"],
    lastLowPrice: 100,
    avg24hPrice: 500,
    low24hPrice: 40,
    properties: {
      caliber: "Caliber9x19PARA",
      damage: 50,
      penetrationPower: 20,
    },
  };
  const data = { items: [raw] };

  it("items, hideout and ammo agree on 100", () => {
    const [item] = parseItemList(data);
    const hideout = parseItems(data, new Set([raw.id])).get(raw.id);
    const [ammo] = parseAmmo(data);

    expect(item.lastLowPrice).toBe(100);
    expect(hideout?.lastLowPrice).toBe(100);
    expect(ammo.fleaPrice).toBe(100);
  });
});

import { describe, expect, it } from "vitest";
import {
  EMPTY_FILTERS,
  catalogOptions,
  filterBikes,
  sortBikes,
  type CatalogBike,
  type CatalogFilters,
} from "./catalog";

const mk = (id: string, o: Partial<CatalogBike>): CatalogBike => ({
  id,
  year: 2020,
  brand: "Hero",
  model: "Roadster",
  variant: "",
  price: 1,
  emi: 0,
  kmsDriven: 10_000,
  fuelType: "Petrol",
  transmission: "Manual",
  location: "",
  tags: [],
  imageUrl: "",
  ownership: 1,
  createdAt: 0,
  ...o,
});

const bikes = [
  mk("b-uuid-1", { brand: "Hero", model: "Roadster 350", price: 1.5, year: 2021, kmsDriven: 12_000, createdAt: 100 }),
  mk("a-uuid-2", { brand: "Yamaha", model: "MT-15", price: 0.4, year: 2018, kmsDriven: 40_000, ownership: 2, createdAt: 300 }),
  mk("c-uuid-3", { brand: "Honda", model: "CB350", price: 2.2, year: 2023, kmsDriven: 3_000, ownership: 4, createdAt: 200 }),
];
const opts = catalogOptions(bikes);
const run = (f: Partial<CatalogFilters>) => filterBikes(bikes, { ...EMPTY_FILTERS, ...f }, opts).map((b) => b.id);

describe("catalogOptions", () => {
  it("derives sorted brands and data bounds", () => {
    expect(opts.brands).toEqual(["Hero", "Honda", "Yamaha"]);
    expect(opts.yearBounds).toEqual([2018, 2023]);
    expect(opts.priceBounds).toEqual([0, 2.5]);
  });
  it("copes with an empty list", () => {
    expect(catalogOptions([]).yearBounds).toEqual([0, 0]);
  });
});

describe("filterBikes", () => {
  it("returns everything with empty filters", () => expect(run({})).toHaveLength(3));
  it("filters by brand, multi-select", () => expect(run({ brands: ["Hero", "Honda"] })).toEqual(["b-uuid-1", "c-uuid-3"]));
  it("filters by price range, inclusive", () => expect(run({ price: [0.4, 1.5] })).toEqual(["b-uuid-1", "a-uuid-2"]));
  it("treats the upper data bound as no cap", () => expect(run({ price: [2, 2.5] })).toEqual(["c-uuid-3"]));
  it("filters by year range", () => expect(run({ years: [2019, 2021] })).toEqual(["b-uuid-1"]));
  it("filters by km preset, half-open", () => {
    expect(run({ km: ["lt5"] })).toEqual(["c-uuid-3"]);
    expect(run({ km: ["5-15"] })).toEqual(["b-uuid-1"]);
    expect(run({ km: ["gt30"] })).toEqual(["a-uuid-2"]);
  });
  it("buckets 4th owner and beyond into 3+", () => {
    expect(run({ ownership: ["3"] })).toEqual(["c-uuid-3"]);
    expect(run({ ownership: ["1", "2"] })).toEqual(["b-uuid-1", "a-uuid-2"]);
  });
  it("searches brand and model case-insensitively", () => expect(run({ query: " mt-15 " })).toEqual(["a-uuid-2"]));
  it("combines filters with AND", () => expect(run({ brands: ["Hero"], km: ["gt30"] })).toEqual([]));
});

describe("sortBikes", () => {
  const ids = (k: Parameters<typeof sortBikes>[1]) => sortBikes(bikes, k).map((b) => b.id);
  it("newest by listing date, uuid ids irrelevant", () => expect(ids("newest")).toEqual(["a-uuid-2", "c-uuid-3", "b-uuid-1"]));
  it("price ascending", () => expect(ids("price-asc")).toEqual(["a-uuid-2", "b-uuid-1", "c-uuid-3"]));
  it("price descending", () => expect(ids("price-desc")).toEqual(["c-uuid-3", "b-uuid-1", "a-uuid-2"]));
  it("year newest", () => expect(ids("year-desc")).toEqual(["c-uuid-3", "b-uuid-1", "a-uuid-2"]));
  it("does not mutate the input", () => {
    const copy = [...bikes];
    sortBikes(bikes, "price-desc");
    expect(bikes).toEqual(copy);
  });
});

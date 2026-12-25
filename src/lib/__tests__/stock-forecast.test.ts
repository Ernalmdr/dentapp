import { describe, expect, it } from "vitest";
import { endsSoon, stockForecast } from "../stock-forecast";
import { suggestedQuantity } from "../stock-order";

describe("stockForecast", () => {
  it("divides what is left by the average daily use", () => {
    expect(stockForecast({ quantity: 25, used: 90, uses: 30, ageDays: 400 })).toEqual({ dailyUse: 1, daysLeft: 25 });
  });

  it("averages over the item's own age when it is new", () => {
    expect(stockForecast({ quantity: 10, used: 40, uses: 8, ageDays: 20 })).toEqual({ dailyUse: 2, daysLeft: 5 });
  });

  it("says nothing without enough history", () => {
    expect(stockForecast({ quantity: 10, used: 40, uses: 8, ageDays: 13 })).toBeUndefined();
    expect(stockForecast({ quantity: 10, used: 40, uses: 2, ageDays: 90 })).toBeUndefined();
    expect(stockForecast({ quantity: 10, used: -3, uses: 4, ageDays: 90 })).toBeUndefined();
  });

  it("marks items that end within two weeks", () => {
    expect(endsSoon({ forecast: { dailyUse: 1, daysLeft: 14 } })).toBe(true);
    expect(endsSoon({ forecast: { dailyUse: 1, daysLeft: 15 } })).toBe(false);
    expect(endsSoon({})).toBe(false);
  });
});

describe("suggestedQuantity with a forecast", () => {
  it("covers a month of use on top of the critical level", () => {
    expect(suggestedQuantity({ quantity: 10, minThreshold: 5, forecast: { dailyUse: 2, daysLeft: 5 } })).toBe(55);
  });

  it("never goes below the usual suggestion", () => {
    expect(suggestedQuantity({ quantity: 2, minThreshold: 20, forecast: { dailyUse: 0.1, daysLeft: 20 } })).toBe(38);
  });
});

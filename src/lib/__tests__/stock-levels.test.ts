import { describe, expect, it } from "vitest";
import { stockLevels, type StockMovement } from "../stock";

const movement = (delta: number, quantityAfter: number) => ({ delta, quantityAfter }) as StockMovement;

describe("stockLevels", () => {
  it("works out the opening level and the totals from newest-first movements", () => {
    const { opening, added, removed, oldestFirst } = stockLevels([movement(-1, 12), movement(10, 13), movement(-1, 3), movement(-1, 4)]);
    expect({ opening, added, removed }).toEqual({ opening: 5, added: 10, removed: -3 });
    expect(oldestFirst.map((m) => m.quantityAfter)).toEqual([4, 3, 13, 12]);
  });

  it("keeps decimals clean", () => {
    expect(stockLevels([movement(0.2, 0.3), movement(-0.1, 0.1)])).toMatchObject({ opening: 0.2, added: 0.2, removed: -0.1 });
  });
});

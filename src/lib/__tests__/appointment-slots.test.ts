import { describe, expect, it } from "vitest";
import { buildTimeSlots, minutesFrom, slotOf } from "../appointment-slots";

describe("minutesFrom", () => {
  it("reads the number in a duration label", () => {
    expect(minutesFrom("45 dakika", 30)).toBe(45);
    expect(minutesFrom("", 30)).toBe(30);
  });
});

describe("buildTimeSlots", () => {
  it("steps from day start to day end, skipping the lunch break", () => {
    expect(
      buildTimeSlots({ dayStart: "09:00", dayEnd: "11:00", intervalMinutes: 30, lunchStart: "10:00", lunchEnd: "10:30" }),
    ).toEqual(["09:00", "09:30", "10:30"]);
  });

  it("falls back to 09:00-18:00 when the range is invalid", () => {
    const slots = buildTimeSlots({ dayStart: "18:00", dayEnd: "09:00", intervalMinutes: 60 });
    expect(slots[0]).toBe("09:00");
    expect(slots.at(-1)).toBe("17:00");
  });
});

describe("slotOf", () => {
  const slots = ["09:00", "09:30", "10:30"];
  it("puts a time in the last slot starting at or before it", () => {
    expect(slotOf("09:45", slots)).toBe("09:30");
    expect(slotOf("10:00", slots)).toBe("09:30");
    expect(slotOf("10:30", slots)).toBe("10:30");
  });
  it("keeps times outside the day visible", () => {
    expect(slotOf("08:00", slots)).toBe("09:00");
    expect(slotOf("19:00", slots)).toBe("10:30");
  });
});
